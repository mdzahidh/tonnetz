// The circle of fifths (F23, F251): the whole torus the map draws, bent round. The map's two ends, twelve fifths apart, are
// one; so the sheet, all of it as it stands, bends about a center below it till they meet at the bottom. Nothing is cut,
// moved or added: four rows of notes become four rings, the three bands of chords between them, drawn by the same renderer
// as the flat map, so everything on it works the same.
//
// A point (a, b) lies across the map at a + b/2 fifths: that becomes its angle, 30° a fifth, the major tonic at 12 o'clock.
// Its row becomes its ring (RINGS). The middle of the key's band keeps its length, twelve fifths being the way round there;
// the rows above it spread and those under it close up, as on any strip bent round.
import { mod, spell, xy, type Pt } from '../core/cd';
import type { MapModel } from '../core/map';
import { S, HOME_STAR, rimStar } from './svg';
import type { ModeName } from '../models/scales';
import { across, torusModel, type Window } from './torus';

const NR = 0.4, FS = 0.2, [L3] = xy([1, 0]), H = xy([0, 1])[1];
const flatXY = (p: Pt): Pt => { const [x, y] = xy(p); return [x, -y]; };

/** the flat map's bounds (lattice units, y down), as its renderer frames them */
export function mapBox(m: MapModel): [number, number, number, number] {
  const ps = m.notes.map(n => flatXY([n.a, n.b])), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const minx = Math.min(...xs) - 0.5, miny = Math.min(...ys) - 0.5;
  return [minx, miny, Math.max(...xs) + 1.9 - minx, Math.max(...ys) + 0.95 - miny];
}
/** the major tonic's place on the line of fifths: the key's tritone chain starts at its 7th, one ↗ and one → up */
export const tonicK = (m: MapModel) => m.tritone.chain[0][0] - 1 + 4 * (m.tritone.chain[0][1] - 1);

export interface RingGeo {
  box: [number, number, number, number];
  ccx: number; ccy: number; Ro: number;
  /** on the way round (F23): 0 flat, as the map … 1 closed; absent on the circle itself */
  bend?: number;
  P(p: Pt): Pt;
  /** a point's own copy in the drawn window: twelve fifths along is the same note */
  wrap(p: Pt): Pt;
  /** sizes relative to the flat map's: a note's, a triangle's */
  noteScale(p: Pt): number;
  triScale(q: Pt[]): number;
}
/** the four rings, the bottom row's first, and the size of the notes on each; the outer ring is 1 */
const RINGS = [0.36, 0.55, 0.76, 1], NOTE = [0.58, 0.78, 0.92, 1];
/** the value at row r (0 the bottom one) of a list by rows, going on past its ends */
const byRow = (v: number[], r: number) => { const i = Math.max(0, Math.min(v.length - 2, Math.floor(r))); return v[i] + (v[i + 1] - v[i]) * (r - i); };
const R = (12 * L3) / (2 * Math.PI), RO = R / byRow(RINGS, 1.5);
const area = (c: Pt[]) => ((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1])) / 2;

/** a triangle's names have as much room as it is wide, and the rows, being low, lend them some of their height */
const roomIn = (c: Pt[], [u, v]: [Pt, Pt]) => { const w = Math.hypot(v[0] - u[0], v[1] - u[1]); return Math.min(w / L3, (1.7 * 2 * Math.abs(area(c))) / w / H); };
const bounds = (ps: Pt[]) => { const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys); return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 }; };
const firstOf = (w: Window, b: number) => Math.ceil(w.center - 6 - b / 2 - 1e-9);
const points = (w: Window): Pt[] => [0, 1, 2, 3].flatMap(r => Array.from({ length: 13 }, (_, k) => [firstOf(w, w.bottom + r) + k, w.bottom + r] as Pt));

/** the torus drawn in window `w` (the one a key opens in), bent by `bend`: 0 the flat map, 1 the circle. tk: tonicK */
export function bentGeometry(w: Window, tk: number, bend: number): RingGeo {
  const v = Math.max(0, Math.min(1, bend)), ccx = w.center * L3, ccy = -(w.bottom + 1.5) * H;
  const flat = bounds(points(w).map(flatXY)), xm = flat.x + flat.w / 2;                    // it bends about its middle
  // how far above the middle of the key's band a row lies
  const up = (b: number) => { const r = b - w.bottom, flat = (r - 1.5) * H; return flat + (Math.max(0.04, byRow(RINGS, r)) * RO - R - flat) * v; };
  // (and turns a little as it closes, the tonic to 12 o'clock)
  const turn = ((xm - across([tk - 4 * (w.bottom + 1), w.bottom + 1]) * L3) / R) * v ** 3, rho = R / v;
  const shape = (p: Pt): Pt => { const s = across(p) * L3 - xm, h = up(p[1]); if (v < 1e-6) return [s, -h];
    const t = s / rho, x = (rho + h) * Math.sin(t), y = rho - (rho + h) * Math.cos(t), c = Math.cos(turn), n = Math.sin(turn); return [x * c - y * n, x * n + y * c]; };
  // (its top rises steadily to the circle's top while the two ends swing down and round: nothing bobs on the way)
  const dx = xm + (ccx - xm) * v + R * Math.sin(turn), dy = ccy - R * Math.cos(turn) * v;
  const P = (p: Pt): Pt => { const [x, y] = shape(p); return [x + dx, y + dy]; };
  return {
    box: [ccx - 6.5 * L3 - 1, ccy - RO - 1, 13 * L3 + 2, 2 * RO + 2], ccx, ccy, Ro: RO, bend: v, P,
    // (while it is open its two ends are two places)
    wrap: v < 1 ? p => p : ([a, b]) => { const f = firstOf(w, b); return [f + mod(a - f, 12), b]; },
    noteScale: ([, b]) => 1 + (Math.max(0.5, Math.min(1, byRow(NOTE, b - w.bottom))) - 1) * v,
    triScale: q => { const side = q[0][1] === q[2][1] ? [q[0], q[2]] : q[0][1] === q[1][1] ? [q[0], q[1]] : [q[1], q[2]]; return Math.max(0.45, Math.min(1, roomIn(q.map(P), side.map(P) as [Pt, Pt]))); },
  };
}
/** the circle: bent all the way */
export function ringGeometry(w: Window, tk: number): RingGeo { const { bend: _, ...g } = bentGeometry(w, tk, 1); return g; }
/** the whole circle, its outer notes whole, centered on the rings' center: what the circle of fifths opens on */
export function ringBox(g: RingGeo): [number, number, number, number] {
  const r = g.Ro + NR * 2.2;      // (some room round it)
  return [g.ccx - r, g.ccy - r, 2 * r, 2 * r];
}
/** its upper half, where the key's notes and chords always are (F389): what ⤢ shows. With something picked that lies lower, the same window, moved down just
 *  as far as holds it */
export function ringHalf(g: RingGeo, pick: [number, number, number, number] | null = null): [number, number, number, number] {
  const [x, y, w, h] = ringBox(g), tall = h / 2 + NR * 1.6, low = pick ? pick[1] + pick[3] + NR - (y + tall) : 0;
  return [x, y + Math.max(0, Math.min(h - tall, low)), w, tall];
}
const roomy = (b: { x: number; y: number; w: number; h: number }): [number, number, number, number] => { const pad = NR * 2.2; return [b.x - pad, b.y - pad, b.w + 2 * pad, b.h + 2 * pad]; };
/** the view on the way: one still frame with room for the flat torus, the circle and every shape between */
export const wayBox = (w: Window, tk: number) => roomy(bounds(Array.from({ length: 41 }, (_, i) => bentGeometry(w, tk, i / 40)).flatMap(g => points(w).map(g.P))));
/** the whole flat torus, where the way back ends */
export const flatBox = (w: Window) => roomy(bounds(points(w).map(flatXY)));
/** the rings turned by `deg` degrees (clockwise on screen) about their center: a new key turns the circle to its
 *  tonic at 12 o'clock (F34). Only the drawing turns; names stay upright, and what a point is (wrap) is unchanged */
export function turnedRings(g: RingGeo, deg: number): RingGeo {
  if (!deg) return g;
  const th = deg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return { ...g, P: p => { const [x, y] = g.P(p), dx = x - g.ccx, dy = y - g.ccy; return [g.ccx + dx * c - dy * s, g.ccy + dy * c + dx * s]; } };
}
/** the shortest turn, in degrees, that takes the circle of tonic tk0 to the circle of tonic tk (12 o'clock: the
 *  tonic); a fifth is 30° */
export const ringTurnDeg = (tk0: number, tk: number) => { const k = ((tk - tk0) % 12 + 12) % 12; return (k > 6 ? k - 12 : k) * 30; };

/** the circle as a map model: the whole torus, each row's thirteenth note left out, which is its first */
export function ringModel(flat: MapModel, r0: number, k0: '' | 'm', w: Window, mode?: ModeName): MapModel {
  const m = torusModel(flat, r0, k0, w, mode), last = new Map<number, number>();
  for (const n of m.notes) last.set(n.b, Math.max(last.get(n.b) ?? -Infinity, n.a));
  return { ...m, notes: m.notes.filter(n => n.a !== last.get(n.b)) };
}

/** the plain circle of fifths: its ring, the key's seven notes as one arc (F … B in C), each note named once
 *  (the key's own as the key spells them, the rest with at most six accidentals, the bottom one both ways) */
export function plainCircle(g: { ccx: number; ccy: number; R: number; tk: number }, homeK: number) {
  const { ccx, ccy, R, tk } = g, NC = NR * 0.95;
  const at = (o: number): Pt => [ccx + R * Math.sin(o * Math.PI / 6), ccy - R * Math.cos(o * Math.PI / 6)];
  const grp = S('g', { 'pointer-events': 'none' });
  const [x1, y1] = at(-1), [x2, y2] = at(5);
  grp.append(S('circle', { cx: ccx, cy: ccy, r: R, fill: 'none', stroke: 'var(--faint)', 'stroke-width': FS * 0.1 }),
    S('path', { d: `M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`, fill: 'none', stroke: 'var(--map-ink)', 'stroke-opacity': 0.07, 'stroke-width': NC * 2.5, 'stroke-linecap': 'round' }));
  for (let o = -5; o <= 6; o++) {
    let n = tk + o; while (n > 6) n -= 12; while (n < -6) n += 12;
    const inKey = o >= -1 && o <= 5, both = Math.abs(n) === 6 && !inKey;
    const nm = inKey ? [spell(tk + o, 0)] : both ? [spell(6, 0), spell(-6, 0)] : [spell(n, 0)];
    const [x, y] = at(o), home = mod(tk + o - homeK, 12) === 0;
    grp.append(S('circle', { cx: x, cy: y, r: NC, fill: 'var(--map-note)', stroke: inKey ? 'var(--map-ink)' : 'var(--faint)', 'stroke-width': NC * (inKey ? 0.09 : 0.06) }));
    nm.forEach((t, i) => grp.append(S('text', { x, y: y + FS * (nm.length > 1 ? (i ? 0.75 : -0.08) : 0.38), 'font-size': FS * (nm.length > 1 ? 0.75 : 1.05),
      'font-weight': 700, fill: inKey ? 'var(--map-ink)' : 'var(--mute)', 'text-anchor': 'middle' }, t)));
    if (home) grp.append(rimStar(x, y, NC, FS * HOME_STAR));
  }
  return grp;
}
