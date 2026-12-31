// The strums a song is played with (DO-21, F212; DO-32, F276): a few standard patterns, or one's own, each a bar long; one for the whole song,
// and another where a passage has its own. Pure:
// where in the bar the hand strikes and which way, and what each stroke of a chord sounds.
//
// The hand swings evenly, down on the beat and up between, so where a stroke falls says which way it goes; a pattern only
// says which swings strike the strings. A downstroke runs from the bass to the treble over every string of the shape; an
// upstroke catches the treble strings, and the bass rings on under it.

import { groups, isMeter, LONG_BAR, onBar, ruled, type Count } from './bars';

export interface Pattern { id: string; name: string; /** by its meter: one letter a swing, over the bar (D down, U up; d and u the same with the strings muted); null: struck once, and let ring */ bar: Record<3 | 4, string | null>;
  /** one's own: played exactly as drawn, a rest at its start a rest */ own?: true }
export interface Stroke { at: number; up: boolean; /** the strings muted: a chuck */ dead?: true }
export const PATTERNS: Pattern[] = [
  { id: 'once', name: 'Once a chord', bar: { 4: null, 3: null } },
  { id: 'downs', name: 'Down on every beat', bar: { 4: 'D-D-D-D-', 3: 'D-D-D-' } },
  { id: 'eighths', name: 'Down and up, steady', bar: { 4: 'DUDUDUDU', 3: 'DUDUDU' } },
  { id: 'usual', name: 'Down, down-up, …', bar: { 4: 'D-DU-UDU', 3: 'D-DUDU' } },
  { id: 'sixteenths', name: 'Sixteenths, syncopated', bar: { 4: 'D--UDUD--UDUD---', 3: 'D--UDUD-DUDU' } },
];
/** what a song is played with until another is chosen: the strum most players learn first */
export const STRUM = 'usual';
const NAMES: Record<string, string> = { 'usual4': 'Down, down-up, up-down-up', 'usual3': 'Down, down-up, down-up' };
/** one's own is named by its bar, two or four swings to a beat: "D-DU-UDU"; a bar of other than three or four beats says how many: "8:D-DUDUD--UDUDUDU" (F296) */
export function readOwn(id: unknown): { beats: number; bar: string } | null {
  const m = typeof id === 'string' ? /^(?:(\d{1,2}):)?([DUdu-]+)$/.exec(id) : null; if (!m) return null; const bar = m[2], beats = m[1] ? Number(m[1]) : bar.length % 8 ? 3 : 4;
  return isMeter(beats) && [2, 4].includes(bar.length / beats) ? { beats, bar } : null;
}
export const isOwn = (id: unknown): id is string => !!readOwn(id);
/** nothing in it is struck: what a chord tied over from a bar of another length has */
export const isSilent = (id: unknown) => /^-+$/.test(readOwn(id)?.bar ?? '');
export const ownId = (bar: string, beats: number) => (beats === 3 || beats === 4 ? bar : `${beats}:${bar}`);
export const isStrum = (id: unknown): id is string => isOwn(id) || PATTERNS.some(p => p.id === id);
/** a bar of one's own in another meter: cut short, or begun again; from three to four, its last beat played again */
export function inMeter(id: string, meter: number): string { const { beats: n, bar } = readOwn(id)!, one = bar.length / n; return n >= meter ? bar.slice(0, meter * one) : n === 3 && meter === 4 ? bar + bar.slice(-one) : bar.repeat(Math.ceil(meter / n)).slice(0, meter * one); }
/** a bar of a strum in a meter: a standard one is put together as the bar is felt, in threes and fours; null: struck once */
export function barIn(p: Pattern, n: number): string | null { if (p.own) return inMeter(p.id, n); const four = p.bar[4]; return four && groups(n).map(g => (g === 3 ? p.bar[3]! : four.slice(0, four.length * g / 4))).join(''); }
export const patternOf = (id: unknown): Pattern => (isOwn(id) ? { id, name: 'Your own', bar: { 4: inMeter(id, 4), 3: inMeter(id, 3) }, own: true } : PATTERNS.find(p => p.id === id) ?? PATTERNS.find(p => p.id === STRUM)!);
/** what a shuffle makes long and short: the sixteenths of a pattern that has them (its eighths stay even), else the eighths */
export const swings = (p: Pattern): 'eighths' | 'sixteenths' => ((p.bar[4]?.length ?? 0) > 8 ? 'sixteenths' : 'eighths');
export const nameOf = (p: Pattern, meter: number) => NAMES[p.id + meter] ?? p.name;
/** where the k-th equal part of a beat falls, `unit` beats each: straight, or shuffled, each pair long and short, 2 to 1 (a
 *  triplet's first two notes tied: how it is written; players lean more or less with the tempo) */
export const swung = (k: number, unit: number, shuffle: boolean) => (shuffle && k % 2 ? (k + 1 / 3) * unit : k * unit);
/** the strokes of a bar, in beats from its start */
export function strokes(p: Pattern, meter: number, shuffle = false): Stroke[] | null {
  const b = barIn(p, meter); if (!b) return null;
  return [...b].flatMap((x, i) => (x === '-' ? [] : [{ at: swung(i, meter / b.length, shuffle), up: /u/i.test(x), ...(/[du]/.test(x) ? { dead: true as const } : {}) }]));
}
/** the strokes of a bar, the same in each, or by how many beats it has */
export type Strum = Stroke[] | ((beats: number) => Stroke[]);
const inBar = (s: Strum, n: number) => (typeof s === 'function' ? s(n) : s);
/** a strum in whatever bar it meets; null: struck once */
export function strumOf(p: Pattern, shuffle: boolean): ((beats: number) => Stroke[]) | null { if (!barIn(p, 4)) return null; const had = new Map<number, Stroke[]>(); return n => { let x = had.get(n); if (!x) had.set(n, x = strokes(p, n, shuffle)!); return x; }; }
/** the stroke of the bar that sounds at beat `b` of a song, in a chord that comes in at `start`, for half a beat from where it is struck;
 *  -1: none. A chord struck once: its one, where it comes in; `slid`: none there */
export function strokeAt(bar: Strum | null, meter: Count, start: number, b: number, slid = false): number {
  const near = (at: number) => at <= b + 1e-6 && b - at < 0.5; if (!bar) return near(start) && !slid ? 0 : -1;
  const { a: b0, len } = ruled(meter).at(b + 1e-6); return inBar(bar, len).reduce((k, s, j) => (b0 + s.at >= start + (slid ? 1e-6 : -1e-6) && near(b0 + s.at) ? j : k), -1);
}
/** a stroke of a chord as it sounds: its notes from the lowest, how long each rings (until its string is struck again), and
 *  how hard it is struck: the first of the bar the most, an upstroke the least */
export interface Hit { at: number; beats: number; ms: number[]; rings: number[]; up: boolean; loud: number; dead?: true }
const HIGH = 4;   // the strings an upstroke reaches
/** a chord strummed: from the beat it stands at (`start`), for its length. It is struck where it begins, whatever the pattern
 *  has there; `from`: begun inside it, it is struck there too. `exact`: only as the pattern has it, but a chord that comes in off the beat, or
 *  that no stroke falls in, is struck where it begins. A muted stroke stops every string. `slid`: a chord slid into, not struck as it comes in, whatever the pattern has there (F295) */
export function strummed(ms: number[], start: number, beats: number, bar: Strum, meter: Count, from = 0, exact = false, slid = false): Hit[] {
  if (!inBar(bar, LONG_BAR).length) return [];      // (one's own with no stroke in it: nothing is struck, and what rang before rings on)
  const at: Stroke[] = [], bs = ruled(meter);
  for (let k = bs.at(start + from); k.a < start + beats; k = bs.nth(k.i + 1)) for (const s of inBar(bar, k.len)) { const t = k.a + s.at - start; if (t > from + 1e-6 && t < beats - 1e-6) at.push({ ...s, at: t }); else if (!slid && Math.abs(t - from) <= 1e-6) at.push({ ...s, at: from }); }
  if (!slid && (!at.length || at[0].at > from + 1e-6 && !(exact && (from || Math.abs(start - Math.round(start)) < 1e-6)))) at.unshift({ at: from, up: false });
  // (a chord that comes in ahead of the beat is heard as it comes in, never as a muted stroke)
  if (at[0]?.dead && !from && start % 1 > 1e-6) at[0] = { at: at[0].at, up: at[0].up };
  // (the stroke a chord comes in on takes every string, an upstroke too: its bass is heard with it, F294)
  const hit = (s: Stroke) => (s.up && !(s === at[0] && s.at < 1e-6) ? ms.slice(-Math.min(HIGH, ms.length)) : ms);
  return at.map((s, k) => {
    const mine = hit(s), rings = mine.map(m => (at.slice(k + 1).find(n => n.dead || hit(n).includes(m))?.at ?? beats) - s.at), first = onBar(bs, start + s.at);
    return { at: s.at, beats: Math.max(...rings), ms: mine, rings, up: s.up, loud: first || !k && !from && s.at < 1e-6 ? 1 : s.up ? 0.62 : 0.8, ...(s.dead ? { dead: true as const } : {}) };
  });
}
