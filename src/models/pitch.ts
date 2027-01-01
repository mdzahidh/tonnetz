// Register (ARCH D9): a note at its octave. A pitch is its MIDI number (C4, middle C, is 60; A4, 440 Hz, is 69), and its name is its letter's: C♭4 is B3's
// fret, and it is still a 4. The guitar's strings and every frequency in the app and the book come from here. Pure: no DOM.
import { fixed } from './fixed';
import { mod } from '../core/cd';
import { LETTERS, MAJOR, USUAL, pcOf } from './note';

/** the open strings in standard tuning, low to high: E2 A2 D3 G3 B3 E4; and their letters */
export const TUNING = [40, 45, 50, 55, 59, 64];
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];
export const A4 = 440;
/** a pitch in hertz on the frets, twelve equal steps to the octave */
export const midiHz = (m: number) => A4 * 2 ** ((m - 69) / 12);
/** the octave a pitch is written in under a name: 59 as B is B3, as C♭ it is C♭4 */
export const octaveOf = (midi: number, name: string) => {
  const acc = mod(pcOf(name) - MAJOR[LETTERS.indexOf(name[0])] + 6, 12) - 6;
  return Math.floor((midi - acc) / 12) - 1;
};
/** a pitch's name with its octave, spelled as the chord or the key spells it, else by its usual name: G♯3 */
export function pitchName(midi: number, spelled: readonly string[] = []): string {
  const n = spelled.find(x => pcOf(x) === mod(midi, 12)) ?? USUAL[mod(midi, 12)];
  return n + octaveOf(midi, n);
}
/** the pitch a name with its octave is: C4 is 60, G♯3 56, C♭4 59 */
export function midiOf(n: string): number {
  const m = n.match(/^([A-G](?:♯♯|♭♭|𝄪|𝄫|♯|♭)?)(-?\d)$/);
  if (!m) throw new Error(`a note with its octave: ${n}`);
  const acc = mod(pcOf(m[1]) - MAJOR[LETTERS.indexOf(m[1][0])] + 6, 12) - 6;
  return 12 * (+m[2] + 1) + MAJOR[LETTERS.indexOf(m[1][0])] + acc;
}
/** the pitches a shape sounds, low to high (`null`: a string not played) */
export const pitches = (g: readonly (number | null)[]) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));

fixed({ TUNING, STRING_NAMES });
