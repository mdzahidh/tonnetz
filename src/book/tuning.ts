// The numbers of Part I's figures (Chapters 2 to 8), pure: intervals as ratios and in cents, fretted pitches,
// harmonics that meet or nearly meet and how fast they beat, the roughness curve, a chord's platform, the string's
// frets and still points, the twelve ties, the pure grid and its dial, the comma loop. The figures draw these
// numbers, the sound plays them, and tests/bookFigures.test.ts checks them against docs/BOOK_FIGURES.md.

import { A4, STRING_NAMES, TUNING, midiHz, octaveOf } from '../models/pitch';
import { chordOf, stepsOf } from '../models/chordText';
export { A4 };
const notesOf = (name: string) => [...chordOf(name)!.notes];
/** its root put on top: the 1st inversion */
const turned = <T,>(x: T[]) => [...x.slice(1), x[0]];
/** its root, 5th and 7th */
const shell = <T,>(x: T[]) => [x[0], x[2], x[3]];

/** a fretted (12-TET) pitch, n half steps from A4 */
export const fretHz = (n: number) => midiHz(n + 69);
/** a ratio in cents */
export const ct = (r: number) => 1200 * Math.log2(r);
/** a frequency ratio p/q as a pair, in lowest terms */
export type Ratio = [number, number];
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const reduce = ([p, q]: Ratio): Ratio => { const g = gcd(p, q); return [p / g, q / g]; };
export const val = ([p, q]: Ratio) => p / q;
export const ratioText = ([p, q]: Ratio) => `${p}/${q}`;
/** a signed number as the book prints it: a true minus, one decimal ("+2.0", "−13.7") */
export const signed = (x: number, d = 1) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d);
/** cents in words, for a sentence: "11.7¢ above", "2.0¢ below", "exactly on" (signed cents stay on axes and in tables) */
export const centsWords = (c: number, d = 1) => (Math.abs(c) < 0.5 * 10 ** -d ? 'exactly on' : `${Math.abs(c).toFixed(d)}¢ ${c > 0 ? 'above' : 'below'}`);

/** a gap from a fret, for a reader who has not met the cent: in hundredths of a fret, with the cents beside it:
 *  "0.02 of a fret (2.0¢) above", "0.14 of a fret (13.7¢) below", "exactly on" */
export const fretGapWords = (c: number) => (Math.abs(c) < 0.05 ? 'exactly on' : `${(Math.abs(c) / 100).toFixed(2)} of a fret (${Math.abs(c).toFixed(1)}¢) ${c > 0 ? 'above' : 'below'}`);

/** the open strings, low to high (A4 = 440): E2 A2 D3 G3 B3 E4 */
export const OPEN = TUNING.map((m, i) => ({ name: STRING_NAMES[i], oct: octaveOf(m, STRING_NAMES[i]), n: m - 69, hz: midiHz(m) }));
/** frets from one open string to the next: 5 5 5 4 5 */
export const OPEN_GAPS = OPEN.slice(1).map((s, i) => s.n - OPEN[i].n);

// ---------------------------------------------------------------- the pure reading of each fret (Chapter 5)
/** the pure ratio each distance in frets is heard as, 0 to 11 (the tritone as 45/32, ♯4) */
export const PURE_OF_FRETS: Ratio[] = [[1, 1], [16, 15], [9, 8], [6, 5], [5, 4], [4, 3], [45, 32], [3, 2], [8, 5], [5, 3], [16, 9], [15, 8]];
/** any distance in frets, octaves included (15 frets: 2 × 6/5 = 12/5) */
export function pureOfFrets(k: number): Ratio {
  const o = Math.floor(k / 12), [p, q] = PURE_OF_FRETS[((k % 12) + 12) % 12];
  return reduce(o >= 0 ? [p * 2 ** o, q] : [p, q * 2 ** -o]);
}

// ---------------------------------------------------------------- two notes (Chapter 2)
export interface Stop { id: string; name: string; ratio: Ratio; frets: number }
/** the slider's stops, unison to octave: each pure interval and the fret beside it */
export const STOPS: Stop[] = [
  { id: 'unison', name: 'unison', ratio: [1, 1], frets: 0 }, { id: 'half-step', name: 'half step', ratio: [16, 15], frets: 1 },
  { id: 'M2', name: 'whole step', ratio: [9, 8], frets: 2 }, { id: 'm3', name: 'minor 3rd', ratio: [6, 5], frets: 3 },
  { id: 'M3', name: 'major 3rd', ratio: [5, 4], frets: 4 }, { id: '4th', name: '4th', ratio: [4, 3], frets: 5 },
  { id: 'tritone', name: 'tritone', ratio: [45, 32], frets: 6 }, { id: '5th', name: '5th', ratio: [3, 2], frets: 7 },
  { id: 'm6', name: 'minor 6th', ratio: [8, 5], frets: 8 }, { id: 'M6', name: 'major 6th', ratio: [5, 3], frets: 9 },
  { id: 'm7', name: 'minor 7th', ratio: [16, 9], frets: 10 }, { id: 'M7', name: 'major 7th', ratio: [15, 8], frets: 11 },
  { id: 'octave', name: 'octave', ratio: [2, 1], frets: 12 },
];
/** a pair of harmonics, one of each note: lit where they meet, a near-miss within 60¢, with its beat rate */
export interface Pair { i: number; j: number; f1: number; f2: number; lit: boolean; beat: number; gap: number }
export const LIT_HZ = 0.05, NEAR_CENTS = 60;
/** every pair of harmonics (lower note's i against upper's j, 1-based) that meets or nearly meets */
export function pairs(lo: number, nLo: number, up: number, nUp: number): Pair[] {
  const out: Pair[] = [];
  for (let i = 1; i <= nLo; i++) for (let j = 1; j <= nUp; j++) {
    const f1 = i * lo, f2 = j * up, gap = ct(f2 / f1), lit = Math.abs(f2 - f1) < LIT_HZ;
    if (lit || Math.abs(gap) < NEAR_CENTS) out.push({ i, j, f1, f2, lit, beat: Math.abs(f2 - f1), gap });
  }
  return out;
}
/** a beat this slow is heard as a swell; faster, as roughness */
export const SWELL_MAX = 20;

/** roughness (Plomp and Levelt's curve, in Sethares's fit). Each pair of harmonics f₁ ≤ f₂ with strengths a₁, a₂ adds
 *  min(a₁, a₂)·(e^(−3.5·s·Δf) − e^(−5.75·s·Δf)), s = 0.24/(0.021·f₁ + 19). The constants are those
 *  docs/BOOK_FIGURES.md gives, as Sethares's 1993 paper prints them (JASA 94, 1218-1228; not opened). The program of
 *  his later book (Tuning, Timbre, Spectrum, Scale; and the dissonance program on his university web page, read 2026-12-15)
 *  has 3.51, 5.75, 0.24, 0.0207, 18.96, a rounding apart, and weights a pair by the smaller strength, as here; the
 *  paper weights it by the product (Zahid, 2026-12-15). No dip moves with that choice, but the low-register rankings
 *  do (the whole step against the half step, the tritone against the half step), so the book prints those as this
 *  model's output, never as hearing research (review RR3B10, RR3B25; tests/bookReviewB.test.ts). */
export const RG = { b1: 3.5, b2: 5.75, dstar: 0.24, s1: 0.021, s2: 19 };
export function pairRoughness(f1: number, f2: number, a1: number, a2: number) {
  const lo = Math.min(f1, f2), d = Math.abs(f2 - f1), s = RG.dstar / (RG.s1 * lo + RG.s2);
  return Math.min(a1, a2) * (Math.exp(-RG.b1 * s * d) - Math.exp(-RG.b2 * s * d));
}
/** two string tones' summed roughness: the lower note f, the upper f·r, n harmonics each, strengths 1/k */
export function roughness(f: number, r: number, n: number) {
  let sum = 0;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) sum += pairRoughness(i * f, j * f * r, 1 / i, 1 / j);
  return sum;
}
/** the curve across the octave, one point a cent */
export const roughnessCurve = (f: number, n: number) => Array.from({ length: 1201 }, (_, c) => roughness(f, 2 ** (c / 1200), n));

// ---------------------------------------------------------------- the platform (Chapter 3)
/** notes over one low series: the whole numbers a : b : c … in lowest terms, and the series' bottom note, from each
 *  note's exact ratio to the lowest note. Never found from fretted frequencies (docs/BOOK_FIGURES.md, platform). */
export function platform(ratios: Ratio[]): { planks: number[]; bottom: Ratio } {
  const den = ratios.reduce((l, [, q]) => lcm(l, q), 1), ints = ratios.map(([p, q]) => (p * den) / q);
  const g = ints.reduce((a, b) => gcd(a, b));
  const planks = ints.map(x => x / g);
  // the bottom note, as a ratio to the lowest note: 1 / (the lowest note's plank)
  return { planks, bottom: [1, Math.min(...planks)] };
}
/** a chord as frets above its lowest note */
export interface Preset { id: string; name: string; low: number; frets: number[]; noFundamental?: boolean;
  /** Parts III to V: the platform given, not found from the frets: its bottom note (Hz) and each note's plank; the
   *  notes then stay where they are (no fret buttons) */
  base?: number; planks?: number[];
  /** several chords on the one platform, stepped through (the forms of a chord) */
  forms?: { name: string; low: number; frets: number[]; planks: number[] }[] }
/** low: the lowest note, half steps from A4 */
export const PRESETS: Record<string, Preset> = {
  'no-fundamental': { id: 'no-fundamental', name: 'A without its fundamental', low: -24, frets: [0], noFundamental: true },
  major: { id: 'major', name: 'A major', low: -12, frets: stepsOf('') },
  minor: { id: 'minor', name: 'A minor', low: -12, frets: stepsOf('m') },
  'open-e': { id: 'open-e', name: 'open E', low: -29, frets: [0, 7, 12, 16, 19, 24] },
  'open-em': { id: 'open-em', name: 'open E minor', low: -29, frets: [0, 7, 12, 15, 19, 24] },
  // (Chapter 18) the C chord's three forms on the top three strings, on one platform, C2 = C4 / 4: G3 C4 E4 on planks
  // 3, 4, 5; C4 E4 G4 on 4, 5, 6; E4 G4 C5 on 5, 6, 8
  inversions: { id: 'inversions', name: 'the forms of C', low: -9, frets: stepsOf(''), base: fretHz(-9) / 4, planks: [4, 5, 6], forms: [
    { name: '0 1 0', low: -14, frets: [0, 5, 9], planks: [3, 4, 5] }, { name: '5 5 3', low: -9, frets: stepsOf(''), planks: [4, 5, 6] },
    { name: '9 8 8', low: -5, frets: [0, 3, 8], planks: [5, 6, 8] }] },
  // (Chapter 20) A7 as harmonics 4, 5, 6, 7 of A1 = 55 Hz; on the frets A3 C♯4 E4 G4
  'dominant-7th': { id: 'dominant-7th', name: 'A7', low: -12, frets: stepsOf('7'), base: 55, planks: [4, 5, 6, 7] },
};
/** the octave of f nearest 110 Hz (on a log scale): where the bottom note is played */
export const nearA2 = (f: number) => f * 2 ** Math.round(Math.log2(110 / f));

// ---------------------------------------------------------------- the frets on one string (Chapter 4)
export const L_MM = 648;
/** fret k's distance from the nut */
export const fretX = (k: number, L = L_MM) => L * (1 - 2 ** (-k / 12));
/** a finger at x: frets from the nut (not whole), and its cents from the nearest fret */
export const fretsAtX = (x: number, L = L_MM) => 12 * Math.log2(L / (L - x));
export const centsFromFret = (x: number, L = L_MM) => { const f = fretsAtX(x, L); return 100 * (f - Math.round(f)); };
/** the still points of Chapter 1, as fractions of the string from the nut */
export const STILL: Ratio[] = [[1, 6], [1, 5], [1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3]];
/** evenly spaced wires, each as wide as the real 1st fret */
export const WIRE = fretX(1), WIRES = 17;
export const wireCents = (k: number, L = L_MM) => ct(L / (L - k * WIRE));

// ---------------------------------------------------------------- the twelve ties (Chapter 5)
export type TieKind = 'child' | 'two steps' | 'upside down' | 'siblings' | 'remote';
export interface Tie { fret: number; degree: string; note: string; ratio: Ratio; kinds: TieKind[]; tie: string;
  /** another reading, shown on request */ alt?: Ratio }
export const C4 = fretHz(-9);
export const TIES: Tie[] = [
  { fret: 1, degree: '♭2', note: 'D♭', ratio: [16, 15], kinds: ['upside down', 'two steps'], tie: 'C is D♭’s harmonic 15' },
  { fret: 2, degree: '2', note: 'D', ratio: [9, 8], kinds: ['two steps'], tie: 'D is G’s harmonic 3; C’s harmonic 9', alt: [10, 9] },
  { fret: 3, degree: '♭3', note: 'E♭', ratio: [6, 5], kinds: ['siblings'], tie: 'harmonics 5 and 6 of A♭' },
  { fret: 4, degree: '3', note: 'E', ratio: [5, 4], kinds: ['child'], tie: 'C’s harmonic 5' },
  { fret: 5, degree: '4', note: 'F', ratio: [4, 3], kinds: ['upside down'], tie: 'C is F’s harmonic 3' },
  { fret: 6, degree: '♭5', note: 'G♭', ratio: [64, 45], kinds: ['remote'], tie: 'far from C on both sides (as ♯4, F♯: 45/32)', alt: [45, 32] },
  { fret: 7, degree: '5', note: 'G', ratio: [3, 2], kinds: ['child'], tie: 'C’s harmonic 3' },
  { fret: 8, degree: '♭6', note: 'A♭', ratio: [8, 5], kinds: ['upside down'], tie: 'C is A♭’s harmonic 5' },
  { fret: 9, degree: '6', note: 'A', ratio: [5, 3], kinds: ['siblings'], tie: 'harmonics 3 and 5 of F' },
  { fret: 10, degree: '♭7', note: 'B♭', ratio: [16, 9], kinds: ['upside down', 'two steps'], tie: 'C is B♭’s harmonic 9', alt: [9, 5] },
  { fret: 11, degree: '7', note: 'B', ratio: [15, 8], kinds: ['two steps'], tie: 'B is G’s harmonic 5; C’s harmonic 15' },
];
/** harmonic 7, against the ♭7's fret */
export const H7: Tie = { fret: 10, degree: 'h7', note: 'B♭', ratio: [7, 4], kinds: ['child'], tie: 'C’s harmonic 7, between two frets' };
/** a tie's parent, where it has a near one: the lower note ÷ q for p/q (q ≤ 5) */
export const parentOf = ([p, q]: Ratio) => (q > 1 && q <= 5 && p <= 8 ? q : null);
/** pure minus fret, in cents */
export const pureMinusFret = (r: Ratio, frets: number) => ct(val(r)) - 100 * frets;

// ---------------------------------------------------------------- the pure grid (Chapters 5, 7, 8)
export const FIFTH = ct(3), THIRD = ct(5);
/** the point (a, b), 3ᵃ·5ᵇ, folded into one octave above home: as a ratio and in cents */
export function gridRatio(a: number, b: number): Ratio {
  let p = 3 ** Math.max(a, 0) * 5 ** Math.max(b, 0), q = 3 ** Math.max(-a, 0) * 5 ** Math.max(-b, 0);
  while (p / q >= 2) q *= 2;
  while (p / q < 1) p *= 2;
  return reduce([p, q]);
}
/** how far (a, b) is from the nearest octave of home, in cents, in (−600, 600] */
export function dial(a: number, b: number) {
  const c = (((a * FIFTH + b * THIRD) % 1200) + 1200) % 1200;
  return c > 600 ? c - 1200 : c;
}
/** a point's pitch folded into [home, 2·home) */
export const gridHz = (home: number, a: number, b: number) => home * val(gridRatio(a, b));
/** on the frets: 7a + 4b half steps above home, mod 12 */
export const gridFret = (a: number, b: number) => (((7 * a + 4 * b) % 12) + 12) % 12;
/** pure minus fret at (a, b): 1.955·a − 13.686·b cents */
export const drift = (a: number, b: number) => a * (FIFTH - 1900) + b * (THIRD - 2800);
/** the grid's points within `c` cents of home, (0, 0) left out */
export function closeToHome(c: number, A = 12, B = 4) {
  const out: { a: number; b: number; d: number }[] = [];
  for (let a = -A; a <= A; a++) for (let b = -B; b <= B; b++) if ((a || b) && Math.abs(dial(a, b)) <= c) out.push({ a, b, d: dial(a, b) });
  return out;
}
/** the three marked walks: each a list of unit steps */
export const WALKS: { id: string; name: string; to: [number, number]; steps: [number, number][] }[] = [
  { id: 'fifths', name: 'Twelve 5ths', to: [12, 0], steps: Array(12).fill([1, 0]) },
  { id: 'thirds', name: 'Three major 3rds', to: [0, 3], steps: Array(3).fill([0, 1]) },
  { id: 'syntonic', name: 'Four 5ths, one 3rd down', to: [4, -1], steps: [[1, 0], [1, 0], [1, 0], [1, 0], [0, -1]] },
];

// ---------------------------------------------------------------- the comma loop (Chapter 6)
/** C → Am → Dm → G → C, each chord pure, each step holding the shared note; ratios from the first C */
export const LOOP: { chord: string; notes: Ratio[]; points: [number, number][] }[] = [
  { chord: 'C', notes: [[1, 1], [5, 4], [3, 2]], points: [[0, 0], [0, 1], [1, 0]] },
  { chord: 'Am', notes: [[5, 6], [1, 1], [5, 4]], points: [[-1, 1], [0, 0], [0, 1]] },
  { chord: 'Dm', notes: [[5, 6], [10, 9], [4, 3]], points: [[-1, 1], [-2, 1], [-1, 0]] },
  { chord: 'G', notes: [[10, 9], [40, 27], [50, 27]], points: [[-2, 1], [-3, 1], [-3, 2]] },
  { chord: 'C', notes: [[80, 81], [100, 81], [40, 27]], points: [[-4, 1], [-4, 2], [-3, 1]] },
];
/** the same chords on the frets, half steps above C4 */
export const LOOP_FRETS = [stepsOf(''), [-3, 0, 4], [-3, 2, 5], [2, 7, 11], stepsOf('')];
export const COMMA = 81 / 80, LAPS = 5;
/** home after n laps, and where the needle points */
export const homeAfter = (n: number, home = C4) => home * (80 / 81) ** n;
export const needle = (n: number) => -n * ct(COMMA);
/** the loop's chords in lap n (1, 2 …), pure: frequencies */
export const lapHz = (n: number, home = C4) => LOOP.map(c => c.notes.map(r => home * val(r) * (80 / 81) ** (n - 1)));

// ---------------------------------------------------------------- the price list (Chapter 6)
export const PRICES: { name: string; ratio: Ratio; frets: number }[] = [
  { name: 'octave', ratio: [2, 1], frets: 12 }, { name: '5th', ratio: [3, 2], frets: 7 }, { name: '4th', ratio: [4, 3], frets: 5 },
  { name: 'major 3rd', ratio: [5, 4], frets: 4 }, { name: 'minor 3rd', ratio: [6, 5], frets: 3 }, { name: 'major 6th', ratio: [5, 3], frets: 9 },
  { name: 'minor 6th', ratio: [8, 5], frets: 8 }, { name: 'harmonic 7', ratio: [7, 4], frets: 10 },
];
/** a fretted 5th is a twelfth of the Pythagorean comma narrow; a fretted major 3rd, the syntonic comma less four of those wide */
export const PYTH = ct(3 ** 12 / 2 ** 19), SYNT = ct(81 / 80);

// ---------------------------------------------------------------- fold out the 2s (Chapter 3, F36)
/** the odd part of n: n with every factor 2 removed, and how many halvings that took */
export function oddPart(n: number): { odd: number; halvings: number } { let k = 0; while (n % 2 === 0 && n > 0) { n /= 2; k++; } return { odd: n, halvings: k }; }
/** a chord's three steps, from each note's exact ratio to the lowest note: the multiplier that clears the fractions,
 *  the whole numbers, their odd parts, the note that holds the 1 (or null: the bottom note is hidden), and which note
 *  is which note's harmonic (octaves aside: oⱼ divides oᵢ) */
export function foldTwos(ratios: Ratio[]) {
  const mult = ratios.reduce((l, [, q]) => lcm(l, q), 1), whole = ratios.map(([p, q]) => (p * mult) / q);
  const odds = whole.map(n => oddPart(n));
  const one = odds.findIndex(o => o.odd === 1);
  const ties: { i: number; j: number; harmonic: number | null }[] = [];
  for (let i = 0; i < ratios.length; i++) for (let j = 0; j < ratios.length; j++)
    if (i !== j) ties.push({ i, j, harmonic: odds[i].odd % odds[j].odd === 0 ? odds[i].odd / odds[j].odd : null });
  return { mult, whole, odds: odds.map(o => o.odd), halvings: odds.map(o => o.halvings), one: one < 0 ? null : one, ties };
}
/** the greatest common divisor of frequencies given as exact multiples (Hz × 1000, rounded) */
export const hzGcd = (fs: number[]) => fs.map(f => Math.round(f * 1000)).reduce((a, b) => gcd(a, b)) / 1000;
/** the fold-twos presets: the notes as frets above the lowest, from a lowest note (half steps from A4) */
export const FOLD_PRESETS: Record<string, { low: number; frets: number[]; names: string[] }> = {
  major: { low: -12, frets: stepsOf(''), names: notesOf('A') },
  minor: { low: -12, frets: stepsOf('m'), names: notesOf('Am') },
  fifth: { low: -12, frets: [0, 7], names: ['A', 'E'] },
  inverted: { low: -8, frets: [0, 3, 8], names: turned(notesOf('A')) },
  major7: { low: -16, frets: stepsOf('maj7'), names: notesOf('Fmaj7') },
  'root-5-7': { low: -12, frets: shell(stepsOf('maj7')), names: shell(notesOf('Amaj7')) },
};
