// @vitest-environment happy-dom
// The blues, worked out a second time (F339, SAY-10, SAY-7): its chords and notes by the line of 5ths, which no model uses; what fits and what rubs, the bends, the
// moves, the substitutes and the forms from the notes alone; and every sentence its panels say, in all 12 blues, read by the second reader (claims.ts). The
// words themselves are held by a text snapshot (snapshots/blues-<level>.txt), as the keys' panels' are.
import { describe, expect, it } from 'vitest';
import { bendsOver, blues, bluesRoot, practiceMoves, type BluesDegree } from '../src/models/blues';
import { chordInBlues, noteInBlues } from '../src/models/bluesContext';
import { bluesMoves } from '../src/models/bluesMoves';
import { chordOf } from '../src/models/chordText';
import { isDouble, pretty, spellUp, writtenOut } from '../src/models/note';
import { renderBluesChord, renderBluesWay, roleInBlues } from '../src/view/bluesChords';
import { FORMS, formChords } from '../src/view/bluesForms';
import { renderBlues, renderBluesBasics, renderBluesNote, renderBluesTriad } from '../src/view/bluesPanel';
import { claims, mod, pc } from './claims';

const ROOTS = [...Array(12).keys()].map(bluesRoot), LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
// the line of 5ths, as in models.test.ts: a note is one number, its letter and its fret at once
const LINE = 'FCGDAEB', at = (n: string) => LINE.indexOf(n[0]) - 1 + 7 * [...writtenOut(n).slice(1)].reduce((s, c) => s + (c === '♯' ? 1 : -1), 0);
const on = (k: number) => LINE[((k + 1) % 7 + 7) % 7] + (Math.floor((k + 1) / 7) > 0 ? '♯'.repeat(Math.floor((k + 1) / 7)) : '♭'.repeat(-Math.floor((k + 1) / 7)));
const FIFTHS: Record<string, number> = { '1': 0, '2': 2, '♭3': -3, '3': 4, '4': -1, '♭5': -6, '♯4': 6, '5': 1, '6': 3, '♭7': -2 }, HALF: Record<string, number> = { '1': 0, '♭2': 1, '2': 2, '♭3': 3, '3': 4, '4': 5, '♭5': 6, '5': 7, '♭6': 8, '6': 9, '♭7': 10, '7': 11, '♭9': 1, '9': 2, '♯9': 3, '11': 5, '♯11': 6, '♭13': 8, '13': 9, '3rd': 4, '5th': 7, '7th': 10, '9th': 2, root: 0, '6th': 9 };
const OVER = { I7: 0, IV7: 5, V7: 7 } as const, DOM = [0, 4, 7, 10];
/** the 12 bars as every blues book has them */
const TWELVE = 'I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7'.split(' ');
const words = (el: Element): string => { const out: string[] = []; const go = (n: Node) => { if (n.nodeType === 3) { if (n.textContent!.trim()) out.push(n.textContent!.trim()); } else if (!(n as Element).matches?.('svg, button.info')) n.childNodes.forEach(go); }; go(el); return out.join(' ').replace(/\s+/g, ' '); };
const draw = (f: (box: HTMLElement) => void) => { const box = document.createElement('div'); f(box); return box; }, ev = { bar() {}, preview() {}, play() {}, stop() {} } as never;
const rel = (r: string) => pretty(spellUp(r, 2, 3));

describe('the blues, a second time (F339)', () => {
  it('in all 12: three dominant 7ths on 1, 4 and 5, each note on its letter; the scale 1 ♭3 4 ♭5 5 ♭7; the form as every book has it', () => {
    for (const r of ROOTS) { const b = blues(r);
      expect(b.chords.map(c => c.numeral)).toEqual(['I7', 'IV7', 'V7']);
      b.chords.forEach((c, i) => { const k = at(r) + [0, -1, 1][i]; expect(c.tones.map(writtenOut), c.name).toEqual([0, 4, 1, -2].map(x => on(k + x))); expect(c.name).toBe(`${pretty(on(k))}7`); });
      for (const d of ['1', '2', '♭3', '3', '4', '♭5', '5', '6', '♭7'] as BluesDegree[]) { const n = b.note(d); expect(n.pc).toBe(mod(pc(r) + HALF[d])); expect(pc(n.name)).toBe(n.pc); expect(isDouble(n.name), `${d} of ${r}: ${n.name}`).toBe(false);
        expect([on(at(r) + FIFTHS[d]), ...(d === '♭5' ? [on(at(r) + FIFTHS['♯4'])] : [])]).toContain(writtenOut(n.name)); }
      expect(b.form.map(c => c.numeral)).toEqual(TWELVE); }
  });
  it('a note fits a chord on its 1, 3, 5, ♭7 or 9, is its blue note on ♭3, a color on 13, and rubs elsewhere; the bars are counted from the form; every bend lands on a note that fits', () => {
    for (const r of ROOTS) for (let k = 0; k < 12; k++) { const name = pretty(spellUp(r, [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][k], k)), n = noteInBlues(r, name), mark = (o: number) => { const x = mod(k - o); return [...DOM, 2].includes(x) ? 'fit' : x === 3 ? 'blue' : x === 9 ? 'color' : 'rub'; };
      n.over.forEach(o => { const c0 = OVER[o.chord.numeral]; expect(o.mark, `${name} over ${o.chord.name}`).toBe(mark(c0)); expect(HALF[o.interval]).toBe(mod(k - c0)); if (o.bend) { expect(mod(pc(name) + o.bend.frets)).toBe(pc(o.bend.to)); expect([...DOM, 2]).toContain(mod(k + o.bend.frets - c0)); } });
      const bars = TWELVE.map(x => mark(OVER[x as keyof typeof OVER])); expect(n.bars).toBe(bars.filter(m => m === 'fit' || m === 'color').length); expect(n.blueBars).toBe(bars.filter(m => m === 'blue').length);
      // its job, as the sentence says it: "IV7’s root", "V7’s own 3rd", "that chord’s ♭3"
      for (const m of n.role.matchAll(/(I7|IV7|V7)’s (?:own )?(root|3rd|7th|5th)(?! ?:)/g)) if (!/curl it up to|major 3rd/.test(n.role.slice(Math.max(0, m.index - 14), m.index + m[0].length + 4))) expect(mod(OVER[m[1] as keyof typeof OVER] + HALF[m[2]]), `${name}: ${n.role}`).toBe(k);
      expect(n.scales).toEqual([[[0, 3, 5, 7, 10], 'minor pentatonic'], [[0, 3, 5, 6, 7, 10], 'blues scale'], [[0, 2, 4, 7, 9], 'major pentatonic']].filter(([s]) => (s as number[]).includes(k)).map(([, x]) => x)); }
  });
  it('every move played over a chord goes where its words say', () => {
    for (const r of ROOTS) for (const c of blues(r).chords) { for (const m of practiceMoves(r, c)) { const where = `${m.from} → ${m.to} over ${c.name}: ${m.why}`, to = mod(pc(m.to) - pc(c.root));
      expect(mod(pc(m.from) + m.frets), where).toBe(pc(m.to)); expect([mod(pc(r) + HALF[m.fromI]), mod(pc(r) + HALF[m.toI])]).toEqual([pc(m.from), pc(m.to)]); for (const v of m.via) expect(mod(pc(r) + HALF[v.i])).toBe(pc(v.name));
      const say = m.why.match(new RegExp(`(?:Lands on|up to|onto|into|root:? ?|slid(?:e)? (?:up )?into) ${c.name}’s (root|♭7|3rd|5th)`)); if (say) expect(to, where).toBe(HALF[say[1]]);
      const from = m.why.match(new RegExp(`From ${c.name}’s (root|♭7|3rd|5th)`)); if (from) expect(mod(pc(m.from) - pc(c.root)), where).toBe(HALF[from[1]]);
      const rubs = ![...DOM, 2, 9].includes(to); if (/onto a note that rubs|Lands on a note that rubs/.test(m.why)) expect(rubs, where).toBe(true); if (/its (root|2)\b/.test(m.why)) expect(to, where).toBe(/its root/.test(m.why) ? 0 : 2); }
      for (const b of bendsOver(c, (['1', '♭3', '4', '5', '♭7'] as const).map(blues(r).note))) { expect(mod(b.from.pc + b.frets)).toBe(pc(b.to)); expect([...DOM, 2]).toContain(mod(pc(b.to) - pc(c.root))); } }
  });
  it('the five changes stand at their bars and move the guide tones as told; each substitute is what it is called', () => {
    for (const r of ROOTS) { const { moves, subs } = bluesMoves(r), V = blues(r).chords[2], f = (n: string) => mod(pc(n) - pc(r));
      for (const m of moves) { expect(m.bars, m.term).toEqual(TWELVE.flatMap((x, i) => (x === m.from.numeral && TWELVE[(i + 1) % 12] === m.to.numeral ? [[i + 1, (i + 1) % 12 + 1]] : [])));
        expect(m.voices.map(v => v.from)).toEqual([m.from.tones[1], m.from.tones[3]].map(pretty)); expect(m.voices.map(v => v.to).sort()).toEqual([m.to.tones[1], m.to.tones[3]].map(pretty).sort()); for (const v of m.voices) expect(mod(pc(v.from) + v.frets)).toBe(pc(v.to));
        const by = m.voices.map(v => v.frets), say = m.why.match(/guide tones (?:each )?(rise|fall) a (half|whole) step/) ?? m.why.match(/(?:Both|The) guide tones (?:each )?(rise|fall) a (half|whole) step/); expect(say, m.why).not.toBeNull(); expect(by).toEqual([1, 1].map(() => (say![1] === 'rise' ? 1 : -1) * (say![2] === 'half' ? 1 : 2)));
        expect(m.held.map(pc).sort()).toEqual(m.from.tones.map(pc).filter(x => m.to.tones.map(pc).includes(x)).sort()); }
      const is = (term: string) => subs.find(s => s.term === term)!, notes = (s: { src: { name: string } }) => chordOf(s.src.name)!.notes.map(f);
      const tt = is('tritone substitute for V7'); expect(f(tt.src.root)).toBe(1); for (const t of [V.tones[1], V.tones[3]]) expect(notes(tt)).toContain(f(t));
      expect(notes(is('passing diminished chord')).sort((a, b) => a - b)).toEqual([0, 3, 6, 9]); expect(f(is('passing diminished chord').src.root)).toBe(6);
      expect(notes(is('a ii–V into IV')).sort((a, b) => a - b)).toEqual([2, 5, 7, 10]); expect(notes(is('ii–V home')).sort((a, b) => a - b)).toEqual([0, 2, 5, 9]);
      expect(notes(is('chromatic approach')).map(x => mod(x - 1)).sort((a, b) => a - b)).toEqual(V.tones.map(f).sort((a, b) => a - b)); }
  });
  it('each form, in every blues, is the chords its numerals say', () => {
    const ROM = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'], Q: Record<string, number[]> = { I7: DOM, i7: [0, 3, 7, 10], '°7': [0, 3, 6, 9] };
    for (const r of ROOTS) for (const fm of FORMS) { const ns = fm.bars.flatMap(b => b.split(' ')); formChords(fm, r).forEach((x, i) => { const m = ns[i].match(/^([♭♯]?[IViv]+)(°?7)$/)!, k = ROM.indexOf(m[1].toUpperCase()), q = m[2] === '°7' ? Q['°7'] : m[1].replace(/[♭♯]/, '') === m[1].replace(/[♭♯]/, '').toUpperCase() ? Q.I7 : Q.i7;
      expect(x.c.notes.map(pc).sort((a, b) => a - b), `${ns[i]} in ${r}: ${x.c.name}`).toEqual(q.map(t => mod(pc(r) + k + t)).sort((a, b) => a - b)); }); }
  });
  it('a chord has one name in a blues: the jazz blues and the list of substitutes call the ♯iv°7 alike, on no B♯ or E♯ (V2M12)', () => {
    for (const r of ROOTS) { const names = new Set(FORMS.flatMap(fm => formChords(fm, r)).map(x => x.c.name)), dim = [...names].filter(n => n.endsWith('°7')); expect([...names].filter(n => /^[BE]♯|^[CF]♭/.test(n)), r).toEqual([]);
      expect(dim, r).toEqual([bluesMoves(r).subs.find(s => s.numeral === '♯iv°7')!.chord]); }
  });
  it('a chord in the blues: its numeral stands on its root, and its notes are counted and sorted into the two pentatonics from the blues’ root', () => {
    const MAJ = [0, 2, 4, 5, 7, 9, 11], ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    for (const r of ROOTS) for (let k = 0; k < 12; k++) for (const kind of ['', 'm'] as const) { const c = chordOf(bluesRoot(pc(r) + k) + kind)!, x = chordInBlues(r, c.root, kind, c.notes), m = x.numeral.match(/^([♭♯]?)([IViv]+)$/)!;
      expect(mod(MAJ[ROM.indexOf(m[2].toUpperCase())] + (m[1] === '♭' ? -1 : m[1] ? 1 : 0)), `${c.name} in ${r}: ${x.numeral}`).toBe(k); expect(m[2] === m[2].toLowerCase()).toBe(kind === 'm');
      x.tones.forEach((t, i) => { const at2 = mod(pc(c.notes[i]) - pc(r)); expect(mod(HALF[t.interval.replace(/^♯(?=[1256]$)/, '')] + (/^♯[1256]$/.test(t.interval) ? 1 : 0)) === at2 || t.interval === '♯4' && at2 === 6, `${t.name} in ${r}: ${t.interval}`).toBe(true); expect([t.minor, t.major]).toEqual([[0, 3, 5, 7, 10].includes(at2), [0, 2, 4, 7, 9].includes(at2)]); }); }
  });
});

describe('what the Blues says (F339)', () => {
  const ASKED = ['', 'm', '7', 'm7', '°7', 'maj7', '9', '6', 'ø7'];
  /** every panel of the view, for one blues at one level */
  const panels = (r: string, lv: typeof LEVELS[number]): [string, string][] => { const b = blues(r), I = chordOf(b.chords[0].name)!, V = chordOf(b.chords[2].name)!, out: [string, string][] = [];
    for (const chord of [null, 0, 1, 2]) out.push([chord === null ? 'nothing picked' : b.chords[chord].name, words(draw(x => renderBlues(x, { root: r, relMajor: rel(r), chord, bar: null, lead: true, level: lv }, ev)))]);
    for (const chord of [null, 0, 1, 2]) if (lv !== 'beginner') out.push([`basics ${chord ?? ''}`.trim(), words(draw(x => renderBluesBasics(x, { root: r, chord })))]);
    for (let k = 0; k < 12; k++) { const n = pretty(spellUp(r, [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][k], k)); out.push([`note ${n}`, words(draw(x => renderBluesNote(x, r, n, undefined, () => {}, lv)))]);
      for (const kind of ['', 'm'] as const) { const c = chordOf(bluesRoot(pc(r) + k) + kind)!; out.push([`triad ${c.name}`, words(draw(x => renderBluesTriad(x, r, c.name, kind ? 'minor' : 'major', c.root, kind, c.notes, () => {})))]); }
      for (const q of ASKED) { const c = chordOf(bluesRoot(pc(r) + k) + q)!; out.push([c.name, words(draw(x => renderBluesChord(x, r, c, lv)))]);
        if (q === '7' || q === 'm7' || q === '°7') out.push([`${c.name} → ${I.name}`, words(draw(x => renderBluesWay(x, r, c, I, lv)))], [`${V.name} → ${c.name}`, words(draw(x => renderBluesWay(x, r, V, c, lv)))]); } }
    return out; };
  it('every sentence that arithmetic can settle is so, in all 12 blues, at the three levels; and no note is written with a double flat or sharp but a chord’s own', () => {
    let read = 0; const wrong = new Set<string>();
    for (const r of ROOTS) for (const lv of LEVELS) for (const [what, t] of panels(r, lv)) { const c = claims(t); read += c.read; for (const w of c.wrong) wrong.add(`blues in ${r}, ${what}: ${w}`); if (/undefined|null|NaN|\?\?/.test(t)) wrong.add(`blues in ${r}, ${what}: ${t}`); }
    expect([...wrong].slice(0, 30).join('\n')).toBe(''); expect(read).toBeGreaterThan(2000);
  });
  it('what is said of a chord’s part in the blues is the same in every blues, but for the names', () => {
    const first = new Map<string, string>(), bad: string[] = [];
    for (const r of ROOTS) for (let k = 0; k < 12; k++) for (const q of ASKED) for (const lv of LEVELS) { const c = chordOf(bluesRoot(pc(r) + k) + q)!, t = roleInBlues(r, c, lv).replace(/[A-G](?:♯♯|♭♭|[♯♭𝄪𝄫])?(?![a-z]{2}|s | ii–V)/gu, n => `<${mod(pc(n) - pc(r))}>`), id = `${k}${q} ${lv}`, was = first.get(id); if (was === undefined) first.set(id, t); else if (was !== t) bad.push(`${c.name} in ${r}: ${t} / ${was}`); }
    expect(bad.slice(0, 10)).toEqual([]);
  });
  for (const lv of LEVELS) it(`${lv}: unchanged, or changed on purpose`, async () => {
    await expect(['A', 'E♭', 'C♯'].flatMap(r => [`## Blues in ${r}`, ...panels(r, lv).map(([a, t]) => `### ${a}\n${t}`)]).join('\n') + '\n').toMatchFileSnapshot(`../snapshots/blues-${lv}.txt`);
  });
});
