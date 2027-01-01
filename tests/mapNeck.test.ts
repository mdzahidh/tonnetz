// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the picture on its frets.
import { describe, expect, it } from 'vitest';
import { fret, mod, tri, type Pt } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pointAt, spotAt, stepAt, triSpots } from '../src/models/mapNeck';
import { placed } from '../src/book/figures/mapNeck';

const SPOTS = TUNING.flatMap((_, s) => Array.from({ length: 25 }, (_, f) => ({ s, f })));
describe('the map on the neck', () => {
  it('every spot sounds the note of its point, and is the only one there', () => {
    for (const x of SPOTS) { expect(fret(pointAt(x))).toBe(mod(TUNING[x.s] + x.f, 12)); expect(spotAt(pointAt(x))).toEqual(x); }
    expect(new Set(SPOTS.map(x => pointAt(x).join())).size).toBe(SPOTS.length);
  });
  it('the steps the chapter gives: C, A string 3rd fret, is (0, 0); a 5th the next lower string, a major 3rd the next higher one fret back; one fret on from the B string', () => {
    expect(spotAt([0, 0])).toEqual({ s: 1, f: 3 }); expect(spotAt([1, 0])).toEqual({ s: 0, f: 3 }); expect(spotAt([0, 1])).toEqual({ s: 2, f: 2 }); expect(TUNING.map((_, s) => stepAt(s))).toEqual([0, 0, 0, 0, 1, 1]);
    for (const x of SPOTS) { const [a, b] = pointAt(x), same = (s: number) => stepAt(s) === stepAt(x.s);
      if (x.s > 0 && same(x.s - 1)) expect(spotAt([a + 1, b])).toEqual({ s: x.s - 1, f: x.f }); if (x.s < 5 && same(x.s + 1)) expect(spotAt([a, b + 1])).toEqual({ s: x.s + 1, f: x.f - 1 }); }
  });
  it('a triangle away from the G and B strings keeps its shape; on the neck it is three strings side by side', () => {
    const shape = (kind: 'up' | 'dn') => { const all = new Set<string>(); for (const x of SPOTS) { const q = triSpots(kind, ...(pointAt(x) as [number, number]), 24); if (!q) continue; expect(q.map(y => y.s - q[0].s)).toEqual([0, 1, 2]); if (q[2].s < 4 || q[0].s > 3) all.add(q.map(y => y.f - q[0].f).join()); } return [...all]; };
    expect(shape('up')).toEqual(['0,0,-1']); expect(shape('dn').length).toBe(1);
  });
  it('the sheet is turned over, and only turned over: its turn from 5th to major 3rd is the other way on the neck', () => {
    const turn = (t: number) => { const [o, u, w] = ([[0, 0], [1, 0], [0, 1]] as Pt[]).map(p => placed(p, t)); return Math.sign((u[0] - o[0]) * (w[1] - o[1]) - (u[1] - o[1]) * (w[0] - o[0])); };
    expect(turn(0)).toBe(-1); expect(turn(1)).toBe(1); expect(tri('up', 0, 0).map(p => fret(p))).toEqual([0, 4, 7]);
  });
});
