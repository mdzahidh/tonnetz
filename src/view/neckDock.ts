// The dock under the map: one fretboard for the key. The key's seven notes cover the whole neck, dimmed, as a
// backdrop; on top, what is looked at is drawn bold: the scale (or one of its modes), or
// the chord on display (its shape, or its triads on a string set), in the picked box or in all five. Notes are
// named by letter, with the interval beside it; an interval counts from the 1 of what is shown, drawn red: the mode's
// own root (D Dorian counts from D: 1 2 ♭3 4 5 6 ♭7) or the chord's root (G7: 1 3 5 ♭7, the other notes as
// tensions 9 11 13). With a chord shown, the key's home is marked by a red star at each of its dots. Beside the neck, the scale's
// table and its modes. The chord's scale and its avoid notes are here too, on the chord.
import { MAJOR_PENTA, MINOR, MINOR_PENTA, modeOn, parallelModes, SEVEN_MODES, type Key } from '../models/scales';
import { openMenu } from './ctxMenu';
import { keys, withCmd } from './keys';
import { BLUES_STEPS } from '../models/blues';
import { saysLess } from './chordRead';
import { withBass } from './chordBuild';
import { type Frets, isStandard } from '../models/grips';
import { alsoPlain } from '../models/naming';
import type { GripHost } from './gripEdit';
import { changeButton, hearButton } from './hear';
import { fingerName, heldBy } from './myFingers';
import { addButton, buildIcon, drawn, SWAP_IN } from './progRow';
import { mod } from '../core/cd';
import { pitches, TUNING } from '../models/pitch';
import { bluesChordScale, chordScale, triadsIn, type ChordScale } from '../models/chordScale';
import { partsOf as parts, alteredInBox, bluesInBox, boxes, boxShapes, chordShapeIn, closeTriads, fingersFor, fretString, inBox, LAST_FRET, scaleInBox, scaleShift, shapeOf, shapesInBoxes, threeOn, type Box, type Voicing } from '../models/voicings';
import { readChord, stepsOf, type TypedChord } from '../models/chordText';
import { info } from './info';
import { popup } from './popup';
import { onMenu } from './menu';
import { scaleTip, type ScaleSaid } from './scaleTip';
import { boxIndex, copyOf, frameOf, neckFrame, pcAt, pickBox, shapeNo, turnBox, wire, X0 } from './neck';
import { closeButton, H, S, starPath } from './svg';
import { INTERVALS, intervalNote, ordinal, pcOf, pretty, spellUp, halfStepsUp, MAJOR, degreeOver } from '../models/note';
import { carriesAll, fingerMoves, fingerTravel, leastMove, leastTravel, steps, voiceSaid, voicesOf } from './shapeMoves';



// ---------------------------------------------------------------- what the dock remembers
type View = 'scale' | 'chord';
// a chord shows as its shape, its triads, or both laid over each other (never neither)
// set: the triads' string set, 0 the three low strings (6–4) … 3 the three high (3–1), −1 all. It opens on the top
// three, where triads are first taught and where players comp (decision 10); kept as "triadSet", so a choice made
// before that gives way to it
interface State { triads: boolean; /** with two chords, both on the neck and the way between them (F188) */ both: boolean; set: number; all: boolean; fingers: boolean; five: boolean }
const STORE = 'harmonica-neck';
/** `triads`: with a chord on the neck, its triads are drawn in place of its full shapes (Full | Triads, F183) */
const st: State = { triads: false, both: false, set: 3, all: false, fingers: false, five: false };
try {
  const kept = JSON.parse(localStorage.getItem(STORE) ?? '{}');
  kept.set = kept.triadSet;
  for (const k of Object.keys(st) as (keyof State)[]) if (typeof kept[k] === typeof st[k]) (st as unknown as Record<string, unknown>)[k] = kept[k];
} catch { /* none kept */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ ...st, set: undefined, triadSet: st.set })); } catch { /* no storage */ } };
/** what the user wants on the neck (F237): the chord on display, and the scale while there is none; or, once they turn to the scale, the
 *  scale, whatever is picked or played, until they turn back */
let view: View = 'chord';
/** the same, set from outside */
export const showOnNeck = (v: View) => { view = v; };
/** a Show me from the book that asks for the triads on a string set (or all) and all the boxes (F85): set, as the
 *  controls would set them; the level still decides what is drawn (no triads at Beginner) */
export const neckAsks = (o: { triads?: string; boxes?: 'all'; /** the way from one chord to the other */ both?: true }) => {
  if (o.triads) { st.triads = true; triStrings.clear(); st.set = o.triads === 'all' ? -1 : SETS.indexOf(o.triads.replace('-', '–')); }
  if (o.boxes === 'all') st.all = true;
  if (o.both) { st.both = true; st.all = false; if (st.set < 0) st.set = 3; }
  view = 'chord'; save();
};
/** a chord asked for in one shape (chosen in the Composer, F136): the neck turns to the box that holds it and shows it
 *  there, beside the box's own shapes. It stands until another is asked for; `fresh` until the neck has turned to it */
interface Ask { c: TypedChord; frets: Frets; fresh: boolean;
  /** full or triads, for as long as this chord is on show: the user's own choice stands and comes back with the next chord */
  triads?: boolean; /** put on by hand: it stands, whatever the song has */ hand?: boolean }
let asked: Ask | null = null, /** the same for the other of two chords, which has its own shape in the song (F298) */ askedTo: Ask | null = null, askedFor = '';
export const askShape = (c: TypedChord, frets: Frets | null) => { asked = frets && { c, frets, fresh: true, triads: threeOn(frets) >= 0 }; if (frets) st.all = false; };
/** the shape of the other chord beside `main`: the one the song has (null: it has none), or, by `hand`, the user's. Asked again with nothing
 *  changed, it leaves the neck as the user has turned it since */
export function askOther(main: TypedChord, c: TypedChord, frets: Frets | null, hand = false) {
  const now = `${main.name}|${c.name}|${frets?.join() ?? ''}`; if (!hand && now === askedFor) return;
  // (turned round: each keeps its shape)
  if (askedTo && sameNotes(askedTo.c, main) && !(asked && sameNotes(asked.c, main))) { const was = asked; asked = askedTo; askedTo = was && sameNotes(was.c, c) ? was : null; }
  askedFor = hand ? '' : now; if (!hand && askedTo?.hand && sameNotes(askedTo.c, c)) return;
  const me = asked && sameNotes(asked.c, main) ? asked : null, triad = !!frets && threeOn(frets) >= 0 && (me ? !!me.triads : st.triads);
  if (!frets) { if (askedTo && !sameNotes(askedTo.c, c)) askedTo = null; return; }
  // (a triad beside a full shape: both as shapes, each where the song has it)
  if (me?.triads && !triad) { me.triads = false; me.fresh = true; }
  askedTo = { c, frets, fresh: true, triads: me ? triad : st.triads, hand };
}
/** each chord drawn on the neck in one shape, and that shape; none while several are drawn, or the scale is on show */
const onNeck: { c: TypedChord; frets: Frets }[] = [];
export const shapeDrawn = (c: TypedChord): Frets | null => onNeck.find(x => sameNotes(x.c, c))?.frets ?? null;
/** a box and its copy 12 frets up hold the same shape an octave apart: is the copy's the one chosen (F153)? */
let high = false;
const sameNotes = (a: TypedChord, b: TypedChord) => pcOf(a.root) === pcOf(b.root) && pcOf(a.bass ?? a.root) === pcOf(b.bass ?? b.root) && a.notes.map(pcOf).join() === b.notes.map(pcOf).join();

// ---------------------------------------------------------------- the scale and its modes
// the seven modes: the major scale's notes with home on each of its degrees in turn (the standard names, and the degrees
// that set each apart from the major or natural minor scale on the same root)
const MODES = SEVEN_MODES.map((name, i): [string, number[], string] => { const m = modeOn(i); return [name, m.own, m.own.map(d => { const g = degreeOver('C', spellUp('C', d, m.steps[d])); return g === '6' ? 'a major 6th' : `a ${g}`; }).join(' and ')]; });
/** the modes by the triad on their home (the 1, 3 and 5 of each), brightest first: indices into MODES. Each
 *  differs from the next by one lowered note (Lydian ♯4 → Ionian → Mixolydian ♭7; Dorian → Aeolian ♭6 → Phrygian ♭2) */
const MODE_GROUPS: [string, number[]][] = [['Major', [3, 0, 4]], ['Minor', [1, 5, 2]], ['Diminished', [6]]];
const LOCRIAN = 6;
/** the pentatonic that lies in a mode, as degrees (0 the home) of its seven notes (F171): over a major 3rd and a perfect
 *  5th the major pentatonic, 1 2 3 5 6; over a minor 3rd and a perfect 5th the minor one, 1 ♭3 4 5 ♭7. Both leave out just the
 *  two notes that differ from mode to mode of their kind. Locrian, with no perfect 5th, holds neither */
export const pentatonicOf = (mode: number): { name: string; at: number[]; kb: 'majorPentatonic' | 'pentatonic' } | null => mode === LOCRIAN ? null
  : !modeOn(mode).kind ? { name: 'major pentatonic', at: MAJOR_PENTA.map(f => MAJOR.indexOf(f)), kb: 'majorPentatonic' } : { name: 'minor pentatonic', at: MINOR_PENTA.map(f => MINOR.indexOf(f)), kb: 'pentatonic' };
let modeFor = '', modePick = 0;
/** a scale beside the home's, to compare (F184): the one a chord's words name, a mode of the key (its index) or none (−1; E7 in
 *  A minor: E Phrygian dominant). It never moves home; it goes by its ✕, when another takes its place, or when home changes */
interface Beside { at: string; name: string; root: string; notes: string[]; mode: number; how: string; over: string;
  /** the pentatonic in it alone: each of the two scales has its own choice */
  five: boolean; /** put there by the user (F358), not by a chord: it stays whatever chord is picked */ own?: true }
let beside: Beside | null = null, besideOn = false, /** the two scales at once: only the notes that change */ besideBoth = false, asked2: { root: string; mode: number; notes: string[] } | null = null;
/** another key or mode put beside the home's scale (F358), from wherever it is picked: shown at the next drawing of the neck */
export const putBeside = (root: string, mode: number, notes: string[]) => { asked2 = { root, mode, notes }; };
/** the chord whose own change of the scale is turned off: the home's scale pressed while it is on show (F223) */
let homeKept = '';
/** the scale over a chord that has a note off the key's: the home's with just the notes the chord's scale has in place of
 *  the key's (E7 in A minor: G♯ for G, A harmonic minor), counted from home while home is in it, else from the chord's root
 *  (D♭7 in C). null: the chord's notes are the key's, or no seven-note scale holds them */
export interface Follow { name: string; root: string; notes: string[]; out: string[]; gone: string[] }
const FROM_HOME: Record<string, string> = { ...Object.fromEntries(MODES.slice(0, LOCRIAN).map((m, i) => [MAJOR.map(f => mod(f - MAJOR[i], 12)).sort((a, b) => a - b).join(), m[0]])), '0,2,3,5,7,8,11': 'harmonic minor', '0,2,3,5,7,9,11': 'melodic minor' };
export function scaleOver(names: string[], homeMode: number, c: TypedChord, sc: ChordScale): Follow | null {
  const own = names.map(pcOf), tones = c.notes.map(pcOf), holds = (ns: string[]) => new Set(ns.map(pcOf)).size === 7 && tones.every(p => ns.some(n => pcOf(n) === p));
  if (tones.every(p => own.includes(p))) return null;
  // (a chord whose own scale has no name, G7♭9 in C: the chord's notes by letter in the key's)
  const named = sc.notes.length === 7, notes = named ? sc.notes.map(n => pretty(n.name)) : names.map(n => pretty(c.notes.find(x => x[0] === n[0]) ?? n));
  // (E7♯9 in A minor: its F𝄪 is the key's G by another letter, beside its G♯; no scale by letter holds both and the F)
  if (!holds(notes) || !named && notes.some((n, i) => n !== names[i] && own.includes(pcOf(n)))) return null;
  const home = names[homeMode], pcs = notes.map(pcOf), out = notes.filter(n => !own.includes(pcOf(n))), gone = names.filter(n => !pcs.includes(pcOf(n))), from = (r: string, xs: string[]) => [...xs].sort((a, b) => halfStepsUp(r, a) - halfStepsUp(r, b));
  if (pcs.includes(pcOf(home))) { const kind = FROM_HOME[from(home, notes).map(n => halfStepsUp(home, n)).join()];
    return { name: kind ? `${home} ${kind}` : `${home} ${MODES[homeMode][0]} with ${from(home, out).join(' ')}`, root: home, notes, out: from(home, out), gone: from(home, gone) }; }
  return named ? { name: sc.name.replace(/ \(.*\)$/, ''), root: pretty(c.root), notes, out: from(c.root, out), gone: from(c.root, gone) } : null;
}
/** what the neck's scale marks, for the map to mark the same (F223): the pentatonic on show, and the note a minor key's V raises */
export interface NeckMarks { five: number[]; major: boolean; raised: number | null }
/** the line of modes begins at the home of the key picked, and holds still while a mode in it is pressed, also where that
 *  makes it the relative key (LAYOUT-13) */
let lineT = '', lineKey = 0, lineFrom = 0, lineHeld = false;
/** a mode by the major or minor scale on its own root (T, the key it is spelled in): "F major, but with a ♯4: B, not B♭". The
 *  notes are left out where the other scale would need a double sharp or flat */
export function modeBeside(T: string, i: number): string {
  const at = spellUp(T, i, MAJOR[i]), minor = MODE_GROUPS[0][1].indexOf(i) < 0, [, off, what] = MODES[i];
  if (!off.length) return `The ${pretty(at)} ${minor ? 'natural minor' : 'major'} scale`;
  const own = off.map(k => pretty(spellUp(T, (i + k) % 7, MAJOR[(i + k) % 7]))), plain = off.map(k => pretty(spellUp(at, k, minor ? MINOR[k] : MAJOR[k])));
  return `${pretty(at)} ${minor ? 'minor' : 'major'}, but with ${what}${[...own, ...plain].some(n => n.length > 2 || /𝄪|𝄫/.test(n)) ? '' : `: ${own.join(' and ')}, not ${plain.join(' and ')}`}`;
}
/** a mode of a major key's seven notes (T, the key they spell; i, the note that is home: 0 the major key itself, 5 its
 *  relative minor): its notes from home, each with its interval */
export function modeScale(T: string, i: number, level?: string): ScaleSaid {
  const root = pretty(spellUp(T, i, MAJOR[i]));
  return { name: `${root} ${MODES[i][0]}`, more: modeBeside(T, i),
    notes: MAJOR.map((_, k): [string, string] => { const j = (i + k) % 7, acc = mod(MAJOR[j] - MAJOR[i], 12) - MAJOR[k]; return [pretty(spellUp(T, j, MAJOR[j])), level === 'beginner' ? '' : (acc < 0 ? '♭' : acc > 0 ? '♯' : '') + (k + 1)]; }) };
}
/** a scale of the blues on a root, said the same way */
export const bluesScale = (root: string, i: number, level?: string): ScaleSaid => ({ name: `${root} ${BLUES_SCALES[i][0]}`, more: `${BLUES_SCALES[i][2][0].toUpperCase()}${BLUES_SCALES[i][2].slice(1)}`,
  notes: BLUES_SCALES[i][1].map((f): [string, string] => [intervalNote(root, f), level === 'beginner' ? '' : INTERVALS[f]]) });

/** the interval above home of the note k letters up, `acc` half steps off the major scale's: short (M3) and long */
function interval(k: number, acc: number, semis: number) {
  const perfect = k === 0 || k === 3 || k === 4, ORD = ['unison', '2nd', '3rd', '4th', '5th', '6th', '7th'];
  const q = perfect ? (acc === 0 ? 'P' : acc > 0 ? 'A' : 'd') : (acc === 0 ? 'M' : acc === -1 ? 'm' : acc > 0 ? 'A' : 'd');
  const long = { P: 'perfect', M: 'major', m: 'minor', A: 'augmented', d: 'diminished' }[q];
  return k === 0 ? { short: 'R', long: 'the root (home)', semis } : { short: q + (k + 1), long: `${long} ${ORD[k]}`, semis };
}
/** a note as a degree above a root, by letter and half steps against the major scale on the root: ♭3, ♯4.
 *  As a tension (over a chord), the 2nd, 4th and 6th are named an octave up: 9, 11, 13 */
export function degree(root: string, n: string, tension = false) {
  const d = pretty(degreeOver(root, n));
  return tension ? d.replace(/[246]$/, k => String(+k + 7)) : d;
}

/** the triads' string sets by index (0: the three low strings), named from the low E, 6, as players count them */
const SETS = ['6–4', '5–3', '4–2', '3–1'];
/** a close triad by its bass: the root, the 3rd or the 5th lowest */
const INV = ['root position', '1st inversion', '2nd inversion'], INV_TAG = ['R', '1st', '2nd'];
const STRETCH = 'a five-fret stretch near the nut, easier higher up';
/** a close triad's tag and its title, by the note in the bass: R, 1st, 2nd; a sus triad, with no 3rd to invert on,
 *  names its bass note, 4th (or 2nd) and 5th (R7F10) */
export function invTag(pcs: number[], inv: number): [string, string] {
  const third = mod(pcs[1] - pcs[0], 12), sus = third === 5 ? '4th' : third === 2 ? '2nd' : null;
  if (!sus || !inv) return [INV_TAG[inv], INV[inv]];
  const tag = inv === 1 ? sus : '5th';
  return [tag, `the ${tag} in the bass`];
}
/** a chord tone's label as a word: 1 the root, 5 the 5th, ♭7 the ♭7th, 11 the 11th */

// ---------------------------------------------------------------- small controls
function seg<T extends string>(label: string, opts: readonly (readonly [T, string, string?])[], now: T, pick: (v: T) => void) {
  const g = H('div', { class: 'seg small', role: 'group', 'aria-label': label });
  for (const [v, l, tip] of opts) {
    const b = H('button', { type: 'button', 'aria-pressed': String(now === v), ...(tip ? { title: tip } : {}) }, l);
    b.addEventListener('click', () => pick(v));
    g.append(b);
  }
  return g;
}

// ---------------------------------------------------------------- the dock
export interface DockInput {
  /** where the key's notes and modes stand (F156): beside the key's button; without one, over the neck */
  strip?: HTMLElement;
  T: string;                                  // the key's relative major, which spells its notes
  home: { name: string; minor: boolean };
  key: Key;
  keyName: string;
  chord: TypedChord | null;                   // the chord on display, if any
  /** the mode that is home (ARCH D6), as the index of its button; none: the key's own */
  mode?: number;
  /** a mode chosen as home: every view counts from it. The key's own brings the key back */
  setMode?(i: number): void;
  /** the Blues view: the same neck, with the blues' scales beside it */
  blues?: boolean;
  /** what the scale on the neck marks, told each time the neck is drawn */
  marks?(m: NeckMarks): void;
  /** the learner's level: Beginner sees the key's notes and the chord's shape; Advanced adds inversions and avoid notes */
  level?: 'beginner' | 'intermediate' | 'advanced';
  /** a move on show: its two chords, source first, each in its end's color, as on the map (F107); the one pressed is on the neck, and a click turns the neck to the other */
  pair?: { items: { name: string; role: 'sel' | 'other';
    /** only looked at (F184): this takes it away, here and wherever it was asked for. None: the user's own, which only the user removes */
    close?(): void }[]; on: number; arrow: boolean; pick(i: number): void };
  /** the user's own two chords, by name: what was picked for them on the neck stays while another is looked at (F192) */
  keep?: string[];
  /** the same for a chord looked at with none beside it */
  close?(): void;
  /** the chord over another of its notes (F130, F144): the neck then shows the shapes that stand on it */
  bass?(name: string): void;
  /** the chord on the neck put in the Composer, in the shape drawn (null: none is) */
  take?(c: TypedChord, frets: Frets | null): void;
  /** the chord chosen on the Composer's timeline, by name, where this shape could take its place; and that done */
  canTake?(c: TypedChord, frets: Frets): string | null;
  reshape?(c: TypedChord, frets: Frets): void;
  /** a shape put on the neck by hand (F229); none: it cannot be here */
  grip?: GripHost;
}

// the Blues view's scales, as frets above its root: what the header offers in place of the modes
const BLUES_SCALES: [string, number[], string, Parameters<typeof info>[0]][] = [
  ['minor pentatonic', MINOR_PENTA, 'the three roots and their ♭7s', 'pentatonic'],
  ['blues scale', BLUES_STEPS, 'the minor pentatonic and the ♭5', 'bluesScale'],
  ['major pentatonic', MAJOR_PENTA, 'the 3rds of the I and the IV, no ♭7s', 'majorPentatonic'],
];
const BLUES_BACK = [...new Set([...MAJOR_PENTA, ...BLUES_STEPS])];     // the backdrop: both pentatonics and the ♭5
let bluesPick = 0;
/** what was picked for each chord on show (F182): its shape in each box, its triad on each string set. Kept while the chord is
 *  one of the two (or of the user's own two, while another is looked at), so turning from one to the other shows two voicings side by side; a new chord starts from its first */
const picks = new Map<string, Map<string, number>>();
const pickOf = (c: TypedChord, what: string) => picks.get(c.name)?.get(what) ?? 0;
/** the three strings each chord's triads are on, as it was last seen (F209): `st.set` is those of the chord on show */
const triStrings = new Map<string, number>();
const setPick = (c: TypedChord, what: string, n: number) => { if (!picks.has(c.name)) picks.set(c.name, new Map()); picks.get(c.name)!.set(what, n); };

/** where each of the two chords was last seen: its box, and whether 12 frets up (F192). Turning back to a chord turns the neck back
 *  there; a chord not seen yet starts in the box on show. As the picks, kept for the two and in one key */
const places = new Map<string, { box: number; up: boolean }>();
let placedIn = '', seen = '', seenFirst = false;   // (seenFirst: at Beginner, which has fewer shapes: another level looks again for a box with one, F382)

// the neck's legend: a card from its button, as the help mark's (F66): closed at first; a click outside or Esc closes it
/** the open legend card's placing, kept for the one observer below (the neck is drawn afresh on every change) */
let placeLegend = () => {};
new ResizeObserver(() => requestAnimationFrame(() => placeLegend())).observe(document.body);
/** the map has a new view (the panels fitted again): the neck's legend card finds its place again */
export const placeNeckLegend = () => requestAnimationFrame(() => placeLegend());
const chevronDown = () => { const s = S('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M2.5 4.5 6 8l3.5-3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return s; };
let nkLegendOpen = false, syncNk = () => {};
popup({ el: () => document.querySelector('.nk-legend'), open: () => nkLegendOpen && !!document.querySelector('.nk-legend'),
  close: () => { nkLegendOpen = false; syncNk(); }, back: () => document.querySelector<HTMLElement>('.nk-legend .lg-btn') });
// what is said of the neck's subject is written under its controls (F165), in the room there; a longer one opens from its "more"
let noteOpen = false, syncNote = () => {};
popup({ el: () => document.querySelector('.nk-note'), open: () => noteOpen && !!document.querySelector('.nk-note'),
  close: () => { noteOpen = false; syncNote(); }, back: () => document.querySelector<HTMLElement>('.nk-more') });
// the working behind the voices' total, a small table (F205), open until a click outside it
type Why = '' | 'voices' | 'hand';
let whyOpen: Why = '', shutOf: Why = '', syncWhy = () => {};
popup({ el: () => document.querySelector('.vl-why'), open: () => !!whyOpen && !!document.querySelector('.vl-why'), close: () => { shutOf = whyOpen; whyOpen = ''; syncWhy(); setTimeout(() => { shutOf = ''; }); }, back: () => document.querySelector<HTMLElement>(`.vl-see[data-of="${shutOf}"]`) });
new ResizeObserver(() => requestAnimationFrame(() => syncNote())).observe(document.body);
/** a picked note's radius, in the drawing's units: two on neighboring strings (30 apart) or frets keep a clear gap, outlines and all */
export const DOT = 11.5;
/** the other notes', behind them */
const DIM = 7.8;
/** the legend's mark, as the map's: a key's marks in a column */
const legendIcon = () => {
  const g = S('svg', { viewBox: '0 0 20 20', width: 18, height: 18, 'aria-hidden': 'true' });
  g.append(S('path', { d: 'M3.2 6.2 L5.2 2.8 L7.2 6.2 Z M3.2 9.2 L7.2 9.2 L5.2 12.6 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    S('path', { d: 'M3.2 16 H7.2 M10 4.8 H17 M10 10.4 H17 M10 16 H17', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
  return g;
};

/** a chart as written ('x32010', 'x-10-12-12-12-10') back to frets */
const chartFrets = (c: string) => (c.includes('-') ? c.split('-') : [...c]).map(x => (x === 'x' ? null : Number(x)));

/** what one string does as one shape goes to another: held, moved by so many frets, or played in one of the two alone */
export interface StringMove { s: number; from: number | null; to: number | null }
export const stringMoves = (a: Frets, b: Frets): StringMove[] => a.flatMap((f, s) => (f === null && b[s] === null ? [] : [{ s, from: f, to: b[s] }]));
/** the shape the other of the two chords has on this neck, found by the same steps as the one drawn, which stop there */
interface Shaped { grip: Frets | null; triad: number[] | null; name?: string; box: number; up: boolean; /** the strings its triads are on */ set: number }
let probing = false, probed: Shaped = { grip: null, triad: null, box: 0, up: false, set: 3 };
function shapeOfOther(o: DockInput, c: TypedChord): Shaped {
  const wasHigh = high, wasSet = st.set, at = places.get(c.name);
  if (at) high = at.up;
  st.set = triStrings.get(c.name) ?? st.set; if (st.set < 0) st.set = 3;
  probing = true; probed = { grip: null, triad: null, box: at?.box ?? boxIndex(), up: high, set: st.set }; try { renderDock(document.createElement('div'), { ...o, chord: c, strip: undefined }); } finally { probing = false; high = wasHigh; st.set = wasSet; }
  return probed;
}

/** the card of a chord on the neck (F228): its bass or strings, its shape, and what is said of it, opened by the arrow on its name or a
 *  right click there; whose is open, and whether it stays as the chord's bass renames it. It stands over the page, above its
 *  name, so that it never lies on the frets */
let cardOf = '', cardStays = false;
const cardHost = H('div', { class: 'card-host' }), cardArrow = () => document.querySelector<HTMLElement>('.ds-subject .pc-open[aria-expanded="true"]');
popup({ el: () => cardHost, button: cardArrow, open: () => !!cardOf && cardHost.isConnected, back: () => document.querySelector<HTMLElement>('.ds-subject .pc-open'), close: () => { cardOf = ''; cardHost.remove(); cardArrow()?.setAttribute('aria-expanded', 'false'); } });
function placeCard() {
  const at = cardArrow()?.closest('.pc-cell, .pc-solo')?.getBoundingClientRect(); if (!at) return;
  // (over the controls, clear of the neck beside them)
  const r = cardHost.getBoundingClientRect(), n = document.querySelector('.ds-neck > svg.fd')?.getBoundingClientRect().left ?? 0, room = n > r.width + 16 ? n : innerWidth;
  cardHost.style.left = `${Math.round(Math.max(8, Math.min(at.left, room - r.width - 8)))}px`; cardHost.style.top = `${Math.round(Math.max(8, at.top - r.height - 6))}px`;
}

/** the editor of a shape by hand (F229), fetched when it is first opened: the page starts without it */
let hand1: typeof import('./gripEdit') | null = null;

export function renderDock(el: HTMLElement, o: DockInput) {
  const { T, home, key, keyName, chord: c } = o;
  const beginner = o.level === 'beginner', advanced = o.level === 'advanced';
  // Beginner: the key's own scale (no modes to turn to), the chord's shape alone (no triads), one box at a time
  if (beginner && !o.blues) modePick = home.minor ? 5 : 0;
  if (!probing) {
    const now = [c?.name, ...(o.pair?.items.map(x => x.name) ?? []), ...(o.keep ?? [])], where = `${home.name}|${home.minor}`;
    if (placedIn !== where) { placedIn = where; places.clear(); picks.clear(); triStrings.clear(); }
    if (c) for (const m of [picks, places, triStrings]) for (const k of [...m.keys()]) if (!now.includes(k)) m.delete(k);
  }
  // (a shape being put on by hand, F229: until it is done, given up, or something else is chosen)
  const where = [T, home.name, home.minor, c?.name, ...(o.pair?.items.map(x => x.name) ?? [])].join('|');
  const open1 = (ch: TypedChord | null, fr: Frets | null, at: 'sel' | 'other') => { const go = (m: typeof import('./gripEdit')) => { hand1 = m; m.openGrip(ch, fr, at, where); view = 'chord'; renderDock(el, o); }; if (hand1) go(hand1); else void import('./gripEdit').then(go); };
  // two tabs, the scale and the chord, one at a time (F181). With no chord picked, the chord's is where one is built (F234)
  const tabsOn = (v: View) => {
    const tab = (name: string, on: boolean, tip: string, go: () => void, off = false) => { const b = H('button', { type: 'button', role: 'tab', 'aria-selected': String(on), title: tip, ...(off ? { 'aria-disabled': 'true', class: 'off' } : {}) }, name);
      b.addEventListener('click', () => { if (!off && (!on || name === 'Scale')) go(); }); return b; };      // (Scale pressed while it is on show for want of a chord: chosen)
    const show = (to: View) => () => { view = to; save(); renderDock(el, o); }, making = !!hand1?.gripStands(o.grip ? where : '');
    return H('div', { class: 'ds-tabs', role: 'tablist', 'aria-label': 'What the neck shows' },
      tab('Scale', v === 'scale', o.blues ? 'The scale on the neck' : 'The scale of the key or the mode', show('scale')),
      tab('Chord', v === 'chord', c ? `${c.name}: its shapes${beginner ? '' : ' and its triads'}` : o.grip ? 'Build a chord on the strings, or type its shape' : 'Pick a chord to see its shapes', c || making ? show('chord') : () => open1(null, null, 'sel'), !c && !o.grip));
  };
  if (!probing && hand1?.gripStands(o.grip ? where : '')) { if (view === 'chord') { cardOf = ''; cardHost.remove(); hand1.drawGrip(el, { ...o.grip!, tabs: tabsOn('chord'), level: o.level ?? 'intermediate', back: MAJOR.map((f, i) => pretty(spellUp(T, i, f))), home: pcOf(home.name), redraw: () => renderDock(el, o) }); return; } hand1.setAside(o.grip!); }
  const byHand = (ch: TypedChord | null, fr: Frets | null, at: 'sel' | 'other', tip: string, off = false) => { const b = H('button', { type: 'button', class: `ricon build${off ? ' off' : ''}`, title: tip, 'aria-label': tip, ...(off ? { 'aria-disabled': 'true' } : {}) }, buildIcon());
    b.addEventListener('click', () => { if (!off) open1(ch, fr, at); }); return b; };
  let fromSong: number[] | null = null;
  // (the shape asked for this chord, and the box on show: the other chord's own while its shape is looked for)
  const ask = c ? [asked, askedTo].find(a => a && sameNotes(a.c, c)) ?? null : null, newly = !!ask?.fresh, boxNow = () => (probing ? probed.box : boxIndex()), toBox = (i: number) => { if (probing) { probed.box = i; renderDock(el, o); } else pickBox(i); };
  const triadsOn = (ask ? ask.triads ?? st.triads : st.triads) && !beginner, shapeOn = !triadsOn, allOn = st.all && !beginner;
  const redraw = () => renderDock(el, o);
  const set = (f: () => void) => () => { f(); save(); redraw(); };
  const names = MAJOR.map((f, i) => pretty(spellUp(T, i, f)));        // T major, from T: the key's seven notes
  // (the strip's scale is the home's; Locrian alone is looked at without being home, its own chord diminished)
  const homeMode = o.mode ?? (home.minor ? 5 : 0), keyId = `${T}|${home.minor}|${homeMode}`;
  if (modeFor !== keyId) { modeFor = keyId; modePick = homeMode; }
  if (beside && beside.at !== keyId) { beside = null; besideOn = false; }
  if (asked2 && !probing) { const { root, mode, notes } = asked2, name = `${pretty(root)} ${SEVEN_MODES[mode]}`, within = MAJOR.findIndex((_, i) => pretty(names[i]) === pretty(root) && SEVEN_MODES[i] === SEVEN_MODES[mode]); asked2 = null; view = 'scale';
    if (within === modePick) { beside = null; besideOn = false; } else { beside = { at: keyId, name, root, notes: notes.map(n => pretty(n)), mode: within, how: '', over: '', five: false, own: true }; besideOn = true; } }
  const turnTo = (i: number) => { view = 'scale'; besideOn = false; lineHeld = true; if (o.setMode && i !== LOCRIAN) { modePick = i; o.setMode(i); } else { modePick = i; redraw(); } };
  // in the blues a dominant 7th's own scale is its Mixolydian; another chord there gets no scale line (G7)
  const blSc = o.blues && c ? bluesChordScale(c) : null, blDom = !!blSc;
  const sc = c ? blSc ?? chordScale(c, key) : null;
  // notes the app cannot name (C D♭ D) have no chord scale and no avoid notes: their notes and numbers only (SAY-1)
  const less = !!c && (saysLess(c) || (!!o.blues && !blDom));
  // the chord's scale as one of the key's modes (Em in C: E Phrygian), or -1 (E7 in A minor: E Phrygian dominant).
  // The strip never follows the chord by itself: the reader turns it, from the chips or the caption
  // (the chord scale's name may carry a gloss, "C Ionian (major)": the mode is the name before it)
  const chordModeIx = sc && !o.blues ? MAJOR.findIndex((_, i) => sc.name.replace(/ \(.*\)$/, '') === `${names[i]} ${MODES[i][0]}`) : -1;
  const keyMode = home.minor ? 5 : 0;
  const v: View = c ? view : 'scale';
  const bl = o.blues;
  // the scale on the neck: the home's, or the one beside it
  /** both scales at once, when it is the change that is looked at */
  const twin = v === 'scale' && !bl && !beginner && besideBoth ? beside : null;
  const cmp = v === 'scale' && !bl && !beginner && besideOn && !twin ? beside : null, mp = cmp && cmp.mode >= 0 ? cmp.mode : modePick;
  const modeRoot = bl ? home.name : names[mp];
  // a chord's own scale that is no mode of the key, where it has a name
  const ownName = sc && !bl && !beginner && !less && chordModeIx < 0 && sc.notes.length === 7 && sc.name !== sc.notes.map(n => pretty(n.name)).join(' ') ? sc.name.replace(/ \(.*\)$/, '') : null;
  const ownSc = cmp && cmp.mode < 0 ? cmp.name : null;
  /** the chord's scale put beside the home's (where it is the home's own, that one is shown) */
  const compare = () => { view = 'scale'; noteOpen = false; besideOn = chordModeIx !== modePick;
    if (besideOn) beside = { at: keyId, name: ownName ?? `${names[chordModeIx]} ${MODES[chordModeIx][0]}`, root: c!.root, notes: sc!.notes.map(n => pretty(n.name)), mode: chordModeIx, how: sc!.how, over: c!.name, five: false };
    redraw(); };
  const spell = (pc: number) => intervalNote(home.name, pc - pcOf(home.name));
  const five = !bl && !ownSc && !twin && (cmp ? cmp.five : st.five) ? pentatonicOf(mp) : null;
  // the scale follows the chord (F223): over one with a note off the key's, the home's scale with that note in its place, till the
  // home's own is pressed; Beginner's while it is the home's still, a note or two moved. The pentatonic holds through the changes
  let over = c && sc && !bl && modePick === homeMode ? scaleOver(names, homeMode, c, sc) : null;
  if (beginner && over && (over.root !== names[homeMode] || over.out.length > 2)) over = null;
  if (over && beginner) over.name = `The ${keyName} scale with ${over.out.join(' and ')}`;
  if (over && beside && !beside.own && beside.over !== c!.name) { beside = null; besideOn = false; }
  const overId = c ? `${keyId}|${c.name}` : '', follows = !!over && !cmp && !twin && !five && v === 'scale' && homeKept !== overId;
  if (homeKept !== overId) homeKept = '';
  /** a note marked, not in the scale shown: at rest in a minor key the raised 7th its V brings; over a pentatonic, the chord's
   *  notes that are not in it */
  const seventh = !bl && !beginner && v === 'scale' && !c && !cmp && !twin && !five && homeMode === 5 && modePick === 5 ? pretty(spellUp(T, 4, 8)) : null;
  const scaleRoot = ownSc ? cmp!.root : follows ? over!.root : modeRoot;
  /** the seven notes on the neck, by name, where they are not the key's own */
  const notes7 = ownSc ? cmp!.notes : follows ? over!.notes : null, moved = notes7 ? notes7.filter(n => !names.some(m => pcOf(m) === pcOf(n))) : [];
  /** what changes from the home's scale to the one beside it, note by note: each with its number in its own scale */
  const shift = twin || cmp?.own ? scaleShift(names.map(pcOf), (twin ?? cmp)!.notes.map(pcOf)) : new Map<number, number>();
  const mine = names[modePick], homeScale = `${pretty(mine)} ${MODES[modePick][0]}`, changes = (b: Beside) => names.flatMap(n => { const by = shift.get(pcOf(n)); if (!by) return []; const to = b.notes.find(m => pcOf(m) === mod(pcOf(n) + by, 12))!; return [{ from: pretty(n), to, was: degree(mine, n), is: degree(b.root, to), by }]; });
  const changeSaid = (b: Beside): string[] => { const l = changes(b), same = pcOf(b.root) === pcOf(mine), n = ['No note changes', 'One note changes', 'Two notes change', 'Three notes change', 'Four notes change', 'Five notes change', 'Six notes change'][l.length];
    return l.length ? [`${n}: ${l.map(x => `${x.from} → ${x.to}${same ? ` (${x.was} → ${x.is})` : ''}`).join(', ')}`, same ? `The same home, ${pretty(mine)}` : `Home moves from ${pretty(mine)} to ${pretty(b.root)}`] : [`The same seven notes, counted from ${pretty(b.root)}`]; };
  let scaleName: string, showPcs: number[], backPcs: number[], strip: HTMLElement;
  const about: string[] = [];                // what is said of the scale, on the neck's words
  if (bl) {
    // ---- the text, in the blues: the scale picked, from the blues' root, and the three scales (Beginner: the
    // minor pentatonic, by its notes)
    if (beginner) bluesPick = 0;
    const [nm, frets, what, id] = BLUES_SCALES[bluesPick];
    scaleName = `${modeRoot} ${nm}`; showPcs = frets.map(f => mod(pcOf(modeRoot) + f, 12)); backPcs = BLUES_BACK.map(f => mod(pcOf(modeRoot) + f, 12));
    const chip = (i: number) => {
      const b = H('button', { type: 'button', class: 'mode-chip', 'aria-pressed': String(v === 'scale' && i === bluesPick) }, BLUES_SCALES[i][0]);
      scaleTip(b, () => bluesScale(modeRoot, i, o.level));
      b.addEventListener('click', () => { bluesPick = i; view = 'scale'; redraw(); });
      return b;
    };
    // (practice: the major pentatonic's 3rd of the I rubs the IV7's ♭7, C♯ against C in A: over all three chords the
    // minor pentatonic or the blues scale, RNB4)
    about.push(what, ...(beginner ? [] : ['Over all three chords, the minor pentatonic or the blues scale; over the I, the major pentatonic too.']));
    strip = H('div', { class: 'scale-strip', role: 'group', 'aria-label': 'Scales' }, ...(beginner ? [] : [H('span', { class: 'ss-title' }, 'Scales', info(id)), H('div', { class: 'ss-modes' }, ...BLUES_SCALES.map((_, i) => H('div', { class: 'ss-row' }, chip(i))))]));
  } else {
    scaleName = `${modeRoot} ${MODES[mp][0]}`; showPcs = names.map(pcOf); backPcs = showPcs;
    if (notes7) { scaleName = ownSc ?? over!.name; showPcs = backPcs = notes7.map(pcOf); }
    if (twin) backPcs = showPcs.filter(p => !shift.get(p));
    if (five) { scaleName = `${modeRoot} ${five.name}`; showPcs = five.at.map(k => pcOf(names[(mp + k) % 7])); }

    // ---- beside the key's button (F156): the modes of its seven notes, in the key's own order from its home, each colored by the triad on
    // it and a button that makes it the home (F177); its notes and intervals are said when it is pointed at, as the key's own are
    const isKey = mp === keyMode;
    if (lineT !== T || lineKey !== keyMode && !lineHeld) lineFrom = keyMode;
    lineT = T; lineKey = keyMode; lineHeld = false;
    const chip = (i: number) => {
      // (home has a solid frame in home's red; what is only looked at a broken one, as everywhere, F184: the scale of the chord on
      // show in that chord's color, Locrian, which is no home, in ink: F193)
      const g = MODE_GROUPS.findIndex(([, is]) => is.includes(i));
      const b = H('button', { type: 'button', class: `mode-chip ${['maj', 'min', 'dim'][g]}` + (i === homeMode ? ' home' : i === modePick ? ' look' : '') + (i === chordModeIx ? ` chord${o.pair?.on === 1 ? ' to' : ''}` : ''), 'aria-pressed': String(i === modePick) },
        H('b', {}, names[i]), H('span', {}, ` ${MODES[i][0]}`));
      scaleTip(b, () => { const s = modeScale(T, i); return { ...s, more: `${i === keyMode ? `${keyName}, the key you picked` : s.more}${i === chordModeIx ? `. The scale of ${c!.name}, the chord you picked` : ''}` }; });
      b.addEventListener('click', e => { if (withCmd(e) && !beginner) { putBeside(names[i], i, MAJOR.map((_, k) => names[(i + k) % 7])); redraw(); } else turnTo(i); });
      return b;
    };
    strip = H('div', { class: 'scale-strip', role: 'group', 'aria-label': 'Modes' }, ...(beginner ? [] : [H('div', { class: 'ss-head' }, H('span', { class: 'ss-title' }, 'Modes', info('modes')), H('span', { class: 'ss-key' }, ...MODE_GROUPS.map(([g], k) => H('span', {}, H('i', { class: ['maj', 'min', 'dim'][k] }), g)))),
      H('div', { class: 'mode-line' }, ...MODES.map((_, k) => chip((lineFrom + k) % 7)))]));
    if (five) { const out = [1, 2, 3, 4, 5, 6].filter(k => !five.at.includes(k)).map(k => names[(mp + k) % 7]);
      about.push(`${pretty(scaleName)}: ${beginner ? `the ${keyName} scale` : `${modeRoot} ${MODES[mp][0]}`} without its ${out.map(n => (beginner ? pretty(n) : `${degree(modeRoot, n)} (${pretty(n)})`)).join(' and ')}`); }
    else if (twin || cmp?.own) about.push(...changeSaid((twin ?? cmp)!));
    else if (ownSc) about.push(`Over ${cmp!.over}: ${cmp!.how}`);
    else if (follows) { const own = sc!.name.replace(/ \(.*\)$/, ''), and = (xs: string[]) => xs.join(xs.length > 2 ? ' ' : ' and ');
      about.push(`Over ${c!.name}: ${and(over!.out)} in place of ${and(over!.gone)}`, ...(!beginner && sc!.notes.length === 7 && own !== over!.name ? [`From ${pretty(c!.root)} it is ${own}, ${sc!.how}`] : [])); }
    else if (!beginner) about.push(...(isKey ? [`${keyName}, the key you picked`] : [modeBeside(T, mp), `The notes of ${keyName}`]),
      ...(seventh ? [`${seventh}, marked, is the raised 7th: ${names[2]} and ${names[2]}7 bring it in place of ${names[4]}`] : []),
      ...(mp === LOCRIAN ? [`Its own chord, ${names[6]}°, has no perfect 5th to rest on, so Locrian is a scale to play over ${names[6]}ø7, not a home; and neither the major nor the minor pentatonic lies in it.`] : []));
  }

  // ---- what is shown: the 1, each note's name and label, the notes drawn bold
  // the major pentatonic in its own five boxes, those of the minor pentatonic three frets below (A major
  // pentatonic: F♯ minor's, A major's), two notes on every string (G14)
  const majPent = bl && v === 'scale' && BLUES_SCALES[bluesPick][0] === 'major pentatonic';
  const all = boxes(pcOf(home.name), home.minor && !majPent);
  // (turned back to one of the two chords: the neck goes back to where it was seen, F192)
  if (!probing) {
    const on = v === 'chord' ? c!.name : '', at = places.get(on);
    if (on !== seen && at && !ask?.fresh && !allOn) { turnBox(at.box); high = at.up; }
    const its = triStrings.get(on);
    if (on !== seen && its !== undefined && !ask?.fresh) st.set = st.both && its < 0 ? 3 : its;
    // (each chord has its own strings for triads, F209; one not seen yet starts on those on show, and where it has no triad on them in this box, in the nearest that has one, F195)
    const q = on && on !== seen && triadsOn && !st.both && !allOn && st.set >= 0 && !ask?.fresh && sc ? triadsIn(c!, sc) : [];
    if (q.length) {
      const ts = closeTriads(q[Math.min(pickOf(c!, 'triad'), q.length - 1)].pcs, LAST_FRET).filter(x => x.set === st.set), lies = (b: Box) => ts.some(x => inBox(x.frets, b) || (!!b.again && inBox(x.frets, b.again))), now = all[boxIndex()];
      if (!lies(now)) { const to = all.map((b, i) => ({ i, far: Math.abs(b.lo - now.lo) })).filter(x => lies(all[x.i])).sort((x, y) => x.far - y.far)[0]; if (to) { turnBox(to.i); high = false; } }
    }
    // (nor on an empty neck where another box has a shape of it: a box with none cannot be picked, F310)
    if (on && (on !== seen || beginner !== seenFirst) && !triadsOn && !allOn && !ask?.fresh) {
      const l = shapesInBoxes(c!, all, beginner), p = parts(c!), has = (i: number) => l[i].length > 0 || !!all[i].again && boxShapes(p.pcs, p.bass, p.optional, all[i].again!, p.voice, !beginner).length > 0, now = boxIndex();
      if (!has(now)) { const to = all.map((b, i) => ({ i, far: Math.abs(b.lo - all[now].lo) })).filter(x => has(x.i)).sort((x, y) => x.far - y.far)[0]; if (to) { turnBox(to.i); high = false; } }
    }
    seen = on; seenFirst = beginner;
  }
  const bx = all[boxNow()];
  // a box comes again 12 frets up where the neck holds it whole (F35, F157; for the lowest, the 12th fret is its new nut):
  // picking it lights both, and what is drawn in the one is drawn in the other note for note
  const copy = copyOf(bx), lowCopy = all[0].again ?? null, at0 = all.indexOf(bx);
  const inPicked = (frets: (number | null)[]) => inBox(frets, bx) || (!!copy && inBox(frets, copy));
  const one = v === 'chord' ? c!.root : scaleRoot;
  const onePc = pcOf(one), homeName = bl ? home.name : names[homeMode], homePc = pcOf(homeName);
  // a chord tone as the chord spells it; any other note of the key as the key does (F, not G♯ Dorian's E♯); the rest
  // as the chord's scale does
  const keyNote = (pc: number) => (bl ? undefined : names.find(n => pcOf(n) === pc));
  const nameOf = (pc: number) => pretty((v === 'scale' ? notes7?.find(n => pcOf(n) === pc) : undefined) ?? (v === 'chord' ? c!.notes.find(n => pcOf(n) === pc) ?? keyNote(pc) ?? sc!.notes.find(n => pcOf(n.name) === pc)?.name : undefined)
    ?? (bl ? spell(pc) : names.find(n => pcOf(n) === pc) ?? spell(pc)));
  const ivOf = (pc: number) => {
    // (a blues scale's note by the blues' own count, as its table and panel give it: the added note is the ♭5, also
    // where it is written A in E♭, not B𝄫: R7F8)
    if (v === 'scale') return bl ? INTERVALS[mod(pc - onePc, 12)] : degree(one, nameOf(pc));
    const i = c!.notes.findIndex(n => pcOf(n) === pc);
    if (i >= 0) return c!.formula[i];
    return sc!.notes.find(n => pcOf(n.name) === pc)?.label ?? degree(one, nameOf(pc), true);
  };
  // ---- what the chord has in each box: its shapes, its triads. A box with nothing to show is dimmed, its name
  // saying why; a string set with no triad in the box is dimmed in the row over the neck
  const p = v === 'chord' ? parts(c!) : null;
  const fit = (b: typeof bx) => boxShapes(p!.pcs, p!.bass, p!.optional, b, p!.voice, !beginner);     // drop-3 voicings from Intermediate (decision 9)
  const shapesIn = v === 'chord' && shapeOn ? shapesInBoxes(c!, all, beginner) : null;
  const minorChord = v === 'chord' && c!.formula.includes('♭3') && !c!.formula.includes('3');
  // the shape in the copy: the one drawn at the nut moved 12 frets, its open strings fretted at the 12th (the open C
  // x32010 becomes x-15-14-12-13-12), where a hand holds it there; else the copy's own first shape. Where the home
  // chord's shape would need frets below the nut (B major's C shape, R7F3), that shape is drawn up here: it starts
  // on the 11th fret, a fret under the copy (x-14-13-11-12-11)
  const octaveOf = (w: Voicing | null, b: Box): Voicing | null => {
    if (!w) return null;
    const fr = w.frets.map(f => (f === null ? null : f + 12));
    return inBox(fr, b) && fingersFor(fr) ? { ...w, frets: fr, midi: w.midi.map(m => m + 12), pos: w.pos + 12, barre: null } : null;
  };
  const ownUp = (): Voicing | null => {
    // (the home chord only: its shape is the box's own, the one `up` sends up the neck, within the box's true
    // frets an octave up, 11–15)
    if (!all[0].up || !lowCopy || onePc !== pcOf(home.name) || minorChord !== home.minor) return null;
    const want = all[0].shape;
    return fit({ shape: all[0].shape, lo: lowCopy.lo - 1, hi: lowCopy.lo + 3 }).find(w => shapeOf(w, onePc, minorChord, want) === want) ?? null;
  };
  // (the shape asked for: its box, else the nearest one, and the shape itself where the box does not offer it)
  if (ask && shapesIn) {
    const fr = ask.frets, low = Math.min(...fr.map(f => f ?? 99)), far = (b: Box) => Math.max(b.lo - low, low - b.hi, 0), holds = all.findIndex(b => inBox(fr, b));
    const to = inPicked(fr) ? all.indexOf(bx) : holds >= 0 ? holds : all.reduce((k, b, i) => far(b) < far(all[k]) ? i : k, 0), key = fr.join();
    // (a box's shape 12 frets up: that box, its copy chosen, F153: the box on show if it is its, else one that holds the
    // shape as it lies, else another's copy)
    const upIn = (i: number) => { const cp = all[i].again; if (!cp) return -1; const own = i ? null : ownUp(), ups = own ? [own] : shapesIn[i].length ? shapesIn[i].map(w => octaveOf(w, cp)) : fit(cp).slice(0, 1);
      return ups.findIndex(w => w?.frets.join() === key); };
    // (a shape lying in a copy that its box does not offer: offered there, 12 frets down)
    if (!inBox(fr, bx) && holds < 0) {
      const k = [at0, ...all.keys()].find(i => all[i].again && inBox(fr, all[i].again!) && !(i === 0 && ownUp())), down = fr.map(f => (f === null ? null : f - 12));
      if (k !== undefined && upIn(k) < 0 && down.every(f => f === null || f >= 0)) shapesIn[k].push({ frets: down, midi: pitches(down), pos: low - 12, fingers: 0, barre: null });
    }
    const upBox = upIn(at0) >= 0 ? at0 : inBox(fr, bx) || holds >= 0 ? -1 : all.findIndex((_, i) => upIn(i) >= 0), k12 = upBox < 0 ? -1 : upIn(upBox);
    if (ask.fresh && (k12 >= 0 ? upBox : to) !== boxNow()) { toBox(k12 >= 0 ? upBox : to); return; }
    if (k12 >= 0) { if (ask.fresh) { setPick(c!, `${all[upBox].lo}`, !upBox && ownUp() ? 0 : k12); high = true; ask.fresh = false; } }
    else {
      if (!shapesIn[to].some(w => w.frets.join() === key)) shapesIn[to].push({ frets: fr, midi: pitches(fr), pos: low, fingers: 0, barre: null });
      if (ask.fresh) { setPick(c!, `${bx.lo}`, shapesIn[to].findIndex(w => w.frets.join() === key)); high = false; ask.fresh = false; }
    }
  }
  // the chord's triads (a chord of four notes or more offers the triads inside it, G7: G and B°); where the set
  // picked has none here, the first that has one is shown (the pick itself is kept for the next chord)
  const own = v === 'chord' && sc ? triadsIn(c!, sc) : [];
  // (a triad of the Composer: the neck turns to its strings and its box, F183; no close triad, it is shown as a shape)
  if (ask?.fresh && triadsOn && v === 'chord') {
    const set = threeOn(ask.frets), fr = ask.frets.slice(set, set + 3).join(), is = own.map(q => closeTriads(q.pcs, LAST_FRET).find(t => t.set === set && t.frets.join() === fr)), k = is.findIndex(Boolean), tr = is[k];
    const lies = (b: Box) => inBox(tr!.frets, b), lowAt = tr ? lies(bx) ? at0 : all.findIndex(lies) : -1, box = !tr ? -1 : lowAt >= 0 ? lowAt : [at0, ...all.keys()].find(i => all[i].again && lies(all[i].again!)) ?? -1;
    if (box < 0) { ask.triads = false; redraw(); return; }
    st.set = set;
    if (box !== boxNow()) { toBox(box); return; }
    high = lowAt < 0; ask.fresh = false; setPick(c!, 'triad', k); fromSong = tr!.frets;
  }
  const triT = own.length ? own[Math.min(pickOf(c!, 'triad'), own.length - 1)] : null;
  const triAll = triT ? closeTriads(triT.pcs, LAST_FRET) : [];
  const here = triAll.filter(tr => allOn || inPicked(tr.frets));
  const hasSet = SETS.map((_, k) => here.some(tr => tr.set === k));
  const setNow = st.set < 0 ? (here.length ? -1 : null) : hasSet[st.set] ? st.set : (k => k >= 0 ? k : null)(hasSet.indexOf(true));
  // (a box pressed that has none on these strings: the strings shown are the ones chosen from here on, F195)
  if (!probing && triadsOn && !st.both && triT && setNow !== null && setNow >= 0 && setNow !== st.set) { st.set = setNow; save(); }
  // one of the triads is the one chosen, as one of the shapes is (F183), where one box and one set of strings are on show: the
  // others there stay in sight, quieter. In a box and its copy, the box pressed says which (F153)
  const triSet = triadsOn && !allOn && setNow !== null && setNow >= 0 ? here.filter(tr => tr.set === setNow) : [], triLow = triSet.filter(tr => inBox(tr.frets, bx)), triHigh = triSet.filter(tr => copy && inBox(tr.frets, copy));
  const triRow = triLow.length ? triLow : triHigh, triKey = triT ? `${triT.name} ${setNow} ${bx.lo}` : '';
  const isUp = (a: number[], b: number[]) => a.every((f, i) => f === b[i] + 12);
  if (fromSong) { const fr = fromSong as number[], k = triRow.findIndex(tr => tr.frets.join() === fr.join() || isUp(fr, tr.frets)); if (k >= 0) setPick(c!, triKey, k); }
  const triBase = triRow.length ? triRow[Math.min(pickOf(c!, triKey), triRow.length - 1)] : null, triTwin = triBase && triLow.length ? triHigh.find(tr => isUp(tr.frets, triBase.frets)) : undefined;
  const triNow = high && triTwin ? triTwin : triBase, triGrip: Frets | null = triNow && Array.from({ length: 6 }, (_, s) => triNow.frets[s - triNow.set] ?? null);
  const shownIn = (i: number) => { const q = shapesIn?.[i]; return q?.length ? q[allOn || all[i] !== bx ? 0 : Math.min(pickOf(c!, `${bx.lo}`), q.length - 1)] : null; };
  // (the shape in the copy, said under its button too)
  const upOf = all.map((b, i) => (shapesIn && b.again ? (i ? null : ownUp()) ?? octaveOf(shownIn(i), b.again) ?? fit(b.again)[0] ?? null : null)), copyV = upOf[at0];
  // (with a shape in both, one of the two is the one chosen: it is what the Composer takes; the other stays in sight, quieter)
  const lowV = !allOn && copy && copyV ? shownIn(at0) : null, up = triTwin ? high : !allOn && copy && copyV ? !lowV || high : undefined;
  const why = v === 'chord' ? all.map((b, i) => {
    const shapeOn = !!shapesIn, triOn = triadsOn && !!triT;
    const c2 = b.again ?? null;
    const noShape = shapeOn && !shapesIn![i].length && !(c2 && upOf[i]), noTri = triOn && !triAll.some(tr => inBox(tr.frets, b) || (!!c2 && inBox(tr.frets, c2)));
    if ((shapeOn && !noShape) || (triOn && !noTri) || (!shapeOn && !triOn)) return null;
    const bass = pretty(c!.bass ?? c!.root);
    return [noShape ? `no ${c!.name} shape with ${bass} in the bass fits` : '', noTri ? `no ${triT!.name} triad lies in` : '']
      .filter(Boolean).join(', and ').replace(/^n/, 'N') + ` the ${b.shape} box (frets ${b.lo}–${b.hi})`;
  }) : undefined;
  // ---- both chords at once (F188): the first of the two and the second, each in the shape it has here
  if (!probing) onNeck.length = 0;     // (looking for the other's shape leaves what is drawn as it is told, F298)
  const myGrip: Frets | null = v !== 'chord' || allOn ? null : triadsOn ? triGrip : (up ? copyV : shownIn(at0))?.frets ?? null;
  if (!probing) o.marks?.({ five: five && v === 'scale' ? showPcs : [], major: !!five && five.kb === 'majorPentatonic', raised: seventh ? pcOf(seventh) : null });
  if (probing) { if (newly) places.set(c!.name, { box: at0, up: high }); probed = { ...probed, up: high, set: st.set, grip: myGrip, triad: triT?.pcs ?? null, name: triT?.name }; return; }
  if (v === 'chord' && !allOn) places.set(c!.name, { box: at0, up: high });
  if (v === 'chord' && triadsOn) triStrings.set(c!.name, st.set);
  const pr2 = v === 'chord' && o.pair ? o.pair : null, other2 = pr2 && st.both && !allOn ? readChord(pr2.items[1 - pr2.on].name) : null, other = other2?.ok ? other2.chord : null;
  const both = (() => {
    if (!pr2 || !other) return null;
    const so = shapeOfOther(o, other); let me = myGrip, its = so.grip;
    // (each on its own three strings, F209: where one of the two has none there in its box, it is the one nearest the other)
    if (triadsOn) {
      if (!triStrings.has(other.name)) triStrings.set(other.name, so.set);
      const on = (g: Frets | null, set: number) => (g && threeOn(g) === set ? g : null), fit3 = (pcs: number[] | null | undefined, set: number, far: (f: number, s: number) => number): Frets | null => { if (!pcs) return null;
        const all3 = closeTriads(pcs, LAST_FRET).filter(t => t.set === set).map(t => ({ t, d: t.frets.reduce((a, f, i) => a + far(f, set + i), 0) })), t = all3.sort((p, q) => p.d - q.d)[0]?.t; return t ? Array.from({ length: 6 }, (_, s) => t.frets[s - t.set] ?? null) : null; };
      const beside3 = (g: Frets) => { const has = g.filter((f): f is number => f !== null), mid = has.reduce((a, f) => a + f, 0) / has.length; return (f: number, s: number) => Math.abs(f - (g[s] ?? mid)); };
      me = on(me, st.set); its = on(its, so.set); if (!me && !its) me = fit3(triT?.pcs, st.set, f => Math.abs(f - (bx.lo + bx.hi) / 2));
      if (me && !its) its = fit3(so.triad, so.set, beside3(me)); else if (its && !me) me = fit3(triT?.pcs, st.set, beside3(its));
    }
    if (!me || !its) return null;
    // (where only one of the two has its shape 12 frets up as well, both are shown in the lower place)
    const low = (g: Frets) => Math.min(...g.map(f => f ?? 99)), down = (g: Frets, h: Frets) => (so.box === at0 && so.up === high && low(g) >= 12 && low(g) - low(h) > 7 ? g.map(f => (f === null ? null : f - 12)) : g);
    const mine = down(me, its), theirs = down(its, me), [a, b] = pr2.on ? [theirs, mine] : [mine, theirs], [ca, cb] = pr2.on ? [other, c!] : [c!, other];
    return { a, b, ca, cb, mine, theirs, other, theirTriad: so.name, theirTriadPcs: so.triad, theirBox: { box: so.box, up: so.up }, moves: stringMoves(a, b) };
  })();
  // with both on show, two shapes of the chord being tried (the one only looked at, else the second), over the whole neck and, for triads, on any
  // three strings: the smoothest, whose voices move least from the other's as it stands, and the easiest, to which the fingers travel least
  // (F202, F204, F208), and what shows each: offered, never chosen for the player
  const nextShapes = () => {
    if (!both || !pr2) return null;
    const m = pr2.items[1].close || !pr2.items[0].close ? 1 : 0, into = m === 0, [cm, cf, fixed] = m ? [both.cb, both.ca, both.a] : [both.ca, both.cb, both.b], mine = m === pr2.on;
    interface At { frets: Frets; box: number; up: boolean; k: number; key: string; set: number }
    const tri = mine ? triT && { pcs: triT.pcs, name: triT.name } : null, pcs3 = triadsOn ? tri?.pcs ?? both.theirTriadPcs : null, name3 = tri?.name ?? both.theirTriad;
    const lift = (fr: Frets, b: Box) => { const up = fr.map(f => (f === null ? null : f + 12)); return inBox(up, b) && fingersFor(up) ? up : null; };
    const its = triadsOn ? [] : shapesInBoxes(cm, all, beginner), at = all.flatMap((b, i): At[] => {
      if (triadsOn) return (pcs3 ? closeTriads(pcs3, LAST_FRET) : []).filter(x => inBox(x.frets, b)).map((x, _, l) => ({ frets: Array.from({ length: 6 }, (_, s) => x.frets[s - x.set] ?? null), box: i, up: false, k: l.filter(y => y.set === x.set).indexOf(x), key: `${name3} ${x.set} ${b.lo}`, set: x.set }));
      return its[i].flatMap((w, k) => { const up = b.again && !b.up ? lift(w.frets, b.again) : null; return [{ frets: w.frets, box: i, up: false, k, key: `${b.lo}`, set: st.set }, ...(up ? [{ frets: up, box: i, up: true, k, key: `${b.lo}`, set: st.set }] : [])]; });
    });
    const at3 = (c: TypedChord, g: Frets): TypedChord => { if (!triadsOn) return c; const has = new Set(g.flatMap((f, s) => (f === null ? [] : [pcAt(s, f)]))), ix = c.notes.flatMap((n, i) => (has.has(pcOf(n)) ? [i] : [])); return { ...c, notes: ix.map(i => c.notes[i]), formula: ix.map(i => c.formula[i]) }; };
    const now = m ? both.b : both.a, smooth = leastMove(fixed, at3(cf, fixed), at3(cm, now), into, at), easy = leastTravel(fixed, into, at), travel = into ? fingerTravel(now, fixed) : fingerTravel(fixed, now), told = into ? voicesOf(now, fixed).total : voicesOf(fixed, now).total;
    // (a triad may stand where it does only for being nearest the other: from here on it is the one picked there)
    const stay = () => {
      const s = threeOn(fixed), pcs = mine ? both.theirTriadPcs : triT?.pcs, name = mine ? both.theirTriad : triT?.name; if (s < 0 || !pcs) return;
      const fr = fixed.slice(s, s + 3).map(f => f!), was = mine ? both.theirBox.box : at0, order = [was, ...all.keys()], low = order.find(i => inBox(fr, all[i])), i = low ?? order.find(k => all[k].again && inBox(fr, all[k].again!)); if (i === undefined) return;
      const own3 = closeTriads(pcs, LAST_FRET).filter(x => x.set === s), here3 = own3.filter(x => inBox(x.frets, all[i])), row = here3.length ? here3 : own3.filter(x => all[i].again && inBox(x.frets, all[i].again!)), k = row.findIndex(x => x.frets.every((f, j) => f === fr[j] || (low === undefined && f === fr[j] - 12)));
      places.set(cf.name, { box: i, up: low === undefined }); triStrings.set(cf.name, s); if (k >= 0) setPick(cf, `${name} ${s} ${all[i].lo}`, k);
    };
    const go = ({ shape }: { shape: At }, kind: string, total: number, says: string[]) => {
      const { frets, box, up, k, key: slot, set } = shape, b = all[box], many = at.filter(x => x.box === box && !x.up && x.key === slot).length > 1, less = (g => g.filter(f => f !== null).length)(now) - frets.filter(f => f !== null).length;
      const el = H('button', { type: 'button', class: 'mode-chip least', 'data-kind': kind, 'data-total': total, title: `${fretString({ frets } as Voicing)}, the ${b.shape} (${shapeNo(b.shape)}) box${up ? ' 12 frets up' : ''}${triadsOn ? `, strings ${SETS[set]}` : ''}${many ? `, shape ${k + 1}` : ''}: ${says.join('; ')}${less > 0 ? `; ${less} note${less > 1 ? 's' : ''} fewer` : ''}` }, `the ${kind} ${cm.name}`);
      // (and it is the chord chosen from then on, F205; the other stays as it stands)
      el.addEventListener('click', () => { if (triadsOn) stay(); else if (mine) places.set(cf.name, both.theirBox); places.set(cm.name, { box, up }); if (triadsOn) triStrings.set(cm.name, set); setPick(cm, slot, k); if (mine) { turnBox(box); high = up; if (triadsOn) st.set = set; save(); redraw(); } else pr2.pick(m); });
      return el;
    };
    const better = !!smooth && smooth.total < told, lighter = !!easy && (travel === null || easy.total < travel), voices = (n: number) => `the voices move ${n} half step${n === 1 ? '' : 's'} in all`, hands = (n: number) => `finger travel ${n} in all`;
    // (the easiest shape may be as smooth as any: then one button says both)
    const one = better && lighter && (into ? voicesOf(easy!.shape.frets, fixed) : voicesOf(fixed, easy!.shape.frets)).total === smooth!.total && carriesAll(...(into ? [at3(cm, easy!.shape.frets), at3(cf, fixed)] : [at3(cf, fixed), at3(cm, easy!.shape.frets)]) as [TypedChord, TypedChord], into ? voicesOf(easy!.shape.frets, fixed) : voicesOf(fixed, easy!.shape.frets));
    const offers = one ? [go(easy!, 'smoothest and easiest', easy!.total, [voices(smooth!.total), hands(easy!.total)])] : [...(better ? [go(smooth!, 'smoothest', smooth!.total, [voices(smooth!.total)])] : []), ...(lighter ? [go(easy!, 'easiest', easy!.total, [hands(easy!.total)])] : [])];
    return { better, lighter, offers, smooth: !!smooth, travel: easy?.total ?? null, into, fixed: cf, moving: cm };
  };
  const { svg, x, y } = neckFrame(bx, all, keyName, home.minor && !majPent,
    `The ${keyName} neck: ${v === 'chord' ? c!.name : scaleName}, ${allOn ? 'all boxes' : `the ${bx.shape} box${copy ? ', and again 12 frets up' : ''}`}`,
    { sp: 30, shade: !allOn, onPick: (_, u) => { high = u; if (st.all) { st.all = false; save(); } }, ...(up === undefined ? {} : { up }), ...(beginner ? {} : { all: { on: allOn, pick: set(() => { st.all = true; st.both = false; }) } }),
      // a chord other than the tonic takes another shape in each box (G in C's G box is its D shape): name that
      // (named from the voicing drawn there, where one is: Bm in G major's C box, frets 7–10, is the Em-shape barre 799777)
      // (each label from the shape drawn in its box: the one picked in the box on show, the first elsewhere and
      // with all boxes on, never a pick left from another chord or box, G12)
      // (a box where no shape of the chord fits names none: RR2F9)
      // (with both on show the row of one chord's shapes would be the other's too: it is left out)
      chord: v === 'chord' && !both ? { name: c!.name, shapes: all.map((b, i) => !shapesIn ? chordShapeIn(b, onePc, minorChord)
        : shapesIn[i].length ? shapeOf(shownIn(i)!, onePc, minorChord, chordShapeIn(b, onePc, minorChord)) || chordShapeIn(b, onePc, minorChord) : ''),
        // (a minor chord with its perfect 5th, m, m6, m7, m(maj7), m9…, is in its "Em shape" (decision 28); a
        // diminished or half-diminished chord keeps the letter: players have no one name for its form)
        minor: minorChord && c!.formula.includes('5'),
        again: all.map((b, i) => { const w = upOf[i], sh = chordShapeIn(b, onePc, minorChord); return w ? shapeOf(w, onePc, minorChord, sh) || '' : shapesIn ? '' : sh; }) } : undefined,
      none: why });
  // (with both on show, the frame is where the picked one's shape lies: its box's copy is empty)
  if (both) { const fs = [...svg.querySelectorAll('.fd-box')], bs = [bx, copy]; if (bs.some(b => b && inBox(both.mine, b))) fs.forEach((f, i) => { if (!inBox(both.mine, bs[i]!)) f.remove(); }); }
  const inside = (f: number, b = bx) => (f === 0 ? b.lo === 0 : (f >= b.lo && f <= b.hi) || (b === bx && !!copy && f >= copy.lo && f <= copy.hi));
  const bold = new Map<string, number>();       // "string,fret" → pitch class
  const tri = new Set<string>();                // of those, the triads' notes not in the shape
  const again = new Set<string>();              // of those, the ones in a box's copy 12 frets up (F35)
  const away = new Set<string>();               // of those, the shape 12 frets from the one chosen (F153)
  const under: SVGElement[] = [];               // drawn under the dots: triads' links, barres
  const invTags: SVGElement[] = [];             // over them (Advanced): each triad's inversion
  const tagged: { set: number; frets: number[]; inv: number }[] = [];
  const starEls: SVGElement[] = [], linked: { set: number; frets: number[] }[] = [];
  let avoidSeen = false;                        // an avoid note ringed (Advanced): the key under the neck says what it is
  const muted: number[] = [];
  let mutedFar: number[] | null = null;          // past the last fret, where the copy's shape differs (F35)
  const fingerAt = new Map<string, number>();     // "string,fret" → the finger on it (the overlay), once per barre
  let caption: Node[] = []; const steps2: [[number, number], [number, number] | null][] = [];     // (two scales at once: where each note that changes was, and where it goes)

  if (v === 'scale') {
    // (in the box at the nut a pitch is played once: the B on the G string's 4th fret is the open B string, so the
    // open E box is 0-3, 0-2, 0-2, 0-2, 0-3, 0-3, two notes a string, as taught: R7F15; but a string keeps two notes,
    // so A major pentatonic's G string keeps its B: 0-2, 0-2-4, 2-4, 2-4, 0-2, 0-2)
    // (the blues scale in one box: the box's minor pentatonic and each ♭5 once, beside the 4 below it, as players
    // learn its boxes: RR2F4)
    const notes: [number, number][] = allOn
      ? [0, 1, 2, 3, 4, 5].flatMap(s => [...Array(LAST_FRET + 1).keys()].filter(f => showPcs.includes(pcAt(s, f))).map(f => [s, f] as [number, number]))
      : (nut => [...nut, ...(copy ? nut.filter(([, f]) => f + 12 <= LAST_FRET).map(([s, f]) => { again.add(`${s},${f + 12}`); return [s, f + 12] as [number, number]; }) : [])])(
        bl && BLUES_SCALES[bluesPick][0] === 'blues scale' ? bluesInBox(pcOf(modeRoot), bx) : notes7 ? alteredInBox(names.map(pcOf), showPcs, bx) : scaleInBox(showPcs, bx));
    for (const [s, f] of notes) { const by = twin ? shift.get(pcAt(s, f)) : 0; if (by === 0 || by === undefined) { if (!twin) bold.set(`${s},${f}`, pcAt(s, f)); continue; }
      // (a note moved past the nut is played on the string below)
      const g = f + by, to: [number, number] | null = g > LAST_FRET ? null : g >= 0 ? [s, g] : s ? [s - 1, g + TUNING[s] - TUNING[s - 1]] : null; bold.set(`${s},${f}`, pcAt(s, f)); if (to) bold.set(to.join(), pcAt(...to)); steps2.push([[s, f], to]); }
  }
  const alts: [string, boolean, () => void][] = [];     // [frets, shown, pick]
  let gripNow: Voicing | null = null;                     // the one shape drawn, said under the neck (RNA4)
  if (v === 'chord' && shapeOn) {
    // the first shape in the box (boxShapes' order); in all boxes, each box's own
    const inThis = shapesIn![all.indexOf(bx)], pickV = shownIn(all.indexOf(bx));
    if (!allOn) gripNow = up ? copyV : pickV;
    // (and in the box's copy, the same shape an octave up; with all boxes on, in every copy)
    const upV = allOn ? null : copyV, upAll = allOn ? upOf.filter((q): q is Voicing => !!q) : [];
    const shown: Voicing[] = [...(allOn ? all.map((_, i) => shownIn(i)).filter((q): q is Voicing => !!q) : pickV ? [pickV] : []), ...(upV ? [upV] : []), ...upAll];
    for (const w of shown) {
      w.frets.forEach((f, s) => { if (f !== null) { bold.set(`${s},${f}`, mod(TUNING[s] + f, 12)); if (w === upV || upAll.includes(w)) again.add(`${s},${f}`); if (up !== undefined && lowV && (w === upV) !== up) away.add(`${s},${f}`); } });
      // the hand on it: a barre where the index lies across strings (F 133211, and xx3211's two top strings)
      const g = heldBy(w.frets) ?? [], on1 = g.flatMap((k, s) => (k === 1 ? [s] : []));
      // (one box only: in all boxes the five shapes overlap, the fingers are not shown, and a barre's line reads as a
      // stray link between far notes)
      if (on1.length > 1 && !allOn) {
        const bf = w.frets[on1[0]]!;
        under.push(S('line', { x1: x(bf), y1: y(on1[0]), x2: x(bf), y2: y(on1[on1.length - 1]), class: 'fd-barre' + (up !== undefined && lowV && (w === upV) !== up ? ' away' : '') }));
      }
      if (st.fingers && !allOn) g.forEach((k, s) => { if (k !== null && !(k === 1 && s !== on1[0])) fingerAt.set(`${s},${w.frets[s]}`, k); });
    }
    // (a muted string's mark at the nut is the shape's there; past the last fret, the copy's, which is next to it)
    if (!allOn && pickV) pickV.frets.forEach((f, s) => { if (f === null) muted.push(s); });
    if (!allOn && upV) { mutedFar = upV.frets.flatMap((f, s) => (f === null ? [s] : [])); if (!pickV) muted.push(...mutedFar); }
    // the neck shows the shape; under it only what it cannot: that no shape fits here
    // (no shape here: its box is dimmed, its name saying why.) The other shapes this box holds: numbered beside
    // Chord Shape in the row over the neck
    if (!allOn && inThis.length > 1) inThis.forEach((w, i) => alts.push([fretString(w), w === pickV, () => { setPick(c!, `${bx.lo}`, i); }]));
  }
  if (v === 'chord' && triadsOn) {
    // the chord's triads in close position on a string set (or all four), every inversion
    if (triT) {
      const t = triT, drawn: typeof here = [], mine = new Set(triNow?.frets.map((f, i) => `${triNow.set + i},${f}`));
      for (const tr of here) {
        if (setNow === null || (setNow >= 0 && tr.set !== setNow)) continue;
        tr.frets.forEach((f, i) => {
          const at = `${tr.set + i},${f}`;
          if (!bold.has(at)) { bold.set(at, pcAt(tr.set + i, f)); if (shapeOn) tri.add(at); }
          if (!allOn && copy && inBox(tr.frets, copy) && !inBox(tr.frets, bx)) again.add(at);
          if (triNow && !mine.has(at)) away.add(at);
        });
        const ln = S('polyline', { points: tr.frets.map((f, i) => `${x(f)},${y(tr.set + i)}`).join(' '), class: 'fd-link' + (triNow && tr !== triNow ? ' away' : '') });
        ln.append(S('title', {}, INV[tr.inv] + (tr.stretch ? `: ${STRETCH}` : ''))); under.push(ln);
        linked.push(tr); if (advanced) tagged.push(tr);       // its inversion tagged once every dot is placed (below)
        drawn.push(tr);
      }
      if (triGrip && st.fingers) (heldBy(triGrip) ?? []).forEach((k, s) => { if (k !== null) fingerAt.set(`${s},${triGrip[s]}`, k); });
      if (triRow.length > 1) triRow.forEach((tr, i) => alts.push([fretString({ frets: Array.from({ length: 6 }, (_, s) => tr.frets[s - tr.set] ?? null) } as Voicing), tr === triBase, () => { setPick(c!, triKey, i); }]));
      // (a root-position diminished triad on a low set is drawn, and said to be a stretch: decision 29)
      if (drawn.some(tr => tr.stretch)) caption.push(H('p', { class: 'cc-note' }, `Root position on strings ${[...new Set(drawn.filter(tr => tr.stretch).map(tr => SETS[tr.set]))].join(' and ')}: ${STRETCH}.`));
      if (own.length > 1) caption.push(H('div', { class: 'alts ds-pick', title: 'Which of the triads in it' }, 'Triad',
        seg('Triad', own.map((q, i) => [String(i), q.name] as const), String(own.indexOf(t)), q => { setPick(c!, 'triad', +q); redraw(); })));
    } else caption.push(H('p', { class: 'cc-shape' }, `${c!.name} holds no triad.`));
  }

  // (a string a triad shown plays is not muted: the shape's x marks only what nothing on the neck plays, so with the
  // triads on 5–3 over a shape on the top four strings, the 5th string carries the triad's note and no x; Zahid,
  // 2026-12-15)
  if (linked.length) {
    const plays = new Set(linked.flatMap(tr => tr.frets.map((_, i) => tr.set + i)));
    const keep = (xs: number[]) => xs.filter(st => !plays.has(st));
    muted.splice(0, muted.length, ...keep(muted));
    if (mutedFar) mutedFar = keep(mutedFar);
  }
  const hand = both ? fingerMoves(both.a, both.b) : null;
  if (both) { for (const m of [bold, fingerAt]) m.clear(); for (const m of [tri, again, away]) m.clear(); under.length = tagged.length = linked.length = muted.length = 0; mutedFar = null;
    for (const m of both.moves) for (const f of [m.from, m.to]) if (f !== null) bold.set(`${m.s},${f}`, pcAt(m.s, f));
    // (a finger laid across several strings, in each of the two)
    if (hand) for (const [fr, cls] of [[both.a, 'from'], [both.b, 'to']] as const) { const on1 = heldBy(fr)!.flatMap((k, s) => (k === 1 ? [s] : []));
      if (on1.length > 1) under.push(S('line', { x1: x(fr[on1[0]]!), y1: y(on1[0]), x2: x(fr[on1[0]]!), y2: y(on1[on1.length - 1]), class: `fd-barre ${cls}` })); } }
  // ---- the dots: the backdrop (the key's notes, small and dim), then the notes shown
  const label = nameOf;
  // the key's home note: the map's mark, a red star, at the dot's upper left (clear of the finger badge and the
  // inversion tag at its right); red rings are the avoid notes', a red fill the 1
  let homeSeen = false;
  const keepOff: [number, number, number][] = [], homes: [number, number, number][] = [];     // [x, y, the dot's radius]: each star placed once all is drawn
  // (over a chord alone: with the scale shown its red 1 is home already, F176)
  const homeStar = (cx: number, cy: number, r: number) => { if (v === 'scale' && !twin && pcOf(scaleRoot) === homePc) return; homeSeen = true; homes.push([cx, cy, r]); };
  for (let s = 0; s < 6; s++) for (let f = 0; f <= LAST_FRET; f++) {
    const pc = pcAt(s, f);
    if (bold.has(`${s},${f}`) || !backPcs.includes(pc) || (f === 0 && muted.includes(s))) continue;
    // Advanced: the chord scale's avoid notes ringed red (a half step over a chord tone, they clash if held); not in
    // the blues, where the 4 over I7 is a staple
    // (only for a chord of the key, whose scale is one of the key's modes: an outside chord has no context to clash
    // with; and only where the chord is shown, its box, as its shape)
    const av = advanced && !both && v === 'chord' && !bl && sc && !less && !sc.outside && (allOn || inside(f)) ? sc.notes.find(n => n.avoid && pcOf(n.name) === pc) : undefined;
    const cls = (pc === homePc ? ' home' : '') + (av ? ' avoid' : '');
    const dot = S('circle', { cx: x(f), cy: y(s), r: DIM, class: 'sc-dot dim' + cls });
    if (av) { dot.append(S('title', {}, `${pretty(av.name)}, the ${av.label}: an avoid note over ${c!.name}`)); avoidSeen = true; }
    svg.append(dot,
      S('text', { x: x(f), y: y(s) + 3, class: 'sc-lab dim' + cls, 'text-anchor': 'middle' }, label(pc)));
    if (pc === homePc) homeStar(x(f), y(s), DIM);
  }
  // (marked, but not of the scale on show: small, ringed as the notes that take another's place are)
  const extra = [...(seventh ? [seventh] : []), ...(v === 'scale' && five && c ? c.notes.map(n => pretty(n)).filter(n => !showPcs.includes(pcOf(n))) : [])];
  for (let s = 0; s < 6; s++) for (let f = 0; f <= LAST_FRET; f++) { const n = (allOn || inside(f)) && extra.find(n => pcOf(n) === pcAt(s, f)); if (!n) continue;
    const g = S('g', { class: 'sc-extra' }); g.append(S('title', {}, seventh ? `${n}: the raised 7th, from ${names[2]} and ${names[2]}7` : `${n}: in ${c!.name}, not in the pentatonic`), S('circle', { cx: x(f), cy: y(s), r: DIM, class: 'sc-dot extra' }), S('text', { x: x(f), y: y(s) + 3, class: 'sc-lab extra', 'text-anchor': 'middle' }, n)); svg.append(g); }
  svg.append(...under);
  // a muted string: a red x at both its ends, by the nut and past the last fret, so it reads from anywhere on the neck
  // and its line dotted (the frame draws the six strings low E first)
  const strs = svg.querySelectorAll('.fd-str');
  const far = mutedFar ?? muted;
  for (const s of muted) if (far.includes(s)) strs[s]?.classList.add('muted');
  const xMark = (cx: number, s: number) => { const cy = y(s); svg.append(S('path', { d: `M${cx - 3.5} ${cy - 3.5}l7 7M${cx + 3.5} ${cy - 3.5}l-7 7`, class: 'fd-x' })); };
  for (const s of new Set([...muted])) xMark(X0 - 14, s);
  for (const s of new Set([...far])) xMark(wire(LAST_FRET) + 11, s);
  // the first chord in its color, the second in its own, as on the map (F107); a note both have on the same string stays, in
  // both rings; an arrow for each finger, with its number, from where it is to where it goes: in the ink of the finger numbers,
  // since the map's blue arrows are notes (F201, F206). What the notes do is said in words (shapeMoves.ts): by string they are neither the voices nor the fingers
  if (both) {
    const as = (ch: TypedChord, pc: number) => { const i = ch.notes.findIndex(n => pcOf(n) === pc); return i < 0 ? ['', ''] : [pretty(ch.notes[i]), ch.formula[i]]; };
    const dot = (s: number, f: number, cls: string, name: string, iv: string, tip: string) => { const g = S('g', { class: `sc-note tr ${cls}` });
      g.append(S('title', {}, `${tip} (string ${6 - s}, fret ${f})`), S('circle', { cx: x(f), cy: y(s), r: cls === 'held' ? DOT + 1.1 : DOT, class: 'sc-dot tr-dot' }), ...(cls === 'held' ? [S('circle', { cx: x(f), cy: y(s), r: DOT - 2.3, class: 'tr-in' })] : []),   // (a light gap between the two, as on the map: F388)
       
        S('text', { x: x(f), y: y(s) + (iv ? 1 : 4.5), class: 'sc-lab', 'text-anchor': 'middle' }, name), S('text', { x: x(f), y: y(s) + 8.2, class: 'sc-iv', 'text-anchor': 'middle' }, iv)); svg.append(g);
      if (pcAt(s, f) === homePc) homeStar(x(f), y(s), DOT); };
    for (const { s, from, to } of both.moves) {
      const p = from === null ? null : as(both.ca, pcAt(s, from)), q = to === null ? null : as(both.cb, pcAt(s, to));
      if (from !== null && from === to) { dot(s, from, 'held', q![0], '', `${q![0]} stays: ${p![1]} of ${both.ca.name}, ${q![1]} of ${both.cb.name}`); continue; }
      if (from !== null) dot(s, from, 'from', p![0], p![1], `${p![0]}: ${p![1]} of ${both.ca.name}${to === null ? `; this string is not played in ${both.cb.name}` : ''}`);
      if (to !== null) dot(s, to, 'to', q![0], q![1], `${q![0]}: ${q![1]} of ${both.cb.name}${from === null ? `; this string is not played in ${both.ca.name}` : ''}`);
    }
    const spots = [...bold.keys()].map(k => { const [s, f] = k.split(',').map(Number); return [x(f), y(s)]; }), badges: number[][] = [], drawn1: number[][] = [];     // (drawn1: points along the arrows drawn so far)
    const clear = (px: number, py: number, r: number, but: number[][] = []) => Math.min(...spots.filter(q => !but.some(e => e[0] === q[0] && e[1] === q[1])).map(q => Math.hypot(q[0] - px, q[1] - py) - DOT - r), ...badges.map(q => Math.hypot(q[0] - px, q[1] - py) - 7 - r));
    const badge = (k: number, [cx, cy]: number[]) => { badges.push([cx, cy]); return [S('circle', { cx, cy, r: 6.6, class: 'fd-finger' }), S('text', { x: cx, y: cy + 3.4, class: 'fd-finger-n', 'text-anchor': 'middle' }, fingerName(k))]; };
    const where = (q: { s: number; f: number }) => `string ${6 - q.s}, ${q.f ? `fret ${q.f}` : 'open'}`;
    const ways = (hand ?? []).filter(m => m.how === 'slide' || m.how === 'jump');
    for (const m of ways) {
      const A = [x(m.from!.f), y(m.from!.s)], B = [x(m.to!.f), y(m.to!.s)], len = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(B[1] - A[1]) / len, -(B[0] - A[0]) / len], up = n[1] > 0 ? -1 : 1;
      // (the bend and the place of the number that keep both clear of the notes and of the other numbers)
      let best: { c: number[]; q: number[]; score: number } | null = null;
      const far = (px: number, py: number) => Math.min(99, ...drawn1.map(q => Math.hypot(q[0] - px, q[1] - py)));
      for (const bend of (len < 56 && m.how === 'jump' ? [54, -54, 66, -66, 44, -44] : [26, -26, 40, -40, 56, -56, 14, -14]).map(v => v * up)) { const c = [(A[0] + B[0]) / 2 + n[0] * bend, (A[1] + B[1]) / 2 + n[1] * bend], on = (t: number) => [0, 1].map(i => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * c[i] + t * t * B[i]);
        const pts = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map(on), line = Math.min(4, ...pts.map(q => clear(q[0], q[1], 1, [A, B]))), apart = Math.min(8, ...pts.map(q => far(q[0], q[1]))), edge = Math.min(0, c[1] / 2 + (A[1] + B[1]) / 4 - 8) + Math.min(0, c[0] / 2 + (A[0] + B[0]) / 4 - x(0));
        for (const t of [0.5, 0.42, 0.58, 0.34, 0.66]) { const q = on(t), room = clear(q[0], q[1], 6.6), score = Math.min(1, room) * 3 + Math.min(12, room) / 6 + line / 2 + apart / 4 + Math.min(8, far(q[0], q[1]) - 8) / 4 + edge - Math.abs(bend) / 200; if (!best || score > best.score + 1e-6) best = { c, q, score }; } }
      const { c, q } = best!, cut = (P: number[], by: number) => { const l = Math.hypot(c[0] - P[0], c[1] - P[1]); return [P[0] + (c[0] - P[0]) * by / l, P[1] + (c[1] - P[1]) * by / l]; }, P = cut(A, DOT + 1.5), Q = cut(B, DOT + 3), ang = Math.atan2(Q[1] - c[1], Q[0] - c[0]);
      const hd = (t: number) => `${(Q[0] - 6 * Math.cos(ang + t)).toFixed(1)} ${(Q[1] - 6 * Math.sin(ang + t)).toFixed(1)}`, g = S('g', { class: `tr-arrow ${m.how}` });
      g.append(S('title', {}, `Finger ${m.k}: ${where(m.from!)} → ${where(m.to!)}${m.how === 'slide' ? '; it can slide along the string' : ''}`), S('path', { d: `M${P[0].toFixed(1)} ${P[1].toFixed(1)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${Q[0].toFixed(1)} ${Q[1].toFixed(1)}`, class: 'tr-line' }), S('path', { d: `M${hd(0.5)}L${Q[0].toFixed(1)} ${Q[1].toFixed(1)}L${hd(-0.5)}`, class: 'tr-line head' }), ...badge(m.k, q));
      svg.append(g); for (let k = 0; k <= 12; k++) { const t = k / 12; drawn1.push([0, 1].map(i => (1 - t) ** 2 * P[i] + 2 * t * (1 - t) * c[i] + t * t * Q[i])); }
    }
    // (a finger that stays, lifts or lands: its number alone, beside its note)
    for (const m of (hand ?? []).filter(m => !ways.includes(m))) { const at = (m.from ?? m.to)!, r = DOT + 4.2, q = [0, 180, 45, 135, -45, -135].map(d => [x(at.f) + r * Math.cos(d * Math.PI / 180), y(at.s) + r * Math.sin(d * Math.PI / 180)]).map((p, i) => ({ p, c: Math.min(1, clear(p[0], p[1], 6.6, [[x(at.f), y(at.s)]]), ...drawn1.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]) - 8)) - i / 100 })).sort((a, b) => b.c - a.c)[0].p;
      const g = S('g', { class: `tr-finger ${m.how}` }); g.append(S('title', {}, `Finger ${m.k} ${m.how === 'stay' ? 'stays' : m.how === 'lift' ? 'lifts' : 'comes down'}: ${where(at)}`), ...badge(m.k, q)); svg.append(g); }
    // (the home stars keep clear of the numbers and the arrows)
    keepOff.push(...badges.map(([bx1, by1]) => [bx1, by1, 7] as [number, number, number]), ...drawn1.map(([px, py]) => [px, py, 1.5] as [number, number, number]));
  }
  // (two scales: only what changes, the home's note in the first color and the other's in the second, as the two chords are, an arrow from one to the other)
  if (twin) for (const [[s, f], to] of steps2) { const ch = changes(twin).find(x => pcOf(x.from) === pcAt(s, f))!;
    const dot = (s: number, f: number, cls: string, name: string, iv: string, of: string) => { const g = S('g', { class: `sc-note tr ${cls}` }); g.append(S('title', {}, `${name}: ${iv} of ${of} (string ${6 - s}, fret ${f})`), S('circle', { cx: x(f), cy: y(s), r: DOT, class: 'sc-dot tr-dot' }), S('text', { x: x(f), y: y(s) + 1, class: 'sc-lab', 'text-anchor': 'middle' }, name), S('text', { x: x(f), y: y(s) + 8.2, class: 'sc-iv', 'text-anchor': 'middle' }, iv)); svg.append(g); };
    dot(s, f, 'from', ch.from, ch.was, homeScale); if (!to) continue; dot(...to, 'to', ch.to, ch.is, twin.name); if (to[0] !== s) continue;
    const way = Math.sign(to[1] - f), a = [x(f) + way * DOT * 0.7, y(s) - DOT * 0.8], b = [x(to[1]) - way * DOT * 0.7, y(s) - DOT * 0.8], m = (a[0] + b[0]) / 2, top = a[1] - 9, an = Math.atan2(b[1] - top, b[0] - m), hd = (t: number) => `${(b[0] - 5.5 * Math.cos(an + t)).toFixed(1)} ${(b[1] - 5.5 * Math.sin(an + t)).toFixed(1)}`;
    svg.append(S('path', { d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${m.toFixed(1)} ${top.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}M${hd(0.5)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}L${hd(-0.5)}`, class: 'tr-line' })); }
  if (!both && !twin) for (const [at, pc] of bold) {
    const [s, f] = at.split(',').map(Number);
    const cls = (pc === onePc ? ' one' : pc === homePc ? ' home' : '') + (tri.has(at) ? ' tri' : '') + (again.has(at) ? ' again' : '') + (v === 'scale' && pc !== onePc && moved.some(n => pcOf(n) === pc) ? ' moved' : '');
    const g = S('g', { class: 'sc-note' + cls + (away.has(at) ? ' away' : '') });
    g.append(S('title', {}, `${nameOf(pc)}: ${ivOf(pc)} from ${pretty(one)}${pc === homePc && pc !== onePc ? `; the key’s home` : ''} (string ${6 - s}, fret ${f})`),
      // the note's name over its interval, both in the dot
      S('circle', { cx: x(f), cy: y(s), r: DOT, class: 'sc-dot' + cls }),
      S('text', { x: x(f), y: y(s) + 1, class: 'sc-lab' + cls, 'text-anchor': 'middle' }, label(pc)),
      S('text', { x: x(f), y: y(s) + 8.8, class: 'sc-iv' + cls, 'text-anchor': 'middle' }, ivOf(pc)));
    const k = fingerAt.get(at);
    if (k) {     // the finger, a dark badge on the string at the dot's right, clear of every other note of the
      // shape (one note a string, the next string's 30px off); a barre's once, on its lowest string
      const bx_ = x(f) + DOT + 5.5, by = y(s);
      g.append(S('circle', { cx: bx_, cy: by, r: 7, class: 'fd-finger' }),
        S('text', { x: bx_, y: by + 3.5, class: 'fd-finger-n', 'text-anchor': 'middle' }, fingerName(k)));
      g.querySelector('title')!.textContent += `; finger ${k}`;
    }
    if (pc === homePc) homeStar(x(f), y(s), DOT);
    svg.append(g);
  }
  // Advanced: each triad's inversion (R, 1st, 2nd: the bass, on its lowest string, decides), by its middle note, in
  // the clearest of the spots around it: away from every dot, finger badge, triad line and other tag
  {
    const obst: [number, number, number][] = [];           // [x, y, radius]
    for (let s_ = 0; s_ < 6; s_++) for (let f = 0; f <= LAST_FRET; f++) {
      const at = `${s_},${f}`;
      if (bold.has(at)) obst.push([x(f), y(s_), DOT]);
      else if (backPcs.includes(pcAt(s_, f))) obst.push([x(f), y(s_), DIM]);
      const k = fingerAt.get(at);
      if (k) obst.push([x(f) + DOT + 5.5, y(s_), 7]);
    }
    const segs: [number, number, number, number][] = linked.flatMap(t => t.frets.slice(1).map((f, i) =>
      [x(t.frets[i]), y(t.set + i), x(f), y(t.set + i + 1)] as [number, number, number, number]));
    segs.push([X0, y(0), X0, y(5)]);                           // the nut
    if (!allOn) {                                              // the box's outline
      for (const b of [bx, ...(copy ? [copy] : [])]) {
        const { x1: bx1, x2: bx2, y1: t0, y2: t1 } = frameOf(b, y(5), y(0));
        segs.push([bx1, t0, bx2, t0], [bx1, t1, bx2, t1], [bx1, t0, bx1, t1], [bx2, t0, bx2, t1]);
      }
    }
    const segDist = (px: number, py: number, [ax, ay, bx2, by2]: [number, number, number, number]) => {
      const dx = bx2 - ax, dy = by2 - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      return Math.hypot(px - ax - t * dx, py - ay - t * dy) - 3;
    };
    const OFFS: [number, number][] = [[22, 0], [-22, 0], [20, -15], [-20, -15], [20, 15], [-20, 15], [0, -17], [0, 17]];
    for (const tr of tagged) {
      const mx = x(tr.frets[1]), my = y(tr.set + 1), R = 8;
      // on the fretboard: not out past the nut among the string names
      const clear = ([dx, dy]: [number, number]) => mx + dx < x(0) - 6 ? -Infinity : Math.min(...obst.map(([ox, oy, r]) => Math.hypot(mx + dx - ox, my + dy - oy) - r),
        ...segs.map(sg => segDist(mx + dx, my + dy, sg))) - R;
      const [dx, dy] = OFFS.reduce((b, o) => (clear(o) > clear(b) + 0.5 ? o : b), OFFS[0]);
      // (a sus triad has no 3rd to invert on: its tag names the note in the bass, the 4th or the 2nd, R7F10)
      const [tag, long] = invTag(triT?.pcs ?? stepsOf(''), tr.inv);
      const t = S('text', { x: mx + dx, y: my + dy + 4, class: 'inv-tag', 'text-anchor': 'middle' }, tag);
      t.append(S('title', {}, `${long}: ${tr.frets.map((f, i) => pretty(nameOf(pcAt(tr.set + i, f)))).join(' ')} from the bass`));
      invTags.push(t); obst.push([mx + dx, my + dy, R]);
    }
    // the home stars, at the corner of their dot clearest of the rest (the dot itself aside)
    obst.push(...keepOff);
    for (const [hx, hy, r] of homes) {
      const k = r * 0.95, sr = r > 10 ? 5.5 : 4.6;
      const corners: [number, number][] = [[-k, -k], [k, -k], [-k, k], [k, k]];
      const clear = ([dx, dy]: [number, number]) => Math.min(
        ...obst.filter(([ox, oy]) => ox !== hx || oy !== hy).map(([ox, oy, rr]) => Math.hypot(hx + dx - ox, hy + dy - oy) - rr),
        ...segs.map(sg => segDist(hx + dx, hy + dy, sg)));
      const [dx, dy] = corners.reduce((b, o) => (clear(o) > clear(b) + 0.5 ? o : b), corners[0]);
      starEls.push(S('path', { d: starPath(hx + dx, hy + dy, sr), class: 'home-star' }));
      obst.push([hx + dx, hy + dy, sr]);
    }
  }
  svg.append(...starEls);
  svg.append(...invTags);
  // the key to what Advanced marks on the neck, only what is drawn
  const neckKey = () => {
    const rootSeen = !both && [...bold.values()].includes(onePc);
    const news = v === 'scale' ? moved.filter(n => [...bold.values()].includes(pcOf(n)) && pcOf(n) !== onePc) : [];
    if (!homeSeen && !rootSeen && !extra.length && !avoidSeen && !invTags.length && !both) return null;
    const sw = (...k: SVGElement[]) => { const g = S('svg', { class: 'sw', viewBox: '0 0 28 16', width: 28, height: 16, 'aria-hidden': 'true' }); g.append(...k); return g; };
    const item = (k: SVGElement, t: string) => H('span', { class: 'item' }, k, H('span', {}, t));
    const ring = (cls: string) => sw(S('circle', { cx: 14, cy: 8, r: 6.5, class: `tr-key ${cls}` }), ...(cls === 'held' ? [S('circle', { cx: 14, cy: 8, r: 3.3, class: 'tr-in' })] : []));
    const items = [
      ...(both ? [item(ring('from'), both.ca.name), item(ring('to'), both.cb.name), ...(both.moves.some(m => m.from === m.to) ? [item(ring('held'), 'the same note on the same string: it stays')] : []),
        ...(hand ? [item(sw(S('circle', { cx: 14, cy: 8, r: 6.6, class: 'fd-finger' }), S('text', { x: 14, y: 11.4, class: 'fd-finger-n', 'text-anchor': 'middle' }, '1')), 'the finger, in a usual fingering: 1 index, 2 middle, 3 ring, 4 little')] : []),
        ...(hand?.some(m => m.how === 'slide' || m.how === 'jump') ? [item(sw(S('path', { d: 'M2 8h23M20 4l5 4-5 4', class: 'tr-line' })), 'where that finger goes')] : [])] : []),
      ...(homeSeen ? [item(sw(S('path', { d: starPath(14, 8, 7), class: 'home-star' })), `home: ${pretty(homeName)}${homeMode === keyMode || bl ? ', the key’s home note' : `, home of ${homeName} ${MODES[homeMode][0]}`}`)] : []),
      ...(rootSeen ? [item(sw(S('circle', { cx: 14, cy: 8, r: 7, class: 'key-root' })),
        `the 1: ${pretty(one)}, the ${v === 'chord' ? 'chord’s root' : 'scale’s first note'}`)] : []),
      ...(news.length ? [item(sw(S('circle', { cx: 14, cy: 8, r: 6.5, class: 'key-moved' })), `${news.join(', ')}: not in ${home.minor ? `${keyName.replace(/ minor$/, '')} natural minor` : keyName}`)] : []),
      ...(extra.length ? [item(sw(S('circle', { cx: 14, cy: 8, r: 5.5, class: 'sc-dot extra' })), seventh ? `${extra[0]}: the raised 7th, which the V brings` : `${extra.join(', ')}: in ${c!.name}, not in the pentatonic`)] : []),
      ...(avoidSeen ? [item(sw(S('circle', { cx: 14, cy: 8, r: 6.5, class: 'key-avoid' })),
        `avoid note: a half step above a chord tone, it rubs if held over ${c!.name}`)] : []),
      ...(invTags.length ? [item(sw(S('text', { x: 14, y: 12.5, class: 'inv-tag', 'text-anchor': 'middle' }, 'R')),
        triT && [2, 5].includes(mod(triT.pcs[1] - triT.pcs[0], 12)) ? 'R, 4th or 2nd, 5th: the triad’s note in the bass (a sus triad has no 3rd)'
          : 'R, 1st, 2nd: the triad’s inversion (root, 3rd or 5th in the bass)')] : []),
    ];
    // as the map's legend: a round button that opens or folds a card, under the neck's help mark (as before F62, at
    // Zahid's word); the card floats beside it, so it takes no room of its own
    const ic = legendIcon(); ic.setAttribute('width', '16'); ic.setAttribute('height', '16');
    const card = H('div', { class: 'legend nk-card' }, H('p', { class: 'gd-title' }, ic, 'Legend'), H('div', { class: 'keys' }, ...items));
    const btn = H('button', { type: 'button', class: 'lg-btn', 'aria-label': 'Legend of the neck' }, legendIcon());
    // open, the card goes where it hides least, beside its button: over the neck, or over the text, scored by how much of the text column, the box and the active dots it would cover
    const place = () => {
      if (card.hidden || !wrap.isConnected) return;
      card.style.maxHeight = `${innerHeight - 24}px`;
      // (level with its button, or as much higher as it takes to stand whole in the window; over the page, as the help card, so that no pane cuts it off)
      const host = wrap.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, top = Math.max(12, Math.min(host.top, innerHeight - h - 12)), nk = svg.getBoundingClientRect();
      const lefts = [34, -(w + 6)];   // beside its button, never at the neck's far end (Zahid, F62: it must read as the button's)
      const avoid: [DOMRect, number][] = [
        ...[...(wrap.closest('.dock-scale')?.querySelectorAll('.pc-puts > *, .ds-both > *') ?? [])].map(e => [e.getBoundingClientRect(), 3] as [DOMRect, number]),
        ...[...svg.querySelectorAll('.fd-box')].map(e => [e.getBoundingClientRect(), 1] as [DOMRect, number]),
        ...[...svg.querySelectorAll('circle:not(.dim)')].map(e => [e.getBoundingClientRect(), 2] as [DOMRect, number])];
      const cost = (l: number) => avoid.reduce((sum, [r, k]) => {
        const x = Math.max(0, Math.min(r.right, host.left + l + w) - Math.max(r.left, host.left + l)),
          y = Math.max(0, Math.min(r.bottom, top + h) - Math.max(r.top, top));
        return sum + k * x * y;
      }, 0) + (host.left + l < 0 || host.left + l + w > innerWidth ? 1e9 : 0);
      Object.assign(card.style, { position: 'fixed', right: 'auto', top: `${Math.round(top)}px`, left: `${Math.round(host.left + lefts.reduce((b, l) => cost(l) < cost(b) ? l : b))}px` });
    };
    const sync = () => { card.hidden = !nkLegendOpen; btn.setAttribute('aria-expanded', String(nkLegendOpen)); btn.title = nkLegendOpen ? 'Hide the legend' : 'The legend'; requestAnimationFrame(place); };
    btn.addEventListener('click', () => { nkLegendOpen = !nkLegendOpen; sync(); });
    const wrap = H('div', { class: 'nk-legend' }, btn, card);
    placeLegend = place; syncNk = sync;
    sync();
    return wrap;
  };

  // ---- the controls, beside the neck, the same in every state (what does not apply is dimmed): the shape;
  // the triads with their strings, the low strings first, as players look for them; the fingers on the shape
  const pressed = (l: string, on: boolean, tip: string, go: () => void, off = false) => {
    const b = H('button', { type: 'button', 'aria-pressed': String(on), title: tip, ...(off ? { 'aria-disabled': 'true', class: 'off' } : {}) }, l);
    b.addEventListener('click', () => { if (!off) set(go)(); });
    return b;
  };
  /** a settled row of choices, with its name before it */
  const row = (label: string, title: string, ...bs: HTMLElement[]) => H('span', { class: 'ds-pick', title }, H('span', { class: 'dl' }, label), H('div', { class: 'seg small', role: 'group', 'aria-label': label }, ...bs));
  // a grip players are taught is named as one; any other shape only as a shape that fits (RR3.5: say less)
  const shapes = alts.length > 1 ? [row('Shape', triadsOn ? 'The triads on these strings in this box' : 'The shapes of the chord in this box: a standard grip first, where one fits',
    ...alts.map(([fr, on, go], i) => pressed(String(i + 1), on, `Shape ${i + 1} of ${alts.length} in this box: ${fr}${!triadsOn && isStandard(chartFrets(fr)) ? ', a standard grip' : ''}`, go)))] : [];
  let groups: HTMLElement[] = [];
  if (v === 'chord' && triadsOn) {
    // the strings this chord's triads are on, the low string first, as players look for them: a menu where Bass is for the full chord (F209)
    const cur = both ? st.set : setNow ?? st.set, sel = H('select', { 'aria-label': 'Strings' }, ...[0, 1, 2, 3, -1].map(k => H('option', { value: String(k), ...(k === cur ? { selected: '' } : {}),
      ...(k !== cur && (both ? k < 0 : !!triT && (k < 0 ? !here.length : !hasSet[k])) ? { disabled: '' } : {}) }, k < 0 ? 'All' : SETS[k]))) as HTMLSelectElement;
    sel.addEventListener('change', set(() => { st.set = Number(sel.value); }));
    groups = [H('label', { class: 'dbass', title: `The three strings ${c!.name}’s triads are on, 6 the low E${both ? '' : '. Dim: none on those in this box'}` }, H('span', { class: 'dl' }, 'Strings'), sel), ...shapes];
  } else if (v === 'chord') {
    groups = [...shapes];
    // which of its notes is the lowest (F130, F144): here, because it changes the shape, the box and the strings
    if (o.bass && !less && c!.notes.length < 7) {
      const low = c!.bass ?? c!.root, sel = H('select', { 'aria-label': 'The note in the bass' }, ...c!.notes.map(n => H('option', { value: withBass(c!, n), ...(pcOf(n) === pcOf(low) ? { selected: '' } : {}) }, alsoPlain(pretty(n), o.key)))) as HTMLSelectElement;
      sel.addEventListener('change', () => { cardStays = true; o.bass!(sel.value); });
      groups.unshift(H('label', { class: 'dbass', title: 'The lowest note: the shapes shown are the ones that stand on it' }, H('span', { class: 'dl' }, 'Bass'), sel));
    }
  }
  // ---- the neck's subject (F77): what it draws, named over it, first in the row of its controls, so it stays with
  // the neck when the column beside it folds away: the chord in its symbol, or a move's two chords, source → target, in
  // their map colors (from, to: F107), one on the neck at a time, pressed; with the neck on
  // a scale, the scale's name, pressed, and a chord's chip turns the neck back to it. What is said about it (its grip,
  // notes, numbering and scale) is in a card under the notes button beside it
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  // the chord's scale, named: where it is one of the key's modes, a chip like theirs that turns the table to it
  const scaleRef = () => {
    const b = H('button', { type: 'button', class: 'mode-chip inline' + (chordModeIx === homeMode ? ' home' : ''), 'aria-pressed': 'false',
      title: chordModeIx === modePick ? 'Show it on the neck' : `Show ${names[chordModeIx]} ${MODES[chordModeIx][0]} on the neck, beside ${homeLabel}` }, H('b', {}, names[chordModeIx]), ` ${MODES[chordModeIx][0]}`);
    b.addEventListener('click', compare);
    return b;
  };
  const ownRef = () => { const b = H('button', { type: 'button', class: 'mode-chip inline own', title: `Show ${ownName} on the neck, beside ${homeLabel}` }, ownName!); b.addEventListener('click', compare); return b; };
  // (whether it is outside the key, and why it is there, is the panel's to say: here it is about the guitar, F210)
  // (its shape as drawn beside its name, small: x32010, F205. Written by the style sheet, so the name alone is the button's text)
  const chip = (name: string, role: 'sel' | 'other' | 'one', on: boolean, go: () => void, end = '') => {
    const fr = both ? (end === ' to' ? both.b : both.a) : on ? (triadsOn ? triGrip : gripNow?.frets) : null, grip = fr ? fretString({ frets: fr } as Voicing) : '';
    const b = H('button', { type: 'button', class: `pc ${role}${end}`, 'aria-pressed': String(on),
      title: `Show ${name} on the neck`, ...(grip ? { 'data-grip': grip, 'aria-label': `${name}, ${grip}` } : {}) }, name);
    b.addEventListener('click', go);
    return b;
  };
  // the scale (or mode) picked, first: the neck's other subject, a tab like the chord's
  const homeLabel = cap(beginner && !bl ? `the ${keyName} scale` : bl ? scaleName : `${names[modePick]} ${MODES[modePick][0]}`), scaleLabel = cmp?.name ?? (follows ? over!.name : homeLabel);
  /** what is only looked at (F184): a broken outline, and a ✕ of its own. What the user put there has neither */
  const passing = (b: HTMLElement, name: string, close: () => void) => { const x = closeButton(`Take ${name} away`, `Take ${name} away`); x.addEventListener('click', close);
    return H('span', { class: `pc-temp${b.getAttribute('aria-pressed') === 'true' ? ' on' : ''}${b.classList.contains('scale') ? '' : b.classList.contains('to') ? ' to' : ' from'}` }, b, x); };
  const scaleChip = H('button', { type: 'button', class: `pc scale${twin ? ' tw from' : ''}`, 'aria-pressed': String(v === 'scale' && !cmp && !follows), title: `Show ${homeLabel} on the neck` }, homeLabel);
  scaleChip.addEventListener('click', () => { view = 'scale'; besideOn = besideBoth = false; if (over) homeKept = overId; redraw(); });
  // (the scale over the chord on show, beside the home's: it comes and goes with the chord, so it has no ✕)
  const overChip = over && !five && !(beside && !beginner) ? H('button', { type: 'button', class: 'pc scale', 'aria-pressed': String(follows), title: `The scale over ${c!.name}: ${over.out.join(' ')} in place of ${over.gone.join(' ')}` }, over.name) : null;
  overChip?.addEventListener('click', () => { homeKept = ''; besideOn = false; redraw(); });
  const second = beside && !bl && !beginner ? H('button', { type: 'button', class: `pc scale${twin ? ' tw to' : ''}`, 'aria-pressed': String(!!cmp || !!twin), title: beside.own ? `${beside.name}, to compare: home stays where it is` : `The scale of ${beside.over}, to compare: home stays where it is` }, beside.name) : null;
  second?.addEventListener('click', () => { view = 'scale'; besideOn = true; besideBoth = false; redraw(); });
  const besideChip = second ? [passing(second, beside!.name, () => { beside = null; besideOn = false; redraw(); })] : [];
  const chips: (HTMLElement | SVGElement)[] = [scaleChip];
  if (c) chips.push(H('span', { class: 'pc-rule', 'aria-hidden': 'true' }));
  if (o.pair) {
    const pr = o.pair;
    pr.items.forEach((it, i) => {
      if (i && pr.arrow) {
        // (as long as the room between the two names: its line is drawn by the box, only the head is a picture)
        const head = S('svg', { viewBox: '0 0 8 12', width: 8, height: 12 }); head.append(S('path', { d: 'M2 2l4.5 4L2 10', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        chips.push(H('span', { class: 'pc-arrow', 'aria-hidden': 'true' }, head));
      }
      const b = chip(it.name, it.role, v === 'chord' && pr.on === i, () => { view = 'chord'; if (pr.on === i) redraw(); else pr.pick(i); }, i ? ' to' : ' from');
      b.dataset.goes = it.name; chips.push(it.close ? passing(b, it.name, it.close) : b);
    });
  } else if (c) { const b = chip(c.name, 'one', v === 'chord', () => { view = 'chord'; redraw(); }); chips.push(o.close ? passing(b, c.name, o.close) : b); }
  // the words about it, line by line
  // (the grip drawn, and whether players are taught it or it is only a shape that fits, RNA4; and the chord's notes it
  // leaves out, said: C11 without its 3rd, Cm13 without its 5th and 11, decision 24)
  const sounded = gripNow ? new Set(gripNow.frets.flatMap((f, s) => (f === null ? [] : [pcAt(s, f)]))) : new Set<number>();
  const left = gripNow && c ? c.formula.filter((_, i) => !sounded.has(pcOf(c.notes[i]))) : [];
  // (of the two together: outside, under the names; of the one chord: in its card, F228)
  const lines: (string | Node)[][] = [], mineSaid: (string | Node)[][] = []; let work: Record<'voices' | 'hand', HTMLElement[]> | null = null;     // (the tables behind the two totals: what the voices do, how far the fingers go)
  if (v === 'chord') {
    if (gripNow) mineSaid.push([H('span', { class: 'ds-grip' }, `${isStandard(gripNow.frets) ? 'A standard grip' : 'A shape that fits'}${left.length ? `, without its ${left.map(ordinal).join(' and ')}` : ''}`)]);
    if (both) {
      const v = voiceSaid(both.ca, both.a, both.cb, both.b, o.key), n = `${v.total} half step${v.total === 1 ? '' : 's'}`, ls = nextShapes(), more = !!ls?.better, vl = beginner ? null : v.vl, code = (g: Frets) => H('span', { class: 'gr' }, `(${fretString({ frets: g } as Voicing)})`);
      const see = (of: 'voices' | 'hand') => { const b = H('button', { type: 'button', class: 'vl-see', 'data-of': of, 'aria-expanded': 'false' }, 'see why'); let shut = false; b.addEventListener('pointerdown', () => { shut = shutOf === of; }); b.addEventListener('click', () => { whyOpen = whyOpen === of || shut ? '' : of; shut = false; syncWhy(); }); return b; };
      const row = (cells: string[], cls = '', tag: 'td' | 'th' = 'td') => H('tr', { class: cls }, ...cells.map(x => H(tag, {}, x)));
      const voices = [H('table', {}, row([both.ca.name, both.cb.name, 'Half steps'], '', 'th'), ...[...v.rows].reverse().map(x => row([x.from || '–', x.to || '–', !x.from ? 'comes in' : !x.to ? 'drops out' : x.by ? steps(x.by) : 'stays'], x.by ? 'go' : '')), row(['Total', '', String(v.total)], 'sum')),
        ...(vl === null ? [] : [H('p', {}, H('b', {}, `Least possible: ${vl}`), ` (VL). ${v.least}, octaves aside.`)])];
      const far = fingerTravel(both.a, both.b), so = (n: number, what: string) => (n ? [`${n} ${what}${n > 1 ? 's' : ''}`] : []);
      work = { voices, hand: !hand ? [] : [H('table', { class: 'of-hand' }, row(['Finger', 'Goes', 'Travel'], '', 'th'), ...hand.map(m => { const f = m.from && m.to ? Math.abs(m.from.f - m.to.f) : 0, s = m.from && m.to ? Math.abs(m.from.s - m.to.s) : 0, d = m.how === 'lift' || m.how === 'land' ? 1 : f + s;
        return row([String(m.k), m.how === 'lift' ? 'lifts' : m.how === 'land' ? 'comes down' : [...so(f, 'fret'), ...so(s, 'string')].join(', ') || 'stays', String(d)], d ? 'go' : ''); }), row(['Total', '', String(far)], 'sum')),
        H('p', {}, 'A fret or a string is 1; so is a finger that lifts or comes down. The app’s own count.')] };
      lines.push([H('b', {}, beginner ? 'The voices' : 'Voice leading'), ...(beginner ? [] : [info('vl')]), ' total ', H('b', { class: more ? 'vl-more' : '' }, n), vl === null ? '' : vl < v.total ? `, least possible is ${vl} (VL)` : ', the least possible (VL)', ' ', see('voices')]);
      if (hand && ls?.travel) lines.push([H('b', {}, beginner ? 'The fingers' : 'Finger travel'), ' total ', H('b', { class: `ft${ls.lighter ? ' vl-more' : ''}` }, String(far)), ls.lighter ? `, least on this neck is ${ls.travel}` : ', the least on this neck', ' ', see('hand')]);
      else if (hand) lines.push([H('b', {}, beginner ? 'The fingers' : 'Finger travel'), ' total ', H('b', { class: 'ft' }, String(far)), ' ', see('hand')]);
      if (ls?.offers.length) lines.push([`${ls.into ? 'Into' : 'From'} this ${ls.fixed.name} `, code(ls.into ? both.b : both.a), ', show me ', ...ls.offers.flatMap((b, i) => (i ? [' or ', b] : [b]))]);
      if (ls?.smooth && !ls.better && (v.vl === null ? triadsOn : v.vl < v.total)) lines.push([`The smoothest ${ls.moving.name} ${ls.into ? 'into' : 'from'} this ${ls.fixed.name}`]);
      lines.push(...[...v.pulls, ...v.more].map(l => [l]), ...(hand ? [] : [['No fingering to offer for one of these, so no arrows']])); }
    else if (st.both && other) lines.unshift([triadsOn ? 'No triads to move between here' : `No shape of ${myGrip ? other.name : c!.name} in this box: try another`]);
    if (triNow && triT) mineSaid.push([H('span', { class: 'ds-grip' }, `${triT.name} in ${invTag(triT.pcs, triNow.inv)[1].replace(/^the (.*) in the bass$/, 'close position, its $1 in the bass')}`)]);
    mineSaid.push([`Notes: ${c!.notes.map(n => alsoPlain(pretty(n), o.key)).join(' ')}`]);
    // (which scale players use over the three chords is said once, with the scales, under the list: F75)
    // (the numbers count from its root, as the legend says; an unnamed chord's 1 is said here)
    if (!beginner) mineSaid.push([H('span', { class: 'ds-how' }, ...(less ? [`Numbered from ${pretty(one)}`]
      : blDom ? [`Scale: ${sc!.name.replace(/ \(.*\)$/, '')}, ${sc!.how}`]
      : ['Scale: ', chordModeIx < 0 ? ownName ? ownRef() : sc!.name : scaleRef(), `, ${sc!.how}`]))]);
  } else {
    for (const t of about) lines.push([t]);
  }
  const subjectName = v === 'chord' ? (pr0 => pr0 ? pr0.items[pr0.on].name : c!.name)(o.pair) : scaleLabel;
  // (what the triads drawn need said comes with it; their choice, where there are two, stays with the controls)
  for (const e of caption) if (!(e as HTMLElement).classList.contains('alts')) (v === 'chord' ? mineSaid : lines).push([H('span', { class: 'cc-said' }, e.textContent ?? '')]);
  const said = H('div', { class: 'ds-what' }, ...lines.map((l, i) => H('span', { class: 'said' }, ...l, ...(!i && v === 'scale' && five ? [info(five.kb)] : []))));      // (what the neck is, the ? beside it says)
  const moreB = H('button', { type: 'button', class: 'nk-more', hidden: '' }), note = H('div', { class: 'nk-note', role: 'note', 'aria-label': `About ${subjectName} on the neck` }, said, moreB, ...(work ? [H('div', { class: 'vl-why', role: 'dialog' })] : [])); if (!work && !probing) whyOpen = '';
  syncWhy = () => { const card = note.querySelector('.vl-why'), k = whyOpen; card?.classList.toggle('open', !!k && !!work?.[k].length); if (k && work) { card?.setAttribute('aria-label', k === 'hand' ? 'Why: the fingers' : 'Why: the voices'); card?.replaceChildren(...work[k]); } note.querySelectorAll<HTMLElement>('.vl-see').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.of === k))); }; syncWhy();
  syncNote = () => { note.classList.toggle('open', noteOpen); moreB.hidden = !noteOpen && said.scrollHeight <= said.clientHeight + 2; moreB.textContent = noteOpen ? 'less' : 'more'; moreB.setAttribute('aria-expanded', String(noteOpen)); };
  moreB.addEventListener('click', () => { noteOpen = !noteOpen; syncNote(); });
  requestAnimationFrame(() => syncNote());
  // a chord as it stands on the neck, into the Composer; and in place of the one chosen there, where that is this chord
  // (a triad goes in under its own name, over the note it has lowest: E/G♯. With several on show, on every set of strings or in every
  // box, none is the one: the button is dim and says so)
  /** the arrow on a chord's name, which opens its card; the other of the two is turned to first */
  const opener = (name: string, i: number, on: boolean) => {
    const b = H('button', { type: 'button', class: `pc-open${on ? ' on' : ''}`, 'aria-haspopup': 'dialog', 'aria-expanded': String(on && cardOf === name), 'aria-label': `${name}: its bass, its shape and its notes`, title: `${name}: its bass, its shape and its notes (or right-click its name)` }, drawn('M3.5 6l4.5 4.5L12.500 6'));
    const go = (open: boolean) => { cardOf = open ? name : ''; if (on || !o.pair) redraw(); else o.pair.pick(i); };
    b.addEventListener('click', () => go(cardOf !== name));
    return { b, open: () => go(true) };
  };
  const putsOf = (c: TypedChord, fr: Frets | null): HTMLElement[] => {
    if (!o.take) return [];
    const not = (tip: string) => { const b = addButton('', () => {}, 'put off'); b.title = tip; b.setAttribute('aria-label', tip); b.setAttribute('aria-disabled', 'true'); return [b]; };
    // (triads are for the neck: a song takes whole chords, until it can play notes one at a time, F363)
    if (triadsOn) return not('The Composer takes whole chords: press Full to add this one');
    if (allOn) return not('Several shapes are on show: pick one box to add one');
    const old = fr && o.canTake?.(c, fr), out = [addButton(`${c.name}${fr ? ', in this shape,' : ''}`, () => { o.take!(c, fr); redraw(); }, 'put')];
    if (old) { const tip = `Use this shape for the ${old} chosen in the Composer`, b = H('button', { type: 'button', class: 'takeb swapin', title: tip, 'aria-label': tip }, drawn(SWAP_IN)); b.addEventListener('click', () => { o.reshape!(c, fr!); redraw(); }); out.push(b); }
    return out;
  };
  // beside the neck, from the top (F181): the sound, which is for all that is played; two tabs, the scale and the chord, one at a
  // time; and under a line what is that tab's own, and what is said of it. The help and the legend are against the neck's top left, as at the map's
  const tabs = tabsOn(v);
  const fingersOff = v !== 'chord' || allOn || !both && triadsOn && !triNow, fingers = H('div', { class: 'seg small' }, pressed('Fingers', both ? !!hand : st.fingers, fingersOff ? 'The fingers to play with: they show on one shape in one box' : both ? 'Transition shows which finger goes where, so the fingers are always on with it' : 'The fingers to play the shape with: 1 index, 2 middle, 3 ring, 4 little', () => { st.fingers = !st.fingers; }, fingersOff || !!both));
  // (all seven notes, or the pentatonic in them: the blues has its own three scales to pick from, over the map)
  const pent = pentatonicOf(mp);
  const howMany = H('div', { class: 'seg small', role: 'group', 'aria-label': 'How much of the scale' }, pressed('Full', !five, 'All seven notes of the scale', () => { if (cmp) cmp.five = false; else st.five = false; }),
    pressed('Pentatonic', !!five, pent ? `The ${pretty(modeRoot)} ${pent.name}: ${pent.at.map(k => pretty(names[(mp + k) % 7])).join(' ')}` : 'Locrian has no perfect 5th, so neither pentatonic lies in it', () => { if (cmp) cmp.five = true; else st.five = true; }, !pent));
  // (the same for the chord: its full shapes, or the triads in it, one or the other, F183)
  const howFull = H('div', { class: 'seg small', role: 'group', 'aria-label': 'How much of the chord' }, pressed('Full', !triadsOn, 'The whole chord, in the shapes it takes', () => { st.triads = false; delete asked?.triads; delete askedTo?.triads; }),
    pressed('Triads', triadsOn, less ? 'No triads are named in these notes' : 'Three notes on three strings side by side, in every inversion', () => { st.triads = true; delete asked?.triads; delete askedTo?.triads; }, less && !triadsOn));
  // where a control stands says what it is for: over the names, what holds for both of the two (chords: full or triads, on which
  // strings; the fingers); under them, what is the picked one's own (its bass, its shape, how much of the scale)
  // (with two chords: both at once. In one box and, for triads, on one set of strings: a shape goes to a shape)
  const way = o.pair ? [H('div', { class: 'seg small' }, pressed('Transition', st.both, `Both chords on the neck, and which finger goes where from ${o.pair.items[0].name} to ${o.pair.items[1].name}`, () => { st.both = !st.both; if (st.both) { st.all = false; if (st.set < 0) st.set = 3; } }))] : [];
  // (another scale beside the home's, F358: a mode of the same home from here, any key or mode by a click with a key held; the two are turned between as two chords are, and looked at together)
  const twoB = beside && !bl && !beginner ? [H('div', { class: 'seg small' }, pressed('Transition', !!twin, `Only the notes that change from ${homeLabel} to ${beside.name}, on the neck together`, () => { besideBoth = !besideBoth; }))] : [];
  // (in the order of the degrees they are from, each with the plain scale it is nearest and what it changes there, and the major key whose notes it has, F366)
  const pickScale = (e: MouseEvent) => openMenu(`The modes of ${pretty(mine)}`, parallelModes(names[modePick]).map((m, i) => ({ name: `${pretty(mine)} ${m.name}`, off: i === modePick, tag: { text: m.quality, cls: { Major: 'maj', Minor: 'min', Diminished: 'dim' }[m.quality]! },
    note: `${pretty(mine)} ${m.kind ? 'minor' : 'major'}${m.is.length ? ` with ${m.was.join(' ')} → ${m.is.join(' ')}` : ''}${m.parent === names[modePick] ? '' : ` · ${m.written ? 'notes of' : 'sounds as'} ${pretty(m.parent)} major`}${i === modePick ? ' · on the neck' : ''}`, go: () => { putBeside(names[modePick], i, m.notes); redraw(); } })), e, 'compare');
  const compareB = bl || beginner ? [] : [(() => { const b = H('button', { type: 'button', class: 'btn-quiet ds-compare', 'aria-haspopup': 'menu', title: `Put another scale beside ${homeLabel}` }, 'Compare', drawn('M3.5 6l4.5 4.5L12.500 6')); b.addEventListener('click', pickScale); return b; })(),
    info({ title: 'Two scales, compared', summary: `Pick another mode of ${pretty(mine)} here, or ${keys('cmd')}-click any key or mode at the top: it stands beside yours, and home stays. Press either one’s name to see it; Transition shows only the notes that change.` })];
  const line = (...k: (HTMLElement | SVGElement)[]) => H('div', { class: 'ds-row' }, ...k);
  // the chords in columns (F199): each name with its arrow, for what is its own (F228), and under it what puts it in the Composer as it
  // stands on the neck
  const alt3 = caption.filter((e): e is HTMLElement => (e as HTMLElement).classList.contains('alts'));
  const columns = () => {
    // (a triad is drawn as itself; the triad inside a bigger chord is not that chord's shape)
    const draws = (ch: TypedChord, fr: Frets | null) => { if (fr && !allOn && (!triadsOn || ch.notes.length === 3)) onNeck.push({ c: ch, frets: fr }); };
    const myFrets = both?.mine ?? (triadsOn ? triGrip : gripNow?.frets ?? null); draws(c!, myFrets);
    const cells = chips.slice(1).filter(e => !e.classList.contains('pc-rule')), arrow = cells.find(e => e.classList.contains('pc-arrow')), names = cells.filter(e => e !== arrow), on = o.pair?.on ?? 0;
    // (the other's shape, as it stands or would: what its own button adds)
    const so = o.pair ? readChord(o.pair.items[1 - on].name) : null, their = so?.ok ? both ? { frets: both.theirs, triad: both.theirTriad } : allOn ? { frets: null, triad: undefined } : (q => ({ frets: q.grip, triad: q.name }))(shapeOfOther(o, so.chord)) : null;
    if (so?.ok) draws(so.chord, their!.frets);
    if (their?.frets) { const b = (names[1 - on].classList.contains('pc') ? names[1 - on] : names[1 - on].querySelector('.pc'))!, g = fretString({ frets: their.frets } as Voicing); b.setAttribute('data-grip', g); b.setAttribute('aria-label', `${so!.ok ? so!.chord.name : ''}, ${g}`); }
    const roleOf = (i: number) => o.pair?.items[i].role ?? 'sel', handed = (i: number, ch: TypedChord | null, fr: Frets | null) => byHand(ch, fr, roleOf(i), fr ? `Change ${ch?.name ?? 'this'}’s shape by hand${i === on ? ' (or right-click a note of it)' : ''}` : allOn || triadsOn ? 'Several shapes are on show, or none: pick one to change it by hand' : `Put ${ch?.name ?? 'this'} on the strings by hand`, !fr && (allOn || triadsOn));      // (no shape of it here: made from an empty neck, F309)
    // (heard on the arrow itself, in the two shapes: F242)
    if (arrow && so?.ok && !allOn) { const mineFirst = on === 0, cs: [TypedChord, TypedChord] = mineFirst ? [c!, so.chord] : [so.chord, c!], fs: [Frets | null, Frets | null] = mineFirst ? [myFrets, their!.frets] : [their!.frets, myFrets]; arrow.removeAttribute('aria-hidden'); arrow.classList.add('heard'); arrow.append(changeButton(...cs, fs)); }
    if (o.grip && myFrets && !allOn) onMenu(svg, e => { if ((e.target as Element).closest('.sc-note')) open1(c!, myFrets, roleOf(on)); });
    return H('div', { class: `pc-grid${o.pair ? '' : ' solo'}` }, ...names.map((e, i) => {
      const mine = i === on, name = o.pair ? o.pair.items[i].name : c!.name, w = opener(name, i, mine), held = e.classList.contains('pc-temp') ? e : H('span', { class: `pc-own${e.classList.contains('to') ? ' to' : ' from'}${mine ? ' on' : ''}` }, e);
      if (held === e) e.querySelector('.x-close')!.before(w.b); else held.append(w.b);
      onMenu(held, w.open);
      const heard = mine ? myFrets : their?.frets ?? null, puts = mine ? putsOf(c!, myFrets) : so?.ok ? putsOf(so.chord, their!.frets) : [];
      return H('div', { class: `pc-cell c${i}${o.pair ? '' : ' pc-solo'}` }, H('div', { class: 'pc-top' }, held, ...(!i && arrow ? [arrow] : [])), H('div', { class: 'pc-puts' }, hearButton(name, allOn ? null : heard), ...puts, ...(o.grip ? [handed(i, mine ? c! : so?.ok ? so.chord : null, allOn ? null : heard)] : []))); }));
  };
  const said1 = (l: (string | Node)[]) => H('span', { class: 'said' }, ...l);
  if (!probing) { if (cardOf && c && cardOf !== c.name) cardOf = cardStays ? c.name : ''; cardStays = false; if (v !== 'chord') cardOf = ''; }
  const card = v === 'chord' ? H('div', { class: 'chord-card', role: 'dialog', 'aria-label': `${c!.name} on the guitar`, ...(cardOf ? {} : { hidden: '' }) }, H('b', { class: 'cc-name' }, c!.name),
    ...[...groups, ...alt3].map(e => H('div', { class: 'ds-line' }, e)), H('div', { class: 'cc-notes' }, ...mineSaid.map(said1))) : null;
  const subject = H('div', { class: 'ds-subject' }, ...(v === 'scale' ? [line(scaleChip, ...(overChip ? [overChip] : []), ...besideChip), ...(!bl && (!ownSc || beside?.own) ? [line(...(ownSc || twin ? [] : [howMany]), ...twoB, ...compareB)] : [])]
    : [H('div', { class: 'ds-both' }, line(...(beginner ? [] : [howFull]), fingers, ...way)), columns(), ...(card ? [card] : [])]));
  const legendEl = neckKey(), marks = H('div', { class: 'ds-marks' }, H('span', { class: 'ds-help' }), ...(legendEl ? [legendEl] : []));
  // the two rows over the frets say whose they are, quietly, a faint line between them; one ⓘ for both (F166, F180)
  const head = (cls: string, whose: string, what: string, ...more: Node[]) => H('div', { class: `boxhead ${cls}` }, H('span', {}, whose, H('span', { class: 'w' }, what)), ...more);
  const vb = svg.viewBox.baseVal, two = v === 'chord' && !!svg.querySelector('.boxlab .sh'), heads = [head('of-key', 'Key’s', ' CAGED boxes', info('boxes')), ...(two ? [H('div', { class: 'boxrule' }), head('of-chord', 'Chord’s', ' CAGED shapes')] : [])];
  heads.forEach((h, i) => { h.style.top = `${[15, 30.5, 39][two ? i : 0] / vb.height * 100}%`; if (!h.classList.contains('boxrule')) h.style.right = `${100 - 34 / vb.width * 100}%`; });
  el.replaceChildren(...(o.strip ? [] : [strip]), H('div', { class: 'dock-scale' }, H('div', { class: 'ds-side' }, tabs, subject, note), H('div', { class: 'ds-neck' }, svg, ...heads, marks)));
  o.strip?.replaceChildren(strip);
  // (what is drawn, said on it: the checks compare it with the map and the Composer, UXC-9)
  el.dataset.view = v; el.dataset.chord = c?.name ?? ''; el.dataset.grip = (c && v === 'chord' && shapeDrawn(c)?.map(f => f ?? 'x').join(' ')) || ''; el.dataset.home = home.name + (home.minor ? 'm' : '');
  if (el.isConnected) { if (card && cardOf) { card.remove(); cardHost.replaceChildren(card); document.body.append(cardHost); placeCard(); } else cardHost.remove(); }
}
