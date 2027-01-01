// @vitest-environment happy-dom
// The panel sweep, in-process: every swept chord of all 24 keys at the three levels, rendered by the real chord panel
// (renderChordPanel) with the context the app gives it (a typed major or minor triad is its nearest copy on the map,
// as readTyped picks it). The checks on what the panels say run here, in seconds; the browser sweep (bin/ui-check)
// keeps what only a page can show: that the panels open without an error, through the real clicks and keys.
import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
import { renderChordPanel } from '../src/view/chordPanel';
import { readChord } from '../src/models/chordText';
import { homeMap } from '../src/view/homeMap';
import { tonicName } from '../src/models/scales';
import { pcOf, pretty } from '../src/models/note';
import { triadAt, triadName } from '../src/view/theory';
import { LEVELS, duplicates, jargonIn, lostAtHigher, notHome, oddSpellings, sweptChords, type SweptPanel } from '../tools/process/sweepList.mjs';

const ev = { preview() {}, close() {} };
/** every panel of the sweep: the real panel's text (one text node a line) and its rows, by section */
async function sweep(): Promise<SweptPanel[]> {
  const out: SweptPanel[] = [], page = globalThis.document;
  for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
    const tonic = tonicName(r, k), label = tonic + k, model = homeMap(r, k);
    const ctxBase = { key: { tonic, kind: k }, keyName: `${tonic} ${k ? 'minor' : 'major'}`, homeName: label };
    const [, ha, hb] = model.triangles.find(t => t.home)?.place ?? ['up', 0, 0];
    for (const { chord, tonic: isTonic } of sweptChords(tonic, k === 'm')) {
      const read = readChord(chord);
      if (!read.ok) { out.push({ key: label, lv: 'all', chord, tonic: isTonic, text: `NOT READ: ${read.ok === false ? read.error : ''}`, rows: [] }); continue; }
      // as readTyped: a plain major or minor triad opens as its nearest copy on the map that is spelled as typed
      let c = read.chord, triad = null, row = null;
      const f = c.formula.join(' ');
      if ((f === '1 3 5' || f === '1 ♭3 5') && (!c.bass || pcOf(c.bass) === pcOf(c.root))) {
        const kind = f === '1 3 5' ? '' : 'm', ok = (t: (typeof model.triangles)[number]) => t.row.root === pcOf(c.root) && t.row.kind === kind
          && triadAt(...t.place).names[0] === pretty(c.root);
        const same = model.triangles.filter(t => ok(t) && !t.faded), all = same.length ? same : model.triangles.filter(ok);
        const t = all.sort((u, w) => Math.hypot(u.place[1] - ha, u.place[2] - hb) - Math.hypot(w.place[1] - ha, w.place[2] - hb))[0];
        if (t) { triad = triadAt(...t.place); row = t.row; const rc = readChord(triadName(triad)); if (rc.ok) c = rc.chord; }
      }
      // (a fresh page for each chord, closed and awaited: otherwise the pages pile up, ~13 MB a chord, and the worker
      // runs out of memory)
      const win = new Window(); (globalThis as { document: Document }).document = win.document as unknown as Document;
      const box = document.createElement('aside');
      for (const lv of LEVELS) {
        renderChordPanel(box, c, { ...ctxBase, triad, row }, lv, ev);
        const lines: string[] = [], walk = (n: Node) => { if (n.nodeType === 3) { const s = n.textContent!.trim(); if (s) lines.push(s); } else n.childNodes.forEach(walk); };
        walk(box);
        const rows = [...box.querySelectorAll('section')].flatMap(s => {
          const sec = s.querySelector('h3')?.textContent!.trim() ?? '';
          return [...s.querySelectorAll('.mrow, .mchip')].map(x => ({ sec, name: (x.querySelector('.mhead b') ?? x).textContent!.trim() })); });
        // (the snapshot: a row a line; one behind "N more" by its chord and its name alone; the library's own text once, in its test)
        const say = (n: Element) => { const ls: string[] = [], w = (x: Node) => { if (x.nodeType === 3) { const s = x.textContent!.trim(); if (s) ls.push(s); } else x.childNodes.forEach(w); }; w(n); return ls; };
        const snap: string[] = [], down = (n: Element) => {
          if (n.matches('.mrow')) snap.push((n as HTMLElement).hidden ? `  + ${say(n.querySelector('.mhead')!).join(' | ')}` : `  ${say(n).join(' | ')}`);
          else if (n.matches('.prow')) snap.push(`  ${(n as HTMLElement).hidden ? '+ ' : ''}${say(n.querySelector('.phd b')!).join('')}: ${[...n.querySelectorAll('.pchip b')].map(x => x.textContent).join(' ')}`);
          else if (n.children.length && ![...n.childNodes].some(x => x.nodeType === 3 && x.textContent!.trim())) [...n.children].forEach(down);
          else { const t = say(n).join(' '); if (t) snap.push(t); }
        };
        [...box.children].forEach(down);
        out.push({ key: label, lv, chord, tonic: isTonic, text: lines.join('\n'), snap: snap.join('\n'), rows });
      }
      await win.happyDOM.close();
    }
  }
  (globalThis as { document: Document }).document = page;
  return out;
}
const panels = await sweep();
const some = (xs: string[], n = 6) => xs.slice(0, n).join(' · ') + (xs.length > n ? ` … (${xs.length})` : '');

describe('the panel sweep, all 24 keys at the three levels (in-process)', () => {
  it('every swept chord is read, and the sweep is the size it should be', () => {
    expect(panels.filter(p => p.text.startsWith('NOT READ')).map(p => `${p.chord} in ${p.key}`)).toEqual([]);
    expect(panels.length).toBeGreaterThan(2000);
  });
  it('sweep-home: the key’s own tonic chord is called the home chord', () => expect(some(notHome(panels))).toBe(''));
  it('sweep-superset: a higher level only adds', () => expect(some(lostAtHigher(panels))).toBe(''));
  it('sweep-duplicates (K29): no section lists one chord twice under two spellings', () => expect(some(duplicates(panels))).toBe(''));
  it('sweep-spelling (K30): no row names a chord on a root players do not write', () => expect(some(oddSpellings(panels))).toBe(''));
  it('decision 25 (R7C11): no Beginner panel shows a Roman numeral; decision 26: one count, ♭VII in a minor key, no bridge', () => {
    const RN = /(^|[\s(])[♭♯]?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii)(°|ø)?(7|maj7)?(\)|$|\s→)/m;
    expect(some(panels.filter(p => p.lv === 'beginner' && RN.test(p.text)).map(p => `${p.key} ${p.chord}: ${p.text.match(RN)![0]}`))).toBe('');
    const g = panels.find(p => p.key === 'Am' && p.lv === 'intermediate' && p.chord === 'G');
    expect(g?.text).toContain('♭VII in A minor');
    expect(some(panels.filter(p => p.lv !== 'beginner' && /m$/.test(p.key) && /(^|[^♭♯A-Za-z])(VII|VI|III)(?![IVXa-z])/m.test(p.text)).map(p => `${p.key} ${p.chord} (${p.lv})`))).toBe('');
  });
  it('RA21: the minor v is a weak, modal pull home everywhere, never "does not pull home"', () => {
    expect(some(panels.filter(p => /does not pull home/.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
    const v = panels.filter(p => /\nNatural-minor v\n/.test(p.text));
    expect(v.length).toBeGreaterThan(0);
    expect(some(v.filter(p => !/No leading tone, so its pull home is weak and modal/.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
  });
  it('RA24: a chord from outside the key lists where it can go, not what the ear expects', () => {
    const out = panels.filter(p => p.lv !== 'beginner' && /\nOutside /.test(p.text) && /\nWhere it goes\n/.test(p.text));
    expect(out.length).toBeGreaterThan(0);
    expect(some(out.filter(p => !/Where it can go next/.test(p.text) || /What the ear expects/.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
  });
  it('RSA16: a tritone substitute leads into a chord only at Advanced, but for the minor blues’ ♭VI7 → V from Intermediate (a chord that is one still says where it goes)', () => {
    const leads = (p: SweptPanel) => p.text.split('\nWhat leads here\n')[1]?.split(/\n(?:Stands in for|Cadences|Progressions|Keys with this chord|.* on its own, in any key)\n/)[0] ?? '';
    expect(some(panels.filter(p => (p.lv === 'beginner' || (p.lv === 'intermediate' && !p.key.endsWith('m'))) && /Tritone substitute|A jazz pull from a half step above/.test(leads(p))).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
    expect(panels.some(p => p.lv === 'advanced' && /\nTritone substitute\n/.test(leads(p)))).toBe(true);
  });
  it('decision 30 (RR2D19): no coined name: a move is called by what it does; the textbook cadences and the modal names keep theirs', () => {
    expect(some(panels.filter(p => /^(rock cadence|relative step|step up|Pachelbel step|Aeolian rise|home turns|blues retro)/im.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
    // (D19's slips: vi holds I's root and 3rd, it swaps no root; a tritone substitute's bass is a half step above the target's root)
    expect(some(panels.filter(p => /swaps the root|bass a half step above the root/.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}`))).toBe('');
    for (const t of ['V back to IV', 'Down a 3rd', 'Up a whole step', 'Authentic cadence', 'Mixolydian cadence'])
      expect(panels.some(p => p.lv !== 'beginner' && p.text.split('\n').includes(t)), t).toBe(true);
    const fn = readFileSync('src/kb/function.md', 'utf8');
    expect(fn).toMatch(/"Mixolydian cadence" \(♭VII → I\), "subtonic cadence" \(♭VII → i\) and "Aeolian cadence" \(♭VI → ♭VII → i, or I\) come from rock and pop analysis, not from the common-practice textbooks/);
  });
  it('sweep-beginner-words (K35): no Beginner panel uses a listed term', () => {
    const j = jargonIn(panels, JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words);
    expect(j.panels, Object.entries(j.examples).map(([w, ls]) => `${w}: ${[...ls].slice(0, 3).join(' | ')}`).join(' ; ')).toBe(0);
  });
});

// The text snapshot: what the panels say, in four keys that cover major and minor, sharps and flats (C, A minor,
// E♭, F♯ minor), at each level, one file a level under snapshots/. Any change to the words fails here until it is
// accepted on purpose (npx vitest run tests/panels.test.ts -u): the diff of the file is the change in what users
// read, reviewed in the commit, so a fix that changes other text by accident is seen at once.
describe('R7D4: a chord typed under the other name of the key’s notes is the key’s chord', () => {
  const panel = (name: string, tonic: string, k: '' | 'm', lv: (typeof LEVELS)[number]) => {
    const box = document.createElement('aside'), r = readChord(name);
    if (!r.ok) throw new Error(name);
    renderChordPanel(box, r.chord, { key: { tonic, kind: k }, keyName: `${tonic} ${k ? 'minor' : 'major'}`, homeName: tonic + k, triad: null, row: null }, lv, ev);
    return box.textContent!;
  };
  it('C♯ in D♭ major is its home chord, G♭ in F♯ major too, Fdim in F♯ major its vii°: headed as typed', () => {
    for (const lv of LEVELS) {
      expect(panel('C#', 'D♭', '', lv)).toMatch(/^C♯.*In D♭ major it is written D♭ \(D♭ F A♭\)\.Home chord/);
      expect(panel('Gb', 'F♯', '', lv)).toMatch(/In F♯ major it is written F♯ \(F♯ A♯ C♯\)\.Home chord/);
      expect(panel('Fdim', 'F♯', '', lv)).not.toMatch(/Outside/);
    }
    expect(panel('Fdim', 'F♯', '', 'intermediate')).toMatch(/written E♯dim \(E♯ G♯ B\)\.vii° in F♯ major/);
  });
  it('in all 24 keys, each of the key’s triads typed by its other name is never called outside', () => {
    const bad: string[] = [];
    let n = 0;
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const tonic = tonicName(r, k), m = homeMap(r, k);
      for (const t of m.triangles.filter(x => x.numeral && !x.faded)) {
        const own = triadAt(...t.place), other = t.names.map(n => n.replace(/[()]/g, '')).find(n => n !== triadName(own) && !/𝄪|𝄫|♯♯|♭♭/.test(n));
        if (other) n++;
        if (other && /Outside/.test(panel(other, tonic, k, 'intermediate'))) bad.push(`${other} in ${tonic}${k}`);
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(40);
  });
});

const SNAP = new Set(['C', 'Am', 'E♭', 'F♯m']);
// (F98: a music professor asked what "what the ear expects next" claims. The app says what the notes do and what players
// and composers do; it has measured nothing about hearing, nor counted anything)
const HEARING = /\bears? (expect|want|hear|need)|\byou expect\b|\bsounds? like home\b|\bmost (used|common)\b|\bthe usual way on\b|\bcommonest\b|\blikes to move\b/i;
describe('SAY-6: no claim about what is heard or how often a chord is used', () => {
  it('in no panel, in any key at any level', () => expect(some(panels.filter(p => HEARING.test(p.text)).map(p => `${p.key} ${p.lv} ${p.chord}: ${p.text.match(HEARING)![0]}`))).toBe(''));
  it('nor in the popups and the tips', () => { for (const f of ['popups', 'tips']) expect(readFileSync(`snapshots/${f}.txt`, 'utf8').match(HEARING)?.[0], f).toBeUndefined(); });
});

describe('the text snapshot: what the panels say', () => {
  for (const lv of LEVELS) it(`${lv}: unchanged, or changed on purpose`, async () => {
    const txt = panels.filter(p => p.lv === lv && SNAP.has(p.key)).map(p => `### ${p.chord} in ${p.key}\n${p.snap}\n`).join('\n');
    await expect(txt).toMatchFileSnapshot(`../snapshots/panels-${lv}.txt`);
  });
});
