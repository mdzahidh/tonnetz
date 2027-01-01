// Roman numerals (ARCH D9): a chord's place in a key, written and read in one place. One count on the screen and in the book, against the major
// scale (decision 26). Pure: no DOM.
import { fixed } from './fixed';
import { mod } from '../core/cd';
import { MAJOR, accidentals, degreeOver, halfStepsUp } from './note';
import type { Key, ModeName } from './scales';

export const QUALITIES = ['', 'm', '7', 'm7', '°', '°7'] as const;
export type Quality = typeof QUALITIES[number];
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
/** a numeral taken apart: ♭VII7 is the 7th letter (6) from home, 10 half steps up, upper case, and 7; null: no numeral */
export function partsOfNumeral(n: string): { letter: number; at: number; lower: boolean; rest: string } | null {
  const m = n.match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/); if (!m) return null;
  const letter = ROMAN.indexOf(m[2].toUpperCase());
  return { letter, at: mod(MAJOR[letter] + (m[1] === '♭' ? -1 : m[1] === '♯' ? 1 : 0), 12), lower: m[2] === m[2].toLowerCase(), rest: m[3] };
}
/** a numeral written in the one count: the degree by letter and half steps (♭ or ♯ where it is off the major scale), lower case for a minor or
 *  diminished triad, with ° or + after it */
export const numeralAt = (letter: number, at: number, q: '' | 'm' | '°' | '+') => accidentals(mod(at - MAJOR[letter] + 6, 12) - 6) + (q === 'm' || q === '°' ? ROMAN[letter].toLowerCase() : ROMAN[letter]) + (q === '°' || q === '+' ? q : '');

/** The Roman numerals standard analysis writes, by the root's distance from the tonic in half steps, the triad's
 *  quality and the key's mode (decision 23, R7C1, R7D2, R7D3, R7C12, R7D14). A numeral follows the chord's pitches,
 *  never how a root happens to be spelled: A in C minor is no ♭VII, and the home chord respelled is still i. The table
 *  holds the diatonic chords, the mixture chords, the Neapolitan, the major triads that are secondary dominants, the
 *  secondary leading-tone triads and the chromatic mediants of I; any other chord has no numeral (it is named by
 *  its relation instead). In minor the numerals count natural minor (III VI VII), with V and vii° on the raised 7th,
 *  as classical analysis writes them. */
const NUMERALS: Record<'' | 'm', Record<number, Partial<Record<'' | 'm' | '°', string>>>> = {
  '': { 0: { '': 'I', m: 'i' }, 1: { '': '♭II', '°': '♯i°' }, 2: { '': 'II', m: 'ii', '°': 'ii°' }, 3: { '': '♭III', m: '♭iii', '°': '♯ii°' },
    4: { '': 'III', m: 'iii', '°': 'iii°' }, 5: { '': 'IV', m: 'iv' }, 6: { '°': '♯iv°' }, 7: { '': 'V', m: 'v' },
    8: { '': '♭VI', m: '♭vi', '°': '♯v°' }, 9: { '': 'VI', m: 'vi' }, 10: { '': '♭VII' }, 11: { '°': 'vii°' } },
  m: { 0: { m: 'i', '': 'I' }, 1: { '': '♭II' }, 2: { '': 'II', m: 'ii', '°': 'ii°' }, 3: { '': 'III' }, 5: { m: 'iv', '': 'IV' },
    6: { '°': '♯iv°' }, 7: { m: 'v', '': 'V' }, 8: { '': 'VI' }, 10: { '': 'VII' }, 11: { '°': 'vii°' } },
};
/** what a mode's own chords add to the tables: Dorian's vi°, Phrygian's v° and ♭vii, Lydian's vii */
const MODE_NUMERALS: Partial<Record<ModeName, Record<number, Partial<Record<'' | 'm' | '°', string>>>>> = {
  dorian: { 9: { '°': 'vi°' } }, phrygian: { 7: { '°': 'v°' }, 10: { m: '♭vii' } }, lydian: { 11: { m: 'vii' } },
};
/** the Roman numeral of a chord in a key, or '' where standard analysis writes none */
export function numeralOf(key: Key, root: string, q: Quality): string {
  const tri: '' | 'm' | '°' = q === 'm' || q === 'm7' ? 'm' : q === '°' || q === '°7' ? '°' : '';
  const at = halfStepsUp(key.tonic, root), n = (key.mode && MODE_NUMERALS[key.mode]?.[at]?.[tri]) || NUMERALS[key.kind][at]?.[tri];
  if (!n) return '';
  // a fully diminished 7th is numbered only as a leading-tone 7th, the key's vii°7 or an applied ♯x°7: B D F A♭ in A
  // minor is G♯°7 respelled, not a "ii°7", which no analysis writes (RR2D14)
  if (q === '°7' && !/^(♯|vii°)/.test(n)) return '';
  return q === '7' || q === 'm7' ? n + '7' : q === '°7' ? n + '7' : n;
}
/** Decision 26: one count on screen, the guitarist's and jazz count, against the major scale. A minor key's chords on
 *  its ♭3, ♭6 and ♭7 are written ♭III, ♭VI, ♭VII, as its notes read ♭3, ♭6, ♭7 (i ii° ♭III iv v ♭VI ♭VII; V and
 *  vii° on the raised 7th). The tables and the notes' data stay on the classical count, as addresses; every numeral
 *  shown in a minor key passes through here, in a numeral or in a sentence. */
export const countMinor = (s: string) => s.replace(/(^|[^♭♯A-Za-z])(VII|VI|III)(?![IVX])/g, '$1♭$2');
export const shownNumeral = (s: string, key: Key) => key.kind === 'm' ? countMinor(s) : s;
/** an applied numeral ("V7/ii"), or '' when the chord it points at has no numeral of its own */
export const applied = (head: string, target: string) => target ? `${head}/${target}` : '';
/** its Roman numeral in the key: the core triad's numeral, then the rest of its symbol (V7, Imaj7, iiø7, Vsus4) */
/** an applied numeral as the level reads it: "V7/V" (Advanced, the textbook's shorthand) or "V7 of V" (below
 *  it: the slash says the first numeral counts from the second, the second from home) */
export const ofNumeral = (s: string, short: boolean) => short ? s : s.replace(/(\S+)\/([♭♯]?(?:[IV]+|[iv]+)(?![a-z])\S*)/g, '$1 of $2');
export function numeralFor(key: Key, c: { root: string; formula: string[]; type?: { sym: string }; name?: string }) {
  // a chord with no type of the app's own (Dm11, G7♯9, CmMaj7): its symbol as typed, after the root, before a slash
  const s = c.type?.sym ?? (c.name ? c.name.slice(c.root.length).replace(/\/[A-G][♯♭]?$/, '') : '');
  if ((['', 'm', '7', 'm7', '°', '°7'] as string[]).includes(s)) return numeralOf(key, c.root, s as Quality);
  const q: Quality = c.formula.includes('♭3') ? (c.formula.includes('♭5') ? '°' : 'm') : '', n = numeralOf(key, c.root, q);
  if (!n) return '';
  if (s === 'ø7') return n.replace('°', 'ø7');
  // the minor-major 7th as i(maj7): "imaj7" would misread as a major chord's
  const rest = q === 'm' ? s.replace(/^m(?!aj)/, '') : q === '°' ? s.replace(/^(dim|°)/, '') : s;
  return n + (q === 'm' && /^[Mm]aj/.test(rest) ? `(${rest.replace(/^M/, 'm')})` : rest);
}
/** a note's degree in the key, against the tonic's major scale: 1 … 7, ♭3, ♯4 */
export const degreeIn = (key: Key, note: string) => degreeOver(key.tonic, note);

fixed({ QUALITIES, ROMAN });
