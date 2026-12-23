// torus-3d (The map is a window, ch08; F90): the app's map, twelve 5ths across and three major thirds up, rolled into a
// torus. The slider bends it: first the rows close into a tube (three major thirds are an octave), then the tube's ends
// meet (twelve 5ths are octaves). Drag turns it; a note clicked lights its three copies. It is a drawing of what joins
// what: the distances are the flat map's (SPEC §3) and no ring in space keeps them.
import { S, H } from '../../view/svg';
import { fret } from '../../core/cd';
import { plainName } from '../../view/theory';
import type { Level } from '../book';
import { bar, frame, readout, svgBox } from './kit';
import type { BookState } from './state';

type V3 = [number, number, number];
const N = 12, ROWS = 3, W = 620, HT = 360, TAU = 2 * Math.PI;
const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** a strip of length L bent to the share t of a full circle: where the point s along it goes (along, out) */
const bend = (s: number, L: number, t: number): [number, number] => { if (t < 1e-3) return [s, 0]; const r = L / (TAU * t); return [r * Math.sin(s / r), r * (1 - Math.cos(s / r))]; };
/** the point (a, b) of the map in space, bent by t: 0 flat, ½ a tube, 1 the torus */
export function place(a: number, b: number, t: number): V3 {
  const tube = Math.min(1, t * 2), ring = Math.max(0, t * 2 - 1);
  // (a row up leans half a 5th to the right on the flat map; the lean goes as the tube closes, where row 3 is row 0)
  const x = a - (N - 1) / 2 + (b / 2 - 0.5) * (1 - tube), y = (b - 1) * 1.45;
  const [v, out] = bend(y, ROWS * 1.45, tube), r = tube < 1e-3 ? 0 : (ROWS * 1.45) / (TAU * tube);
  // the tube bends round an axis behind it: its middle line keeps its length
  const depth = out - r * ring, L = N, R = ring < 1e-3 ? 0 : L / (TAU * ring);
  if (ring < 1e-3) return [x, v, depth];
  const th = x / R, rad = R - depth;
  return [rad * Math.sin(th), v, R - rad * Math.cos(th)];
}
export function torus3d(_st: BookState, _p: Record<string, string>, _level: Level): HTMLElement {
  let t = 0, yaw = 0, pitch = 0, lit = 0;
  const svg = svgBox(W, HT, 'The map of twelve notes across and three rows up, which rolls up into a torus'), out = readout();
  const project = (q: V3, mid: number): { x: number; y: number; z: number } => {
    const z0 = q[2] - mid, cy = Math.cos(yaw), sy = Math.sin(yaw), x1 = q[0] * cy + z0 * sy, z1 = -q[0] * sy + z0 * cy, cp = Math.cos(pitch), sp = Math.sin(pitch);
    return { x: x1, y: q[1] * cp - z1 * sp, z: q[1] * sp + z1 * cp }; };
  const draw = () => {
    const ring = Math.max(0, t * 2 - 1), mid = ring < 1e-3 ? 0 : N / (TAU * ring) * (ring > 0.5 ? 1 : ring * 2), k = 46 + 34 * ring * ring;
    const P = (a: number, b: number) => { const q = project(place(a, b, t), mid); return { x: W / 2 + q.x * k, y: HT / 2 - q.y * k, z: q.z }; };
    const seen: [number, number][] = [];
    const items: { z: number; el: SVGElement }[] = [], fade = (z: number) => (t < 0.05 ? 1 : Math.max(0.16, Math.min(1, 0.62 - z * (0.22 + 0.1 * (1 - ring))))).toFixed(2);
    const edge = (a: number, b: number, da: number, db: number, cls: string) => {
      const n = 6, ps = Array.from({ length: n + 1 }, (_, i) => P(a + (da * i) / n, b + (db * i) / n)), z = ps.reduce((s, q) => s + q.z, 0) / (n + 1);
      items.push({ z: z + 0.02, el: S('path', { d: ps.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(''), class: `book-torus-e ${cls}`, opacity: fade(z) }) }); };
    // (an edge over a seam is drawn once the seam has closed)
    const nodes: { a: number; b: number; q: { x: number; y: number; z: number } }[] = [], up = t >= 0.499, round = t >= 0.999;
    for (let b = 0; b < ROWS; b++) for (let a = 0; a < N; a++) {
      if (a < N - 1 || round) edge(a, b, 1, 0, 'row');
      if (b < ROWS - 1 || up) edge(a, b, 0, 1, '');
      if ((b < ROWS - 1 || up) && (a > 0 || round)) edge(a, b, -1, 1, 'm3');
      nodes.push({ a, b, q: P(a, b) });
    }
    // (nearest first: a note behind another, or far round the back, is a small dot with no name)
    for (const { a, b, q } of nodes.sort((u, w) => u.q.z - w.q.z)) {
      const pc = fret([a, b]), name = plainName(NAMES[pc]), g = S('g', { class: `book-torus-n${pc === lit ? ' lit' : ''}`, opacity: pc === lit ? Math.max(0.45, +fade(q.z)) : fade(q.z), 'data-n': name, transform: `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})` });
            const clear = !seen.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < 27) && (t < 0.1 || q.z < 0.9 || pc === lit); if (clear) seen.push([q.x, q.y]);
      g.append(S('circle', { r: clear ? 14 : 4 }), ...(clear ? [S('text', { y: 4.5 }, name)] : [])); items.push({ z: q.z, el: g });
    }
    items.sort((u, w) => w.z - u.z);
    svg.replaceChildren(...items.map(i => i.el));
    out.textContent = `${t < 0.02 ? 'Flat, as the app draws it' : t < 0.48 ? 'The top edge bends to the bottom one' : t < 0.55 ? 'A tube: three major 3rds up is an octave, the same note' : t < 0.98 ? 'The tube’s ends bend together' : 'A torus: twelve 5ths across is the same note too'}. ${plainName(NAMES[lit])} is lit in its three places.`;
  };
  const slide = H('input', { type: 'range', min: 0, max: 100, value: 0, 'aria-label': 'Roll the map up' }) as HTMLInputElement;
  const set = (v: number) => { const was = t; t = v / 100; if (was < 0.1 && t >= 0.1 && !yaw && !pitch) { yaw = -0.35; pitch = -0.6; } if (t < 0.02) { yaw = pitch = 0; } draw(); };
  slide.addEventListener('input', () => set(Number(slide.value)));
  let from: { x: number; y: number; yaw: number; pitch: number; note: number | null; moved: boolean } | null = null;
  svg.addEventListener('pointerdown', e => { const n = (e.target as Element).closest('.book-torus-n')?.getAttribute('data-n');
    from = { x: e.clientX, y: e.clientY, yaw, pitch, note: n ? NAMES.findIndex(x => plainName(x) === n) : null, moved: false }; try { svg.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
  svg.addEventListener('pointermove', e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 4) from.moved = true; if (!from.moved) return;
    svg.classList.add('turning'); yaw = from.yaw + dx * 0.01; pitch = Math.max(-1.5, Math.min(1.5, from.pitch - dy * 0.01)); draw(); });
  const end = () => { if (from && !from.moved && from.note !== null && from.note >= 0) { lit = from.note; draw(); } from = null; svg.classList.remove('turning'); };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', () => { from = null; svg.classList.remove('turning'); });
  draw();
  return frame('book-fig-torus', svg, bar(H('span', {}, 'Flat'), slide, H('span', {}, 'Rolled up')), out);
}
