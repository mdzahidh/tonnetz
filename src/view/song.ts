// The Composer's timeline (DO-6, COMP-4): chords and rests one after another, each so many beats long, each chord with the
// shape it is played in. Pure: what an edit does, how it is written into an address and read back, and how it moves to
// another key. An edit takes the timeline and gives a new one, so undo is the one before.
import { mod } from '../core/cd';
import { chordOf } from './chordRead';
import type { TypedChord } from './chordText';
import { everyGrip, type Frets } from './grips';
import { pcOf, plainName, pretty, spellUp } from './theory';
import { fingersFor, LAST_FRET, partsOf, TUNING, voicings } from './voicings';

/** a chord (its name, and the shape chosen for it, if one was) or a rest, and its length */
export interface Slot { name: string | null; beats: number; grip?: Frets }
export interface Song { slots: Slot[]; at: number }
/** as many slots as a timeline holds, the longest one, and the tempos a player counts at */
export const MOST = 96, LONGEST = 16, BPM: [number, number] = [30, 300];

// ---------------------------------------------------------------- shapes
export const gripText = (g: Frets) => { const xs = g.map(f => (f === null ? 'x' : String(f))); return xs.some(x => x.length > 1) ? xs.join('-') : xs.join(''); };
export const readGrip = (s: string): Frets | null => {
  const xs = s.includes('-') ? s.split('-') : [...s];
  return xs.length === 6 && xs.every(x => x === 'x' || /^\d{1,2}$/.test(x) && Number(x) <= LAST_FRET) ? xs.map(x => (x === 'x' ? null : Number(x))) : null;
};
export const pitches = (g: Frets) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
/** does the shape play the chord: only its notes, three strings or more, its lowest note in the bass */
export function plays(g: Frets, c: TypedChord): boolean {
  const ps = pitches(g), pcs = c.notes.map(pcOf);
  return ps.length > 2 && ps.every(p => pcs.includes(mod(p, 12))) && mod(ps[0], 12) === pcOf(c.bass ?? c.root);
}
const usual = new Map<string, Frets | null>();
let taughtOnes: Frets[] | null = null;
/** the shape a chord gets when none was chosen: the taught grip nearest the nut that holds every note it needs, the fuller
 *  of two, else the first shape a hand can hold. It hangs on the chord alone, never on the key or the box on show, so a
 *  progression sounds the same wherever it is opened */
export function usualGrip(c: TypedChord): Frets | null {
  if (!usual.has(c.name)) {
    const p = partsOf(c), need = p.pcs.filter(x => !p.optional.includes(x)), whole = (g: Frets) => { const ps = pitches(g).map(x => mod(x, 12)); return need.every(x => ps.includes(x)); };
    const at = (g: Frets) => Math.min(...g.map(f => (f === null ? 99 : f))), strings = (g: Frets) => g.filter(f => f !== null).length;
    const known = (taughtOnes ??= everyGrip()).filter(g => plays(g, c) && whole(g)).sort((a, b) => at(a) - at(b) || strings(b) - strings(a));
    const other = () => voicings(p.pcs, p.bass, p.optional).filter(v => plays(v.frets, c) && fingersFor(v.frets)).sort((a, b) => a.pos - b.pos)[0]?.frets;
    usual.set(c.name, known[0] ?? other() ?? null);
  }
  return usual.get(c.name)!;
}
export const gripOf = (s: Slot): Frets | null => { const c = s.name ? chordOf(s.name) : null; return c && (s.grip && plays(s.grip, c) ? s.grip : usualGrip(c)); };

// ---------------------------------------------------------------- the address
const plain = (n: string) => n.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/°/g, 'dim');
/** in an address: each slot its name in plain letters ("r" a rest), its beats where they are not a whole bar, its shape
 *  where one was chosen: "Dm7.2_G7.2_Cmaj7_r.2.". A row of names alone, as links before the Composer had it, reads as a
 *  bar each. Read back, a shape no hand can hold is not taken: the chord gets its usual one */
export const writeSong = (slots: Slot[], meter: number) => slots.map(s => [s.name ? plain(s.name) : 'r', ...(s.beats !== meter || s.grip ? [s.beats] : []), ...(s.name && s.grip ? [gripText(s.grip)] : [])].join('.')).join('_');
export const readSong = (text: string, meter: number): Slot[] => text.split('_').slice(0, MOST).flatMap((x): Slot[] => {
  const [n, b, g] = x.split('.'), beats = b === undefined ? meter : Math.round(Number(b));
  if (!(beats >= 1 && beats <= LONGEST)) return [];
  if (n === 'r') return [{ name: null, beats }];
  const c = chordOf(n.replace('dim', '°')), grip = c && g ? readGrip(g) : null;
  return c ? [{ name: c.name, beats, ...(grip && plays(grip, c) && fingersFor(grip) ? { grip } : {}) }] : [];
});

// ---------------------------------------------------------------- where things are
export const startOf = (slots: Slot[], i: number) => slots.slice(0, i).reduce((s, x) => s + x.beats, 0);
export const lengthOf = (slots: Slot[]) => startOf(slots, slots.length);
/** the slot sounding at a beat; past the end, the last */
export const slotAt = (slots: Slot[], beat: number) => { let t = 0; const i = slots.findIndex(s => beat < (t += s.beats)); return i < 0 ? slots.length - 1 : i; };

// ---------------------------------------------------------------- the edits
const keep = (slots: Slot[], at: number): Song => { const s = slots.slice(0, MOST); return { slots: s, at: s.length ? Math.max(0, Math.min(at, s.length - 1)) : -1 }; };
/** put in after the slot chosen; the first chord goes into a rest chosen, for as long as the rest was */
export function put({ slots, at }: Song, add: Slot[]): Song {
  if (!add.length) return { slots, at };
  const here = slots[at], fill = !!here && !here.name && !!add[0].name;
  if (fill) return keep([...slots.slice(0, at), { ...add[0], beats: here.beats }, ...add.slice(1), ...slots.slice(at + 1)], at + add.length - 1);
  return keep([...slots.slice(0, at + 1), ...add, ...slots.slice(at + 1)], at + add.length);
}
/** put in where the marker is (F159): into a rest there; else before the chord it stands in, or after it from its half on */
export function putAt(song: Song, add: Slot[], beat: number): Song {
  const { slots } = song;
  if (!add.length || !slots.length) return put(song, add);
  const i = slotAt(slots, beat), here = slots[i], past = beat >= lengthOf(slots);
  if (!past && !here.name && add[0].name) return put({ slots, at: i }, add);
  const gap = past || beat - startOf(slots, i) >= here.beats / 2 ? i + 1 : i;
  return keep([...slots.slice(0, gap), ...add, ...slots.slice(gap)], gap + add.length - 1);
}
/** a chord taken out, its time kept: a rest, and what follows keeps its beat */
export const clear = ({ slots, at }: Song): Song => keep(slots.map((s, i) => (i === at ? { name: null, beats: s.beats } : s)), at);
/** taken out with its time: what follows closes the gap */
export const remove = ({ slots, at }: Song): Song => keep(slots.filter((_, i) => i !== at), at);
/** the slot chosen, given another chord or shape, for the same time */
export const change = ({ slots, at }: Song, to: Partial<Slot>): Song => keep(slots.map((s, i) => (i === at ? { ...s, ...to } : s)), at);
/** longer takes its beats from what follows, shorter leaves a rest, so every later chord keeps its beat; at the end the
 *  timeline itself grows or shrinks */
export function setLength({ slots, at }: Song, to: number): Song {
  const here = slots[at], beats = Math.max(1, Math.min(LONGEST, Math.round(to)));
  if (!here || beats === here.beats) return { slots, at };
  const after = slots.slice(at + 1);
  let more = beats - here.beats;
  while (more > 0 && after.length) { const take = Math.min(more, after[0].beats); more -= take; if (take === after[0].beats) after.shift(); else after[0] = { ...after[0], beats: after[0].beats - take }; }
  if (more < 0 && after.length) { if (after[0].name || after[0].beats - more > LONGEST) after.unshift({ name: null, beats: -more }); else after[0] = { ...after[0], beats: after[0].beats - more }; }
  return keep([...slots.slice(0, at), { ...here, beats }, ...after], at);
}
/** moved between two others: `gap` counts the places between slots, 0 before the first */
export function moveTo({ slots, at }: Song, gap: number): Song {
  if (gap === at || gap === at + 1 || !slots[at]) return { slots, at };
  const rest = slots.filter((_, i) => i !== at), to = gap > at ? gap - 1 : gap;
  return keep([...rest.slice(0, to), slots[at], ...rest.slice(to)], to);
}
/** moved onto a rest: it fills the rest's time and leaves one behind */
export function moveInto({ slots, at }: Song, rest: number): Song {
  const s = slots[at];
  if (!s?.name || !slots[rest] || slots[rest].name) return { slots, at };
  return keep(slots.map((x, i) => (i === rest ? { ...s, beats: x.beats } : i === at ? { name: null, beats: x.beats } : x)), rest);
}

// ---------------------------------------------------------------- another key
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/, LET = 'CDEFGAB';
/** names in another key: each root and bass keeps its place above home, letter and fret; as players write it where that
 *  would take a double sharp or flat */
export function moveNames(names: string[], from: string, to: string): string[] {
  const at = (n: string) => { const r = pretty(spellUp(to, mod(LET.indexOf(n[0]) - LET.indexOf(from[0]), 7), mod(pcOf(n) - pcOf(from), 12))); return DOUBLE.test(r) ? pretty(plainName(r)) : r; };
  return names.map(n => n.replace(/^[A-G][♯♭]?/, at).replace(/(?<=\/)[A-G][♯♭]?$/, at));
}
/** the timeline in another key. A shape chosen moves along the neck where a hand can move it: with no open string, and
 *  still on the frets; else the chord takes its usual shape there */
export function moveSong(slots: Slot[], from: string, to: string): Slot[] {
  const up = mod(pcOf(to) - pcOf(from), 12);
  return slots.map(s => {
    if (!s.name) return s;
    const name = moveNames([s.name], from, to)[0], fretted = s.grip?.filter((f): f is number => f !== null) ?? [], low = Math.min(...fretted), high = Math.max(...fretted);
    const by = !fretted.length || low === 0 ? null : [up, up - 12].filter(d => low + d >= 1 && high + d <= 15).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    return { name, beats: s.beats, ...(by !== null && by !== undefined ? { grip: s.grip!.map(f => (f === null ? null : f + by)) } : {}) };
  });
}
