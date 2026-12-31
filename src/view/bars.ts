// The bars a song is counted in (F296, DO-33): all of one length, or, in a song whose meter changes on the way, each of its own. Pure.
export interface Bar { /** which it is, from 0 */ i: number; /** the beat it begins at */ a: number; /** its beats */ len: number }
export interface Bars { /** the bar a beat is in */ at(b: number): Bar; nth(i: number): Bar }
/** a meter all through, or the bars themselves */
export type Count = number | Bars;
export const evenly = (n: number): Bars => { const nth = (i: number): Bar => ({ i, a: i * n, len: n }); return { nth, at: b => nth(Math.max(0, Math.floor(b / n))) }; };
/** bars of these lengths, and past their end more of the last */
export function barsBy(lens: number[]): Bars {
  const a: number[] = []; let t = 0; for (const n of lens) { a.push(t); t += n; } const z = lens.length - 1, last = lens[z];
  const nth = (i: number): Bar => (i <= z ? { i, a: a[i], len: lens[i] } : { i, a: a[z] + (i - z) * last, len: last });
  return { nth, at: b => { if (b >= a[z]) return nth(z + Math.floor((b - a[z]) / last)); let x = 0, y = z; while (x < y) { const m = (x + y + 1) >> 1; if (a[m] <= b) x = m; else y = m - 1; } return nth(x); } };
}
export const ruled = (c: Count): Bars => (typeof c === 'number' ? evenly(c) : c);
/** does a bar begin at this beat */
export const onBar = (bs: Bars, b: number) => Math.abs(bs.at(b + 1e-6).a - b) < 1e-6;
/** the longest bar counted, in beats, and the ones offered */
export const LONG_BAR = 12, METERS = [2, 3, 4, 5, 6, 7, 8];
export const isMeter = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= LONG_BAR;
/** how a bar is felt, in threes and fours: 5 as 3 and 2, 6 as 3 and 3, 7 as 4 and 3, 8 as 4 and 4 (how players mostly count them; a song may group them otherwise) */
export const groups = (n: number): number[] => (n <= 4 ? [n] : n === 5 ? [3, 2] : n === 6 ? [3, 3] : [4, ...groups(n - 4)]);
