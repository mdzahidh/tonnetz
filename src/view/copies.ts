// The copies of a note or chord on the map (F87; ARCH §7, D4). A note is its fret, one of twelve, so the map is a
// torus: the points (4, −1) and (0, 3) apart are one note, and a chord moved by them is the same chord. The flat map is
// a window wider than one tile of it, so a note or chord can be drawn more than once. Whatever the app does to one
// copy (picking it, pointing at it, a move to it) it does to all; and a move goes to the copy
// of the other chord nearest the one picked, past the window's edge too, as it is on the torus.
import { L3, fret, xy, type Pt } from '../core/cd';

type Id = (p: Pt) => string;
const key = (q: Pt[], id: Id) => q.map(id).sort().join('|');

/** the other copies of a shape on the map (points in one order, its root first), each drawn whole, moved as one; with
 *  `core`, those whose first `core` points are drawn (its triangle), the rest past the edge */
export function copiesOf(q: Pt[], notes: { a: number; b: number }[], id: Id, core = q.length): Pt[][] {
  const has = new Set(notes.map(n => id([n.a, n.b]))), seen = new Set([key(q, id)]), out: Pt[][] = [], f = fret(q[0]);
  for (const n of notes) {
    if (fret([n.a, n.b]) !== f) continue;
    const c = q.map(([a, b]) => [a + n.a - q[0][0], b + n.b - q[0][1]] as Pt), k = key(c, id);
    if (seen.has(k) || !c.slice(0, core).every(p => has.has(id(p)))) continue;
    seen.add(k); out.push(c);
  }
  return out;
}

export interface Voices { moves: { from: number; to: number }[]; held: number[]; dir: 'in' | 'out' }
/** how far a move's voices travel on the drawing, between one copy of each chord: each moving voice to its note, each
 *  held note onto itself (P: where a point is drawn) */
export function travel(here: Pt[], other: Pt[], v: Voices, P: (p: Pt) => Pt = xy): number {
  const at = (q: Pt[], pc: number) => q.find(p => fret(p) === pc);
  const d = (u?: Pt, w?: Pt) => { if (!u || !w) return 99; const [a, b] = P(u), [c, e] = P(w); return Math.hypot(a - c, b - e); };
  return [...v.moves.map(m => v.dir === 'in' ? d(at(other, m.from), at(here, m.to)) : d(at(here, m.from), at(other, m.to))),
    ...v.held.map(pc => d(at(other, pc), at(here, pc)))].reduce((a, b) => a + b, 0);
}

/** the copy of a move's other chord nearest the chord picked (here), anywhere on the plane: the map's edge is only the
 *  window's, so a chord just past it is as near as one inside (it is drawn and named there: F88). Each tone off the map
 *  (drawn: is a point on it) counts as an edge more, so a copy on the map wins where one is about as near.
 *  shape: the other chord's lattice steps from its root, a pitch class */
export function nearestCopy(here: Pt[], root: number, shape: Pt[], v: Voices, drawn: (p: Pt) => boolean): Pt[] {
  const [a0, b0] = here[0], c = here.slice(0, 3).map(p => xy(p)), x = c.reduce((s, p) => s + p[0], 0) / c.length, y = c.reduce((s, p) => s + p[1], 0) / c.length;
  let best: { q: Pt[]; d: number } | null = null;
  // (a tile of the torus reaches four fifths and three thirds: one more each way holds every nearest copy)
  for (let a = a0 - 8; a <= a0 + 8; a++) for (let b = b0 - 4; b <= b0 + 4; b++) {
    if (fret([a, b]) !== root) continue;
    const q = shape.map(([u, w]) => [a + u, b + w] as Pt);
    const d = travel(here, q, v) + 0.01 * q.reduce((s, p) => s + Math.hypot(xy(p)[0] - x, xy(p)[1] - y), 0) + L3 * q.filter(p => !drawn(p)).length;
    if (!best || d < best.d - 1e-9) best = { q, d };
  }
  return best!.q;
}
