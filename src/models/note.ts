// The written note (ARCH D9), the ground every other model stands on: a letter with its sharps or flats, which fret it is, and the arithmetic
// between two of them. An interval is two counts, letters and half steps, so C to D♯ and C to E♭ are never confused. Here, and nowhere else,
// letters are counted, a note is turned into a fret, and the tables of the twelve names stand. Pure: no DOM.
import { fixed } from './fixed';
import { NAMES, POS, STEPS, etdFret, mod } from '../core/cd';

export const LETTERS = 'CDEFGAB';
/** the seven letters in half steps above C: the major scale */
export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const ACC: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };
/** a signed number of half steps as accidentals, each written out: 2 is ♯♯ */
export const accidentals = (k: number) => (k > 0 ? '♯'.repeat(k) : '♭'.repeat(-k));

/** the twelve, each black key by a sharp; each by a flat; and each by the name it goes by where no key says otherwise, the map's own (core) */
export const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const USUAL: readonly string[] = NAMES;
/** a black key's other name */
export const TWIN: Record<string, string> = Object.fromEntries(SHARPS.flatMap((s, i) => (s === FLATS[i] ? [] : [[s, FLATS[i]], [FLATS[i], s]])));

/** the fret a note is, one of twelve, C 0 */
export const pcOf = (n: string) => {
  const acc = [...n.slice(1)].reduce((s, c) => s + (c === '♯' ? 1 : c === '♭' ? -1 : c === '𝄪' ? 2 : c === '𝄫' ? -2 : 0), 0);
  return mod(MAJOR[LETTERS.indexOf(n[0])] + acc, 12);
};
/** from one note up to another, within an octave: the letters, and the half steps */
export const lettersUp = (from: string, to: string) => mod(LETTERS.indexOf(to[0]) - LETTERS.indexOf(from[0]), 7);
export const halfStepsUp = (from: string, to: string) => mod(pcOf(to) - pcOf(from), 12);
/** the note `steps` letters and `semis` half steps above n, spelled by letter (C + (4, 7) = G, C + (1, 1) = D♭) */
export function spellUp(n: string, steps: number, semis: number) {
  const li = mod(LETTERS.indexOf(n[0]) + steps, 7), acc = mod(pcOf(n) + semis - MAJOR[li] + 6, 12) - 6;
  return LETTERS[li] + (ACC[acc] ?? accidentals(acc));
}

/** doubles by their proper signs, 𝄪 and 𝄫, as the screen shows them; and written out, ♯♯ and ♭♭, as core spells them */
export const pretty = (n: string) => n.replace('♯♯', '𝄪').replace('♭♭', '𝄫');
export const writtenOut = (n: string) => n.replace(/𝄪/g, '♯♯').replace(/𝄫/g, '♭♭');
/** it has a double sharp or flat (a note, or a chord's name) */
export const isDouble = (n: string) => /𝄪|𝄫|♯♯|♭♭/.test(n);
/** a white key by its neighbor's letter */
export const isOdd = (n: string) => /^(E♯|B♯|F♭|C♭)$/.test(n);
/** a name that hides a plainer one on the same fret */
export const isTheoretical = (n: string) => isDouble(n) || isOdd(n);
/** the note a chord's name begins with: C♯ of C♯m7/E */
export const rootIn = (name: string) => name.match(/^[A-G](?:♯♯|♭♭|𝄪|𝄫|♯|♭)?/)?.[0] ?? '';
/** the note as players write a chord's root: no double sharp or flat, no E♯ B♯ F♭ C♭ (E7, not F♭7; G°7, not F𝄪°7) */
export function plainName(n: string) {
  if (!isTheoretical(n)) return n;
  return (/[♯𝄪]/.test(n) ? SHARPS : FLATS)[pcOf(n)];
}
/** the blues' ♭5 above a root: spelled ♭5 unless that takes a double flat or an F♭/C♭, then as the ♯4, the name
 *  players write (in A it is E♭, the usual spelling of the blues scale; in E♭ the blue 5th is A, not B𝄫). Strictly a
 *  passing note is spelled by its direction (E♭ falling to D, D♯ rising to E): a convention the app does not follow */
export function flatFive(root: string) {
  const n = spellUp(root, 4, 6);
  return /𝄫|♭♭/.test(n) || n === 'F♭' || n === 'C♭' ? spellUp(root, 3, 6) : n;
}

/** intervals from a root against its major scale, the guitarist's numbers, one per fret: 1 ♭2 2 ♭3 … 7 */
export const INTERVALS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'] as const;
/** the letter each is counted on */
export const INTERVAL_LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
export type Interval = typeof INTERVALS[number];
/** the note k frets above a root, spelled as that interval (♭3 above A is C, 3 is C♯) */
export const intervalNote = (root: string, k: number) => {
  if (mod(k, 12) === 6) return flatFive(root);
  const n = spellUp(root, INTERVAL_LETTER[mod(k, 12)], mod(k, 12));
  return isDouble(n) ? plainName(n) : n;        // ♭2 of A♭: A, not B𝄫
};
/** a note's degree above a root, by its letter, numbered against the major scale on the root: ♭3, ♯4 */
export const degreeOver = (root: string, n: string) => { const d = lettersUp(root, n); return accidentals(mod(halfStepsUp(root, n) - MAJOR[d] + 6, 12) - 6) + (d + 1); };
/** A degree players and textbooks use for a note in a key (RR2E3): the one count's twelve (1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7)
 *  and the raised degrees a chromatic note is spelled as (♯1 ♯2 ♯4 ♯5 ♯6). A letter count can give others (♭1, a
 *  diminished octave; ♭4; 𝄫7, a chord-tone name), which no one reads as a degree: such a name is never drawn first */
export const standardDegree = (d: string) => /^(1|♭2|♯1|2|♭3|♯2|3|4|♯4|♭5|5|♯5|♭6|6|♯6|♭7|7)$/.test(d);
/** an interval as a word: 5 is "5th" */
/** the note's place on the line of 5ths, C 0: how many sharps its major key has (or flats, below 0) */
export const onFifths = (n: string) => { const f = mod(7 * MAJOR[LETTERS.indexOf(n[0])] + 1, 12) - 1, acc = [...n.slice(1)].reduce((a, x) => a + (x === '♯' ? 1 : x === '♭' ? -1 : x === '𝄪' ? 2 : x === '𝄫' ? -2 : 0), 0); return f + 7 * acc; };
export const ordinal = (l: string) => l === '1' ? 'root' : l.replace(/\d+$/, n => n + (/1\d$/.test(n) ? 'th' : n.endsWith('1') ? 'st' : n.endsWith('2') ? 'nd' : n.endsWith('3') ? 'rd' : 'th'));

// (the map's own tables with them: the core is locked, and says nothing of this)
fixed({ NAMES, POS, STEPS, etdFret });
fixed({ MAJOR, SHARPS, FLATS, USUAL, TWIN, INTERVALS, INTERVAL_LETTER });
