// The play buttons of Part II (Chapters 9 to 13, Breakout A; docs/BOOK_FIGURES.md, "The sounds of Part II"): string
// tones on the frets, chords strummed low to high over 0.15 s in the grips the chapters name (keyTheory.ts). Pure:
// listen.ts adds these to the book's programs, and the strip under each button draws the same steps.
import { stepsOf } from '../models/chordText';
import { midiHz } from '../models/pitch';
import type { ListenTwoId } from './book';
import type { Step } from './listen';
import { gripOf, rest, scaleOf, strum, strumGrip } from './keyTheory';
import { pcOf } from '../models/note';
import { spell } from '../core/cd';

const C4 = 60;
/** a note held alone, a string tone */
const note = (m: number, dur: number, name: string) => strum([m], dur, `${name}: ${midiHz(m).toFixed(2)} Hz`);
/** chords one after another, the last held longer */
const phrase = (names: string[], each: number, last: number) => names.map((n, i) => strumGrip(n, i === names.length - 1 ? last : each));
/** phrases with a rest between them */
const phrases = (ps: string[][], each = 1.2, last = 2.5, gap = 1) => ps.flatMap((p, i) => [...(i && gap ? [rest(gap)] : []), ...phrase(p, each, last)]);
/** the scale of C from C4 to C5, by letter */
const scaleUp = () => { const s = scaleOf('C'); return [...s.map(n => C4 + pcOf(n)), C4 + 12].map((m, i) => ({ m, name: `${i < 7 ? s[i] : 'C'}${i < 7 ? 4 : 5}` })); };

/** twelve 5ths from C and home again, named as the app's circle names them (plainCircle, rings.ts): the line of 5ths
 *  with at most six accidentals, so sharps as far as F♯ and flats from D♭ on: C G D A E B F♯ D♭ A♭ E♭ B♭ F C */
export const CIRCLE_ROW = Array.from({ length: 13 }, (_, k) => spell(k % 12 > 6 ? (k % 12) - 12 : k % 12, 0));

export const PART_TWO: Record<ListenTwoId, () => Step[]> = {
  // ---- Chapter 9: F, C, G, C; then the scale they hold, C4 to C5
  'three-chords': () => [...phrase(['F', 'C', 'G', 'C'], 1.5, 1.5), ...scaleUp().map((x, i, a) => note(x.m, i === a.length - 1 ? 1.5 : 0.5, x.name))],
  // ---- Chapter 10: B° alone, then with G2 under it (G7 without a doubled root)
  'dim-on-g': () => [strum([59, 62, 65], 3, 'B°: B3 D4 F4'), strum([43, 59, 62, 65], 3, 'with G2 under it: G2 B3 D4 F4')],
  /** the same notes resting on C, then on A minor */
  'two-rests': () => phrases([['C', 'F', 'G', 'C'], ['Am', 'Dm', 'Em', 'Am']], 1.2, 2.5, 0),
  // ---- Breakout A: twelve 5ths from C, each brought into C4–B4; the thirteenth is C again; then the first and the last together
  'around-the-circle': () => {
    const ms = Array.from({ length: 13 }, (_, k) => C4 + ((7 * k) % 12));
    return [...ms.map((m, k) => note(m, 0.5, CIRCLE_ROW[k] + 4)),
      strum([ms[0], ms[12]], 2, `the first and the last together: ${midiHz(ms[0]).toFixed(2)} + ${midiHz(ms[12]).toFixed(2)} Hz, one note`)];
  },
  // ---- Chapter 11
  'three-jobs': () => [...phrase(['C', 'F', 'G'], 1.5, 1.5), rest(2), strumGrip('C', 3)],
  'three-endings': () => phrases([['C', 'F', 'G7', 'C'], ['C', 'Am', 'F', 'C'], ['C', 'F', 'G7', 'Am']]),
  // ---- Chapter 12: four 7th chords on C3, close position
  'four-sevenths': () => ([['Cmaj7', 'maj7', 'C3 E3 G3 B3'], ['C7', '7', 'C3 E3 G3 B♭3'], ['Cm7', 'm7', 'C3 E♭3 G3 B♭3'],
    ['Cø7', 'ø7', 'C3 E♭3 G♭3 B♭3']] as const).map(([n, sym, said]) => strum(stepsOf(sym).map(f => 48 + f), 2, `${n}: ${said}`)),
  'sus-and-six': () => [...phrase(['C', 'Csus4', 'C'], 1.5, 1.5), strumGrip('C6', 2), strumGrip('Am7', 2)],
  // ---- Chapter 13
  'three-endings-minor': () => phrases([['Am', 'Dm', 'Em', 'Am'], ['Am', 'Dm', 'E', 'Am'], ['Am', 'Dm', 'E7', 'Am']]),
  'am-to-f': () => phrases([['Am', 'F', 'G', 'C'], ['Am', 'F', 'E7', 'Am'], ['F', 'B♭', 'C7', 'Am', 'F']]),
  /** one voice walks down from A3 a fret at a time, brought out a little over the rest */
  'walking-line': () => (['Am', 'AmMaj7', 'Am7', 'Am6', 'Fmaj7'] as const).map((n, i) => {
    const g = gripOf(n), line = 57 - i;
    return strum(g.midi, 1.5, `${n}: ${g.names.join(' ')}`, m => (m === line ? 1.6 : 1));
  }),
};
