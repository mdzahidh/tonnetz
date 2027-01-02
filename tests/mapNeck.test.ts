// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the 3D picture of it.
import { describe, expect, it } from 'vitest';
import { fret, mod, tri } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { chordOf } from '../src/models/chordText';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, spotAt, stepAt, stripNames, triSpots, turnNames, turnSpot } from '../src/models/mapNeck';
import { END, PAIR, PAIRED, PROGRESSION, TAPE, TUNED, TURNS, laidAt, litAt, lowOf, mapAt, placesOf, sceneAt, tapeAt } from '../src/book/figures/tapeNeck';
import { ACROSS, HT, OUT, W, laid, seen, toScene, type Mark } from '../src/book/figures/neckPaint';
import { OUTLINE, lane, neckMesh, pastTuner, postOf, wire } from '../src/book/figures/neckShape';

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
    expect(STRIP.flat().sort()).toEqual([0, 1, 2, 3, 4, 5]); const from = (f: number) => pointAt({ s: STRIP[0][0], f }), [a0, b0] = from(0); expect(from(1)).toEqual([a0 - 1, b0 - 1]); expect(fret(from(3))).toBe(fret([a0 - 3, b0]));      // (one row down a fret; three frets up, the row it began on, three 5ths to the left)
    for (let f = 0; f <= 12; f++) { const [a, b] = from(f), ns = stripNames(f); ns.forEach((n, i) => { expect(fret([a + i, b])).toBe(pcOf(n)); for (const s of STRIP[i]) expect(mod(TUNING[s] + f, 12)).toBe(pcOf(n)); if (i) expect('CGDAEBF'.indexOf(n[0])).toBe(('CGDAEBF'.indexOf(ns[i - 1][0]) + 1) % 7); }); }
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
  it('why one major 3rd (F402): five 4ths are 25 half steps, as tuned it is 24, two octaves; the F barre, 1 3 3 2 1 1, has strings 6, 2 and 1 under the finger; in 4ths throughout its top two notes lie one fret behind it, and the finger holds a half step, which no major or minor chord has', () => {
    const steps = TUNING.slice(1).map((m, i) => m - TUNING[i]), fourths = TUNING.map((_, s) => TUNING[0] + 5 * s); expect(steps.sort()).toEqual([4, 5, 5, 5, 5]); expect(TUNING[5] - TUNING[0]).toBe(24); expect(fourths[5] - fourths[0]).toBe(25); expect([...allFourths()].reverse().map(pcOf)).toEqual(fourths.map(m => mod(m, 12)));
    const shape = [1, 3, 3, 2, 1, 1], sound = shape.map((f, s) => TUNING[s] + f); expect(sound.map(m => mod(m, 12))).toEqual(['F', 'C', 'F', 'A', 'C', 'F'].map(pcOf)); expect(new Set(sound.map(m => mod(m, 12)))).toEqual(new Set(chordOf('F')!.notes.map(pcOf))); expect(sound.map((m, s) => m - fourths[s])).toEqual([1, 3, 3, 2, 0, 0]);
    expect([fourths[0] + 1, fourths[5] + 1].map(m => mod(m, 12))).toEqual(['F', 'F♯'].map(pcOf)); for (const third of [3, 4]) { const t = [0, third, 7]; for (const a of t) for (const b of t) expect(mod(a - b, 12)).not.toBe(1); }
  });
  const REST = { yaw: 0, pitch: 0 };
  const gap = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i])), near = (a: number[], b: number[], d = 4) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], d));
  it('the strips in space: one to a fret; each is laid edge to edge on the next, which starts on the note it ends on; at the end strings 1 and 2 have moved one fret and no other', () => {
    expect(TAPE.length).toBe(LAST + 1);
    for (let n = 0; n <= LAST; n++) { const { notes } = TAPE[n], row = notes.filter(y => !y.b).map(y => y.name); expect(row).toEqual(turnNames(LAST - n)); if (n < LAST) { expect(pcOf(TAPE[n + 1].notes.find(y => !y.b && !y.i)!.name)).toBe(pcOf(row[TURN])); expect(notes.filter(y => y.b).map(y => y.name)).toEqual(turnNames(LAST - n - 1)); }
      for (let i = 0; i <= TURN; i++) { if (n < LAST) near(laidAt(n, i, 1, 0), laidAt(n + 1, i, 0, 0)); if (n) near(laidAt(n, i, 0, 1), i < 2 ? laidAt(n - 1, i, 0, 0) : laidAt(n, i, 0, 0)); } }
  });
  it('the tape (F397): one piece from the neck to the map, where the map opens; it lies on the neck up to where it has come, hangs from there, is never stretched or squeezed by more than a tenth, and never jumps; it rips only at string 6', () => {
    let was: number[][] | null = null, c0 = -1;
    for (let t = 0.01; t < TURNS + 0.33; t += 0.01) { const s = tapeAt(t), f = s.free!, on = (g: number, b: number) => f.at(g, b).p, say = `time ${t.toFixed(2)}`; expect(f, say).toBeTruthy(); expect(s.open).toEqual([0, f.g1]);
      for (const b of [0, 0.5, 1]) near(on(f.g1, b), mapAt(f.g1, b, s.slid), 3);
      expect(Math.abs(f.span / f.long - 1), say).toBeLessThan(0.1); const ps = [0, 0.2, 0.4, 0.6, 0.8, 1].map(v => on(f.g0 + v * (f.g1 - f.g0), 0.5)); if (was) ps.forEach((p, i) => expect(gap(p, was![i]), say).toBeLessThan(18)); was = ps;
      if (s.c >= 0 && !f.ripped && t < TURNS) { expect(f.g0).toBeCloseTo(s.n * TURN + s.c, 6); for (const b of [0, 1]) expect(gap(on(f.g0, b), laidAt(s.n, s.c, b, 0)), say).toBeLessThan(0.6); if (c0 >= 0) expect(s.c).toBeGreaterThanOrEqual(c0 - 1e-9); }
      if (f.ripped && t < TURNS) { expect(s.c).toBe(TURN); expect(f.g0).toBe((s.n + 1) * TURN); } c0 = s.c; }
    for (const t of [0, TURNS + 0.43, PAIR, TUNED, END]) expect(tapeAt(t).free).toBe(null);
    // (it hangs in front of the map, never through it, and before the neck)
    for (let t = 0.05; t < TURNS; t += 0.05) { const f = tapeAt(t).free!, map = mapAt(0, 0, 0)[2]; for (let g = f.g0; g <= f.g1; g += 0.5) for (const b of [0, 1]) expect(f.at(g, b).p[2], `time ${t.toFixed(2)}, note ${g}`).toBeGreaterThan(map - 0.6); }
  });
  it('every name lies in the surface it is written on (F397): on the neck along the strings, on the map along its rows; it reads from either side, and never upside down', () => {
    const flat = (m: Mark, v = REST) => laid(m, v), names = (t: number) => sceneAt(t, null).marks.filter(m => m.kind === 'note'); for (const m of names(TUNED).filter(x => x.pull === 5)) { expect(m.out).toBe(OUT); expect(m.up).toBe(ACROSS); const [a, b, c, d] = flat(m); expect(Math.hypot(a - 1, b, c, d - 1), 'faces the reader, not the neck').toBeGreaterThan(0.08); expect(a).toBeGreaterThan(0.7); expect(d).toBeGreaterThan(0.7); expect(Math.abs(c)).toBeLessThan(0.4); }
    for (const m of names(0)) { const [a, b, c, d] = flat(m); near([a, b, c, d], [1, 0, 0, 1], 2); }
    for (let t = 0.1; t < TURNS; t += 0.1) for (const m of sceneAt(t, null).marks) { const o = m.out ?? [0, 0, 1], u = m.up ?? [0, 1, 0]; expect(Math.hypot(...o)).toBeCloseTo(1, 3); expect(Math.hypot(...u)).toBeCloseTo(1, 3); expect(o[0] * u[0] + o[1] * u[1] + o[2] * u[2]).toBeCloseTo(0, 3); for (const yaw of [0, 1, 2.5]) { const [a, b, c, d] = flat(m, { yaw, pitch: 0.4 }); expect(d).toBeGreaterThan(-0.05); expect(a * d - b * c, 'mirrored').toBeGreaterThan(-1e-6); } }
  });
  it('while the strip is drawn off, the map is open where it was; no note of the neck is missing; at the end the map is whole, and each spot of the neck has its own note and no other', () => {
    expect(sceneAt(0, null).faces.some(f => f.tear)).toBe(false); { const torn = sceneAt(1, null).faces.filter(f => f.kind === 0 && f.tear); expect(torn.length).toBeGreaterThan(0); expect(torn.every(f => f.tear!.lo > TURN || f.tear!.hi === 0)).toBe(true); }
    for (let k = 1; k <= TURNS; k++) { const on = sceneAt(k, null).marks.filter(m => m.pull === 5); expect(on.length).toBe([12, 18, 24, 26][k - 1]); expect(new Set(on.map(m => m.p.map(x => x.toFixed(2)).join())).size).toBe(on.length); }
    const s = sceneAt(END, litAt(END, 'C')), on = s.marks.filter(m => m.pull === 5), at = on.map(m => { const hits = TUNING.flatMap((_, g) => Array.from({ length: LAST + 2 }, (_, f) => ({ s: g, f }))).filter(({ s: g, f }) => { const x = f ? (wire(f - 1) + wire(f)) / 2 + 1 : -10, q = toScene([x, lane(5 - g, x), 2.7]); return Math.hypot(...q.map((v, i) => v - m.p[i])) < 0.01; }); expect(hits.length, m.name).toBe(1); expect(mod(TUNING[hits[0].s] + hits[0].f, 12)).toBe(pcOf(m.name)); return `${hits[0].s}|${hits[0].f}`; });
    expect(new Set(at).size).toBe(26); expect(at.length).toBe(26); expect(s.faces.some(f => f.tear && !f.kind)).toBe(false); expect(s.bars.length).toBe(3 * placesOf('C').length); expect(placesOf('C').length).toBe(2);
    const px = on.map(m => seen(m.p, REST)); px.forEach((a, i) => px.slice(0, i).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * 3.1 * Math.min(a.mm, b.mm) * 1.05)));
  });
  it('tuning strings 1 and 2 (F398): a triangle on strings 4 3 2 falls flat if it is major and bends if it is minor, one on 3 2 1 the other way round, at every fret; the two lit are one of each, at one fret, and keep their notes', () => {
    const flat = (q: { f: number }[]) => new Set(q.map(y => y.f)).size === 1; let n = 0;
    for (const x of SPOTS) for (const kind of ['up', 'dn'] as const) { const q = triSpots(kind, ...(pointAt(x) as [number, number]), 24); if (!q) continue; const top = q[2].s; if (top < 4) expect(flat(q)).toBe(false); else { expect(flat(q), `${kind} up to string ${6 - top}, fret ${q[0].f}`).toBe((top === 4) === (kind === 'up')); n++; } } expect(n).toBeGreaterThan(40);
    expect(PAIRED.map(x => [x.name, x.up, x.q.map(y => 6 - y.s).join(' '), x.q.map(y => y.f).join(' ')])).toEqual([['A', true, '4 3 2', '2 2 2'], ['F♯m', false, '3 2 1', '2 2 2']]); for (const x of PAIRED) expect(new Set(x.q.map(y => mod(TUNING[y.s] + y.f, 12)))).toEqual(new Set(chordOf(x.name)!.notes.map(pcOf)));
    // (lit before the tuning starts, each with an area; after it, each is a line across the neck)
    const area = (t: number) => sceneAt(t, litAt(t)).faces.filter(f => f.kind === 2).map(({ p: [a, b, c] }) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; });
    for (let t = 0; t < PAIR - 0.3; t += 0.1) { expect(litAt(t, 'G')).toBe(null); expect(sceneAt(t, litAt(t)).bars.length).toBe(0); } expect(litAt(PAIR)!.chords).toEqual(['A', 'F♯m']); expect(area(PAIR).length).toBe(2); for (const m of sceneAt(PAIR, litAt(PAIR)).marks.filter(m => m.state === 'root' || m.state === 'tone')) expect(['A', 'C♯', 'E', 'F♯']).toContain(m.name); for (const a of area(PAIR)) expect(a).toBeGreaterThan(80); for (const a of area(TUNED)) expect(a).toBeLessThan(6);
    // (F403: each in its own color, major and minor; flat, the two lines lie on either side of the notes they share)
    for (const at of [PAIR, TUNED]) { const s = sceneAt(at, litAt(at)); expect(s.bars.map(b => b.up)).toEqual([true, true, true, false, false, false]); expect(s.marks.filter(m => m.state === 'root').map(m => [m.name, !!m.down]).filter((x, i, l) => l.findIndex(y => y[0] === x[0]) === i).sort()).toEqual([['A', false], ['F♯', true]]); } { const [a, b] = [0, 3].map(i => sceneAt(TUNED, litAt(TUNED)).bars[i].a); expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(7); }
  });
  it('it closes with vi ii V I of a key on the lower strings (F398): up a 4th, down a 5th, up a 4th, in sound too; each a full triangle, the minor ones in the 1st inversion and the major in the 2nd; the map is then whole, and that key’s own', () => {
    expect(PROGRESSION).toEqual(['Dm', 'Gm', 'C', 'F']); const at = PROGRESSION.map(c => lowOf(c)), sound = at.map(l => l[0].q.map(y => TUNING[y.s] + y.f)), roots = sound.map((m, i) => m.find(x => mod(x, 12) === pcOf(chordOf(PROGRESSION[i])!.notes[0]))!); expect(at.map(l => l.length)).toEqual([1, 1, 1, 1]); expect(roots.slice(1).map((x, i) => x - roots[i])).toEqual([5, -7, 5]);
    expect(at.map(([x]) => `${x.q.map(y => 6 - y.s).join('')} ${x.q.map(y => y.f).join('')}`)).toEqual(['654 100', '543 100', '654 332', '543 332']); sound.forEach((m, i) => expect([m[1] - m[0], m[2] - m[1]]).toEqual(PROGRESSION[i].endsWith('m') ? [4, 5] : [5, 4]));
    PROGRESSION.forEach((c, i) => { const lit = litAt(TUNED + i + 1)!, s = sceneAt(TUNED + i + 1, lit); expect(lit.chords).toEqual([c]); expect(s.bars.length).toBe(3); expect(s.faces.some(f => f.tear && !f.kind)).toBe(false); const map = s.faces.filter(f => !f.kind), on = map.filter(f => f.lit); expect(on.length).toBeGreaterThan(0); expect(on.every(f => f.name === c && f.pale === 0)).toBe(true);
      const names = s.marks.filter(m => m.kind === 'note' && !m.out); for (const m of names.filter(m => m.state)) expect(chordOf(c)!.notes).toContain(m.name); for (const m of s.marks) expect(m.name).not.toMatch(/^(C♭|F♭|E♯|B♯)/);
      const own = new Set(map.filter(f => f.pale === 0).map(f => f.name)); for (const x of ['F', 'Gm', 'Am', 'B♭', 'C', 'Dm']) expect(own.has(x), x).toBe(true); });
    expect(litAt(END, 'B♭')!.chords).toEqual(['B♭']); expect(litAt(END, 'B♭')!.on).toEqual(placesOf('B♭'));
  });
  it('the neck is in true proportion: an inch between the tuners in a line about 15° off the strings, each string straight to its post; the picture at rest holds all of the headstock, the strings’ letters and every note', () => {
    for (let i = 0; i < 5; i++) { const [a, b] = [postOf(i), postOf(i + 1)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(25); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(27); } const [p, q] = [postOf(0), postOf(5)], slope = (Math.atan2(p[1] - q[1], q[0] - p[0]) * 180) / Math.PI; expect(slope).toBeGreaterThan(14); expect(slope).toBeLessThan(17); for (let i = 0; i < 6; i++) expect(postOf(i)[1]).toBeCloseTo(lane(i, 0), 6);
    const inside = (x: [number, number, number]) => { const { x: u, y: v } = seen(toScene(x), REST); expect(u).toBeGreaterThan(4); expect(u).toBeLessThan(W - 4); expect(v).toBeGreaterThan(181); expect(v).toBeLessThan(HT - 4); }; for (const [x, y] of OUTLINE) inside([x, y, -8]); for (let i = 0; i < 6; i++) inside(pastTuner(i, 42)); inside([wire(4) - 15, lane(0, 130), 3]);
    const m = neckMesh(); expect(m.corners / 3).toBeLessThan(30000); expect(m.data.every(Number.isFinite)).toBe(true);
    // (the headstock's face has no gap: its flat triangles cover the outline, less the rolled edge)
    let face = 0; for (let i = 0; i < m.data.length; i += 24) { const d = m.data.subarray(i, i + 24); if ([2, 10, 18].every(j => Math.abs(d[j] + 8) < 1e-4) && d[5] > 0.999 && d[6] === 0) face += Math.abs((d[8] - d[0]) * (d[17] - d[1]) - (d[9] - d[1]) * (d[16] - d[0])) / 2; }
    const head = OUTLINE.filter(q => q[0] < -26), area = Math.abs(head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2, round = head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + Math.hypot(q[0] - r[0], q[1] - r[1]); }, 0); expect(Math.abs(face - (area - round * 1.6))).toBeLessThan(area * 0.02);
  });
});
