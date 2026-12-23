// The numbers of Part II's figures and sounds (Chapters 9 to 13, Breakout A), pure: the grips the chapters name, each
// chord's notes on the frets, its numeral in the key (the one count, decision 26), a move's voices, a minor key's two
// movable notes and what each setting makes of its scale and chords, and a chord strummed as a step of voices. Every
// name and numeral comes from the app's own code (src/view/chordText, transitions, voicings); every pitch from a grip's
// frets or an exact ratio. tests/bookFigures.test.ts checks them against docs/BOOK_FIGURES.md (Part II).
import { mod } from '../core/cd';
import { readChord, type TypedChord } from '../view/chordText';
import { TUNING, fingersFor } from '../view/voicings';
import { numeralFor, shownNumeral, voiceMoves, type Key } from '../view/transitions';
import { pcOf, spellUp } from '../view/theory';
import { BRIDGE, pluck } from './modes';
import { fretHz } from './tuning';
import type { Step, Voice } from './listen';

// ---------------------------------------------------------------- grips
/** the grips the chapters name (docs/BOOK_FIGURES.md, chord-grids), low E first, x muted. Three more for the chords
 *  of Chapter 12 the table leaves to the app: Dm7 and Em7 as the app's first open shapes (xx0211, 020000, both on the
 *  list of standard grips), and Bø7 as the A-form half-diminished grip, x2323x (the app's first open shape, x20201,
 *  is no standard grip); and the three the sounds name (Csus4, C6, B♭; C6 as x35555, the
 *  grip with all four of its notes, C G C E A: x32210 has no G) */
export const GRIPS: Record<string, string> = {
  C: 'x32010', F: 'xx3211', G: '320003', G7: '320001', Am: 'x02210', Dm: 'xx0231', Em: '022000', E: '022100',
  E7: '020100', 'B°': 'xxx431', Cmaj7: 'x32000', C7: 'x32310', Am7: 'x02010', AmMaj7: 'x02110', Am6: 'x04210',
  Fmaj7: 'xx3210', Dm7: 'xx0211', Em7: '020000', 'Bø7': 'x2323x', Csus4: 'x33011', C6: 'x35555', 'B♭': 'x13331',
  A7: 'x02020', D7: 'xx0212', A: 'x02220', 'B♭7': 'x13131', 'E♭': 'x68886',
};
export type Frets = (number | null)[];
export const parseGrip = (g: string): Frets => [...g].map(c => (c === 'x' ? null : Number(c)));
/** the chord a name reads as (the app's reader) */
export function chordOf(name: string): TypedChord {
  const r = readChord(name);
  if (!r.ok) throw new Error(`not a chord: ${name}`);
  return r.chord;
}
/** a note's name from its MIDI number, spelled as the chord (or key) spells its pitch class, with its octave: G♯3 */
export function noteName(midi: number, spelled: string[]): string {
  const n = spelled.find(x => pcOf(x) === mod(midi, 12)) ?? ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'][mod(midi, 12)];
  // (the octave is the letter's: B♯3 sounds as C4, C♭4 as B3; no such spelling arises in Part II)
  return n + (Math.floor(midi / 12) - 1);
}
export const midiHz = (m: number) => fretHz(m - 69);
export interface Grip { name: string; frets: Frets; midi: number[]; chord: TypedChord; names: string[] }
/** a grip: its frets, the notes it sounds low to high, and their names */
export function gripOf(name: string): Grip {
  const g = GRIPS[name];
  if (!g) throw new Error(`no grip for ${name}`);
  const frets = parseGrip(g), chord = chordOf(name);
  const midi = frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
  return { name, frets, midi, chord, names: midi.map(m => noteName(m, chord.notes)) };
}
/** a grip a hand can hold: the app's fingering finds four fingers or fewer for it */
export const holdable = (fr: Frets) => fingersFor(fr) !== null;

// ---------------------------------------------------------------- numerals
export const keyOf = (k: string): Key => ({ tonic: k.replace(/m$/, ''), kind: k.endsWith('m') ? 'm' : '' });
/** a chord's numeral in a key, as the app counts it (against the major scale: ♭III ♭VI ♭VII in minor) */
export const numeralIn = (key: string, name: string) => shownNumeral(numeralFor(keyOf(key), chordOf(name)), keyOf(key));

// ---------------------------------------------------------------- strumming
export const STRUM = 0.15;
/** a string tone (the book's: a pluck an inch from the bridge), `loud` times as strong */
export const stringTone = (f: number, loud = 1): Voice => ({ f, amps: pluck(BRIDGE).map(a => a * loud) });
/** notes strummed low to high over STRUM seconds and held for the step; `loud` picks notes to bring out */
export function strum(midi: number[], dur: number, label: string, loud: (m: number, i: number) => number = () => 1): Step {
  const n = midi.length;
  return { amps: [], dur, label, voices: midi.map((m, i) => ({ ...stringTone(midiHz(m), loud(m, i)), at: n > 1 ? (i * STRUM) / (n - 1) : 0 })) };
}
/** a chord's grip strummed */
export const strumGrip = (name: string, dur: number) => { const g = gripOf(name); return strum(g.midi, dur, `${name}: ${g.names.join(' ')}`); };
/** a rest, drawn as a gap */
export const rest = (dur: number): Step => ({ amps: [], dur, voices: [], label: '' });

// ---------------------------------------------------------------- the key, built (Chapters 9, 10)
/** a key's scale, spelled from its tonic: the major scale, or the natural minor */
export function scaleOf(key: string): string[] {
  const k = keyOf(key), steps = k.kind ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  return steps.map((f, i) => spellUp(k.tonic, i, f));
}
/** steps between neighbors of a scale, in frets, the octave closing it */
export const stepsOf = (frets: number[]) => frets.map((f, i) => (i + 1 < frets.length ? frets[i + 1] : 12 + frets[0]) - f);

// ---------------------------------------------------------------- a move (Chapters 11, 13)
export interface MoveVoice { from: string; to: string; frets: number; also: string[] }
/** a move from one chord to another, as the app's voice leading pairs it: the notes held, the notes that move (each with
 *  its frets, and any other note of the target as near), and the tritone of the first chord if it has one */
export function moveOf(from: string, to: string) {
  const a = chordOf(from), b = chordOf(to), { held, moves } = voiceMoves(a.notes, b.notes);
  const d = (x: string, y: string) => mod(pcOf(y) - pcOf(x) + 6, 12) - 6;
  const tritone = a.notes.flatMap((x, i) => a.notes.slice(i + 1).filter(y => mod(pcOf(y) - pcOf(x), 12) === 6).map(y => [x, y] as [string, string]))[0] ?? null;
  // a note as near two notes of the target goes to either (G7 → C: D to C or E); a tritone's notes go one way, the
  // 3rd up and the 7th down (E7 → Am: D falls to C)
  const voices: MoveVoice[] = moves.map(m => ({ ...m, also: tritone?.includes(m.from) ? [] : b.notes.filter(n => n !== m.to && Math.abs(d(m.from, n)) === Math.abs(m.frets)) }));
  return { from: a, to: b, held, moves, voices, tritone };
}
/** the notes a move's second button plays: the first chord's tritone if it has one, else the notes that move by a
 *  half step. Each at its octave in the first chord's grip (the rising note where the grip has it, the others in the
 *  octave above it), then each moved to where it lands */
export function featured(from: string, to: string): { from: number[]; to: number[]; names: [string, string][] } {
  const mv = moveOf(from, to), g = gripOf(from);
  const picks = mv.tritone ? mv.voices.filter(v => mv.tritone!.includes(v.from)) : mv.voices.filter(v => Math.abs(v.frets) === 1);
  const sorted = [...picks].sort((p, q) => q.frets - p.frets);
  const top = (n: string) => Math.max(...g.midi.filter(m => mod(m, 12) === pcOf(n)));
  const first = sorted.length ? top(sorted[0].from) : 0;
  const at = sorted.map((v, i) => { let m = top(v.from); if (i) { while (m <= first) m += 12; while (m > first + 12) m -= 12; } return m; });
  return { from: at, to: at.map((m, i) => m + sorted[i].frets), names: sorted.map(v => [v.from, v.to]) };
}

// ---------------------------------------------------------------- the minor key's two movable notes (Chapter 13)
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], MAJOR = [0, 2, 4, 5, 7, 9, 11];
export type Quality = '' | 'm' | '°' | '+';
/** a triad's quality from its 3rd and 5th, in frets above the root */
export const qualityOf = (third: number, fifth: number): Quality | null =>
  third === 4 && fifth === 7 ? '' : third === 3 && fifth === 7 ? 'm' : third === 3 && fifth === 6 ? '°' : third === 4 && fifth === 8 ? '+' : null;
/** a numeral in the one count: the degree against the major scale (♭ or ♯ where the root is off it), upper case for a
 *  major or augmented triad, lower for minor or diminished, ° or + after it */
export function oneCount(deg: number, rootFret: number, q: Quality) {
  const off = rootFret - MAJOR[deg], acc = off < 0 ? '♭' : off > 0 ? '♯' : '', r = ROMAN[deg];
  return acc + (q === 'm' || q === '°' ? r.toLowerCase() : r) + (q === '°' ? '°' : q === '+' ? '+' : '');
}
export interface Setting { six: boolean; seven: boolean; id: string; name: string; notes: string[]; frets: number[]; steps: number[];
  chords: { name: string; numeral: string; notes: string[] }[] }
/** A minor (or any minor tonic) with its 6th and 7th raised or not: the scale, its steps, and its seven triads */
export function minorSetting(tonic: string, six: boolean, seven: boolean): Setting {
  const frets = [0, 2, 3, 5, 7, six ? 9 : 8, seven ? 11 : 10], notes = frets.map((f, i) => spellUp(tonic, i, f));
  const chords = frets.map((f, i) => {
    const j = [i, (i + 2) % 7, (i + 4) % 7], q = qualityOf(mod(frets[j[1]] - f, 12), mod(frets[j[2]] - f, 12));
    if (q === null) throw new Error(`no triad on ${notes[i]}`);
    return { name: notes[i] + q, numeral: oneCount(i, f, q), notes: j.map(k => notes[k]) };
  });
  const id = six ? (seven ? 'melodic' : 'dorian') : seven ? 'harmonic' : 'natural';
  const name = { natural: 'natural minor', harmonic: 'harmonic minor', melodic: 'melodic minor (the jazz form)', dorian: 'Dorian' }[id];
  return { six, seven, id, name, notes, frets, steps: stepsOf(frets), chords };
}
