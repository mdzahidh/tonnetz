// @vitest-environment happy-dom
// what two shapes do that the map cannot show: which finger goes where, what the voices do (NECK-14, F201)
import { describe, expect, it } from 'vitest';
import { readChord, type TypedChord } from '../src/models/chordText';
import type { Frets } from '../src/models/grips';
import { fingerMoves, fingerTravel, leastParts, leastTravel, pulls, carriesAll, leastMove, steps, vlOf, voiceSaid, voicesOf } from '../src/view/shapeMoves';
import { boxes, boxShapes, partsOf } from '../src/models/voicings';
import { distances } from '../src/core/cd';
import { pcOf } from '../src/models/note';

const X = null, chord = (n: string): TypedChord => { const r = readChord(n); if (!r.ok) throw new Error(n); return r.chord; };
const C = { tonic: 'C', kind: '' } as const, says = (a: string, x: Frets, b: string, y: Frets) => { const { rows, least, ...q } = voiceSaid(chord(a), x, chord(b), y, C); void least; return { moves: rows.filter(r => r.by).map(r => `${r.from} → ${r.to} (${steps(r.by)})`), ...q }; };
const F7C: Frets = [X, 3, 1, 2, 1, 1], GmBb: Frets = [6, 5, 5, 7, 8, X], G7: Frets = [3, 2, 0, 0, 0, 1], Copen: Frets = [X, 3, 2, 0, 1, 0];

describe('between two shapes (F201)', () => {
  it('F7/C → Gm/B♭: the hand goes up four frets, the index along its string, the little finger comes down', () => {
    expect(fingerMoves(F7C, GmBb)).toEqual([{ k: 1, how: 'slide', from: { s: 2, f: 1 }, to: { s: 2, f: 5 } }, { k: 2, how: 'jump', from: { s: 3, f: 2 }, to: { s: 0, f: 6 } }, { k: 3, how: 'jump', from: { s: 1, f: 3 }, to: { s: 3, f: 7 } }, { k: 4, how: 'land', from: null, to: { s: 4, f: 8 } }]);
    expect(fingerMoves([X, 0, 2, 2, 1, 0], Copen)!.map(m => `${m.k} ${m.how}`)).toEqual(['1 stay', '2 stay', '3 jump']);     // (Am → C, the first change taught: only the ring finger moves)
  });
  it('its voices move a whole step at most, 9 half steps in all where the notes allow 6', () => {
    expect(says('F7/C', F7C, 'Gm/Bb', GmBb)).toEqual({ moves: ['C → B♭ (−2)', 'E♭ → D (−1)', 'A → G (−2)', 'C → D (+2)', 'F → G (+2)'], total: 9, vl: 6, pulls: [], more: [] });
  });
  it('a note on a string that was silent comes in; no voice leaps to it (F204)', () => {
    expect(says('C', [8, 7, 5, 5, 5, X], 'Am', [5, 7, 7, 5, 5, 5])).toEqual({ moves: ['C → A (−3)', 'G → A (+2)'], total: 5, vl: 2, pulls: [], more: ['Comes in: A'] });
    expect(says('Am', [5, 7, 7, 5, 5, 5], 'C', [8, 7, 5, 5, 5, X])).toEqual({ moves: ['A → C (+3)', 'A → G (−2)'], total: 5, vl: 2, pulls: [], more: ['Drops out: A'] });
  });
  it('the table behind the total: every voice, and what comes in, low to high; and how the least is reached (F205)', () => {
    const q = voiceSaid(chord('C'), Copen, chord('Am'), [5, 7, 7, 5, 5, 5], C); expect(q.rows.map(r => `${r.from}>${r.to} ${r.by}`)).toEqual(['C>A -3', 'E>E 0', 'G>A 2', 'C>C 0', 'E>E 0', '>A 0']); expect(q.rows.reduce((n, r) => n + Math.abs(r.by), 0)).toBe(q.total); expect(q.least).toBe('G → A (+2); C and E stay');
  });
  it('the leading tone and the 7th: resolved in place, in another octave, or left out', () => {
    expect(says('G7', G7, 'C', Copen).pulls).toEqual(['B → C and F → E resolve']);
    expect(says('G7', [3, 5, 3, 4, 3, 3], 'C', [8, 10, 10, 9, 8, 8]).pulls).toEqual(['B → C resolves', 'F → E: the E comes an octave higher']);
    expect(says('G7', G7, 'C', [X, 3, X, 0, 1, X]).pulls).toEqual(['B → C resolves', 'F pulls to E, which this C leaves out']);
    { const q = says('G7', G7, 'C', [X, 3, X, 0, 1, X]); expect(q.vl).toBe(null); expect(q.more).toContain('C without its E'); }
    expect(pulls(chord('Dm7'), [X, X, 0, 2, 1, 1], chord('G7'), G7, C)).toEqual([{ from: 'C', to: 'B', off: 0 }]);
  });
  it('the book’s and the VL article’s counts: from one C to three A minors, 2, 5 and 13, VL 2', () => {
    const from: Frets = [X, X, 10, 9, 8, 8], to: Frets[] = [[X, X, 10, 9, 10, 8], [X, X, 7, 9, 10, 8], [X, X, 7, 5, 5, 5]];
    expect(to.map(b => says('C', from, 'Am', b)).map(q => [q.total, q.vl])).toEqual([[2, 2], [5, 2], [13, 2]]);
    const how = (b: Frets) => fingerMoves(from, b)!.map(m => `${m.k} ${m.how}`); expect(how(to[0])).toEqual(['1 stay', '2 stay', '3 stay', '4 land']); expect(how(to[1])).toEqual(['1 jump', '2 jump', '3 jump', '4 land']); expect(how(to[2])).toEqual(['1 slide', '2 lift', '3 slide']);
  });
  it('the shape that moves least: every note carried on; of equals the one that loses fewer notes', () => {
    const at = (...g: Frets[]) => g.map(frets => ({ frets })), from: Frets = [X, X, 10, 9, 8, 8], pick = (...g: Frets[]) => leastMove(from, chord('C'), chord('Am'), false, at(...g));
    expect(pick([X, X, 7, 5, 5, 5], [X, X, 7, 9, 10, 8])).toEqual({ shape: { frets: [X, X, 7, 9, 10, 8] }, total: 5 }); expect(pick([X, X, 10, 9, X, 8])).toBe(null);
  });
  it('F298: the least the neck gives is the panel’s VL, into a chord of more notes too, and its parts add up to it', () => {
    const names = ['C', 'Am', 'G', 'G7', 'Cmaj7', 'Am7', 'Dm7', 'E7', 'Cadd9', 'Csus4', 'C6', 'G9', 'Bm7b5', 'D F# G E A'], pcs = (c: TypedChord) => [...new Set(c.notes.map(pcOf))];
    for (const a of names) for (const b of names) if (a !== b) { const ca = chord(a), cb = chord(b), p = leastParts(ca, cb), w = `${a} → ${b}`; expect(vlOf(ca, cb), w).toBe(distances(pcs(ca), pcs(cb)).vl);
      expect(p.moves.reduce((t, m) => t + Math.abs(m.frets), 0), w).toBe(vlOf(ca, cb)); const to = new Set([...p.held, ...p.moves.map(m => m.to)].map(pcOf)), from = new Set([...p.held, ...p.moves.map(m => m.from)].map(pcOf)); expect([from.size, to.size], w).toEqual([pcs(ca).length, pcs(cb).length]); }
    expect(vlOf(chord('C'), chord('Cmaj7'))).toBe(1); expect(vlOf(chord('Cadd9'), chord('D F# G E A'))).toBe(4);
  });
  it('two shapes with all their notes never move less than VL; the voices never cross, and every note has a part', () => {
    let n = 0; const bs = boxes(0, false);
    for (const [a, b] of [['G7', 'C'], ['Dm7', 'G7'], ['C', 'Am'], ['F', 'G'], ['E7', 'Am'], ['C', 'F'], ['Cmaj7', 'Fmaj7'], ['C', 'G7'], ['Bdim', 'Am7'], ['Gsus4', 'G']]) {
      const of = (c: TypedChord) => { const p = partsOf(c); return bs.flatMap(x => boxShapes(p.pcs, p.bass, p.optional, x, p.voice, true)).map(v => v.frets as Frets); }, ca = chord(a), cb = chord(b), least = vlOf(ca, cb);
      for (const x of of(ca)) for (const y of of(cb)) { const r = voicesOf(x, y), vs = r.pairs, w = `${a} ${x} → ${b} ${y}`; n++;
        for (let i = 1; i < vs.length; i++) expect(vs[i][0] >= vs[i - 1][0] && vs[i][1] >= vs[i - 1][1], w).toBe(true);
        const count = (g: Frets) => g.filter(f => f !== null).length; expect([vs.length + r.dropped.length, vs.length + r.added.length], w).toEqual([count(x), count(y)]); expect(r.added.length * r.dropped.length, w).toBe(0);
        if (carriesAll(ca, cb, r)) expect(r.total, w).toBeGreaterThanOrEqual(least); } }
    expect(n).toBeGreaterThan(500);
  });
  it('F208: finger travel counts each fret and string a finger goes, one for a finger that lifts or comes down; the same there and back; the easiest is the least of them', () => {
    expect(fingerTravel(Copen, Copen)).toBe(0); expect(fingerTravel(Copen, [X, 0, 2, 2, 1, 0])).toBe(3);       // (C → Am: the ring finger alone, two strings and a fret)
    expect(fingerTravel([8, 10, 10, 9, 8, 8], [3, 5, 5, 4, 3, 3])).toBe(20);     // (a barre slid five frets, four fingers)
    const all = boxes(0, false).flatMap(b => { const q = partsOf(chord('Am')); return boxShapes(q.pcs, q.bass, q.optional, b, q.voice, true); }); let n = 0;
    for (const v of all) { const t = fingerTravel(Copen, v.frets); expect(t).toBe(fingerTravel(v.frets, Copen)); if (t !== null) { n++; expect(leastTravel(Copen, false, all)!.total).toBeLessThanOrEqual(t); } } expect(n).toBeGreaterThan(5);
  });
});
