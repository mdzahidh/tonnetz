// map-on-neck (The map is a window, ch08; F390, F392): the neck, one fret at a time. Over it the app's map, flat; each fret is a strip of five neighbors in one of
// its rows of 5ths, which is picked up, turned a quarter and laid across the strings: four notes from the G string down, then its end round to the
// top two (models/mapNeck.ts). With all of them laid, a chord's triangle is lit on the map and on the neck. The neck is drawn as a real one is:
// frets closer as they go up, strings wider apart. High E on top, as in tab and as the app draws it.
import { S, H } from '../../view/svg';
import { fret, tri, xy, type Pt, type TriKind } from '../../core/cd';
import { USUAL } from '../../models/note';
import { nameOn, ownTriads } from '../../models/keyChords';
import { STRING_NAMES, TUNING, midiHz } from '../../models/pitch';
import { STRIP, pointAt, stripAt, stripNames, triSpots, type Spot } from '../../models/mapNeck';
import { tone } from '../listen';
import { bar, button, choice, frame, icon, ICON, readout, still, svgBox } from './kit';
import type { BookState } from './state';

const W = 560, HT = 436, LAST = 12, FRETS = LAST + 1, R = 10.5, MAP_TOP = 20, TURN = 0.6;
const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6', NEXT = 'M3.5 3.2L9.5 8L3.5 12.8M12.2 3.2v9.6';
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** how long fret f's strip takes, in seconds: the first ones slowly, then quicker */
const secs = (f: number) => [3.2, 2.8, 2.2, 1.6][f] ?? 0.9;

// ---- the map: its four rows, wide enough for every strip
const [A0, B0] = stripAt(0), STEP = 31.6, K = STEP / xy([1, 0])[0], TOP_ROW = B0 + 1, ROWS = [0, 1, 2, 3].map(i => TOP_ROW - i);
/** where a point of the map is drawn */
export const onMap = ([a, b]: Pt): Pt => { const [x] = xy([a - A0, b - B0]), [, y] = xy([0, TOP_ROW - b]); return [W - 5.15 * STEP + x * K, MAP_TOP + y * K]; };

// ---- the neck
const MID = 322, NUT = 52, SCALE = 956, wire = (f: number) => NUT + SCALE * (1 - 2 ** (-f / 12)), spX = (f: number) => (f === 0 ? NUT - 21 : (wire(f - 1) + wire(f)) / 2);
const gap = (x: number) => 30 + (4 * (x - NUT)) / 478, spY = (s: number, x: number) => MID - (s - 2.5) * gap(x);
/** the spot of a string (one past the low E: where the strip's end hangs before it goes round) at a fret */
const spot = (s: number, f: number): Pt => [spX(f), spY(s, spX(f))];

/** fret f's strip, u of the way down: its five notes, the last two's other place, and the turn so far. First it turns as one piece onto the strings from the G
 *  down, its fifth note past the low E; then its end goes round to the top two strings, the E left there too */
export function strip(f: number, u: number): { four: Pt[]; end: Pt[]; turn: number; round: number } {
  const e = smooth(u / TURN), round = smooth((u - TURN) / (1 - TURN)), at = stripAt(f), from = onMap([at[0] + 2, at[1]]), to = spot(STRIP[2][0], f), wide = mix(STEP, gap(spX(f)), e), th = (Math.PI / 2) * e;
  const place = (i: number): Pt => [mix(from[0], to[0], e) + (i - 2) * wide * Math.cos(th), mix(from[1], to[1], e) + (i - 2) * wide * Math.sin(th)];
  const up = (TUNING.length - 1) * gap(spX(f)) * round, aside = 31 * Math.sqrt(Math.max(0, Math.sin(Math.PI * round)));
  return { four: [0, 1, 2, 3].map(place), end: [3, 4].map(place).map(([x, y]): Pt => [x + aside, y - up]), turn: 90 * e, round };
}

interface Tri { kind: TriKind; a: number; b: number; q: Pt[]; name: string }
const named = (kind: TriKind, a: number, b: number): Tri => { const q = tri(kind, a, b); return { kind, a, b, q, name: USUAL[fret(q[0])] + (kind === 'dn' ? 'm' : '') }; };
const KINDS: TriKind[] = ['up', 'dn'];
/** the map's points and triangles in sight, and the triangles the neck has whole, each once */
const SEEN = ROWS.flatMap(b => Array.from({ length: 30 }, (_, i): Pt => [A0 - 18 + i, b])).filter(p => { const [x] = onMap(p); return x > -STEP && x < W + STEP; }), HELD = new Set(SEEN.map(String));
const MAP_TRIS = SEEN.flatMap(([a, b]) => KINDS.map(k => named(k, a, b - (k === 'dn' ? 1 : 0)))).filter(t => t.q.every(p => HELD.has(String(p))));
const SHAPES = [...new Map(TUNING.flatMap((_, s) => Array.from({ length: FRETS }, (_, f) => pointAt({ s, f }))).flatMap(([a, b]) => KINDS.flatMap(k => [[a, b], [a - 1, b], [a, b - 1]].map(([i, j]) => named(k, i, j))))
  .flatMap(t => { const q = triSpots(t.kind, t.a, t.b, LAST); return q ? [[`${t.kind}${t.a},${t.b}`, { name: t.name, q }] as const] : []; })).values()];

/** a maple neck from the nut to past the 12th fret: the wood and its grain, the nut, the frets, the dots, the strings */
function maple(): SVGElement {
  const g = S('g', { class: 'book-maple' }), edge = (x: number, k: number) => MID + k * (2.5 * gap(x) + 15), defs = S('defs'), stops = (id: string, across: boolean, cs: [number, string][]) => { const d = S('linearGradient', { id, x1: 0, y1: 0, x2: across ? 1 : 0, y2: across ? 0 : 1 }); d.append(...cs.map(([o, c]) => S('stop', { offset: o, 'stop-color': c }))); defs.append(d); };
  stops('maple-wood', false, [[0, '#c9995a'], [0.07, '#e6c48c'], [0.3, '#f2d9a8'], [0.65, '#eed19b'], [0.93, '#dfb87c'], [1, '#b98647']]); stops('maple-fret', true, [[0, '#7d7b76'], [0.35, '#fbfbf8'], [0.6, '#d3d1ca'], [1, '#6d6b66']]);
  const clip = S('clipPath', { id: 'maple-edge' }), body = `M0 ${edge(0, -1)}L${W} ${edge(W, -1)}V${edge(W, 1)}L0 ${edge(0, 1)}Z`; clip.append(S('path', { d: body })); defs.append(clip);
  const grain = S('g', { 'clip-path': 'url(#maple-edge)' });
  for (let i = 0; i < 34; i++) { const y = MID - 102 + i * 6.1 + 2 * Math.sin(i * 2.4), sway = 1.5 + 2.5 * Math.abs(Math.sin(i * 1.7)), ph = i * 0.9;
    grain.append(S('path', { d: Array.from({ length: 18 }, (_, k) => `${k ? 'L' : 'M'}${k * 33} ${(y + sway * Math.sin(k * 0.55 + ph) + sway * 0.5 * Math.sin(k * 1.3 + ph * 2)).toFixed(1)}`).join(''), fill: 'none', stroke: '#b9823f', 'stroke-opacity': (0.1 + 0.16 * Math.abs(Math.sin(i * 3.1))).toFixed(2), 'stroke-width': (0.6 + 1.1 * Math.abs(Math.sin(i * 5.3))).toFixed(1) })); }
  g.append(defs, S('path', { d: body, fill: 'url(#maple-wood)', stroke: '#8a5f2c', 'stroke-width': 1 }), grain);
  const dot = (x: number, y: number) => g.append(S('circle', { cx: x, cy: y, r: 5, fill: '#2b2118' }));
  for (const f of [3, 5, 7, 9]) dot(spX(f), MID); for (const k of [-1, 1]) dot(spX(LAST), MID + k * gap(spX(LAST)));
  for (let f = 1; f <= LAST; f++) { const x = wire(f); g.append(S('rect', { x: x - 2, y: edge(x, -1) + 1, width: 4, height: edge(x, 1) - edge(x, -1) - 2, rx: 1.5, fill: 'url(#maple-fret)' })); }
  g.append(S('rect', { x: NUT - 7, y: edge(NUT, -1), width: 8, height: edge(NUT, 1) - edge(NUT, -1), rx: 1.5, fill: '#fbf6e6', stroke: '#a08a62', 'stroke-width': 0.8 }));
  TUNING.forEach((_, s) => g.append(S('line', { x1: 0, y1: spY(s, 0), x2: W, y2: spY(s, W), stroke: '#6f6a60', 'stroke-width': (3.2 - s * 0.42).toFixed(2) }), S('line', { x1: 0, y1: spY(s, 0) - 0.5, x2: W, y2: spY(s, W) - 0.5, stroke: '#f4f1e8', 'stroke-width': (1 - s * 0.1).toFixed(2), 'stroke-opacity': 0.8 })));
  for (const f of [3, 5, 7, 9, 12]) g.append(S('text', { x: spX(f), y: edge(spX(f), -1) - 8, class: 'book-maple-n' }, String(f)));
  TUNING.forEach((_, s) => g.append(S('text', { x: 9, y: spY(s, 9) + 4, class: 'book-maple-s' }, STRING_NAMES[s])));
  return g;
}

/** the chords offered: C major's own triangles */
const CHORDS = ownTriads({ tonic: USUAL[0], kind: '' }).filter(c => c.q === '' || c.q === 'm').map(nameOn);
export function mapOnNeck(st: BookState, p: Record<string, string>): HTMLElement {
  let t = 0, goal: number | null = null, lit = p.chord ?? CHORDS[0], raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function';
  const svg = svgBox(W, HT, 'The map, and under it a maple guitar neck. Each fret is five neighbors in one row of 5ths, turned and laid across the strings.', 'book-mapneck'), out = readout(), T = (q: Pt) => `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`, pts = (q: Pt[]) => q.map(v => v.map(n => n.toFixed(1)).join()).join(' ');
  const disc = (name: string, cls = '') => { const g = S('g', { class: `mn-n${cls}`, 'data-n': name }); g.append(S('circle', { r: R }), S('text', { y: 4 }, name)); return g; };
  // the map, once
  const sheet = S('g', { class: 'mn-map' }), faces = MAP_TRIS.map((x): [Tri, SVGElement] => { const c = x.q.map(onMap), g = S('g', { class: `mn-t ${x.kind}`, 'data-chord': x.name });
    g.append(S('polygon', { class: 'tint', points: pts(c) }), S('text', { class: 'mn-c', x: ((c[0][0] + c[1][0] + c[2][0]) / 3).toFixed(1), y: ((c[0][1] + c[1][1] + c[2][1]) / 3 + 4).toFixed(1) }, x.name)); return [x, g]; });
  const lines = [...new Map(MAP_TRIS.flatMap(({ q }) => [[0, 1], [0, 2], [1, 2]].map(([i, j]) => { const [u, w] = [q[i], q[j]].sort((m, n) => m[0] - n[0] || m[1] - n[1]), [a, b] = [onMap(u), onMap(w)];
    return [`${u}|${w}`, S('line', { class: `mn-e ${u[1] === w[1] ? 'fifth' : u[0] === w[0] ? 'maj3' : 'min3'}`, x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) })] as const; }))).values()];
  const spots = new Map(SEEN.map(q => { const g = disc(USUAL[fret(q)]); g.setAttribute('transform', T(onMap(q))); return [String(q), g]; }));
  sheet.append(...faces.map(x => x[1]), ...lines, ...spots.values());
  const ring = (n: number, cls: string) => S('rect', { class: `mn-ring ${cls}`, rx: R + 4, x: (-(n - 1) * STEP) / 2 - R - 4, y: -R - 4, width: (n - 1) * STEP + 2 * R + 8, height: 2 * R + 8 }), setRing = (r: SVGElement, q: Pt[], turn: number) => { const a = q[0], b = q[q.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); r.setAttribute('x', (-l / 2 - R - 4).toFixed(1)); r.setAttribute('width', (l + 2 * R + 8).toFixed(1)); r.setAttribute('transform', `${T([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])} rotate(${turn.toFixed(1)})`); };
  const here = ring(5, 'here'), four = ring(4, 'four'), end = ring(2, 'end'), shapes = S('g', { class: 'mn-shapes' });
  // each strip: its four notes, and the two of its end
  const strips = Array.from({ length: FRETS }, (_, f) => { const ns = stripNames(f), g = S('g', { class: 'mn-strip', 'data-fret': f }), a = ns.slice(0, 4).map(n => disc(n)), b = ns.slice(3).map(n => disc(n)), ties = [0, 1].map(() => S('line', { class: 'mn-tie' })); g.append(...ties, ...a, ...b); return { f, ns, g, a, b, ties }; });   // (its 5ths stay joined: between its two pieces, from B to G, no line)
  svg.append(maple(), sheet, here, shapes, ...strips.map(x => x.g), four, end);

  const done = () => t >= FRETS, now = () => Math.min(FRETS - 1, Math.floor(t)), places = () => SHAPES.filter(x => x.name === lit), nameAt = ({ s, f }: Spot) => strips[f].ns[STRIP.findIndex(l => l.includes(s))];
  const light = () => { const on = done(), root = lit.replace('m', ''), ps = on ? places() : [], spotsOn = new Set(ps.flatMap(x => x.q.map(({ s, f }) => `${s}|${f}`))), mapOn = new Map<string, boolean>();
    for (const [x, g] of faces) { const yes = on && x.name === lit; g.classList.toggle('lit', yes); if (yes) x.q.forEach((q, i) => mapOn.set(String(q), i === 0)); } for (const [k, g] of spots) { g.classList.toggle('root', mapOn.get(k) === true); g.classList.toggle('tone', mapOn.get(k) === false); }
    for (const { f, a, b, ns } of strips) [...a, ...b].forEach((g, i) => { const s = i < 4 ? STRIP[i][0] : i === 4 ? STRIP[3][1] : STRIP[4][0], yes = spotsOn.has(`${s}|${f}`), n = ns[i < 4 ? i : i - 1]; g.classList.toggle('root', yes && n === root); g.classList.toggle('tone', yes && n !== root); });
    shapes.replaceChildren(...ps.map(x => { const e = S('polygon', { class: 'mn-shape', points: pts(x.q.map(({ s, f }) => spot(s, f))) }); e.addEventListener('click', () => hear(x.q)); return e; })); };
  const hear = (q: Spot[]) => st.voice([{ amps: [], dur: 2.2, voices: q.map(({ s, f }) => tone(midiHz(TUNING[s] + f))) }]);
  const say = () => { const f = now(), ns = strips[f].ns, u = t - f, at = f ? `Fret ${f}` : 'Open strings', ps = places(), s = done() ? `Every fret is a strip of the map. ${lit} is ${ps[0].q.map(nameAt).join(' ').replace(/ (\S+)$/, ' and $1')}, low to high, on three strings side by side, here in ${ps.length} places.`
    : t === 0 ? `Open strings: ${ns.join(' ')}, five neighbors in one row of 5ths.` : u < TURN ? `${at}: ${ns.slice(0, 4).join(' ')}, a 5th each time, from the G string down.` : `${at}: the end of the strip, ${ns.slice(3).join(' ')}, goes on the top two strings.`; if (out.textContent !== s) out.textContent = s; };
  let was = -1;
  const draw = () => { const f = now(), fin = done();
    strips.forEach(x => { const u = Math.min(1, t - x.f); x.g.toggleAttribute('hidden', u <= 0); if (u <= 0 || (u === 1 && x.g.dataset.laid)) return; const q = strip(x.f, u); x.a.forEach((g, i) => g.setAttribute('transform', T(q.four[i]))); x.b.forEach((g, i) => g.setAttribute('transform', T(q.end[i]))); [[q.four[0], q.round ? q.four[3] : q.end[1]], q.end].forEach(([a, b], i) => Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] }).forEach(([k, v]) => x.ties[i].setAttribute(k, v.toFixed(1)))); if (u === 1) x.g.dataset.laid = '1'; else delete x.g.dataset.laid; });
    const q = strip(f, t - f), at = stripAt(f), row = Array.from({ length: 5 }, (_, i): Pt => [at[0] + i, at[1]]); for (const e of [here, four, end]) e.toggleAttribute('hidden', fin); end.toggleAttribute('hidden', fin || !q.round); setRing(here, row.map(onMap), 0);
    setRing(four, q.round ? q.four : [...q.four, q.end[1]], q.turn); setRing(end, q.end, 90); four.toggleAttribute('hidden', fin || t === 0);
    // (on the map the strip picked up wears its own spelling, as a chord picked does)
    if (was !== (fin ? -2 : f)) { was = fin ? -2 : f; for (const [k, g] of spots) { const i = fin ? -1 : row.findIndex(r => String(r) === k); g.classList.toggle('in', i >= 0); g.querySelector('text')!.textContent = i < 0 ? g.dataset.n! : strips[f].ns[i]; } }
    sheet.classList.toggle('busy', !fin); light(); say(); const v = String(Math.round(t * 100)); if (slide.value !== v) slide.value = v; };
  const step = (ms: number) => { raf = 0; const dt = Math.min(0.05, (ms - then) / 1000); then = ms; if (goal === null) return; const back = goal < t; t = back ? Math.max(goal, t - dt * 6) : Math.min(goal, t + dt / secs(now())); if (t === goal) { goal = null; label(); } draw(); kick(false); };
  const kick = (fresh = true) => { if (raf || goal === null || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const go = (to: number) => { if (still()) { t = to; goal = null; } else goal = to; label(); draw(); kick(); };
  const play = button('Lay the frets', ICON.play, () => { if (goal !== null) { goal = null; label(); } else go(done() ? 0 : still() ? now() + 1 : FRETS); }, { cls: 'book-btn-play' });
  const next = button('Next fret', NEXT, () => go(Math.min(FRETS, Math.floor(goal ?? t) + 1)));
  const label = () => { const on = goal !== null; play.querySelector('span')!.textContent = on ? 'Pause' : done() ? 'Start again' : t > 0 ? 'Go on' : 'Lay the frets'; play.querySelector('svg')!.replaceWith(icon(on ? PAUSE : ICON.play)); (next as HTMLButtonElement).disabled = done(); };
  const slide = H('input', { type: 'range', min: 0, max: FRETS * 100, value: 0, 'aria-label': 'The frets laid, from the open strings to the 12th' }) as HTMLInputElement;
  slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 100; label(); draw(); });
  const pick = (c: string) => { lit = c; goal = null; t = FRETS; chords.set(c); label(); draw(); };
  const chords = choice('Chord', CHORDS.map((c): [string, string] => [c, c]), lit, pick);
  sheet.addEventListener('click', ev => { const n = (ev.target as Element).closest<SVGElement>('.mn-t')?.dataset.chord; if (!n) return; pick(n); hear(places()[0].q); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; kick(); }).observe(svg);
  draw();
  return frame('book-fig-mapneck', svg, bar(play, next, H('label', { class: 'book-torus-way' }, H('span', {}, 'Open'), slide, H('span', {}, '12'))), bar(chords.el), out);
}
