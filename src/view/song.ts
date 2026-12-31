// The Composer's timeline (DO-6, COMP-4): chords and rests one after another, each so many beats long, each chord with the
// shape it is played in. Pure: what an edit does, how it is written into an address and read back, and how it moves to
// another key. An edit takes the timeline and gives a new one, so undo is the one before.
import { mod } from '../core/cd';
import { chordOf } from './chordRead';
import { TWIN, type TypedChord } from './chordText';
import { everyGrip, type Frets } from './grips';
import { pcOf, plainName, pretty, spellUp } from './theory';
import { inReach } from './myFingers';
import { barsBy, evenly, isMeter, onBar, type Bars } from './bars';
import { isSilent, isStrum, patternOf, swings } from './strum';
import { boxes, boxShapes, fingersFor, LAST_FRET, openShape, partsOf, threeOn, TUNING, voicings, type Box, type Voicing } from './voicings';

/** a passage played `n` times before what follows (F162); its slots share this very object */
export interface Repeat { n: number }
/** a chord (its name, and the shape chosen for it, if one was) or a rest, its length, and the repeat it stands in */
export interface Slot { name: string | null; beats: number; grip?: Frets; rep?: Repeat; /** the strum it is played with, where it is not the song's (F276); rests have it too, so that a passage stays whole */ strum?: string; /** the key it is in, "B♭" or "Gm", in a song that changes key (F286): then every slot has one, else none */ key?: string; /** come to by sliding the hand from the chord before, its strings still ringing, not struck (F295) */ slid?: true; /** the beats of the bars that begin in it, where they are not the song's (F296) */ meter?: number }
export interface Song { slots: Slot[]; at: number }
/** the shortest a chord is, and what lengths are counted in: half a beat, so that a chord can come in on the "and" (F269) */
export const HALF = 0.5;
const halves = (n: number) => Math.round(n / HALF) * HALF;
/** a length as it is said: 4 beats, 1 beat, ½ beat, 3½ beats */
export const beatsSaid = (n: number) => `${Math.floor(n) || ''}${n % 1 ? '½' : ''} beat${n > 1 ? 's' : ''}`;
/** as many slots as a timeline holds (five minutes at 180 a minute is 225 bars), the longest one, the most times a passage
 *  is played, and the tempos a player counts at */
export const MOST = 480, LONGEST = 16, TIMES = 32, BPM: [number, number] = [30, 300];

// ---------------------------------------------------------------- shapes
export const gripText = (g: Frets) => { const xs = g.map(f => (f === null ? 'x' : String(f))); return xs.some(x => x.length > 1) ? xs.join('-') : xs.join(''); };
export const readGrip = (s: string): Frets | null => {
  const xs = s.includes('-') ? s.split('-') : [...s];
  return xs.length === 6 && xs.every(x => x === 'x' || /^\d{1,2}$/.test(x) && Number(x) <= LAST_FRET) ? xs.map(x => (x === 'x' ? null : Number(x))) : null;
};
export const pitches = (g: Frets) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
/** does the shape play the chord: only its notes, three strings or more (a power chord: two), its lowest note in the bass */
export function plays(g: Frets, c: TypedChord): boolean {
  const ps = pitches(g), pcs = c.notes.map(pcOf);
  return ps.length > (new Set(pcs).size > 2 ? 2 : 1) && ps.every(p => pcs.includes(mod(p, 12))) && mod(ps[0], 12) === pcOf(c.bass ?? c.root);
}
const usual = new Map<string, Frets | null>();
let taughtOnes: Frets[] | null = null, windows: Box[] | null = null;
/** every box of every key, once: wherever the neck can draw a shape of a chord, whatever the key on show */
const everyBox = () => windows ??= [...new Map([...Array(12).keys()].flatMap(k => boxes(k, false)).flatMap(b => [b, ...(b.again ? [b.again] : [])]).map(b => [`${b.lo} ${b.hi}`, { shape: '', lo: b.lo, hi: b.hi }])).values()].sort((x, y) => x.lo - y.lo);
/** the shape a chord gets when none was chosen: the taught grip nearest the nut that holds every note it needs, the fuller of two; else the
 *  lowest a hand can hold on four strings or more, so that its bass is a bass (E7/G♯ is not xxx130); where that is far up the neck, or there
 *  is none, one with open strings, or any the neck offers in any key's boxes: a chord the neck can draw is one the Composer has a shape for
 *  (F312). It hangs on the chord alone, never on the key or the box on show, so a progression sounds the same wherever it is opened */
export function usualGrip(c: TypedChord): Frets | null {
  if (!usual.has(c.name)) {
    const p = partsOf(c), need = p.pcs.filter(x => !p.optional.includes(x)), whole = (g: Frets) => { const ps = pitches(g).map(x => mod(x, 12)); return need.every(x => ps.includes(x)); };
    const at = (g: Frets) => Math.min(...g.map(f => (f === null ? 99 : f))), strings = (g: Frets) => g.filter(f => f !== null).length;
    const known = (taughtOnes ??= everyGrip()).filter(g => plays(g, c) && whole(g)).sort((a, b) => at(a) - at(b) || strings(b) - strings(a));
    const other = () => {
      const can = (v: Voicing) => plays(v.frets, c) && !!fingersFor(v.frets), full = (v: Voicing) => v.midi.length > 3, low = (a: Voicing, b: Voicing) => a.pos - b.pos || b.midi.length - a.midi.length || a.fingers - b.fingers;
      const any = voicings(p.pcs, p.bass, p.optional).filter(can).sort((a, b) => a.pos - b.pos), first = any.find(full); if (first && first.pos < 8) return first.frets;
      const seventh = c.formula.some(f => /^[♭𝄫]?7$/.test(f)), open = everyBox().flatMap(b => openShape(p, b, seventh) ?? []).filter(can).sort(low)[0], shapes = everyBox().flatMap(b => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true)).filter(can).sort(low);
      return (open ?? first ?? shapes.find(full) ?? any[0] ?? shapes[0])?.frets;
    };
    usual.set(c.name, known[0] ?? other() ?? null);
  }
  return usual.get(c.name)!;
}
export const gripOf = (s: Slot): Frets | null => { const c = s.name ? chordOf(s.name) : null; return c && (s.grip && plays(s.grip, c) ? s.grip : usualGrip(c)); };

/** a chord no hand holds whole (Cm11/G, all six notes) laid on the strings all the same: its bass lowest, every other note once, each string
 *  above the last, in as few frets as there are; of seven notes the 5th is left out */
const laid = new Map<string, Frets | null>();
function laidOn(c: TypedChord): Frets | null {
  if (!laid.has(c.name)) laid.set(c.name, (() => {
    const bass = pcOf(c.bass ?? c.root), fifth = c.formula.indexOf('5'), all = [...new Set(c.notes.map(pcOf))], pcs = all.length > 6 ? all.filter(p => p === bass || p !== pcOf(c.notes[fifth] ?? '')).slice(0, 6) : all, out: Frets = Array(6).fill(null);
    const lay = (s: number, left: number[], last: number, lo: number, hi: number): boolean => { if (!left.length) return true; if (6 - s < left.length) return false;
      for (let f = lo; f <= hi; f++) { const m = TUNING[s] + f, p = mod(m, 12); if (m <= last || !left.includes(p) || last < 0 && p !== bass) continue; out[s] = f; if (lay(s + 1, left.filter(x => x !== p), m, lo, hi)) return true; out[s] = null; } return false; };
    for (let w = 3; w <= 12; w++) for (let lo = 0; lo <= 9; lo++) for (let s = 0; s <= 6 - pcs.length; s++) if (lay(s, pcs, -1, lo, lo + w)) return out;
    return null; })());
  return laid.get(c.name)!;
}
/** where a page writes its notes: its shape; for a chord that has none, as it is laid on the strings (F312) */
export const writtenOn = (s: Slot): Frets | null => { const c = s.name ? chordOf(s.name) : null; return gripOf(s) ?? (c && laidOn(c)); };
/** what a slot sounds: the notes a page of it has. So no chord stands in a song and is not heard (F311), and a file of it is what was heard */
export const heardAs = (s: Slot): number[] | null => { const g = writtenOn(s); return g && pitches(g); };

/** a triad: three notes on three strings side by side, as the neck's Triads puts them in; marked so, and played a note at a time (F211). Only
 *  one the user chose: a chord whose usual shape is on three strings is strummed like its neighbors (F312, G12) */
export const isTriad = (s: Slot): boolean => { const g = s.grip ? gripOf(s) : null; return !!g && threeOn(g) >= 0 && new Set(pitches(g).map(m => mod(m, 12))).size === 3 && chordOf(s.name!)?.notes.length === 3; };

/** how many frets the hand slides from one shape to another: every fretted string by as many, the open ones ringing on; 0: no slide. `some`: the
 *  first may be on fewer strings, as an upstroke has it */
export function slideOf(a: (number | null)[], b: (number | null)[], some = false): number {
  let by = 0, n = 0; for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? null, y = b[i] ?? null; if (x === null && (y === null || some)) continue; if (x === null || y === null) return 0; if (x === y && !x) continue; if (!x || !y || by && y - x !== by) return 0; by = y - x; if (!by) return 0; n++; }
  return n > 1 ? by : 0;
}
/** is this chord slid into, where it stands: the chord before is one its shape can be slid from; else it is struck like any other */
export const slidBy = (slots: Slot[], i: number): number => { const s = slots[i], p = slots[i - 1]; if (!s?.slid || !p?.name) return 0; const a = gripOf(p), b = gripOf(s); return a && b ? slideOf(a, b) : 0; };

/** held on from the slot before, not struck again: a chord tied over a barline into bars of another length (F296). Only the same chord in the same shape is */
export const holdsOn = (slots: Slot[], i: number): boolean => { const s = slots[i], p = slots[i - 1]; return !!s?.name && !!p?.name && isSilent(s.strum) && p.name === s.name && gripOf(p)?.join() === gripOf(s)?.join(); };
/** after an edit: a chord that was held on from one that is there no more is struck, once, as it comes in; else it would stand there and never sound */
export const cutLoose = (slots: Slot[]): Slot[] => (slots.some((s, i) => s.name && isSilent(s.strum) && !holdsOn(slots, i)) ? slots.map((s, i) => (s.name && isSilent(s.strum) && !holdsOn(slots, i) ? { ...s, strum: 'once' } : s)) : slots);

// ---------------------------------------------------------------- the address
const lengthText = (n: number) => `${Math.floor(n)}${n % 1 ? 'h' : ''}`;
const plain = (n: string) => n.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/°/g, 'dim');
/** in an address: each slot its name in plain letters ("r" a rest), its beats where they are not a whole bar, its shape
 *  where one was chosen: "Dm7.2_G7.2_Cmaj7_r.2.". A row of names alone, as links before the Composer had it, reads as a
 *  bar each. "3h" is three beats and a half. A passage repeated stands between "x3" (played three times) and "end". From "s.eighths" to "s" stands a passage with a strum of its own ("s.D-DU-UDU"). "k.Gm": from here the key is G minor. "sl" after a shape: slid into. "m.6": from here bars of six beats, to "m", the song's own. Read back, a shape that does not play its chord, or that no hand reaches across, is not taken: the chord gets its usual one */
export const writeSong = (slots: Slot[], meter: number) => slots.map((s, i) => (s.meter !== slots[i - 1]?.meter ? `m${s.meter ? `.${s.meter}` : ''}_` : '') + (s.key !== slots[i - 1]?.key ? `k${s.key ? `.${plain(s.key)}` : ''}_` : '') + (s.strum !== slots[i - 1]?.strum ? `s${s.strum ? `.${s.strum}` : ''}_` : '') + (s.rep && slots[i - 1]?.rep !== s.rep ? `x${s.rep.n}_` : '') + [s.name ? plain(s.name) : 'r', ...(s.beats !== meter || s.grip ? [lengthText(s.beats)] : []), ...(s.name && s.grip ? [gripText(s.grip), ...(s.slid ? ['sl'] : [])] : [])].join('.') + (s.rep && slots[i + 1]?.rep !== s.rep ? '_end' : '')).join('_');
export const readSong = (text: string, meter: number): Slot[] => { let rep: Repeat | undefined, strum = '', key = '', own = 0; const on = () => ({ ...(own ? { meter: own } : {}), ...(rep ? { rep } : {}), ...(strum ? { strum } : {}), ...(key ? { key } : {}) }); return text.split('_').flatMap((x): Slot[] => {
  const times = /^x(\d+)$/.exec(x); if (times) { const n = Number(times[1]); rep = n >= 2 && n <= TIMES ? { n } : undefined; return []; }
  if (x === 'end') { rep = undefined; return []; }
  const [n, b, g, sl] = x.split('.'), beats = b === undefined ? meter : Math.round(Number(b.replace(/h$/, ''))) + (/^\d+h$/.test(b) ? HALF : 0);
  if (n === 's') { strum = isStrum(b) ? b : ''; return []; }
  if (n === 'm') { own = isMeter(Number(b)) && Number(b) !== meter ? Number(b) : 0; return []; }
  if (n === 'k') { const k = b ? keyIn(b) : null; key = k ? k.tonic + k.kind : ''; return []; }
  if (!(beats >= HALF && beats <= LONGEST)) return [];
  if (n === 'r') return [{ name: null, beats, ...on() }];
  const c = chordOf(n.replace('dim', '°')), grip = c && g ? readGrip(g) : null;
  return c ? [{ name: c.name, beats, ...(grip && plays(grip, c) && inReach(grip) ? { grip, ...(sl === 'sl' ? { slid: true as const } : {}) } : {}), ...on() }] : [];
}).slice(0, MOST); };

// ---------------------------------------------------------------- where things are
export const startOf = (slots: Slot[], i: number) => slots.slice(0, i).reduce((s, x) => s + x.beats, 0);
export const lengthOf = (slots: Slot[]) => startOf(slots, slots.length);
/** the slot sounding at a beat; past the end, the last */
export const slotAt = (slots: Slot[], beat: number) => { let t = 0; const i = slots.findIndex(s => beat < (t += s.beats)); return i < 0 ? slots.length - 1 : i; };

/** the bars it is counted in: each as long as the slot it begins in says, else as the song's meter (so a chord that comes in before a barline
 *  brings the new bar's count with it) */
export function barsOf(slots: Slot[], meter: number): Bars {
  if (!slots.some(s => s.meter)) return evenly(meter);
  const lens: number[] = []; let i = 0, end = slots[0].beats, b = 0; const all = lengthOf(slots); while (b < all - 1e-6) { while (end <= b + 1e-6) end += slots[++i].beats; const n = slots[i].meter ?? meter; lens.push(n); b += n; }
  return barsBy(lens);
}
/** the stretch in one meter a slot stands in, from a slot to a slot */
export const meterRun = (slots: Slot[], i: number): [number, number] => { let a = i, z = i; while (slots[a - 1] && slots[a - 1].meter === slots[i].meter) a--; while (slots[z + 1] && slots[z + 1].meter === slots[i].meter) z++; return [a, z]; };
/** bars of `n` beats from slot `a` to slot `z`, in a song counted in `main` */
export const meterSpan = (song: Song, a: number, z: number, n: number, main: number): Song => ({ ...song, slots: song.slots.map((s, i) => { if (i < a || i > z) return s; const { meter: _, ...bare } = s; return n === main ? bare : { ...bare, meter: n }; }) });

/** the timeline as it is played, repeats written out: each slot, the beat it sounds at and the beat it stands at, and which
 *  time round it is, from 1 */
export interface Pass { i: number; at: number; start: number; round: number }
export function passes(slots: Slot[]): Pass[] {
  const out: Pass[] = []; let at = 0, start = 0;
  for (let i = 0; i < slots.length;) {
    let j = i + 1; const rep = slots[i].rep; while (rep && slots[j]?.rep === rep) j++;
    for (let round = 1; round <= (rep?.n ?? 1); round++) { let s = start; for (let k = i; k < j; k++) { out.push({ i: k, at, start: s, round }); at += slots[k].beats; s += slots[k].beats; } }
    start += lengthOf(slots.slice(i, j)); i = j;
  }
  return out;
}
/** the same for a passage alone, from slot `a` to slot `z` (F243), its first beat at 0: a repeat wholly in it is played out, a part of one once */
export function passesOf(slots: Slot[], a: number, z: number): Pass[] {
  const part = slots.slice(a, z + 1).map(s => { if (!s.rep) return s; const [x, y] = repeatAt(slots, s.rep); if (x >= a && y <= z) return s; const { rep: _, ...bare } = s; return bare; }), b0 = startOf(slots, a);
  return passes(part).map(p => ({ ...p, i: p.i + a, start: p.start + b0 }));
}
/** the pass sounding at a beat of the playing; past the end, the last */
export function passAt(ps: Pass[], beat: number): Pass { let a = 0, z = ps.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (ps[m].at <= beat) a = m; else z = m - 1; } return ps[a]; }
/** how long it is played, in beats, repeats counted; and the beat a place on the timeline is first heard at */
export const playedLength = (slots: Slot[]) => passes(slots).reduce((s, p) => s + slots[p.i].beats, 0);
export const heardAt = (slots: Slot[], beat: number) => { if (!slots.length) return 0; if (beat >= lengthOf(slots)) return playedLength(slots); const i = slotAt(slots, beat), p = passes(slots).find(x => x.i === i)!; return p.at + beat - p.start; };

// ---------------------------------------------------------------- the edits
/** put where they come to stand: what goes in between two chords of a repeat is part of it, and nothing else is; so with a passage's strum */
const joined = (add: Slot[], before?: Slot, after?: Slot): Slot[] => { const r = before?.rep && before.rep === after?.rep ? before.rep : undefined, strum = before?.strum && before.strum === after?.strum ? before.strum : undefined, key = before?.key ?? after?.key, meter = (before ?? after)?.meter; return add.map(({ rep: _, key: __, meter: ___, ...s }) => ({ ...s, ...(meter ? { meter } : {}), ...(r ? { rep: r } : {}), ...(strum ? { strum } : {}), ...(key ? { key } : {}) })); };
const keep = (slots: Slot[], at: number): Song => { const s = slots.slice(0, MOST); return { slots: s, at: s.length ? Math.max(0, Math.min(at, s.length - 1)) : -1 }; };
/** put in after the slot chosen; the first chord goes into a rest chosen, for as long as the rest was */
export function put({ slots, at }: Song, add: Slot[]): Song {
  if (!add.length) return { slots, at };
  const here = slots[at], fill = !!here && !here.name && !!add[0].name;
  if (fill) return keep([...slots.slice(0, at), ...joined([{ ...add[0], beats: here.beats }], here, here), ...joined(add.slice(1), here, slots[at + 1]), ...slots.slice(at + 1)], at + add.length - 1);
  return keep([...slots.slice(0, at + 1), ...joined(add, here, slots[at + 1]), ...slots.slice(at + 1)], at + add.length);
}
/** put in where the marker is (F159): into a rest there; else before the chord it stands in, or after it from its half on */
export function putAt(song: Song, add: Slot[], beat: number): Song {
  const { slots } = song;
  if (!add.length || !slots.length) return put(song, add);
  const { rest, gap } = landing(slots, beat);
  if (rest >= 0 && add[0].name) return put({ slots, at: rest }, add);
  return keep([...slots.slice(0, gap), ...joined(add, slots[gap - 1], slots[gap]), ...slots.slice(gap)], gap + add.length - 1);
}
/** where the marker puts a chord: the rest it stands in (-1: none), and the place between two slots */
export function landing(slots: Slot[], beat: number): { rest: number; gap: number } {
  if (!slots.length || beat >= lengthOf(slots)) return { rest: -1, gap: slots.length };
  const i = slotAt(slots, beat), late = beat - startOf(slots, i) >= slots[i].beats / 2; return { rest: slots[i].name ? -1 : i, gap: late ? i + 1 : i };
}
/** the beat a chord put in at the marker comes to stand at */
export const landsOn = (slots: Slot[], beat: number, name = true) => { const { rest, gap } = landing(slots, beat); return startOf(slots, name && rest >= 0 ? rest : gap); };
const restFor = (s: Slot, beats: number): Slot => ({ name: null, beats, ...(s.rep ? { rep: s.rep } : {}), ...(s.strum ? { strum: s.strum } : {}), ...(s.key ? { key: s.key } : {}), ...(s.meter ? { meter: s.meter } : {}) });
/** a passage given a strum of its own; '': the song's again */
export const strumSpan = (song: Song, a: number, z: number, strum: string): Song => ({ ...song, slots: song.slots.map((s, i) => { if (i < a || i > z) return s; const { strum: _, ...bare } = s; return strum ? { ...bare, strum } : bare; }) });
/** a chord taken out, its time kept: a rest, and what follows keeps its beat */
export const clear = ({ slots, at }: Song): Song => keep(slots.map((s, i) => (i === at ? restFor(s, s.beats) : s)), at);
/** taken out with its time: what follows closes the gap */
export const remove = ({ slots, at }: Song): Song => keep(slots.filter((_, i) => i !== at), at);
/** a rest taken out, the barlines kept (F214): what it left of a bar goes to the chord beside it in that bar (the one before
 *  is held on to the barline, the one after starts at it), and whole bars of rest close up. At the end it just goes */
export function removeRest({ slots, at }: Song, meter: number): Song {
  const here = slots[at]; if (!here || here.name) return { slots, at };
  if (at === slots.length - 1) return remove({ slots, at });
  const a = startOf(slots, at), z = a + here.beats, bs = barsOf(slots, meter), in0 = bs.at(a), first = in0.a === a ? a : in0.a + in0.len, last = bs.at(z).a;
  const head = first > last ? 0 : first - a, tail = first > last ? here.beats : z - last;      // (inside one bar: the one after starts earlier)
  const out = slots.slice(), left: Slot[] = [], fill = (i: number, n: number) => { if (!n) return; if (out[i] && out[i].beats + n <= LONGEST) out[i] = { ...out[i], beats: out[i].beats + n }; else left.push(restFor(here, n)); };
  fill(at - 1, head); fill(at + 1, tail); out.splice(at, 1, ...left);
  return keep(out, tail || !at ? at + left.length : head ? at - 1 : at);
}
/** the slot chosen, given another chord or shape, for the same time */
export const change = ({ slots, at }: Song, to: Partial<Slot>): Song => keep(slots.map((s, i) => (i === at ? { ...s, ...to } : s)), at);
/** longer takes its beats from what follows, shorter leaves a rest, so every later chord keeps its beat; at the end the
 *  timeline itself grows or shrinks */
export function setLength({ slots, at }: Song, to: number): Song {
  const here = slots[at], beats = Math.max(HALF, Math.min(LONGEST, halves(to)));
  if (!here || beats === here.beats) return { slots, at };
  const after = slots.slice(at + 1);
  let more = beats - here.beats;
  while (more > 0 && after.length) { const take = Math.min(more, after[0].beats); more -= take; if (take === after[0].beats) after.shift(); else after[0] = { ...after[0], beats: after[0].beats - take }; }
  if (more < 0 && after.length) { if (after[0].name || after[0].rep !== here.rep || after[0].beats - more > LONGEST) after.unshift(restFor(here, -more)); else after[0] = { ...after[0], beats: after[0].beats - more }; }
  return keep([...slots.slice(0, at), { ...here, beats }, ...after], at);
}
/** one chord made two, in the same time and the same shape, the first one chosen (F244): at the barline nearest its middle where
 *  it crosses one, else on the beat nearest it, the first the longer; one beat in two halves */
export function split({ slots, at }: Song, meter: number): Song {
  const s = slots[at]; if (!s || s.beats < 1 || slots.length >= MOST) return { slots, at };
  const a = startOf(slots, at), on = [...Array(Math.ceil(a + s.beats) + 1).keys()].map(b => b - a).filter(k => k >= HALF && k <= s.beats - HALF), near = (ks: number[]) => ks.sort((x, y) => Math.abs(x - s.beats / 2) - Math.abs(y - s.beats / 2) || y - x)[0];
  const bs = barsOf(slots, meter), n = near(on.filter(k => onBar(bs, a + k))) ?? near(on) ?? s.beats / 2;
  return keep([...slots.slice(0, at), { ...s, beats: n }, { ...s, beats: s.beats - n }, ...slots.slice(at + 1)], at);
}
/** the same from its other side (F214): its end stays where it is, and its start moves. Earlier takes its beats from what
 *  comes before, later leaves a rest there; before the first beat there is nothing to take */
export function setStart({ slots, at }: Song, to: number): Song {
  const here = slots[at]; if (!here) return { slots, at };
  const beats = Math.max(HALF, Math.min(LONGEST, startOf(slots, at) + here.beats, halves(to)));
  if (beats === here.beats) return { slots, at };
  const before = slots.slice(0, at), last = () => before[before.length - 1];
  let more = beats - here.beats;
  while (more > 0) { const take = Math.min(more, last().beats); more -= take; if (take === last().beats) before.pop(); else before[before.length - 1] = { ...last(), beats: last().beats - take }; }
  if (more < 0) { const p = last(); if (!p || p.name || p.rep !== here.rep || p.beats - more > LONGEST) before.push(restFor(here, -more)); else before[before.length - 1] = { ...p, beats: p.beats - more }; }
  return keep([...before, { ...here, beats }, ...slots.slice(at + 1)], before.length);
}
/** pushed: it comes in half a beat before its beat, on the "and" of the one before, whose chord gives way (F269); and back on the beat,
 *  the chord before held on to it. Not where there is nothing before it, or only half a beat */
export const canPush = ({ slots, at }: Song): 'early' | 'back' | null => { const p = slots[at - 1], s = slots[at]; if (!p || !s?.name || p.rep !== s.rep) return null; return startOf(slots, at) % 1 ? (s.beats > HALF && p.beats < LONGEST ? 'back' : null) : p.beats > HALF && s.beats < LONGEST ? 'early' : null; };
export function push(song: Song): Song {
  const how = canPush(song), { slots, at } = song; if (!how) return song; const by = how === 'early' ? HALF : -HALF;
  return keep(slots.map((s, i) => (i === at - 1 ? { ...s, beats: s.beats - by } : i === at ? { ...s, beats: s.beats + by } : s)), at);
}
/** a key as a slot holds it: "B♭", "Gm" */
export const keyIn = (t: string): { tonic: string; kind: '' | 'm' } | null => { const m = /^([A-G][♯♭#b]?)(m?)$/.exec(t); return m && { tonic: m[1].replace('#', '♯').replace('b', '♭'), kind: m[2] as '' | 'm' }; };
/** a passage said to be in a key; the rest of a song that had none is in `home`. One key all through is none to say: null, the home on show */
export function keySpan(song: Song, a: number, z: number, key: string, home: string): Song {
  const slots = song.slots.map((s, i) => ({ ...s, key: i >= a && i <= z ? key : s.key ?? home })); return new Set(slots.map(s => s.key)).size > 1 ? { ...song, slots } : unkeyed(song);
}
export const unkeyed = (song: Song): Song => ({ ...song, slots: song.slots.map(({ key: _, ...s }) => s) });
/** the stretches in one key, each from a slot to a slot; none in a song of one key */
export const keyRuns = (slots: Slot[]): { from: number; to: number; key: string }[] => slots.reduce<{ from: number; to: number; key: string }[]>((r, s, i) => { const last = r[r.length - 1]; if (!s.key) return r; if (last && last.key === s.key && last.to === i - 1) last.to = i; else r.push({ from: i, to: i, key: s.key }); return r; }, []);
/** the timeline as a shuffle plays it, `strum` the song's: what starts on the "and" starts where its strum's upstroke falls, a third of a beat
 *  before the next; where the strum is in sixteenths, the eighths stay even */
export function swungSlots(slots: Slot[], strum?: string): Slot[] { const at = (b: number, i: number) => (b % 1 && swings(patternOf((slots[i] ?? slots[i - 1]).strum ?? strum)) === 'eighths' ? b + 1 / 6 : b); let b = 0; return slots.map((s, i) => { const a = b; b += s.beats; return { ...s, beats: at(b, i + 1) - at(a, i) }; }); }
/** moved between two others: `gap` counts the places between slots, 0 before the first */
export const moveTo = (song: Song, gap: number): Song => moveSpan(song, song.at, song.at, gap);
/** a passage, from slot `a` to slot `z`, moved between two others in one piece; the slot chosen in it stays chosen */
export function moveSpan({ slots, at }: Song, a: number, z: number, gap: number): Song {
  if (gap >= a && gap <= z + 1 || !slots[a] || !slots[z]) return { slots, at };
  const held = slots.slice(a, z + 1), rest = [...slots.slice(0, a), ...slots.slice(z + 1)], to = gap > z ? gap - held.length : gap;
  // (a repeat that is wholly in it goes along with it, but not into another)
  const inside = !!rest[to - 1]?.rep && rest[to - 1].rep === rest[to]?.rep, whole = (s: Slot) => !!s.rep && !inside && !rest.some(r => r.rep === s.rep);
  return keep([...rest.slice(0, to), ...held.flatMap(s => (whole(s) ? [s] : joined([s], rest[to - 1], rest[to]))), ...rest.slice(to)], to + at - a);
}
/** a passage taken out, its time kept as rests; or with its time, what follows closing the gap */
export const clearSpan = ({ slots }: Song, a: number, z: number): Song => keep(slots.map((s, i) => (i >= a && i <= z ? restFor(s, s.beats) : s)), a);
export const removeSpan = ({ slots }: Song, a: number, z: number): Song => keep(slots.filter((_, i) => i < a || i > z), a);
/** a passage repeated just as it is, twice; not where a repeat is in it already, since repeats do not stand in one another */
export function repeatPassage({ slots, at }: Song, a: number, z: number): Song {
  if (slots.slice(a, z + 1).some(s => s.rep)) return { slots, at };
  const rep = { n: 2 }; return { slots: slots.map((s, i) => (i >= a && i <= z ? { ...s, rep } : s)), at };
}
/** a passage put in at the marker, each chord for its own time: a rest there gives way to it, what is left of the rest staying a rest. One chord alone (`least`) fills the rest, unless its length was said */
export function putPassage(song: Song, add: Slot[], beat: number, least = 2): Song {
  const { slots } = song, i = slots.length ? slotAt(slots, beat) : -1, here = slots[i];
  if (add.length < least || !here || here.name || beat >= lengthOf(slots)) return putAt(song, add, beat);
  const left = here.beats - lengthOf(add);
  return keep([...slots.slice(0, i), ...joined(add, here, here), ...(left > 0 ? [restFor(here, left)] : []), ...slots.slice(i + 1)], i + add.length - 1);
}
/** moved onto a rest: it fills the rest's time and leaves one behind */
export function moveInto({ slots, at }: Song, rest: number): Song {
  const s = slots[at];
  if (!s?.name || !slots[rest] || slots[rest].name) return { slots, at };
  return keep(slots.map((x, i) => (i === rest ? { ...restFor(x, x.beats), name: s.name, ...(s.grip ? { grip: s.grip } : {}) } : i === at ? restFor(x, x.beats) : x)), rest);
}

// ---------------------------------------------------------------- repeats
/** where a repeat begins and ends, as slots, both included */
export const repeatAt = (slots: Slot[], rep: Repeat): [number, number] => { const i = slots.findIndex(s => s.rep === rep); let j = i; while (slots[j + 1]?.rep === rep) j++; return [i, j]; };
/** the bar the chosen chord stands in, played twice: widened to whole bars where a chord is held over a barline, and never
 *  into another repeat */
export function repeatBar({ slots, at }: Song, meter: number): Song {
  if (!slots[at] || slots[at].rep) return { slots, at };
  let a = at, z = at; const bs = barsOf(slots, meter), on = (i: number) => onBar(bs, startOf(slots, i));
  while (a > 0 && !on(a) && !slots[a - 1].rep) a--;
  while (z < slots.length - 1 && !on(z + 1) && !slots[z + 1].rep) z++;
  const rep = { n: 2 }; return { slots: slots.map((s, i) => (i >= a && i <= z ? { ...s, rep } : s)), at };
}
/** played so many times; once: no repeat */
export function repeatTimes({ slots, at }: Song, old: Repeat, n: number): Song {
  const rep = { n: Math.min(TIMES, Math.round(n)) };
  return { slots: slots.map(s => { if (s.rep !== old) return s; const { rep: _, ...bare } = s; return rep.n < 2 ? bare : { ...bare, rep }; }), at };
}
/** from one slot to another; as far as the repeats at its sides let it */
export function repeatSpan({ slots, at }: Song, rep: Repeat, from: number, to: number): Song {
  const [a, z] = repeatAt(slots, rep), free = (i: number) => !!slots[i] && (!slots[i].rep || slots[i].rep === rep);
  let x = Math.min(from, z), y = Math.max(to, a);
  for (let i = a; i >= x; i--) if (!free(i)) { x = i + 1; break; }
  for (let i = z; i <= y; i++) if (!free(i)) { y = i - 1; break; }
  if (x > y) return { slots, at };
  return { slots: slots.map((s, i) => { if (i >= x && i <= y) return { ...s, rep }; if (s.rep !== rep) return s; const { rep: _, ...bare } = s; return bare; }), at };
}

// ---------------------------------------------------------------- another key
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/, LET = 'CDEFGAB', ROOT = /^[A-G][♯♭]?/, OVER = /\/([A-G][♯♭]?)$/;
/** names in another key: each root keeps its place above home, letter and fret, but no chord stands on a double sharp or flat, nor on F♭, C♭, E♯
 *  or B♯: ♭II7 in E♭ is E7, as charts write it (F312). A bass that is a note of its chord is spelled as the chord spells it, and
 *  where that is a double sharp or flat the two are respelled together: B♭/D, not A♯/D */
export function moveNames(names: string[], from: string, to: string): string[] {
  const near = (n: string) => pretty(spellUp(to, mod(LET.indexOf(n[0]) - LET.indexOf(from[0]), 7), mod(pcOf(n) - pcOf(from), 12))), note = (n: string) => { const r = near(n); return DOUBLE.test(r) ? pretty(plainName(r)) : r; }, root = (n: string) => pretty(plainName(near(n)));
  return names.map(n => {
    // (a chord the app has no name for is called by its notes, D F♯ G E: every one of them moves)
    if (n.includes(' ')) return n.split(' ').map(x => x.replace(ROOT, note)).join(' ');
    const low = OVER.exec(n)?.[1], over = n.replace(ROOT, root); if (!low) return over;
    const own = (x: string) => chordOf(x.replace(OVER, ''))?.notes.find(y => pcOf(y) === pcOf(note(low))), put = (x: string, b: string) => x.replace(OVER, `/${b}`), is = own(over); if (!is) return put(over, note(low)); if (!DOUBLE.test(is)) return put(over, is);
    const twin = over.replace(ROOT, x => TWIN[x] ?? x), its = own(twin); return its && !DOUBLE.test(its) ? put(twin, its) : put(over, note(low));
  });
}
/** the timeline in another key. A shape chosen moves along the neck where a hand can move it: with no open string, and
 *  still on the frets; else the chord takes its usual shape there */
export function moveSong(slots: Slot[], from: string, to: string): Slot[] {
  const up = mod(pcOf(to) - pcOf(from), 12);
  return slots.map(s0 => {
    const s = s0.key ? { ...s0, key: moveNames([s0.key], from, to)[0] } : s0; if (!s.name) return s;
    const name = moveNames([s.name], from, to)[0], fretted = s.grip?.filter((f): f is number => f !== null) ?? [], low = Math.min(...fretted), high = Math.max(...fretted);
    // (a triad stays one: three strings go anywhere on the neck, F211)
    const tri = isTriad(s) && !!s.grip, by = tri ? [up, up - 12].filter(d => low + d >= 0 && high + d <= LAST_FRET).sort((a, b) => Math.abs(a) - Math.abs(b))[0] : !fretted.length || low === 0 ? null : [up, up - 12].filter(d => low + d >= 1 && high + d <= 15).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    return { name, beats: s.beats, ...(s.rep ? { rep: s.rep } : {}), ...(s.strum ? { strum: s.strum } : {}), ...(s.key ? { key: s.key } : {}), ...(s.meter ? { meter: s.meter } : {}), ...(by !== null && by !== undefined ? { grip: s.grip!.map(f => (f === null ? null : f + by)), ...(s.slid ? { slid: s.slid } : {}) } : {}) };
  });
}
/** in a key of open strings, over a capo (F314): a chord whose usual shape there has an open string takes it, where the shape chosen before, moved along, has none.
 *  A triad stays the triad it is */
export const openUp = (slots: Slot[]): Slot[] => slots.map(s => { const c = s.name && s.grip && !isTriad(s) && !s.grip.includes(0) ? chordOf(s.name) : null; if (!c || !usualGrip(c)?.includes(0)) return s; const { grip: _, slid: __, ...bare } = s; return bare; });
/** how many of the shapes chosen a move to another key has left behind: those with an open string stay where they are (F314) */
export const shapesLost = (was: Slot[], now: Slot[]) => was.filter((s, i) => s.name && s.grip && !now[i]?.grip).length;
