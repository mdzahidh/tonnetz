// A song from another program (F272, COMP-10): what a file holds, whatever wrote it (sheetXml.ts, sheetGp.ts read them into this),
// and what the Composer takes of it: its chords, each with its shape, its length and its repeats. A chord is the one its symbol
// says; where a part has no symbols, the one its notes struck together spell, read as the neck reads a shape (gripRead.ts).
// Notes one at a time are never guessed into a chord, and a cluster that spells none is a rest; what is left out is said. Pure.
import { mod } from '../core/cd';
import { CAPO_MOST, DOWN_MOST, stepsOf } from './capo';
import { chordOf } from './chordRead';
import type { TypedChord } from './chordText';
import { nameGrip } from './gripRead';
import { notesIn } from './naming';
import type { Frets } from './grips';
import { inReach } from './myFingers';
import { BPM, LONGEST, MOST, TIMES, type Repeat, type Slot } from './song';
import { plays, slideOf, usualGrip } from './instrument';
import { barsBy, evenly, isMeter, onBar } from './bars';
import { barFor, readBar, strumsOf, type Read as Strum } from './sheetStrum';
import { ownId } from './strum';
import { pcOf } from './theory';
import type { Key } from './transitions';
import type { Stretch } from './songKeys';
import { fingersFor, LAST_FRET, threeOn, TUNING } from './voicings';

/** a note struck: its pitch as it sounds, and its string (0 the lowest) and fret where the file gives them */
export interface Struck { m: number; s?: number; f?: number }
/** notes struck together, or a chord symbol with nothing under it; `at` in quarter notes from the start of the bar */
export interface Hit { at: number; notes: Struck[]; symbol?: string; /** struck here, not held on from before: on how many strings, which way if the file says, and whether they were all muted */ strike?: { n: number; way?: 'D' | 'U'; dead: boolean }; /** come to by a slide under a slur, not struck again (F295) */ slid?: boolean }
/** what a reader marked as slid into: a slide of the whole hand from the shape before is no stroke; anything else is struck as it stands */
export function slides(bars: Hit[][]): Hit[][] {
  let was: Hit | null = null; const shape = (h: Hit) => { const g: (number | null)[] = Array(12).fill(null); for (const n of h.notes) if (n.s !== undefined && n.f !== undefined) g[n.s] = n.f; return g; };
  for (const h of bars.flatMap(b => [...b].sort((x, y) => x.at - y.at))) { if (h.slid) { if (was && slideOf(shape(was), shape(h), true)) delete h.strike; else delete h.slid; } if (h.notes.length || h.strike) was = h.strike?.dead ? null : h; }
  return bars;
}
export interface SheetBar { /** in quarter notes */ len: number; time: [number, number]; open: boolean; /** played so many times, back to the last open one */ times: number; /** a first or second ending: the times round it is played */ on: number[]; /** the key its signature says, where the file says one */ key?: Sheet['key'] }
export interface Part { name: string; /** its open strings as they sound, the lowest first, a capo counted in; none: not a fretted part */ strings: number[]; /** below 0: written as tuned down (F334) */ capo: number; /** written for a transposing instrument: how much higher it sounds than written */ up: number; bars: Hit[][] }
export interface Sheet { title: string; /** quarter notes a minute; 0: not said */ bpm: number; shuffle: boolean; key: { tonic: string; kind: '' | 'm' } | null; /** jumps by D.C., D.S. or a coda */ jumps: boolean; /** its tempo changes on the way */ paces?: boolean; bars: SheetBar[]; parts: Part[] }
export interface Taken { slots: Slot[]; /** the keys the file's signatures go through, by its chords; null: it stays in one, or says none (V2C14) */ written: Stretch[] | null; /** the beats of its bars; a passage counted otherwise has its own on its slots */ meter: number; bpm: number; shuffle: boolean; /** the song's strum; null: it is not strummed */ strum: string | null; /** the fret of the capo its shapes are played over; 0: none */ capo: number; /** the key it is written in is that of the shapes, not of what sounds: so far above them */ keyUp: number; /** what a reader must know of how it differs from the file */ told: string[] }

const MAJORS = ['G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯'], MINORS = ['E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'A♯'];
/** the key a signature of so many sharps (or flats, below 0) is */
export const keyOfSignature = (fifths: number, minor: boolean): Sheet['key'] => { const i = (fifths < -6 ? fifths + 12 : fifths) + 6, tonic = (minor ? MINORS : MAJORS)[i]; return tonic ? { tonic, kind: minor ? 'm' : '' } : null; };

type Chord = { c: TypedChord; grip: Frets | null; /** how many strings it was struck on */ n: number; slid?: boolean };
/** no chord: a rest, a symbol that says so, or something that cannot be read */
type Read = Chord | null;
const NONE = /^(n\.?\s?c\.?|no chord|tacet)$/i;

/** the symbol as this app reads it: as written, else without what a tab adds in brackets ("A5 (open)") */
export function readSymbol(s: string): TypedChord | null {
  const plain = s.trim().replace(/\s+/g, ''), tries = [plain, plain.replace(/\((?![b#♭♯\d]|add|no|omit|maj|sus)[^)]*\)$/i, '')];
  for (const t of tries) { const c = t ? chordOf(t) : null; if (c && !c.unnamed) return c; }
  return null;
}
/** the chord notes struck together spell: three different notes at least, or a root and its 5th (a power chord). Three or more the app has no name
 *  for are a chord all the same, called by its notes, the lowest first (D F♯ G E: a D shape with open strings ringing) */
export function readStruck(ms: number[], key: Key): TypedChord | null {
  const low = [...ms].sort((a, b) => a - b), pcs = [...new Set(low.map(m => mod(m, 12)))]; if (pcs.length < 2 || pcs.length > 6 || ms.length < 2) return null;
  if (pcs.length === 2 && ![5, 7].includes(mod(pcs[1] - pcs[0], 12))) return null;
  // (each note once, the lowest first, put on the strings by pitch alone: only which notes, and which is lowest, says the chord)
  let last = -Infinity; const g: Frets = Array(6).fill(null); pcs.forEach((p, i) => { let m = low.find(x => mod(x, 12) === p)!; while (m <= last) m += 12; last = m; g[i] = m - TUNING[i]; });
  const c = nameGrip(g, key).chord; if (c && !c.unnamed) return c;
  const own = pcs.length > 2 ? chordOf(notesIn(pcs, key).join(' ')) : null; return own && (!own.bass || pcOf(own.bass) === pcs[0]) ? own : null;
}

/** how far a part's strings stand above a guitar's, a capo counted in: the shift most of its strings share */
function shiftOf(p: Part): number {
  if (p.strings.length < 6) return p.up; const six = p.strings.slice(-6).map((m, i) => m - TUNING[i]), n = (d: number) => six.filter(x => x === d).length;
  return six.reduce((a, d) => (n(d) > n(a) ? d : a), six[5]);
}
/** the shape as it lies on a guitar in standard tuning; null: it does not */
function shapeOf(h: Hit, p: Part, shift: number): Frets | null {
  const g: Frets = Array(6).fill(null), over = p.strings.length - 6; if (over < 0) return null;
  for (const x of h.notes) { const s = (x.s ?? -1) - over, f = x.m - shift - TUNING[s]; if (!(s >= 0) || f < 0 || f > LAST_FRET || g[s] !== null) return null; g[s] = f; }
  return g;
}

/** under a chord's symbol, its notes one at a time on three strings side by side, each at one fret: the triad the Composer plays so, and writes so (F312) */
function triadIn(hits: Hit[], from: Hit, c: TypedChord, p: Part, shift: number): Frets | null {
  const next = Math.min(...hits.filter(h => h.symbol && h.at > from.at).map(h => h.at)), own = hits.filter(h => h.at >= from.at && h.at < next && h.notes.length), g: Frets = Array(6).fill(null); if (own.length < 3) return null;
  for (const h of own) { const x = h.notes.length === 1 ? shapeOf(h, p, shift) : null, s = x?.findIndex(f => f !== null) ?? -1; if (!x || s < 0 || g[s] !== null && g[s] !== x[s]) return null; g[s] = x[s]; }
  return threeOn(g) >= 0 && c.notes.length === 3 && plays(g, c) ? g : null;
}

interface Span { at: number; x: Chord | null }
/** the same shape on more strings: an upstroke first, then the whole of it */
const fuller = (g: Frets, than: Frets) => g.some((f, s) => f !== null && than[s] === null) && than.every((f, s) => f === null || f === g[s]);
/** each bar's chords in the file's order, and what could not be read */
function chordsIn(sheet: Sheet, p: Part): ReturnType<typeof readChords> { let r = readParts.get(p); if (!r) readParts.set(p, r = readChords(sheet, p)); return r; }
const readParts = new WeakMap<Part, ReturnType<typeof readChords>>();
function readChords(sheet: Sheet, p: Part) {
  // (what is struck again and again is named once: a song has hundreds of strokes and a few dozen shapes)
  const known = new Map<string, TypedChord | null>(), struck = (ms: number[]) => { const k = [...ms].sort((a, b) => a - b).join(); let c = known.get(k); if (c === undefined) known.set(k, c = readStruck(ms, key)); return c; };
  const shift = shiftOf(p), key: Key = shift || !sheet.key ? { tonic: 'C', kind: '' } : sheet.key, odd = new Set<string>(); let clusters = 0, silent = 0, marks = 0, loud = 0, off = false;
  for (const b of p.bars) { if (b.some(h => h.notes.length || h.symbol)) loud++; marks += b.filter(h => h.symbol && readSymbol(h.symbol)).length; }
  /** the part is written in chord symbols: each holds till the next. `strummed`: over chords that are played, where a bar of nothing is a
   *  rest; a silence inside a bar is the chord's own, as in a chopped rhythm */
  const symbols = marks > 0 && marks * 4 >= loud, strummed = p.bars.some(b => b.some(h => h.notes.length > 2)); let now: Read = null, from = -1;
  const bars = p.bars.map((hits, i): Span[] => {
    // (in a bar that is picked, two strings plucked together are no power chord)
    const few = hits.filter(h => h.notes.length === 1).length > hits.filter(h => h.notes.length > 1).length ? 3 : 2;
    let slidAt = -1; const out: Span[] = [], start = now, put = (at: number, y: Read) => { const x = y && slidAt === at ? { ...y, slid: true } : y; now = x; from = i; out.push({ at, x }); };
    for (const h of [...hits].sort((a, b) => a.at - b.at)) { slidAt = h.slid ? h.at : -1;
      const ms = h.notes.map(x => x.m - shift), g = h.notes.length > 1 ? shapeOf(h, p, shift) : null, fits = (c: TypedChord) => (g && plays(g, c) && inReach(g) && (fingersFor(g) || usualGrip(c)) ? g : null);
      if (h.symbol) {
        const c = readSymbol(h.symbol); if (c) {
          // (over a capo the symbol may name what sounds and not the shape: then it is the name that is taken)
          const real = h.notes.length > 2 ? h.notes.map(x => mod(x.m, 12)) : null, own = c.notes.map(pcOf); if (shift && real && real.every(x => own.includes(x)) && !ms.every(x => own.includes(mod(x, 12)))) off = true;
          put(h.at, { c, grip: fits(c) ?? triadIn(hits, h, c, p, shift), n: h.notes.length }); continue; }
        if (NONE.test(h.symbol.trim())) { put(h.at, null); continue; }
        const read = struck(ms); if (!read) odd.add(h.symbol.trim()); put(h.at, read ? { c: read, grip: fits(read), n: h.notes.length } : null); continue;
      }
      if (h.notes.length < few) continue;
      const cur: Read = now, own = cur?.c.notes.map(pcOf) ?? [], inside = !!cur && ms.every(m => own.includes(mod(m, 12)));
      if (cur && g && inside && fits(cur.c) && (cur.grip ? fuller(g, cur.grip) : symbols)) { cur.grip = g; cur.n = h.notes.length; if (from === i || symbols) continue; }
      if (symbols) continue;
      // (fewer of its strings, as an upstroke has: still that chord)
      if (cur && inside && h.notes.length < cur.n) { if (from < i && !out.length) put(h.at, cur); continue; }
      let c = struck(ms); if (c?.unnamed && !fits(c) && !usualGrip(c)) c = null; if (!c) { if (new Set(ms.map(m => mod(m, 12))).size > 2) { clusters++; put(h.at, null); } continue; }
      put(h.at, { c, grip: fits(c), n: h.notes.length });
    }
    // what stands at the start of the bar: with symbols the chord before holds on; else nothing till a chord is struck
    if (!out.length || out[0].at > 0) { const on = symbols && (hits.length || !strummed) ? start : null; out.unshift({ at: 0, x: on }); if (!symbols && out.length === 1) { now = null; if (hits.some(h => h.notes.length)) silent++; } }
    return out;
  });
  return { bars, shift, odd, clusters, silent, off, symbols };
}
/** how many chords a part gives: which one a song is taken from first, and which are worth offering */
export const chordCount = (sheet: Sheet, i: number) => { const all = chordsIn(sheet, sheet.parts[i]).bars.flat(); return all.filter((s, k) => s.x && s.x.c.name !== all[k - 1]?.x?.c.name).length; };

/** the bars in the order they are played, a plain repeat kept as one; with endings, or one inside another, written out */
export function runs(bars: SheetBar[]): { bars: number[]; times: number }[] {
  const out: { bars: number[]; times: number }[] = [], add = (b: number[], times = 1) => { if (b.length) out.push({ bars: b, times }); }; let i = 0, loose: number[] = [];
  const flush = () => { add(loose); loose = []; };
  while (i < bars.length) {
    // a repeat: from here to the bar that turns back, and the endings after it that belong to it
    let z = i; while (z < bars.length && bars[z].times < 2 && !(z > i && bars[z].open)) z++;
    if (z >= bars.length || bars[z].times < 2) { while (i < z) loose.push(i++); continue; }
    while (z + 1 < bars.length && bars[z].on.length && bars[z + 1].on.length && !bars[z + 1].open) z++;
    const part = Array.from({ length: z - i + 1 }, (_, k) => i + k), ends = part.some(k => bars[k].on.length), rounds = Math.max(...part.flatMap(k => [bars[k].on.length ? 0 : bars[k].times, ...bars[k].on]));
    flush(); if (!ends && part.filter(k => bars[k].times > 1).length === 1) add(part, Math.min(TIMES, bars[z].times));
    else for (let r = 1; r <= Math.min(TIMES, rounds); r++) add(part.filter(k => !bars[k].on.length || bars[k].on.includes(r)));
    i = z + 1;
  }
  flush(); return out;
}

const said = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`, half = (x: number) => Math.round(x * 2) / 2;
export function songFrom(sheet: Sheet, i: number): Taken {
  const p = sheet.parts[i], { bars, shift, odd, clusters, silent, off, symbols } = chordsIn(sheet, p), told: string[] = [];
  // ---- the count: a bar of the file is a bar here, each with its own beats (F296); three eighths to a beat are a shuffle's, so 12/8 is four beats
  // and 6/8 two. Where a bar is no whole number of beats, 7/8, they are counted evenly
  const much = new Map<string, number>(); for (const b of sheet.bars) much.set(b.time.join('/'), (much.get(b.time.join('/')) ?? 0) + b.len);
  const main = [...much].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '4/4', [num, den] = main.split('/').map(Number), dotted = den >= 8 && num % 3 === 0 && num > 3, small = main === '3/8';
  const by = dotted ? den / 12 : small ? 2 : 1, beats = num * 4 / den * by, order = runs(sheet.bars), lens = order.flatMap(r => r.bars.map(b => Math.round(sheet.bars[b].len * by * 100) / 100)), exact = isMeter(beats) && lens.every(isMeter), meter = exact ? beats : beats === 3 || beats === 6 ? 3 : 4, bs = exact ? barsBy(lens.length ? lens : [meter]) : evenly(meter);
  if (dotted) told.push(`${main} is written here as ${meter}/4 with a shuffle: the same beats, each in three`); else if (small) told.push('3/8 is written here as 3/4: the same three beats');
  if (!exact) told.push(isMeter(beats) || Number.isInteger(meter / beats) ? 'some of its bars are not a whole number of beats: every chord keeps its length, and the bars are counted evenly here' : `it is in ${main}: every chord keeps its length, but the Composer’s bars are of ${meter}`);
  // ---- the time line, in half beats
  // (what is struck, by the Composer's own bars: the file's may be longer, 8/4, or stand across them after a bar of 2/4, F285)
  const slots: Slot[] = [], struck: Hit[][] = [], held = new Map<number, string>(), turns: { a: number; key: Sheet['key'] }[] = []; let t = 0, fast = 0;
  for (const run of order) {
    const spans: { name: string | null; grip: Frets | null; slid?: boolean; at: number; to: number }[] = [], t0 = half(t);
    for (const b of run.bars) { const own = bars[b] ?? [{ at: 0, x: null } as Span], len = sheet.bars[b].len; turns.push({ a: t, key: sheet.bars[b].key ?? null });
      for (const h of p.bars[b] ?? []) if (h.at < len - 1e-6) { const at = t + h.at * by, k = bs.at(at + 1e-6); struck[k.i] = [...(struck[k.i] ?? []), { ...h, at: at - k.a }]; }
      own.forEach(({ at: a0, x }, k) => { const s = { at: a0, name: x?.c.name ?? null, grip: x?.grip ?? null, slid: x?.slid }, at = half(t + s.at * by), to = half(t + (own[k + 1]?.at ?? len) * by); if (to <= at) { if (s.name && (own[k + 1]?.at ?? len) > s.at) fast++; return; }
        const last = spans[spans.length - 1]; if (last && last.name === s.name && (s.name === null || String(last.grip) === String(s.grip) || !s.grip)) last.to = to; else spans.push({ ...s, at, to }); });
      t += len * by; }
    const rep: Repeat | undefined = run.times > 1 ? { n: run.times } : undefined, end = half(t);
    // a chord held over a barline is one in each bar, as it is counted; one that comes in just before the bar is held into it. Not where the
    // file ties it over, or has a melody over it: struck once, it rings on, from the last stroke before
    const quiet = (k: number) => !!struck[k]?.some(h => h.notes.length > 1 || !symbols && h.notes.length) && !struck[k].some(h => h.strike && h.strike.n > 1), lastIn = (a: number, z: number) => { let at = -1; for (let k = bs.at(a); k.a < z; k = bs.nth(k.i + 1)) for (const h of struck[k.i] ?? []) { const x = half(k.a + h.at); if (h.strike && h.strike.n > 1 && x >= a && x < z) at = Math.max(at, x); } return at; };
    spans.forEach(s => { let tied = false; for (let a = s.at; a < s.to && slots.length <= MOST;) { const k = bs.at(a), next = bs.nth(k.i + 1), line = next.a; let z = Math.min(s.to, line - a < 1 && s.name ? line + next.len : line), on = z;
      if (s.name) while (on < s.to && onBar(bs, on) && bs.at(on).len === barFor(bs, a, z - a).len && quiet(bs.at(on).i)) on = Math.min(s.to, on + bs.at(on).len);
      const from = on > z ? lastIn(a, z) : -1; if (from === a) { z = Math.min(on, a + LONGEST); held.set(slots.length, 'once'); } else if (from > a) z = from;
      const own = barFor(bs, a, z - a).len; slots.push({ name: s.name, beats: z - a, ...(own !== meter ? { meter: own } : {}), ...(s.grip ? { grip: s.grip, ...(s.slid && a === s.at ? { slid: true as const } : {}) } : {}), ...(rep ? { rep } : {}) });
      // (tied over into a bar of another length: a piece of its own there, not struck)
      if (tied) held.set(slots.length - 1, ownId('-'.repeat(2 * own), own)); tied = !!s.name && z < s.to && onBar(bs, z) && quiet(bs.at(z).i); a = z; } });
    if (rep && t0 === end) continue;
  }
  while (slots.length && !slots[slots.length - 1].name && !slots[slots.length - 1].rep) slots.pop();
  if (slots.length > MOST) { slots.length = MOST; told.push(`it is longer than the Composer holds: its first ${MOST} chords are here`); }
  const st = strumsOf(slots, new Map(Array.from({ length: t ? bs.at(t - 1e-6).i + 1 : 0 }, (_, k): [number, Strum | 'none' | null] => [k, readBar(struck[k] ?? [], dotted, bs.nth(k).len)])), bs, new Map([...held].map(([i, id]) => [slots[i], id])));
  // ---- what is not as in the file
  if (st.strum && st.left) told.push(`${said(st.left, 'bar')} not strummed, or in triplets, ${st.left === 1 ? 'has' : 'have'} the song’s main strum`);
  if (off) { for (const s of st.slots) { delete s.grip; delete s.slid; } told.push('the chords are named as they sound, not by the shapes'); }
  // (a capo comes along, and so does a guitar tuned down: F334; what is left is one tuned higher, or a capo on one tuned down)
  const down = (p.capo < 0 ? p.capo : !p.capo && !p.up && p.strings.length > 5 && shift < 0 ? shift : 0), capo = off ? 0 : p.capo > 0 && p.capo <= CAPO_MOST ? p.capo : down >= -DOWN_MOST ? down : 0, away = off ? 0 : shift - capo; if (capo > 0) told.push(`it has a capo at fret ${capo}, and so has the guitar here`); else if (capo) told.push(`its guitar is tuned down ${stepsOf(-capo)}, and so is the guitar here`);
  if (away) { const n = Math.abs(away), by = n === 1 ? 'a half step' : n === 2 ? 'a whole step' : `${n} half steps`;      // (the shapes are what is read, so the app sounds them in standard tuning)
    told.push(`${p.capo > capo ? `it has a capo at fret ${p.capo}` : p.up && p.strings.length < 6 ? 'it is written for a transposing instrument' : p.strings.every((m, k) => m - TUNING[k - (p.strings.length - 6)] === shift) ? `its guitar is tuned ${by} ${away > 0 ? 'up' : 'down'}` : 'its guitar is tuned away from standard'}: the shapes are the same here, and sound ${by} ${away > 0 ? 'lower' : 'higher'}`); }
  if (silent) told.push(`${said(silent, 'bar')} picked, not strummed, ${silent === 1 ? 'is a rest' : 'are rests'} here`);
  if (clusters) told.push(`notes struck together that no one shape plays, ${clusters === 1 ? 'once' : `${clusters} times`}: a rest`);
  if (odd.size) told.push(`not read: ${[...odd].slice(0, 4).join(', ')}${odd.size > 4 ? ' …' : ''}`);
  if (fast) told.push(`${said(fast, 'chord')} shorter than half a beat left out`);
  if (sheet.paces) told.push('its tempo changes on the way: here it keeps the first');
  if (sheet.jumps) told.push('its jumps (D.C., D.S., coda) are not followed');
  // (a chord that comes in just before the bar belongs to it)
  let u = 0; const written: Stretch[] = []; let clear = true; st.slots.forEach((s, i) => { const at = u + Math.min(s.beats, 1) - 1e-3, k = turns.filter(x => x.a <= at).pop()?.key, last = written[written.length - 1]; u += s.beats; if (!k) clear = false; else if (last?.key === k.tonic + k.kind) last.to = i; else written.push({ from: i, to: i, key: k.tonic + k.kind }); });
  const bpm = sheet.bpm ? Math.round(sheet.bpm * by) : 0;
  return { capo, keyUp: capo && !p.up ? capo : 0, slots: st.slots, written: clear && written.length > 1 ? written : null, strum: st.strum, meter, bpm: bpm ? Math.max(BPM[0], Math.min(BPM[1], bpm)) : 0, shuffle: sheet.shuffle || dotted, told };
}
