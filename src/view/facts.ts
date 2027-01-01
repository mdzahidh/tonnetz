// What is so of a chord in a key, worked out from its sound (ARCH D9). A chord here is its notes in half steps over home and each note's place over
// the chord's own root (its 3rd, its 7th); what home is called, and how the key writes a note, is never asked, so that a fact is the same in every
// key. The views ask here and put the answer in words (the names are naming.ts's, the sentences their own); none decides one itself. No DOM.
import { mod } from '../core/cd';
import { scaleOf, type ModeName } from './modes';
import { pcOf } from './theory';

export interface HomeKey { tonic: string; kind: '' | 'm'; mode?: ModeName }
const LETTERS = 'CDEFGAB', letter = (n: string) => LETTERS.indexOf(n[0]);
/** half steps over home */
export const over = (key: HomeKey, note: string) => mod(pcOf(note) - pcOf(key.tonic), 12);
/** the notes of home, in half steps over it; a minor key's raised 7th with them unless `strict` */
export const homeSteps = (key: HomeKey, strict = false) => [...scaleOf(key), ...(!strict && key.kind === 'm' && !key.mode ? [11] : [])];

/** Every note of the chord (its root first) is the key's own. A minor key's raised 7th is its own only where the chord has it as the 7th degree:
 *  the 3rd of V, the root of vii°, the ♯5 of ♭III+; not the 3rd of ♭vi, which is the 1st degree lowered (F A♭ C in A minor), nor ii°'s 7th.
 *  Which degree a note is, is counted from the chord's root and the root's place in the scale, never from the letters the key is written with */
export const within = (key: HomeKey, notes: string[], strict = false): boolean => !foreign(key, notes, strict).length;
/** the notes of the chord (its root first) that are not the key's own, by the same rule */
export function foreign(key: HomeKey, notes: string[], strict = false): string[] {
  const scale = scaleOf(key), root = over(key, notes[0]), at = root === 11 && key.kind && !key.mode ? 6 : scale.indexOf(root);
  return notes.filter(n => { const s = over(key, n); if (scale.includes(s)) return false;
    return !(!strict && key.kind === 'm' && !key.mode && s === 11 && at >= 0 && mod(at + letter(n) - letter(notes[0]), 7) === 6); });
}

// ---------------------------------------------------------------- what a chord is, from its own notes
/** a chord as the facts take it: its notes, the root first, and each one's place over the root ("♭3") */
export interface Notes { root: string; notes: string[]; formula: string[]; bass?: string; foreignBass?: true; unnamed?: true }
const has = (c: Notes, ...fs: string[]) => fs.every(f => c.formula.includes(f));
/** the triad the chord holds on its root: major, minor or diminished; none for a sus, augmented, power or no-5th chord */
export const triadOf = (c: Notes): '' | 'm' | '°' | null => (has(c, '3', '5') ? '' : has(c, '♭3', '5') ? 'm' : has(c, '♭3', '♭5') ? '°' : null);
/** a dominant 7th, whatever else it holds: a major 3rd and a minor 7th, and so a tritone */
export const isDominant = (c: Notes) => has(c, '3', '♭7');
/** with a 5th, a 9th or a 13th that a player alters on its way down a 5th */
const altered = (c: Notes) => ['♯5', '♭9', '♯9', '♭13'].some(f => c.formula.includes(f));
/** a diminished 7th, 1 ♭3 ♭5 𝄫7: a minor 3rd between each note and the next */
export const isDim7 = (c: Notes) => has(c, '♭3', '♭5') && (has(c, '𝄫7') || has(c, '6')) && c.formula.length === 4;

// ---------------------------------------------------------------- its place in the key
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], MEL = [0, 2, 3, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], PHR = [0, 1, 3, 5, 7, 8, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
/** every note of the chord is in one of these scales over home */
const inOne = (key: HomeKey, c: Notes, ...scales: number[][]) => scales.some(x => c.notes.every(n => x.includes(over(key, n))));
/** the root the chord does its job from: its own, but for a diminished 7th that is the key's leading-tone 7th by another of its names (B°7 is G♯°7 in
 *  A minor, the same four frets), whose job is vii°7's */
export const jobRoot = (key: HomeKey, c: Notes) => (!key.mode && isDim7(c) && !c.foreignBass && c.notes.every(n => [11, 2, 5, 8].includes(over(key, n))) ? 11 : over(key, c.root));
/** the major or minor triad the key itself has on a root, half steps over home (a minor key's V, which takes the raised 7th, is major); none where it has neither */
export function keyTriad(key: HomeKey, at: number): '' | 'm' | undefined {
  if (key.kind === 'm' && !key.mode && at === 7) return '';
  const own = scaleOf(key), all = (...st: number[]) => st.every(x => own.includes(mod(at + x, 12)));
  return all(0, 4, 7) ? '' : all(0, 3, 7) ? 'm' : undefined;
}
export type Fn = 'tonic' | 'subdominant' | 'dominant';
/** tonic, subdominant or dominant: only of a chord of a major or a minor key that holds the triad on its degree. Three functions, as Riemann's theory has
 *  them: vi and iii share two notes with I, ii with IV, vii° with V; in minor ♭VI goes with iv and ♭VII, which leads to ♭III, with v. A mode's chords have none */
export function functionIn(key: HomeKey, c: Notes): Fn | '' {
  if (key.mode || c.unnamed || c.foreignBass || triadOf(c) === null || !(within(key, c.notes) || key.kind && isDim7(c) && jobRoot(key, c) === 11)) return '';
  return functionAt(key.kind, jobRoot(key, c));
}
/** the job of the key's own chord on a degree, half steps over home */
export function functionAt(kind: '' | 'm', at: number): Fn | '' {
  const T = kind ? [0, 3] : [0, 4, 9], S = kind ? [2, 5, 8] : [2, 5], D = kind ? [7, 10, 11] : [7, 11];
  return T.includes(at) ? 'tonic' : S.includes(at) ? 'subdominant' : D.includes(at) ? 'dominant' : '';
}
/** the degree a key's own numeral stands on, half steps over home, as the map's triangles carry it (ii, vii°; a minor key's VI on its ♭6, V on its 5) */
export const stepOf = (kind: '' | 'm', numeral: string) => { const d = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(numeral.replace(/[^IViv]/g, '').toUpperCase()); return d < 0 ? -1 : d === 6 && numeral.includes('°') ? 11 : scaleOf({ kind })[d]; };
/** the key's home chord, in any inversion: the tonic triad, with or without color. In a major or a minor key a color may come from outside (Am6, A7 may
 *  not: with its ♭7 it points on, to IV). A mode's home is its own chord, built on its own seven notes: G7 in G Mixolydian, whose ♭7 makes the mode, and
 *  not Gmaj7, which is G major's (F335); Dm7 and Dm6 in D Dorian, and not Dm(maj7) */
export const isTonic = (key: HomeKey, c: Notes) => over(key, c.root) === 0 && !c.foreignBass && triadOf(c) === key.kind && (key.mode ? within(key, c.notes) : !isDominant(c));
/** home at rest: the same, on its root */
export const isHome = (key: HomeKey, c: Notes) => isTonic(key, c) && !c.bass;
/** home over its 5th: a six-four chord. The bass and home's root make a 4th, which the ear hears lean on: no phrase closes on it */
export const isSixFour = (key: HomeKey, c: Notes) => isTonic(key, c) && !!c.bass && over(key, c.bass) === 7;

/** a minor key's own dominant: a major chord on its 5th whose notes are all in the harmonic or the melodic minor, the raised 7th among them */
export const minorV = (key: HomeKey, c: Notes) => key.kind === 'm' && !key.mode && !c.foreignBass && over(key, c.root) === 7 && triadOf(c) === '' && inOne(key, c, HAR, MEL);

/** The first chord acts as the second's dominant: a major chord a 5th over it, with its ♭7, or onto home, or from outside the key. C → F in C is home to the
 *  subdominant, and no dominant of F; nor is G7, home in G Mixolydian, a dominant of C */
export const actsAsDominant = (key: HomeKey, a: Notes, b: Notes) => mod(over(key, b.root) - over(key, a.root), 12) === 5 && has(a, '3') && !has(a, '7') && !isTonic(key, a) && (has(a, '♭7') || over(key, b.root) === 0 || !within(key, a.notes));

// ---------------------------------------------------------------- why a chord from outside the key is there
/** one reason a chord from outside the key is there. `to`: the chord it leads to, by its root over home, and that chord's triad */
export type Source = { is: 'borrowed' | 'neapolitan' | 'blues' | 'own' } | { is: 'dominant' | 'leading' | 'tritone' | 'two'; to: number; q: '' | 'm' };
/** Every reason that holds of the chord, the one it is best known by first; none for a chord of the key, for home with a color, and where no reason holds.
 *  Each is decided on the chord's own notes, never on its name:
 *  - dominant: a major chord, or any dominant 7th, a 5th above a major or minor chord of the key (not home); a major 7th pulls nowhere
 *  - tritone: a dominant 7th a half step above a major or minor chord of the key: it has the tritone of that chord's own dominant
 *  - leading: a diminished or half-diminished chord a half step under one
 *  - two: a half-diminished 7th a whole step above a minor chord of the key: the ii of that chord's own ii–V
 *  - borrowed: every note is in a scale on the same home: a major key's minor and its modes, a minor key's major and its modes
 *  - own: the key's V, or its home, with a note of it raised or added: its own chord still, which its numeral says */
export function sourcesOf(key: HomeKey, c: Notes): Source[] {
  if (c.unnamed || c.foreignBass || within(key, c.notes) || isTonic(key, c)) return [];
  const at = over(key, c.root), tri = triadOf(c), dom = isDominant(c), maj7 = has(c, '7'), plain = !altered(c), out: Source[] = [], minor = !!key.kind;
  const to = (is: 'dominant' | 'leading' | 'tritone' | 'two', root: number) => { const q = keyTriad(key, mod(root, 12)); if (q !== undefined && mod(root, 12) !== 0) out.push({ is, to: mod(root, 12), q }); };
  if (!key.mode && isDim7(c) && jobRoot(key, c) === 11 && minor) return [];
  if (!key.mode) {
    if (at === 7 && has(c, '3') && !maj7) return [{ is: 'own' }];
    if (at === 0 && tri === null && has(c, '3') && !dom) return [{ is: 'own' }];
    if (at === 1 && tri === '' && !dom && !maj7) return [{ is: 'neapolitan' }];
    // a major key's IV7 and ♭VII7 in their plain dress: the blues' IV, and the backdoor's ♭VII, whose home is the parallel minor; with altered notes each
    // is some other chord's dominant or its substitute, below
    if (!minor && at === 5 && dom && (plain || has(c, '♯9') && !has(c, '♯5'))) return [{ is: 'blues' }];
    if (!minor && at === 10 && dom && plain) return [{ is: 'borrowed' }];
    // a minor key's IV and IV7, Dorian's: borrowed, and ♭VII's dominant too
    if (minor && at === 5 && tri === '' && inOne(key, c, DOR, MEL)) out.push({ is: 'borrowed' });
    if (minor && at === 0 && tri === '' && !dom && inOne(key, c, MAJ)) out.push({ is: 'borrowed' });      // (the Picardy third)
  }
  if (!maj7 && (tri === '' || dom)) to('dominant', at + 5);
  if (dom && !out.length) { if (at === 1) out.push({ is: 'tritone', to: 0, q: key.kind }); else to('tritone', at - 1); }
  const low = has(c, '♭3') && has(c, '♭5');
  // (a half-diminished 7th is met far more as the ii of a minor ii–V than as a leading-tone chord: Em7♭5 in C is on its way to A7 and Dm. A minor
  //  key's viø7 and vi° are Dorian's: borrowed)
  if (low && has(c, '♭7') && at !== 11 && !(at === 2) && keyTriad(key, mod(at - 2, 12)) === 'm') to('two', at - 2);
  else if (low && !isDim7(c) && minor && !key.mode && inOne(key, c, DOR)) out.push({ is: 'borrowed' });
  else if (low && at !== 11) to('leading', at + 1);
  if (!out.length && !key.mode && !dom) {
    const home = minor ? inOne(key, c, DOR, MAJ) || at === 1 && inOne(key, c, PHR)
      : tri === null ? !has(c, '3') && !has(c, '♭3') && inOne(key, c, MIN, MIX)
      : tri === '' ? inOne(key, c, MIN) || at === 10 && inOne(key, c, MIX) || at === 1 && inOne(key, c, PHR)
        : tri === 'm' || low ? inOne(key, c, MIN, HAR, MEL) || at === 7 && inOne(key, c, MIX) || at === 5 && inOne(key, c, DOR) : false;
    if (home) out.push({ is: 'borrowed' });
  }
  return out;
}
