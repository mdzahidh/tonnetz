// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the picture on its frets.
import { describe, expect, it } from 'vitest';
import { fret, mod, tri } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, spotAt, stepAt, stripAt, stripNames, triSpots, turnNames, turnSpot } from '../src/models/mapNeck';
import { CLOSING, END, TAPE, TUNED, TURNS, flight, laidAt, litAt, placesOf, sceneAt } from '../src/book/figures/tapeNeck';
import { HT, W, seen, toScene } from '../src/book/figures/neckPaint';
import { OUTLINE, lane, neckMesh, pastTuner, postOf, wire } from '../src/book/figures/neckShape';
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
  it('tuned as it is, the tape has every spot from the nut to the 3rd fret once, each with its own note, and across a fret it ends on the note it began with', () => {
    const seen = new Map<string, number>(); for (let t = CHAIN[0]; t <= CHAIN[1] + 1; t++) for (const [n, i] of [[Math.floor(t / TURN), t % TURN], ...(t % TURN ? [] : [[t / TURN - 1, TURN]])]) { if (n < 0 || (t > CHAIN[1])) continue; const q = turnSpot(n, i, true); expect(mod(TUNING[q.s] + q.f, 12)).toBe(pcOf(turnNames(LAST - n)[i])); seen.set(`${q.s}|${q.f}`, (seen.get(`${q.s}|${q.f}`) ?? 0) + 1); }
    for (let s = 0; s <= TURN; s++) for (let f = 0; f <= LAST; f++) expect(seen.get(`${s}|${f}`), `string ${s}, fret ${f}`).toBe(1); expect(seen.size).toBe(6 * (LAST + 1) + 2);
  });
  const REST = { yaw: 0, pitch: 0 };
  it('the strips in space: one to a fret; each is laid edge to edge on the next, which starts on the note it ends on; on its way it leaves the map and ends where it is laid; at the end strings 1 and 2 have moved one fret and no other', () => {
    expect(TAPE.length).toBe(LAST + 1); const near = (a: number[], b: number[], d = 4) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], d)), gap = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
    for (let n = 0; n <= LAST; n++) { const { notes } = TAPE[n], row = notes.filter(y => !y.b).map(y => y.name), fly = flight(n, 1, 0), off = flight(n, 0, 0); expect(row).toEqual(turnNames(LAST - n)); if (n < LAST) { expect(pcOf(TAPE[n + 1].notes.find(y => !y.b && !y.i)!.name)).toBe(pcOf(row[TURN])); expect(notes.filter(y => y.b).map(y => y.name)).toEqual(turnNames(LAST - n - 1)); }
      for (let i = 0; i <= TURN; i++) { near(fly(i, 0), laidAt(n, i, 0, 0)); if (n < LAST) near(laidAt(n, i, 1, 0), laidAt(n + 1, i, 0, 0)); if (n) near(laidAt(n, i, 0, 1), i < 2 ? laidAt(n - 1, i, 0, 0) : laidAt(n, i, 0, 0)); if (i) expect(gap(off(i, 0), off(i - 1, 0))).toBeCloseTo(gap(off(1, 1), off(0, 1)), 4); }
      for (let q = 0; q < 1; q += 0.02) { const a = flight(n, q, 0), b = flight(n, q + 0.02, 0); for (const i of [0, 5]) for (const c of [0, 1]) expect(gap(a(i, c), b(i, c)), `strip ${n}, ${q.toFixed(2)}`).toBeLessThan(26); } }      // (it never jumps)
  });
  it('the strip on its way starts exactly where the map had it, and the map has a hole there; while it flies and after, no note of the neck is missing; at the end the map is whole, and each spot of the neck has its own note and no other', () => {
    const start = sceneAt(0.021, null).faces.filter(f => f.kind === 1), home = sceneAt(0, null).faces.filter(f => f.kind === 0); expect(start.length).toBeGreaterThan(0); const corner = flight(0, 0, 0)(1, 0); expect(home.some(f => f.p.some(q => Math.hypot(q[0] - corner[0], q[1] - corner[1], q[2] - corner[2]) < 0.05))).toBe(true);
    expect(sceneAt(0, null).faces.some(f => f.tear)).toBe(false); expect(sceneAt(1, null).faces.filter(f => f.kind === 0 && f.tear).every(f => f.tear!.lo > 4)).toBe(true);
    for (let k = 1; k <= TURNS; k++) { const on = sceneAt(k, null).marks.filter(m => m.pull === 5); expect(new Set(on.map(m => m.p.map(x => x.toFixed(2)).join())).size).toBe(on.length); }
    const s = sceneAt(END, 'C'), on = s.marks.filter(m => m.pull === 5), at = on.map(m => { const hits = TUNING.flatMap((_, g) => Array.from({ length: LAST + 2 }, (_, f) => ({ s: g, f }))).filter(({ s: g, f }) => { const x = f ? (wire(f - 1) + wire(f)) / 2 + 1 : -10, q = toScene([x, lane(5 - g, x), 2.7]); return Math.hypot(...q.map((v, i) => v - m.p[i])) < 0.01; }); expect(hits.length, m.name).toBe(1); expect(mod(TUNING[hits[0].s] + hits[0].f, 12)).toBe(pcOf(m.name)); return `${hits[0].s}|${hits[0].f}`; });
    expect(new Set(at).size).toBe(26); expect(at.length).toBe(26); expect(s.faces.some(f => f.tear && !f.kind)).toBe(false); expect(s.bars.length).toBe(3 * placesOf('C').length); expect(placesOf('C').length).toBe(2);
    const px = on.map(m => seen(m.p, REST)); px.forEach((a, i) => px.slice(0, i).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * 3.45 * Math.min(a.mm, b.mm) * 0.97)));
  });
  it('no chord is lit till the neck is tuned; then it closes with a major triangle, the 2nd inversion, and a minor one, the 1st', () => {
    for (let t = 0; t <= TUNED; t += 0.1) { expect(litAt(t, 'G')).toBe(null); const s = sceneAt(t, litAt(t)); expect(s.bars.length).toBe(0); expect(s.marks.some(m => m.state === 'root' || m.state === 'tone')).toBe(false); }
    expect(CLOSING).toEqual(['C', 'Am']); expect([litAt(TUNED + 1), litAt(END), litAt(END, 'F')]).toEqual(['C', 'Am', 'F']); expect(CLOSING.map(c => placesOf(c)[0].q.map(({ s, f }) => mod(TUNING[s] + f, 12)))).toEqual([[7, 0, 4], [0, 4, 9]]);
  });
  it('the neck is in true proportion: an inch between the tuners in a line about 15° off the strings, each string straight to its post; the picture at rest holds all of the headstock, the strings’ letters and every note', () => {
    for (let i = 0; i < 5; i++) { const [a, b] = [postOf(i), postOf(i + 1)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(25); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(27); } const [p, q] = [postOf(0), postOf(5)], slope = (Math.atan2(p[1] - q[1], q[0] - p[0]) * 180) / Math.PI; expect(slope).toBeGreaterThan(14); expect(slope).toBeLessThan(17); for (let i = 0; i < 6; i++) expect(postOf(i)[1]).toBeCloseTo(lane(i, 0), 6);
    const inside = (x: [number, number, number]) => { const { x: u, y: v } = seen(toScene(x), REST); expect(u).toBeGreaterThan(4); expect(u).toBeLessThan(W - 4); expect(v).toBeGreaterThan(150); expect(v).toBeLessThan(HT - 4); }; for (const [x, y] of OUTLINE) inside([x, y, -8]); for (let i = 0; i < 6; i++) inside(pastTuner(i, 42)); inside([wire(4) - 15, lane(0, 130), 3]);
    const m = neckMesh(); expect(m.corners / 3).toBeLessThan(30000); expect(m.data.every(Number.isFinite)).toBe(true);
    // (the headstock's face has no gap: its flat triangles cover the outline, less the rolled edge)
    let face = 0; for (let i = 0; i < m.data.length; i += 24) { const d = m.data.subarray(i, i + 24); if ([2, 10, 18].every(j => Math.abs(d[j] + 8) < 1e-4) && d[5] > 0.999 && d[6] === 0) face += Math.abs((d[8] - d[0]) * (d[17] - d[1]) - (d[9] - d[1]) * (d[16] - d[0])) / 2; }
    const head = OUTLINE.filter(q => q[0] < -26), area = Math.abs(head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2, round = head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + Math.hypot(q[0] - r[0], q[1] - r[1]); }, 0); expect(Math.abs(face - (area - round * 1.6))).toBeLessThan(area * 0.02);
  });
});
