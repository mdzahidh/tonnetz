// The grips guitar methods teach: the open chords, and the movable shapes (the E, A and D forms and their 7th, 6th,
// sus and diminished kinds). A grip on this list is offered first in a box where it fits; any other playable shape
// is still shown, with no claim that it is "the" shape (VOIC-2, RR3.5). Pure: no DOM.
import { fixed } from './fixed';

export type Frets = (number | null)[];
const x = null;

/** the open grips, exactly as charts write them, with the fingers taught for them where those differ from the
 *  rule of one finger per fret (Dsus4: the D chord held, the 4th finger added) */
const OPEN: [string, string?][] = [
  ['x32010'], ['x02220'], ['320003'], ['320033'], ['022100'], ['xx0232'], ['x02210'], ['022000'], ['xx0231'],
  ['x32310'], ['320001'], ['x21202'], ['020100'], ['xx0212'], ['x02020'],
  ['x32000'], ['xx3210'], ['320002', '21---3'], ['x02120'], ['xx0222'], ['021100'],
  ['x02010'], ['020000'], ['022030'], ['xx0211'], ['x20202'],
  ['x02222'], ['022120'], ['xx0202'], ['320000'], ['x02212'], ['022020'],
  ['xx0233', '---134'], ['xx0230', '---13-'], ['x02230'], ['x02200'], ['022200', '-234--'], ['020200'], ['xx0213'],
  ['x32030'], ['x30033'], ['xx0101'], ['320202', '21-3-4'], ['032010'], ['332010'], ['x20003'], ['200232'],
  // E7 with its 7th high up, as Em7 has (022030): the same low E, fuller (F369)
  ['022130', '-2314-'],
  // the Cadd9 and C6 every chart has (RNA10)
  ['x32033', '-21-34'], ['x32210'],
  // the open Csus4 and Gsus4 of every chart, the 4th right above the bass (RR2F2)
  ['x33011', '-34-11'], ['330013', '23--14'], ['3x0013', '2---14'],
  // the open 9ths, 13th, minor-major 7ths and added 9th every method has, and chords over their 3rd or 5th (F312)
  ['x02423'], ['3x0201', '3--2-1'], ['020102'], ['020002'], ['x02413'], ['x02424'], ['020120'], ['x54230'], ['x02110'], ['021000'], ['xx0221'],
  ['x32110'], ['xx0332'], ['032110'], ['x03221'], ['x21003'], ['x0121x'], ['xx0131'], ['022102'], ['022002'], ['x22100'], ['x22000'], ['002220'], ['002210'], ['xx0003'], ['xx0333'], ['4x2400', '3-14--'], ['x00232'], ['x00231'], ['2x2100', '2-31--'], ['xx023x'], ['022xxx'], ['x022xx'],
];
/** the fingers taught for open shapes that are not on the list of grips (so not called standard), where the rules
 *  below would give another: the G family as G 2 1 – – – 3 is held, the middle on the 6th string, the index on the
 *  5th, the treble side after them (Gmaj7 320002, Gadd9 320203, G6/9 320200; RR2F8), and E7♭9 as E7 – 2 – 1 – – with
 *  the ring on top */
const OPEN_FINGERS = new Map<string, string>([
  ['320002', '21---3'], ['320203', '21-3-4'], ['320200', '21-3--'], ['020101', '-2-1-3'],
]);
/** the movable shapes, frets from the first string played (its root): E-form on the 6th string, A-form on the 5th,
 *  D-form on the 4th, and the top-string forms of the E shape */
const MOVABLE: Frets[] = [
  // E form: major, minor, 7, m7, maj7, 6, m6, sus4, 7sus4; and its upper four strings (Bø7 7877xx)
  [0, 2, 2, 1, 0, 0], [0, 2, 2, 0, 0, 0], [0, 2, 0, 1, 0, 0], [0, 2, 0, 0, 0, 0], [0, 2, 1, 1, 0, 0], [0, 2, 2, 1, 2, 0],
  [0, 2, 2, 0, 2, 0], [0, 2, 2, 2, 0, 0], [0, 2, 0, 2, 0, 0], [0, 1, 0, 0, x, x],
  // A form: major, minor, 7, m7, maj7, 6, m6, sus4, sus2, 7sus4, ø7, °7, 9 (x3233x, x32333)
  [x, 0, 2, 2, 2, 0], [x, 0, 2, 2, 1, 0], [x, 0, 2, 0, 2, 0], [x, 0, 2, 0, 1, 0], [x, 0, 2, 1, 2, 0], [x, 0, 2, 2, 2, 2],
  [x, 0, 2, 2, 1, 2], [x, 0, 2, 2, 3, 0], [x, 0, 2, 2, 0, 0], [x, 0, 2, 0, 3, 0], [x, 0, 1, 0, 1, x], [x, 0, 1, -1, 1, x],
  [x, 0, -1, 0, 0, x], [x, 0, -1, 0, 0, 0],
  // D form: major, minor, 7, m7, maj7, 6, m6, sus4, sus2, 7sus4, ø7, °7
  [x, x, 0, 2, 3, 2], [x, x, 0, 2, 3, 1], [x, x, 0, 2, 1, 2], [x, x, 0, 2, 1, 1], [x, x, 0, 2, 2, 2], [x, x, 0, 2, 0, 2],
  [x, x, 0, 2, 0, 1], [x, x, 0, 2, 3, 3], [x, x, 0, 2, 3, 0], [x, x, 0, 2, 1, 3], [x, x, 0, 1, 1, 1], [x, x, 0, 1, 0, 1],
  // the drop-3 voicings, the 5th string muted (decision 9): 7 (3x343x), maj7 (3x443x), m7 (3x333x), ø7 (7x776x)
  [0, x, 0, 1, 0, x], [0, x, 1, 1, 0, x], [0, x, 0, 0, 0, x], [0, x, 0, 0, -1, x],
  // the E shape's top four strings: major (xx3211), minor (xx3111)
  [x, x, 0, -1, -2, -2], [x, x, 0, -2, -2, -2],
  // grips taught on their own (R7F12): the C7 form (x3231x), the m6 without its 5th (x3121x), the maj7 on the top four
  // strings, root on the 4th (xx5432 for Gmaj7)
  [x, 0, -1, 0, -2, x], [x, 0, -2, -1, -2, x], [x, x, 0, -1, -2, -3],
  // and the standard grips the list missed (RNA10): the add9 root on the 4th (xx3213 for Fadd9), the maj9 (x3243x for
  // Cmaj9), the 13 with the 5th string muted (8x8-9-10-x for C13)
  [x, x, 0, -1, -2, 0], [x, 0, -1, 1, 0, x], [0, x, 0, 1, 2, x],
  // the 11th and 9sus4 as players hold them, a bar on the 5th string's root (C11 x3333x: B♭/C; RR2F5); the
  // diminished 7th, root on the 6th string, the 5th string muted (G°7 3x232x; RR2F15)
  [x, 0, 0, 0, 0, x], [0, x, -1, 0, -1, x],
  // (F312) power chords, root on the 6th and on the 5th string; the minor-major 7ths of the E and A forms; the 9th the 7♯9 and the 7♯5♯9
  // (what most players mean by "alt") of the E and A forms, the A-form 13 and the added 9th; the 9sus4 as F/G is held (3x3211)
  [0, 2, 2, x, x, x], [x, 0, 2, 2, x, x], [0, 2, 1, 0, 0, 0], [x, 0, 2, 1, 1, 0], [0, 2, 0, 1, 0, 2], [x, 0, -1, 0, 1, x], [x, 0, -1, 0, 1, 1], [x, 0, 2, 0, 2, 2],
  [x, 0, -1, -3, 0, x], [0, x, 0, -1, -2, -2],
  // the diminished triad and the augmented one; and the major and minor chord over its 5th: F/C x33211, D/A and C/G as barres
  [x, 0, 1, 2, 1, x], [x, x, 0, 1, 3, 1], [x, 0, -1, -2, -2, x], [x, x, 0, -1, -1, -2], [x, 0, 0, -1, -2, -2], [x, 0, 0, -2, -2, -2], [x, 0, 0, 2, 3, 2], [x, 0, 0, 2, 3, 1], [0, 0, 2, 2, 2, 0], [0, 0, 2, 2, 1, 0],
];
/** the movable grips, as templates (frets from the first string played), for the tests */
export const MOVABLE_GRIPS: readonly Frets[] = MOVABLE;
const chartOf = (fr: Frets) => {
  const xs = fr.map(f => (f === null ? 'x' : String(f)));
  return xs.some(c => c.length > 1) ? xs.join('-') : xs.join('');
};
const OPEN_SET = new Map(OPEN.map(([c, g]) => [c, g]));

/** how standard a grip is: 2 an open chord as charts write it (B7 x21202 at the nut, before the A-form barre
 *  x24242), 1 a movable shape anywhere up the neck (fretted, its first string's fret above the nut), 0 neither */
export function standardness(fr: Frets): 0 | 1 | 2 {
  if (OPEN_SET.has(chartOf(fr))) return 2;
  const first = fr.findIndex(f => f !== null);
  if (first < 0) return 0;
  const r = fr[first]!;
  return MOVABLE.some(t => t.every((o, s) => (o === null ? fr[s] === null : fr[s] === r + o && r + o > 0))) ? 1 : 0;
}
export const isStandard = (fr: Frets) => standardness(fr) > 0;
/** every taught grip on the neck: the open chords as written, the movable shapes at each fret they are played from */
export const everyGrip = (): Frets[] => [...OPEN.map(([c]) => [...c].map(v => (v === 'x' ? null : Number(v)))),
  ...MOVABLE.flatMap(t => [...Array(12).keys()].map(r => t.map(o => (o === null ? null : r + 1 + o))).filter(g => g.every(f => f === null || f >= 1)))];
/** the fingers methods teach for movable grips where they differ from one finger per fret: a ring-finger barre (Gm7
 *  3x333x: 2 x 3 3 3; C9 x32333: 2 1 3 3 3; RNA6, RNA9), the E-form 7♭9 with the little finger on top (1 3 1 2 1 4,
 *  RNA8), the index across two strings (xxx557: 1 1 3, RNA11) */
const MOVABLE_FINGERS: [Frets, string][] = [
  [[0, x, 0, 0, 0, x], '2-333-'], [[x, 0, -1, 0, 0, 0], '-21333'], [[x, 0, -1, 0, 0, x], '-2133-'], [[0, 2, 0, 1, 0, 1], '131214'],
  // the index across two strings where charts lay it (RNA11): the maj7 on the top strings (xxx557: 1 1 3), the D-form 6
  // (x-x-10-12-10-12: 1 3 1 4, as its m6 is 1 3 1 2)
  [[x, x, x, 0, 0, 2], '---113'], [[x, x, 0, 2, 0, 2], '--1314'],
  // the A-form 6th, the ring (or little) finger across the top four strings: C6 x35555, 1 3 3 3 3 (RR2F3); and the
  // two forms that lay the ring across two strings, the E-form 6th (A6 577675: 1 3 3 2 4 1) and the A-form m6 (Cm6
  // x35545: 1 3 3 2 4), so that every grip on the list can be held
  // (F312: the little finger across the top two, C7♯5♯9 x32344)
  [[x, 0, -1, 0, 1, 1], '-21344'],
  // (V2T17: the three-finger E-form 7th and m7 with their 5th on top, G7 3x3433 and Gm7 3x3333: the index
  // laid over the top two strings, 2 x 3 4 1 1, and the ring over the top four, 2 x 3 3 3 3. Worked out from the hand: no method's own numbers found)
  [[0, x, 0, 1, 0, 0], '2-3411'], [[0, x, 0, 0, 0, 0], '2-3333'],
  [[x, 0, 2, 2, 2, 2], '-13333'], [[0, 2, 2, 1, 2, 0], '133241'], [[x, 0, 2, 2, 1, 2], '-13324'],
];
/** the fingers taught for a grip, where the list gives them ('---134'), else null */
export function taught(fr: Frets): (number | null)[] | null {
  const parse = (g: string) => [...g].map(c => (c === '-' ? null : Number(c)));
  const g = OPEN_SET.get(chartOf(fr)) ?? OPEN_FINGERS.get(chartOf(fr));
  if (g) return parse(g);
  const first = fr.findIndex(f => f !== null);
  if (first < 0) return null;
  const r = fr[first]!, m = MOVABLE_FINGERS.find(([t]) => t.every((o, s) => (o === null ? fr[s] === null : fr[s] === r + o && r + o > 0)));
  return m ? parse(m[1]) : null;
}

fixed({ MOVABLE_GRIPS, OPEN });
