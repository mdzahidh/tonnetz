// The copies of a note or chord on the map (F87; ARCH §7, D4). A note is its fret, one of twelve, so the map is a
// torus: the points (4, −1) and (0, 3) apart are one note, and a chord moved by them is the same chord. The flat map is
// a window wider than one tile of it, so a note or chord can be drawn more than once. Whatever the app does to one
// copy (picking it, pointing at it, a move to it) it does to all; and the way between two chords is the shortest one
// between any two of their copies, as it is on the torus.
import { L3, fret, xy, type Pt } from '../core/cd';

type Id = (p: Pt) => string;
const key = (q: Pt[], id: Id) => q.map(id).sort().join('|');

/** the other copies of a shape on the map (points in one order, its root first), each drawn whole, moved as one */
export function copiesOf(q: Pt[], notes: { a: number; b: number }[], id: Id): Pt[][] {
  const has = new Set(notes.map(n => id([n.a, n.b]))), seen = new Set([key(q, id)]), out: Pt[][] = [], f = fret(q[0]);
  for (const n of notes) {
    if (fret([n.a, n.b]) !== f) continue;
    const c = q.map(([a, b]) => [a + n.a - q[0][0], b + n.b - q[0][1]] as Pt), k = key(c, id);
    if (seen.has(k) || !c.every(p => has.has(id(p)))) continue;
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

/** the shortest way between two chords on the drawing: the copy of each to draw the move between. The copy picked
 *  (heres[0]: the user's eye and its badges are there) is kept unless another pair is nearer by more than a fifth's edge;
 *  between equals, the other chord nearest it */
export function shortest(heres: Pt[][], others: Pt[][], v: Voices, P: (p: Pt) => Pt = xy): { here: Pt[]; other: Pt[] } | null {
  const near = (h: Pt[], q: Pt[]) => {
    const c = h.slice(0, 3).map(P), x = c.reduce((s, p) => s + p[0], 0) / c.length, y = c.reduce((s, p) => s + p[1], 0) / c.length;
    return q.reduce((s, p) => s + Math.hypot(P(p)[0] - x, P(p)[1] - y), 0);
  };
  const all = heres.flatMap((here, i) => others.map(other => ({ here, other, d: travel(here, other, v, P) + 0.01 * near(here, other) + (i ? L3 : 0) })));
  return all.sort((a, b) => a.d - b.d)[0] ?? null;
}
