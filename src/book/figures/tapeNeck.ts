// tape-on-neck (The map is a window, ch08; F393): were every string a 4th from the next, one row of 5ths would run on without a break, across a fret and from its
// last note round the back of the neck to the top of the fret before. So one band of the map's triangles, a fret wide, winds round the neck like clear tape,
// each turn's edge on the last one's (models/mapNeck.ts). Then the top two strings are tuned as they are, and their notes move one fret: every turn closes on
// itself. In 3D, from the side and a little above, by a parallel projection (so the neck's face is one matrix); the map over it is flat.
import { S, H } from '../../view/svg';
import { fret, tri, xy, type Pt, type TriKind } from '../../core/cd';
import { USUAL, pcOf } from '../../models/note';
import { nameOn, ownTriads } from '../../models/keyChords';
import { STRING_NAMES, TUNING, midiHz } from '../../models/pitch';
import { chordOf } from '../../models/chordText';
import { CHAIN, LAST, STRIP, TURN, allFourths, inversionOf, pointAt, stepAt, stripNames, triSpots, turnNames, type Spot } from '../../models/mapNeck';
import { tone } from '../listen';
import { INVERSION } from './neckTriads';
import { bar, button, choice, frame, icon, ICON, readout, still, svgBox } from './kit';
import type { BookState } from './state';

type V3 = [number, number, number];
const W = 560, HT = 436, R = 9.4, MAP_TOP = 20, TURNS = LAST + 2, WOUND = TURNS, END = WOUND + 1;       // (time: 0 … 1 the tape lifts off the map and lands, then a turn each, then the two strings shift)
const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6', NEXT = 'M3.5 3.2L9.5 8L3.5 12.8M12.2 3.2v9.6';
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const secs = (t: number) => (t < 1 ? 4 : t >= WOUND ? 4 : [4.5, 3.6, 2.6, 1.8][Math.floor(t) - 1] ?? 1.1);

// ---- the map: its four rows, flat on the page
const [GA, GB] = pointAt({ s: STRIP[0][0], f: 0 }), STEP = 31.6, K = STEP / xy([1, 0])[0], BAND = K * xy([0, 1])[1], ROWS = [1, 0, -1, -2].map(i => GB + i);
const START: Pt = [GA + CHAIN[0] - 2, GB], onMap = ([a, b]: Pt): Pt => { const [x] = xy([a - START[0], b - GB]), [, y] = xy([0, GB + 1 - b]); return [18 + x * K, MAP_TOP + y * K]; };     // (the tape's first note at the left of its second row; G, the open 3rd string's, is two on)

// ---- the neck in space: x along it from the headstock, y up across the strings, z toward the reader; its face at z = 0
const NUT = 76, SCALE = 938, ZOOM = 0.747, X0 = 205, CY = 318, DEEP = 46;
const wire = (f: number) => NUT + SCALE * (1 - 2 ** (-f / 12)), atFret = (f: number) => (f <= 0 ? NUT - 21 + f * 42 : (wire(f - 1) + wire(f)) / 2), alongX = (f: number) => { const k = Math.floor(f); return f === k ? atFret(f) : mix(atFret(k), atFret(k + 1), f - k); };
const gap = (x: number) => 30 + (4 * (x - NUT)) / 478, half = (x: number) => (TURN / 2) * gap(x) + 15;
/** how the reader sees it: from the front (0), or turned and from a little above (1) */
const seenFrom = (k: number) => { const yaw = 0.2 * k, pitch = 0.5 * k, c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), v = Math.sin(pitch);
  return { pitch, yaw, at: ([x, y, z]: V3): Pt => [W / 2 + ZOOM * ((x - X0) * c + z * s), CY - ZOOM * (y * u - (z * c - (x - X0) * s) * v)], face: `matrix(${ZOOM * c} ${-ZOOM * s * v} 0 ${ZOOM * u} ${W / 2 - ZOOM * X0 * c} ${CY + ZOOM * X0 * s * v})`, back: (z: number): Pt => [ZOOM * z * s, ZOOM * z * c * v] }; };

/** what is going on at time t: how far the tape is onto the neck, the turns laid, the one on its way round, the two strings' shift, the view */
export function stageAt(t: number) { const wound = Math.min(t, WOUND) - 1, laid = t < 1 ? -1 : Math.floor(wound), shift = smooth((t - WOUND - 0.35) / 0.65);
  return { land: clamp(t), laid, round: t < 1 || t >= WOUND ? 0 : smooth((wound - laid) / 0.92), shift, view: t < 1 ? smooth(t / 0.7) : 1 - smooth((t - WOUND) / 0.35) }; }
type Stage = ReturnType<typeof stageAt>;
/** how far the shift moves a place between the strings: the top two by it all, the rest not */
const shifted = (i: number) => clamp(2 - i);
/** a point of the tape, `h` notes along the chain less `b`, and `b` of the way up its width (0: its row of 5ths, 1: the next), laid on turn n of the neck */
export const laidAt = (n: number, h: number, b: number, shift: number): V3 => { const i = h - n * TURN, x = alongX(LAST - n - b + shift * shifted(i)); return [x, (TURN / 2 - i) * gap(x), 0]; };
/** the same on the tape's loose end: flat on the map, landing, or swinging round the back from the last turn laid to the next */
export function looseAt(h: number, b: number, g: Stage): V3 {
  if (g.laid < 0) {
    const e = smooth(g.land / 0.9), q = (Math.PI / 2) * smooth(e * 1.5), roll = Math.PI * smooth(e * 1.5 - 0.5), [mx, my] = onMap(START), from: V3 = [X0 + (mx - W / 2) / ZOOM, (CY - my) / ZOOM, 0], to = laidAt(0, CHAIN[0], 0, 0);
    const u = (h - CHAIN[0] + 1.5 * b * (1 - e)) * mix(STEP / ZOOM, gap(to[0]), e), v = b * mix(BAND / ZOOM, to[0] - atFret(LAST - 1), e), c = Math.cos(q), s = Math.sin(q);
    return [mix(from[0], to[0], e) + c * u + Math.cos(roll) * s * v, mix(from[1], to[1], e) - s * u + Math.cos(roll) * c * v, 90 * Math.sin(Math.PI * e) + Math.sin(roll) * v]; }
  const a = 2 * Math.PI * g.round, over = clamp((a - Math.PI / 2) / Math.PI), x = alongX(LAST - g.laid - b - over), e = (TURN / 2) * gap(x), edge = half(x), u = (h - (g.laid + 1) * TURN) * gap(x);
  const p = Math.atan2(-Math.cos(a) / edge, Math.sin(a) / DEEP), [y, z] = a < Math.PI / 2 ? [-mix(e, edge, clamp(a / 0.6)), 0] : a <= Math.PI * 1.5 ? [-edge * Math.cos(p), -DEEP * Math.sin(p)] : [mix(e, edge, clamp((2 * Math.PI - a) / 0.6)), 0];
  return [x, y - Math.cos(a) * u, z - Math.sin(a) * u];
}

// ---- the tape: its triangles, lines and notes, turn by turn; what goes over an edge of the neck is cut there
type Spotted = [h: number, b: number];
const inChain = (ps: Spotted[]) => ps.every(([h, b]) => { const t = h + TURN * b; return t >= CHAIN[0] && t <= CHAIN[1]; });
interface Turn { faces: { up: boolean; ps: Spotted[] }[]; lines: { way: string; ps: [Spotted, Spotted]; edge?: boolean }[]; notes: { i: number; b: number; name: string }[] }
const turnOf = (n: number): Turn => { const o = n * TURN, e = o + TURN, out: Turn = { faces: [], lines: [], notes: [] };
  for (let j = o; j <= e; j++) { const first = j === o, last = j === e, up: Spotted[] = [[j, 0], [j + 1, 0], [j - 1, 1]], dn: Spotted[] = [[j + 1, 0], [j - 1, 1], [j, 1]], cut: Spotted = [j, 0.5];
    if (inChain(up)) { out.faces.push({ up: true, ps: first ? [up[0], up[1], cut] : last ? [up[0], cut, up[2]] : up }); }
    if (inChain(dn)) out.faces.push({ up: false, ps: first ? [dn[0], dn[2], cut] : last ? [cut, dn[1], dn[2]] : dn });
    if (!last) for (const b of [0, 1]) if (inChain([[j, b], [j + 1, b]])) out.lines.push({ way: 'fifth', ps: [[j, b], [j + 1, b]], edge: !!b });
    if (!first && inChain([[j, 0], [j - 1, 1]])) out.lines.push({ way: 'maj3', ps: [[j, 0], [j - 1, 1]] });
    if (inChain([[j + 1, 0], [j - 1, 1]])) out.lines.push({ way: 'min3', ps: first ? [[j + 1, 0], cut] : last ? [cut, [j - 1, 1]] : [[j + 1, 0], [j - 1, 1]] });
    for (const b of [1, 0]) if (inChain([[j, b]])) out.notes.push({ i: j - o, b, name: turnNames(LAST - n - b)[j - o] }); }
  return out; };
export const TAPE = Array.from({ length: TURNS }, (_, n) => turnOf(n));

// ---- what the map and the neck show of a chord, at the end
interface Tri { kind: TriKind; a: number; b: number; q: Pt[]; name: string }
const named = (kind: TriKind, a: number, b: number): Tri => { const q = tri(kind, a, b); return { kind, a, b, q, name: USUAL[fret(q[0])] + (kind === 'dn' ? 'm' : '') }; }, KINDS: TriKind[] = ['up', 'dn'];
const SEEN = ROWS.flatMap(b => Array.from({ length: 30 }, (_, i): Pt => [GA - 6 + i, b])).filter(p => { const [x] = onMap(p); return x > -STEP && x < W + STEP; }), HELD = new Set(SEEN.map(String));
const MAP_TRIS = SEEN.flatMap(([a, b]) => KINDS.map(k => named(k, a, b - (k === 'dn' ? 1 : 0)))).filter(t => t.q.every(p => HELD.has(String(p))));
const SHAPES = [...new Map(TUNING.flatMap((_, s) => Array.from({ length: LAST + 1 }, (_, f) => pointAt({ s, f }))).flatMap(([a, b]) => KINDS.flatMap(k => [[a, b], [a - 1, b], [a, b - 1]].map(([i, j]) => named(k, i, j))))
  .flatMap(t => { const q = triSpots(t.kind, t.a, t.b, LAST); return q ? [[`${t.kind}${t.a},${t.b}`, { name: t.name, q }] as const] : []; })).values()];

/** the neck's face, in its own flat coordinates (y down, its middle at 0): a six-in-line headstock, the board, its grain, the nut, the frets, the dots, the strings */
const HEAD = (() => { const n = NUT, h = half(NUT); return `M${n} ${-h}C${n - 20} ${-h} ${n - 26} ${-h - 24} ${n - 52} ${-h - 28}C${n - 92} ${-h - 34} ${n - 120} ${-h - 14} ${n - 150} ${-h - 24}C${n - 170} ${-h - 31} ${n - 176} ${-h - 48} ${n - 202} ${-h - 46}C${n - 238} ${-h - 42} ${n - 244} ${-h + 4} ${n - 226} ${-h + 24}C${n - 214} ${-h + 38} ${n - 226} ${-h + 52} ${n - 214} ${-h + 70}L${n - 38} ${h + 30}C${n - 20} ${h + 42} ${n - 16} ${h} ${n} ${h}Z`; })();
const FAR = W + 130, BOARD = `M${NUT} ${-half(NUT)}L${FAR} ${-half(FAR)}V${half(FAR)}L${NUT} ${half(NUT)}Z`;
const post = (i: number): Pt => { const k = TURN - i; return [NUT - 50 - k * 30, half(NUT) - 17 - k * 26.5]; };
function face(): { g: SVGElement; letters: SVGElement[] } {
  const g = S('g', { class: 'book-maple' }), defs = S('defs'), stops = (id: string, across: boolean, cs: [number, string][]) => { const d = S('linearGradient', { id, x1: 0, y1: 0, x2: across ? 1 : 0, y2: across ? 0 : 1 }); d.append(...cs.map(([o, c]) => S('stop', { offset: o, 'stop-color': c }))); defs.append(d); };
  stops('tape-wood', false, [[0, '#d9ad6c'], [0.1, '#ebcb94'], [0.35, '#f3dbab'], [0.7, '#eed19b'], [1, '#d2a262']]); stops('tape-fret', true, [[0, '#7d7b76'], [0.35, '#fbfbf8'], [0.6, '#d3d1ca'], [1, '#6d6b66']]); stops('tape-steel', false, [[0, '#f6f6f3'], [0.5, '#b9b7b1'], [1, '#77756f']]);
  const clip = S('clipPath', { id: 'tape-edge' }); clip.append(S('path', { d: HEAD }), S('path', { d: BOARD })); defs.append(clip);
  const grain = S('g', { 'clip-path': 'url(#tape-edge)' });
  for (let i = 0; i < 46; i++) { const y = -142 + i * 6.1 + 2 * Math.sin(i * 2.4), sway = 1.5 + 2.5 * Math.abs(Math.sin(i * 1.7)), ph = i * 0.9;
    grain.append(S('path', { d: Array.from({ length: 27 }, (_, k) => `${k ? 'L' : 'M'}${-180 + k * 34} ${(y + sway * Math.sin(k * 0.55 + ph) + sway * 0.5 * Math.sin(k * 1.3 + ph * 2)).toFixed(1)}`).join(''), fill: 'none', stroke: '#b9823f', 'stroke-opacity': (0.1 + 0.16 * Math.abs(Math.sin(i * 3.1))).toFixed(2), 'stroke-width': (0.6 + 1.1 * Math.abs(Math.sin(i * 5.3))).toFixed(1) })); }
  // (the tuners, along the low side, under the wood; then their posts, each string's letter on its own)
  for (let i = 0; i <= TURN; i++) { const [x, y] = post(i), [u, v] = [x - 26, y + 42]; g.append(S('line', { x1: x, y1: y, x2: u, y2: v, stroke: '#8f8d87', 'stroke-width': 7 }), S('ellipse', { cx: u - 6, cy: v + 10, rx: 10, ry: 14, fill: 'url(#tape-steel)', stroke: '#6b6963', 'stroke-width': 1, transform: `rotate(32 ${u - 6} ${v + 10})` })); }
  g.prepend(defs); g.append(S('path', { d: HEAD, fill: 'url(#tape-wood)', stroke: '#8a5f2c', 'stroke-width': 1.2 }), S('path', { d: BOARD, fill: 'url(#tape-wood)', stroke: '#8a5f2c', 'stroke-width': 1.2 }), grain);
  const dot = (x: number, y: number) => g.append(S('circle', { cx: x, cy: y, r: 5, fill: '#2b2118' })); for (const f of [3, 5, 7, 9]) dot(atFret(f), 0); for (const k of [-1, 1]) dot(atFret(LAST), k * gap(atFret(LAST)));
  for (let f = 1; f <= LAST + 1; f++) { const x = wire(f), h = half(x) - 1; g.append(S('rect', { class: 'mn-wire', x: x - 2, y: -h, width: 4, height: 2 * h, rx: 1.5, fill: 'url(#tape-fret)' })); }
  const letters: SVGElement[] = [];
  for (let i = 0; i <= TURN; i++) { const y = (x: number) => (i - TURN / 2) * gap(x), [px, py] = post(i), w = (1.3 + i * 0.38).toFixed(2); g.append(S('path', { class: 'mn-string', d: `M${px} ${py}L${NUT} ${y(NUT)}L${FAR} ${y(FAR)}`, fill: 'none', stroke: '#6f6a60', 'stroke-width': w }), S('path', { d: `M${px} ${py - 0.6}L${NUT} ${y(NUT) - 0.6}L${FAR} ${y(FAR) - 0.6}`, fill: 'none', stroke: '#f4f1e8', 'stroke-width': 0.8, 'stroke-opacity': 0.8 })); }
  g.append(S('rect', { class: 'mn-nut', x: NUT - 7, y: -half(NUT), width: 8, height: 2 * half(NUT), rx: 1.5, fill: '#fbf6e6', stroke: '#a08a62', 'stroke-width': 0.8 }));
  for (let i = 0; i <= TURN; i++) { const [x, y] = post(i), t = S('text', { x, y: y + 4.6, class: 'mn-post' }); letters.push(t); g.append(S('circle', { cx: x, cy: y, r: 11, fill: 'url(#tape-steel)', stroke: '#6b6963', 'stroke-width': 1 }), t); }
  for (const f of [3, 5, 7, 9, 12]) g.append(S('text', { x: atFret(f), y: half(atFret(f)) + 20, class: 'mn-fretno' }, String(f)));
  return { g, letters };
}

/** the chords offered: C major's own triangles */
const CHORDS = ownTriads({ tonic: USUAL[0], kind: '' }).filter(c => c.q === '' || c.q === 'm').map(nameOn);
export function tapeOnNeck(st: BookState, p: Record<string, string>): HTMLElement {
  let t = 0, goal: number | null = null, lit = p.chord ?? CHORDS[0], raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function';
  const svg = svgBox(W, HT, 'The map, and under it a maple guitar neck in space. A band of the map’s triangles winds round the neck like clear tape, one turn to a fret.', 'book-mapneck'), out = readout(), T = (q: Pt) => `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`, pts = (q: Pt[]) => q.map(v => v.map(n => n.toFixed(1)).join()).join(' ');
  const disc = (name: string, r = R) => { const g = S('g', { class: 'mn-n', 'data-n': name }); g.append(S('circle', { r }), S('text', { y: 3.9 }, name)); return g; };
  // the map, once
  const sheet = S('g', { class: 'mn-map' }), faces = MAP_TRIS.map((x): [Tri, SVGElement] => { const c = x.q.map(onMap), g = S('g', { class: `mn-t ${x.kind}`, 'data-chord': x.name });
    g.append(S('polygon', { class: 'tint', points: pts(c) }), S('text', { class: 'mn-c', x: ((c[0][0] + c[1][0] + c[2][0]) / 3).toFixed(1), y: ((c[0][1] + c[1][1] + c[2][1]) / 3 + 4).toFixed(1) }, x.name)); return [x, g]; });
  const lines = [...new Map(MAP_TRIS.flatMap(({ q }) => [[0, 1], [0, 2], [1, 2]].map(([i, j]) => { const [u, w] = [q[i], q[j]].sort((m, n) => m[0] - n[0] || m[1] - n[1]), [a, b] = [onMap(u), onMap(w)];
    return [`${u}|${w}`, S('line', { class: `mn-e ${u[1] === w[1] ? 'fifth' : u[0] === w[0] ? 'maj3' : 'min3'}`, x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) })] as const; }))).values()];
  const spots = new Map(SEEN.map(q => { const g = disc(USUAL[fret(q)], 10.5); g.setAttribute('transform', T(onMap(q))); return [String(q), g]; }));
  sheet.append(...faces.map(x => x[1]), ...lines, ...spots.values());
  // the neck: the side seen from above, the headstock's and the board's thickness, the face; the tape behind it and before it
  const { g: wood, letters } = face(), side = S('path', { class: 'mn-side' }), thick = S('path', { d: HEAD, class: 'mn-side' }), behind = S('g', { class: 'mn-behind' }), before = S('g', { class: 'mn-before' }), bands = S('g', { class: 'mn-bands' }), shapes = S('g', { class: 'mn-shapes' });
  const turns = TAPE.map((x, n) => { const g = S('g', { class: 'mn-turn', 'data-turn': n }), f = x.faces.map(y => S('polygon', { class: `mn-tape ${y.up ? 'up' : 'dn'}` })), l = x.lines.map(y => S('line', { class: `mn-e ${y.way}${y.edge ? ' next' : ''}` })), d = x.notes.map(y => disc(y.name));
    g.append(...f, ...l, ...d); return { n, x, g, f, l, d, key: '' }; });
  const overs = Array.from({ length: TURNS }, () => [S('path', { class: 'mn-tape up' }), S('path', { class: 'mn-tape dn' }), S('path', { class: 'mn-tape up' }), S('path', { class: 'mn-tape dn' })]); bands.append(...overs.flat());
  svg.append(sheet, behind, thick, side, wood, bands, before, shapes);

  /** a triad's notes as the neck has its triangle, low to high, and their places in the chord */
  const inv = (c: string) => inversionOf(c.endsWith('m') ? 'dn' : 'up'), low = <X,>(c: string, l: X[]): X[] => l.map((_, i) => l[(i + inv(c)) % l.length]), inOrder = (c: string) => low(c, chordOf(c)!.notes);
  const done = () => t >= END, places = () => SHAPES.filter(x => x.name === lit), PLACES = ['root', '3rd', '5th'];
  /** the spot a note of the tape ends on, as the guitar is tuned */
  const spotOf = (n: number, i: number): Spot => { const s = TURN - i; return { s, f: LAST - n + stepAt(s) }; }, hear = (q: Spot[]) => st.voice([{ amps: [], dur: 2.2, voices: q.map(({ s, f }) => tone(midiHz(TUNING[s] + f))) }]);
  const light = () => { const on = done(), root = lit.replace('m', ''), ps = on ? places() : [], spotsOn = new Set(ps.flatMap(x => x.q.map(({ s, f }) => `${s}|${f}`))), mapOn = new Map<string, boolean>(), eye = seenFrom(0);
    for (const [x, g] of faces) { const yes = on && x.name === lit; g.classList.toggle('lit', yes); if (yes) x.q.forEach((q, i) => mapOn.set(String(q), i === 0)); } for (const [k, g] of spots) { g.classList.toggle('root', mapOn.get(k) === true); g.classList.toggle('tone', mapOn.get(k) === false); }
    for (const { n, x, d } of turns) x.notes.forEach((y, k) => { const q = spotOf(n, y.i), yes = !y.b && spotsOn.has(`${q.s}|${q.f}`), nm = d[k].dataset.n; d[k].classList.toggle('root', yes && nm === root); d[k].classList.toggle('tone', yes && nm !== root); });
    shapes.replaceChildren(...ps.map(x => { const e = S('polygon', { class: 'mn-shape', points: pts(x.q.map(({ s, f }) => eye.at([atFret(f), (s - TURN / 2) * gap(atFret(f)), 0]))) }); e.addEventListener('click', () => hear(x.q)); return e; }), ...ps.flatMap(x => inOrder(lit).map((nm, i) => { const d = disc(nm), { s, f } = x.q[i]; d.classList.add(nm === root ? 'root' : 'tone'); d.setAttribute('transform', T(eye.at([atFret(f), (s - TURN / 2) * gap(atFret(f)), 0]))); return d; }))); };
  const say = (g: Stage) => { const f = LAST - g.laid, ns = turnNames(f), ps = places(), s = done() ? `${lit} on the neck is ${inOrder(lit).join(' ')}, low to high: ${low(lit, chordOf(lit)!.formula).join(' ')}, with its ${PLACES[inv(lit)]} lowest, the ${INVERSION[inv(lit)]}. Here it is in ${ps.length} places.`
    : t === 0 ? 'One band of the map’s triangles, and under it its row of 5ths: a long strip of clear tape.' : t < 1 ? 'It turns to lie across the strings, and over, and starts at the 12th fret.'
      : t > WOUND + 0.3 ? 'Now the top two strings as they are tuned, B and E, a half step lower: their notes move up one fret, and every turn closes on itself.'
        : f < 0 ? 'The tape is on. The top two strings have been C and F, a 4th each, so that it runs on without a break.' : `${f ? `Fret ${f}` : 'Open strings'}: ${ns.join(' ')}. The ${ns[TURN]} goes round the back and starts ${f > 1 ? `fret ${f - 1}` : f ? 'the open strings' : 'the next turn'}${turnNames(f - 1)[0] === ns[TURN] ? '' : `, as ${turnNames(f - 1)[0]}`}.`;
    if (out.textContent !== s) out.textContent = s; };
  let was = '';
  const draw = () => { const g = stageAt(t), eye = seenFrom(g.view), fin = done(), view = `${g.view.toFixed(4)}|${g.shift.toFixed(4)}`, long = g.laid < 0 ? mix(20, 8, smooth(g.land)) : 8, from = g.laid < 0 ? CHAIN[0] : (g.laid + 1) * TURN;
    const inFront = g.laid < 0 || g.round === 0 || g.round > 0.66, at = (n: number, [h, b]: Spotted) => eye.at(n <= g.laid ? laidAt(n, h, b, g.shift) : looseAt(h, b, g));
    for (const o of turns) { const laid = o.n <= g.laid, home = laid || inFront ? before : behind; if (o.g.parentNode !== home) { const next = [...home.children].find(e => Number((e as SVGElement).dataset.turn) > o.n); home.insertBefore(o.g, next ?? null); }
      const key = laid ? `${view}|${o.n === g.laid}|${fin}` : ''; if (laid && key === o.key) continue; o.key = key; const { x } = o, edge = o.n >= g.laid && !g.shift;
      const clear = (ps: Spotted[]) => (laid ? 1 : clamp((long - (Math.max(...ps.map(q => q[0])) - from)) / 2.5)), show = (e: SVGElement, v: number) => { e.toggleAttribute('hidden', v <= 0); if (v > 0) e.setAttribute('opacity', v.toFixed(2)); return v > 0; };
      // (where the loose tape is seen nearly edge on, its notes fade instead of piling up)
      const flat = (n: number, [h, b]: Spotted) => { if (laid) return 1; const [p, q] = [at(n, [h, b]), at(n, [h + 1, b])]; return clamp((Math.hypot(p[0] - q[0], p[1] - q[1]) - 9) / 9); };
      o.g.toggleAttribute('hidden', !laid && o.n * TURN - from > long); if (o.g.hasAttribute('hidden')) continue;
      x.faces.forEach((y, k) => { if (show(o.f[k], clear(y.ps))) o.f[k].setAttribute('points', pts(y.ps.map(q => at(o.n, q)))); });
      x.lines.forEach((y, k) => { if (!show(o.l[k], y.edge && !edge ? 0 : clear(y.ps))) return; const [a, b] = y.ps.map(q => at(o.n, q)); Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] }).forEach(([n, v]) => o.l[k].setAttribute(n, v.toFixed(1))); });
      // (a turn's last note is the next one's first: while loose, one of them; laid, one on each string)
      x.notes.forEach((y, k) => { const q: Spotted = [o.n * TURN + y.i, y.b], spot = spotOf(o.n, y.i), name = g.shift > 0.5 && !y.b ? stripNames(spot.f)[STRIP.findIndex(l => l.includes(spot.s))] : laid ? y.name : USUAL[pcOf(y.name)]; if (!show(o.d[k], (y.b && !edge) || (!laid && y.i === TURN) ? 0 : clear([q]) * flat(o.n, q))) return; o.d[k].setAttribute('transform', T(at(o.n, q))); if (o.d[k].dataset.n !== name) { o.d[k].dataset.n = name; o.d[k].querySelector('text')!.textContent = name; } }); }
    if (view !== was) { was = view; wood.setAttribute('transform', eye.face); const [dx, dy] = eye.back(-18); thick.setAttribute('transform', `translate(${dx} ${dy}) ${eye.face}`); thick.toggleAttribute('hidden', !g.view); side.toggleAttribute('hidden', !g.view); }
    // the back of the neck, as much of it as is seen over its top edge, and the tape's turns coming over it
    const rim = (x: number) => { const all = Array.from({ length: 15 }, (_, k) => Math.PI * (1 - k / 28)), y = all.map(a => eye.at([x, -half(x) * Math.cos(a), -DEEP * Math.sin(a)])[1]); return all.slice(0, y.indexOf(Math.min(...y)) + 1); }, round = (x: number, a: number): V3 => [x, -half(x) * Math.cos(a), -DEEP * Math.sin(a)];
    if (g.view) side.setAttribute('d', `M${eye.at([NUT, half(NUT), 0])}L${eye.at([FAR, half(FAR), 0])}${rim(FAR).map(a => `L${eye.at(round(FAR, a))}`).join('')}${rim(NUT).reverse().map(a => `L${eye.at(round(NUT, a))}`).join('')}Z`);
    overs.forEach((es, n) => { const h = n * TURN; es.forEach((e, k) => { const top = k > 1, b0 = k % 2 ? 0.5 : 0, on = n > 0 && inChain([[h, b0], [h, b0 + 0.5]]) && n <= g.laid + (top ? 0 : 1); e.toggleAttribute('hidden', !on); if (!on) return;
      const lineAt = (b: number): Pt[] => { if (!top) { const x = alongX(LAST - n + 1 - b); return [eye.at([x, -(TURN / 2) * gap(x), 0]), eye.at([x, -half(x), 0])]; }
        const x = (a: number) => alongX(LAST - n + 1 - b - (a / Math.PI) * (1 - g.shift)), s = x(Math.PI); return [eye.at([s, (TURN / 2) * gap(s), 0]), ...rim(s).map(a => eye.at(round(x(a), a)))]; };
      e.setAttribute('d', `M${pts(lineAt(b0)).replace(/ /g, 'L')}L${pts(lineAt(b0 + 0.5).reverse()).replace(/ /g, 'L')}Z`); }); });
    const names = g.shift > 0.5 || t === 0 ? [...STRING_NAMES].reverse() : allFourths(); letters.forEach((e, i) => { if (e.textContent !== names[i]) e.textContent = names[i]; e.classList.toggle('other', names[i] !== STRING_NAMES[TURN - i]); });
    sheet.style.opacity = (g.laid < 0 ? 1 - 0.65 * smooth(g.land * 1.6) : 0.35 + 0.65 * smooth((t - WOUND - 0.4) / 0.6)).toFixed(2); light(); say(g); const v = String(Math.round(t * 100)); if (slide.value !== v) slide.value = v; };
  const step = (ms: number) => { raf = 0; const dt = Math.min(0.05, (ms - then) / 1000); then = ms; if (goal === null) return; const back = goal < t; t = back ? Math.max(goal, t - dt * 6) : Math.min(goal, Math.floor(t) + 1, t + dt / secs(t)); if (t === goal) { goal = null; label(); } draw(); kick(false); };
  const kick = (fresh = true) => { if (raf || goal === null || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const go = (to: number) => { if (still()) { t = to; goal = null; } else goal = to; label(); draw(); kick(); };
  const play = button('Wind it on', ICON.play, () => { if (goal !== null) { goal = null; label(); } else go(done() ? 0 : still() ? Math.floor(t) + 1 : END); }, { cls: 'book-btn-play' });
  const next = button('Next fret', NEXT, () => go(Math.min(END, Math.floor(goal ?? t) + 1)));
  const label = () => { const on = goal !== null; play.querySelector('span')!.textContent = on ? 'Pause' : done() ? 'Start again' : t > 0 ? 'Go on' : 'Wind it on'; play.querySelector('svg')!.replaceWith(icon(on ? PAUSE : ICON.play)); (next as HTMLButtonElement).disabled = done(); };
  const slide = H('input', { type: 'range', min: 0, max: END * 100, value: 0, 'aria-label': 'The tape, from the map to the neck' }) as HTMLInputElement;
  slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 100; label(); draw(); });
  const pick = (c: string) => { lit = c; goal = null; t = END; chords.set(c); label(); draw(); };
  const chords = choice('Chord', CHORDS.map((c): [string, string] => [c, c]), lit, pick);
  sheet.addEventListener('click', ev => { const n = (ev.target as Element).closest<SVGElement>('.mn-t')?.dataset.chord; if (!n) return; pick(n); hear(places()[0].q); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; kick(); }).observe(svg);
  draw();
  return frame('book-fig-tape', svg, bar(play, next, H('label', { class: 'book-torus-way' }, H('span', {}, 'Map'), slide, H('span', {}, 'Neck'))), bar(chords.el), out);
}
