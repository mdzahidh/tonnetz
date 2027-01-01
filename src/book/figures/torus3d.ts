// torus-3d (The map is a window, ch08; the circle of fifths, brA and the lookup; F90, F248): the app's map, twelve 5ths
// across and three major thirds up, rolled into a torus, in 3D. First its top and bottom rows come round and meet in front
// (three major 3rds are an octave) and it is a tube; then the tube's ends do (twelve 5ths are octaves; F256). Play, or the slider,
// moves it; a drag turns it; a note clicked lights its three copies; each family of lines can be brought out. It is a
// drawing of what joins what: the distances are the flat map's (SPEC §3) and no ring in space keeps them.
// WebGL draws it (sheet3d.ts); a browser without it gets the same shape in plain lines (`plainPainter`).
import { S, H } from '../../view/svg';
import { plainName } from '../../models/note';
import type { Level } from '../book';
import { bar, button, choice, frame, icon, ICON, readout, still, svgBox } from './kit';
import { camera, covered, glPainter, HOME_PC, holding, NOTES, onSheet, project, rimOf, seen, surface, TRIS, type Painter, type Shot, type V3, type View, type Way } from './sheet3d';
import type { BookState } from './state';

const PAUSE = 'M5.5 3.2v9.6M10.5 3.2v9.6', LABEL = 'The map of the app, twelve 5ths across and three major 3rds up, rolling up into a tube and then a ring. Arrow keys turn it.';
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** the way from the flat map to the torus, 0 … 1, one thing at a time (F259, F260): it rolls into a tube, the view rises above it, its ends join, the view goes in to the ring */
const ROLLED = 0.38, RISEN = 0.5, JOINED = 0.87, rise = (t: number) => smooth((t - ROLLED + 0.05) / (RISEN - ROLLED + 0.05));
export const stage = (t: number) => ({ roll: smooth(t / ROLLED), join: smooth((t - RISEN) / (JOINED - RISEN)) });
/** the point (a, b) of the map in space, t of the way */
export const place = (a: number, b: number, t: number): V3 => { const { roll, join } = stage(t); return surface(onSheet(a, b, roll), roll, join); };
/** where it is seen from, unless the reader has turned it: straight on when flat, a little from one side as it rolls, to look into
 *  it as its edges meet in front; then from above, where the view holds its angle while the ring closes (F259) */
export const rest = (t: number) => ({ yaw: -0.24 * stage(t).roll * (1 - rise(t)), pitch: 0.95 * rise(t) });
/** how it is framed: at one distance, with room for every shape on the way, till the ring is closed; then once, smoothly, in to the ring (F260) */
let framed: { aspect: number; roll: Shot; ring: Shot; end: Shot } | null = null;
export function shot(t: number, aspect: number): Shot {
  if (framed?.aspect !== aspect) { const looks = (from: number, to: number) => Array.from({ length: 13 }, (_, i) => { const at = from + ((to - from) * i) / 12; return { ...stage(at), ...rest(at) }; });
    framed = { aspect, roll: holding(looks(0, RISEN), rest(0), aspect), ring: holding(looks(RISEN, JOINED), rest(1), aspect), end: holding(looks(1, 1), rest(1), aspect) }; }
  const { roll, ring, end } = framed, far = Math.max(roll.dist, ring.dist), up = rise(t), into = smooth((t - JOINED) / (1 - JOINED));
  return { mid: roll.mid.map((x, k) => mix(mix(x, ring.mid[k], up), end.mid[k], into)) as V3, dist: far * (end.dist / far) ** into };
}
const SECS = 3.6;                                     // seconds a half of the way takes

const WAYS: [Way, string][] = [['all', 'All lines'], ['5ths', '5ths'], ['maj3', 'Major 3rds'], ['min3', 'Minor 3rds']];
const SAID: Record<Exclude<Way, 'all'>, (closed: boolean) => string> = {
  '5ths': c => (c ? 'The 5ths run round the ring the long way: twelve steps and home. That is the circle of 5ths.' : 'The 5ths run along the rows: twelve steps to the same note.'),
  maj3: c => (c ? 'The major 3rds run round the tube: three steps and home.' : 'The major 3rds climb the rows: three steps to the same note.'),
  min3: c => (c ? 'The minor 3rds coil round it: every four steps, the same note in another of its places.' : 'The minor 3rds fall across the rows: every four steps, the same note again.'),
};

export function torus3d(_st: BookState | null, p: Record<string, string>, _level: Level): HTMLElement {
  let t = 0, goal: number | null = null, yaw = 0, pitch = 0, vy = 0, vp = 0, lit = HOME_PC, way: Way = WAYS.some(([w]) => w === p.way) ? (p.way as Way) : 'all', raf = 0, then = 0, onScreen = typeof IntersectionObserver !== 'function';
  const paint: Painter = glPainter(LABEL) ?? plainPainter(), el = paint.el, out = readout();
  const now = (): View => { const at = rest(t); return { ...stage(t), yaw: at.yaw + yaw, pitch: Math.max(-1.5, Math.min(1.5, at.pitch + pitch)), lit, way }; };
  const say = () => {
    const home = plainName(NOTES.find(n => n.pc === lit)!.name), closed = t > JOINED - 0.01;
    const s = `${t < 0.015 ? 'Flat, as the app draws it.' : t < ROLLED - 0.01 ? 'The top and bottom rows come round to meet: they are the same notes.' : t < RISEN + 0.02 ? 'A tube: three major 3rds up is an octave, the same note.' : !closed ? 'The tube’s ends come round to meet: they are the same notes, twelve 5ths apart.' : 'A torus: no edge anywhere.'} ${way === 'all' ? `${home} is lit in its three places.` : SAID[way](closed)}`;
    if (out.textContent !== s) out.textContent = s;
  };
  const draw = () => { const at = t; paint.draw(now(), aspect => shot(at, aspect)); say(); if (slide.value !== String(Math.round(t * 1000))) slide.value = String(Math.round(t * 1000)); };
  // it moves by the clock and draws only while something moves and it is on screen
  const step = (at: number) => {
    raf = 0; const dt = Math.min(0.05, (at - then) / 1000); then = at;
    if (goal !== null) { const d = goal - t, m = dt / (2 * SECS); t = Math.abs(d) <= m ? goal : t + Math.sign(d) * m; if (t === goal) { goal = null; label(); } }
    if (!from && (vy || vp)) { yaw += vy * dt; pitch += vp * dt; const k = Math.exp(-dt * 4); vy *= k; vp *= k; if (Math.hypot(vy, vp) < 0.02) vy = vp = 0; settle(); }
    draw(); if (goal !== null || vy || vp) kick(false);
  };
  const kick = (fresh = true) => { if (raf || !onScreen) return; if (fresh) then = performance.now(); raf = requestAnimationFrame(step); };
  const settle = () => { const r = rest(t).pitch; pitch = Math.max(-1.5 - r, Math.min(1.5 - r, pitch)); };
  const play = button('Roll it up', ICON.play, () => {
    if (goal !== null) goal = null;
    else if (still()) t = t >= 1 ? 0 : t < RISEN ? RISEN : 1;        // (less motion asked for: from one shape to the next, at once)
    else goal = t >= 1 ? 0 : 1;
    label(); kick(); }, { cls: 'book-btn-play' });
  const label = () => { const on = goal !== null, word = on ? 'Pause' : t >= 1 ? 'Unroll it' : t > 0 ? 'Go on' : 'Roll it up'; play.querySelector('span')!.textContent = word; play.querySelector('svg')!.replaceWith(icon(on ? PAUSE : ICON.play)); };
  const slide = H('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Roll the map up: flat, then a tube, then a ring' }) as HTMLInputElement;
  slide.addEventListener('input', () => { goal = null; t = Number(slide.value) / 1000; label(); draw(); });
  const lines = choice('Lines', WAYS, way, w => { way = w; draw(); });
  // a drag turns it, and it runs on a little; a click lights a note. (Up and down on a touch screen scrolls the page)
  let from: { x: number; y: number; yaw: number; pitch: number; moved: boolean; at: number } | null = null;
  el.addEventListener('pointerdown', ev => { const e = ev as PointerEvent; from = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false, at: e.timeStamp }; vy = vp = 0; try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
  el.addEventListener('pointermove', ev => { const e = ev as PointerEvent; if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 4) from.moved = true; if (!from.moved) return;
    const s = Math.max(0.008, (e.timeStamp - from.at) / 1000), y0 = yaw, p0 = pitch; from.at = e.timeStamp; yaw = from.yaw + dx * 0.009; pitch = from.pitch + dy * 0.009; settle(); vy = mix(vy, (yaw - y0) / s, 0.5); vp = mix(vp, (pitch - p0) / s, 0.5); el.classList.add('turning'); kick(); });
  const end = (e: PointerEvent, take: boolean) => { const f = from; from = null; el.classList.remove('turning'); if (!f) return; if (still() || e.timeStamp - f.at > 80) vy = vp = 0; if (take && !f.moved) pick(e); kick(); };
  el.addEventListener('pointerup', e => end(e as PointerEvent, true)); el.addEventListener('pointercancel', e => end(e as PointerEvent, false));
  const pick = (e: PointerEvent) => { const r = el.getBoundingClientRect(), aspect = r.width / r.height, v = now(), c = camera(v, shot(t, aspect));
    const near = seen(v, c, aspect).map(q => ({ q, d: Math.hypot(((q.x + 1) / 2) * r.width - (e.clientX - r.left), ((1 - q.y) / 2) * r.height - (e.clientY - r.top)) })).filter(q => q.d < Math.max(14, r.width * 0.03)).sort((a, b) => a.d - b.d).find(({ q }) => !covered(v, c, aspect, [q.x, q.y, q.z]));
    if (near) { lit = near.q.n.pc; way = 'all'; lines.set('all'); } };
  el.addEventListener('keydown', ev => { const e = ev as KeyboardEvent, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); yaw += d[0] * 0.15; pitch += d[1] * 0.15; settle(); kick(); });
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(es => { onScreen = es.at(-1)!.isIntersecting; if (onScreen) { paint.stale(); kick(); } else setTimeout(() => { if (!el.isConnected) paint.free(); }, 1000); }).observe(el);
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => kick()).observe(el);
  matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { paint.stale(); kick(); });
  draw();
  return frame('book-fig-torus', el, bar(play, H('label', { class: 'book-torus-way' }, H('span', {}, 'Flat'), slide, H('span', {}, 'Torus'))), bar(lines.el), out);
}

/** the same shape in plain SVG, for a browser with no WebGL 2: its lines and notes, the far ones faint */
function plainPainter(): Painter {
  const W = 620, HT = 310, svg = svgBox(W, HT, LABEL); svg.setAttribute('tabindex', '0');
  const EDGES = [...new Map(TRIS.flatMap(tri => { const { kind, a, b } = tri, rim = rimOf(tri), up = kind === 'up', c: [number, number][] = up ? [[a, b], [a + 1, b], [a, b + 1]] : [[a + 1, b], [a, b + 1], [a + 1, b + 1]];
    return ([[0, 1], [0, 2], [1, 2]] as const).map(([i, j]) => { const [u, v] = [c[i], c[j]]; return [[u, v].join('|'), { u, v, way: (u[1] === v[1] ? '5ths' : u[0] === v[0] ? 'maj3' : 'min3') as Way, rim: !!rim[u[1] === v[1] ? 0 : u[0] === v[0] ? 1 : 2] }] as const; }); })).values()];
  return { el: svg, stale() {}, free() {}, draw(v, shot) {
    const aspect = W / HT, c = camera(v, shot(aspect)), P = (a: number, b: number) => { const q = project(c, surface(onSheet(a, b, v.roll), v.roll, v.join), aspect); return { x: (W * (q[0] + 1)) / 2, y: (HT * (1 - q[1])) / 2, z: q[2] }; };
    const far = Math.max(...NOTES.map(n => Math.abs(P(n.a, n.b).z)), 0.01), fade = (z: number) => (far < 0.1 ? 1 : 0.58 + 0.42 * (z / far)).toFixed(2), items: { z: number; el: SVGElement }[] = [], taken: [number, number][] = [];
    for (const { u, v: w, way, rim } of EDGES) { const ps = Array.from({ length: 5 }, (_, i) => P(mix(u[0], w[0], i / 4), mix(u[1], w[1], i / 4))), z = ps[2].z;
      const d = ps.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(''), line = (cls: string, under: number) => items.push({ z: z - under, el: S('path', { d, class: `book-torus-e ${cls}`, opacity: fade(z) }) });
      if (rim) line('rim', 0.021); if (!rim || v.way === way) line(`${way}${v.way === way ? ' on' : ''}`, 0.02); }
    for (const q of seen(v, c, aspect).sort((a, b) => b.z - a.z)) { const x = (W * (q.x + 1)) / 2, y = (HT * (1 - q.y)) / 2, clear = q.front && !taken.some(([i, j]) => Math.hypot(i - x, j - y) < 24); if (clear) taken.push([x, y]);
      const g = S('g', { class: `book-torus-n${q.n.pc === v.lit ? ` lit${v.lit === HOME_PC ? ' home' : ''}` : ''}`, opacity: fade(q.z), 'data-n': plainName(q.n.name), transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
      g.append(S('circle', { r: clear ? 12 : 3 }), ...(clear ? [S('text', { y: 4 }, q.n.name)] : [])); items.push({ z: q.z, el: g }); }
    svg.replaceChildren(...items.sort((a, b) => a.z - b.z).map(i => i.el)); } };
}
/** as the lookup's block {{torus}} */
export const torusWidget = (el: HTMLElement) => { el.append(torus3d(null, { way: '5ths' }, 'intermediate')); };
