// @vitest-environment happy-dom
// The note panel, in-process (RR6.19, the review audits/review-rr7r2-e.md): every note the Key view's map draws, in all
// 24 keys at the three levels, titled as the map names it (homeMap's noteTitle, which main.ts calls) and rendered by the
// real panel; with the map's own lines for it (noteLines) and, at Advanced, its pure pitch and hover. The checks on what
// it says run here; its words are held by a text snapshot (snapshots/notes-<level>.txt), like the chord panels'.
import { HOMES } from './homes';
import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { fret, tri } from '../src/core/cd';
import { calledIn, drawn, keyDegree } from '../src/models/naming';
import { homeMap, noteLines, noteTitle } from '../src/view/homeMap';
import { homeRoot, keySpelled, tonicName } from '../src/models/scales';
import { standardDegree, pcOf } from '../src/models/note';
import { renderNotePanel } from '../src/view/notePanel';
import { latticeName, pureHover, purePitch } from '../src/view/notes';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
type Lv = (typeof LEVELS)[number];
interface Shown { key: string; minor: boolean; lv: Lv; at: string; f: number; lines: string[]; title: string; alt?: string; text: string; heading: string; pure: string[]; hover: string; lattice: string }
const bare = (n: string) => n.replace(/ \(.*\)$/, '');

async function sweep(): Promise<Shown[]> {
  const out: Shown[] = [], page = globalThis.document;
  for (const [r, k] of HOMES) {
    const tonic = tonicName(r, k), m = homeMap(r, k, 1), root = m.notes.find(n => n.root)!, key = { tonic, kind: k };
    const win = new Window(); (globalThis as { document: Document }).document = win.document as unknown as Document;
    const box = document.createElement('aside');
    for (const n of m.notes.filter(x => x.used)) for (const lv of LEVELS) {
      const f = fret([n.a, n.b]), { name, alt } = noteTitle(n.names, f, true, lv, [r, k]), da = n.a - root.a, db = n.b - root.b;
      const pure = lv === 'advanced' ? purePitch(da, db, tonic, name) : [];
      renderNotePanel(box, name, alt, keyDegree(name, r, k), key, `${tonic} ${k ? 'minor' : 'major'}`, { chord() {}, close() {} }, lv, pure);
      const lines: string[] = [], walk = (x: Node) => { if (x.nodeType === 3) { const s = x.textContent!.trim(); if (s) lines.push(s); } else x.childNodes.forEach(walk); };
      walk(box);
      out.push({ key: tonic + k, minor: !!k, lv, at: `${n.a},${n.b}`, f, lines: noteLines(n.names, f, true, lv, [r, k]).lines, title: name, alt,
        text: lines.join('\n'), heading: box.querySelector('.pkey')!.textContent!, pure,
        hover: pureHover([da, db], drawn(bare(root.names[0])), drawn(bare(n.names[0]))), lattice: latticeName(tonic, da, db) });
    }
    await win.happyDOM.close();
  }
  (globalThis as { document: Document }).document = page;
  return out;
}
const all = await sweep();
const some = (xs: string[], n = 6) => xs.slice(0, n).join(' · ') + (xs.length > n ? ` … (${xs.length})` : '');
const degreeOf = (line: string) => line.match(/\(([^)]*)\)$/)?.[1];

describe('the note panel and the map’s note names, all 24 keys at the three levels (RR6.19)', () => {
  it('the sweep covers every note drawn', () => expect(all.length).toBeGreaterThan(24 * 18 * 3));
  it('RR2E1 (decision 25): Beginner’s note panel shows no Roman numeral', () => {
    const RN = /(^|[\s(])[♭♯]?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii)(°|ø)?(7|maj7)?(\)|$|\s|,)/m;
    expect(some(all.filter(p => p.lv === 'beginner' && RN.test(p.text)).map(p => `${p.key} ${p.title}: ${p.text.match(RN)![0]}`))).toBe('');
    // (from Intermediate the rows keep their numerals)
    expect(all.find(p => p.key === 'C' && p.lv === 'intermediate' && p.title === 'F')!.text).toMatch(/\(IV\)/);
  });
  it('RR2E2: at Beginner one fret has one name and one panel in a key (C♯ minor’s lower C is B♯ (7), as the B♯ above)', () => {
    const by = new Map<string, Set<string>>();
    for (const p of all.filter(x => x.lv === 'beginner')) {
      const id = `${p.key}|${p.f}`;
      by.set(id, (by.get(id) ?? new Set()).add(`${p.lines[0]} → ${p.heading}`));
    }
    expect(some([...by].filter(([, v]) => v.size > 1).map(([id, v]) => `${id}: ${[...v].join(' / ')}`))).toBe('');
    expect(all.filter(p => p.key === 'C♯m' && p.lv === 'beginner' && p.f === 0).map(p => p.lines[0])).toEqual(expect.arrayContaining(['B♯ (7)']));
  });
  it('RR2E2, decision 21: a fret of the key’s own notes takes the key’s spelling at every level, with its degree', () => {
    const bad = all.filter(p => {
      const k = p.minor ? 'm' as const : '' as const, r = homeRoot({ tonic: p.key.replace(/m$/, ''), kind: k });
      const own = keySpelled(r, k).find(n => pcOf(n) === p.f);
      return own && bare(p.lines[0]) !== drawn(own);
    });
    expect(some(bad.map(p => `${p.key} ${p.lv} ${p.at}: ${p.lines.join(' / ')}`))).toBe('');
  });
  it('RR2E3: no note is drawn or headed with a degree no one uses (♭1, ♭4, 𝄫7 …)', () => {
    const odd = all.flatMap(p => [p.lines[0], p.heading.match(/degree (\S+)/)?.[1] ? `(${p.heading.match(/degree (\S+)/)![1]})` : '']
      .filter(l => degreeOf(l ?? '') !== undefined && !standardDegree(degreeOf(l)!)).map(l => `${p.key} ${p.lv} ${p.at}: ${l}`));
    expect(some(odd)).toBe('');
  });
  it('RR2E7: where the point’s lattice name is not the name shown, the pure pitch says so first, and the hover names the lattice point', () => {
    const adv = all.filter(p => p.lv === 'advanced' && p.pure.length > 1);
    expect(some(adv.filter(p => p.lattice !== p.title && !p.pure[0].startsWith(`On the lattice this point is ${p.lattice}:`)).map(p => `${p.key} ${p.at} ${p.title}`))).toBe('');
    expect(some(adv.filter(p => p.lattice === p.title && /On the lattice this point/.test(p.pure[0])).map(p => `${p.key} ${p.at} ${p.title}`))).toBe('');
    expect(some(all.filter(p => p.lv === 'advanced' && !p.hover.startsWith(`${p.lattice}:`)).map(p => `${p.key} ${p.at}: ${p.hover}`))).toBe('');
    // A minor's lower G♯ is A♭ on the lattice: 48/25 = 2 ÷ 25/24, 1129.3¢, 29.3¢ over the fret; the leading tone's own
    // point (E's 3rd, 15/8) is 1088.3¢, 11.7¢ under it
    const low = all.find(p => p.key === 'Am' && p.lv === 'advanced' && p.at === '0,-1')!;
    expect(low.title).toBe('G♯');
    expect(low.pure[0]).toMatch(/^On the lattice this point is A♭: the same fret as G♯/);
    expect(low.pure.join(' ')).toMatch(/48\/25 .*1129\.3¢.*the pure note is 29\.3¢ above it/);
    const up = all.find(p => p.key === 'Am' && p.lv === 'advanced' && p.title === 'G♯' && p.pure.some(l => /15\/8/.test(l)))!;
    expect(up.pure.join(' ')).toMatch(/1088\.3¢.*the pure note is 11\.7¢ below it/);
  });
  it('RR2E12: the hover says the pure note’s side of the fret in words, never a bare signed number', () => {
    expect(some(all.filter(p => p.lv === 'advanced' && /[+−]\d/.test(p.hover + p.pure.join(' '))).map(p => p.hover))).toBe('');
    expect(all.find(p => p.key === 'C' && p.lv === 'advanced' && p.title === 'E' && /5\/4/.test(p.hover))!.hover)
      .toBe('E: 5/4 (5 on the lattice) above C, 386.3¢, octaves folded; its fret is 400¢: the pure note is 13.7¢ below it');
  });
  it('RR2E15: a key’s own note has no second name; Beginner reads “home”; the home note’s pure pitch is 1/1', () => {
    expect(some(all.filter(p => p.alt && /^(Degree|Note|The raised)/.test(p.heading)).map(p => `${p.key} ${p.lv} ${p.title} also ${p.alt}`))).toBe('');
    expect(some(all.filter(p => p.lv === 'beginner' && /\btonic\b/.test(p.text)).map(p => `${p.key} ${p.title}`))).toBe('');
    expect(all.find(p => p.key === 'C' && p.lv === 'advanced' && p.title === 'C' && p.at === '0,0')?.pure).toEqual(['Home: 1/1.']);
  });
  it('RR2E15, F120: a minor key’s 5th lists the chords on it first, the key’s V before v, and each chord once', () => {
    const fifth = all.filter(p => p.minor && p.lv !== 'beginner' && /^Degree 5 of/.test(p.heading));
    expect(fifth.length).toBeGreaterThan(0);
    expect(some(fifth.filter(p => !/The key’s chords that hold \S+\n\S+\n\(V\)\n/.test(p.text)).map(p => `${p.key} ${p.title}`))).toBe('');
    expect(some(fifth.filter(p => (p.text.match(/\n\(V\)\n/g) ?? []).length !== 1).map(p => `${p.key} ${p.title}`))).toBe('');
  });
  it('RR3H3: the chord list is on a root players write, and a title that is not that root says so in its "also"', () => {
    const listOn = (p: Shown) => p.text.match(/^Chords built on (\S+)$/m)?.[1] ?? p.text.match(/^Chords with (\S+) as the root/m)?.[1] ?? '';
    expect(some(all.filter(p => /𝄪|𝄫|^[EB]♯|^[CF]♭/.test(listOn(p))).map(p => `${p.key} ${p.lv} ${p.title}: on ${listOn(p)}`))).toBe('');
    expect(some(all.filter(p => listOn(p) !== p.title && p.text.split('\n')[1] !== `note · also ${listOn(p)}`).map(p => `${p.key} ${p.lv} ${p.title}: on ${listOn(p)}, ${p.text.split('\n')[1]}`))).toBe('');
    // C♯ minor's raised 7th at Beginner: titled B♯ (the key's V is G♯ B♯ D♯), also C, its chords built on C
    const b = all.find(p => p.key === 'C♯m' && p.lv === 'beginner' && p.title === 'B♯')!;
    expect(b.text).toMatch(/^B♯\nnote · also C\nThe raised 7th of C♯ minor/);
    expect(b.text).toMatch(/^Chords built on C$/m);
    // E♯ is treated as B♯ is: F♯ major's 7th lists F's chords, and no chord on E♯ with its G𝄪
    const e = all.find(p => p.key === 'F♯' && p.lv === 'intermediate' && p.title === 'E♯')!;
    expect(e.text).toMatch(/^Chords with F as the root/m);
    expect(e.text.slice(e.text.indexOf('Chords with F as the root'))).not.toMatch(/G𝄪/);
    // F120: at Beginner the two chords are called as the map calls them, and the title has a second name exactly where one of them is on it
    const built = (p: Shown) => { const t = p.text.slice(p.text.indexOf('\nChords built on ')).split('\n'); return (['major', 'minor'] as const).map(q => t[t.indexOf(q) - 1]); }, rootOf = (x: string) => x.replace(/m$/, '');
    for (const p of all.filter(p => p.lv === 'beginner')) { const names = built(p), key = { tonic: p.key.replace(/m$/, ''), kind: p.key.endsWith('m') ? 'm' : '' } as const, at = `${p.key} ${p.title}`;
      for (const x of names) expect(calledIn(x, key), at).toBe(x);
      const other = names.map(rootOf).find(r => r !== p.title); expect(p.text.split('\n')[1], at).toBe(other ? `note · also ${other}` : 'note'); }
    const g = all.find(p => p.key === 'C' && p.lv === 'beginner' && p.title === 'G♭')!; expect(built(g)).toEqual(['G♭', 'F♯m']); expect(g.text).toMatch(/^G♭\nnote · also F♯\n/); expect(g.text).not.toMatch(/𝄫/);
  });
  it('RR2E15: the chords built on a note all have one root', () => {
    const bad = all.filter(p => p.lv === 'advanced').filter(p => {
      const rows = p.text.split('\n').filter((_, i, a) => /^(major|minor|dominant 7th|augmented|diminished)$/.test(a[i + 1] ?? '')), roots = new Set(rows.map(x => x.match(/^[A-G](𝄪|𝄫|♯|♭)?/)?.[0]));
      return roots.size > 1;
    });
    expect(some(bad.map(p => `${p.key} ${p.title}`))).toBe('');
  });
});

// The text snapshot of the note panel (the review's coverage gap, RR2E15): every note in six keys (C, A minor, E♭,
// F♯ minor, and C♯ and D♯ minor, whose raised 7th is B♯ and C𝄪), each text once, at each level.
const SNAP = new Set(['C', 'Am', 'E♭', 'F♯m', 'C♯m', 'D♯m']);
describe('the text snapshot: what the note panel says', () => {
  for (const lv of LEVELS) it(`${lv}: unchanged, or changed on purpose`, async () => {
    const seen = new Set<string>(), out: string[] = [];
    for (const p of all.filter(x => x.lv === lv && SNAP.has(x.key))) {
      const t = `### ${p.lines.join(' / ')} in ${p.key}\n${p.text}\n`;
      if (!seen.has(t)) { seen.add(t); out.push(t); }
    }
    await expect(out.join('\n')).toMatchFileSnapshot(`../snapshots/notes-${lv}.txt`);
  });
});

// The map as drawn (renderMap), with Scale boundary on: a minor key's V is its own dominant (decision 4), never dimmed
// with the chords outside the key, nor its notes; the outline stays the natural minor's (RR2B2)
import { renderMap } from '../src/view/mapView';
import { DEFAULT_ENCODING } from '../src/core/colour';
describe('Scale boundary: a minor key’s V is not dimmed as outside (RR6.19)', () => {
  for (let r = 0; r < 12; r++) it(`${tonicName(r, 'm')} minor`, async () => {
    const win = new Window(), page = globalThis.document;
    (globalThis as { document: Document }).document = win.document as unknown as Document;
    try {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg') as SVGSVGElement;
      document.body.append(svg);
      const m = homeMap(r, 'm', 1);
      renderMap(svg, m, DEFAULT_ENCODING, { scale: true, color: 'fn', level: 'intermediate', home: [r, 'm'] }, () => {}, () => {});
      const gs = [...svg.querySelectorAll('g.tri')], dimmed = (g: Element) => [...g.querySelectorAll('polygon')].some(p => p.getAttribute('fill-opacity') === '0.6');
      expect(gs.length).toBe(m.triangles.length);
      const V = m.triangles.map((t, i) => [t, gs[i]] as const).filter(([t]) => t.numeral === 'V' && !t.faded);
      expect(V.length).toBeGreaterThan(0);
      for (const [t, g] of V) {
        expect(dimmed(g), `${t.chord} dimmed`).toBe(false);
        for (const p of tri(...t.place)) expect((svg.querySelector(`g[data-n="${p.join(',')}"]`) as SVGElement | null)?.style.opacity ?? '', `${p}`).not.toBe('0.4');
        expect(m.keyPlaces.some(k => k.join() === t.place.join())).toBe(false);   // (outside the outline still)
      }
      // a chord from outside the key is still dimmed
      expect(m.triangles.some((t, i) => !t.numeral && !t.faded && dimmed(gs[i]))).toBe(true);
    } finally { await win.happyDOM.close(); (globalThis as { document: Document }).document = page; }
  });
});
