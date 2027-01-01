// A song of the Composer as a chord chart (F315, DO-39): its bars in rows, in each the chords where they come in, repeats and what
// changes on the way, and the shapes it is played in. It says when a chord comes in wherever the bar does not show it by itself. Pure:
// drawn by chartPage.ts.
import type { Frets } from '../models/grips';
import { scoreOf, UNIT } from './score';
import { barsOf, gripOf, holdsOn, isTriad, startOf, type Slot } from './song';
import { isSilent } from './strum';
import type { Feel } from './timed';

/** what stands in a bar, from left to right: a chord or a rest where it comes in, or a slash, one beat more of what sounds */
export interface Mark { kind: 'chord' | 'rest' | 'slash'; name?: string; /** the beat it stands on, from 0, and how long till the next */ at: number; len: number; /** it comes in between two beats: how a player counts it, "4 &" */ count?: string }
export interface ChartBar { /** its number, where the Composer's bar begins */ n: number | null; marks: Mark[]; open: boolean; times: number; /** beats in a bar, where that is new */ meter: number | null; /** the key and the strum from here, where they change on the way */ key: string | null; strum: string | null }
export interface Chart { rows: ChartBar[][]; /** how many bars a full row has */ per: number; shapes: { name: string; grip: Frets; /** played a note at a time */ triad: boolean }[] }

/** the bar needs no more said of when each chord comes in: one, or as many as share it evenly */
const plain = (ms: { at: number }[], len: number) => ms.every((m, i) => Math.abs(m.at - i * len / ms.length) < 1e-6);

export function chartOf(slots: Slot[], feel: Feel): Chart {
  const bs = barsOf(slots, feel.meter), all = slots.map((s, i) => ({ s, i, a: startOf(slots, i) })), bars: ChartBar[] = []; let meter = 0, key: string | undefined, strum: string | undefined;
  for (const b of scoreOf({ slots, feel })) {
    const a = b.at / UNIT, len = b.len / UNIT, end = a + len, k = bs.at(a + 1e-6), own = all.filter(x => x.a >= a - 1e-6 && x.a < end - 1e-6);
    // (held on from the bar before: nothing comes in)
    const ins = own.filter(x => !holdsOn(slots, x.i)).map(x => ({ at: x.a - a, name: x.s.name })), last = all[all.length - 1], over = last.a + last.s.beats;
    if (over > a && over < end - 1e-6 && last.s.name) ins.push({ at: over - a, name: null });      // (the song ends in it)
    const bare = ins.length > 0 && plain(ins, len), at = bare ? ins.map(x => x.at) : [...new Set([...Array(Math.ceil(len)).keys(), ...ins.map(x => x.at)])].sort((x, y) => x - y);
    const quiet = (x: number) => { const u = all.filter(y => y.a <= a + x + 1e-6).pop(); return !u?.s.name || a + x >= over; };
    const marks = at.flatMap((x, i): Mark[] => { const it = ins.find(y => y.at === x), one = { at: x, len: (at[i + 1] ?? len) - x };
      if (it) return [{ ...one, kind: it.name ? 'chord' : 'rest', ...(it.name ? { name: it.name } : {}), ...(x % 1 ? { count: `${Math.floor(x + a - k.a) + 1} &` } : {}) }];
      return [{ ...one, kind: quiet(x) ? 'rest' : 'slash' }]; });
    const first = own[0]?.s ?? all.filter(x => x.a <= a).pop()?.s, strums = own.map(x => x.s).filter(s => !isSilent(s.strum)), now = strums.length ? strums[0].strum ?? '' : strum ?? '';
    bars.push({ n: Math.abs(k.a - a) < 1e-6 ? k.i + 1 : null, marks, open: b.open, times: b.times, meter: k.len !== meter ? k.len : null, key: bars.length && first?.key && first.key !== key ? first.key : null, strum: now !== (strum ?? '') ? now : null });
    meter = k.len; key = first?.key ?? key; strum = now;
  }
  const seen = new Set<string>(), shapes = slots.flatMap(s => { const grip = gripOf(s), id = `${s.name} ${grip}`; if (!s.name || !grip || seen.has(id)) return []; seen.add(id); return [{ name: s.name, grip, triad: isTriad(s) }]; });
  const per = [4, 2, 1].find(p => rowsOf(bars, p).every(r => r.reduce((w, b) => w + wide(b), 0) <= ROOM)) ?? 1;
  return { rows: rowsOf(bars, per), per, shapes };
}
/** the room in a row of the page, and what a bar needs, both in letters of a chord's name */
const ROOM = 64, wide = (b: ChartBar) => 2 + b.marks.reduce((w, m) => w + (m.kind === 'chord' ? [...m.name!].length + 1.5 : 2), 0);
/** so many bars to a row; a repeat that would be cut by the end of one begins the next */
function rowsOf(bars: ChartBar[], per: number): ChartBar[][] {
  const rows: ChartBar[][] = []; let row: ChartBar[] = [];
  bars.forEach((b, i) => { let z = i; if (b.open) while (z < bars.length - 1 && bars[z].times < 2) z++; if (row.length === per || row.length && b.open && row.length + z - i + 1 > per) { rows.push(row); row = []; } row.push(b); });
  if (row.length) rows.push(row); return rows;
}
