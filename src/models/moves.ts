// The names a move between two chords can have, each once (ARCH D9): the standard name, what makes it true of two chords in a key, worked out on
// their notes (facts.ts), its wording for a beginner, and what the views need to know of it. A table may propose a name; it is shown only where its
// condition holds, else the move is called by its root's motion, which is always true. Nothing else in the app reads a name to learn a fact: it asks here.
import { fixed } from './fixed';
import type { Key } from './scales';
import { mod } from '../core/cd';
import { isDim7, isDominant, isSixFour, isTonic, keyTriad, over, triadOf, type Notes } from './facts';

/** the two chords, in numbers: each root over home, and how far up the root goes from one to the other */
export interface Ends { key: Key; a: Notes; b: Notes; from: number; to: number; up: number; home: boolean }
export const endsOf = (key: Key, a: Notes, b: Notes): Ends => { const from = over(key, a.root), to = over(key, b.root);
  // (home: the tonic's own root with a triad on it. G7 → Cm in C lands on the other mode's home, and closes there)
  return { key, a, b, from, to, up: mod(to - from, 12), home: to === 0 && (triadOf(b) === '' || triadOf(b) === 'm') && !b.foreignBass && (!isDominant(b) || isTonic(key, b)) }; };
type When = (e: Ends) => boolean;
export interface Move { when: When;
  /** in a beginner's words: said when it lands on home, and when it lands elsewhere (said the same where there is one) */
  plain: [string, string?];
  /** closes: it ends a phrase, on home. pulls: the chord's own notes lean there, in any key. sub: a tritone substitute. leads: it goes by its root's
   *  place, which keeps its letter. moves: known by its root's motion alone. shift: a chromatic relation of two triads, spelled from the first */
  is?: ('closes' | 'pulls' | 'sub' | 'leads' | 'moves' | 'shift')[] }

// ---- conditions
const third3 = (c: Notes) => c.formula.includes('3'), low = (c: Notes) => triadOf(c) === '°', sus = (c: Notes) => !third3(c) && !c.formula.includes('♭3') && (c.formula.includes('4') || c.formula.includes('2'));
const major = (c: Notes) => third3(c) && !c.formula.includes('7'), fifth: When = e => e.up === 5, go = (...ups: number[]): When => e => ups.includes(e.up), at = (from: number[], to: number[]): When => e => from.includes(e.from) && to.includes(e.to);
const V = (e: Ends) => e.from === 7 && major(e.a), onRoots = (e: Ends) => !e.a.bass && !e.b.bass, minor = (c: Notes) => triadOf(c) === 'm';
const pc = (e: Ends, c: Notes) => new Set(c.notes.map(n => over(e.key, n))), same = (e: Ends) => [...pc(e, e.b)].filter(x => pc(e, e.a).has(x)).length;
/** it lands on a chord that can stand as a home for a moment */
const stands = (c: Notes) => triadOf(c) === '' || triadOf(c) === 'm', BOTH = (m: string): [string] => [m], FALL = 'Falls a 5th: a strong, natural move', NEAR = 'A close neighbor: two notes shared', TENSE = 'Straight to the tension chord';
const ORN = 'One note moves a half step';

export const MOVES = {
  // ---- home
  'Authentic cadence': { when: e => e.home && V(e) && (isDominant(e.a) || e.a.formula.includes('♯5')) && onRoots(e), plain: ['Home: the strongest ending', 'A strong pull: the tension resolves'], is: ['closes', 'pulls', 'leads'] },
  'Authentic cadence (V, no 7th)': { when: e => e.home && V(e) && !isDominant(e.a) && onRoots(e), plain: ['Home: the strongest ending', 'A strong pull: the tension resolves'], is: ['closes', 'pulls', 'leads'] },
  'Authentic cadence, minor': { when: e => e.home && V(e) && minor(e.b) && onRoots(e), plain: ['Home: the strongest ending', 'A strong pull: the tension resolves'], is: ['closes', 'pulls', 'leads'] },
  'Authentic cadence, imperfect': { when: e => e.home && V(e) && !onRoots(e) && !isSixFour(e.key, e.b), plain: ['Pulls home', 'A strong pull: the tension resolves'], is: ['closes', 'pulls', 'leads'] },
  'V7, from outside the mode': { when: e => e.home && V(e) && !!e.key.mode && isDominant(e.a), plain: BOTH('Pulls home, with a note from outside'), is: ['pulls', 'leads'] },
  'V, from outside the mode': { when: e => e.home && V(e) && !!e.key.mode && !isDominant(e.a), plain: BOTH('Pulls home, with a note from outside'), is: ['pulls', 'leads'] },
  'Augmented dominant': { when: e => e.home && V(e) && e.a.formula.includes('♯5'), plain: ['Pulls home, with one note pushed up', 'A strong pull, with one note pushed up'], is: ['pulls', 'leads'] },
  'Augmented dominant, minor': { when: e => e.home && V(e) && e.a.formula.includes('♯5') && minor(e.b), plain: ['Pulls home, with one note pushed up', 'A strong pull, with one note pushed up'], is: ['pulls', 'leads'] },
  'Sus dominant': { when: e => e.home && e.from === 7 && sus(e.a), plain: ['Home, from the sus chord', FALL], is: ['pulls'] },
  'Sus dominant, minor': { when: e => e.home && e.from === 7 && sus(e.a) && minor(e.b), plain: ['Home, from the sus chord', FALL], is: ['pulls'] },
  'Plagal cadence': { when: e => e.home && e.from === 5, plain: ['The “amen” ending: a soft way home', 'The “amen” move: a soft landing'], is: ['closes'] },
  'Plagal cadence, minor': { when: e => e.home && e.from === 5 && minor(e.a) && minor(e.b), plain: ['The “amen” ending: a soft way home', 'The “amen” move: a soft landing'], is: ['closes'] },
  'Minor plagal cadence': { when: e => e.home && e.from === 5 && minor(e.a), plain: ['The “amen” ending: a soft way home', 'The “amen” move: a soft landing'], is: ['closes'] },
  'Dorian plagal cadence': { when: e => e.home && e.from === 5 && e.key.mode === 'dorian' && third3(e.a), plain: ['The “amen” ending: a soft way home'], is: ['closes'] },
  'Dorian IV back to i': { when: e => e.home && e.from === 5 && third3(e.a) && minor(e.b), plain: BOTH('Back home from the bright IV') },
  'Mixolydian cadence': { when: e => e.home && e.from === 10 && third3(e.a), plain: ['The rock way home: from a step below', 'Up a whole step, rock style'], is: ['closes'] },
  'Subtonic cadence': { when: e => e.home && e.from === 10 && third3(e.a) && minor(e.b), plain: ['The rock way home: from a step below', 'Up a whole step, rock style'], is: ['closes'] },
  'Backdoor cadence': { when: e => e.home && e.from === 10 && isDominant(e.a) && triadOf(e.b) === '', plain: BOTH('The back way home, from a step below'), is: ['closes'] },
  'Phrygian close': { when: e => e.home && e.from === 1 && third3(e.a), plain: BOTH('Home from a half step above'), is: ['closes'] },
  'Down a half step, home': { when: e => e.home && e.from === 1 && third3(e.a), plain: BOTH('Home from a half step above') },
  'Lydian close': { when: e => e.home && e.from === 2 && third3(e.a), plain: BOTH('Home from a whole step above'), is: ['closes'] },
  'Natural-minor v': { when: e => e.home && e.from === 7 && minor(e.a), plain: BOTH('Back home, gently') },
  'Leading-tone chord': { when: e => e.home && e.from === 11 && low(e.a), plain: ['Steps up into home', 'Steps up into the next chord'], is: ['pulls', 'leads'] },
  'Leading-tone seventh': { when: e => e.home && e.from === 11 && low(e.a), plain: ['Steps up into home', 'Steps up into the next chord'], is: ['pulls', 'leads'] },
  'Borrowed ♭VI home (chromatic mediant)': { when: e => e.home && e.from === 8 && triadOf(e.a) === '', plain: BOTH('Home from a borrowed, darker chord') },
  // ---- away from where home was due
  'Deceptive cadence': { when: e => e.from === 7 && major(e.a) && (e.to === 8 || e.to === 9), plain: BOTH('Surprise: it turns away from home'), is: ['leads'] },
  'Deceptive cadence to ♭VI': { when: e => e.from === 7 && major(e.a) && e.to === 8, plain: BOTH('Surprise: it turns away from home'), is: ['leads'] },
  'Deceptive resolution': { when: e => major(e.a) && (isDominant(e.a) || e.a.formula.includes('♯5')) && (e.up === 1 || e.up === 2), plain: BOTH('Surprise: it steps up instead') },
  // ---- a pull into any chord
  'Secondary dominant': { when: e => fifth(e) && e.to !== 0 && major(e.a), plain: BOTH('Its own pull chord'), is: ['pulls', 'leads'] },
  'Dominant 7th': { when: e => fifth(e) && isDominant(e.a), plain: ['The tension chord pulls home', 'Its own pull chord'], is: ['pulls', 'leads'] },
  'Tritone substitute': { when: e => e.up === 11 && isDominant(e.a), plain: BOTH('A jazz pull from a half step above'), is: ['pulls', 'sub'] },
  'Tritone substitute (TT)': { when: e => e.up === 11 && isDominant(e.a), plain: BOTH('A jazz pull from a half step above'), is: ['pulls', 'sub'] },
  'German augmented 6th (= subV7/V)': { when: e => e.from === 8 && e.to === 7 && isDominant(e.a) && third3(e.b), plain: BOTH('A pull from a half step above'), is: ['pulls'] },
  'Leading-tone triad': { when: e => e.up === 1 && low(e.a), plain: ['Steps up into home', 'Steps up into the next chord'], is: ['pulls', 'leads'] },
  'Leading-tone triad, minor': { when: e => e.up === 1 && low(e.a) && minor(e.b), plain: ['Steps up into home', 'Steps up into the next chord'], is: ['pulls', 'leads'] },
  'Leading-tone 7th': { when: e => e.up === 1 && low(e.a), plain: ['Steps up into home', 'Steps up into the next chord'], is: ['pulls', 'leads'] },
  // (any of its four notes is the leading tone, its root as often falling as rising: RSA6)
  'Leading-tone diminished 7th': { when: e => isDim7(e.a) && e.a.notes.some(n => mod(over(e.key, n) + 1, 12) === e.to) && stands(e.b), plain: ['Every note moves a step: it leads into home', 'Every note moves a step: it leads into the next chord'], is: ['pulls', 'leads'] },
  'Common-tone diminished': { when: e => e.up === 0 && low(e.a), plain: BOTH('The notes around it step back into place'), is: ['pulls'] },
  'on the way to': { when: e => isDominant(e.b) && keyTriad(e.key, mod(e.to + 5, 12)) !== undefined, plain: BOTH('On the way to the next chord') },
  // ---- the run-up
  'The ii–V': { when: e => fifth(e) && e.to === 7 && minor(e.a), plain: BOTH('The run-up to the tension chord') },
  'Minor ii–V': { when: e => fifth(e) && e.to === 7 && low(e.a), plain: BOTH('The run-up to the tension chord') },
  'Minor ii–V, applied': { when: e => fifth(e) && low(e.a) && third3(e.b), plain: BOTH(FALL) },
  'a ii–V into IV': { when: e => e.from === 7 && e.to === 0 && minor(e.a) && isDominant(e.b), plain: BOTH('The run-up to the 4 chord') },
  'Predominant to dominant': { when: e => [2, 5].includes(e.from) && [7, 11].includes(e.to), plain: BOTH('The run-up to the tension chord') },
  'Neapolitan to dominant': { when: e => e.from === 1 && e.to === 7 && third3(e.a), plain: BOTH('On to the tension chord') },
  'Borrowed ♭VI to the dominant': { when: e => e.from === 8 && e.to === 7 && third3(e.a), plain: BOTH('On to the tension chord') },
  'Within the predominant': { when: e => [2, 5].includes(e.from) && [2, 5].includes(e.to), plain: BOTH('Same job, one more chord before the tension chord') },
  'To the dominant': { when: e => e.to === 7 && third3(e.b), plain: BOTH(TENSE) },
  'Cadential six-four': { when: e => isSixFour(e.key, e.a) && e.to === 7 && third3(e.b), plain: BOTH(TENSE) },
  'Home over its 5th': { when: e => isSixFour(e.key, e.b), plain: BOTH('The home chord, not yet at rest') },
  // ---- from home
  'Tonic to subdominant': { when: at([0], [5]), plain: BOTH('Leaving home') }, 'Tonic to predominant': { when: at([0], [2, 5]), plain: BOTH('Leaving home') }, 'Tonic to minor dominant': { when: e => e.from === 0 && e.to === 7 && minor(e.b), plain: BOTH('Leaving home') },
  'Tonic substitute': { when: e => e.from === 0 && same(e) >= 2, plain: BOTH('Home to a stand-in for it') }, 'Passing chord': { when: at([0], [11]), plain: BOTH('On to a passing chord') },
  'Borrowed subdominant': { when: e => e.from === 0 && e.to === 5 && minor(e.b), plain: BOTH('To a darker chord, borrowed from the minor') }, 'Borrowed ♭III': { when: at([0], [3]), plain: BOTH('To a darker chord, borrowed from the minor') }, 'Borrowed ♭VI': { when: at([0], [8]), plain: BOTH('To a darker chord, borrowed from the minor') },
  'I becomes V7 of IV': { when: e => e.from === 0 && e.to === 0 && isDominant(e.b), plain: BOTH('Home leans toward the 4 chord') }, 'i becomes V7 of iv': { when: e => e.from === 0 && e.to === 0 && isDominant(e.b), plain: BOTH('Home leans toward the 4 chord') },
  // ---- between
  'Aeolian cadence (♭VI–♭VII–I)': { when: at([8], [10]), plain: BOTH('Up a whole step, rock style') }, 'Up a whole step to ♭VII': { when: at([8], [10]), plain: BOTH('Up a whole step, rock style'), is: ['moves'] },
  'Plagal motion': { when: go(7), plain: BOTH('The “amen” move: a soft landing') }, 'V back to IV': { when: at([7], [5]), plain: BOTH('Down to the 4 chord, the rock way') }, 'Modal mixture': { when: e => e.up === 0 && third3(e.a) && minor(e.b), plain: BOTH('Turns minor: a darker shade') },
  'Relative major': { when: e => e.up === 3, plain: BOTH('Its relative: most notes shared, other mood') }, 'Relative minor': { when: e => e.up === 9, plain: BOTH('Its relative: most notes shared, other mood') },
  'Parallel major': { when: go(0), plain: BOTH('Same root, other mood') }, 'Parallel minor': { when: go(0), plain: BOTH('Same root, other mood') }, 'Leading-tone exchange': { when: e => go(4, 8)(e) && e.a.notes.length === 3 && e.b.notes.length === 3, plain: BOTH('Swap one note: a close neighbor') },
  // ---- the blues
  'plagal motion (blues)': { when: at([5], [0]), plain: ['Back home from the 4 chord, blues style', 'Back to the home chord, blues style'] }, 'V7 back to IV7 (blues)': { when: at([7], [5]), plain: BOTH('Down to the 4 chord, blues style') },
  'dominant resolution (blues)': { when: at([7], [0]), plain: BOTH('Home, blues style') }, 'to the IV7 (blues)': { when: at([0], [5]), plain: BOTH('To the 4 chord, blues style') }, 'to the V7 (blues)': { when: at([0], [7]), plain: BOTH('To the tension chord, blues style') },
  // ---- the root's motion, which is true of any two chords so placed
  'Descending fifth': { when: e => e.up === 5 || e.up === 6, plain: BOTH(FALL), is: ['moves'] }, 'Down a 5th': { when: go(5), plain: BOTH(FALL), is: ['moves'] }, 'Up a 5th': { when: go(7), plain: BOTH('Rises a 5th: a soft, light move'), is: ['moves'] }, 'Up a 4th': { when: go(5), plain: ['Up a 4th, onto home', 'Up a 4th'], is: ['moves'] },
  'Up a half step': { when: go(1), plain: BOTH('Up a half step'), is: ['moves'] }, 'Up a whole step': { when: go(2), plain: BOTH('Up a whole step'), is: ['moves'] }, 'Down a half step': { when: go(11), plain: BOTH('Down a half step'), is: ['moves'] }, 'Down a whole step': { when: go(10), plain: BOTH('Down a whole step'), is: ['moves'] },
  'Up a 3rd': { when: go(3, 4), plain: BOTH('Up a 3rd'), is: ['moves'] }, 'Down a 3rd': { when: go(8, 9), plain: BOTH(NEAR), is: ['moves'] }, 'Across the tritone': { when: go(6), plain: BOTH('To the chord farthest round the circle'), is: ['moves'] }, 'Same root': { when: go(0), plain: BOTH('Same root, other notes'), is: ['moves'] },
  // ---- one note moves
  Suspension: { when: e => sus(e.a) || sus(e.b), plain: BOTH('A held note settles'), is: ['pulls'] },
  'Line cliché': { when: () => true, plain: BOTH(ORN) }, 'Altered 5th': { when: () => true, plain: BOTH(ORN) }, 'Diminished 7th ↔ dominant 7th': { when: () => true, plain: BOTH(ORN) }, 'Diminished ↔ minor': { when: () => true, plain: BOTH(ORN) }, 'Half- ↔ fully diminished': { when: () => true, plain: BOTH(ORN) },
  'Half-diminished ↔ minor 7th': { when: () => true, plain: BOTH(ORN) }, 'Major 7th ↔ dominant': { when: () => true, plain: BOTH(ORN) }, 'Major ↔ minor': { when: () => true, plain: BOTH(ORN) }, 'L (leading-tone exchange)': { when: () => true, plain: BOTH('Swap one note: a close neighbor') },
  // ---- two triads far apart
  'Chromatic mediant (major 3rd up)': { when: go(4), plain: BOTH('A change of color'), is: ['shift'] }, 'Chromatic mediant (major 3rd down)': { when: go(8), plain: BOTH('A change of color'), is: ['shift'] }, 'Chromatic mediant (minor 3rd up)': { when: go(3), plain: BOTH('A change of color'), is: ['shift'] }, 'Chromatic mediant (minor 3rd down)': { when: go(9), plain: BOTH('A change of color'), is: ['shift'] },
  Slide: { when: go(1, 11), plain: BOTH('Two notes slide a half step'), is: ['shift'] }, 'Hexatonic pole': { when: go(4, 8), plain: BOTH('Every note moves a half step'), is: ['shift'] },
} satisfies Record<string, Move>;
export type Name = keyof typeof MOVES;
/** the register's entry for a name as a row shows it: a few carry the chords they speak of ("on the way to F", "Line cliché (F6 → F7)"). Undefined for a row
 *  named by something else than a relation: the progression it is used in, the notes it shares, the chord a half step makes */
export function nameOf(term: string): Name | undefined {
  const t = term.startsWith('on the way to ') ? 'on the way to' : term.replace(/ \([^()]* → [^()]*\)$/, '');
  return Object.hasOwn(MOVES, t) ? t as Name : undefined;
}
/** the row is there by use: named by the progression it is a link of ("in ii–V–I"), not by a relation */
export const byUse = (term: string) => term.startsWith('in ');
/** the name is one of these */
export const named = (term: string, ...names: Name[]) => { const n = nameOf(term); return !!n && names.includes(n); };
/** V to home on both roots, in any of its dresses */
export const AUTHENTIC: Name[] = ['Authentic cadence', 'Authentic cadence (V, no 7th)', 'Authentic cadence, minor'], DECEPTIVE: Name[] = ['Deceptive cadence', 'Deceptive cadence to ♭VI'];
/** what the register knows of a shown name */
export const is = (term: string, what: NonNullable<Move['is']>[number]) => { const n = nameOf(term); return !!n && !!(MOVES[n] as Move).is?.includes(what); };
/** the move by its root's motion alone: true of any two chords */
export const MOTION: Record<number, [Name, string]> = {
  0: ['Same root', 'The root stays and the chord over it changes.'],
  1: ['Up a half step', 'The root rises a half step.'], 2: ['Up a whole step', 'The root rises a whole step.'],
  3: ['Up a 3rd', 'The root rises a minor 3rd.'], 4: ['Up a 3rd', 'The root rises a major 3rd.'],
  5: ['Down a 5th', 'The root falls a 5th (up a 4th): the strongest root motion, one step around the circle of 5ths.'],
  6: ['Across the tritone', 'The root moves six half steps, half the octave.'],
  7: ['Up a 5th', 'The root rises a 5th: the circle of 5ths run backward, a softer, lighter move.'],
  8: ['Down a 3rd', 'The root falls a major 3rd.'], 9: ['Down a 3rd', 'The root falls a minor 3rd.'],
  10: ['Down a whole step', 'The root falls a whole step.'], 11: ['Down a half step', 'The root slides down a half step.'],
};
/** The one door a name comes out of: a row as the tables propose it, as it may be shown. A name whose condition does not hold of the two chords gives way
 *  to the root's motion; into home over its 5th nothing closes, and home over its 5th goes to V as the cadential six-four it is (F335) */
export function shown<T extends { term: string; why?: string; story?: string }>(row: T, e: Ends): T {
  if (isSixFour(e.key, e.b) && !e.key.mode && (is(row.term, 'closes') || is(row.term, 'pulls'))) return { ...row, term: 'Home over its 5th', story: undefined,
    why: 'Home with its 5th in the bass is not at rest: the bass and home’s own root make a 4th, which leans on. In classical harmony it goes on to V, and the phrase closes after that.' };
  if (isSixFour(e.key, e.a) && !e.key.mode && e.to === 7 && MOVES['Cadential six-four'].when(e)) return { ...row, term: 'Cadential six-four', story: undefined,
    why: 'Over one bass, 1 falls to 7 and the 3rd to 2: home over its 5th decorates V, and V then goes home. Classical harmony hears the two chords as one long V.' };
  if (holds(row.term, e)) return row;
  const [term, why] = MOTION[e.up]; return { ...row, term, why, story: undefined };
}
/** the name is true of the two chords */
export const holds = (term: string, e: Ends) => { const n = nameOf(term); return !n || (MOVES[n] as Move).when(e); };

fixed({ MOVES, AUTHENTIC, DECEPTIVE, MOTION });
