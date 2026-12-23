// The row (DO-6, COMP-4): the chords a user puts one after another. Pure: written into an address and read back, moved to
// another key, and what can come next, from the same facts as the chord's own view.
import { mod } from '../core/cd';
import { readIn, type Level } from './chordRead';
import { readChord, type TypedChord } from './chordText';
import type { Key } from './transitions';
import { pcOf, plainName, pretty, spellUp } from './theory';

/** as many chords as a row holds: eight bars of four */
export const ROW_MAX = 32;
const chord = (n: string): TypedChord | null => { const r = readChord(n); return r.ok ? r.chord : null; };
/** a row in an address: plain letters, the chords apart by "_" ("Dm7_G7_Cmaj7"); what does not read is left out */
export const writeRow = (names: string[]) => names.map(n => n.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/°/g, 'dim').replace(/ø7/g, 'm7b5')).join('_');
export const readRow = (s: string): string[] => s.split('_').slice(0, ROW_MAX).flatMap(x => chord(x.replace('dim', '°').replace('m7b5', 'ø7'))?.name ?? []);
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/, LET = 'CDEFGAB';
/** the row in another key: each root and bass keeps its place above home, letter and fret; as players write it where that
 *  would take a double sharp or flat */
export function moveRowTo(names: string[], from: string, to: string): string[] {
  const at = (n: string) => { const r = pretty(spellUp(to, mod(LET.indexOf(n[0]) - LET.indexOf(from[0]), 7), mod(pcOf(n) - pcOf(from), 12))); return DOUBLE.test(r) ? pretty(plainName(r)) : r; };
  return names.map(n => n.replace(/^[A-G][♯♭]?/, at).replace(/(?<=\/)[A-G][♯♭]?$/, at));
}
/** what players put after a chord in the key: its "Where it goes", first rows first */
export function nextFrom(name: string, key: Key, lv: Level, most = 6): TypedChord[] {
  const c = chord(name);
  if (!c) return [];
  return readIn(c, { key, keyName: '', homeName: '', triad: null, row: null }, lv).goes.slice(0, most).flatMap(g => chord(g.other.name) ?? []);
}
