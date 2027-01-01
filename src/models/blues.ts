// The blues (ARCH D9, F337, F339): its home's name, its three chords, its scale and the two pentatonics, its 12-bar form, which note fits over which chord, and the
// moves played over each. It is no key of the 24: home is a dominant 7th, and everything counts from its root against the major scale (1 ♭3 4 ♭5 5 ♭7).
// Every view that speaks of the blues, and the book, asks here. Pure.
import { fixed } from './fixed';
import { NAMES, mod } from '../core/cd';
import { INTERVALS, flatFive, intervalNote, pcOf, spellUp, type Interval } from './note';

/** the blues' home by its fret, as the Blues view names it: a convention, one name a fret. C♯ and not D♭, whose minor pentatonic would be read from F♭ major */
export const bluesRoot = (pc: number): string => NAMES[mod(pc, 12)];
// The 12-bar blues' three roots, I IV V, one step each way along the fifths row. Each chord is harmonics 4–7 of
// its root (a dominant 7th). The lead is one fixed scale; over each chord a note either fits (it is a
// low harmonic of that root: 1, 3, 5, 7 or 9) or rubs (X). Fit is judged in 12-TET pitch classes.
export type BluesDegree = '1' | '2' | '♭3' | '3' | '4' | '♭5' | '5' | '6' | '♭7';
const DEG: Record<BluesDegree, [number, number]> = {        // [letter steps, frets] above the root
  '1': [0, 0], '2': [1, 2], '♭3': [2, 3], '3': [2, 4], '4': [3, 5], '♭5': [4, 6], '5': [4, 7], '6': [5, 9], '♭7': [6, 10],
};
export const BLUES_SCALE: BluesDegree[] = ['1', '♭3', '4', '♭5', '5', '♭7'];
/** the minor pentatonic in it, and the whole scale in half steps above the root */
export const PENTA_DEGREES = BLUES_SCALE.filter(d => d !== '♭5');
export const BLUES_STEPS = BLUES_SCALE.map(d => DEG[d][1]);
export const COMPOSITE_EXTRA: BluesDegree[] = ['2', '3', '6'];      // the major pentatonic's own notes
/** harmonic number of a pitch class `frets` above a fundamental: 1 3 5 7 9, else null (X) */
const HARMONIC: Record<number, number> = { 0: 1, 7: 3, 4: 5, 10: 7, 2: 9 };
export const harmonicOf = (frets: number) => HARMONIC[mod(frets, 12)] ?? null;

export interface BluesChord { numeral: 'I7' | 'IV7' | 'V7'; root: string; name: string; tones: string[]; step: number }
export interface BluesNote { degree: BluesDegree; name: string; pc: number }
export interface Bend { from: BluesNote; to: string; toPc: number; frets: number; harmonic: number; star: boolean }

/** the 12-bar form the view draws, by the three chords: I I I I, IV IV I I, V IV I V */
const FORM = [0, 0, 0, 0, 1, 1, 0, 0, 2, 1, 0, 2];
/** the form in numerals, a chord to a bar */
export const formNumerals = () => blues('A').form.map(c => c.numeral);
export function blues(root: string) {
  const chords: BluesChord[] = ([['I7', 0, 0, 0], ['IV7', 3, 5, -1], ['V7', 4, 7, 1]] as const).map(([numeral, s, f, step]) => {
    const r = spellUp(root, s, f);
    return { numeral, root: r, name: r + '7', tones: [r, spellUp(r, 2, 4), spellUp(r, 4, 7), spellUp(r, 6, 10)], step };
  });
  const note = (d: BluesDegree): BluesNote => { const [s, f] = DEG[d]; const n = d === '♭5' ? flatFive(root) : spellUp(root, s, f); return { degree: d, name: n, pc: pcOf(n) }; };
  return { chords, note, form: FORM.map(i => chords[i]) };
}
/** how a lead note sits over a dominant 7th, `frets` above its root: a low harmonic fits; the ♭3 against the
 *  chord's own 3 is the blue note, the blues' signature rub, played on purpose (held, curled, or slid to the 3);
 *  the 6 is the 13th, a color tone (A13, B.B. King's 6); the rest rub and want a bend or slide */
export type Mark = 'fit' | 'blue' | 'color' | 'rub';
export const markOf = (frets: number): Mark => harmonicOf(frets) !== null ? 'fit' : mod(frets, 12) === 3 ? 'blue' : mod(frets, 12) === 9 ? 'color' : 'rub';
export const markOver = (n: BluesNote, c: BluesChord) => markOf(n.pc - pcOf(c.root));
/** fit of a lead note over a chord: its harmonic number in the chord root's series, or null (X) */
export const fitOver = (n: BluesNote, c: BluesChord) => harmonicOf(n.pc - pcOf(c.root));
/** a bend starts on a note that is not a chord tone (or the 9th) of the chord under it and glides up a half or whole
 *  step onto one that is, as blues players use it; plus ♭7 → 1 over I7, the strongest arrival. The ♭5 is a passing note, not bent here. */
/** each harmonic spelled from the chord root: 1 = root, 3 = 5th, 5 = 3rd, 7 = ♭7th, 9 = 9th */
const H_SPELL: Record<number, [number, number]> = { 1: [0, 0], 3: [4, 7], 5: [2, 4], 7: [6, 10], 9: [1, 2] };
export function bendsOver(c: BluesChord, notes: BluesNote[]): Bend[] {
  const out: Bend[] = [];
  for (const n of notes) {
    if (n.degree === '♭5') continue;
    const h = fitOver(n, c);
    for (const up of [1, 2]) {
      const hp = harmonicOf(n.pc + up - pcOf(c.root));
      if (hp === null) continue;
      if (h === null || (c.numeral === 'I7' && n.degree === '♭7' && hp === 1))
        out.push({ from: n, to: spellUp(c.root, ...H_SPELL[hp]), toPc: mod(n.pc + up, 12), frets: up, harmonic: hp,
          star: (c.numeral === 'I7' && ['♭3', '4', '♭7'].includes(n.degree)) || (c.numeral === 'V7' && n.degree === '♭7') });
      break;
    }
  }
  return out;
}

const fretOf = (i: Interval) => INTERVALS.indexOf(i);

/** a move players use over one chord, ranked by how common or important it is. Full bends and slides
 *  aim at the fret (the band's chord is on the frets, and nobody bends to fix 14¢); only the blue third
 *  and the low 7/4 stop between frets. Ranking: a convention drawn from common blues guitar teaching;
 *  there is no corpus count behind it. */
export interface PracticeMove {
  rank: number;
  kind: 'bend' | 'curl' | 'slide' | 'hold';
  from: string; to: string; fromI: Interval; toI: Interval; fromPc: number;
  /** frets from start to target: negative for a slide down */
  frets: number;
  /** notes passed on the way (a chromatic slide) */
  via: { name: string; i: Interval }[];
  /** the target's harmonic number over the chord, or null when it rubs */
  harmonic: number | null;
  stop: { cents: number; label: string } | null;
  /** the start is outside the blues scale (borrowed or chromatic) */
  outside: boolean;
  /** the same move counted from the chord's root (over IV7 and V7, where it differs from the key's count) */
  chordI: { from: Interval; to: Interval; via: Interval[] } | null;
  reason: Reason | null;   // null: a chord tone held at its fret, or moved to another chord tone: nothing to tag
  why: string;
}
/** the one main reason a move exists: one of the three blue areas between the frets, or the plain
 *  pull of a note that rubs onto a chord tone (resolve), or the reverse (tension). "resolve" is said only of a move
 *  that starts on a note that rubs over the chord; a move from one chord tone to another (the ♭7 up to the root, the
 *  root up to the 9th) carries no tag: its line says where it lands (finding RSB6) */
export const REASONS = ['blue 3rd', 'blue 5th', 'blue 7th', 'resolve', 'tension'] as const;
export type Reason = typeof REASONS[number];
type Spec = [kind: PracticeMove['kind'], from: Interval, to: Interval, reason: Reason | null, why: string, opt?: { stop?: 'blue3' | 'low7'; via?: Interval[]; down?: boolean }];
// {c} = the chord's name
const PRACTICE: Record<BluesChord['numeral'], Spec[]> = {
  I7: [
    ['curl', '♭3', '3', 'blue 3rd', 'Curl a quarter tone and hold, or bend, slide or hammer all the way into {c}’s 3rd. The most recommended blues move: the 3rd, with the ♭7, is what makes the I a dominant 7th', { stop: 'blue3' }],
    ['bend', '4', '5', 'resolve', 'From a note that rubs onto {c}’s 5th, gliding across the ♭5, the blues’ “blue 5th”; played everywhere'],
    ['bend', '♭7', '1', null, 'From {c}’s ♭7 up to its root, the strongest arrival'],
    ['slide', '4', '5', 'blue 5th', 'The blues scale’s signature chromatic run, stepping on the ♭5; also played back down', { via: ['♭5'] }],
    ['slide', '♭7', '1', null, 'A position shift: slide up the string into the next box and land on the root'],
    ['bend', '6', '♭7', 'blue 7th', 'Borrowed from the major pentatonic, B.B. King style | Usually to about the fret; stopped short of it, the ♭7 sits low, where the 7th harmonic lies (the ring)', { stop: 'low7' }],
    ['bend', '2', '3', 'blue 3rd', 'B.B. King’s box: a whole-step bend from the 9th to {c}’s 3rd, crossing the blue 3rd; the 2 is borrowed from the major pentatonic'],
    ['bend', '♭3', '4', 'tension', 'A whole-step bend onto a note that rubs, released back down; Albert King bent wider still'],
  ],
  IV7: [
    ['bend', '♭7', '1', 'resolve', 'Lands on {c}’s 5th, so it still resolves'],
    ['hold', '♭3', '♭3', null, '{c}’s own ♭7: land on it and leave it; don’t carry over the curl from the I | At the fret it is what the band plays'],
    ['bend', '4', '5', null, 'From {c}’s root up to its 2 (the 9th): fine, but softer'],
    ['slide', '♭6', '6', 'blue 3rd', '{c}’s own blue-third move, slid all the way: it says the chord changed. The start is in neither of the key’s pentatonics: a grace note, slid off at once, not held'],
    ['bend', '2', '♭3', 'blue 7th', 'The bend from the 6 toward the ♭7, moved to the IV: {c}’s 6th up toward its ♭7 | Usually to about the fret', { stop: 'low7' }],
  ],
  V7: [
    ['curl', '♭7', '7', 'blue 3rd', '{c}’s own blue 3rd: the ♭3 curl of the I, moved to the V', { stop: 'blue3' }],
    ['bend', '4', '5', null, 'From {c}’s ♭7 up to its root'],
    ['bend', '♭3', '4', 'resolve', 'Lands on {c}’s ♭7'],
    ['slide', '♭6', '5', 'resolve', 'Slide into {c}’s root from a half step above (or below, ♭5 → 5): the turnaround cliché of bar 12', { down: true }],
    ['bend', '♭7', '1', 'tension', 'Lands on a note that rubs over {c}, mostly in turnarounds'],
  ],
};
const BLUES_SET = new Set<string>(BLUES_SCALE);

export function practiceMoves(root: string, c: BluesChord): PracticeMove[] {
  const r = pcOf(root), d = mod(pcOf(c.root) - r, 12);
  return PRACTICE[c.numeral].map(([kind, fi, ti, reason, why, opt = {}], k) => {
    const f = fretOf(fi), t = fretOf(ti), fromPc = mod(r + f, 12);
    const frets = opt.down ? -mod(f - t, 12) : mod(t - f, 12);
    const h = harmonicOf(r + t - pcOf(c.root));
    const low7 = mod(mod(pcOf(c.root) - fromPc, 12) * 100 + mod(1200 * Math.log2(7), 1200), 1200);
    return { rank: k + 1, kind, from: intervalNote(root, f), to: intervalNote(root, t), fromI: fi, toI: ti, fromPc, frets,
      via: (opt.via ?? []).map(i => ({ name: intervalNote(root, fretOf(i)), i })), harmonic: h,
      stop: opt.stop === 'blue3' ? { cents: 50, label: 'blue 3rd' } : opt.stop === 'low7' ? { cents: low7, label: '7/4' } : null,
      outside: !BLUES_SET.has(fi),
      chordI: c.numeral === 'I7' ? null : { from: INTERVALS[mod(f - d, 12)], to: INTERVALS[mod(t - d, 12)], via: (opt.via ?? []).map(i => INTERVALS[mod(fretOf(i) - d, 12)]) },
      reason, why: why.replace(/\{c\}/g, c.name) };
  });
}

fixed({ BLUES_SCALE, PENTA_DEGREES, BLUES_STEPS, COMPOSITE_EXTRA, REASONS });
