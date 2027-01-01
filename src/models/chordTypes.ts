// The chord types the app knows by name: each with its symbol, its formula, its notes by letter and half steps, and its place on the lattice.
// Pure: no DOM.
import { fixed } from './fixed';
import type { Pt } from '../core/cd';
import { pretty, spellUp } from './note';

// ---------------------------------------------------------------- chords on a root, common to advanced
// Each tone: [its name in the formula, letter steps and half steps above the root, its lattice step]. The
// lattice steps are the just ratios the map uses: 3 = 5/4 (0, 1), ♭3 = 6/5 (1, −1), 5 = 3/2 (1, 0),
// ♭7 = 9/5 (2, −1), 7 = 15/8 (1, 1), 2 / 9 = 9/8 (2, 0), 4 = 4/3 (−1, 0), 6 / 13 = 5/3 (−1, 1),
// ♭5 = 36/25 (2, −2), 𝄫7 = 216/125 (3, −3) (minor 3rds stacked), ♯5 = 25/16 (0, 2), ♭9 = 16/15 (−1, −1).
type Tone = [string, number, number, Pt];
const T: Record<string, Tone> = {
  '1': ['1', 0, 0, [0, 0]], '3': ['3', 2, 4, [0, 1]], '♭3': ['♭3', 2, 3, [1, -1]], '5': ['5', 4, 7, [1, 0]],
  '♭5': ['♭5', 4, 6, [2, -2]], '♯5': ['♯5', 4, 8, [0, 2]], '♭7': ['♭7', 6, 10, [2, -1]], '7': ['7', 6, 11, [1, 1]],
  '𝄫7': ['𝄫7', 6, 9, [3, -3]], '4': ['4', 3, 5, [-1, 0]], '2': ['2', 1, 2, [2, 0]], '6': ['6', 5, 9, [-1, 1]],
  '9': ['9', 1, 2, [2, 0]], '♭9': ['♭9', 1, 1, [-1, -1]], '13': ['13', 5, 9, [-1, 1]],
};
/** `plain`: Beginner's words, where `use` names chords by Roman numeral (decision 25: none in a Beginner panel, RR2E1) */
export interface ChordType { sym: string; name: string; group: string; tones: Tone[]; use: string; plain?: string }
const ct = (sym: string, name: string, group: string, f: string, use: string, plain?: string): ChordType =>
  ({ sym, name, group, tones: f.split(' ').map(k => T[k]), use, ...(plain ? { plain } : {}) });
export const CHORD_TYPES: ChordType[] = [
  ct('', 'major', 'Triads', '1 3 5', 'Bright and stable: home in a major key, and its I, IV and V.', 'Bright and stable: the home chord of a major key.'),
  ct('m', 'minor', 'Triads', '1 ♭3 5', 'The darker twin: home in a minor key, and ii, iii, vi in a major one.', 'The darker twin: the home chord of a minor key.'),
  ct('7', 'dominant 7th', 'Sevenths', '1 3 5 ♭7', 'Its tritone (3 and ♭7) leads it to the chord a fifth below. As the home chord of the blues or of Mixolydian, it stays.'),
  ct('maj7', 'major 7th', 'Sevenths', '1 3 5 7', 'Soft and open: I and IV in jazz, ballads and bossa nova.'),
  ct('m7', 'minor 7th', 'Sevenths', '1 ♭3 5 ♭7', 'Mellow: ii in ii–V–I, and the funk and soul vamp.'),
  ct('sus4', 'suspended 4th', 'Sus, 6 and add9', '1 4 5', 'No 3rd: neither major nor minor. The 4 usually falls to 3 (Vsus4–V).'),
  ct('sus2', 'suspended 2nd', 'Sus, 6 and add9', '1 2 5', 'No 3rd, open and airy: rock and pop guitar.'),
  ct('6', 'major 6th', 'Sus, 6 and add9', '1 3 5 6', 'Sweet and settled, most often as the home chord: swing endings and old pop.'),
  ct('m6', 'minor 6th', 'Sus, 6 and add9', '1 ♭3 5 6', 'Minor with a major 6th (the Dorian 6th): bittersweet, often a jazz minor home chord; film noir.'),
  ct('add9', 'added 9th', 'Sus, 6 and add9', '1 3 5 9', 'Major with a 9 and no 7th: shimmering pop and worship guitar.'),
  ct('°', 'diminished', 'Diminished and augmented', '1 ♭3 ♭5', 'Two minor 3rds; its ♭5 is a tritone: vii° of a major key, a dominant without its root.'),
  ct('ø7', 'half-diminished 7th (m7♭5)', 'Diminished and augmented', '1 ♭3 ♭5 ♭7', 'ii of a minor key: the minor ii–V–i starts here.'),
  ct('°7', 'diminished 7th', 'Diminished and augmented', '1 ♭3 ♭5 𝄫7', 'Three minor 3rds splitting the octave in four, two tritones: a passing and leading-tone chord.'),
  ct('+', 'augmented', 'Diminished and augmented', '1 3 ♯5', 'Two major 3rds: the ♯5 pushes up, a step toward the next chord.'),
  ct('9', 'dominant 9th', 'Extended', '1 3 5 ♭7 9', 'A dominant 7th with a 9 on top: funk, soul, blues.'),
  ct('maj9', 'major 9th', 'Extended', '1 3 5 7 9', 'Lush: a jazz and neo-soul tonic.'),
  ct('m9', 'minor 9th', 'Extended', '1 ♭3 5 ♭7 9', 'Smooth: jazz and R&B minor.'),
  ct('7♭9', 'dominant 7th ♭9', 'Extended', '1 3 5 ♭7 ♭9', 'The tense dominant of minor keys: its top four notes are a diminished 7th.'),
  ct('13', 'dominant 13th', 'Extended', '1 3 5 ♭7 9 13', 'The big band and jazz dominant (the 11 left out).'),
];
/** the name of a chord with no card of its own, by its formula, as lead sheets name it */
const OTHER_NAMES: Record<string, string> = {
  '1 4 5 ♭7': 'dominant 7th sus4', '1 ♭3 5 7': 'minor-major 7th', '1 5': 'power chord: root and 5th', '1 3 5 6 9': 'six-nine',
  '1 ♭3 5 6 9': 'minor six-nine', '1 3 5 ♭7 9 11': 'dominant 11th', '1 ♭3 5 ♭7 9 11': 'minor 11th', '1 ♭3 5 ♭7 9 11 13': 'minor 13th',
  '1 3 5 7 9 13': 'major 13th', '1 3 ♯5 ♭7': 'augmented 7th', '1 3 ♭5 ♭7': 'dominant 7th ♭5', '1 3 5 ♭7 ♯9': 'dominant 7th ♯9',
  '1 3 5 ♭7 ♯11': 'dominant 7th ♯11', '1 3 5 ♭7 ♭13': 'dominant 7th ♭13', '1 3 5 7 ♯11': 'major 7th ♯11', '1 2 4 5': 'sus2 sus4',
  '1 4 5 ♭7 9': 'dominant 9th sus4', '1 ♭3 5 9': 'minor added 9th',
  // (the sus dominant read from a slash chord, F/G and Fmaj7/G: decision 32)
  '1 4 ♭7 9': 'dominant 9th sus4, no 5th', '1 4 5 ♭7 9 13': 'dominant 13th sus4', '1 4 ♭7 9 13': 'dominant 13th sus4, no 5th',
  '1 3 ♯5 7': 'augmented major 7th',
};
/** that name; '' where none is usual */
export const otherName = (formula: string[]) => OTHER_NAMES[formula.join(' ')] ?? '';
/** a chord type on a root: its name, notes (spelled from the root) and the formula */
export function chordOn(root: string, c: ChordType) {
  return { name: root + c.sym, notes: c.tones.map(([, s, f]) => pretty(spellUp(root, s, f))), formula: c.tones.map(t => t[0]), shape: c.tones.map(t => t[3]) };
}

fixed({ CHORD_TYPES, OTHER_NAMES, T });
