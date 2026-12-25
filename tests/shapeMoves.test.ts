// @vitest-environment happy-dom
// what two shapes do that the map cannot show: which finger goes where, what the voices do (NECK-14, F201)
import { describe, expect, it } from 'vitest';
import { readChord, type TypedChord } from '../src/view/chordText';
import type { Frets } from '../src/view/grips';
import { fingerMoves, pulls, voicePairs, voiceWords } from '../src/view/shapeMoves';
import { boxes, boxShapes, partsOf } from '../src/view/voicings';
import { wayNotes } from '../src/view/wayPanel';

const X = null, chord = (n: string): TypedChord => { const r = readChord(n); if (!r.ok) throw new Error(n); return r.chord; };
const C = { tonic: 'C', kind: '' } as const, says = (a: string, x: Frets, b: string, y: Frets, beginner = false) => voiceWords(chord(a), x, chord(b), y, C, beginner);
const F7C: Frets = [X, 3, 1, 2, 1, 1], GmBb: Frets = [6, 5, 5, 7, 8, X], G7: Frets = [3, 2, 0, 0, 0, 1], Copen: Frets = [X, 3, 2, 0, 1, 0];

describe('between two shapes (F201)', () => {
  it('F7/C → Gm/B♭: the hand goes up four frets, the index along its string, the little finger comes down', () => {
    expect(fingerMoves(F7C, GmBb)).toEqual([{ k: 1, how: 'slide', from: { s: 2, f: 1 }, to: { s: 2, f: 5 } }, { k: 2, how: 'jump', from: { s: 3, f: 2 }, to: { s: 0, f: 6 } }, { k: 3, how: 'jump', from: { s: 1, f: 3 }, to: { s: 3, f: 7 } }, { k: 4, how: 'land', from: null, to: { s: 4, f: 8 } }]);
    expect(fingerMoves([X, 0, 2, 2, 1, 0], Copen)!.map(m => `${m.k} ${m.how}`)).toEqual(['1 stay', '2 stay', '3 jump']);     // (Am → C, the first change taught: only the ring finger moves)
  });
  it('its voices move a whole step at most, 9 half steps in all where the notes allow 6', () => {
    expect(voicePairs(F7C, GmBb).map(([a, b]) => b - a)).toEqual([-2, -1, -2, 2, 2]);
    expect(says('F7/C', F7C, 'Gm/Bb', GmBb)).toEqual(['Voices, low to high: C → B♭ −2, E♭ → D −1, A → G −2, C → D +2, F → G +2', '9 half steps in all; the least these notes allow is 6 (VL)']);
    expect(says('F7/C', F7C, 'Gm/Bb', GmBb, true)[1]).toBe('9 half steps in all');
  });
  it('the leading tone and the 7th: resolved in place, in another octave, or left out', () => {
    expect(says('G7', G7, 'C', Copen)[0]).toBe('B → C and F → E resolve');
    expect(says('G7', [3, 5, 3, 4, 3, 3], 'C', [8, 10, 10, 9, 8, 8]).slice(0, 2)).toEqual(['B → C resolves', 'F → E: the E comes an octave higher']);
    expect(says('G7', G7, 'C', [X, 3, X, 0, 1, X])[1]).toBe('F pulls to E, which this C leaves out');
    expect(says('G7', G7, 'C', [X, 3, X, 0, 1, X]).at(-1)).toMatch(/in all \(C without its E\)$/);
    expect(pulls(chord('Dm7'), [X, X, 0, 2, 1, 1], chord('G7'), G7, C)).toEqual([{ from: 'C', to: 'B', off: 0 }]);
  });
  it('the book’s and the VL article’s counts: C to A minor in three pairs of shapes, 2, 5 and 10, VL 2 in each', () => {
    const all = (a: Frets, b: Frets) => voicePairs(a, b).reduce((n, [p, q]) => n + Math.abs(p - q), 0), top: Frets = [X, X, X, 0, 1, 0];
    expect([all(top, [X, X, X, 2, 1, 0]), all(Copen, [X, 0, 2, 2, 1, 0]), all(Copen, [5, 7, 7, 5, 5, 5])]).toEqual([2, 5, 10]);
    expect(voicePairs(Copen, [X, 0, 2, 2, 1, 0]).map(([p, q]) => q - p)).toEqual([-3, 0, 2, 0, 0]); expect(voicePairs(Copen, [5, 7, 7, 5, 5, 5]).map(([p, q]) => q - p)).toEqual([-3, 0, 2, 0, 0, 5]);
    for (const b of [[X, X, X, 2, 1, 0], [X, 0, 2, 2, 1, 0], [5, 7, 7, 5, 5, 5]] as Frets[]) expect(says('C', b.length && b[0] === X && b[1] === X ? top : Copen, 'Am', b).at(-1)).toMatch(/is 2 \(VL\)$/);
  });
  it('two shapes with all their notes never move less than VL; the voices never cross, and every note has a part', () => {
    let n = 0; const bs = boxes(0, false);
    for (const [a, b] of [['G7', 'C'], ['Dm7', 'G7'], ['C', 'Am'], ['F', 'G'], ['E7', 'Am'], ['C', 'F'], ['Cmaj7', 'Fmaj7'], ['C', 'G7'], ['Bdim', 'Am7'], ['Gsus4', 'G']]) {
      const of = (c: TypedChord) => { const p = partsOf(c); return bs.flatMap(x => boxShapes(p.pcs, p.bass, p.optional, x, p.voice, true)).map(v => v.frets as Frets); }, ca = chord(a), cb = chord(b), least = wayNotes(ca, cb).moves.reduce((t, m) => t + Math.abs(m.frets), 0);
      for (const x of of(ca)) for (const y of of(cb)) { const vs = voicePairs(x, y), w = `${a} ${x} → ${b} ${y}`; n++;
        for (let i = 1; i < vs.length; i++) expect(vs[i][0] >= vs[i - 1][0] && vs[i][1] >= vs[i - 1][1], w).toBe(true);
        expect(new Set(vs.map(v => v[0])).size, w).toBe(new Set(x.flatMap((f, s) => (f === null ? [] : [[40, 45, 50, 55, 59, 64][s] + f]))).size);
        const full = (c: TypedChord, k: 0 | 1) => new Set(vs.map(v => v[k] % 12)).size === c.notes.length;
        if (full(ca, 0) && full(cb, 1)) expect(vs.reduce((t, [p, q]) => t + Math.abs(p - q), 0), w).toBeGreaterThanOrEqual(least); } }
    expect(n).toBeGreaterThan(500);
  });
});
