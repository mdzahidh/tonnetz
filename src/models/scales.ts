// The modes as homes (ARCH D6): the major scale's seven notes with home on another of them. What a mode is, in numbers;
// every view that counts from a home reads it here; and the key itself: its tonic's name, its scale, the letters its notes are written on.
// Pure: no DOM.
import { fixed } from './fixed';
import { mod } from '../core/cd';
import { MAJOR, halfStepsUp, lettersUp, pretty, spellUp, writtenOut, pcOf } from './note';

/** the modes that can be home (Locrian's own chord is diminished: it is a scale over iiø7, not a home) */
export type ModeName = 'dorian' | 'phrygian' | 'lydian' | 'mixolydian';
export const MODE_NAMES: ModeName[] = ['dorian', 'phrygian', 'lydian', 'mixolydian'];
export const isMode = (s: string): s is ModeName => (MODE_NAMES as string[]).includes(s);
/** each mode's place in its major scale (Dorian on the 2nd note), the quality of its home chord, its scale above home, and
 *  the note that sets it apart from plain major or minor: letter steps, half steps, its number */
export const MODE: Record<ModeName, { at: number; kind: '' | 'm'; scale: number[]; own: [number, number, string] }> = {
  dorian: { at: 1, kind: 'm', scale: [0, 2, 3, 5, 7, 9, 10], own: [5, 9, '6'] },
  phrygian: { at: 2, kind: 'm', scale: [0, 1, 3, 5, 7, 8, 10], own: [1, 1, '♭2'] },
  lydian: { at: 3, kind: '', scale: [0, 2, 4, 6, 7, 9, 11], own: [3, 6, '♯4'] },
  mixolydian: { at: 4, kind: '', scale: [0, 2, 4, 5, 7, 9, 10], own: [6, 10, '♭7'] },
};
/** the seven modes of the major scale, from its 1st degree to its 7th */
export const SEVEN_MODES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
/** a mode of the major scale by its degree (0 Ionian): its steps, the plain scale of its kind, major or minor, and which of its degrees differ from that (Dorian: the 6th) */
export function modeOn(i: number) {
  const steps = MAJOR.map((_, d) => mod(MAJOR[(i + d) % 7] - MAJOR[i], 12)), plain = steps[2] === 4 ? MAJOR : MINOR;
  return { name: SEVEN_MODES[i], steps, kind: (steps[2] === 4 ? '' : 'm') as '' | 'm', fifth: steps[4], own: steps.flatMap((f, d) => (f !== plain[d] ? [d] : [])) };
}
export const modeLabel = (m: ModeName) => m[0].toUpperCase() + m.slice(1);
/** the two pentatonics, in half steps above the root */
export const MINOR_PENTA = [0, 3, 5, 7, 10], MAJOR_PENTA = [0, 2, 4, 7, 9];
/** the minor scales, in half steps above the tonic: natural, with its 7th raised, with its 6th and 7th raised */
export const MINOR = [0, 2, 3, 5, 7, 8, 10], HARMONIC = [0, 2, 3, 5, 7, 8, 11], MELODIC = [0, 2, 3, 5, 7, 9, 11];
/** half steps from the parent major's tonic up to the mode's home */
export const modeStep = (m: ModeName) => MAJOR[MODE[m].at];
/** the seven notes of a home, in half steps above it: major, natural minor, or the mode */
export const scaleOf = (key: { kind: '' | 'm'; mode?: ModeName }) => key.mode ? MODE[key.mode].scale : key.kind ? MINOR : MAJOR;

// ---------------------------------------------------------------- the key
export interface Key { tonic: string; kind: '' | 'm';
  /** a mode as home (D6); none: the key's own major or minor */
  mode?: ModeName }
/** a home: its root, major or minor by its own chord, and the mode where it is one (G Mixolydian: 7, '', 'mixolydian') */
export type Home = [number, '' | 'm', ModeName?];
/** the relative major's root: the one map a key and its relative minor share */
export const mapRoot = (r: number, k: '' | 'm', mode?: ModeName) => mode ? mod(r - modeStep(mode), 12) : k === '' ? r : mod(r + 3, 12);

/** the twelve homes by the names players write: D♭ major (5♭, not C♯'s 7♯), G♯ minor (5♯, not A♭'s 7♭), D♯ minor (6♯, on F♯ major's map, its relative) */
export const MAJOR_TONICS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const MINOR_TONICS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
/** the tonic with so many sharps (or flats, below 0) in its signature: a major key's from C, a minor key's from A */
export const keyBySignature = (sharps: number, from = 'C') => spellUp(from, mod(4 * sharps, 7), mod(7 * sharps, 12));
/** the keys written on sheet music, up to seven sharps, then up to seven flats */
const fifths = (from: string) => [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5, -6, -7].map(k => keyBySignature(k, from));
export const WRITTEN_MAJOR = fifths('C'), WRITTEN_MINOR = fifths('A');
/** a key's tonic as the map spells its home */
export const tonicName = (r: number, k: '' | 'm', mode?: ModeName): string => mode ? spellUp(MAJOR_TONICS[mapRoot(r, k, mode)], MODE[mode].at, modeStep(mode)) : (k === '' ? MAJOR_TONICS : MINOR_TONICS)[mod(r, 12)];
/** the home as it is called: C major, A minor, G Mixolydian */
export const homeCalled = (r: number, k: '' | 'm', mode?: ModeName) => `${tonicName(r, k, mode)} ${mode ? modeLabel(mode) : k ? 'minor' : 'major'}`;
/** the notes of a key in half steps over its tonic; a minor key's raised 7th with them unless `strict` */
export const homeSteps = (key: Key, strict = false) => [...scaleOf(key), ...(!strict && key.kind === 'm' && !key.mode ? [11] : [])];
/** the same as frets, one of twelve each */
export const keyPcs = (key: Key, strict = false) => homeSteps(key, strict).map(s => mod(pcOf(key.tonic) + s, 12));
/** the seven notes of a key as it writes them, each on a letter of its own from the tonic; with `raised`, a minor key's raised 6th and 7th after them */
export const keyNotes = (key: Key, raised = false) => [...scaleOf(key).map((f, d) => spellUp(key.tonic, d, f)), ...(raised && key.kind && !key.mode ? [spellUp(key.tonic, 5, 9), spellUp(key.tonic, 6, 11)] : [])].map(pretty);
/** the same from the key's root as a fret, doubles written out as core has them */
export const keySpelled = (r: number, k: '' | 'm', mode?: ModeName): string[] => keyNotes({ tonic: tonicName(r, k, mode), kind: k, mode }, true).map(writtenOut);
/** every note is written as the key writes it (natural minor, plus the raised 7th of V): a question of spelling, for the names only */
export function writtenIn(key: Key, names: string[], strict = false) {
  return names.every(n => {
    const deg = lettersUp(key.tonic, n), acc = mod(halfStepsUp(key.tonic, n) - scaleOf(key)[deg] + 6, 12) - 6;
    return acc === 0 || (!strict && key.kind === 'm' && !key.mode && deg === 6 && acc === 1);
  });
}

fixed({ SEVEN_MODES, MODE_NAMES, MODE, MINOR_PENTA, MAJOR_PENTA, MINOR, HARMONIC, MELODIC, MAJOR_TONICS, MINOR_TONICS, WRITTEN_MAJOR, WRITTEN_MINOR });
