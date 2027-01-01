// map-on-neck (The map is a window, ch08; F390): the strip of the map that a guitar neck is, lifted off the sheet, turned over, turned to lie along the
// strings, leaned and squeezed onto the frets of a maple neck; then, past the G string, moved on one fret, as the tuning is. Each spot then is one
// point of the map (models/mapNeck.ts). The neck is drawn as a real one is: frets closer as they go up, strings wider apart.
// High E on top, as in tab and as the app draws it.
import { S, H } from '../../view/svg';
import { fret, tri, xy, type Pt, type TriKind } from '../../core/cd';
import { USUAL } from '../../models/note';
import { nameOn, ownTriads } from '../../models/keyChords';
import { STRING_NAMES, TUNING, midiHz } from '../../models/pitch';
import { inFourths, pointAt, stepAt, triSpots, type Spot } from '../../models/mapNeck';
import { tone } from '../listen';
import { bar, button, choice, frame, icon, ICON, readout, still, svgBox } from './kit';
import type { BookState } from './state';

const W = 560, HT = 310, LAST = 12, K = 24, CUT = 0.12, OVER = 0.42, TURNED = 0.64, LAID = 0.88, SECS = 9, R = 11;
const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6';
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** how far each step has gone at t: lifted off the sheet, turned over, turned along the strings, laid on the frets, moved on at the B string */
const stages = (t: number) => ({ cut: smooth(t / CUT), over: smooth((t - CUT) / (OVER - CUT)), turn: smooth((t - OVER) / (TURNED - OVER)), lay: smooth((t - TURNED) / (LAID - TURNED)), step: smooth((t - LAID) / (1 - LAID)) });

// ---- the neck
const NUT = 54, SCALE = 952, wire = (f: number) => NUT + SCALE * (1 - 2 ** (-f / 12)), spX = (f: number) => (f <= 0 ? NUT - 21 + f * 42 : (wire(f - 1) + wire(f)) / 2);
const gap = (x: number) => 31 + (4 * (x - NUT)) / 476, spY = (s: number, x: number) => HT / 2 - (s - 2.5) * gap(x);
const inNeck = (s: number, f: number): Pt => { const x = spX(f), g = f - Math.floor(f); const at = g ? mix(spX(Math.floor(f)), spX(Math.ceil(f)), g) : x; return [at, spY(s, at)]; };

// ---- the sheet: as the map lies, C in the middle
const MID: Spot = { s: 3, f: 5 }, TILT = (() => { const [x, y] = xy([1, 1]); return Math.atan2(y, x); })();
/** where the point p of the map is drawn, t of the way from the map to the neck */
export function placed(p: Pt, t: number): Pt {
  const g = stages(t), o = pointAt(MID), [x, y] = xy([p[0] - o[0], p[1] - o[1]]), u = x * K * Math.cos(Math.PI * g.over), v = -y * K, c = Math.cos(TILT * g.turn), n = Math.sin(TILT * g.turn);
  const sheet: Pt = [W / 2 + u * c + v * n, HT / 2 + v * c - u * n]; if (!g.lay) return sheet;
  const at = inFourths(p), to = inNeck(at.s, at.f + stepAt(at.s) * g.step); return [mix(sheet[0], to[0], g.lay), mix(sheet[1], to[1], g.lay)];
}

const SPOTS: Spot[] = TUNING.flatMap((_, s) => Array.from({ length: LAST + 1 }, (_, f) => ({ s, f }))), POINTS = SPOTS.map(pointAt), ON = new Set(POINTS.map(p => p.join()));
interface Tri { kind: TriKind; a: number; b: number; q: Pt[]; name: string }
const named = (kind: TriKind, a: number, b: number): Tri => { const q = tri(kind, a, b); return { kind, a, b, q, name: USUAL[fret(q[0])] + (kind === 'dn' ? 'm' : '') }; };
const NEAR = POINTS.flatMap(([a, b]) => [[a, b], [a - 1, b], [a, b - 1], [a - 1, b - 1]] as Pt[]), KINDS: TriKind[] = ['up', 'dn'];
const TRIS = [...new Map(NEAR.flatMap(([a, b]) => KINDS.map(k => named(k, a, b))).filter(t => t.q.every(p => ON.has(p.join()))).map(t => [`${t.kind}${t.a},${t.b}`, t])).values()];
type Edge = { u: Pt; w: Pt; way: string; of: number };
const edgesOf = (ts: Tri[]) => { const all = new Map<string, Edge>(); for (const { q } of ts) for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) { const [u, w] = [q[i], q[j]].sort((x, y) => x[0] - y[0] || x[1] - y[1]), k = `${u}|${w}`, e = all.get(k);
  if (e) e.of++; else all.set(k, { u, w, way: u[1] === w[1] ? 'fifth' : u[0] === w[0] ? 'maj3' : 'min3', of: 1 }); } return [...all.values()]; };

/** a maple neck from the nut to past the 12th fret: the wood and its grain, the nut, the frets, the dots, the strings */
function maple(): SVGElement {
  const g = S('g', { class: 'book-maple' }), edge = (x: number, k: number) => HT / 2 + k * (2.5 * gap(x) + 16), defs = S('defs'), stops = (id: string, across: boolean, cs: [number, string][]) => { const d = S('linearGradient', { id, x1: 0, y1: 0, x2: across ? 1 : 0, y2: across ? 0 : 1 }); d.append(...cs.map(([o, c]) => S('stop', { offset: o, 'stop-color': c }))); defs.append(d); };
  stops('maple-wood', false, [[0, '#c9995a'], [0.07, '#e6c48c'], [0.3, '#f2d9a8'], [0.65, '#eed19b'], [0.93, '#dfb87c'], [1, '#b98647']]); stops('maple-fret', true, [[0, '#7d7b76'], [0.35, '#fbfbf8'], [0.6, '#d3d1ca'], [1, '#6d6b66']]);
  const clip = S('clipPath', { id: 'maple-edge' }), body = `M0 ${edge(0, -1)}L${W} ${edge(W, -1)}V${edge(W, 1)}L0 ${edge(0, 1)}Z`; clip.append(S('path', { d: body })); defs.append(clip);
  const grain = S('g', { 'clip-path': 'url(#maple-edge)' });
  for (let i = 0; i < 34; i++) { const y = HT / 2 - 105 + i * 6.2 + 2 * Math.sin(i * 2.4), sway = 1.5 + 2.5 * Math.abs(Math.sin(i * 1.7)), ph = i * 0.9;
    grain.append(S('path', { d: Array.from({ length: 18 }, (_, k) => `${k ? 'L' : 'M'}${k * 33} ${(y + sway * Math.sin(k * 0.55 + ph) + sway * 0.5 * Math.sin(k * 1.3 + ph * 2)).toFixed(1)}`).join(''), fill: 'none', stroke: '#b9823f', 'stroke-opacity': (0.1 + 0.16 * Math.abs(Math.sin(i * 3.1))).toFixed(2), 'stroke-width': (0.6 + 1.1 * Math.abs(Math.sin(i * 5.3))).toFixed(1) })); }
  g.append(defs, S('path', { d: body, fill: 'url(#maple-wood)', stroke: '#8a5f2c', 'stroke-width': 1 }), grain);
  const dot = (x: number, y: number) => g.append(S('circle', { cx: x, cy: y, r: 5, fill: '#2b2118' }));
  for (const f of [3, 5, 7, 9]) dot(spX(f), HT / 2); for (const k of [-1, 1]) dot(spX(LAST), HT / 2 + k * gap(spX(LAST)));
  for (let f = 1; f <= LAST; f++) { const x = wire(f); g.append(S('rect', { x: x - 2, y: edge(x, -1) + 1, width: 4, height: edge(x, 1) - edge(x, -1) - 2, rx: 1.5, fill: 'url(#maple-fret)' })); }
  g.append(S('rect', { x: NUT - 7, y: edge(NUT, -1), width: 8, height: edge(NUT, 1) - edge(NUT, -1), rx: 1.5, fill: '#fbf6e6', stroke: '#a08a62', 'stroke-width': 0.8 }));
  TUNING.forEach((_, s) => g.append(S('line', { x1: 0, y1: spY(s, 0), x2: W, y2: spY(s, W), stroke: '#6f6a60', 'stroke-width': (3.2 - s * 0.42).toFixed(2) }), S('line', { x1: 0, y1: spY(s, 0) - 0.5, x2: W, y2: spY(s, W) - 0.5, stroke: '#f4f1e8', 'stroke-width': (1 - s * 0.1).toFixed(2), 'stroke-opacity': 0.8 })));
  for (const f of [3, 5, 7, 9, 12]) g.append(S('text', { x: spX(f), y: edge(spX(f), 1) + 19, class: 'book-maple-n' }, String(f)));
  TUNING.forEach((_, s) => g.append(S('text', { x: 9, y: spY(s, 9) + 4, class: 'book-maple-s' }, STRING_NAMES[s])));
  return g;
}

/** the chords offered: C major's own triangles */
const CHORDS = ownTriads({ tonic: USUAL[0], kind: '' }).filter(c => c.q === '' || c.q === 'm').map(nameOn);
export function mapOnNeck(st: BookState, p: Record<string, string>): HTMLElement {
  let t = 0, goal: number | null = null, lit = p.chord ?? CHORDS[0], raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function';
  const svg = svgBox(W, HT, 'A strip of the map, lifted off it, turned over and laid on a maple guitar neck, where each of its notes falls on its own string and fret.', 'book-mapneck'), out = readout();
  const line = (e: Edge, cls = '') => S('line', { class: `mn-e ${e.way}${cls}` }), disc = (q: Pt) => { const g = S('g', { class: 'mn-n', 'data-n': USUAL[fret(q)] }); g.append(S('circle', { r: R }), S('text', { y: 4.1 }, USUAL[fret(q)])); return g; };
  const face = (x: Tri) => { const g = S('g', { class: `mn-t ${x.kind}`, 'data-chord': x.name }); g.append(S('polygon', { class: 'paper' }), S('polygon', { class: 'tint' })); return g; }, word = (x: Tri) => S('text', { class: 'mn-c' }, x.name);
  const at = (q: Pt, k = t) => placed(q, k), setLine = (l: SVGElement, a: Pt, b: Pt) => { l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1)); };
  const put = (parts: { tris: [Tri, SVGElement, SVGElement][]; edges: [Edge, SVGElement][]; notes: [Pt, SVGElement][] }) => {
    for (const [x, g, w] of parts.tris) { const c = x.q.map(q => at(q)), d = c.map(q => q.map(v => v.toFixed(1)).join()).join(' '); for (const e of g.children) e.setAttribute('points', d); w.setAttribute('x', ((c[0][0] + c[1][0] + c[2][0]) / 3).toFixed(1)); w.setAttribute('y', ((c[0][1] + c[1][1] + c[2][1]) / 3 + 4).toFixed(1)); }
    for (const [e, l] of parts.edges) setLine(l, at(e.u), at(e.w)); for (const [q, g] of parts.notes) { const [x, y] = at(q); g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); } };
  const layer = (g: SVGElement, ts: Tri[], ps: Pt[], rim: boolean) => { const tris = ts.map((x): [Tri, SVGElement, SVGElement] => [x, face(x), word(x)]), es = edgesOf(ts), edges = es.map((e): [Edge, SVGElement] => [e, line(e)]), notes = ps.map((q): [Pt, SVGElement] => [q, disc(q)]), rims = rim ? es.filter(e => e.of === 1).map((e): [Edge, SVGElement] => [e, line(e, ' rim')]) : [];
    g.append(...tris.map(x => x[1]), ...rims.map(x => x[1]), ...edges.map(x => x[1]), ...tris.map(x => x[2]), ...notes.map(x => x[1])); return { tris, edges: [...rims, ...edges], notes }; };
  // the rest of the sheet, round the strip: as much of it as the frame shows
  const near: Pt[] = []; for (let a = -22; a <= 22; a++) for (let b = -12; b <= 12; b++) { const [x, y] = placed([a, b], 0); if (x > -60 && x < W + 60 && y > -60 && y < HT + 60) near.push([a, b]); }
  const inFrame = new Set(near.map(String)), rest = S('g', { class: 'mn-rest' }), strip = S('g', { class: 'mn-strip' }), neck = maple(), T0 = new Set(TRIS.map(x => `${x.kind}${x.a},${x.b}`));
  const others = near.flatMap(([a, b]) => KINDS.map(k => named(k, a, b))).filter(x => x.q.every(q => inFrame.has(String(q))) && !T0.has(`${x.kind}${x.a},${x.b}`));
  put(layer(rest, others, near.filter(q => !ON.has(String(q))), false)); const parts = layer(strip, TRIS, POINTS, true); svg.append(neck, rest, strip);

  const places = () => TRIS.filter(x => x.name === lit), low = (x: Tri) => triSpots(x.kind, x.a, x.b, LAST)!;
  const light = () => { const on = new Map<string, string>(); for (const x of places()) x.q.forEach((q, i) => { if (i === 0 || !on.has(String(q))) on.set(String(q), i === 0 ? 'root' : 'tone'); });
    for (const [x, g] of parts.tris) { g.classList.toggle('lit', x.name === lit); } for (const [q, g] of parts.notes) { g.classList.toggle('root', on.get(String(q)) === 'root'); g.classList.toggle('tone', on.get(String(q)) === 'tone'); } };
  const say = () => {
    const ps = places(), notes = low(ps[0]).map(({ s, f }) => USUAL[fret(pointAt({ s, f }))]), s = t < 0.01 ? 'Flat, as the app draws it. The strip framed in green is your fretboard.'
      : t < CUT ? 'The strip comes off the sheet.' : t < OVER - 0.01 ? 'It turns over, like a page: on the neck the map is seen in a mirror.' : t < TURNED - 0.01 ? 'It turns till it lies along the strings.' : t < LAID - 0.01 ? 'It leans a little, and is squeezed onto the frets.'
      : t < 0.995 ? 'From G to B the tuning is a major 3rd, not a 4th, so there the map moves on one fret.' : `Every spot is one note of the map. ${lit} is ${notes.slice(0, 2).join(', ')} and ${notes[2]} on three strings side by side, here in ${ps.length} places.`;
    if (out.textContent !== s) out.textContent = s; };
  const draw = () => { const g = stages(t); put(parts); rest.style.opacity = (0.55 * (1 - g.cut)).toFixed(2); rest.toggleAttribute('hidden', g.cut === 1); neck.toggleAttribute('hidden', !g.cut); neck.setAttribute('opacity', g.cut.toFixed(2));
    strip.style.setProperty('--paper', (1 - 0.72 * g.lay).toFixed(2)); strip.style.setProperty('--tint', (1 - 0.25 * g.lay).toFixed(2)); strip.style.setProperty('--word', Math.max(0, Math.abs(Math.cos(Math.PI * g.over)) * 1.6 - 0.6 - g.lay * 2).toFixed(2)); strip.style.setProperty('--rim', (1 - g.lay).toFixed(2));
    say(); const v = String(Math.round(t * 1000)); if (slide.value !== v) slide.value = v; };
  const step = (now: number) => { raf = 0; const dt = Math.min(0.05, (now - then) / 1000); then = now; if (goal === null) return; const d = goal - t, m = dt / SECS; t = Math.abs(d) <= m ? goal : t + Math.sign(d) * m; if (t === goal) { goal = null; label(); } draw(); kick(false); };
  const kick = (fresh = true) => { if (raf || goal === null || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const play = button('Lay it on the neck', ICON.play, () => { if (goal !== null) goal = null; else if (still()) t = t >= 1 ? 0 : [CUT, OVER, TURNED, LAID, 1].find(x => x > t + 1e-6)!; else goal = t >= 1 ? 0 : 1; label(); draw(); kick(); }, { cls: 'book-btn-play' });
  const label = () => { const on = goal !== null; play.querySelector('span')!.textContent = on ? 'Pause' : t >= 1 ? 'Back to the map' : t > 0 ? 'Go on' : 'Lay it on the neck'; play.querySelector('svg')!.replaceWith(icon(on ? PAUSE : ICON.play)); };
  const slide = H('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'From the map to the neck' }) as HTMLInputElement;
  slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 1000; label(); draw(); });
  const chords = choice('Chord', CHORDS.map((c): [string, string] => [c, c]), lit, c => { lit = c; light(); say(); });
  // a triangle clicked: its chord is lit wherever the neck has it, and heard as it lies there
  strip.addEventListener('click', ev => { const g = (ev.target as Element).closest('.mn-t'), x = parts.tris.find(y => y[1] === g)?.[0]; if (!x) return; lit = x.name; chords.set(lit); light(); say(); st.voice([{ amps: [], dur: 2.2, voices: low(x).map(({ s, f }) => tone(midiHz(TUNING[s] + f))) }]); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; kick(); }).observe(svg);
  light(); draw();
  return frame('book-fig-mapneck', svg, bar(play, H('label', { class: 'book-torus-way' }, H('span', {}, 'Map'), slide, H('span', {}, 'Neck'))), bar(chords.el), out);
}
