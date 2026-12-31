// What a note or a chord clicked on the Blues view's map is in the blues (no DOM). Everything counts from the
// blues' root: a note by its interval (1 ♭3 4 …), a chord by its numeral (♭III, ii …). A note's fit over each of
// the three chords is computed (its harmonic number in that root's series, as in the lead layer); the roles are
// the standard ones of blues and jazz-blues practice.
import { chordOf } from './chordRead';
import type { TypedChord } from './chordText';
import { mod } from '../core/cd';
import { INTERVALS, blues, harmonicOf, intervalNote, markOf, pcOf, plainName, pretty, spellUp, type BluesChord, type Interval, type Mark } from './theory';

const MINOR_PENTA = [0, 3, 5, 7, 10], BLUES_SCALE = [0, 3, 5, 6, 7, 10], MAJOR_PENTA = [0, 2, 4, 7, 9];

/** each interval's name and job in the blues, the same in every blues key */
const NOTE_ROLE: Record<Interval, [string, string]> = {
  '1': ['the root', 'Home: most phrases end here.'],
  '♭2': ['a chromatic note', 'In neither pentatonic: a passing note a half step above the root.'],
  '2': ['the 2nd (the 9th)', 'From the major pentatonic; B.B. King bends it a whole step to the 3.'],
  '♭3': ['the blue third', 'The minor pentatonic’s 3rd against I7’s major 3rd: curled up toward the 3, or slid into it.'],
  '3': ['the major 3rd', 'I7’s own 3rd, from the major pentatonic: reached by the ♭3 → 3 hammer-on or slide.'],
  '4': ['the 4th', 'In the minor pentatonic and IV7’s root; often bent a whole step to the 5.'],
  '♭5': ['the blue fifth', 'The blues scale’s one added note: a passing tone between the 4 and the 5.'],
  '5': ['the 5th', 'In both pentatonics, and V7’s root.'],
  '♭6': ['IV7’s blue third', 'In neither pentatonic, but over IV7 it is that chord’s ♭3: curl it up to IV7’s 3rd. Over I7 it is a passing note that falls to the 5.'],
  '6': ['the 6th', 'The major pentatonic’s sweet note; bent a half step to the ♭7.'],
  '♭7': ['the blue seventh', 'In the minor pentatonic and I7’s own 7th; bent up to the root.'],
  '7': ['the major 7th', 'V7’s own 3rd, the leading tone that rises to the root; over I7 it rubs against the ♭7, so there it only passes.'],
};

export interface Over { chord: BluesChord; interval: Interval; harmonic: number | null; mark: Mark;
  /** a rubbing note: the nearest fit a half or whole step up, the bend */
  bend: { frets: number; to: string; harmonic: number } | null }
export interface NoteInBlues { interval: Interval; name: string; role: string; scales: string[]; over: Over[]; bars: number;
  /** the bars where it is the chord's blue note, counted apart from those where it fits (RR2F10) */
  blueBars: number }

/** a note (any spelling) in the blues on `root` */
export function noteInBlues(root: string, note: string): NoteInBlues {
  const b = blues(root), pc = pcOf(note), k = mod(pc - pcOf(root), 12), interval = INTERVALS[k];
  const scales = [[MINOR_PENTA, 'minor pentatonic'], [BLUES_SCALE, 'blues scale'], [MAJOR_PENTA, 'major pentatonic']]
    .filter(([s]) => (s as number[]).includes(k)).map(([, n]) => n as string);
  const over = b.chords.map((c): Over => {
    const h = harmonicOf(pc - pcOf(c.root));
    let bend: Over['bend'] = null;
    const mark = markOf(pc - pcOf(c.root));
    if (mark === 'rub') for (const up of [1, 2]) {
      const hp = harmonicOf(pc + up - pcOf(c.root));
      if (hp !== null) { bend = { frets: up, to: pretty(intervalNote(c.root, mod(pc + up - pcOf(c.root), 12))), harmonic: hp }; break; }
    }
    return { chord: c, interval: INTERVALS[mod(pc - pcOf(c.root), 12)], harmonic: h, mark, bend };
  });
  // (the bars where the table says it fits: a chord tone near a harmonic, or a color tone such as the 13th, R7F5)
  const fitsOver = (c: BluesChord) => harmonicOf(pc - pcOf(c.root)) !== null || markOf(pc - pcOf(c.root)) === 'color';
  const bars = b.form.filter(fitsOver).length, blueBars = b.form.filter(c => markOf(pc - pcOf(c.root)) === 'blue').length;
  return { interval, name: NOTE_ROLE[interval][0], role: NOTE_ROLE[interval][1], scales, over, bars, blueBars };
}

const ROMAN = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♭V', 'V', '♭VI', 'VI', '♭VII', 'VII'];
/** a triad's job in the blues, by its numeral (lower case: minor); the three dominant 7ths have their own panel */
const CHORD_ROLE: Record<string, string> = {
  i: 'The minor blues’ home, as i7: its ♭3 is a chord tone there, so the whole minor pentatonic sits on it.',
  iv: 'The minor blues’ IV, as iv7.',
  ii: 'As ii7, bar 9 of a jazz blues (ii7 → V7 → I7), and the ii of the turnaround.',
  iii: 'As iii7, the turnaround of a jazz blues: iii7 → VI7 → ii7 → V7.',
  v: 'As v7 → I7, the ii–V into IV: bar 4 of a jazz blues.',
  vi: 'As vi7, the I → vi → ii → V turnaround.',
  '♭II': 'As ♭II7, the tritone substitute for V7: it slides into I7 from a half step above.',
  II: 'As II7, the V of V: II7 → V7 in a turnaround.',
  '♭III': 'The ♭III of blues rock: its notes are the minor pentatonic’s ♭3, 5 and ♭7, the lead’s own notes as a chord (riffs like I → ♭III → IV).',
  '♭VI': 'As ♭VI7: bar 9 of a minor blues (♭VI7 → V7), and in a turnaround it slides a half step down onto V7.',
  VI: 'As VI7, the V of ii: bar 8 of a jazz blues, I7 → VI7 → ii7 → V7.',
  '♭VII': 'The ♭VII of blues rock: the ♭7, 2 and 4 from the root; ♭VII → IV → I, the double plagal cadence, is a classic rock ending.',
};
export interface ChordInBlues { numeral: string; role: string; tones: { name: string; interval: string; minor: boolean; major: boolean }[] }
/** a triad of the Blues map spelled from the blues' root, as its numeral counts it (R7F1): in A the VI is F♯, the
 *  ♭VI F, the ♭III C; in E♭ the i is E♭m and the ♭VI C♭. A root that would be E♯, B♯, F♭ or C♭ off the key's letters
 *  or need a double sharp or flat takes its plain name */
const LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
export function bluesTriadNames(root: string, pc: number, kind: '' | 'm'): [string, string, string] {
  const k = mod(pc - pcOf(root), 12), at = pretty(spellUp(root, LETTER[k], k));
  const r = /𝄪|𝄫|♯♯|♭♭/.test(at) ? plainName(at) : at;
  return [r, pretty(spellUp(r, 2, kind ? 3 : 4)), pretty(spellUp(r, 4, 7))];
}
/** a note's interval above the root, named by its letter: D♯ over A is ♯4 (the 3rd of B), E♭ is ♭5, A♯ ♯1 (the 3rd
 *  of F♯, RR2F13) */
const BY_LETTER: Record<string, string> = { '0,0': '1', '0,1': '♯1', '1,1': '♭2', '1,2': '2', '1,3': '♯2', '2,3': '♭3', '2,4': '3', '3,5': '4', '3,6': '♯4', '4,6': '♭5', '4,7': '5', '4,8': '♯5', '5,8': '♭6', '5,9': '6', '6,10': '♭7', '6,11': '7' };
const byLetter = (root: string, n: string) => BY_LETTER[`${mod('CDEFGAB'.indexOf(n[0]) - 'CDEFGAB'.indexOf(root[0]), 7)},${mod(pcOf(n) - pcOf(root), 12)}`] ?? INTERVALS[mod(pcOf(n) - pcOf(root), 12)];
/** a triad (root, kind, its three notes) in the blues on `root` */
export function chordInBlues(root: string, chordRoot: string, kind: '' | 'm', notes: string[]): ChordInBlues {
  const k = mod(pcOf(chordRoot) - pcOf(root), 12), numeral = kind ? ROMAN[k].replace(/[IV]+/, s => s.toLowerCase()) : ROMAN[k];
  // (a chord whose root took its plain name, A for A♭'s ♭II B𝄫, is counted by sound, as its numeral is: A ♭2, not ♯1)
  const plain = mod('CDEFGAB'.indexOf(chordRoot[0]) - 'CDEFGAB'.indexOf(root[0]), 7) !== LETTER[k];
  return {
    numeral, role: CHORD_ROLE[numeral] ?? '',
    tones: notes.map(n => { const i = mod(pcOf(n) - pcOf(root), 12); return { name: n, interval: plain ? INTERVALS[i] : byLetter(root, n), minor: MINOR_PENTA.includes(i), major: MAJOR_PENTA.includes(i) }; }),
  };
}

/** the Blues view counts degrees against the major scale (1 ♭3 4 5 ♭7), so its map writes the minor key's III, VI and
 *  VII as ♭III, ♭VI and ♭VII, as its panel does (R7F7) */
export { countMinor as bluesNumeral } from './transitions';

/** which of the three chords it is, exactly and over its root; -1: none */
export const inThree = (root: string, c: TypedChord): number => blues(root).chords.findIndex(x => { const y = chordOf(x.name)!; return !c.bass && pcOf(y.root) === pcOf(c.root) && y.notes.length === c.notes.length && y.notes.every(n => c.notes.some(m => pcOf(m) === pcOf(n))); });
