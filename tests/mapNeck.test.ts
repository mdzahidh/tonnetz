// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the picture on its frets.
import { describe, expect, it } from 'vitest';
import { fret, mod } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { STRIP, pointAt, spotAt, stepAt, stripAt, stripNames, triSpots } from '../src/models/mapNeck';
import { strip } from '../src/book/figures/mapNeck';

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
  it('a fret is five neighbors in one row of 5ths: each of its notes sounds on its strings, spelled a 5th from the last, and lies where the map has it', () => {
    expect(stripNames(0)).toEqual(['G', 'D', 'A', 'E', 'B']); expect(stripNames(1)).toEqual(['A♭', 'E♭', 'B♭', 'F', 'C']); expect(stripNames(6)).toEqual(['D♭', 'A♭', 'E♭', 'B♭', 'F']);
    expect(STRIP.flat().sort()).toEqual([0, 1, 2, 3, 4, 5]); const [a0, b0] = stripAt(0); expect(stripAt(3)).toEqual([a0 - 3, b0]); expect(stripAt(1)).toEqual([a0 - 1, b0 - 1]);
    for (let f = 0; f <= 12; f++) { const [a, b] = stripAt(f), ns = stripNames(f); ns.forEach((n, i) => { expect(fret([a + i, b])).toBe(pcOf(n)); for (const s of STRIP[i]) expect(mod(TUNING[s] + f, 12)).toBe(pcOf(n)); if (i) expect('CGDAEBF'.indexOf(n[0])).toBe(('CGDAEBF'.indexOf(ns[i - 1][0]) + 1) % 7); }); }
  });
  it('laid, each note is on its own string between its frets; turned a quarter, its first note on top', () => {
    for (let f = 0; f <= 12; f++) { const start = strip(f, 0), laid = strip(f, 1), all = [...laid.four, ...laid.end]; expect(start.turn).toBe(0); expect(laid.turn).toBe(90); expect(start.four.map(q => q[0])).toEqual([...start.four.map(q => q[0])].sort((x, y) => x - y));
      expect(new Set(all.map(q => q[0].toFixed(3))).size).toBe(1); const ys = [laid.end[0], laid.end[1], ...laid.four].map(q => q[1]), steps = ys.slice(1).map((y, i) => y - ys[i]); for (const d of steps) expect(d).toBeCloseTo(steps[0], 6); expect(steps[0]).toBeGreaterThan(20); }
  });
});
