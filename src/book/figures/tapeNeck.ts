// tape-on-neck (The map is a window, ch08; F393, F394): were every string a 4th from the next, one row of 5ths would run on without a break, across a fret
// and on from the top string one fret back. So a strip of the map's triangles is torn out of the map and taped across fret 3, from string 1 to string 6;
// torn off there, it goes on from string 1 at fret 2, and so to the nut. Then strings 1 and 2 are tuned down to what they are, their notes move a fret, and the
// triangles between strings 3 and 2 bend or fall flat. All of it is one scene in space, the map, the strips and a maple neck in its true sizes (neckShape.ts),
// which the reader turns (turning.ts); `sceneAt` says what is in it at any time, and neckPaint.ts draws it.
import { H } from '../../view/svg';
import { fret, tri, type Pt, type TriKind } from '../../core/cd';
import { xy } from '../../core/cd';
import { USUAL, pcOf } from '../../models/note';
import { nameOn, ownTriads } from '../../models/keyChords';
import { STRING_NAMES, TUNING, midiHz } from '../../models/pitch';
import { chordOf } from '../../models/chordText';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, stripNames, triSpots, turnNames, turnSpot, type Spot } from '../../models/mapNeck';
import { tone } from '../listen';
import { INVERSION } from './neckTriads';
import { bar, button, choice, frame, icon, ICON, readout, still } from './kit';
import { lane, pastTuner, wire, type V3 } from './neckShape';
import { MM, W, cross, neckPainter, onPage, seen, toScene, unit, type Face, type Mark, type Scene } from './neckPaint';
import { NOTES, TRIS } from './sheet3d';
import { turnable } from './turning';
import type { BookState } from './state';

/** time: a strip each, then the tuning; then, to close, a major chord and a minor one */
export const TURNS = LAST + 1, TUNED = TURNS + 1, END = TUNED + 2;
const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6', NEXT = 'M3.5 3.2L9.5 8L3.5 12.8M12.2 3.2v9.6', AHEAD = 'M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.5v3h3';
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const secs = (t: number) => [5.5, 4.6, 3.8, 3.8, 5, 5][Math.floor(t)] ?? 1.5;

// ---- the map: four rows of it, a flat sheet over the neck, facing the reader, drawn as the torus is (sheet3d.ts: its names, its pale part, its sizes, its
// green edges, where the rows begin again), and going on past both sides; the strip is the band between the middle two
const [GA, GB] = pointAt({ s: STRIP[0][0], f: 0 }), START: Pt = [GA - 2 - LAST, GB], STEP = 38, K = STEP / xy([1, 0])[0], BAND = K * xy([0, 1])[1], LEFT = 66, TOP = 20, ROWS = [2, 1, 0, -1].map(i => GB + i);      // (the strip starts on the note string 1 would have at fret LAST, LAST 5ths back from the open strings' first)
/** a point of the map on the page, before it is moved on */
const onMap = ([a, b]: Pt): Pt => [LEFT + xy([a - START[0], b - GB])[0] * K, TOP + (GB + 2 - b) * BAND];
/** a place on strip n, `i` notes along from its first and `b` of the way up to its upper row: on the map */
const mapAt = (n: number, i: number, b: number, slid: number): V3 => { const [x, y] = onMap(START); return onPage(x + (n * TURN + i + 1.5 * b) * STEP - slid, y - b * BAND); };

// ---- the strips on the neck
const atFret = (f: number) => (f > 0 ? (wire(f - 1) + wire(f)) / 2 + 1 : f ? -28 : -10), alongX = (f: number) => { const k = Math.floor(f); return mix(atFret(k), atFret(k + 1), f - k); };
/** how far the tuning moves a place between the strings: the top two by it all, the rest not */
const shifted = (i: number) => clamp(2 - i), onNeck = (i: number, f: number, z = 2.7): V3 => { const x = alongX(f); return toScene([x, lane(i, x), z]); };
/** a place on strip n, taped on */
export const laidAt = (n: number, i: number, b: number, shift: number): V3 => onNeck(i, LAST - n - b + shift * shifted(i));

type Quat = [number, number, number, number];
const quat = (u: V3, v: V3, n: V3): Quat => { const t = u[0] + v[1] + n[2]; if (t > 0) { const s = 2 * Math.sqrt(t + 1); return [s / 4, (v[2] - n[1]) / s, (n[0] - u[2]) / s, (u[1] - v[0]) / s]; }
  if (u[0] > v[1] && u[0] > n[2]) { const s = 2 * Math.sqrt(1 + u[0] - v[1] - n[2]); return [(v[2] - n[1]) / s, s / 4, (v[0] + u[1]) / s, (n[0] + u[2]) / s]; } if (v[1] > n[2]) { const s = 2 * Math.sqrt(1 + v[1] - u[0] - n[2]); return [(n[0] - u[2]) / s, (v[0] + u[1]) / s, s / 4, (n[1] + v[2]) / s]; } const s = 2 * Math.sqrt(1 + n[2] - u[0] - v[1]); return [(u[1] - v[0]) / s, (n[0] + u[2]) / s, (n[1] + v[2]) / s, s / 4]; };
const axes = ([w, x, y, z]: Quat): [V3, V3, V3] => [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]];
/** the same on its way, `p` of it done: torn out of the map it comes toward the reader, turns over, its first end goes on string 1, and it is smoothed down to string 6 */
export function flight(n: number, p: number, slid: number): (i: number, b: number) => V3 {
  const e = smooth(p / 0.66), a0 = laidAt(n, 0, 0.5, 0), a5 = laidAt(n, TURN, 0.5, 0), u1 = unit(add(a5, a0, -1)), cut = add(laidAt(n, 2, 1, 0), laidAt(n, 2, 0, 0), -1), v1 = unit(add(cut, u1, -dot(cut, u1))), q = quat(u1, v1, cross(u1, v1));
  // (from the map's own axes, which are the scene's, by the shorter way round)
  const half = Math.acos(Math.min(1, Math.abs(q[0]))), s = Math.sin(half) || 1, k = Math.sin(half * e) / s, turn: Quat = [Math.cos(half * e), ...([q[1], q[2], q[3]].map(x => x * k * (q[0] < 0 ? -1 : 1)) as V3)], [u, v, w] = axes(turn);
  const lift = 0.5 * smooth((p - 0.3) / 0.3) * (1 - smooth((p - 0.66) / 0.28)), along = add(u.map(x => x * Math.cos(lift)) as V3, w, -Math.sin(lift)), o = add(mid(mapAt(n, 0, 0.5, slid), a0, e), [0, 0, 1], 70 * Math.sin(Math.PI * e) ** 2), step = mix(STEP * MM, far(a5, a0) / TURN, e), wide = mix(BAND * MM, Math.hypot(...cut), e), lean = 1.5 * STEP * MM * (1 - smooth(e * 1.3));
  return (i, b) => { const press = smooth((p - 0.64 - 0.045 * Math.max(0, i)) / 0.12), free = add(add(o, along, i * step + (b - 0.5) * lean), v, (b - 0.5) * wide); return press ? mid(free, laidAt(n, i, b, 0), press) : free; }; }

// ---- a strip: its triangles, each corner at [i, b], and its notes
type At = [i: number, b: number];
const inChain = (n: number, ps: At[]) => ps.every(([i, b]) => (n + b) * TURN + i <= CHAIN[1]), EDGE = 0.46;
/** (the corners in the painter's order: opposite the 5th, the major 3rd, the minor 3rd) */
export const TAPE = Array.from({ length: TURNS }, (_, n) => { const faces: { up: boolean; ps: [At, At, At] }[] = [], notes: { i: number; b: number; name: string }[] = [];
  for (let j = -1; j <= TURN + 1; j++) { const up: [At, At, At] = [[j - 1, 1], [j + 1, 0], [j, 0]], dn: [At, At, At] = [[j + 1, 0], [j - 1, 1], [j, 1]]; if (inChain(n, up)) faces.push({ up: true, ps: up }); if (inChain(n, dn)) faces.push({ up: false, ps: dn }); }
  for (const b of [1, 0]) for (let i = 0; i <= TURN; i++) if (inChain(n, [[i, b]])) notes.push({ i, b, name: turnNames(LAST - n - b)[i] });
  return { faces, notes }; });
/** a triangle in N × N parts, each corner's weights */
const parts = (N: number): [V3, V3, V3][] => { const out: [V3, V3, V3][] = [], k = (i: number, j: number): V3 => [i / N, j / N, (N - i - j) / N]; for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { out.push([k(i + 1, j), k(i, j + 1), k(i, j)]); if (i + j < N - 1) out.push([k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)]); } return out; }, FINE = parts(5), WHOLE = parts(1);
const blend = (k: V3, x: V3, y: V3, z: V3): V3 => [0, 1, 2].map(c => k[0] * x[c] + k[1] * y[c] + k[2] * z[c]) as V3;

// ---- the map's triangles and notes, and the chords' shapes on the neck
interface Tri { kind: TriKind; a: number; b: number; q: Pt[]; name: string }
const named = (kind: TriKind, a: number, b: number): Tri => { const q = tri(kind, a, b); return { kind, a, b, q, name: USUAL[fret(q[0])] + (kind === 'dn' ? 'm' : '') }; }, KINDS: TriKind[] = ['up', 'dn'];
/** what the torus writes at a place of the map, and whether that is in the key's own part; the same place comes again every twelve 5ths and every three rows */
const again = (a: number, b: number) => `${((a % 12) + 12) % 12}|${((b % 3) + 3) % 3}`, NOTE_AT = new Map(NOTES.map(n => [again(n.a, n.b), n.name])), TRI_AT = new Map(TRIS.map(t => [t.kind + again(t.a, t.b), t]));
const noteAt = ([a, b]: Pt) => NOTE_AT.get(again(a, b))!, same = (c: string) => { const x = chordOf(c)!; return USUAL[pcOf(x.notes[0])] + (c.endsWith('m') ? 'm' : ''); };
const WIDE = Math.ceil(W / STEP) + TURNS * TURN + 8, GRID = ROWS.flatMap(b => Array.from({ length: WIDE }, (_, i): Pt => [START[0] - 7 + i, b])), HELD = new Set(GRID.map(String));
const MAP_TRIS = GRID.flatMap(([a, b]) => KINDS.map(k => named(k, a, b - (k === 'dn' ? 1 : 0)))).filter(t => t.q.every(p => HELD.has(String(p)))).map(t => { const on = TRI_AT.get(t.kind + again(t.a, t.b))!, [y0, y1] = [ROWS[ROWS.length - 1], ROWS[0]].map(y => t.q.filter(x => x[1] === y).length === 2); return { ...t, name: on.name, pale: !on.own, rim: y0 || y1, band: t.q.every(x => x[1] === GB || x[1] === GB + 1) }; });
const SHAPES = [...new Map(TUNING.flatMap((_, s) => Array.from({ length: LAST + 1 }, (_, f) => pointAt({ s, f }))).flatMap(([a, b]) => KINDS.flatMap(k => [[a, b], [a - 1, b], [a, b - 1]].map(([i, j]) => named(k, i, j))))
  .flatMap(t => { const q = triSpots(t.kind, t.a, t.b, LAST); return q ? [[`${t.kind}${t.a},${t.b}`, { name: t.name, up: t.kind === 'up', q }] as const] : []; })).values()];
export const placesOf = (chord: string) => SHAPES.filter(x => x.name === same(chord));
const inv = (c: string) => inversionOf(c.endsWith('m') ? 'dn' : 'up');
/** a triad's notes, or what is listed in their order, as the neck has its triangle, low to high */
const low = <X,>(c: string, l: X[]): X[] => l.map((_, i) => l[(i + inv(c)) % l.length]), inOrder = (c: string) => low(c, chordOf(c)!.notes);
const spotNote = ({ s, f }: Spot) => stripNames(f)[STRIP.findIndex(l => l.includes(s))], spotAt = ({ s, f }: Spot, z?: number): V3 => onNeck(TURN - s, f, z);

/** the two chords it closes with: C major's own, and its relative minor */
export const CLOSING = ownTriads({ tonic: USUAL[0], kind: '' }).filter(c => c.step === 0 || c.step === 5).map(nameOn);
/** the chord lit at time t: none till the neck is tuned, then the major one, then the minor one (or, at the end, the one picked) */
export const litAt = (t: number, picked?: string): string | null => (t >= END && picked ? picked : t <= TUNED + 0.08 ? null : CLOSING[t <= TUNED + 1.08 ? 0 : 1]);
/** what is there at time t, with the chord `lit` lit */
export function sceneAt(t: number, lit: string | null, fine = true): Scene {
  const n = Math.min(TURNS - 1, Math.floor(t)), part = t >= TURNS ? 1 : t - n, tuned = t - TURNS, shift = smooth((tuned - 0.2) / 0.65), back = smooth((tuned - 0.72) / 0.28), end = lit !== null, faces: Face[] = [], marks: Mark[] = [], bars: [V3, V3][] = [];
  // the map moves on so that the next strip is always torn off at the same place, and is whole again at the end
  const roll = (k: number) => k * TURN * STEP, slid = mix(tuned >= 0 || !n ? roll(n) : mix(roll(n - 1), roll(n), smooth(part / 0.2)), 0, back), wait = n ? 0.2 : 0.02, gone = tuned >= 0 ? TURNS : n + (part > wait ? 1 : 0), rip = gone && !back ? gone * TURN - EDGE : -99;
  const fade = (x: number) => smooth((x - 2) / 46) * smooth((W - 2 - x) / 46), root = lit && chordOf(lit)!.notes[0], on = new Map<string, 'root' | 'tone'>();
  for (const x of MAP_TRIS) { const c = x.q.map(q => { const [u, v] = onMap(q); return [u - slid, v] as Pt; }), m = (c[0][0] + c[1][0] + c[2][0]) / 3, f = Math.min(...c.map(q => fade(q[0]))) * (x.band && back ? back : 1); if (f <= 0) continue; const yes = !!lit && same(x.name) === same(lit); if (yes) x.q.forEach((q, i) => on.set(String(q), i ? 'tone' : 'root'));
    const order = x.kind === 'up' ? [1, 2, 0] : [1, 0, 2], i = x.q.map(q => q[0] - START[0] - (q[1] - GB)), first = Math.min(...i); if (x.band && first < rip - 1) continue;      // (i: how far along the chain each corner is)
    faces.push({ p: order.map(j => onPage(...c[j])) as Face['p'], up: x.kind === 'up', kind: 0, lit: yes, name: x.name, pale: x.pale && !yes, rim: x.rim, fade: f, ...(x.band && gone && !back ? { tear: { i: order.map(j => i[j]) as V3, b: order.map(j => x.q[j][1] - GB) as V3, lo: rip, hi: 999 } } : {}) });
    if (!(x.band && first < rip)) marks.push({ p: onPage(m, (c[0][1] + c[1][1] + c[2][1]) / 3), name: x.name, kind: 'chord', size: 0.237 * STEP * MM, alpha: f * (x.pale && !yes ? 0.55 : 1), pull: 0.6 }); }
  for (const q of GRID) { const [x, y] = onMap(q), f = fade(x - slid); if (f > 0) marks.push({ p: onPage(x - slid, y), name: noteAt(q), kind: 'note', size: 0.25 * STEP * MM, state: on.get(String(q)), alpha: f, pull: 1 }); }
  // the strips: those on the neck, and the one on its way
  let shade = 0; TAPE.forEach((x, k) => { const p = k < n || tuned >= 0 ? 1 : k > n ? 0 : clamp((part - wait) / (0.97 - wait)); if (p <= 0) return; const fly = p < 1 ? flight(k, p, slid) : null, at = (i: number, b: number) => (fly ? fly(i, b) : laidAt(k, i, b, shift)); if (fly) shade = 0.75 * smooth((p - 0.25) / 0.2) * (1 - smooth((p - 0.7) / 0.25));
    for (const y of x.faces) { const c = y.ps.map(q => at(...q)); if (!fine && y.ps.some(q => q[0] < 0 || q[0] > TURN)) continue; for (const w of fly && fine ? FINE : WHOLE) { const i = w.map(v => v[0] * y.ps[0][0] + v[1] * y.ps[1][0] + v[2] * y.ps[2][0]) as V3, b = w.map(v => v[0] * y.ps[0][1] + v[1] * y.ps[1][1] + v[2] * y.ps[2][1]) as V3; faces.push({ p: (fly && fine ? w.map((_, j) => fly(i[j], b[j])) : w.map(v => blend(v, c[0], c[1], c[2]))) as Face['p'], k: w, up: y.up, kind: 1, tear: { i, b, lo: -EDGE, hi: TURN + EDGE } }); } }
    // (its upper row is the next strip's row: there until that one is taped over it)
    for (const y of x.notes) { if (y.b && k < TURNS - 1 && (k + 1 < n || tuned >= 0)) continue; const q = turnSpot(k + y.b, y.i, true); marks.push({ p: at(y.i, y.b), name: shift > 0.5 ? spotNote({ s: q.s, f: Math.max(0, q.f) }) : p < 0.5 ? noteAt([START[0] + k * TURN + y.i + y.b, GB + y.b]) : y.name, kind: 'note', size: 3.1, pull: p < 1 ? 3 : 5 }); } });
  if (lit) for (const x of placesOf(lit)) { const c = x.q.map(q => spotAt(q, 3.4)) as Face['p']; faces.push({ p: c, up: x.up, kind: 2, name: lit }); bars.push([c[0], c[1]], [c[1], c[2]], [c[0], c[2]]); inOrder(lit).forEach((nm, i) => marks.push({ p: c[i], name: nm, kind: 'note', size: 3.25, state: nm === root ? 'root' : 'tone', pull: 7 })); }
  // the strings' letters, by their tuners
  const fourths = t > 0 && tuned < 0.2; (fourths ? allFourths() : [...STRING_NAMES].reverse()).forEach((name, i) => marks.push({ p: toScene(pastTuner(i, 42)), name, kind: 'string', size: 4.7, state: name === STRING_NAMES[TURN - i] ? undefined : 'other', pull: 0 }));
  return { faces, marks, bars, peg: shift * 2 * Math.PI, shade };
}

/** the chords offered: C major's own triangles */
const CHORDS = ownTriads({ tonic: USUAL[0], kind: '' }).filter(c => c.q === '' || c.q === 'm').map(nameOn), PLACES = ['root', '3rd', '5th'];
const LABEL = 'In space: the map, and under it a maple guitar neck with its headstock. A strip of the map’s triangles is torn out and taped across the strings, one strip to a fret. Arrow keys turn it.';
export function tapeOnNeck(st: BookState, p: Record<string, string>): HTMLElement {
  let t = 0, goal: number | null = null, picked = p.chord ?? CLOSING[1], raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function';
  const paint = neckPainter(LABEL), el = paint.el, out = readout(), done = () => t >= END, litNow = () => litAt(t, picked), hear = (q: Spot[]) => st.voice([{ amps: [], dur: 2.2, voices: q.map(({ s, f }) => tone(midiHz(TUNING[s] + f))) }]);
  const say = () => { const n = Math.ceil(t) - 1, f = LAST - n, ns = turnNames(f), lit = litNow(), up = turnNames(f - 1)[0], [b1, b2] = [allFourths(), [...STRING_NAMES].reverse()], s = lit ? chordSaid(lit)
    : t === 0 ? 'The map, and a maple neck. Drag to turn them.' : t > TURNS ? `Now strings 1 and 2 are tuned down a half step, ${b1[0]} to ${b2[0]} and ${b1[1]} to ${b2[1]}. Their notes move up one fret, and the triangles between strings 3 and 2 bend, or fall flat.`
      : `${f ? `Fret ${f}` : 'Open strings'}, from string 1 to string 6: ${ns.join(' ')}. ${f ? `The strip is torn off at the ${ns[TURN]}, and goes on with ${up === ns[TURN] ? 'it' : up} from string 1, ${f > 1 ? `fret ${f - 1}` : 'open'}.` : 'So far every string is a 4th from the next.'}`; if (out.textContent !== s) out.textContent = s; };
  const chordSaid = (c: string) => { const many = placesOf(c).length, k = inv(c), minor = c.endsWith('m'); return `${minor ? '▼ Minor' : '▲ Major'}: ${c} is ${inOrder(c).join(' ')}, low to high, ${low(c, chordOf(c)!.formula).join(' ')}. Its ${PLACES[k]} is lowest: the ${INVERSION[k]}, as in every ${minor ? '▼' : '▲'} on the neck. ${many ? `Here it is in ${many === 1 ? 'one place' : `${many} places`}` : 'Its places are higher up the neck'}.`; };
  const view = () => ({ yaw: hand.yaw, pitch: hand.pitch }), draw = () => { paint.draw(sceneAt(t, litNow(), paint.fine), view()); chords.el.classList.toggle('book-wait', !done()); say(); const v = String(Math.round(t * 100)); if (slide.value !== v) slide.value = v; front.hidden = Math.hypot(hand.yaw, hand.pitch) < 0.02; };
  // it moves by the clock and draws only while something moves and it is on screen
  const step = (ms: number) => { raf = 0; const dt = Math.min(0.05, (ms - then) / 1000); then = ms; if (goal !== null) { t = goal < t ? Math.max(goal, t - dt * 4) : Math.min(goal, Math.floor(t) + 1, t + dt / secs(t)); if (t === goal) { goal = null; label(); } }
    hand.run(dt); if (home) { const k = Math.exp(-dt * 7), y = Math.atan2(Math.sin(hand.yaw), Math.cos(hand.yaw)); hand.yaw = y * k; hand.pitch *= k; if (Math.hypot(hand.yaw, hand.pitch) < 0.01 || still()) { hand.home(); home = false; } } draw(); if (goal !== null || hand.moving() || home) kick(false); };
  const kick = (fresh = true) => { if (raf || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const go = (to: number) => { if (still()) { t = to; goal = null; } else goal = to; label(); draw(); kick(); };
  const play = button('Tape it on', ICON.play, () => { if (goal !== null) { goal = null; label(); return; } const over = done(); if (over) { picked = CLOSING[1]; chords.set(picked); } go(over ? 0 : still() ? Math.floor(t) + 1 : END); }, { cls: 'book-btn-play' }), next = button('Next strip', NEXT, () => go(Math.min(END, Math.floor(goal ?? t) + 1)));
  let home = false; const front = button('Front view', AHEAD, () => { home = true; kick(); }, { cls: 'book-neck-front' });
  const label = () => { const run = goal !== null; play.querySelector('span')!.textContent = run ? 'Pause' : done() ? 'Start again' : t > 0 ? 'Go on' : 'Tape it on'; play.querySelector('svg')!.replaceWith(icon(run ? PAUSE : ICON.play)); next.querySelector('span')!.textContent = ['Tune it', 'Major', 'Minor', 'Minor'][Math.floor(goal ?? t) - TURNS] ?? 'Next strip'; (next as HTMLButtonElement).disabled = done(); };
  const slide = H('input', { type: 'range', min: 0, max: END * 100, value: 0, 'aria-label': 'The strips, from the map to the neck' }) as HTMLInputElement; slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 100; label(); draw(); });
  const pick = (c: string) => { picked = c; goal = null; t = END; chords.set(c); label(); draw(); }, chords = choice('Chord', CHORDS.map((c): [string, string] => [c, c]), picked, pick);
  // a click: a shape on the neck is heard; a triangle of the map is picked, and heard
  const click = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * (W * (r.height / r.width)), v = view(), flat = (q: V3) => { const s = seen(q, v); return [s.x, s.y] as Pt; };
    const near = (a: Pt, b: Pt) => { const d = [b[0] - a[0], b[1] - a[1]], k = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)); return Math.hypot(a[0] + k * d[0] - x, a[1] + k * d[1] - y); }, inside = (c: Pt[]) => { const s = c.map((a, i) => { const b = c[(i + 1) % 3]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); }); return s.every(q => q >= 0) || s.every(q => q <= 0); };
    const lit = litNow(); if (lit) { const on = placesOf(lit).find(s => { const c = s.q.map(q => flat(spotAt(q))); return inside(c) || c.some((a, i) => near(a, c[(i + 1) % 3]) < 9); }); if (on) { hear(on.q); return; } }
    if (!done()) return; const hit = sceneAt(t, lit, false).faces.filter(f => f.kind === 0 && inside(f.p.map(flat)))[0]; if (hit?.name) { pick(hit.name); const q = placesOf(hit.name)[0]; if (q) hear(q.q); } };
  const hand = turnable(el, { limit: () => [-1.5, 1.5], kick: () => { home = false; kick(); }, click });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; if (onScreen) { paint.stale(); kick(); } else setTimeout(() => { if (!el.isConnected) paint.free(); }, 1000); }).observe(el);
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => kick()).observe(el); matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paint.stale(); kick(); });
  draw();
  return frame('book-fig-tape', el, bar(play, next, H('label', { class: 'book-torus-way' }, H('span', {}, 'Map'), slide, H('span', {}, 'Neck'))), bar(chords.el, front), out);
}
