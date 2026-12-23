// The modes as homes (ARCH D6): the major scale's seven notes with home on another of them. What a mode is, in numbers;
// every view that counts from a home reads it here. Pure: no imports, no DOM.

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
export const modeLabel = (m: ModeName) => m[0].toUpperCase() + m.slice(1);
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
/** half steps from the parent major's tonic up to the mode's home */
export const modeStep = (m: ModeName) => MAJOR[MODE[m].at];
/** the seven notes of a home, in half steps above it: major, natural minor, or the mode */
export const scaleOf = (key: { kind: '' | 'm'; mode?: ModeName }) => key.mode ? MODE[key.mode].scale : key.kind ? MINOR : MAJOR;
