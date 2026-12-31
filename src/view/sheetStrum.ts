// The strum of a song from another program (F276, COMP-10): what is struck in each bar, as one of the Composer's strums where it is one, else as
// a strum of the song's own. Only what is strummed, two strings or more at a time, on eighths or sixteenths; a bar that is picked, in
// triplets, or not a whole bar of the Composer's is not guessed at. Pure.
import type { Hit } from './sheet';
import { startOf, type Slot } from './song';
import { patternOf, PATTERNS, strokes, strummed, type Stroke } from './strum';

/** a bar's strokes, straight: its text; whether the file says which way they go. null: not a strum */
export interface Read { bar: string; ways: boolean }
/** `hits`: in the Composer's beats, from the start of its bar; `thirds`: a beat is three eighths in the file, played long and short */
export function readBar(hits: Hit[], thirds: boolean, meter: number): Read | 'none' | null {
  // (single notes among the strums are a bass or a melody, not strokes: what is strummed is read by itself)
  const all = hits.filter(h => h.strike).sort((a, b) => a.at - b.at), one = all.some(h => h.strike!.n < 2), on = one ? all.filter(h => h.strike!.n > 2) : all; if (!all.length) return 'none';
  if (!on.length) return null;
  const at = on.map(h => { const p = h.at, f = p - Math.floor(p + 1e-6); if (!thirds) return p; return f < 0.05 ? Math.round(p) : Math.abs(f - 2 / 3) < 0.05 ? Math.floor(p) + 0.5 : NaN; });
  if (at.some(p => !(Math.abs(p * 4 - Math.round(p * 4)) < 0.02))) return null;
  const per = at.every(p => Math.round(p * 4) % 2 === 0) ? 2 : 4, bar = Array<string>(meter * per).fill('-'); let ways = false;
  on.forEach((h, i) => { const k = Math.round(at[i] * per), s = h.strike!, up = s.way ? s.way === 'U' : k % 2 === 1; if (s.way) ways = true; bar[k] = up ? s.dead ? 'u' : 'U' : s.dead ? 'd' : 'D'; });
  return { bar: bar.join(''), ways };
}
/** where a strum strikes in a bar that starts at beat `a`, with the chords as they stand there: each is struck as it comes in */
function struckIn(id: string, slots: Slot[], a: number, meter: number): Stroke[] {
  const p = patternOf(id), bar = strokes(p, meter); let t = 0;
  return slots.flatMap(s => { const start = t; t += s.beats; if (!s.name || t <= a || start >= a + meter) return []; return (bar ? strummed([0, 1, 2, 3, 4, 5], start, s.beats, bar, meter, 0, p.own, !!s.slid) : s.slid ? [] : [{ at: 0, up: false }]).map((h): Stroke => ({ at: start + h.at - a, up: h.up, ...('dead' in h && h.dead ? { dead: true as const } : {}) })).filter(h => h.at > -1e-6 && h.at < meter - 1e-6); });
}
const said = (xs: Stroke[], ways: boolean) => xs.map(s => `${Math.round(s.at * 4)}${s.dead ? 'x' : ways ? (s.up ? 'U' : 'D') : ''}`).join(' ');

/** the song's strum, the one most of its bars have, and the slots with another given their own; null: no bar of it is strummed. `bars`: by
 *  the Composer's bars, what the file has in each; `held`: struck once, and let ring; `left`: how many with a chord could not be read */
export function strumsOf(slots: Slot[], bars: Map<number, Read | 'none' | null>, meter: number, held = new Set<Slot>()): { strum: string | null; slots: Slot[]; left: number } {
  // (by what each bar has around it, not the whole song each time)
  const near = new Map<number, { own: Slot[]; from: number }>(); { let t = 0; for (const s of slots) { for (let k = Math.floor(t / meter + 1e-6); k * meter < t + s.beats - 1e-6; k++) { const n = near.get(k); if (n) n.own.push(s); else near.set(k, { own: [s], from: t }); } t += s.beats; } }
  const read = [...bars].filter((x): x is [number, Read] => !!x[1] && x[1] !== 'none'), left = [...bars].filter(([k, x]) => x === null && near.get(k)?.own.some(o => o.name)).length; if (!read.length) return { strum: null, slots, left };
  const fits = new Map(read.map(([k, r]) => { const n = near.get(k), want = said(strokes(patternOf(r.bar), meter)!, r.ways); return [k, [...PATTERNS.map(p => p.id).filter(id => n && said(struckIn(id, [{ name: null, beats: n.from }, ...n.own], k * meter, meter), r.ways) === want), r.bar]] as const; }));
  const many = new Map<string, number>(); for (const ids of fits.values()) for (const id of ids) many.set(id, (many.get(id) ?? 0) + 1);
  const strum = [...many].sort((a, b) => b[1] - a[1])[0][0], of = new Map<number, string>(); let was = strum;
  for (const k of [...bars.keys()].sort((a, b) => a - b)) { const ids = fits.get(k); was = ids ? (ids.includes(strum) ? strum : ids.includes(was) ? was : [...ids].sort((a, b) => many.get(b)! - many.get(a)!)[0]) : bars.get(k) === 'none' ? was : strum; of.set(k, was); }
  return { strum, left, slots: slots.map((s, i) => { if (held.has(s)) return strum === 'once' ? s : { ...s, strum: 'once' }; const a = startOf(slots, i), line = (Math.floor(a / meter + 1e-6) + 1) * meter, k = (line - a < 1 && a + s.beats > line ? line : line - meter) / meter, id = of.get(k); return id && id !== strum ? { ...s, strum: id } : s; }) };
}
