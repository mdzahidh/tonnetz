// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the picture on its frets.
import { describe, expect, it } from 'vitest';
import { fret, mod, tri } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, spotAt, stepAt, stripAt, stripNames, triSpots, turnNames, turnSpot } from '../src/models/mapNeck';
import { TAPE, laidAt, looseAt, stageAt } from '../src/book/figures/tapeNeck';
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
  it('a triangle on the neck, across any three strings, is the same inversion, low to high: major 5 1 3, the second; minor ♭3 5 1, the first; any other close form has a minor 3rd between two strings', () => {
    expect([inversionOf('up'), inversionOf('dn')]).toEqual([2, 1]);
    for (const x of SPOTS) for (const kind of ['up', 'dn'] as const) { const [a, b] = pointAt(x), q = triSpots(kind, a, b, 24); if (!q) continue; const m = q.map(y => TUNING[y.s] + y.f), ps = tri(kind, a, b).map(fret), inv = inversionOf(kind);
      expect(m.map(n => ps.indexOf(mod(n, 12)))).toEqual([0, 1, 2].map(i => (i + inv) % 3)); expect([m[1] - m[0], m[2] - m[1]]).toEqual(kind === 'up' ? [5, 4] : [4, 5]); }
    for (const third of [4, 3]) for (const inv of [0, 1, 2]) { const up = [third, 7 - third, 5], steps = [up[inv], up[(inv + 1) % 3]]; expect(steps.includes(3)).toBe(inv !== (third === 4 ? 2 : 1)); }
  });
  it('with every string a 4th from the next, one row of 5ths goes on from fret to fret: the last note on the low string is the first on the top string one fret back', () => {
    expect(allFourths()).toEqual(['F', 'C', 'G', 'D', 'A', 'E']); expect(turnNames(3)).toEqual(['A♭', 'E♭', 'B♭', 'F', 'C', 'G']); expect(turnNames(2)).toEqual(['G', 'D', 'A', 'E', 'B', 'F♯']);
    for (let f = LAST; f >= 0; f--) { const ns = turnNames(f), open = allFourths().map(pcOf); expect(pcOf(ns[TURN])).toBe(pcOf(turnNames(f - 1)[0])); ns.forEach((n, i) => { expect(pcOf(n)).toBe(mod(open[i] + f, 12)); if (i) expect(mod(pcOf(n) - pcOf(ns[i - 1]), 12)).toBe(7); });
      for (let i = 1; i <= TURN; i++) expect(mod(pcOf(turnNames(f - 1)[i - 1]) - pcOf(ns[i]), 12)).toBe(4); }       // (the band's upper edge, a major 3rd up, is the next turn's row)
  });
  it('tuned as it is, the tape has every spot from the nut to the 12th fret once, each with its own note, and across a fret it ends on the note it began with', () => {
    const seen = new Map<string, number>(); for (let t = CHAIN[0]; t <= CHAIN[1] + 1; t++) for (const [n, i] of [[Math.floor(t / TURN), t % TURN], ...(t % TURN ? [] : [[t / TURN - 1, TURN]])]) { if (n < 0 || (t > CHAIN[1])) continue; const q = turnSpot(n, i, true); expect(mod(TUNING[q.s] + q.f, 12)).toBe(pcOf(turnNames(LAST - n)[i])); seen.set(`${q.s}|${q.f}`, (seen.get(`${q.s}|${q.f}`) ?? 0) + 1); }
    for (let s = 0; s <= TURN; s++) for (let f = 0; f <= LAST; f++) expect(seen.get(`${s}|${f}`), `string ${s}, fret ${f}`).toBe(1); expect(seen.size).toBe(6 * (LAST + 1) + 2);
  });
  it('the picture of the tape: each turn starts where its last note comes round to, its edge lies on the next turn, and at the end the top two strings have moved one fret and no other', () => {
    expect(TAPE.length).toBe(LAST + 2); const near = (a: number[], b: number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 4));
    for (let n = 0; n < LAST; n++) { for (let i = 1; i <= TURN; i++) near(laidAt(n, n * TURN + i - 1, 1, 0), laidAt(n + 1, (n + 1) * TURN + i - 1, 0, 0));
      for (let i = 0; i <= TURN; i++) { near(laidAt(n + 1, (n + 1) * TURN + i, 0, 1), i < 2 ? laidAt(n, n * TURN + i, 0, 0) : laidAt(n + 1, (n + 1) * TURN + i, 0, 0)); }
      for (const h of [1, 3]) near(looseAt((n + 1) * TURN + h, 0, { ...stageAt(n + 1.5), laid: n, round: 1 }), laidAt(n + 1, (n + 1) * TURN + h, 0, 0)); }
  });
});
