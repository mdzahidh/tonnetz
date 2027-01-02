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
/** a walk up the strings from a spot, by one interval (so many half steps) from each string to the next, as far as the strings go or `to` frets: where each of its notes is were every string
 *  a 4th from the next, and as tuned; and its points on the map, one step each, 5ths along the row and major 3rds up it (F405, F408) */
export const walk = (from: Spot, half: number, step: Pt, to = Infinity): { p: Pt; was: Spot; now: Spot }[] => { const [a, b] = pointAt(from), frets = half - FOURTH;
  return Array.from({ length: TUNING.length - from.s }, (_, k) => { const s = from.s + k, f = from.f - stepAt(from.s) + k * frets; return { p: [a + k * step[0], b + k * step[1]] as Pt, was: { s, f }, now: { s, f: f + stepAt(s) } }; }).filter(x => x.now.f <= to); };
/** a triangle's three spots between the nut and the last fret, low string to high; null where one is off the neck */
export const triSpots = (kind: TriKind, a: number, b: number, last: number): Spot[] | null => {
  const q = tri(kind, a, b).map(spotAt); return q.every(x => !!x && x.f >= 0 && x.f <= last) ? (q as Spot[]).sort((x, y) => x.s - y.s) : null; };

/** one fret is one strip of a row of 5ths, five neighbors long (F392): from the G string down four of them, then its end, the last of the four once more and
 *  the fifth, on the top two strings. Each of the strip's notes, in the row's order, with the strings it lies on */
export const STRIP: readonly (readonly number[])[] = [[3], [2], [1], [0, 5], [4]];
/** a run of 5ths from a fret's note on, spelled as the 5ths they are, with the fewest sharps or flats */
function fifths(midi: number, n: number): string[] {
  const pc = mod(midi, 12), run = (from: string) => Array.from({ length: n - 1 }).reduce<string[]>(l => [...l, spellUp(l[l.length - 1], 4, mod(-FOURTH, 12))], [from]), marks = (l: string[]) => l.join('').replace(/[A-G]/g, '').length;
  return [SHARPS[pc], FLATS[pc]].map(run).sort((x, y) => marks(x) - marks(y))[0];
}
/** its five notes */
export const stripNames = (f: number): string[] => fifths(TUNING[STRIP[0][0]] + f, STRIP.length);

/** the chain (F393): with every string a 4th from the next, one row of 5ths goes on without a break: across fret f from the top string down, then from the top
 *  string of fret f − 1, which has the note the low string ended on. So the band of triangles along that row goes on the neck like tape, a strip to a fret, torn
 *  off at each low string. Strip n is fret `LAST − n`, the first at fret 5 (F408); its notes, from the top string down */
export const LAST = 5, TURN = TUNING.length - 1;
export const turnNames = (f: number): string[] => fifths(TUNING[0] + FOURTH * TURN + f, TURN + 1);
/** what the open strings would be, top to low, were each a 4th from the next */
export const allFourths = (): string[] => turnNames(0);
/** the spot of the chain's note i of turn n (i from 0, the top string): in 4ths, and as the guitar is tuned */
export const turnSpot = (n: number, i: number, tuned: boolean): Spot => { const s = TURN - i; return { s, f: LAST - n + (tuned ? stepAt(s) : 0) }; };
/** the chain's first and last note, counted along it: it starts on the top string of the last fret and goes on until every spot down to the nut, as tuned, has a note.
 *  (Tuned, its first two notes are a fret further on, past the last) */
export const CHAIN = [0, Array.from({ length: (LAST + 2) * TURN + 1 }, (_, t) => t).filter(t => { const { s, f } = turnSpot(Math.floor(t / TURN), t % TURN, true); return s >= 0 && f >= 0; }).pop()!];
/** which of its notes a triangle has on its lowest string, 0 the root, 1 the 3rd, 2 the 5th: the inversion the neck plays it in */
export const inversionOf = (kind: TriKind): number => { const s = tri(kind, 0, 0).map(p => inFourths(p).s); return s.indexOf(Math.min(...s)); };

fixed({ STRIP, CHAIN });
