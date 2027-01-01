// The key's scale in 6ths on the G string and the top string (Chapter 18, neck-sixths and the sound sixths-walk):
// pure, from the key's scale (spellUp) and the app's TUNING. tests/bookFigures3.test.ts checks it against the spec.
import { mod } from '../../core/cd';
import { TUNING, pitchName } from '../../models/pitch';
import { pcOf } from '../../models/note';
import { scaleOf } from '../keyTheory';

/** the strings of the walk: the G string (3rd) under the high E (1st); the B string between is muted */
export const LOW = 3, HIGH = 5, MUTED = 4;
export interface Sixth {
  /** frets on the G string and on the top string */
  frets: [number, number];
  /** MIDI, lower then upper */
  midi: [number, number];
  /** spelled as the key spells them, lower then upper; with octaves */
  names: [string, string]; octaves: [string, string];
  /** frets apart: 9 a major 6th, 8 a minor 6th */
  semis: number; quality: 'major' | 'minor';
  /** the chord whose 3rd (the lower note) and root (the upper) the pair is, and that 3rd's degree in it */
  chord: string; third: '3' | '♭3';
}

/** the key's scale in 6ths on strings 3 and 1: for each scale note on the top string from the nut to `maxFret`, the
 *  scale note a 6th under it (five scale steps down) on the G string */
export function sixthsOf(key: string, maxFret = 12): Sixth[] {
  const sc = scaleOf(key), out: Sixth[] = [];
  for (let f = 0; f <= maxFret; f++) {
    const top = TUNING[HIGH] + f, i = sc.findIndex(n => pcOf(n) === mod(top, 12));
    if (i < 0) continue;
    const upper = sc[i], lower = sc[(i + 2) % 7], fifth = sc[(i + 4) % 7];
    const semis = mod(top - pcOf(lower), 12), low = top - semis, fl = low - TUNING[LOW];
    if (fl < 0) continue;
    const third = mod(pcOf(lower) - pcOf(upper), 12), dim = mod(pcOf(fifth) - pcOf(upper), 12) === 6;
    out.push({ frets: [fl, f], midi: [low, top], names: [lower, upper], octaves: [pitchName(low, sc), pitchName(top, sc)], semis,
      quality: semis === 9 ? 'major' : 'minor', chord: upper + (dim ? '°' : third === 3 ? 'm' : ''), third: third === 4 ? '3' : '♭3' });
  }
  return out;
}
/** the step of "sixths-walk" sounding, as the pair it plays: up the eight, then back down */
export const walkPair = (i: number, n: number) => (i < n ? i : 2 * (n - 1) - i);
