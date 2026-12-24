// Transitions in the selected key: the three one-step moves out of a chord (P, R, L), and the moves into
// it, ranked by how common and how strong they are in that key. Pure: no DOM.
//
// Two layers. The move itself (which notes are kept, which voice moves) depends only on the chords, as on
// the Tonnetz. What it means depends on the key: the Roman numerals, the standard name, the ranking, and
// the line from Zahid's harmony notes (reference/key-story/data/transitions.json, bundled at build time).
//
// Numerals: in a minor key they are read against natural minor, as the map does (i ii° III iv v VI VII);
// a chord on the raised 7th (the leading tone) is written without a sharp, as in classical analysis
// (V, V7, vii°, vii°7); a minor triad there is ♯vii, since vii is the minor chord on ♭7.
// Secondary dominants are V7/x, their tritone substitutes subV7/x (Berklee usage).
import majorJson from '../../reference/key-story/data/major.json';
import minorJson from '../../reference/key-story/data/minor.json';
import transitionsJson from '../../reference/key-story/data/transitions.json';
import { mod } from '../core/cd';
import type { MajorData, MinorData } from '../core/keyStory';
import { MODE, scaleOf, type ModeName } from './modes';
import { moves, pcOf, plainName, spellUp, tritoneLine, type Move, type MoveKey, type Triad } from './theory';

const MAJOR = majorJson as unknown as MajorData, MINOR = minorJson as unknown as MinorData;

export interface Key { tonic: string; kind: '' | 'm';
  /** a mode as home (D6); none: the key's own major or minor */
  mode?: ModeName }
export type Quality = '' | 'm' | '7' | 'm7' | '°' | '°7';

// ---------------------------------------------------------------- chords and numerals
const LETTERS = 'CDEFGAB', ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SCALE = { '': [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 10] };
const SHAPE: Record<Quality, [number, number][]> = {
  '': [[2, 4], [4, 7]], m: [[2, 3], [4, 7]], '7': [[2, 4], [4, 7], [6, 10]], m7: [[2, 3], [4, 7], [6, 10]], '°': [[2, 3], [4, 6]], '°7': [[2, 3], [4, 6], [6, 9]],
};
export const chordNotes = (root: string, q: Quality) => [root, ...SHAPE[q].map(([s, f]) => spellUp(root, s, f))];
export const chordName = (root: string, q: Quality) => root + q;

/** The Roman numerals standard analysis writes, by the root's distance from the tonic in half steps, the triad's
 *  quality and the key's mode (decision 23, R7C1, R7D2, R7D3, R7C12, R7D14). A numeral follows the chord's pitches,
 *  never how a root happens to be spelled: A in C minor is no ♭VII, and the home chord respelled is still i. The table
 *  holds the diatonic chords, the mixture chords, the Neapolitan, the major triads that are secondary dominants, the
 *  secondary leading-tone triads and the chromatic mediants of I; any other chord has no numeral (it is named by
 *  its relation instead). In minor the numerals count natural minor (III VI VII), with V and vii° on the raised 7th,
 *  as classical analysis writes them. */
const NUMERALS: Record<'' | 'm', Record<number, Partial<Record<'' | 'm' | '°', string>>>> = {
  '': { 0: { '': 'I', m: 'i' }, 1: { '': '♭II', '°': '♯i°' }, 2: { '': 'II', m: 'ii', '°': 'ii°' }, 3: { '': '♭III', m: '♭iii', '°': '♯ii°' },
    4: { '': 'III', m: 'iii', '°': 'iii°' }, 5: { '': 'IV', m: 'iv' }, 6: { '°': '♯iv°' }, 7: { '': 'V', m: 'v' },
    8: { '': '♭VI', m: '♭vi', '°': '♯v°' }, 9: { '': 'VI', m: 'vi' }, 10: { '': '♭VII' }, 11: { '°': 'vii°' } },
  m: { 0: { m: 'i', '': 'I' }, 1: { '': '♭II' }, 2: { '': 'II', m: 'ii', '°': 'ii°' }, 3: { '': 'III' }, 5: { m: 'iv', '': 'IV' },
    6: { '°': '♯iv°' }, 7: { m: 'v', '': 'V' }, 8: { '': 'VI' }, 10: { '': 'VII' }, 11: { '°': 'vii°' } },
};
/** what a mode's own chords add to the tables: Dorian's vi°, Phrygian's v° and ♭vii, Lydian's vii */
const MODE_NUMERALS: Partial<Record<ModeName, Record<number, Partial<Record<'' | 'm' | '°', string>>>>> = {
  dorian: { 9: { '°': 'vi°' } }, phrygian: { 7: { '°': 'v°' }, 10: { m: '♭vii' } }, lydian: { 11: { m: 'vii' } },
};
/** the Roman numeral of a chord in a key, or '' where standard analysis writes none */
export function numeralOf(key: Key, root: string, q: Quality): string {
  const tri: '' | 'm' | '°' = q === 'm' || q === 'm7' ? 'm' : q === '°' || q === '°7' ? '°' : '';
  const at = mod(pcOf(root) - pcOf(key.tonic), 12), n = (key.mode && MODE_NUMERALS[key.mode]?.[at]?.[tri]) || NUMERALS[key.kind][at]?.[tri];
  if (!n) return '';
  // a fully diminished 7th is numbered only as a leading-tone 7th, the key's vii°7 or an applied ♯x°7: B D F A♭ in A
  // minor is G♯°7 respelled, not a "ii°7", which no analysis writes (RR2D14)
  if (q === '°7' && !/^(♯|vii°)/.test(n)) return '';
  return q === '7' || q === 'm7' ? n + '7' : q === '°7' ? n + '7' : n;
}
/** Decision 26: one count on screen, the guitarist's and jazz count, against the major scale. A minor key's chords on
 *  its ♭3, ♭6 and ♭7 are written ♭III, ♭VI, ♭VII, as its notes read ♭3, ♭6, ♭7 (i ii° ♭III iv v ♭VI ♭VII; V and
 *  vii° on the raised 7th). The tables and the notes' data stay on the classical count, as addresses; every numeral
 *  shown in a minor key passes through here, in a numeral or in a sentence. */
export const countMinor = (s: string) => s.replace(/(^|[^♭♯A-Za-z])(VII|VI|III)(?![IVX])/g, '$1♭$2');
export const shownNumeral = (s: string, key: Key) => key.kind === 'm' ? countMinor(s) : s;
/** an applied numeral ("V7/ii"), or '' when the chord it points at has no numeral of its own */
export const applied = (head: string, target: string) => target ? `${head}/${target}` : '';
/** its Roman numeral in the key: the core triad's numeral, then the rest of its symbol (V7, Imaj7, iiø7, Vsus4) */
/** an applied numeral as the level reads it: "V7/V" (Advanced, the textbook's shorthand) or "V7 of V" (below
 *  it: the slash says the first numeral counts from the second, the second from home) */
export const ofNumeral = (s: string, short: boolean) => short ? s : s.replace(/(\S+)\/([♭♯]?(?:[IV]+|[iv]+)(?![a-z])\S*)/g, '$1 of $2');
export function numeralFor(key: Key, c: { root: string; formula: string[]; type?: { sym: string }; name?: string }) {
  // a chord with no type of the app's own (Dm11, G7♯9, CmMaj7): its symbol as typed, after the root, before a slash
  const s = c.type?.sym ?? (c.name ? c.name.slice(c.root.length).replace(/\/[A-G][♯♭]?$/, '') : '');
  if ((['', 'm', '7', 'm7', '°', '°7'] as string[]).includes(s)) return numeralOf(key, c.root, s as Quality);
  const q: Quality = c.formula.includes('♭3') ? (c.formula.includes('♭5') ? '°' : 'm') : '', n = numeralOf(key, c.root, q);
  if (!n) return '';
  if (s === 'ø7') return n.replace('°', 'ø7');
  // the minor-major 7th as i(maj7): "imaj7" would misread as a major chord's
  const rest = q === 'm' ? s.replace(/^m(?!aj)/, '') : q === '°' ? s.replace(/^(dim|°)/, '') : s;
  return n + (q === 'm' && /^[Mm]aj/.test(rest) ? `(${rest.replace(/^M/, 'm')})` : rest);
}
const qualityOf = (t: Triad): Quality => t.kind;
const strip7 = (n: string) => n.replace(/7$/, '');

// ---------------------------------------------------------------- the notes' lines
// One line per move, by degree and role (no note names), so it holds in every key: transitions.json,
// written by Newton from the notes. `rank` is set where the notes reorder the app's ranking.
interface NoteMove { key: 'major' | 'minor'; kind: 'in' | 'out'; from: string; to: string; line?: string; rank?: number }
/** the notes' private metaphors (decision 3, K33): a line that uses one is not shown until it is restated in standard
 *  terms (ERRATA); the rest are said in the app's words: half step, whole step, American spelling (decision 7) */
export const METAPHOR = /\b(parent|parent's|sibling|sibling's|engine|engines|house|furniture|shadow|world|tonic shade|deeper shade|dull|dimmer|tilts|departure|dissolved|doorknob|doorbell|dynasty|pedigree|caste|ancestor)\b/i;
/** Quoted lines that name a move by a term that is not standard, or not standard for this move (RRA4): "the backdoor"
 *  for the plain ♭VII triad (the backdoor cadence is ♭VII7 → I), "the minor half cadence" for iv → V, "the passing
 *  step", "widens", "the chain", "the Aeolian rise" (the app's old label for ♭VI → ♭VII; the standard term is the Aeolian
 *  cadence, ♭VI–♭VII–I, which the app's own reason names: RR2E14). Hidden like the metaphors; the app's own label and reason cover each move. */
export const NONSTANDARD = /\bthe backdoor\b|half cadence|passing step|\bwidens\b|along the chain|hands over|\bAeolian rise\b/i;
export const standardLine = (l?: string) => !l || METAPHOR.test(l) || NONSTANDARD.test(l) ? undefined
  : l.replace(/\bsemitone\b/g, 'half step').replace(/\b(a )?whole tone\b/g, (_, a) => `${a ?? ''}whole step`).replace(/\ba tone\b/g, 'a whole step').replace(/colour/g, 'color');
const LINES = (transitionsJson as unknown as { moves: NoteMove[] }).moves.map(m => ({ ...m, line: standardLine(m.line) }));
const kindName = (k: '' | 'm') => (k ? 'minor' : 'major');
const noteMove = (key: Key, kind: 'in' | 'out', from: string, to: string) =>
  key.mode ? undefined : LINES.find(m => m.key === kindName(key.kind) && m.kind === kind && m.from === from && m.to === to);

/** what a chord is in the notes: its role ("return engine") and a line about it, keyed "kind:numeral" */
const NAMES_A_NOTE = /(^|[\s(·—→,])[A-G][♯♭]?(m|maj7|7)?(?=$|[\s)·—→,:;])/;
const keyFree = (s?: string) => (s && !NAMES_A_NOTE.test(s) ? s : undefined);
type Described = { id: string; role: string; caption: string; captionByDegree?: string };
const ROLE: Record<string, { role: string; line?: string }> = {};
for (const c of MAJOR.chords as unknown as Described[]) ROLE[`:${c.id}`] = { role: c.role, line: keyFree(c.captionByDegree ?? c.caption) };
for (const w of MINOR.worlds as unknown as Described[]) ROLE[`m:${strip7(w.id)}`] = { role: w.role, line: keyFree(w.captionByDegree ?? w.caption) };
export const roleIn = (key: Key, numeral: string) => ROLE[`${key.kind}:${strip7(numeral)}`];

// ---------------------------------------------------------------- moves out: P, R, L
const OUT: Record<MoveKey, [string, string]> = {   // [from a major chord, from a minor chord]: standard teaching
  P: ['Same root, the 3rd drops a half step: major turns minor.', 'Same root, the 3rd rises a half step: minor turns major.'],
  R: ['Two notes shared, same key signature: the 5th rises a whole step. The usual way to turn to the darker side of the same key.',
    'Two notes shared, same key signature: the root falls a whole step. The usual way to turn to the brighter side of the same key.'],
  L: ['Two notes shared: the root falls a half step to become the 5th of a minor chord a major 3rd up. Often stands in for the original chord.',
    'Two notes shared: the 5th rises a half step to become the root of a major chord a major 3rd down.'],
};
export interface Out { move: Move; from: string; to: string; about: string; story?: string;
  /** the line that holds in any key */
  plain: string;
  /** the move back (P, R and L are each their own reverse): its name and the notes' line for it */
  backName: string; backStory?: string;
  /** whether each line is the notes' own (else the app wrote it from the voice move) */
  storyNoted: boolean; backNoted: boolean }
export function movesOut(key: Key, t: Triad): Out[] {
  const from = numeralOf(key, t.names[0], qualityOf(t));
  return moves(t).map(m => {
    const to = numeralOf(key, m.target.names[0], qualityOf(m.target));
    const back = moves(m.target).find(b => b.key === m.key)!;
    const f = noteMove(key, 'out', from, to)?.line, b = noteMove(key, 'out', to, from)?.line;
    // P: what the new chord is to the key: its own again (E → Em in C), the parallel key's (modal mixture), or home
    // turned major at the end of a minor piece (the Picardy third)
    let about = OUT[m.key][t.kind ? 1 : 0];
    if (m.key === 'P') {
      const par = { tonic: key.tonic, kind: key.kind ? '' as const : 'm' as const };
      about += inKey(key, m.target.names) ? ' Here it lands back in the key.'
        : key.kind && !m.target.kind && pcOf(m.target.names[0]) === pcOf(key.tonic) ? ' Ending a minor piece on the major chord is a Picardy third.'
        : inKey(par, m.target.names) ? ' Taking a chord from the parallel key like this is modal mixture.' : '';
    }
    return { move: m, from, to, about, plain: OUT[m.key][t.kind ? 1 : 0],
      story: f ?? lineFor(key, m, t, from, to), backName: back.name, backStory: b ?? lineFor(key, back, m.target, to, from),
      storyNoted: !!f, backNoted: !!b };
  });
}

// A line that only restates the voice move ("two notes stay, 3 rises to 4") adds nothing to the Any key
// row above it. A transition is worth reading in the key when the notes say something about it there:
// a role, a cadence, a color. Then both directions are shown, each only where it says something.
const MECHANICAL = [/^(two notes stay, )?[♭♯]*\d (rises|falls) to [♭♯]*\d$/, /^\S+ (darkens|brightens) to \S+: [♭♯]*\d (rises|falls) to [♭♯]*\d$/];
const telling = (l?: string) => (l && !MECHANICAL.some(re => re.test(l)) ? l : undefined);
/** the lines worth reading in this key, or null if the transition reads the same as in any key */
export function interpretation(o: Out): { fwd?: string; back?: string } | null {
  const fwd = telling(o.story), back = telling(o.backStory);
  return (fwd && o.storyNoted) || (back && o.backNoted) ? { fwd, back } : null;
}

// Where the notes have no line for a direction (they cover moves out of the key's own chords, so the way
// back from a chord outside the key is missing), the app writes one in the same voice from the voice move:
// degrees count from the tonic, against its major scale (♭3, ♯4, ♭7), as in the notes. Interim, until
// the notes supply it (ERRATA R3).
/** a note's degree in the key, against the tonic's major scale, as the notes write it: 1 … 7, ♭3, ♯4 */
export function degreeIn(key: Key, note: string) {
  const deg = mod(LETTERS.indexOf(note[0]) - LETTERS.indexOf(key.tonic[0]), 7);
  const acc = mod(pcOf(note) - pcOf(key.tonic) - SCALE[''][deg] + 6, 12) - 6;
  return (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc)) + (deg + 1);
}
/** every note on the key's own scale (natural minor, plus the raised 7th of V) */
export function inKey(key: Key, names: string[], strict = false) {
  return names.every(n => {
    const deg = mod(LETTERS.indexOf(n[0]) - LETTERS.indexOf(key.tonic[0]), 7);
    const acc = mod(pcOf(n) - pcOf(key.tonic) - scaleOf(key)[deg] + 6, 12) - 6;
    return acc === 0 || (!strict && key.kind === 'm' && !key.mode && deg === 6 && acc === 1);
  });
}

// ---------------------------------------------------------------- a chord outside the key
// Outside the key's own seven chords (natural minor in a minor key, as the map counts them), a chord can
// still matter: the minor key's major V, a chord borrowed from the parallel key, a secondary dominant,
// the Neapolitan, or one that is simply close by tonal distance. Standard teaching for each.
export interface Reading { head: string; why: string }
const BORROWED: Record<string, Record<number, Reading>> = {   // [key kind][semitones above the tonic + quality]
  '': {
    0.5: { head: 'Parallel minor', why: 'i, borrowed from the parallel minor: home turns dark without the root moving.' },
    3: { head: 'Borrowed ♭III', why: 'From the parallel minor (modal mixture); common in rock, as in I–♭III–IV.' },
    5.5: { head: 'Minor iv', why: 'From the parallel minor (modal mixture): iv → I is the minor plagal cadence, its ♭6 sinking to 5.' },
    7.5: { head: 'Mixolydian v', why: 'The dominant without its leading tone, from the parallel minor or Mixolydian: a soft, modal pull home.' },
    8: { head: 'Borrowed ♭VI', why: 'From the parallel minor: ♭VI–♭VII–I is the Aeolian cadence of film and rock.' },
    10: { head: 'Borrowed ♭VII', why: 'From the parallel minor or Mixolydian: ♭VII → I is the Mixolydian cadence, ♭7 rising a whole step to 1 (with a 7th, ♭VII7 → I, jazz’s backdoor).' },
  },
  m: {
    0: { head: 'Picardy third', why: 'The parallel major’s tonic: a minor piece that ends on it closes bright.' },
    5: { head: 'Dorian IV', why: 'The raised 6th of melodic minor and Dorian turns iv major: the bright i–IV of folk, soul and rock.' },
    7: { head: 'The minor key’s dominant', why: 'Natural minor has no leading tone; raising its 7th makes v major, as in harmonic minor. V → i is the authentic cadence, the strongest way home.' },
  },
};
/** a reading holds for a chord only where the scale it names holds all the chord's notes (R7C6): B♭maj7 in C is no
 *  chord of C minor (its A), but of C Mixolydian; D7 in A minor is A Dorian's IV7, not A major's; E9 in A minor is V9
 *  of melodic minor. Readings that name no source scale hold as they are */
export function readingHolds(key: Key, head: string, notes: string[]): boolean {
  const scale = (st: number[]) => st.map(x => (pcOf(key.tonic) + x) % 12), all = (st: number[]) => notes.every(n => scale(st).includes(pcOf(n)));
  const NAT = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10];
  const DOR = [0, 2, 3, 5, 7, 9, 10], HAR = [0, 2, 3, 5, 7, 8, 11], MEL = [0, 2, 3, 5, 7, 9, 11];
  if (!key.kind) {
    if (/^(Parallel minor|Borrowed ♭III|Minor iv|Borrowed ♭VI)$/.test(head)) return all(NAT);
    if (/^(Mixolydian v|Borrowed ♭VII)$/.test(head)) return all(NAT) || all(MIX);
    return true;
  }
  if (head === 'Picardy third') return all(MAJ);
  if (head === 'Dorian IV') return all(DOR) || all(MEL);
  if (head === 'The minor key’s dominant') return all(HAR) || all(MEL);
  return true;
}
/** why a chord outside the key is worth knowing about (none: it is simply far from the key) */
export function outsideReadings(key: Key, t: Triad, near: boolean, td12: number, home: string): Reading[] {
  const s = mod(pcOf(t.names[0]) - pcOf(key.tonic), 12), out: Reading[] = [];
  // (each borrowed chord is a major or a minor triad: a diminished one is none of them)
  const own = t.kind === '' || t.kind === 'm' ? BORROWED[key.kind][s + (t.kind ? 0.5 : 0)] : undefined;
  if (own) out.push(own);
  if (s === 1 && !t.kind) out.push({ head: 'Neapolitan', why: '♭II: a predominant a half step above home, usually in first inversion, on its way to V.' });
  if (!t.kind) {   // a major chord a fifth above one of the key's own major or minor chords (not home) is its V
    // in a minor key, a major chord on 2 points at the key's major V (harmonic minor's), not at natural v: B → E in A minor
    const root = spellUp(t.names[0], 3, 5), toV = key.kind === 'm' && mod(pcOf(root) - pcOf(key.tonic), 12) === 7;
    const q = toV ? '' as const : (['', 'm'] as const).find(q => inKey(key, chordNotes(root, q), true));
    if (q !== undefined && pcOf(root) !== pcOf(key.tonic) && numeralOf(key, root, q)) {
      const num = numeralOf(key, root, q), tgt = chordName(root, q);
      out.push({ head: `V of ${num}`, why: `A secondary dominant: its 3rd, ${t.names[1]}, is a leading tone to ${root}, so for a moment ${tgt} is treated as home (${triadNameOf(t)} → ${tgt}, V/${num} → ${num}).` });
    }
  }
  if (near) out.push({ head: 'Close by', why: `On the app’s own measure of tonal distance, TD₁₂ ${td12.toFixed(2)} from ${home}, as low as some of the key’s own chords.` });
  return out;
}
const triadNameOf = (t: Triad) => t.names[0] + t.kind;
function lineFor(key: Key, m: Move, s: Triad, from: string, to: string) {
  const step = `${degreeIn(key, m.from)} ${m.frets > 0 ? 'rises' : 'falls'} to ${degreeIn(key, m.to)}`;
  const a = inKey(key, s.names), b = inKey(key, m.target.names);
  const where = !a && b ? ', back inside the key' : a && !b ? ', a step outside the key' : '';
  return m.key === 'P' ? `${from} ${m.target.kind ? 'darkens' : 'brightens'} to ${to}: ${step}${where}` : `two notes stay, ${step}${where}`;
}

// ---------------------------------------------------------------- moves in, ranked
// Each list is in order of importance in common practice (classical, pop and jazz teaching): cadences
// into the tonic first; for other chords their usual functional predecessors (tonic → predominant →
// dominant → tonic), then the secondary dominant and its tritone substitute.
type From = [steps: number, semis: number, q: Quality] | 'dom' | 'sub';
interface Rule { from: From; term: string; why: string }
const r = (steps: number, semis: number, q: Quality, term: string, why: string): Rule => ({ from: [steps, semis, q], term, why });
const DOM: Rule = { from: 'dom', term: 'Secondary dominant', why: 'Its own leading tone rises to the root: for a moment this chord is treated as home.' };
const SUB: Rule = { from: 'sub', term: 'Tritone substitute', why: 'The same tritone as the dominant 7th, with the bass a half step above the target.' };
const IN: Record<string, Rule[]> = {
  ':I': [
    { from: 'dom', term: 'Authentic cadence', why: 'The strongest close: the leading tone rises to the root and the 7th falls to the 3rd.' },
    r(4, 7, '', 'Authentic cadence (V, no 7th)', 'The everyday close of folk, pop and hymns: the leading tone rises to the root and the bass falls a fifth. Without the 7th there is no tritone, so the pull is plainer than V7’s.'),
    r(3, 5, '', 'Plagal cadence', 'The “amen”: the tonic is held as a common tone. Softer than V–I.'),
    r(6, 11, '°', 'Leading-tone chord', 'Dominant function without the dominant’s root: its root, the leading tone, rises a half step to the tonic.'),
    r(3, 5, 'm', 'Minor plagal cadence', 'The iv borrowed from the parallel minor: its ♭6 sinks a half step to the 5th.'),
    r(6, 10, '', 'Mixolydian cadence', 'From a whole step below, as in rock (♭VII–I, or I–♭VII–IV–I): a gentler close with no leading tone. With a 7th, ♭VII7–I (often iv–♭VII7–I), it is jazz’s backdoor cadence.'),
    { from: 'sub', term: 'Tritone substitute', why: 'The dominant’s tritone over a bass a half step above the tonic: the jazz alternative to V7.' },
  ],
  ':ii': [
    r(5, 9, 'm', 'Descending fifth', 'The circle-of-fifths motion that drives vi–ii–V–I.'),
    r(0, 0, '', 'Up a whole step', 'Opens I–ii–V–I, the ii–V–I with home in front.'),
    r(3, 5, '', 'Within the predominant', 'IV and ii share two notes and the same function: IV–ii adds motion before V.'),
    DOM, SUB,
  ],
  ':iii': [
    r(0, 0, '', 'Tonic substitute', 'iii shares two notes with I and can stand in for it, a shade darker.'),
    r(5, 9, 'm', 'Up a 5th', 'vi–iii: the root rises a 5th, as in Pachelbel’s I–V–vi–iii–IV.'),
    DOM, SUB,
  ],
  ':IV': [
    r(0, 0, '', 'Tonic to subdominant', 'Home to the subdominant: the first move of I–IV–V–I.'),
    DOM,
    r(5, 9, 'm', 'Down a 3rd', 'vi and IV share two notes: the turn in I–V–vi–IV.'),
    r(4, 7, '', 'V back to IV', 'V–IV runs against the classical flow, on the way home in V–IV–I: the standard move in rock; in a 12-bar blues it is bars 9–10.'),
    r(2, 4, 'm', 'Up a half step', 'iii–IV: the bass rises a half step, as in Pachelbel’s vi–iii–IV–I.'),
    SUB,
  ],
  ':V': [
    r(1, 2, 'm', 'Predominant to dominant', 'ii–V: the standard approach to V in classical and jazz writing.'),
    r(3, 5, '', 'Predominant to dominant', 'IV–V: the root rises a step, the turn toward home in I–IV–V–I.'),
    r(0, 0, '', 'To the dominant', 'Home straight to the dominant; a phrase that stops on V is a half cadence.'),
    DOM, SUB,
  ],
  ':vi': [
    r(4, 7, '7', 'Deceptive cadence', 'vi takes the place of I: it holds two of its notes, its root and 3rd, and the bass steps up to 6 instead of falling to 1.'),
    r(0, 0, '', 'Relative minor', 'The same key turned to its darker side.'),
    r(2, 4, 'm', 'Descending fifth', 'iii–vi in the circle of fifths.'),
    DOM, SUB,
  ],
  // the leading-tone triad: approached from the predominants, or passing between two positions of home
  ':vii°': [
    r(3, 5, '', 'Predominant to dominant', 'IV–vii°: vii° is V7 without its root, so this is IV–V7 in lighter dress; also a step in the fifths sequence IV–vii°–iii–vi.'),
    r(1, 2, 'm', 'Predominant to dominant', 'ii–vii°: two notes stay; vii° is V7 without its root.'),
    r(0, 0, '', 'Passing chord', 'A passing chord between two positions of home: under I, vii° and I again the bass walks up by step, 1–2–3.'),
  ],
  // the major key's chords borrowed from its parallel minor (modal mixture)
  ':iv': [
    r(3, 5, '', 'Modal mixture', 'IV–iv: the 3rd falls a half step (the key’s 6 to ♭6): the subdominant darkens on its way home.'),
    r(0, 0, '', 'Borrowed subdominant', 'Home to the minor iv of the parallel key.'),
    DOM, SUB,
  ],
  ':♭VI': [
    r(0, 0, '', 'Borrowed ♭VI', 'Home to the parallel minor’s ♭VI: the bass falls a major 3rd, one note stays (the tonic).'),
    r(4, 7, '7', 'Deceptive cadence to ♭VI', 'The leading tone rises as in V7 → I, but the bass steps up a half step to ♭VI.'),
    r(3, 5, 'm', 'Down a 3rd', 'iv and ♭VI share two notes, both from the parallel minor.'),
    DOM, SUB,
  ],
  ':♭VII': [
    r(5, 8, '', 'Up a whole step to ♭VII', '♭VI–♭VII, on the way home: the Aeolian cadence ♭VI–♭VII–I of rock and film.'),
    r(3, 5, '', 'Descending fifth', 'IV–♭VII–I: a rock move, down a 5th to ♭VII, then up a whole step into home.'),
    r(3, 5, 'm', 'Descending fifth', 'iv–♭VII: the start of jazz’s backdoor progression iv–♭VII7–I.'),
    DOM, SUB,
  ],
  ':♭III': [
    r(0, 0, '', 'Borrowed ♭III', 'Home to the parallel minor’s ♭III: rock’s bright jump, as in I–♭III–IV.'),
    r(6, 10, '', 'Descending fifth', '♭VII–♭III: the circle of fifths in the parallel minor.'),
    DOM, SUB,
  ],
  'm:ii°': [
    r(3, 5, 'm', 'Within the predominant', 'iv–ii°: they share two notes and the same job before V.'),
    r(5, 8, '', 'Descending fifth', 'VI–ii°: one step of the circle of fifths toward V.'),
    r(0, 0, 'm', 'Tonic to predominant', 'Home to the predominant, on the way to V.'),
  ],
  'm:i': [
    { from: 'dom', term: 'Authentic cadence', why: 'Harmonic minor raises the 7th to make a leading tone; V7–i is the strongest close.' },
    r(4, 7, '', 'Authentic cadence (V, no 7th)', 'The raised 7th still rises to the root and the bass falls a fifth; without the 7th there is no tritone, so the pull is plainer than V7’s.'),
    r(3, 5, 'm', 'Plagal cadence', 'The root is held as a common tone: a soft close.'),
    r(6, 10, '', 'Subtonic cadence', 'From a whole step below with no leading tone; as VI–VII–i it is the Aeolian cadence, common in rock and film.'),
    r(6, 11, '°7', 'Leading-tone seventh', 'V7♭9 without its root: two interlocking tritones, 7–4 and 2–♭6, each closing inward by step, so every voice moves into i and none is held.'),
    { from: 'sub', term: 'Tritone substitute', why: 'The dominant’s tritone over a bass a half step above the tonic.' },
    r(4, 7, 'm', 'Natural-minor v', 'No leading tone, so its pull home is weak and modal: a succession more than a cadence.'),   // (as the chord’s own line says: RA21)
  ],
  'm:III': [
    r(6, 10, '', 'Descending fifth', 'VII is the dominant of the relative major.'),
    r(0, 0, 'm', 'Relative major', 'The same seven notes, re-rooted on the brighter chord.'),
    r(5, 8, '', 'Plagal motion', 'VI–III is IV–I of the relative major.'),
    DOM, SUB,
  ],
  'm:iv': [
    r(0, 0, 'm', 'Tonic to subdominant', 'Home to the subdominant.'),
    DOM,
    r(5, 8, '', 'Down a 3rd', 'VI and iv share two notes: both lean away from home.'),
    SUB,
  ],
  'm:v': [
    r(3, 5, 'm', 'Up a whole step', 'iv–v: predominant to the natural-minor dominant.'),
    r(0, 0, 'm', 'Tonic to minor dominant', 'Home to v; without a leading tone v will not pull back strongly.'),
    DOM, SUB,
  ],
  'm:V': [
    r(3, 5, 'm', 'Predominant to dominant', 'iv–V: a standard approach to the minor key’s dominant, V, which takes the raised 7th.'),
    r(5, 8, '', 'Down a half step', 'VI–V: the bass falls a half step onto the dominant, the last step of the Andalusian cadence i–VII–VI–V.'),
    r(1, 2, '°', 'Predominant to dominant', 'ii°–V: the minor-key ii–V.'),
    r(0, 0, 'm', 'To the dominant', 'Home straight to the dominant; a phrase that stops on V is a half cadence.'),
    DOM, SUB,
  ],
  'm:VI': [
    r(0, 0, 'm', 'Leading-tone exchange', 'The 5th rises a half step and two notes stay.'),
    r(4, 7, '7', 'Deceptive cadence', 'The leading tone rises to the tonic note as before, but the bass steps up a half step to ♭6: VI in place of i.'),
    r(6, 10, '', 'Down a whole step', 'VII–VI: the bass keeps falling, the middle of the Andalusian cadence i–VII–VI–V.'),
    r(2, 3, '', 'Descending fifth', 'III–VI in the circle of fifths.'),
    DOM, SUB,
  ],
  'm:VII': [
    r(0, 0, 'm', 'Down a whole step', 'The bass steps down a whole step: the first step of the Andalusian cadence i–VII–VI–V.'),
    r(5, 8, '', 'Up a whole step to ♭VII', 'VI–VII, on the way back to i without a leading tone.'),
    r(3, 5, 'm', 'Descending fifth', 'iv–VII–III: the circle of fifths toward the relative major.'),
    DOM, SUB,
  ],
};
const OUTSIDE: Rule[] = [DOM, SUB];
// the tonic's root in the other mode (A in A minor: the Picardy third; Cm in C major: the borrowed i).
// The dominant points at the root and fits either mode, so it is the key's own V7, not a secondary one.
const OTHER_MODE_TONIC: Rule[] = [
  { from: 'dom', term: 'Authentic cadence', why: 'The dominant fits either mode: its leading tone rises to the root and its 7th falls to the 3rd, a half step into major, a whole step into minor.' },
  r(4, 7, '', 'Authentic cadence (V, no 7th)', 'The leading tone rises to the root and the bass falls a fifth: the dominant triad closes into either mode.'),
  { from: 'sub', term: 'Tritone substitute', why: 'The dominant’s tritone over a bass a half step above the tonic; like V7 it resolves into either mode.' },
];

export interface VoiceMove { from: string; to: string; frets: number }
export interface In { chord: string; root: string; quality: Quality; numeral: string; term: string; why: string; story?: string;
  held: string[]; moves: VoiceMove[]; rank: number }

/** the voice leading from one chord to another, as the map's VL pairs it: every voice goes the short way
 *  round, every target note is reached (a 4-note chord doubles one), and the total in frets is smallest */
export function voiceMoves(src: string[], dst: string[]) {
  const d = (a: string, b: string) => mod(pcOf(b) - pcOf(a) + 6, 12) - 6;
  let best: number[] = [], cost = Infinity;
  for (let code = 0; code < dst.length ** src.length; code++) {
    const pick = src.map((_, i) => Math.floor(code / dst.length ** i) % dst.length);
    if (src.length >= dst.length && new Set(pick).size < dst.length) continue;
    // the least motion; among equals, the fewest voices moving, then the smallest largest leap (IV → V: every voice
    // up a step, F G, A B, C D, rather than F falling a 3rd to D)
    const c = pick.reduce((s, j, i) => s + Math.abs(d(src[i], dst[j])), 0) + pick.filter((j, i) => d(src[i], dst[j]) !== 0).length / 100
      + Math.max(...pick.map((j, i) => Math.abs(d(src[i], dst[j])))) / 1000;
    if (c < cost) { cost = c; best = pick; }
  }
  const held: string[] = [], mv: VoiceMove[] = [];
  src.forEach((a, i) => { const b = dst[best[i]], f = d(a, b); if (f === 0) held.push(a); else mv.push({ from: a, to: b, frets: f }); });
  return { held, moves: mv };
}
/** Moves in everyday use that the tables above do not hold, by the exact chords (F93, PRAC1; the library of ARCH D5 takes
 *  them over). [the chord moved from, the one moved to: letter steps, half steps, symbol; the term; why; at which level;
 *  its place among the moves out of the first chord]. Read from either end by readIn */
export interface Everyday { from: [number, number, string]; to: [number, number, string]; term: string; why: string; mid?: true; rank: number }
export const EVERYDAY: Record<'' | 'm', Everyday[]> = {
  '': [
    { from: [5, 9, 'm'], to: [4, 7, ''], term: 'To the dominant', why: 'vi–V: the bass steps down to the dominant, and no note is shared.', rank: 1.5 },
    { from: [3, 5, '7'], to: [0, 0, ''], term: 'plagal return (blues)', why: 'IV7–I: home again from the blues’ IV7, whose ♭7 is the key’s ♭3.', rank: -3 },
    { from: [3, 5, '7'], to: [0, 0, '7'], term: 'plagal return (blues)', why: 'IV7–I7: in a 12-bar blues, bars 6–7.', rank: -2.5 },
    { from: [4, 7, '7'], to: [3, 5, '7'], term: 'V7 back to IV7 (blues)', why: 'V7–IV7: bars 9–10 of a 12-bar blues, stepping back to IV7 on the way home.', rank: 2.5 },
    { from: [4, 7, '7'], to: [0, 0, '7'], term: 'dominant resolution (blues)', why: 'V7–I7: home in a blues, where the I is a dominant 7th itself.', rank: 0.5 },
    { from: [0, 0, '7'], to: [3, 5, '7'], term: 'to the IV7 (blues)', why: 'I7–IV7: the first change of a 12-bar blues.', rank: 0.5 },
    { from: [0, 0, '7'], to: [4, 7, '7'], term: 'to the V7 (blues)', why: 'I7–V7: into the last line of a 12-bar blues, and its turnaround.', rank: 0.6 },
    { from: [0, 0, ''], to: [0, 0, '7'], term: 'I becomes V7 of IV', why: 'I–I7: the added ♭7 makes home the dominant 7th of IV, and leads on to it.', rank: 5.5 },
    { from: [4, 7, 'm7'], to: [0, 0, '7'], term: 'a ii–V into IV', why: 'I7 gets its own ii: with IV after it, the ii–V–I of IV.', mid: true, rank: 0 },
    { from: [6, 11, 'm7♭5'], to: [2, 4, '7'], term: 'Minor ii–V, applied', why: 'III7 gets its own iiø7: with vi after it, the ii–V–i of the relative minor.', mid: true, rank: 1 },
    { from: [6, 10, ''], to: [4, 7, ''], term: 'Down a 3rd', why: 'From ♭VII to V: the leading tone comes back where ♭VII had the ♭7.', mid: true, rank: 8 },
    { from: [1, 1, ''], to: [4, 7, '7'], term: 'Neapolitan to dominant', why: 'A predominant a half step above home, on its way to V7. Mostly in minor keys.', mid: true, rank: 0 },
  ],
  m: [
    { from: [3, 5, 'm7'], to: [4, 7, '7'], term: 'Predominant to dominant', why: 'iv7–V7: iv to the dominant, with 7ths.', rank: -1 },
    { from: [0, 0, 'm'], to: [0, 0, '7'], term: 'i becomes V7 of iv', why: 'i–I7: with its 3rd raised and a ♭7 added, the home chord is the dominant 7th of iv, and leads on to it.', rank: 7.5 },
    { from: [4, 7, '7'], to: [0, 0, '7'], term: 'Down a 5th', why: 'V7–I7, one dominant 7th to the next: I7 leads on to iv.', rank: 1.5 },
    { from: [4, 7, 'm7♭5'], to: [0, 0, '7'], term: 'Minor ii–V, applied', why: 'I7 gets its own iiø7: with iv after it, the ii–V–i of iv.', mid: true, rank: 0 },
    { from: [2, 3, ''], to: [4, 7, '7'], term: 'Up a 3rd', why: 'Back from the relative major: V7’s raised 7th turns the music to its minor home again.', mid: true, rank: 8 },
    { from: [6, 10, ''], to: [4, 7, ''], term: 'Down a 3rd', why: 'From ♭VII to V: the ♭7 rises to the leading tone.', mid: true, rank: 8 },
    { from: [1, 1, ''], to: [4, 7, '7'], term: 'Neapolitan to dominant', why: 'A predominant a half step above home, on its way to V7. Dark and dramatic.', mid: true, rank: 0 },
  ],
};
/** a root as players write it: no double accidentals, no F♭ C♭ E♯ B♯ (the tritone sub of B♭7 is E7, not F♭7) */
const SIMPLE: Record<string, string> = { 'F♭': 'E', 'C♭': 'B', 'E♯': 'F', 'B♯': 'C' };
const simple = (n: string) => SIMPLE[n] ?? (/𝄪|𝄫|♯♯|♭♭/.test(n) ? ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][pcOf(n)] : n);

/** what leads into a chord with a mode as home (ARCH D6): the mode's own chord a 5th above it, and its own dominant 7th.
 *  The rest is use: the mode's progressions and cadences, which the reader adds (chordRead.ts). No function names: a mode
 *  has a home and the chords that show its own note, not a tonic, subdominant and dominant */
function modeRules(key: Key, X: string, isTonic: boolean): Rule[] {
  const s = scaleOf(key), d = s.indexOf(mod(pcOf(X) - pcOf(key.tonic), 12)), out: Rule[] = [];
  if (d >= 0) {
    const k = (d + 4) % 7, up = (j: number) => mod(s[(k + j) % 7] - s[k], 12), q: Quality = up(2) === 4 ? '' : up(4) === 6 ? '°' : 'm';
    if (up(3) === 5 && q !== '°') out.push(r(k, s[k], q, 'Down a 5th', isTonic ? 'The root falls a 5th onto home. With no leading tone in it, this is a gentle landing.' : 'The root falls a 5th: one step around the circle of 5ths.'));
  }
  const dom: Rule = isTonic ? { from: 'dom', term: 'V7, from outside the mode', why: key.mode === 'lydian'
    ? 'The strongest pull home there is, but its 7th is the plain 4, not Lydian’s ♯4: for a moment the music is in major.'
    : 'The strongest pull home there is, but its 3rd is the raised 7th, which the mode has not got: for a moment the music is in plain major or minor.' } : DOM;
  return isTonic && key.mode === 'lydian' ? [{ ...out[0], why: 'The root falls a 5th onto home, and the leading tone rises into it.' }, dom, SUB] : [...out, dom, SUB];
}
/** a mode's own triads, stacked in 3rds on its seven notes */
export const modeChords = (key: Key) => { const s = scaleOf(key); return s.map((f, d) => { const up = (k: number) => mod(s[(d + k) % 7] - f, 12);
  return { root: spellUp(key.tonic, d, f), q: (up(2) === 4 ? '' : up(4) === 6 ? '°' : 'm') as Quality }; }); };
/** the note that makes a mode, spelled from its home: B in D Dorian */
export const modeNote = (key: Key) => key.mode ? spellUp(key.tonic, MODE[key.mode].own[0], MODE[key.mode].own[1]) : '';
export function movesIn(key: Key, t: Triad): In[] {
  const X = t.names[0], q = qualityOf(t), num = numeralOf(key, X, q);
  // on the tonic's root, in either mode, its dominant and substitute are the key's own V7 and ♭II7
  // a diminished or augmented triad has no perfect 5th and cannot sound like a home of its own: nothing tonicizes
  // it, so no secondary dominant (or its substitute) leads to it, and on the tonic's root no cadence closes on it
  // (V7 → i°7 is no authentic cadence: finding RA2)
  const stable = q === '' || q === 'm';
  const isTonic = pcOf(X) === pcOf(key.tonic) && stable;
  const rules = key.mode ? modeRules(key, X, isTonic) : IN[`${key.kind}:${num}`] ?? (isTonic ? OTHER_MODE_TONIC : OUTSIDE);
  const out: In[] = [];
  for (const rule of rules) {
    if ((rule.from === 'dom' || rule.from === 'sub') && !stable) continue;
    let root: string, rq: Quality, numeral: string;
    if (rule.from === 'dom') { root = spellUp(X, 4, 7); rq = '7'; numeral = isTonic ? numeralOf(key, root, rq) : applied('V7', num); }
    else if (rule.from === 'sub') { root = simple(spellUp(X, 1, 1)); rq = '7'; numeral = isTonic ? numeralOf(key, root, rq) : applied('subV7', num); }
    else { root = spellUp(key.tonic, rule.from[0], rule.from[1]); rq = rule.from[2]; numeral = numeralOf(key, root, rq); }
    // (a chord's own dominant 7th is listed beside the major triad on the same root, never folded into it: the 7th brings
    // the tritone, and G7 is as much a way into C in A minor as in C: F92, THEORY-10)
    if (pcOf(root) === pcOf(X) && rq === q) continue;                    // never the chord itself
    // (a secondary dominant only into a chord the key numbers; into any other, its own dominant 7th: RR2E6)
    const term = rule.from === 'dom' && !isTonic ? (num ? DOM.term : 'Dominant 7th') : rule.term;
    const why = rule.from === 'dom' && !isTonic ? `Its 3rd rises a half step to ${X}: for a moment ${chordName(X, q)} is treated as home.` : rule.from === 'sub' && !isTonic ? SUB.why : rule.why;
    out.push({ chord: chordName(root, rq), root, quality: rq, numeral, term, why, story: noteMove(key, 'in', numeral, num)?.line,
      ...voiceMoves(chordNotes(root, rq), t.names), rank: 0 });
  }
  // where the notes rank the moves into this chord, their order wins; unranked moves keep the app's order after them
  const noteRank = (i: In) => noteMove(key, 'in', i.numeral, num)?.rank ?? Infinity;
  return out.map((i, k) => ({ i, k })).sort((a, b) => noteRank(a.i) - noteRank(b.i) || a.k - b.k).map(({ i }, k) => ({ ...i, rank: k + 1 }));
}


// ---------------------------------------------------------------- moves to a chord in any key
// What leads to a chord by its own nature, whatever the key: its dominant 7th, the tritone substitute,
// and the three chords one flip away (P, R and L are each their own inverse, so each neighbor moves back).
export type AnyKind = 'V7' | 'sub' | MoveKey;
export interface AnyIn { kind: AnyKind; chord: string; root: string; quality: Quality; term: string; why: string;
  /** the steps of the explanation, one per line (the dominant 7th's tritone) */
  points?: string[];
  /** the reminder that it pulls into the other mode too: "Pulls to A major as well" */
  also?: { head: string; text: string };
  /** the tritone and where its two notes go, for the diagram: semitones from the target's root */
  tritone?: { lt: string; sev: string; root: string; third: string; to3rd: number };
  held: string[]; moves: VoiceMove[] }
// The dominant 7th's pull is its tritone: its 3rd (the leading tone, a half step below the root) and its
// 7th (a step above the target's 3rd). As a diminished 5th, lt below 7th, it spans 6 half steps from
// root − 1 to root + 5; each note moves by step to the target (lt +1 → root, 7th −1 or −2 → the 3rd), so the
// interval closes inward to the 3rd root–3rd. The 7th reaches the major 3rd by a half step, the minor 3rd by a
// whole step: the same chord resolves into either mode. The tritone substitute holds the same two notes
// (the tritone is half the octave, so a root a tritone away has them too) with their roles swapped.
/** the notes of a chord outside the key (a minor key's raised 7th counts as in it): A♭ in C brings A♭ and E♭ */
export const outsideNotes = (key: Key, names: string[]) => names.filter(n => !inKey(key, [n]));
const COUNT = ['no notes', 'a note', 'two notes', 'three notes', 'four notes'];
/** "it borrows two notes from outside the key", counted */
// (counted by pitch, as the hand plays them: C♯ in C borrows two, C♯ and G♯; its E♯ is the key's F. R7C13. A minor
// key's raised 7th counts as its own only spelled as the 7th: A♭ in Fm is outside A minor, though G♯ is not, RR2C2)
export const borrowsLine = (key: Key, names: string[]) => {
  const own = (key.kind ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => (pcOf(key.tonic) + x) % 12);
  const out = names.filter(n => !own.includes(pcOf(n)) && !(key.kind && inKey(key, [n])));
  return `it borrows ${COUNT[new Set(out.map(pcOf)).size] ?? 'notes'} from outside the key`;
};
export function movesToAnyKey(t: Triad): AnyIn[] {
  const X = t.names[0], third = t.names[1], name = triadNameOf(t);
  const dom = spellUp(X, 4, 7), sub = simple(spellUp(X, 1, 1));
  const [, lt, , sev] = chordNotes(dom, '7'), subN = chordNotes(sub, '7');
  const other = t.kind ? X : X + 'm', otherLong = `${X} ${t.kind ? 'major' : 'minor'}`, otherThird = spellUp(X, 2, t.kind ? 4 : 3);
  const step = (minor: boolean) => (minor ? 'a whole step (−2)' : 'a half step (−1)');
  const out: AnyIn[] = [
    { kind: 'V7', chord: chordName(dom, '7'), root: dom, quality: '7', term: 'Dominant 7th',
      why: `The pull comes from its tritone, ${lt}–${sev}: six half steps, the most restless interval, splitting the octave in half. Each of its two notes sits one step from a note of ${name} and moves there, so the tritone squeezes inward, closing to ${X}–${third}:`,
      points: [
        `${lt} → ${X} (+1): ${dom}7’s 3rd is the leading tone, a half step below ${X}.`,
        `${sev} → ${third} (${t.kind ? '−2' : '−1'}): its 7th falls onto ${name}’s 3rd.`,
        `The rest only supports: ${dom} is ${name}’s 5th and can stay, or fall a fifth to ${X} in the bass, the strongest root motion.`,
        `${dom} alone, without the 7th, pulls too: the leading tone still rises and the bass still falls a fifth, but with no tritone the pull is plainer. ${dom} → ${name} is the everyday cadence of folk and pop.`,
      ],
      also: { head: `Pulls to ${otherLong} as well`,
        text: `${lt} still rises to ${X}, and ${sev} falls ${step(!t.kind)} to ${otherThird}, so ${dom}7 is the dominant of both.` },
      tritone: { lt, sev, root: X, third, to3rd: t.kind ? 3 : 4 },
      ...voiceMoves(chordNotes(dom, '7'), t.names) },
    { kind: 'sub', chord: chordName(sub, '7'), root: sub, quality: '7', term: 'Tritone substitute (TT)',
      why: `${tritoneLine(dom, sub)} The two notes squeeze inward exactly as above. Only the bass is new: ${sub} slides down a half step to ${X} instead of falling a fifth.`,
      also: { head: `Pulls to ${otherLong} as well`, text: `the same two notes resolve the same way, so ${sub}7 leads to ${name} and ${other} alike.` },
      ...voiceMoves(subN, t.names) },
  ];
  for (const m of moves(t)) {
    const s = m.target, back = moves(s).find(b => b.key === m.key)!;
    out.push({ kind: m.key, chord: s.names[0] + s.kind, root: s.names[0], quality: s.kind, term: back.name,
      why: OUT[m.key][s.kind ? 1 : 0], ...voiceMoves(s.names, t.names) });
  }
  return out;
}
/** a ranked move that is also one of the any-key moves to the chord (same chord, same quality) */
export const sameAsAnyKey = (i: In, any: AnyIn[]) => any.find(a => pcOf(a.root) === pcOf(i.root) && a.quality === i.quality);
