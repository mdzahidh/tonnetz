// TD₁₂, the distance on the frets (SPEC §4, redefined 2026-12-16 with Zahid): a function of the two chords' pitch
// classes alone; the notes they share are held; the rest are linked one to one at the least total fret price.
// Checked against a brute force written apart from the code, over every pair of the 36 triads (12 roots × major,
// minor, diminished), and on every respelling of a chord on the map (comma twins, other names, octaves).
import { describe, expect, it } from 'vitest';
import { chord, distances, etdFret, fret, NAMES, td12, vl, type Kind, type Pt } from '../src/core/cd';
import { chordOf } from '../src/models/chordText';
import { pcOf } from '../src/models/note';
import { voiceMoves } from '../src/view/transitions';

const KINDS: Kind[] = ['', 'm', '°'];
const ALL = Array.from({ length: 12 }, (_, r) => KINDS.map(k => ({ r, k, X: chord(r, k) }))).flat();
const pc = (X: Pt[]) => X.map(fret);
/** the brute force: every one-to-one map from X's notes to Y's; those that hold every shared note (a held note costs 0,
 *  not etdFret[0] = 0.0007, the small chance that a fret 0 apart is a comma); the least sum */
function brute(X: Pt[], Y: Pt[]) {
  const a = pc(X), b = pc(Y);
  const maps: number[][] = [];
  const go = (used: boolean[], acc: number[]) => {
    if (acc.length === a.length) { maps.push(acc); return; }
    b.forEach((_, j) => { if (!used[j]) { const u = [...used]; u[j] = true; go(u, [...acc, b[j]]); } });
  };
  go(b.map(() => false), []);
  const ok = maps.filter(m => a.every((x, i) => !b.includes(x) || m[i] === x));
  return Math.min(...ok.map(m => a.reduce((s, x, i) => s + (m[i] === x ? 0 : etdFret[(((m[i] - x) % 12) + 12) % 12]), 0)));
}
// the same notes spelled at other points of the map: comma twins (4, −1) = 81/80, (0, 3) = 128/125, (12, 0)
const SHIFTS: Pt[] = [[4, -1], [-4, 1], [0, 3], [0, -3], [12, 0], [-12, 0], [8, -2]];

describe('TD₁₂: the distance on the frets', () => {
  it('is the least total fret price over the pairings that hold the shared notes (all 1,296 pairs, against a brute force)', () => {
    for (const x of ALL) for (const y of ALL) expect(td12(x.X, y.X).total, `${x.r}${x.k} → ${y.r}${y.k}`).toBeCloseTo(brute(x.X, y.X), 9);
  });
  it('holds every shared note: no link starts or ends on one, and a chord to itself is 0', () => {
    for (const x of ALL) for (const y of ALL) {
      const t = td12(x.X, y.X), sh = pc(x.X).filter(f => pc(y.X).includes(f));
      for (const m of t.moves) { expect(sh).not.toContain(m.fromF); expect(sh).not.toContain(m.toF); }
      expect(t.moves.length).toBe(3 - sh.length);
    }
    for (const x of ALL) expect(td12(x.X, x.X).total).toBe(0);
  });
  it('is symmetric', () => {
    for (const x of ALL) for (const y of ALL) expect(td12(x.X, y.X).total).toBeCloseTo(td12(y.X, x.X).total, 9);
  });
  it('depends on the notes alone, not on where the map spells them: every comma twin, every other name, gives the same', () => {
    const move = (X: Pt[], s: Pt, i: number) => X.map((p, j) => (j === i ? [p[0] + s[0], p[1] + s[1]] : p) as Pt);
    for (const x of ALL) for (const y of ALL) {
      const t = td12(x.X, y.X).total;
      for (const s of SHIFTS) for (let i = 0; i < 3; i++) {
        expect(td12(move(x.X, s, i), y.X).total).toBeCloseTo(t, 9);
        expect(td12(x.X, move(y.X, s, i)).total).toBeCloseTo(t, 9);
      }
    }
  }, 30_000);   // (a sweep: seconds alone, slower when the whole suite runs at once)
  it('a link is priced by its fret distance alone: G → D is 7 frets, 1.60, whichever D', () => {
    const G: Pt[] = [[1, 0]], D1: Pt[] = [[2, 0]], D2: Pt[] = [[-2, 1]];   // D = 9/8 and D = 10/9 of C: one fret
    expect(td12(G, D1).total).toBeCloseTo(etdFret[7], 9);
    expect(td12(G, D2).total).toBeCloseTo(etdFret[7], 9);
  });
  it('the worked cases: C → Dm 4.81 (C→F, E→A, G→D), C → Em 4.04 (E and G held, C→B), C → F 4.77, C → G 4.77', () => {
    const C = chord(0, ''), f2 = (n: number) => n.toFixed(2);
    const dm = td12(C, chord(2, 'm'));
    expect(f2(dm.total)).toBe('4.81');
    expect(dm.moves.map(m => `${m.from}→${m.to}`).sort()).toEqual(['C→F', 'E→A', 'G→D']);
    const em = td12(C, chord(4, 'm'));
    expect(f2(em.total)).toBe('4.04');
    expect(em.held.sort()).toEqual(['E', 'G']);
    expect(em.moves.map(m => `${m.from}→${m.to}`)).toEqual(['C→B']);
    expect(f2(td12(C, chord(5, '')).total)).toBe('4.77');
    expect(f2(td12(C, chord(7, '')).total)).toBe('4.77');
  });
});

describe('the distances of a move, chords of any sizes (decision 41, F148)', () => {
  const SYM = ['', 'm', '°', '+', 'sus4', '7', 'm7', 'maj7', 'ø7', '°7', '6', '9', 'm9', '13'], pcs = (n: string) => [...new Set(chordOf(n)!.notes.map(pcOf))], d = (a: string, b: string) => distances(pcs(a), pcs(b));
  const near = (a: string, b: string) => { const x = d(a, b); return [x.vl, x.td12.toFixed(2)]; };
  it('between triads they are VL and TD₁₂ themselves', () => {
    for (let r = 0; r < 12; r++) for (const p of ['', 'm', '°'] as const) for (const q of ['', 'm', '°'] as const) { const X = chord(0, p), Y = chord(r, q), x = distances(X.map(fret), Y.map(fret));
      expect(x.vl).toBe(vl(X, Y).total); expect(x.td12).toBeCloseTo(td12(X, Y).total, 9); }
  });
  it('known moves: G7 to C and to F, C to C7', () => { expect(near('G7', 'C')).toEqual([4, '4.81']); expect(near('G7', 'F')[0]).toBe(5); expect(near('C', 'C7')).toEqual([2, '2.46']); });
  it('VL is the frets on the card’s arrows wherever they reach every note, and both are the same either way round', () => {
    let seen = 0;
    for (const p of SYM) for (const q of SYM) for (let r = 0; r < 12; r++) { const a = 'C' + p, b = NAMES[r] + q, A = chordOf(a)!, B = chordOf(b)!, x = d(a, b), y = d(b, a);
      expect(x.vl, `${a} ${b}`).toBe(y.vl); expect(x.td12).toBeCloseTo(y.td12, 9);
      if (A.notes.length < B.notes.length || A.notes.length > 5) continue;
      seen++; expect(x.vl, `${a} → ${b}`).toBe(voiceMoves(A.notes, B.notes).moves.reduce((s, v) => s + Math.abs(v.frets), 0)); }
    expect(seen).toBeGreaterThan(800);
  });
});
