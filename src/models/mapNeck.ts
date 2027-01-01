// Where the map lies on the guitar's neck (F390). Tuned in 4ths, a neck is the map itself, in other coordinates: a 5th up is the next lower string at the
// same fret, a major 3rd up the next higher string one fret back. Each spot is one point and no two share one. Where two strings are not a 4th
// apart (G to B, a major 3rd), the map steps along by the difference. Pure: no DOM.
import { fret, mod, tri, type Pt, type TriKind } from '../core/cd';
import { fixed } from './fixed';
import { FLATS, SHARPS, spellUp } from './note';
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

/** one fret is one strip of a row of 5ths, five neighbors long (F392): from the G string down four of them, then its end, the last of the four once more and
 *  the fifth, on the top two strings. Each of the strip's notes, in the row's order, with the strings it lies on */
export const STRIP: readonly (readonly number[])[] = [[3], [2], [1], [0, 5], [4]];
/** where fret f's strip starts on the map: each fret one row down and one 5th back; three rows down is the row it began on, so it is kept in rows 0, −1, −2 */
export const stripAt = (f: number): Pt => { const [a, b] = pointAt({ s: STRIP[0][0], f: 0 }); return [a - f, b - (f % 3)]; };
/** its five notes, spelled as the 5ths they are, with the fewest sharps or flats */
export function stripNames(f: number): string[] {
  const pc = mod(TUNING[STRIP[0][0]] + f, 12), run = (from: string) => STRIP.slice(1).reduce<string[]>(l => [...l, spellUp(l[l.length - 1], 4, mod(-FOURTH, 12))], [from]), marks = (l: string[]) => l.join('').replace(/[A-G]/g, '').length;
  return [SHARPS[pc], FLATS[pc]].map(run).sort((x, y) => marks(x) - marks(y))[0];
}

fixed({ STRIP });
