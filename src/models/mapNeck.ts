// Where the map lies on the guitar's neck (F390). Tuned in 4ths, a neck is the map itself, in other coordinates: a 5th up is the next lower string at the
// same fret, a major 3rd up the next higher string one fret back. Each spot is one point and no two share one. Where two strings are not a 4th
// apart (G to B, a major 3rd), the map steps along by the difference. Pure: no DOM.
import { fret, mod, tri, type Pt, type TriKind } from '../core/cd';
import { TUNING } from './pitch';

/** a spot on the neck: its string, 0 the low E, and its fret, 0 the open string */
export interface Spot { s: number; f: number }
const FOURTH = fret([-1, 0]), ROOT: Spot = { s: 1, f: mod(-TUNING[1], 12) };      // (the point (0, 0), C, on the A string)
/** by how many frets the map has stepped up the neck on string s: 0, and 1 from the B string on */
export const stepAt = (s: number) => FOURTH * s - (TUNING[s] - TUNING[0]);
/** the map's point at a spot */
export const pointAt = ({ s, f }: Spot): Pt => { const b = ROOT.f - (f - stepAt(s)); return [b + ROOT.s - s, b]; };
/** a point's string, and the fret it would have were every string a 4th from the next */
export const inFourths = ([a, b]: Pt): Spot => ({ s: ROOT.s + b - a, f: ROOT.f - b });
/** the spot of a point; null where the neck has no such string */
export const spotAt = (p: Pt): Spot | null => { const { s, f } = inFourths(p); return s < 0 || s >= TUNING.length ? null : { s, f: f + stepAt(s) }; };
/** a triangle's three spots between the nut and the last fret, low string to high; null where one is off the neck */
export const triSpots = (kind: TriKind, a: number, b: number, last: number): Spot[] | null => {
  const q = tri(kind, a, b).map(spotAt); return q.every(x => !!x && x.f >= 0 && x.f <= last) ? (q as Spot[]).sort((x, y) => x.s - y.s) : null; };
