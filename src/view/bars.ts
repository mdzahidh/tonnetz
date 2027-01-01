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

/** bars laid out in rows, as on a page (DO-18, F300): how many stand in each, and how wide each one is. `need`: the least each can be read in; `lens`: its beats.
 *  As many as fit, 16, 8, 4 or 2, so that a phrase starts a row, judged by the rows as they mostly are: a crowded bar takes its room from
 *  the others of its own row, never from the whole page. The bars of a row are as wide as their beats are many, so the barlines stand under one another
 *  wherever no bar needs more; the last row as if it were full */
export function inRows(need: number[], lens: number[], room: number): { per: number; widths: number[] } {
  const n = need.length, rowsOf = (k: number) => Array.from({ length: Math.ceil(n / k) }, (_, r) => need.slice(r * k, r * k + k).reduce((a, w) => a + w, 0));
  const per = [16, 8, 4, 2].find(k => { if (k >= n) return false; const over = rowsOf(k).filter(w => w > room); return over.length * 8 <= Math.ceil(n / k) && over.every(w => w <= room * 2); }) ?? 1, widths: number[] = [];
  for (let a = 0; a < n; a += per) {
    const own = need.slice(a, a + per), ls = lens.slice(a, a + per), k = own.length, empty = (per - k) * (ls[k - 1] ?? 1), sum = own.reduce((x, w) => x + w, 0); let wide = new Set<number>();
    // (those that need more than their share have what they need, and the rest is shared again)
    for (;;) { const left = room - [...wide].reduce((x, i) => x + own[i], 0), beats = ls.reduce((x, l, i) => (wide.has(i) ? x : x + l), empty), share = (i: number) => (wide.has(i) ? own[i] : left * ls[i] / beats), more = own.flatMap((w, i) => (!wide.has(i) && w > share(i) + 1e-6 ? [i] : []));
      if (sum > room) { widths.push(...own.map(w => w * room / sum)); break; } if (!more.length) { widths.push(...own.map((_, i) => share(i))); break; } wide = new Set([...wide, ...more]); }
  }
  return { per, widths };
}

/** how far down each lowest note stands in the bass line, from the highest, in the height there is (F346): a note is always at the same height and a higher one higher.
 *  Each change gets a height that can be seen, and only what is left is shared by the size of the steps, so one wide leap in a song does not flatten the rest */
export function bassHeights(pitches: number[], room: number, least = 5): Map<number, number> {
  const ps = [...new Set(pitches)].sort((a, b) => b - a), n = ps.length - 1; if (n < 1) return new Map(ps.map(p => [p, room / 2]));
  const each = Math.min(least, room / n), left = room - each * n;
  return new Map(ps.map((p, i) => [p, each * i + left * (ps[0] - p) / (ps[0] - ps[n])]));
}
