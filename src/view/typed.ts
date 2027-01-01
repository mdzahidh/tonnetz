// Chords typed in a row, as a chart has them (F313, DO-37): "Dm7 G7 | Cmaj7 | %". Read into the Composer's slots, or said why not. Pure.
//
// Without a barline each chord has a bar, or what is left of the one the marker stands in; a number after a chord is its beats
// ("Dm7 2 G7 2"), a slash one beat more ("Dm7 / G7 /"). Between barlines the chords of a bar share it: two in 4/4 are two beats
// each, of three the first has two. % is the bar before once more, N.C. or - a rest.
import { readChord } from '../models/chordText';
import { HALF, LONGEST, type Slot } from './song';

export interface Where { /** the beats of a bar here, and what is left of the one the marker stands in */ meter: number; left: number; /** the chord before the marker, for a % at the start */ before?: Slot }
export type Row = { slots: Slot[]; /** one chord, and nothing said of its length: it fills a rest it is put in */ bare: boolean } | { error: string; /** what could not be read is the last thing there: perhaps not all typed yet */ last: boolean };

interface Item { name: string | null; grip?: Slot['grip']; beats: number | null; taps: number }
const REST = /^(-|–|—|n\.?c\.?|rest)$/i, NUMBER = /^\d+(\.5|½)?$|^\.5$|^½$/, count = (t: string) => Number(t.replace(/^½$/, '.5').replace('½', '.5'));

/** what is left of a bar for the next chord: with less than a beat left, that and the next bar (a chord come in early) */
export const roomIn = (left: number, meter: number) => (left < 1 ? left + meter : left);

export function readRow(text: string, { meter, left, before }: Where): Row {
  const parts = text.replace(/[𝄆𝄇]/gu, ' : ').replace(/:/g, ' : ').replace(/‖|\|+/g, ' | ').trim().split('|').map(p => p.split(/[\s,]+/).filter(Boolean)), barred = parts.length > 1, toks = parts.flat(), final = /[\s|,]$/.test(text) ? -1 : toks.length - 1;
  let at = -1; const no = (error: string): Row => ({ error, last: at === final });
  if (!toks.length) return { error: '', last: true };
  const out: Slot[] = [], slot = (x: Item, beats: number): Slot => ({ name: x.name, beats, ...(x.name && x.grip ? { grip: x.grip } : {}) });
  let was: Slot[] = before ? [{ ...before, beats: meter }] : [], room = left, bars = 0;
  for (const part of parts) {
    const items: Item[] = []; let again = false; if (!part.length) continue;      // (a barline before the first chord, after the last, or twice)
    for (const t of part) { at++;
      const prev = items[items.length - 1];
      if (NUMBER.test(t)) { const n = count(t); if (!prev) return no(`A number is the beats of the chord before it: ${t} has none.`); if (n < HALF || n > LONGEST) return no(`A chord lasts from half a beat to ${LONGEST} beats.`); prev.beats = n; continue; }
      if (/^\/+$/.test(t)) { if (!prev) return no('A slash is one beat more of the chord before it.'); prev.taps += t.length; continue; }
      if (t === '%') { const p = barred ? was[0] : prev ?? was[was.length - 1]; if (!p) return no('% is the bar before once more, and there is none.'); if (barred && part.length > 1) return no('% stands alone in its bar.'); if (barred) again = true; else items.push({ name: p.name, grip: p.grip, beats: null, taps: 0 }); continue; }
      if (REST.test(t)) { items.push({ name: null, beats: null, taps: 0 }); continue; }
      if (/^:+$/.test(t)) return no('A repeat is set once the chords are in, by the menu on a chord.');
      const r = readChord(t); if (!r.ok) return no(`${t}: ${r.error}`); items.push({ name: r.chord.name, beats: null, taps: 0 }); }
    const tapped = items.some(x => x.taps); for (const x of items) if (tapped && x.beats === null) x.beats = 1 + x.taps;
    if (barred) {
      const len = bars++ ? meter : roomIn(room, meter), own: Slot[] = [];
      if (again) own.push(...share(was, len)); else {
        const free = items.filter(x => x.beats === null).length, said = items.reduce((a, x) => a + (x.beats ?? 0), 0), rest = len - said;
        if (free ? rest < free * HALF : Math.abs(rest) > 1e-6) return no(free ? `${len === 1 ? 'A bar of 1 beat has' : `A bar of ${len} beats has`} no room for these: ${part.join(' ')}` : `${part.join(' ')}: ${said} beat${said === 1 ? '' : 's'} in a bar of ${len}.`);
        const lens = free ? parted(rest, free) : []; for (const x of items) own.push(slot(x, x.beats ?? lens.shift()!)); }
      out.push(...own); was = own;
    } else for (const x of items) { const n = x.beats ?? roomIn(room, meter), s = slot(x, n); out.push(s); was = [s]; room = meter - (((meter - room + n) % meter) + meter) % meter; }
  }
  return { slots: out, bare: out.length === 1 && !barred && toks.length === 1 };
}
/** so many beats among so many chords: whole beats while there are enough, the first the longer */
function parted(beats: number, n: number): number[] { const by = Number.isInteger(beats) && beats >= n ? 1 : HALF, units = Math.round(beats / by); return Array.from({ length: n }, (_, i) => (Math.floor(units / n) + (i < units % n ? 1 : 0)) * by); }
/** the bar before, in a bar of so many beats */
function share(was: Slot[], len: number): Slot[] { const all = was.reduce((a, s) => a + s.beats, 0); if (Math.abs(all - len) < 1e-6) return was.map(s => ({ ...s })); const ns = parted(len, was.length); return was.map((s, i) => ({ ...s, beats: ns[i] })); }
