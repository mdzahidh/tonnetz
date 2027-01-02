// tape-on-neck (The map is a window, ch08; F393, F394, F397): were every string a 4th from the next, one row of 5ths would run on without a break, across a
// fret and on from the top string one fret back. Turned over once, as a page is, and given a quarter turn, the map is that neck (F404); so the map turns over,
// below the neck, and the band of its triangles along that row peels out of it like tape and runs straight up to the strings: drawn across fret 5, from
// string 1 to string 6, it is still one piece with the map; there it rips, and its end goes back to string 1, to fret 4, and so to the nut. Then the
// map turns back, as the app draws it; strings 1 and 2 are tuned down to what they are, their notes move a fret, and the triangles between strings 3 and 2 bend
// or fall flat: a major and a minor one are lit before, and watched (F398). Last, on the lower strings, where they keep their shape, four chords of the map's key
// go round by 4ths. A second figure, neck-moves (F413), goes on from there: three arrows up the strings, by 4ths, by 3rds and by 5ths, on the neck and on the map
// (F405, F408), before the tuning and after it, where they step as the map does. Both are one scene in space, the
// map, the tape and a maple neck in its true sizes (neckShape.ts), which the reader turns (turning.ts); `sceneAt` says what is in it at any time, and
// neckPaint.ts draws it.
import { H } from '../../view/svg';
import { fret, mod, tri, xy, type Pt, type TriKind } from '../../core/cd';
import { USUAL, pcOf } from '../../models/note';
import { nameOn, ownTriads } from '../../models/keyChords';
import { STRING_NAMES, TUNING, midiHz } from '../../models/pitch';
import { chordOf } from '../../models/chordText';
import { numeralOf } from '../../models/numerals';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, stepAt, stripNames, triSpots, turnNames, turnSpot, walk, type Spot } from '../../models/mapNeck';
import { tone } from '../listen';
import { INVERSION } from './neckTriads';
import { bar, button, choice, frame, icon, ICON, readout, still } from './kit';
import { lane, pastTuner, wire, type V3 } from './neckShape';
import { ACROSS, MM, OUT, W, cross, neckPainter, onPage, seen, toScene, unit, type Face, type Mark, type Scene } from './neckPaint';
import { NOTES, TRIS } from './sheet3d';
import { inSpace, lapse, turnable } from './turning';
import type { BookState } from './state';

/** time: the map turns over; a strip each; the tape goes back into the map, and the map turns back; two chords are lit; the tuning; and four chords in a row */
export const TURNED = 1, STRIPS = LAST + 1, TURNS = TURNED + STRIPS, MENDED = TURNS + 1, PAIR = MENDED + 1, TUNED = PAIR + 1, END = TUNED + 4;
/** the other figure's time (F413): an arrow up by 4ths, by 3rds and by 5ths, each at its end; the tuning; the three once more */
export const BEFORE = [1, 2, 3], RETUNED = 4, AFTER = [5, 6, 7], MOVED = 7;
/** where the neck and the map are in the first one's time, at a time of the second */
export const neckAt = (u: number) => (u <= BEFORE[2] ? MENDED : u <= RETUNED ? PAIR + u - BEFORE[2] : TUNED + Math.min(0.5, u - RETUNED));
const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6', NEXT = 'M3.5 3.2L9.5 8L3.5 12.8M12.2 3.2v9.6';
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** how long each step takes, in seconds: in the book; as a short film (F413); and the arrows */
const SLOW = [2.6, 7, 5.5, 4.5, 4, 4, 4, 6.5, 4, 5.5, 2, 2, 2, 2], QUICK = [1.4, 2.2, 1.4, 0.7, 0.6, 0.6, 0.6, 2.4, 1.2, 2.4, 1.4, 1.4, 1.4, 1.4], MOVES = [5, 5, 5, 5.5, 5, 5, 5];

// ---- the map: four rows of it, a flat sheet below the neck, facing the reader, drawn as the torus is (sheet3d.ts: its names, its pale part, its sizes, its
// green edges, where the rows begin again), and going on past both sides; the strip is the band between the middle two
const [GA, GB] = pointAt({ s: STRIP[0][0], f: 0 }), START: Pt = [GA - 2 - LAST, GB], STEP = 38, K = STEP / xy([1, 0])[0], BAND = K * xy([0, 1])[1], LEFT = 66, TOP = 264, ROWS = [2, 1, 0, -1].map(i => GB + i);      // (the strip starts on the note string 1 would have at fret LAST, LAST 5ths back from the open strings' first)
/** a point of the map on the page, before it is moved on */
const onMap = ([a, b]: Pt): Pt => [LEFT + xy([a - START[0], b - GB])[0] * K, TOP + (GB + 2 - b) * BAND];
/** a point of the page as the map turns over like a page, by `a`, about its middle, falling back as it does so that it clears the neck; and what then stands out of it */
const SPINE = onPage(W / 2, 0)[0], over = (p: V3, a: number): V3 => { const d = p[0] - SPINE, c = Math.cos(a), q = Math.sin(a); return [SPINE + d * c, p[1], p[2] + d * q - (W / 2) * MM * Math.abs(q)]; }, faceOf = (a: number): V3 => [-Math.sin(a), 0, Math.cos(a)];
/** a place on the band, `g` notes along the row from its first and `b` of the way up to its upper row: on the map, turned over */
export const mapAt = (g: number, b: number, slid: number): V3 => { const [x, y] = onMap(START); return over(onPage(x + (g + 1.5 * b) * STEP - slid, y - b * BAND), Math.PI); };

// ---- the strips on the neck: each note on the wood of its fret, where the finger goes, as on every neck of the app; an open string's behind the nut
const atFret = (f: number) => (f > 0 ? (wire(f - 1) + wire(f)) / 2 + 1 : f ? -28 : -10), alongX = (f: number) => { const k = Math.floor(f); return mix(atFret(k), atFret(k + 1), f - k); };
/** how far the tuning moves a place between the strings: the top two by it all, the rest not */
export const shifted = (i: number) => clamp(2 - i), /** just over the strings, which rise toward the body */ onNeck = (i: number, f: number, over_ = 0): V3 => { const x = alongX(f); return toScene([x, lane(i, x), 3.3 + 0.0055 * Math.max(0, x) + over_]); };
/** a place on strip n, taped on */
export const laidAt = (n: number, i: number, b: number, shift: number): V3 => onNeck(i, LAST - n - b + shift * shifted(i));

// ---- the tape on its way (F397): a ribbon that leaves the map where it is still whole and comes down to its other end, on the neck or loose. It is as long
// as the notes on it need, so what the two ends do not take up hangs out toward the reader
/** an end of it: where its middle is, which way it runs on and which way is up it, a step of it and its width; how far it still leans as the map does, and how far it is tape */
interface End { o: V3; t: V3; b: V3; step: number; wide: number; lean: number; film: number }
const square = (v: V3, t: V3): V3 => unit(add(v, t, -dot(v, t))), turned = (v: V3, k: V3, a: number): V3 => add(add(v.map(x => x * Math.cos(a)) as V3, cross(k, v), Math.sin(a)), k, dot(k, v) * (1 - Math.cos(a)));
const taped = (n: number, i: number): End => { const d = add(laidAt(n, i + 0.5, 0.5, 0), laidAt(n, i - 0.5, 0.5, 0), -1), c = add(laidAt(n, i, 1, 0), laidAt(n, i, 0, 0), -1), t = unit(d); return { o: laidAt(n, i, 0.5, 0), t, b: square(c, t), step: Math.hypot(...d), wide: Math.hypot(...c), lean: 0, film: 1 }; };
const inMap = (g: number, slid: number): End => ({ o: mid(mapAt(g, 0, slid), add(mapAt(g, 0, slid), [0, BAND * MM, 0]), 0.5), t: [-1, 0, 0], b: [0, 1, 0], step: STEP * MM, wide: BAND * MM, lean: 1, film: 0 });
/** just ripped: it springs off the neck a little */
const loose = (n: number): End => { const e = taped(n, TURN), t = unit(add(e.t, OUT, 0.9)); return { ...e, o: add(add(e.o, OUT, 15), e.t, -9), t, b: square(e.b, t) }; };
/** between two ends, e of the way, out toward the reader by `arch` */
function between(p: End, q: End, e: number, arch: number): End {
  const m = (a: number, b: number) => mix(a, b, e), n0 = cross(p.t, p.b), n1 = cross(q.t, q.b), c = (dot(p.t, q.t) + dot(p.b, q.b) + dot(n0, n1) - 1) / 2; let k: V3 = [0, 0, 1]; const a = Math.acos(Math.max(-1, Math.min(1, c)));
  if (a > 1e-3) { const s = [cross(p.t, q.t), cross(p.b, q.b), cross(n0, n1)].reduce((x, y) => add(x, y)); k = Math.hypot(...s) > 1e-3 ? unit(s) : unit(add(p.t, q.t)); }
  const t = turned(p.t, k, a * e); return { o: add(mid(p.o, q.o, e), [0, 0, 1], arch * Math.sin(Math.PI * e)), t, b: square(turned(p.b, k, a * e), t), step: m(p.step, q.step), wide: m(p.wide, q.wide), lean: m(p.lean, q.lean), film: m(p.film, q.film) }; }
/** a place on it: where, what stands out of it there, and how far from the loose end to the map it is */
export interface On { p: V3; out: V3; v: number }
/** the ribbon from note g0, at the end `a`, to note g1, where the map still has it */
export function ribbon(a: End, g0: number, g1: number, slid: number): { at(g: number, b: number): On; long: number; span: number } {
  const z = inMap(g1, slid), L = g1 - g0, h = (v: number) => a.step * v + (z.step - a.step) * (v ** 3 - v ** 4 / 2), long = L * h(1), N = 48, hang = unit(add(mid([0, 0, 1], OUT, a.film), [0, 0, 1], 0.4));
  // (five pulls: along each end, then out; how far out is found so that it is as long as it must be)
  const curve = (k: number) => { const c = [a.o, add(a.o, a.t, 0.1 * long), add(add(a.o, a.t, 0.16 * long), hang, k), add(add(z.o, z.t, -0.22 * long), [0, 0, 1], k), add(z.o, z.t, -0.1 * long), z.o], ps = Array.from({ length: N + 1 }, (_, i) => { let q = c; const u = i / N; while (q.length > 1) q = q.slice(1).map((x, j) => mid(q[j], x, u)); return q[0]; }), s = [0]; for (let i = 1; i <= N; i++) s.push(s[i - 1] + far(ps[i], ps[i - 1])); return { ps, s }; };
  let lo = 30 * a.film * clamp((long - 60) / 100), hi = 2 * long, c = curve(lo); if (c.s[N] < long && long > 1e-6) { for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; c = curve(k); if (c.s[N] < long) lo = k; else hi = k; } }
  const { ps, s } = c, span = s[N] || 1, ts = ps.map((_, i) => { const d = add(ps[Math.min(N, i + 1)], ps[Math.max(0, i - 1)], -1); return !i ? a.t : i === N ? z.t : Math.hypot(...d) > 1e-9 ? unit(d) : mid(a.t, z.t, 0.5); });
  // (carried along without twisting; what is left to turn at the map is shared out along it)
  const bs: V3[] = [a.b]; for (let i = 1; i <= N; i++) { const x = cross(ts[i - 1], ts[i]), sin = Math.hypot(...x), q = sin > 1e-7 ? turned(bs[i - 1], unit(x), Math.atan2(sin, dot(ts[i - 1], ts[i]))) : bs[i - 1]; bs.push(square(q, ts[i])); } const left = Math.atan2(dot(cross(bs[N], z.b), z.t), dot(bs[N], z.b)); bs.forEach((b, i) => { bs[i] = turned(b, ts[i], left * smooth(i / N)); });
  const at = (g: number, b: number): On => { const v = L ? clamp((g - g0) / L) : 1, lean = mix(a.lean, 1, smooth(v)), q = (L ? (g - g0 + 1.5 * b * lean) / L : 1), m = b - 0.5; if (q >= 1) return { p: add(add(z.o, z.t, (q - 1) * L * z.step), z.b, m * z.wide), out: cross(z.t, z.b), v }; if (q < 0) return { p: add(add(a.o, a.t, q * L * a.step), a.b, m * a.wide), out: cross(a.t, a.b), v };
    const way = (h(q) / h(1)) * span; let i = 0; while (i < N - 1 && s[i + 1] < way) i++; const k = clamp((way - s[i]) / (s[i + 1] - s[i] || 1)), o = mid(ps[i], ps[i + 1], k), t = unit(mid(ts[i], ts[i + 1], k)), y = square(mid(bs[i], bs[i + 1], k), t); return { p: add(o, y, m * mix(a.wide, z.wide, smooth(q))), out: cross(t, y), v }; };
  return { at, long, span };
}

/** how much of the row hangs between the neck and the map; where it leaves the map (before that is turned over), always a little nearer the nut than the fret it goes to; and so how far the map has run on */
const SLACK = 13, leaves = (g: number) => 180 + 240 * clamp((g - SLACK) / (STRIPS * TURN - 3)), feed = (g: number) => { const x = LEFT + STEP * g, at = leaves(g); return x - at + 20 * Math.log(1 + Math.exp((at - x) / 20)); };
/** the whole row comes again after twelve 5ths: run on so far, the map looks as it did at first */
const ROUND = Math.round(feed(STRIPS * TURN + SLACK) / (12 * STEP)) * 12 * STEP;
/** when in its time a strip's end has come to string 1, and when it has reached string 6 and rips */
const DOWN = 0.3, RIPS = 0.9, /** and the last one is back in the map */ BACK = 0.3;
/** the tape at time t: the strip being laid (n) and how far across it is (c, in strings); the ribbon, from note g0 to note g1, or none; how far the map has run on, and where it is open */
export function tapeAt(t: number): { n: number; c: number; slid: number; open: [number, number] | null; free: { g0: number; g1: number; at(g: number, b: number): On; film: number; flat: number; ripped: number; long: number; span: number } | null } {
  const n = Math.min(STRIPS - 1, Math.max(0, Math.floor(t - TURNED))), part = t >= TURNS ? 1 : t - TURNED - n, from = n * TURN, make = (a: End, g0: number, g1: number, c: number, ripped: number) => { const slid = feed(g1); return { n, c, slid, open: [0, g1] as [number, number], free: { g0, g1, film: a.film, flat: a.lean, ripped, ...ribbon(a, g0, g1, slid) } }; };
  if (t <= TURNED) return { n: 0, c: -1, slid: 0, open: null, free: null };
  if (t >= TURNS) { const e = smooth((t - TURNS) / BACK), g0 = STRIPS * TURN, g1 = g0 + SLACK; return e < 1 ? make(between(loose(n), inMap(g0, feed(g1)), e, 24), g0, g1, TURN, 1) : { n, c: TURN, slid: mix(feed(g1), ROUND, smooth((t - TURNS - BACK) / 0.15)), open: null, free: null }; }
  if (part < DOWN) { const p = part / DOWN, e = smooth(p), g1 = n ? from + SLACK : SLACK * smooth(p * 1.6); return make(n ? between(loose(n - 1), taped(n, 0), e, 26) : between(inMap(0, 0), taped(0, 0), e, 50), from, g1, -1, 0); }
  if (part < RIPS) { const c = TURN * smooth((part - DOWN) / (RIPS - DOWN)); return make(taped(n, c), from + c, from + c + SLACK, c, 0); }
  const e = 1 - (1 - (part - RIPS) / (1 - RIPS)) ** 2; return make(between(taped(n, TURN), loose(n), e, 0), from + TURN, from + TURN + SLACK, TURN, e);
}

// ---- a strip: its triangles, each corner at [i, b], and its notes
type At = [i: number, b: number];
const inChain = (n: number, ps: At[]) => ps.every(([i, b]) => (n + b) * TURN + i <= CHAIN[1]);
/** (the corners in the painter's order: opposite the 5th, the major 3rd, the minor 3rd) */
export const TAPE = Array.from({ length: STRIPS }, (_, n) => { const faces: { up: boolean; ps: [At, At, At] }[] = [], notes: { i: number; b: number; name: string }[] = [];
  for (let j = -1; j <= TURN + 1; j++) { const up: [At, At, At] = [[j - 1, 1], [j + 1, 0], [j, 0]], dn: [At, At, At] = [[j + 1, 0], [j - 1, 1], [j, 1]]; if (inChain(n, up)) faces.push({ up: true, ps: up }); if (inChain(n, dn)) faces.push({ up: false, ps: dn }); }
  for (const b of [1, 0]) for (let i = 0; i <= TURN; i++) if (inChain(n, [[i, b]])) notes.push({ i, b, name: turnNames(LAST - n - b)[i] });
  return { faces, notes }; });
/** a triangle in N × N parts, each corner's weights */
const parts = (N: number): [V3, V3, V3][] => { const out: [V3, V3, V3][] = [], k = (i: number, j: number): V3 => [i / N, j / N, (N - i - j) / N]; for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { out.push([k(i + 1, j), k(i, j + 1), k(i, j)]); if (i + j < N - 1) out.push([k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)]); } return out; }, FINE = parts(5), WHOLE = parts(1);
const blend = (k: V3, x: V3, y: V3, z: V3): V3 => [0, 1, 2].map(c => k[0] * x[c] + k[1] * y[c] + k[2] * z[c]) as V3;

// ---- the map's triangles and notes, and the chords' shapes on the neck
interface Tri { kind: TriKind; a: number; b: number; q: Pt[]; name: string }
const named = (kind: TriKind, a: number, b: number): Tri => { const q = tri(kind, a, b); return { kind, a, b, q, name: USUAL[fret(q[0])] + (kind === 'dn' ? 'm' : '') }; }, KINDS: TriKind[] = ['up', 'dn'];
/** the chords it closes with (F398, F408): the 6th, 2nd, 5th and 1st chords of the key the map is in, each a 4th up from the last; within these frets all four lie on the lower strings */
const KEY = { tonic: USUAL[fret([0, 0])], kind: '' as const }, IN_KEY = ownTriads(KEY), ROUNDS = Array.from({ length: END - TUNED }, (_, i) => IN_KEY[mod(3 * (i + 1) + 2, IN_KEY.length)]); export const PROGRESSION = ROUNDS.map(nameOn);
/** what the torus writes at a place of the map, and whether that is in the key's own part; the same place comes again every twelve 5ths and every three rows */
const again = (a: number, b: number) => `${mod(a, 12)}|${mod(b, 3)}`, /** as players write it: B, not C♭ */ played = (n: string) => { const u = USUAL[pcOf(n.replace(/m$/, ''))]; return /[♯♭]/.test(n) && !/[♯♭]/.test(u) ? u + (n.endsWith('m') ? 'm' : '') : n; },
  CHART = { note: new Map(NOTES.map(n => [again(n.a, n.b), played(n.name)])), tri: new Map(TRIS.map(t => [t.kind + again(t.a, t.b), { ...t, name: played(t.name) }])) };
const noteAt = ([a, b]: Pt) => CHART.note.get(again(a, b))!, same = (c: string) => { const x = chordOf(c)!; return USUAL[pcOf(x.notes[0])] + (c.endsWith('m') ? 'm' : ''); };
const WIDE = Math.ceil((W + Math.max(ROUND, feed(STRIPS * TURN + SLACK))) / STEP) + 8, GRID = ROWS.flatMap(b => Array.from({ length: WIDE }, (_, i): Pt => [START[0] - 7 + i, b])), HELD = new Set(GRID.map(String));
/** how a triangle's corners go to the painter: opposite its 5th, its major 3rd, its minor 3rd */
const ORDER: Record<TriKind, number[]> = { up: [1, 2, 0], dn: [1, 0, 2] };
/** how far along the band each of its corners is, in the painter's order, and how far up it; and its middle */
const along = (t: Tri) => { const q = ORDER[t.kind].map(j => t.q[j]), b = q.map(x => x[1] - GB) as V3, g = q.map((x, j) => x[0] - START[0] - b[j]) as V3; return { g, b, mid: (g[0] + g[1] + g[2]) / 3 }; };
const MAP_TRIS = GRID.flatMap(([a, b]) => KINDS.map(k => named(k, a, b - (k === 'dn' ? 1 : 0)))).filter(t => t.q.every(p => HELD.has(String(p)))).map(t => { const on = CHART.tri.get(t.kind + again(t.a, t.b))!, [y0, y1] = [ROWS[ROWS.length - 1], ROWS[0]].map(y => t.q.filter(x => x[1] === y).length === 2); return { ...t, name: on.name, pale: !on.own, rim: y0 || y1, band: t.q.every(x => x[1] === GB || x[1] === GB + 1), ...along(t) }; });
/** along the strings, to the body, in the scene */
const ALONG = cross(ACROSS, OUT), FRONT = { yaw: 0, pitch: 0 }, BANDS = MAP_TRIS.filter(x => x.band);
/** a strip that is down has become clear: the wood and the strings are seen through it, and a chord that is lit stands out (F403) */
const CLEAR = 1.6;
/** which way is up for a name on the tape: the page's up, in the tape's own surface, and on the neck the way to string 1 */
const upright = (out: V3, f: number): V3 => { const flat = (v: V3): V3 => { const q = add(v, out, -dot(v, out)), l = Math.hypot(...q); return l > 0.05 ? (q.map(x => x / l) as V3) : cross(out, [1, 0, 0]); }; return flat(mid(flat([0, 1, 0]), flat(ACROSS), smooth((f - 0.3) / 0.6))); };
const SHAPES = [...new Map(TUNING.flatMap((_, s) => Array.from({ length: LAST + 1 }, (_, f) => pointAt({ s, f }))).flatMap(([a, b]) => KINDS.flatMap(k => [[a, b], [a - 1, b], [a, b - 1]].map(([i, j]) => named(k, i, j))))
  .flatMap(t => { const q = triSpots(t.kind, t.a, t.b, LAST); return q ? [[`${t.kind}${t.a},${t.b}`, { name: t.name, up: t.kind === 'up', q }] as const] : []; })).values()];
export const placesOf = (chord: string) => SHAPES.filter(x => x.name === same(chord));
const inv = (c: string) => inversionOf(c.endsWith('m') ? 'dn' : 'up');
/** a triad's notes, or what is listed in their order, as the neck has its triangle, low to high */
const low = <X,>(c: string, l: X[]): X[] => l.map((_, i) => l[(i + inv(c)) % l.length]), inOrder = (c: string) => low(c, chordOf(c)!.notes);
const spotNote = ({ s, f }: Spot) => stripNames(f)[STRIP.findIndex(l => l.includes(s))], spotAt = ({ s, f }: Spot, z?: number): V3 => onNeck(TURN - s, f, z);

/** a chord's shape on the neck, and what is lit at a time: chords by name, on the map, and their shapes on the neck */
type Shape = (typeof SHAPES)[number]; export interface Lit { chords: string[]; on: Shape[] }
/** the two that fall flat when strings 1 and 2 are tuned: at one fret, a major and a minor one with two notes in common */
const FLAT = 2; export const PAIRED = SHAPES.filter(x => x.q.every(y => y.f === FLAT));
/** where a chord of the progression is played: on strings where the map has not stepped, so that it keeps its shape */
export const lowOf = (chord: string) => placesOf(chord).filter(x => x.q.every(y => !stepAt(y.s)));
/** how far into the progression it is: its chord, from 0, or −1 */
const nowIn = (t: number) => { const k = Math.min(ROUNDS.length, Math.ceil(t - TUNED)) - 1; return k >= 0 && t - TUNED - k > 0.06 ? k : t > TUNED + 1 ? k - 1 : -1; };
/** the chords lit at time t: none till the tape is back in the map; then the two, through the tuning; then each of the progression's; at the end, the one picked */
export const litAt = (t: number, picked?: string | null): Lit | null => { if (t >= END && picked) return { chords: [picked], on: placesOf(picked) }; if (t > PAIR - 0.85 && t <= TUNED + 0.06) return { chords: PAIRED.map(x => x.name), on: PAIRED }; const k = nowIn(t); return k < 0 ? null : { chords: [PROGRESSION[k]], on: lowOf(PROGRESSION[k]) }; };
// ---- the three arrows (F405, F408): up the strings by 4ths, by major 3rds and by 5ths, on the neck and on the map: left along a row, up the slant, and right along a row
export const UP = { '4th': walk({ s: 0, f: 3 }, 5, [-1, 0]), '3rd': walk({ s: 0, f: 4 }, 4, [0, 1]), '5th': walk({ s: 2, f: 0 }, 7, [1, 0], LAST) }; export type By = keyof typeof UP; const BYS = Object.keys(UP) as By[];
type Walk = (typeof UP)[By];
/** the same walk on the map below, as far as the map goes: of its places, the nearest the middle */
const onSheet = (w: Walk, slid: number): Pt[] => GRID.filter(q => again(...q) === again(...w[0].p)).map(q => w.map(({ p }): Pt => [q[0] + p[0] - w[0].p[0], q[1] + p[1] - w[0].p[1]]).filter(x => HELD.has(String(x)))).map(l => { const xs = l.map(x => onMap(x)[0] - slid); return { l, off: l.length * -W + Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - W / 2) }; }).sort((a, b) => a.off - b.off)[0].l;
/** where the book says how to tell a 4th from a 5th: the question these arrows raise (F409) */
export const WHY = '[[brA#fourths-or-fifths|Is it a 4th or a 5th?]]';
/** which arrow there is at time t of the second figure, as the neck is tuned then, and how far it has come, 0 to 1 */
export const arrowAt = (t: number): { by: By; walk: Walk; tuned: boolean; k: number } | null => { const all = [...BEFORE, ...AFTER], i = all.findIndex(x => t > x - 0.94 && t <= x + 0.04); return i < 0 ? null : { by: BYS[i % 3], walk: UP[BYS[i % 3]], tuned: i > 2, k: clamp((t - all[i] + 0.94) / 0.66) }; };
/** a line through places, drawn to the u-th of them, and at its end a little past the last, so that the head is clear of that note */
const drawn = (ps: V3[], u: number, past: number): V3[] => { const n = ps.length - 1, all = [...ps, add(ps[n], unit(add(ps[n], ps[n - 1], -1)), past)], v = Math.min(u, n + 1), i = Math.min(n, Math.floor(v)); return [...all.slice(0, i + 1), mid(all[i], all[i + 1], v - i)]; };

/** what is there at time t, with the chords `lit` lit */
export function sceneAt(t: number, lit: Lit | null, fine = true, arrow: ReturnType<typeof arrowAt> = null): Scene {
  const tape = tapeAt(t), { n, c, open, free } = tape, tuned = t - TURNS, shift = smooth((t - PAIR - 0.2) / 0.5), /** the map turned over; and, whole again, turned back (F408) */ turn = Math.PI * (smooth(t / TURNED) + smooth((t - TURNS - 0.5) / 0.45)), slid = tape.slid, sheet = (x: number, y: number) => over(onPage(x, y), turn), out = faceOf(turn), faces: Face[] = [], marks: Mark[] = [], bars: Scene['bars'] = [], arrows: Scene['arrows'] = [], steps = new Set<string>();
  const fade = (x: number) => smooth((x - 2) / 46) * smooth((W - 2 - x) / 46), chosen = new Set(lit?.chords.map(same)), on = new Map<string, { state: 'root' | 'tone'; name: string; down: boolean }>(), NAME = 0.237 * STEP * MM, DISC = 0.25 * STEP * MM;
  // the map, open where the band has been drawn out of it
  for (const x of MAP_TRIS) { const at = x.q.map(q => { const [u, v] = onMap(q); return [u - slid, v] as Pt; }), m = (at[0][0] + at[1][0] + at[2][0]) / 3, f = Math.min(...at.map(q => fade(q[0]))); if (f <= 0) continue; const { name } = x, yes = chosen.has(same(name)), pale = !yes && x.pale ? 1 : 0; if (yes) { const ns = chordOf(lit!.chords.find(l => same(l) === same(name))!)!.notes; x.q.forEach((q, i) => { const was = on.get(String(q)); if (!i || !was || (was.state === 'tone' && was.down && x.kind === 'up')) on.set(String(q), { state: i ? 'tone' : 'root', name: ns.find(y => pcOf(y) === fret(q))!, down: x.kind === 'dn' }); }); }      // (a chord that is lit has its own notes' names)
    const put = (tear?: Face['tear']) => faces.push({ p: ORDER[x.kind].map(j => sheet(...at[j])) as Face['p'], up: x.kind === 'up', kind: 0, lit: yes, name, pale, rim: x.rim, fade: f, tear });
    if (x.band && open) { const along = { i: x.g, b: x.b }; if (Math.min(...x.g) < open[0]) put({ ...along, lo: -999, hi: open[0] }); if (Math.max(...x.g) > open[1]) put({ ...along, lo: open[1], hi: 999 }); } else put();
    if (!(x.band && open && x.mid > open[0] && x.mid < open[1])) marks.push({ p: sheet(m, (at[0][1] + at[1][1] + at[2][1]) / 3), name, kind: 'chord', size: NAME, alpha: f * mix(1, 0.55, pale), pull: 0.4, out }); }
  if (arrow) { const u = arrow.k * arrow.walk.length, l = onSheet(arrow.walk, slid); arrows.push({ ps: drawn(l.map(q => { const [x, y] = onMap(q); return sheet(x - slid, y); }), u, DISC + 7.5), out }); l.forEach((q, i) => { if (u >= i) steps.add(String(q)); }); }
  for (const q of GRID) { const [x, y] = onMap(q), f = fade(x - slid); if (f > 0) marks.push({ p: sheet(x - slid, y), name: on.get(String(q))?.name ?? noteAt(q), kind: 'note', size: DISC, state: steps.has(String(q)) ? 'step' : on.get(String(q))?.state, down: on.get(String(q))?.down, alpha: f, pull: 0.5, out }); }
  // the strips that are on the neck, whole; (a strip's upper row is the next one's row: there until that one is taped over it)
  const whole = tuned >= 0 || free?.ripped ? n + 1 : n, part = whole > n ? null : c;
  TAPE.slice(0, whole).forEach((x, k) => { for (const y of x.faces) { if (!fine && y.ps.some(q => q[0] < 0 || q[0] > TURN)) continue; faces.push({ p: y.ps.map(([i, b]) => laidAt(k, i, b, shift)) as Face['p'], up: y.up, kind: 1, pale: CLEAR, tear: { i: y.ps.map(q => q[0]) as V3, b: y.ps.map(q => q[1]) as V3, lo: 0, hi: TURN } }); }
    for (const y of x.notes) { if (y.b && (k + 1 < whole || (part !== null && y.i <= part))) continue; const q = turnSpot(k + y.b, y.i, true); marks.push({ p: laidAt(k, y.i, y.b, shift), name: shift > 0.5 && q.f <= LAST ? spotNote({ s: q.s, f: Math.max(0, q.f) }) : y.name, kind: 'note', size: 3.1, pull: 0.5, out: OUT, up: ACROSS }); } });
  // the tape from there to the map: what of its strip is down already, and what still hangs
  if (free) { const from = n * TURN, { g0, g1 } = free, first = part === null || c < 0 ? g0 : from, down = (g: number) => part !== null && c >= 0 && g <= g0, at = (g: number, b: number): On => (down(g) ? { p: laidAt(n, g - from, b, 0), out: OUT, v: 0 } : free.at(g, b)), film = (v: number) => free.film * (1 - smooth((v - 0.06) / 0.8));
    // (past the nut there is nothing for the last strip's upper notes to lie on: they fade as they come down)
    const there = (g: number, far_: boolean) => (!far_ || n < STRIPS - 1 || (part !== null && c < 0) ? 1 : mix(mix(1, smooth((g - g0) / 2.5), smooth(c)), 1, part === null ? free.ripped : 0)), edge = (p: V3) => mix(1, fade(seen(p, FRONT).x), free.flat);
    for (const x of BANDS) { if (Math.max(...x.g) <= first || Math.min(...x.g) >= g1) continue; const cut = Math.min(...x.g) < first || Math.max(...x.g) > g1; if (cut && !fine) continue; const a = there(x.mid, x.g.some((g, j) => g + x.b[j] * TURN > CHAIN[1]));
      if (a > 0) for (const w of fine ? FINE : WHOLE) { const g = w.map(k => dot(k, x.g)) as V3, b = w.map(k => dot(k, x.b)) as V3, q = g.map((_, j) => at(g[j], b[j])); faces.push({ p: q.map(o => o.p) as Face['p'], k: w, up: x.kind === 'up', kind: 1, pale: part !== null && c >= 0 ? Math.max(x.pale ? 1 : 0, 1 + (CLEAR - 1) * clamp((g0 - x.mid) / 1.5)) * (x.mid < g0 ? 1 : 0) || (x.pale ? 1 : 0) : x.pale ? 1 : 0, film: q.map(o => film(o.v)) as V3, fly: g.some(y => !down(y)), fade: a * edge(q[0].p), tear: { i: g, b, lo: first, hi: g1 } }); }
      const o = at(x.mid, (x.b[0] + x.b[1] + x.b[2]) / 3), e = 1 - smooth(film(o.v) * 2.4); if (e > 0 && x.mid > first && x.mid < g1) marks.push({ p: o.p, name: x.name, kind: 'chord', size: NAME * mix(1, 0.75, film(o.v)), alpha: e * a * edge(o.p) * (x.pale ? 0.55 : 1), pull: 0.6, out: o.out, up: upright(o.out, 0) }); }
    for (const b of [1, 0]) for (let g = Math.ceil(first); g <= g1; g++) { const o = at(g, b), f = film(o.v), a = there(g, g + b * TURN > CHAIN[1]) * edge(o.p), k = Math.min(STRIPS - 1, Math.floor(g / TURN)); if (a > 0) marks.push({ p: o.p, name: f > 0.6 && g - k * TURN <= TURN ? turnNames(LAST - k - b)[g - k * TURN] : noteAt([START[0] + g + b, GB + b]), kind: 'note', size: mix(DISC, 3.1, f), alpha: a, pull: 0.7, out: o.out, up: upright(o.out, f) }); } }
  // the chords' shapes, each string's spot where it is as the tuning stands; (a note two of them share is drawn once, as the root where it is one)
  const notes = new Map<string, Mark>(); for (const x of lit?.on ?? []) { const c = x.q.map(({ s, f }) => onNeck(TURN - s, f - (1 - shift) * shifted(TURN - s), 0.5)) as Face['p'], names = inOrder(x.name), root = chordOf(x.name)!.notes[0], open_ = Math.hypot(...cross(add(c[1], c[0], -1), add(c[2], c[0], -1))) / 2; faces.push({ p: c, up: x.up, kind: 2, name: x.name }); const a = smooth((open_ - 40) / 60), bar_ = (i: number, j: number, k: number) => { const along = unit(add(c[j], c[i], -1)), to = add(c[k], c[i], -1), side = add(to, along, -dot(to, along)), l = Math.hypot(...side), in_ = mid(ALONG.map(v => (x.up ? -v : v)) as V3, l > 0.01 ? (side.map(v => v / l) as V3) : [0, 0, 0], a), off = (p: V3) => add(p, in_, 0.6 + 3.5 * smooth(1 - open_ / 25)); bars.push({ a: off(c[i]), b: off(c[j]), up: x.up }); };
    // (each side is drawn just inside its own triangle, so that one two of them share shows both; flat, each is a line beside its three notes, the major one toward the nut)
    bar_(0, 1, 2); bar_(1, 2, 0); bar_(0, 2, 1);
    c.forEach((p, i) => { const k = `${x.q[i].s}|${x.q[i].f}`; if (!notes.has(k) || names[i] === root) notes.set(k, { p, name: names[i], kind: 'note', size: 3.25, state: names[i] === root ? 'root' : 'tone', down: !x.up, pull: 1.4, out: OUT, up: ACROSS }); });
    if (a) marks.push({ p: mid(mid(c[0], c[1], 0.5), c[2], 1 / 3), name: x.name, kind: 'chord', state: 'over', size: 3.3, alpha: a, pull: 1.3, out: OUT, up: ACROSS }); } marks.push(...notes.values());
  // the arrow on the neck, and the notes it has come to
  if (arrow) { const u = arrow.k * arrow.walk.length, at = arrow.walk.map(x => { const q = arrow.tuned ? x.now : x.was; return onNeck(TURN - q.s, q.f, 0.5); }); arrows.push({ ps: drawn(at, u, 10.5), out: OUT }); at.forEach((p, i) => { if (u >= i) marks.push({ p, name: noteAt(arrow.walk[i].p), kind: 'note', size: 3.25, state: 'step', pull: 1.4, out: OUT, up: ACROSS }); }); }
  // the strings' letters, by their tuners; the two that are tuned, lit while they are (F405)
  const glow = smooth((t - PAIR) / 0.12) * (1 - smooth((t - TUNED) / 0.08)), fourths = t > TURNED && shift < 0.5; (fourths ? allFourths() : [...STRING_NAMES].reverse()).forEach((name, i) => marks.push({ p: toScene(pastTuner(i, 42)), name, ...(shifted(i) && glow > 0.5 ? { kind: 'note' as const, size: 5.2, state: 'step' as const } : { kind: 'string' as const, size: 6, state: name === STRING_NAMES[TURN - i] ? undefined : ('other' as const) }), pull: 0, out: OUT, up: ACROSS }));
  return { faces, marks, bars, arrows, glow, peg: shift * 2 * Math.PI, shade: free ? 0.7 * (1 - free.flat) : 0 };
}

/** the second figure's scene at its time u */
export const movesAt = (u: number, fine = true): Scene => sceneAt(neckAt(u), null, fine, arrowAt(u));

/** the chords offered: the key's own triangles */
const CHORDS = IN_KEY.filter(c => c.q === '' || c.q === 'm').map(nameOn), PLACES = ['root', '3rd', '5th'];
/** one of the two figures: its time, how long each step takes, what is there, and its words */
interface Film { cls: string; label: string; end: number; secs: number[]; /** the first word of its button, and what each of its steps is called */ start: string; steps(at: number): string; /** the slider: its name, and its two ends */ slide: [name: string, from: string, to: string]; scene(t: number, picked: string | null, fine: boolean): Scene; lit(t: number, picked: string | null): Lit | null; say(t: number, picked: string | null): string;
  /** what is heard as it comes to t from `was` */ heard(was: number, t: number): number[]; /** chords to pick once it is over */ picks: boolean; /** where the book goes on about it */ more?: string }
const LABEL = 'In space: a maple guitar neck with its headstock, and under it the map. The map turns over, and a strip of its triangles is taped across the strings, one strip to a fret. Arrow keys turn it.';
const strings = (x: Shape) => x.q.map(y => TUNING.length - y.s).join(' '), pitchOf = ({ s, f }: Spot) => TUNING[s] + f;
const stripSaid = (f: number) => { const ns = turnNames(f), up = turnNames(f - 1)[0]; return `${f ? `Fret ${f}` : 'Open strings'}, from string 1 to string 6: ${ns.join(' ')}. ${f ? `The strip is torn off at the ${ns[TURN]}, and goes on with ${up === ns[TURN] ? 'it' : up} from string 1, ${f > 1 ? `fret ${f - 1}` : 'open'}.` : 'So far every string is a 4th from the next.'}`; };
const walkSaid = (by: By, tuned: boolean) => { const w = UP[by], ns = w.map(x => noteAt(x.p)).join(' '), bend = w.findIndex(x => stepAt(x.now.s)), no = (i: number) => TUNING.length - w[i].now.s, [lo, hi, from] = [no(bend - 1), no(bend), no(0)], frets = w.map(x => x.now.f).join(' ');      // (where the map steps: between strings 3 and 2)
  if (by === '4th') return tuned ? `Up by 4ths, as the guitar is tuned: ${ns}, on frets ${frets}. From string ${lo} to string ${hi} is only a major 3rd, a half step less than a 4th, so there it goes one fret further.` : `Up a 4th at each string, along fret ${w[0].was.f} from string ${from} to string 1: ${ns}. By name that is falling by 5ths: a 4th up and a 5th down reach the same note, an octave apart. On the map it runs left.`;
  if (by === '3rd') return tuned ? `Up by major 3rds, as the guitar is tuned: ${ns}, on frets ${frets}. From string ${lo} to string ${hi} it stays on its fret, one further than before, and it ends on the open high ${noteAt(w[w.length - 1].p)}.` : `Up a major 3rd at each string, one fret back each time, from string ${from} to string 1: ${ns}. On the guitar three of them are an octave, so the names come again. The last ${noteAt(w[w.length - 1].p)} would be behind the nut, off the neck.`;
  return tuned ? `Up by 5ths, as the guitar is tuned: ${ns}, on frets ${frets}. By a 3rd, a 4th or a 5th, it is one rule: from string ${lo} to string ${hi}, go one fret further.` : `Up a 5th at each string, two frets on each time, from string ${from}: ${ns}, on frets ${w.map(x => x.was.f).join(' ')}. Any two neighbors are a power chord. On the map it runs right, the other way along the row.`; };
const kindSaid = (c: string) => `${c.endsWith('m') ? '▼' : '▲'} ${c}`, rootOf = (c: string) => { const x = lowOf(c)[0].q.map(({ s, f }) => TUNING[s] + f); return x.find(m => mod(m, 12) === pcOf(chordOf(c)!.notes[0]))!; };
const roundSaid = (k: number) => { const c = PROGRESSION[k], at = lowOf(c)[0], was = k ? rootOf(c) - rootOf(PROGRESSION[k - 1]) : 0, step = `${kindSaid(c)}, the ${numeralOf(KEY, ROUNDS[k].root, ROUNDS[k].q)}`; return `${k ? `${was > 0 ? 'Up a 4th' : 'Down a 5th'} to ${step}` : `In ${KEY.tonic}, on the lower strings, where a triangle keeps its shape: ${step}`}. ${inOrder(c).join(' ')} low to high, ${low(c, chordOf(c)!.formula).join(' ')}, the ${INVERSION[inv(c)]}: strings ${at.q.map(y => TUNING.length - y.s).join(' ')}, frets ${at.q.map(y => y.f).join(' ')}.${k === ROUNDS.length - 1 ? ' On the map each root is one step left of the last.' : ''}`; };
const chordSaid = (c: string) => { const many = placesOf(c).length, k = inv(c), minor = c.endsWith('m'); return `${minor ? '▼ Minor' : '▲ Major'}: ${c} is ${inOrder(c).join(' ')}, low to high, ${low(c, chordOf(c)!.formula).join(' ')}. Its ${PLACES[k]} is lowest: the ${INVERSION[k]}, as in every ${minor ? '▼' : '▲'} on the neck. ${many ? `Here it is in ${many === 1 ? 'one place' : `${many} places`}` : 'Its places are higher up the neck'}.`; };
/** the two strings' notes, tuned in 4ths and as they are */
const retuned = () => { const [b1, b2] = [allFourths(), [...STRING_NAMES].reverse()]; return `Now string 1 is tuned down a half step, ${b1[0]} to the high ${b2[0]}, and string 2, ${b1[1]} to ${b2[1]}. Their notes move up one fret`; };
const TAPED: Film = { cls: 'book-fig-tape', label: LABEL, end: END, secs: SLOW, start: 'Tape it on', slide: ['The strips, from the map to the neck', 'Map', 'Neck'], picks: true,
  steps: at => ['Turn it back', 'Two chords', 'Tune it', ...PROGRESSION.map((_, i) => (i ? 'Next chord' : 'First chord'))][at - TURNS] ?? (at < TURNED ? 'Turn it over' : 'Next strip'),
  scene: (t, picked, fine) => sceneAt(t, litAt(t, picked), fine), lit: litAt, heard: (was, t) => { const k = nowIn(t); return k > nowIn(was) ? lowOf(PROGRESSION[k])[0].q.map(pitchOf) : []; },      // (each chord of the progression is heard as it comes)
  say: (t, picked) => { const k = nowIn(t); return t >= END && picked ? chordSaid(picked) : t === 0 ? 'A maple neck, and the map. Drag to turn them.' : t <= TURNED ? 'The map turns over, as a page does: its 5ths now run to the left, and major still points up. Given a quarter turn, it lies as the notes do on a neck with every string a 4th from the next.' : t <= TURNS ? stripSaid(LAST - Math.ceil(t - TURNED) + 1) : k >= 0 ? roundSaid(k)
    : t <= MENDED ? 'The tape goes back into the map, and the map turns back, as the app draws it: 5ths to the right, major 3rds up.' : t <= PAIR ? `Every string is still a 4th from the next.${litAt(t) ? ` Look at two triangles: ${PAIRED.map(x => `${x.up ? '▲' : '▼'} ${x.name}, on strings ${strings(x)}`).join(', and ')}.` : ''}` : `${retuned()}, and both triangles fall flat: ${PAIRED.map(x => x.name).join(' and ')} are each three strings at fret ${FLAT}. So do all ▲ on strings ${strings(PAIRED.find(x => x.up)!)} and all ▼ on strings ${strings(PAIRED.find(x => !x.up)!)}; the others that cross strings 3 and 2 bend.`; } };
/** how many notes an arrow has come to */
const come = (u: number) => { const a = arrowAt(u); return a ? Math.min(a.walk.length, Math.floor(a.k * a.walk.length + 1e-9) + 1) : 0; };
const MOVING: Film = { cls: 'book-fig-moves', label: 'In space: the same neck, taped with the map, and the map under it. An arrow goes up the strings by 4ths, by major 3rds and by 5ths, on the neck and on the map; strings 1 and 2 are tuned, and it goes once more. Arrow keys turn it.', end: MOVED, secs: MOVES, start: 'Play', slide: ['The arrows, before the tuning and after it', 'In 4ths', 'Tuned'], picks: false, more: WHY,
  steps: at => ['Up by 4ths', 'Up by 3rds', 'Up by 5ths', 'Tune it', '4ths, as tuned', '3rds, as tuned', '5ths, as tuned'][at], scene: (u, _, fine) => movesAt(u, fine), lit: () => null,
  // (each note is heard as the arrow comes to it; not one that would be behind the nut)
  heard: (was, u) => { const a = arrowAt(u), b = arrowAt(was), n = come(u); if (!a || (b && b.by === a.by && b.tuned === a.tuned && come(was) >= n)) return []; const x = a.walk[n - 1]; return (a.tuned ? x.now : x.was).f < 0 ? [] : [pitchOf(x.now)]; },
  say: u => { const a = arrowAt(u); return a ? walkSaid(a.by, a.tuned) : u === 0 ? 'The neck with the map on it, every string a 4th from the next. Drag to turn them.' : u > BEFORE[2] && u <= RETUNED ? `${retuned()}.` : ''; } };

/** `quick`: as a short film that plays by itself, with one button (F413) */
function neckFigure(st: BookState, film: Film, chord: string | null, quick = false): HTMLElement {
  let t = 0, goal: number | null = null, picked = chord, raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function'; const { end } = film, secs = quick ? QUICK : film.secs;
  const paint = neckPainter(film.label), el = paint.el, out = readout(), done = () => t >= end, litNow = () => film.lit(t, picked), ring = (ms: number[]) => { if (ms.length) st.voice([{ amps: [], dur: 2.2, voices: ms.map(m => tone(midiHz(m))) }]); }, hear = (q: Spot[]) => ring(q.map(pitchOf));
  const say = () => { const s = film.say(t, picked); if (s && out.textContent !== s) out.textContent = s; };
  const view = () => ({ yaw: hand.yaw, pitch: hand.pitch, near: hand.near }), draw = () => { paint.draw(film.scene(t, picked, paint.fine), view()); chords.el.classList.toggle('book-wait', !film.picks || !done()); say(); const v = String(Math.round(t * 100)); if (slide.value !== v) slide.value = v; space.sync(); };
  // it moves by the clock and draws only while something moves and it is on screen
  const step = (ms: number) => { raf = 0; const dt = Math.min(0.05, (ms - then) / 1000), took = lapse(ms - then); then = ms; if (goal !== null) { const was = t; t = goal < t ? Math.max(goal, t - dt * 4) : Math.min(goal, Math.floor(t) + 1, t + dt / (secs[Math.floor(t)] ?? 2)); if (t > was) ring(film.heard(was, t)); if (t === goal) { goal = null; label(); } }
    hand.run(took); draw(); if (goal !== null || hand.moving()) kick(false); };
  const kick = (fresh = true) => { if (raf || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const go = (to: number) => { if (still()) { const was = t; t = to; goal = null; if (t > was) ring(film.heard(was, t)); } else goal = to; label(); draw(); kick(); };
  const play = button(film.start, ICON.play, () => { if (goal !== null) { goal = null; label(); return; } const over = done(); if (over) { picked = null; chords.set(''); if (quick) t = 0; } go(over && !quick ? 0 : still() && !quick ? Math.floor(t) + 1 : end); }, { cls: 'book-btn-play' }), next = button(film.steps(0), NEXT, () => go(Math.min(end, Math.floor(goal ?? t) + 1)));
  const label = () => { const run = goal !== null; play.querySelector('span')!.textContent = run ? 'Pause' : done() ? (quick ? 'Again' : 'Start again') : t > 0 ? 'Go on' : film.start; play.querySelector('svg')!.replaceWith(icon(run ? PAUSE : ICON.play)); next.querySelector('span')!.textContent = film.steps(Math.min(end - 1, Math.floor(goal ?? t))); (next as HTMLButtonElement).disabled = done(); };
  const slide = H('input', { type: 'range', min: 0, max: end * 100, value: 0, 'aria-label': film.slide[0] }) as HTMLInputElement; slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 100; label(); draw(); });
  const pick = (c: string) => { picked = c; goal = null; t = end; chords.set(c); label(); draw(); const q = placesOf(c)[0]; if (q) hear(q.q); }, chords = choice('Chord', CHORDS.map((c): [string, string] => [c, c]), picked ?? '', pick);
  // a click: a shape on the neck is heard; a triangle of the map is picked, and heard
  const click = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * (W * (r.height / r.width)), v = view(), flat = (q: V3) => { const s = seen(q, v); return [s.x, s.y] as Pt; };
    const near = (a: Pt, b: Pt) => { const d = [b[0] - a[0], b[1] - a[1]], k = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)); return Math.hypot(a[0] + k * d[0] - x, a[1] + k * d[1] - y); }, inside = (c: Pt[]) => { const s = c.map((a, i) => { const b = c[(i + 1) % 3]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); }); return s.every(q => q >= 0) || s.every(q => q <= 0); };
    const lit = litNow(); if (lit) { const on = t >= TUNED - 0.1 && lit.on.find(s => { const c = s.q.map(q => flat(spotAt(q))); return inside(c) || c.some((a, i) => near(a, c[(i + 1) % 3]) < 9); }); if (on) { hear(on.q); return; } }
    if (!film.picks || !done()) return; const hit = film.scene(t, picked, false).faces.filter(f => f.kind === 0 && inside(f.p.map(flat)))[0]; if (hit?.name) pick(hit.name); };
  const hand = turnable(el, { limit: () => [-1.5, 1.5], kick: () => kick(), click }), space = inSpace(el, hand);
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; if (onScreen) { paint.stale(); kick(); } else setTimeout(() => { if (!el.isConnected) paint.free(); }, 1000); }).observe(el);
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => kick()).observe(el); matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paint.stale(); kick(); });
  draw(); if (quick) { setTimeout(() => { if (el.isConnected && !t && goal === null) go(end); }, 900); return frame(`book-fig-neck3d ${film.cls} book-film`, space.el, bar(play)); }
  return frame(`book-fig-neck3d ${film.cls}`, space.el, bar(play, next, H('label', { class: 'book-torus-way' }, H('span', {}, film.slide[1]), slide, H('span', {}, film.slide[2]))), bar(chords.el), out, ...(film.more ? [H('p', { class: 'book-more' }, ...st.inline(film.more))] : []));
}
/** the map taped onto the neck, and the neck tuned */
export const tapeOnNeck = (st: BookState, p: Record<string, string>, quick = false) => neckFigure(st, TAPED, p.chord ?? null, quick);
/** the moves on it: up the strings by 4ths, by 3rds and by 5ths (F413) */
export const neckMoves = (st: BookState) => neckFigure(st, MOVING, null);
