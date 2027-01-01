// @vitest-environment happy-dom
// The way from the user's first chord to the second, in the panel and on the card (src/view/wayPanel.ts, F189).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { distances } from '../src/core/cd';
import { LEVELS, readIn, type ChordCtx, type Level } from '../src/view/chordRead';
import { chordOf } from '../src/models/chordText';
import { pcOf } from '../src/models/note';
import { guideTones, readWay, renderWay, standIns, tritones, voiceReason, wayLine, wayNotes } from '../src/view/wayPanel';
import { sweptChords } from '../tools/process/sweepList.mjs';

const ctx = (tonic: string, kind: '' | 'm'): ChordCtx => ({ key: { tonic, kind }, keyName: `${tonic} ${kind ? 'minor' : 'major'}`, homeName: tonic + kind, triad: null, row: null });
const C = ctx('C', ''), Am = ctx('A', 'm'), ch = (n: string) => chordOf(n)!;
const page = (a: string, b: string, c: ChordCtx, lv: Level, ev: object = {}) => { const box = document.createElement('div'); renderWay(box, ch(a), ch(b), c, lv, { preview() {}, close() {}, ...ev }); return box; };
const said = (box: HTMLElement) => { const x = box.cloneNode(true) as HTMLElement; x.querySelectorAll('svg').forEach(s => s.remove()); return [...x.querySelectorAll('h2, h3, p, li, .mrow')].map(e => e.textContent!.replace(/\s+/g, ' ').trim()); };
const KEYS = [['C', ''], ['E♭', ''], ['F♯', ''], ['D♭', ''], ['A', 'm'], ['F♯', 'm'], ['E♭', 'm']] as const;

describe('the way from one chord to the other (F189; PANEL-10)', () => {
  it('names the move as the first chord’s own row does, with its reason, and counts one way in a minor key', () => {
    expect(wayLine(ch('G7'), ch('C'), C, 'intermediate')).toBe('V7 → I · Authentic cadence'); expect(wayLine(ch('E7'), ch('Am'), C, 'intermediate')).toBe('III7 → vi · Secondary dominant');
    expect(wayLine(ch('Am'), ch('F'), Am, 'intermediate')).toMatch(/^i → ♭VI · /); expect(wayLine(ch('G7'), ch('C'), C, 'beginner')).toBe('Home: the strongest ending');
    expect(wayLine(ch('C'), ch('F#'), C, 'intermediate')).toBe('The root moves by a tritone.');
    for (const [t, k] of KEYS) for (const lv of LEVELS) { const c = ctx(t, k); for (const { chord } of sweptChords(t, k === 'm').slice(0, 12)) { const x = chordOf(chord); if (!x) continue;
      for (const g of readIn(x, c, lv).goes) { const w = readWay(x, ch(g.other.name), c, lv); expect(w.row?.term, `${t}${k} ${x.name} → ${g.other.name} (${lv})`).toBe(g.term); } } }
  });
  it('Beginner reads what it does in plain words, what stays and which way each note moves: no numeral, no listed term', () => {
    expect(said(page('E7', 'Am', C, 'beginner'))).toEqual(['E7 is Am’s own pull chord', 'What the notes do', 'E stays', 'G♯ goes up 1 fret to A', 'B goes up 1 fret to C', 'D goes down 2 frets to C']);
    const words = JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words as string[], bad = new Set<string>();
    for (const [t, k] of KEYS) { const c = ctx(t, k), xs = sweptChords(t, k === 'm').map(x => x.chord).filter(x => chordOf(x)).slice(0, 10);
      for (const a of xs) for (const b of xs) { if (a === b) continue; const s = said(page(a, b, c, 'beginner')).join(' '); if (/(^|\s)[♭♯]?(VII|VI|IV|III|II|vii|vi|iv|iii|ii)(°|ø)?7?(\s|$)/.test(s)) bad.add(`${a} → ${b}: ${s}`); for (const w of words) if (new RegExp(`(^|[^A-Za-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z]|$)`, 'i').test(s)) bad.add(`${w}: ${a} → ${b}`); } }
    expect([...bad].slice(0, 5)).toEqual([]);
  });
  it('every note of both chords is accounted for, and each distance is the map’s', () => {
    for (const [t, k] of KEYS) { const c = ctx(t, k), xs = sweptChords(t, k === 'm').map(x => chordOf(x.chord)).filter(x => !!x).slice(0, 14);
      for (const a of xs) for (const b of xs) { const m = wayNotes(a, b), pcs = (ns: string[]) => [...new Set(ns.map(pcOf))].sort((p, q) => p - q).join();
        expect(pcs([...m.held, ...m.moves.map(v => v.from), ...m.dropped!]), `${a.name} → ${b.name}`).toBe(pcs(a.notes)); expect(pcs([...m.held, ...m.moves.map(v => v.to), ...m.added!]), `${a.name} → ${b.name}`).toBe(pcs(b.notes)); void c; } }
    const d = distances([4, 8, 11, 2], [9, 0, 4]); expect(said(page('E7', 'Am', C, 'intermediate')).join('\n')).toContain(`VL ${d.vl}`);
  });
  it('gives a reason only where theory has one: the leading tone and the 7th of a dominant, a suspension; none for home to IV', () => {
    const why = (a: string, b: string, c = C) => wayNotes(ch(a), ch(b)).moves.map(v => voiceReason(ch(a), ch(b), v, c.key)).filter(Boolean);
    expect(why('G7', 'C')).toEqual(['the leading tone of C rises to it', 'the 7th falls to the 3rd']); expect(why('G', 'C')).toEqual(['the leading tone of C rises to it']); expect(why('E', 'Am')).toHaveLength(1);
    expect(why('C', 'F')).toEqual([]); expect(why('F', 'G')).toEqual([]); expect(why('Dm7', 'G7')).toEqual(['the 7th falls to the 3rd']); expect(why('Csus4', 'C')).toEqual(['the suspended note resolves to the 3rd']);
  });
  it('Intermediate gives each chord’s scale and what changes; Advanced the tritone, the guide tones by step, and stand-ins that lead there', () => {
    const mid = said(page('E7', 'Am', Am, 'intermediate')).join('\n'); expect(mid).toContain('E Phrygian dominant'); expect(mid).toContain('What changes: G♯ → G.'); expect(mid).not.toMatch(/Guide tones|In place of/);
    expect(said(page('G7', 'C', C, 'intermediate')).join('\n')).toContain('The same seven notes over both'); expect(said(page('Csus4', 'C', C, 'intermediate')).join('\n')).toContain('The same scale over both.');
    expect(tritones(ch('G7'), wayNotes(ch('G7'), ch('C')))).toEqual(['B–F: B rises to C, F falls to E.']); expect(tritones(ch('Bdim7'), wayNotes(ch('Bdim7'), ch('C')))).toHaveLength(2); expect(tritones(ch('C'), wayNotes(ch('C'), ch('F')))).toEqual([]);
    expect(guideTones(ch('Dm7'), ch('G7'))).toEqual(['F (♭3) stays, now F (♭7)', 'C (♭7) → B (3)']); expect(guideTones(ch('E7'), ch('Am'))).toEqual(['G♯ (3) → A (1)', 'D (♭7) → C (♭3)']); expect(guideTones(ch('G7'), ch('Am'))).toEqual([]);
    const subs = (a: string, b: string, c = C) => standIns(readWay(ch(a), ch(b), c, 'advanced'), c, 'advanced').map(s => s.other.name);
    expect(subs('G7', 'C')).toEqual(['B°', 'D♭7']); expect(subs('C', 'F')).not.toContain('G♭7'); expect(subs('C', 'C7')).toEqual([]); expect(subs('C', 'F#')).toEqual([]);
  });
  it('a stand-in pressed is a look that starts from the second chord', () => {
    let got: { name: string; dir: string; here?: { name: string } } | null = null; const box = page('G7', 'C', C, 'advanced', { preview: (p: never) => { got = p; } }); box.className = 'panel';
    (box.querySelector('[data-move="in|D♭7"]') as HTMLElement).click(); expect(got).toMatchObject({ name: 'D♭7', dir: 'in', here: { name: 'C' } });
  });
  it('V2M11: a move with a name at one level keeps it at the next: Am → D in A minor is the Dorian vamp at Advanced too', () => {
    for (const lv of ['intermediate', 'advanced'] as const) { const w = readWay(ch('Am'), ch('D'), Am, lv); expect(w.head).toContain('i–IV'); expect(w.why).toContain('Dorian vamp'); }
    const MOTION = /^(Up|Down) a |^Across the tritone/, bad: string[] = [];
    for (const [t, k] of KEYS) { const c = ctx(t, k), xs = sweptChords(t, k === 'm').map(x => chordOf(x.chord)).filter(x => !!x).slice(0, 12);
      for (const a of xs) for (const b of xs) { if (a === b) continue; const mid = readWay(a, b, c, 'intermediate').head, adv = readWay(a, b, c, 'advanced').head; if (mid && !MOTION.test(mid) && MOTION.test(adv)) bad.push(`${a.name} → ${b.name} in ${t}${k}: ${mid}, then ${adv}`); } }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('V2T14: the major 7th chord a half step above home has its way home, at every level, over its own 7th too', () => {
    for (const [a, b, c] of [['Dbmaj7', 'C', C], ['Db/C', 'C', C], ['Bbmaj7', 'Am', Am]] as const) for (const lv of ['beginner', 'intermediate', 'advanced'] as const) {
      const w = readWay(ch(a), ch(b), c, lv); expect(w.head, `${a} ${lv}`).toBe(lv === 'beginner' ? 'Home from a half step above' : 'Down a half step, home'); }
    // (its reason, from the notes: D♭, F and A♭ each fall a half step, and C is there already)
    const m = wayNotes(ch('Dbmaj7'), ch('C')); expect(m.held).toEqual(['C']); expect(m.moves.map(v => v.frets)).toEqual([-1, -1, -1]);
  });
  it('notes the app cannot name get their notes alone', () => {
    const c = chordOf('C C# D'); if (!c) return; const box = document.createElement('div'); renderWay(box, c, ch('C'), C, 'advanced', { preview() {}, close() {} }); expect(said(box).join('\n')).not.toMatch(/root|scale|Guide|In place/);
  });
});
