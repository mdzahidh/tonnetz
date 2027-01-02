// Where the map lies on the neck (models/mapNeck.ts, F390, KB-23): every spot one point, every step what it is called, and the 3D picture of it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fret, mod, tri } from '../src/core/cd';
import { TUNING } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { keyNotes } from '../src/models/scales';
import { chordOf } from '../src/models/chordText';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, spotAt, stepAt, stripNames, triSpots, turnNames, turnSpot } from '../src/models/mapNeck';
import { AFTER, BEFORE, END, MENDED, MOVED, PAIR, PAIRED, PROGRESSION, RETUNED, STRIPS, TAPE, TUNED, TURNED, TURNS, UP, WHY, arrowAt, laidAt, litAt, lowOf, mapAt, movesAt, onNeck, placesOf, sceneAt, tapeAt, type By } from '../src/book/figures/tapeNeck';
import { ACROSS, HT, OUT, W, laid, onNeckAt, seen, toScene, type Mark } from '../src/book/figures/neckPaint';
import { OUTLINE, half, lane, neckMesh, pastTuner, postOf, wire } from '../src/book/figures/neckShape';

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
  it('tuned as it is, the tape has every spot from the nut to the 5th fret once, each with its own note, and across a fret it ends on the note it began with', () => {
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
    for (let t = TURNED + 0.01; t < TURNS + 0.29; t += 0.01) { const s = tapeAt(t), f = s.free!, on = (g: number, b: number) => f.at(g, b).p, say = `time ${t.toFixed(2)}`; expect(f, say).toBeTruthy(); expect(s.open).toEqual([0, f.g1]);
      for (const b of [0, 0.5, 1]) near(on(f.g1, b), mapAt(f.g1, b, s.slid), 3);
      expect(Math.abs(f.span - f.long), say).toBeLessThan(Math.max(1, f.long * 0.1)); const ps = [0, 0.2, 0.4, 0.6, 0.8, 1].map(v => on(f.g0 + v * (f.g1 - f.g0), 0.5)); if (was) ps.forEach((p, i) => expect(gap(p, was![i]), say).toBeLessThan(18)); was = ps;
      if (s.c >= 0 && !f.ripped && t < TURNS) { expect(f.g0).toBeCloseTo(s.n * TURN + s.c, 6); for (const b of [0, 1]) expect(gap(on(f.g0, b), laidAt(s.n, s.c, b, 0)), say).toBeLessThan(0.6); if (c0 >= 0) expect(s.c).toBeGreaterThanOrEqual(c0 - 1e-9); }
      if (f.ripped && t < TURNS) { expect(s.c).toBe(TURN); expect(f.g0).toBe((s.n + 1) * TURN); } c0 = s.c; }
    for (const t of [0, TURNED, TURNS + 0.31, PAIR, TUNED, END]) expect(tapeAt(t).free).toBe(null);
    // (it hangs in front of the map, and before the neck and its strings, never through either)
    for (let t = TURNED + 0.03; t < TURNS + 0.28; t += 0.03) { const f = tapeAt(t).free!, map = mapAt(0, 0, 0)[2]; for (let g = f.g0; g <= f.g1; g += 0.5) for (const b of [0, 1]) { const p = f.at(g, b).p, [x, y, z] = onNeckAt(p), say = `time ${t.toFixed(2)}, note ${g}`; if (seen(p, REST).y > 264) expect(p[2], say).toBeGreaterThan(map - 0.6); if (x > -20 && Math.abs(y) < half(x)) expect(z, say).toBeGreaterThan(2.4); } }
  });
  it('the map lies turned over below the neck (F404): a 5th to the left, its triangles still the right way up; given a quarter turn it is the neck, so the tape runs to it without a fold; whole again, it is turned back, and stays so (F408)', () => {
    const at = (g: number, b: number) => mapAt(g, b, 0), d = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1]], [fifth, up] = [d(at(1, 0), at(0, 0)), d(at(0, 1), at(0, 0))]; expect(fifth[0]).toBeLessThan(0); expect(fifth[1]).toBeCloseTo(0, 6); expect(up[1]).toBeGreaterThan(0);
    const turn = (a: number[], b: number[]) => Math.sign(a[0] * b[1] - a[1] * b[0]), onIt = (i: number, b: number) => laidAt(1, i, b, 0); expect(turn(d(onIt(3, 0), onIt(2, 0)), d(onIt(2, 1), onIt(2, 0)))).toBe(turn(fifth, up));      // (the same way round: no side of it is turned under)
    for (let t = TURNED + 0.32; t < TURNS; t += 0.05) { const f = tapeAt(t).free!; if (f.ripped || tapeAt(t).c < 0) continue; for (let v = 0; v <= 1; v += 0.1) expect(f.at(f.g0 + v * (f.g1 - f.g0), 0.5).out[2], `time ${t.toFixed(2)}`).toBeLessThan(0); }
    const x = (t: number, name: string) => sceneAt(t, null).faces.filter(f => !f.kind && f.name === name).map(f => (f.p[0][0] + f.p[1][0] + f.p[2][0]) / 3), mid = (l: number[]) => l.sort((a, b) => Math.abs(a) - Math.abs(b))[0]; expect(mid(x(0, 'C'))).toBeLessThan(Math.max(...x(0, 'G'))); for (const t of [0, MENDED, PAIR, END]) expect(x(t, 'Am').some(u => x(t, 'Em').some(v => v > u && v - u < 25))).toBe(true); expect(x(TURNED, 'Am').some(u => x(TURNED, 'Em').some(v => v < u && u - v < 25))).toBe(true);
  });
  it('at every stop, all of it is in the picture (F408): the map’s four rows, the headstock with its letters, and every note on the neck; the map stands clear below the neck', () => {
    for (const [t, s] of [...Array.from({ length: END + 1 }, (_, t) => [t, sceneAt(t, litAt(t))] as const), ...Array.from({ length: MOVED + 1 }, (_, u) => [END + 1 + u, movesAt(u)] as const)]) { const ms = s.marks.filter(m => (m.alpha ?? 1) > 0.5 && (m.kind !== 'note' || m.out === OUT || t < TURNED + 1 || t >= MENDED)); for (const m of ms) { const q = seen(m.p, REST), r = m.size * q.mm, say = `${m.name} at ${t}`; expect(q.y + r, say).toBeLessThan(HT); expect(q.y - r, say).toBeGreaterThan(0); expect(q.x + r, say).toBeLessThan(W + 1); expect(q.x - r, say).toBeGreaterThan(-1); }
      for (const a of s.arrows) for (const p of a.ps) { const q = seen(p, REST); expect(q.y, `arrow at ${t}`).toBeGreaterThan(4); expect(q.x).toBeLessThan(W - 4); }
      if (t <= TURNED || t >= MENDED) { const y = (on: boolean) => ms.filter(m => m.kind !== 'chord' && (m.out === OUT) === on).map(m => seen(m.p, REST).y); expect(Math.min(...y(false)) - Math.max(...y(true))).toBeGreaterThan(40); expect(new Set(y(false).map(v => Math.round(v))).size).toBe(4); } }
  });
  it('what is nearer hides what is behind it, names too (F404): nothing is lifted more than a millimeter and a half toward the eye, and a note that is down under hanging tape is farther than the tape', () => {
    const eye = (p: readonly number[]) => seen(p as [number, number, number], REST); let under = 0;
    for (let t = 0; t <= END; t += 0.25) for (const m of sceneAt(t, litAt(t)).marks) expect(m.pull).toBeLessThanOrEqual(1.5);
    for (let t = TURNED + 0.1; t < TURNS; t += 0.1) { const s = sceneAt(t, null), fly = s.faces.filter(f => f.fly && f.p.every(p => onNeckAt(p)[2] > 6)).map(f => f.p.map(eye)); for (const m of s.marks.filter(m => m.out === OUT && m.kind === 'note' && m.up === ACROSS)) { const q = eye(m.p); for (const [a, b, c] of fly) { const w = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), u = ((q.x - a.x) * (c.y - a.y) - (q.y - a.y) * (c.x - a.x)) / w, v = ((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / w; if (!(u > 0 && v > 0 && u + v < 1)) continue; under++; expect(q.deep - m.pull, `${m.name} at ${t.toFixed(1)}`).toBeGreaterThan(a.deep + u * (b.deep - a.deep) + v * (c.deep - a.deep)); } } } expect(under).toBeGreaterThan(0);
  });
  it('every name lies in the surface it is written on (F397): on the neck along the strings, on the map along its rows; it reads from either side, and never upside down', () => {
    const flat = (m: Mark, v = REST) => laid(m, v), names = (t: number) => sceneAt(t, null).marks.filter(m => m.kind === 'note'); for (const m of names(TUNED).filter(x => x.out === OUT && x.state !== 'step')) { expect(m.out).toBe(OUT); expect(m.up).toBe(ACROSS); const [a, b, c, d] = flat(m); expect(Math.hypot(a - 1, b, c, d - 1), 'faces the reader, not the neck').toBeGreaterThan(0.08); expect(a).toBeGreaterThan(0.7); expect(d).toBeGreaterThan(0.7); expect(Math.abs(c)).toBeLessThan(0.4); }
    for (const m of names(0)) { const [a, b, c, d] = flat(m); near([a, b, c, d], [1, 0, 0, 1], 2); }
    for (let t = 0.1; t < TURNS + 0.28; t += 0.1) for (const m of sceneAt(t, null).marks) { const o = m.out ?? [0, 0, 1], u = m.up ?? [0, 1, 0]; expect(Math.hypot(...o)).toBeCloseTo(1, 3); expect(Math.hypot(...u)).toBeCloseTo(1, 3); expect(o[0] * u[0] + o[1] * u[1] + o[2] * u[2]).toBeCloseTo(0, 3); for (const yaw of [0, 1, 2.5]) { const [a, b, c, d] = flat(m, { yaw, pitch: 0.4 }); expect(d).toBeGreaterThan(-0.05); expect(a * d - b * c, 'mirrored').toBeGreaterThan(-1e-6); } }
  });
  it('while the strip is drawn off, the map is open where it was; no note of the neck is missing; at the end the map is whole, and each spot of the neck has its own note and no other', () => {
    expect(sceneAt(0, null).faces.some(f => f.tear)).toBe(false); { const torn = sceneAt(TURNED + 1, null).faces.filter(f => f.kind === 0 && f.tear); expect(torn.length).toBeGreaterThan(0); expect(torn.every(f => f.tear!.lo > TURN || f.tear!.hi === 0)).toBe(true); }
    for (let k = 1; k <= STRIPS; k++) { const on = sceneAt(TURNED + k, null).marks.filter(m => m.out === OUT && m.kind === 'note'); expect(on.length).toBe([12, 18, 24, 30, 36, 38][k - 1]); expect(new Set(on.map(m => m.p.map(x => x.toFixed(2)).join())).size).toBe(on.length); }
    const s = sceneAt(END, litAt(END, 'C')), on = s.marks.filter(m => m.out === OUT && m.kind === 'note' && !m.state), at = on.map(m => { const hits = TUNING.flatMap((_, g) => Array.from({ length: LAST + 2 }, (_, f) => ({ s: g, f }))).filter(({ s: g, f }) => { const q = onNeck(5 - g, f); return Math.hypot(...q.map((v, i) => v - m.p[i])) < 0.01; }); expect(hits.length, m.name).toBe(1); expect(mod(TUNING[hits[0].s] + hits[0].f, 12)).toBe(pcOf(m.name)); return `${hits[0].s}|${hits[0].f}`; });
    expect(new Set(at).size).toBe(38); expect(at.length).toBe(38); expect(s.faces.some(f => f.tear && !f.kind)).toBe(false); expect(s.bars.length).toBe(3 * placesOf('C').length); expect(placesOf('C').length).toBe(3);
    const px = on.map(m => seen(m.p, REST)); px.forEach((a, i) => px.slice(0, i).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * 3.1 * Math.min(a.mm, b.mm) * 1.05)));
  });
  it('tuning strings 1 and 2 (F398): a triangle on strings 4 3 2 falls flat if it is major and bends if it is minor, one on 3 2 1 the other way round, at every fret; the two lit are one of each, at one fret, and keep their notes', () => {
    const flat = (q: { f: number }[]) => new Set(q.map(y => y.f)).size === 1; let n = 0;
    for (const x of SPOTS) for (const kind of ['up', 'dn'] as const) { const q = triSpots(kind, ...(pointAt(x) as [number, number]), 24); if (!q) continue; const top = q[2].s; if (top < 4) expect(flat(q)).toBe(false); else { expect(flat(q), `${kind} up to string ${6 - top}, fret ${q[0].f}`).toBe((top === 4) === (kind === 'up')); n++; } } expect(n).toBeGreaterThan(40);
    expect(PAIRED.map(x => [x.name, x.up, x.q.map(y => 6 - y.s).join(' '), x.q.map(y => y.f).join(' ')])).toEqual([['A', true, '4 3 2', '2 2 2'], ['F♯m', false, '3 2 1', '2 2 2']]); for (const x of PAIRED) expect(new Set(x.q.map(y => mod(TUNING[y.s] + y.f, 12)))).toEqual(new Set(chordOf(x.name)!.notes.map(pcOf)));
    // (lit before the tuning starts, each with an area; after it, each is a line across the neck)
    const area = (t: number) => sceneAt(t, litAt(t)).faces.filter(f => f.kind === 2).map(({ p: [a, b, c] }) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; });
    for (let t = 0; t < PAIR - 0.86; t += 0.1) { expect(litAt(t, 'G')).toBe(null); expect(sceneAt(t, litAt(t)).bars.length).toBe(0); } expect(litAt(PAIR)!.chords).toEqual(['A', 'F♯m']); expect(area(PAIR).length).toBe(2); for (const m of sceneAt(PAIR, litAt(PAIR)).marks.filter(m => m.state === 'root' || m.state === 'tone')) expect(['A', 'C♯', 'E', 'F♯']).toContain(m.name); for (const a of area(PAIR)) expect(a).toBeGreaterThan(80); for (const a of area(TUNED)) expect(a).toBeLessThan(6);
    // (F403: each in its own color, major and minor; flat, the two lines lie on either side of the notes they share)
    for (const at of [PAIR, TUNED]) { const s = sceneAt(at, litAt(at)); expect(s.bars.map(b => b.up)).toEqual([true, true, true, false, false, false]); expect(s.marks.filter(m => m.state === 'root').map(m => [m.name, !!m.down]).filter((x, i, l) => l.findIndex(y => y[0] === x[0]) === i).sort()).toEqual([['A', false], ['F♯', true]]); } { const [a, b] = [0, 3].map(i => sceneAt(TUNED, litAt(TUNED)).bars[i].a); expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(7); }
  });
  it('three arrows up the strings (F405, F408): by 4ths along a fret, by major 3rds a fret back each time, by 5ths two frets on each time; on the map left along a row, up the slant and right along a row; tuned, each goes one fret further from string 3 to string 2', () => {
    const at = (w: (typeof UP)[By], k: 'was' | 'now') => w.map(x => x[k].f), pc = (w: (typeof UP)[By]) => w.map(x => fret(x.p)), names: Record<By, string[]> = { '4th': ['G', 'C', 'F', 'B♭', 'E♭', 'A♭'], '3rd': ['A♭', 'C', 'E', 'A♭', 'C', 'E'], '5th': ['D', 'A', 'E'] };
    expect(at(UP['4th'], 'was')).toEqual([3, 3, 3, 3, 3, 3]); expect(at(UP['4th'], 'now')).toEqual([3, 3, 3, 3, 4, 4]); expect(at(UP['3rd'], 'was')).toEqual([4, 3, 2, 1, 0, -1]); expect(at(UP['3rd'], 'now')).toEqual([4, 3, 2, 1, 1, 0]); expect(at(UP['5th'], 'was')).toEqual([0, 2, 4]); expect(at(UP['5th'], 'now')).toEqual([0, 2, 5]);
    const turned = (x: { was: { s: number; f: number }; now: { s: number; f: number } }) => x.now.f - x.was.f;
    for (const [by, up] of [['4th', 5], ['3rd', 4], ['5th', 7]] as const) { const w = UP[by], sound = w.map(x => TUNING[x.now.s] + x.now.f); expect(pc(w)).toEqual(names[by].map(pcOf)); w.forEach((x, i) => { expect(x.was.s).toBe(x.now.s); expect(x.now.s).toBe(w[0].now.s + i); expect(turned(x)).toBe(x.now.s >= 4 ? 1 : 0); expect(mod(sound[i], 12)).toBe(fret(x.p)); if (i) expect(sound[i] - sound[i - 1]).toBe(up); }); }
    const slope = (t: number) => { const { ps } = movesAt(t).arrows[0], [a, b] = [seen(ps[0], REST), seen(ps.at(-1)!, REST)]; return [b.x - a.x, a.y - b.y].map(v => (Math.abs(v) < 1 ? 0 : Math.sign(v))); }; for (const l of [BEFORE, AFTER]) expect(l.map(slope)).toEqual([[-1, 0], [1, 1], [1, 0]]);
    [...BEFORE, ...AFTER].forEach((e, n) => { const by = (['4th', '3rd', '5th'] as const)[n % 3], w = UP[by], tuned = n > 2, a = arrowAt(e)!; expect([a.by, a.tuned, a.k]).toEqual([by, tuned, 1]); const s = movesAt(e), lit = s.marks.filter(m => m.state === 'step'); expect(s.bars.length).toBe(0); expect(s.arrows.length).toBe(2);
      const neck = lit.filter(m => m.out === OUT), map = lit.filter(m => m.out !== OUT); expect(neck.map(m => pcOf(m.name))).toEqual(pc(w)); neck.forEach((m, i) => near(m.p, onNeck(5 - w[i].now.s, w[i][tuned ? 'now' : 'was'].f, 0.5))); expect(map.map(m => m.name).sort()).toEqual((by === '3rd' ? names[by].slice(0, 4) : names[by]).slice().sort()); for (const m of map) { expect(seen(m.p, REST).x).toBeGreaterThan(30); expect(seen(m.p, REST).x).toBeLessThan(530); }
      // (it grows, a note at a time, and is gone when the next one starts)
      let k0 = 0; for (let t = e - 1 + 0.01; t <= e; t += 0.02) { const k = movesAt(t).marks.filter(m => m.state === 'step' && m.out === OUT).length; if (arrowAt(t)?.walk === w) { expect(k).toBeGreaterThanOrEqual(k0); k0 = k; } } expect(k0).toBe(w.length); expect(arrowAt(e + 0.05)).toBe(null); });
    for (const t of [TURNED + 1, MENDED, PAIR, TUNED, END]) expect(sceneAt(t, litAt(t)).arrows.length).toBe(0); for (const u of [0, RETUNED]) expect(movesAt(u).arrows.length).toBe(0);
    for (const [u, g] of [[BEFORE[2], 0], [BEFORE[2] + 0.15, 1], [RETUNED, 1], [RETUNED + 0.1, 0], [MOVED, 0]]) expect(movesAt(u).glow).toBeCloseTo(g, 6);
    for (const [t, g] of [[MENDED, 0], [PAIR, 0], [PAIR + 0.15, 1], [TUNED, 1], [TUNED + 0.1, 0], [END, 0]]) expect(sceneAt(t, null).glow).toBeCloseTo(g, 6); expect(sceneAt(TUNED, null).marks.filter(m => m.state === 'step').map(m => m.name)).toEqual(['E', 'B']);
  });
  it('the section on the three moves says them as they are (F413, KB-27): a 4th on the same fret, a major 3rd one fret back, a 5th two frets on, and one fret further from G to B; on the map left, up and right', () => {
    const text = readFileSync('src/book/ch08-the-map-is-a-window.md', 'utf8').split('{#moves}')[1].split(/\n## /)[0], said = [...text.matchAll(/\*\*Up a (major 3rd|4th|5th):\*\* (the same fret|one fret back|two frets on)\. On the map, one step (to the left|up the slant|to the right)\./g)], FRETS: Record<string, number> = { 'the same fret': 0, 'one fret back': -1, 'two frets on': 2 }, STEP: Record<string, [number, number]> = { 'to the left': [-1, 0], 'up the slant': [0, 1], 'to the right': [1, 0] }, UPBY: Record<string, number> = { '4th': 5, 'major 3rd': 4, '5th': 7 }; expect(said.length).toBe(3);
    for (const [, by, how, way] of said) { expect(mod(fret(STEP[way]), 12)).toBe(UPBY[by]); for (let s = 0; s < 5; s++) expect(UPBY[by] - (TUNING[s + 1] - TUNING[s]), `${by} from string ${6 - s}`).toBe(FRETS[how] + (s === 3 ? 1 : 0)); } expect(text).toContain('From the G string to the B, go one fret further, whichever move it is.');
  });
  it('a 4th or a 5th (F409, F410, F411, KB-26): the moves’ figure links to a section that is there, and what it says holds', () => {
    const page = readFileSync('src/book/brA-the-circle-of-fifths.md', 'utf8'), [, id, section] = /^\[\[(\w+)#([\w-]+)\|/.exec(WHY)!; expect(id).toBe('brA'); const text = page.split(`{#${section}}`)[1].split(/\n(?:## |:::)/)[0];
    // (two neighbors of a row, F410, F411: which is lower decides the name; counted in half steps from the lower to the higher)
    const sides = [...text.matchAll(/The (left|right) note is lower: a (4th|5th)\.\*\* ([A-G]) up to ([A-G]), or ([A-G]) back down to ([A-G])\./g)]; expect(sides.map(m => m[1])).toEqual(['left', 'right']); expect(fret([1, 0])).toBe(mod(pcOf('G') - pcOf('C'), 12));
    for (const [, side, by, low, high, from, to] of sides) { expect([low, from, to]).toEqual([side === 'left' ? 'C' : 'G', high, low]); expect(mod(pcOf(high) - pcOf(low), 12)).toBe(by === '5th' ? 7 : 5); } expect(text).toContain('seven frets is a 5th, five frets is a 4th');
    // (its two rows of keys, with their sharps and flats; its strings; the walk it quotes)
    const row = (what: string) => text.split('\n').find(l => l.startsWith(`- **${what}`))!.match(/\. ([^.:]+): one more/)![1].split(', '), count = (k: string, sign: string) => keyNotes({ tonic: k, kind: '' }).filter(n => n.includes(sign)).length;
    for (const [what, sign, by] of [['Sharps', '♯', 7], ['Flats', '♭', 5]] as const) { const ks = row(what); expect(ks.map(k => count(k, sign))).toEqual([0, 1, 2, 3]); ks.slice(1).forEach((k, i) => expect(mod(pcOf(k) - pcOf(ks[i]), 12)).toBe(by)); }
    expect(TUNING.slice(1).map((m, i) => m - TUNING[i])).toEqual([5, 5, 5, 4, 5]); expect(/climbs by 4ths, ([^,]+),/.exec(text)![1].split(' ').map(pcOf)).toEqual(UP['4th'].slice(0, 4).map(x => fret(x.p)));
  });
  it('it closes with vi ii V I of a key on the lower strings (F398): down a 5th, up a 4th, down a 5th, in sound too; each a full triangle, the minor ones in the 1st inversion and the major in the 2nd; the map is then whole, and that key’s own', () => {
    expect(PROGRESSION).toEqual(['Am', 'Dm', 'G', 'C']); const at = PROGRESSION.map(c => lowOf(c)), sound = at.map(l => l[0].q.map(y => TUNING[y.s] + y.f)), roots = sound.map((m, i) => m.find(x => mod(x, 12) === pcOf(chordOf(PROGRESSION[i])!.notes[0]))!); expect(at.map(l => l.length)).toEqual([1, 1, 1, 1]); expect(roots.slice(1).map((x, i) => x - roots[i])).toEqual([-7, 5, -7]);
    expect(at.map(([x]) => `${x.q.map(y => 6 - y.s).join('')} ${x.q.map(y => y.f).join('')}`)).toEqual(['543 322', '654 100', '543 554', '654 332']); sound.forEach((m, i) => expect([m[1] - m[0], m[2] - m[1]]).toEqual(PROGRESSION[i].endsWith('m') ? [4, 5] : [5, 4]));
    PROGRESSION.forEach((c, i) => { const lit = litAt(TUNED + i + 1)!, s = sceneAt(TUNED + i + 1, lit); expect(lit.chords).toEqual([c]); expect(s.bars.length).toBe(3); expect(s.faces.some(f => f.tear && !f.kind)).toBe(false); const map = s.faces.filter(f => !f.kind), on = map.filter(f => f.lit); expect(on.length).toBeGreaterThan(0); expect(on.every(f => f.name === c && f.pale === 0)).toBe(true);
      const names = s.marks.filter(m => m.kind === 'note' && m.out !== OUT); for (const m of names.filter(m => m.state)) expect(chordOf(c)!.notes).toContain(m.name); for (const m of s.marks) expect(m.name).not.toMatch(/^(C♭|F♭|E♯|B♯)/);
      const own = new Set(map.filter(f => f.pale === 0).map(f => f.name)); for (const x of ['F', 'G', 'Am', 'C', 'Em', 'Dm']) expect(own.has(x), x).toBe(true); });
    expect(litAt(END, 'Em')!.chords).toEqual(['Em']); expect(litAt(END, 'Em')!.on).toEqual(placesOf('Em'));
  });
  it('the neck is in true proportion: an inch between the tuners in a line about 15° off the strings, each string straight to its post; the picture at rest holds all of the headstock, the strings’ letters and every note', () => {
    for (let i = 0; i < 5; i++) { const [a, b] = [postOf(i), postOf(i + 1)]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(25); expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(27); } const [p, q] = [postOf(0), postOf(5)], slope = (Math.atan2(p[1] - q[1], q[0] - p[0]) * 180) / Math.PI; expect(slope).toBeGreaterThan(14); expect(slope).toBeLessThan(17); for (let i = 0; i < 6; i++) expect(postOf(i)[1]).toBeCloseTo(lane(i, 0), 6);
    const inside = (x: [number, number, number]) => { const { x: u, y: v } = seen(toScene(x), REST); expect(u).toBeGreaterThan(4); expect(u).toBeLessThan(W - 4); expect(v).toBeGreaterThan(4); expect(v).toBeLessThan(290); }; for (const [x, y] of OUTLINE) inside([x, y, -8]); for (let i = 0; i < 6; i++) inside(pastTuner(i, 42)); inside([wire(4) - 15, lane(0, 130), 3]);
    const m = neckMesh(); expect(m.corners / 3).toBeLessThan(30000); expect(m.data.every(Number.isFinite)).toBe(true);
    // (the headstock's face has no gap: its flat triangles cover the outline, less the rolled edge)
    let face = 0; for (let i = 0; i < m.data.length; i += 24) { const d = m.data.subarray(i, i + 24); if ([2, 10, 18].every(j => Math.abs(d[j] + 8) < 1e-4) && d[5] > 0.999 && d[6] === 0) face += Math.abs((d[8] - d[0]) * (d[17] - d[1]) - (d[9] - d[1]) * (d[16] - d[0])) / 2; }
    const head = OUTLINE.filter(q => q[0] < -26), area = Math.abs(head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2, round = head.reduce((t, q, i) => { const r = head[(i + 1) % head.length]; return t + Math.hypot(q[0] - r[0], q[1] - r[1]); }, 0); expect(Math.abs(face - (area - round * 1.6))).toBeLessThan(area * 0.02);
  });
});
