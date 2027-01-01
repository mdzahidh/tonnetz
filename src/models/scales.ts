// The modes as homes (ARCH D6): the major scale's seven notes with home on another of them. What a mode is, in numbers;
// every view that counts from a home reads it here; and the key itself: its tonic's name, its scale, the letters its notes are written on.
// Pure: no DOM.
import { fixed } from './fixed';
import { mod } from '../core/cd';
import { MAJOR, accidentals, halfStepsUp, lettersUp, pretty, spellUp, writtenOut, pcOf } from './note';

/** the modes that can be home (Locrian's own chord is diminished: it is a scale over iiø7, not a home) */
export type ModeName = 'dorian' | 'phrygian' | 'lydian' | 'mixolydian';
export const MODE_NAMES: ModeName[] = ['dorian', 'phrygian', 'lydian', 'mixolydian'];
export const isMode = (s: string): s is ModeName => (MODE_NAMES as string[]).includes(s);
/** the seven modes of the major scale, from its 1st degree to its 7th */
export const SEVEN_MODES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
/** the major scale's notes from another of them (0: itself), in half steps above it */
const from = (i: number) => MAJOR.map((_, d) => mod(MAJOR[(i + d) % 7] - MAJOR[i], 12)), raised = (l: number[], ...ds: number[]) => l.map((f, d) => (ds.includes(d + 1) ? f + 1 : f));
/** the minor scales, in half steps above the tonic: natural (the major scale from its 6th), with its 7th raised, with its 6th and 7th raised */
export const MINOR = from(5), HARMONIC = raised(MINOR, 7), MELODIC = raised(MINOR, 6, 7);
/** a mode of the major scale by its degree (0 Ionian): its steps, the plain scale of its kind, major or minor, and which of its degrees differ from that (Dorian: the 6th) */
export function modeOn(i: number) {
  const steps = from(i), plain = steps[2] === 4 ? MAJOR : MINOR;
  return { name: SEVEN_MODES[i], steps, kind: (steps[2] === 4 ? '' : 'm') as '' | 'm', fifth: steps[4], own: steps.flatMap((f, d) => (f !== plain[d] ? [d] : [])) };
}
/** the modes of one home (parallel modes): the same 1 and seven scales on it, in the order of the degrees of the major key each is from (Ionian on its 1st, Dorian on its 2nd …). Each with the
 *  quality of its home chord; the major key whose notes it has (its `parent`; `written`: that key is written so, not only heard); and what it changes in the plain major or minor
 *  scale on the same 1, as degrees counted against the major scale */
export const parallelModes = (tonic: string) => SEVEN_MODES.map((_, i) => { const m = modeOn(i), notes = m.steps.map((f, d) => spellUp(tonic, d, f)), plain = m.kind ? MINOR : MAJOR, parent = notes[(7 - i) % 7], say = (l: number[]) => m.own.map(d => accidentals(l[d] - MAJOR[d]) + (d + 1)), written = WRITTEN_MAJOR.includes(parent);
  return { name: m.name, notes, quality: m.fifth === 6 ? 'Diminished' : m.kind ? 'Minor' : 'Major', kind: m.kind, parent: written ? parent : MAJOR_TONICS[pcOf(parent)], written, was: say(plain), is: say(m.steps) }; });
export const modeLabel = (m: ModeName) => m[0].toUpperCase() + m.slice(1);
/** each mode's place in its major scale (Dorian on the 2nd note), the quality of its home chord, its scale above home, and
 *  the note that sets it apart from plain major or minor: letter steps, half steps, its number */
export const MODE = Object.fromEntries(MODE_NAMES.map(m => { const at = SEVEN_MODES.indexOf(modeLabel(m)), { steps, kind, own: [d] } = modeOn(at);
  return [m, { at, kind, scale: steps, own: [d, steps[d], accidentals(steps[d] - MAJOR[d]) + (d + 1)] }]; })) as Record<ModeName, { at: number; kind: '' | 'm'; scale: number[]; own: [number, number, string] }>;
/** the two pentatonics, in half steps above the root */
export const MINOR_PENTA = [0, 3, 5, 7, 10], MAJOR_PENTA = [0, 2, 4, 7, 9];
/** half steps from the parent major's tonic up to the mode's home */
export const modeStep = (m: ModeName) => MAJOR[MODE[m].at];
/** the seven notes of a home, in half steps above it: major, natural minor, or the mode */
export const scaleOf = (key: { kind: '' | 'm'; mode?: ModeName }) => key.mode ? MODE[key.mode].scale : key.kind ? MINOR : MAJOR;

// ---------------------------------------------------------------- the key
export interface Key { tonic: string; kind: '' | 'm';
  /** a mode as home (D6); none: the key's own major or minor */
  mode?: ModeName }
/** a home: its root, major or minor by its own chord, and the mode where it is one (G Mixolydian: 7, '', 'mixolydian'). Its root is its fret, 0–11, and is called as
 *  tonicName says; the same less twelve is that home on its flat side, where it has one (`FLAT_SIDE`): 6 is F♯ major, −6 G♭ major */
export type Home = [number, '' | 'm', ModeName?];
/** the relative major's root: the one map a key and its relative minor share */
export const mapRoot = (r: number, k: '' | 'm', mode?: ModeName) => homeUp(r, mode ? -modeStep(mode) : k === '' ? 0 : 3);
/** a root so many half steps over (or under) another, on the same side: E♭ minor, −9, is 9 over G♭, −6 */
export const homeUp = (r: number, by: number) => mod(r + by, 12) - (r < 0 ? 12 : 0);

/** the twelve homes by the names players write: D♭ major (5♭, not C♯'s 7♯), G♯ minor (5♯, not A♭'s 7♭), D♯ minor (6♯, on F♯ major's map, its relative) */
export const MAJOR_TONICS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const MINOR_TONICS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
/** the tonic with so many sharps (or flats, below 0) in its signature: a major key's from C, a minor key's from A */
export const keyBySignature = (sharps: number, from = 'C') => spellUp(from, mod(4 * sharps, 7), mod(7 * sharps, 12));
/** the keys written on sheet music, up to seven sharps, then up to seven flats */
const fifths = (from: string) => [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5, -6, -7].map(k => keyBySignature(k, from));
export const WRITTEN_MAJOR = fifths('C'), WRITTEN_MINOR = fifths('A');
/** F♯ major has six sharps and G♭ major six flats: one key under two names, neither the plainer, and so with the minor and the modes on their notes (D♯ and E♭ minor). Here alone
 *  the song's letters, or the user's, say which (F371); in every other pair one name has fewer sharps or flats, and is the one used */
export const FLAT_SIDE = keyBySignature(-6);
const onFlats = (r: number, k: '' | 'm', mode?: ModeName) => r < 0 && mod(mapRoot(r, k, mode), 12) === pcOf(FLAT_SIDE);
/** a key's tonic as the map spells its home */
export const tonicName = (r: number, k: '' | 'm', mode?: ModeName): string => { const flat = onFlats(r, k, mode); return mode ? spellUp(flat ? FLAT_SIDE : MAJOR_TONICS[mod(mapRoot(r, k, mode), 12)], MODE[mode].at, modeStep(mode))
  : flat ? spellUp(FLAT_SIDE, k ? 5 : 0, k ? 9 : 0) : (k === '' ? MAJOR_TONICS : MINOR_TONICS)[mod(r, 12)]; };
/** the root of a home, from a key as it is written: its fret, or that less twelve where it is written on the flat side (G♭ major, E♭ minor, A♭ Dorian) */
export const homeRoot = ({ tonic, kind, mode }: Key): number => { const r = pcOf(tonic); return onFlats(r - 12, kind, mode) && tonicName(r - 12, kind, mode) === tonic ? r - 12 : r; };
/** the same home by its other name, where neither is the plainer: F♯ major for G♭ major; else null */
export const otherName = (r: number, k: '' | 'm', mode?: ModeName): number | null => (mod(mapRoot(r, k, mode), 12) === pcOf(FLAT_SIDE) ? (r < 0 ? r + 12 : r - 12) : null);
/** the twelve homes of a kind by the names players write, from a tonic up by half steps (or by fifths, `step` 7), the one of two names under both */
export const keysFrom = (from: number, kind: '' | 'm', mode?: ModeName, step = 1): Key[] => [...Array(12).keys()].flatMap(i => { const r = mod(from + step * i, 12), o = otherName(r, kind, mode); return [r, ...(o === null ? [] : [o])].map(x => ({ tonic: tonicName(x, kind, mode), kind, ...(mode ? { mode } : {}) })); });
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
