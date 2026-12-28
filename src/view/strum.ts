// The strums a song is played with (DO-21, F212): a few standard patterns, each a bar long, one for the whole song. Pure:
// where in the bar the hand strikes and which way, and what each stroke of a chord sounds.
//
// The hand swings evenly, down on the beat and up between, so where a stroke falls says which way it goes; a pattern only
// says which swings strike the strings. A downstroke runs from the bass to the treble over every string of the shape; an
// upstroke catches the treble strings, and the bass rings on under it.

export interface Pattern { id: string; name: string; /** by its meter: one letter a swing, over the bar; null: struck once, and let ring */ bar: Record<3 | 4, string | null> }
export interface Stroke { at: number; up: boolean }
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
export const patternOf = (id: unknown): Pattern => PATTERNS.find(p => p.id === id) ?? PATTERNS.find(p => p.id === STRUM)!;
/** what a shuffle makes long and short: the sixteenths of a pattern that has them (its eighths stay even), else the eighths */
export const swings = (p: Pattern, meter: number): 'eighths' | 'sixteenths' => ((p.bar[meter === 3 ? 3 : 4]?.length ?? 0) > 2 * meter ? 'sixteenths' : 'eighths');
export const nameOf = (p: Pattern, meter: number) => NAMES[p.id + meter] ?? p.name;
/** where the k-th equal part of a beat falls, `unit` beats each: straight, or shuffled, each pair long and short, 2 to 1 (a
 *  triplet's first two notes tied: how it is written; players lean more or less with the tempo) */
export const swung = (k: number, unit: number, shuffle: boolean) => (shuffle && k % 2 ? (k + 1 / 3) * unit : k * unit);
/** the strokes of a bar, in beats from its start */
export function strokes(p: Pattern, meter: number, shuffle = false): Stroke[] | null {
  const b = p.bar[meter === 3 ? 3 : 4]; if (!b) return null;
  return [...b].flatMap((x, i) => (x === '-' ? [] : [{ at: swung(i, meter / b.length, shuffle), up: x === 'U' }]));
}
/** a stroke of a chord as it sounds: its notes from the lowest, how long each rings (until its string is struck again), and
 *  how hard it is struck: the first of the bar the most, an upstroke the least */
export interface Hit { at: number; beats: number; ms: number[]; rings: number[]; up: boolean; loud: number }
const HIGH = 4;   // the strings an upstroke reaches
/** a chord strummed: from the beat it stands at (`start`), for its length. It is struck where it begins, whatever the pattern
 *  has there; `from`: begun inside it, it is struck there too */
export function strummed(ms: number[], start: number, beats: number, bar: Stroke[], meter: number, from = 0): Hit[] {
  const at: Stroke[] = [];
  for (let b = Math.floor((start + from) / meter) * meter; b < start + beats; b += meter) for (const s of bar) { const t = b + s.at - start; if (t > from + 1e-6 && t < beats - 1e-6) at.push({ at: t, up: s.up }); else if (Math.abs(t - from) <= 1e-6) at.push({ at: from, up: s.up }); }
  if (!at.length || at[0].at > from + 1e-6) at.unshift({ at: from, up: false });
  const hit = (s: Stroke) => (s.up ? ms.slice(-Math.min(HIGH, ms.length)) : ms);
  return at.map((s, k) => {
    const mine = hit(s), rings = mine.map(m => (at.slice(k + 1).find(n => hit(n).includes(m))?.at ?? beats) - s.at), first = Math.abs((start + s.at) % meter) < 1e-6;
    return { at: s.at, beats: Math.max(...rings), ms: mine, rings, up: s.up, loud: first || !k && !from ? 1 : s.up ? 0.62 : 0.8 };
  });
}
