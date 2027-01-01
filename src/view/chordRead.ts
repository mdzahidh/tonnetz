// A chord read in the home key: what the chord panel claims about it, as data. Pure: no DOM. The panel
// (chordPanel.ts) draws what this returns, so every claim it makes can be swept by the unit tests over every
// chord type, root, key and level.
//   what it is · its job in the key · where it goes · what leads here · smoothest moves · chromatic moves ·
//   stands in for · color it
// "Where it goes" and "What leads here" are function (what players and composers do next); "Smoothest moves" is voice leading
// (what the hand does cheaply). Each move is listed once, in the section of the question it answers.
import { mod, type Row } from '../core/cd';
import { readChord, type TypedChord } from './chordText';
import { cadencesOf, numerals, chordAt, links, modeOf, progressionsOf, titleOf, type Progression } from './progressions';
import { MODE, modeLabel, scaleOf } from './modes';
import { halfSteps } from './halfSteps';
import { asMotion, chromaticMoves, holdsInKey, imperfect, list, resolutions } from './resolutions';
import { functionOf, pcOf, plainName, pretty, spellUp, triadName, type Triad } from './theory';
import { EVERYDAY, chordNotes, numeralFor, inKey, readingHolds, modeChords, modeNote, movesIn, movesOut, numeralOf, outsideReadings, roleIn, voiceMoves,
  applied, countMinor, shownNumeral, type Key, type Quality, type Reading, type VoiceMove } from './transitions';

export type Level = 'beginner' | 'intermediate' | 'advanced';
export const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];
export const atLeast = (lv: Level, min: Level) => LEVELS.indexOf(lv) >= LEVELS.indexOf(min);

export interface ChordCtx {
  key: Key; keyName: string; homeName: string;
  /** the triangle picked on the map (a plain triad), with its row of the key's neighbourhood */
  triad: Triad | null; row: Row | null;
}

// ---------------------------------------------------------------- the chord's qualities
export const QUALITIES: Quality[] = ['', 'm', '7', 'm7', '°', '°7'];
export const has = (c: TypedChord, d: string) => c.formula.includes(d);
/** the triad at the chord's core: minor if it has a ♭3, diminished with a ♭5 too, else major */
export const coreQ = (c: TypedChord): Quality => (has(c, '♭3') ? (has(c, '♭5') ? '°' : 'm') : '');
/** the chord as one of the moves' qualities: its own, or its family's (a 9th or 13th is a dominant 7th) */
export function familyQ(c: TypedChord): Quality {
  const s = c.type?.sym;
  if (s !== undefined && (QUALITIES as string[]).includes(s)) return s as Quality;
  if (has(c, '3') && has(c, '♭7')) return '7';
  if (has(c, '♭3') && has(c, '5') && has(c, '♭7')) return 'm7';
  return coreQ(c);
}
/** a triad as the move tables take it (names and kind; no place on the lattice) */
export const bareTriad = (root: string, q: Quality) => ({ names: chordNotes(root, q), kind: q }) as unknown as Triad;
export const chordOf = (name: string) => { const r = readChord(name); return r.ok ? r.chord : null; };
const same = (a: { root: string }, qa: Quality, b: { root: string }, qb: Quality) => pcOf(a.root) === pcOf(b.root) && qa === qb;

/** Says less: notes that spell no chord the app can name (C D♭ D; the open strings E A D G B) get their notes and
 *  intervals and nothing more. Any role, numeral or move would be read from the first note's triad alone, which the
 *  notes may not even contain (requirement SAY-1). */
export const saysLess = (c: TypedChord) => !!c.unnamed;
/** the triad the chord holds on its root: major (3 5), minor (♭3 5) or diminished (♭3 ♭5); none for a sus, augmented,
 *  power or no-5th chord. A role read from a triad needs the chord to hold that triad. */
export function triadQ(c: TypedChord): Quality | null {
  if (has(c, '3') && has(c, '5')) return '';
  if (has(c, '♭3') && has(c, '5')) return 'm';
  if (has(c, '♭3') && has(c, '♭5')) return '°';
  return null;
}
/** the chord is one the panel knows: one of its types, or a dominant or minor 7th with tensions (C7♯9, Dm11), read
 *  as its family. Any other (Cmaj7♯5♭9♯11, C7sus4, C5) gets no role or key move read from its root's triad. */
export const knownKind = (c: TypedChord) => !!c.type || (has(c, '3') && has(c, '♭7')) || (has(c, '♭3') && has(c, '5') && has(c, '♭7'));

/** the key's own chords, by [letter steps, half steps, quality] from the tonic (a minor key's V too) */
const KEY_CHORDS: Record<'' | 'm', [number, number, Quality][]> = {
  '': [[0, 0, ''], [1, 2, 'm'], [2, 4, 'm'], [3, 5, ''], [4, 7, ''], [5, 9, 'm'], [6, 11, '°']],
  m: [[0, 0, 'm'], [1, 2, '°'], [2, 3, ''], [3, 5, 'm'], [4, 7, 'm'], [4, 7, ''], [5, 8, ''], [6, 10, '']],
};
/** where each chord of the key goes, the commonest first: one ranking per source chord, after the standard tables
 *  of harmonic progression (Piston, Kostka–Payne), with the pop and rock moves (V–vi–IV, VI–VII–i) folded in */
const GOES: Record<'' | 'm', Record<string, string[]>> = {
  '': { I: ['IV', 'V', 'vi', 'ii', 'iii'], ii: ['V', 'vii°', 'IV', 'vi'], iii: ['vi', 'IV', 'ii'], IV: ['V', 'I', 'ii', 'vi'],
    V: ['I', 'vi', 'IV'], vi: ['ii', 'IV', 'V', 'iii'], 'vii°': ['I', 'iii'] },
  m: { i: ['iv', 'V', 'VI', 'VII', 'III', 'ii°', 'v'], 'ii°': ['V', 'i'], III: ['VI', 'iv', 'VII'], iv: ['V', 'i', 'VII', 'ii°'],
    V: ['i', 'VI'], v: ['VI', 'i', 'iv'], VI: ['VII', 'V', 'iv', 'ii°', 'III'], VII: ['III', 'i', 'VI'] },
};
export const keyChords = (key: Key) => key.mode ? modeChords(key) : KEY_CHORDS[key.kind].map(([s, f, q]) => ({ root: spellUp(key.tonic, s, f), q }));

// ---------------------------------------------------------------- one move
/** the dominant 7th's tritone, for a row's diagram: its 3rd rises to the root, its 7th falls to the 3rd */
export interface Tritone { lt: string; sev: string; root: string; third: string; to3rd: number }
export interface Other { name: string; root: string; notes: string[]; q: Quality | null; shape: TypedChord['shape'] }
export interface MoveData {
  dir: 'in' | 'out';
  /** the chord at the other end */
  other: Other;
  badge?: string; nums?: string; term: string; why?: string; story?: string;
  held: string[]; moves: VoiceMove[]; home?: boolean;
  /** a move into the chord shown: it lands on home when that chord is the key's home */
  landsHome?: boolean;
  /** there by use: the progressions of the library it is a link of */
  used?: Progression[];
  /** it is also one of the chord's own smoothest moves: that move's badge (ARCH D5, rule 3) */
  also?: string;
  /** a dominant's tritone resolving here: the row's diagram */
  tritone?: Tritone;
  /** the two chords spell a note they share two ways (B's D♯, E♭'s E♭): the row names no note as kept (RR2C5) */
  noKeeps?: true;
  /** nor any voice: the chords' letters do not line up (RR2C4) */
  noLine?: true;
}
export const otherOf = (c: TypedChord): Other => {
  const s = c.type?.sym;
  return { name: c.name, root: c.root, notes: c.notes, shape: c.shape, q: s !== undefined && (QUALITIES as string[]).includes(s) ? s as Quality : null };
};

// ---------------------------------------------------------------- the reading
export interface Job {
  inside: boolean; isHome: boolean;
  /** its numeral in the key as shown, and its core triad's; `numeral` is the one the moves are read from, shown or not */
  num: string; core: string; numeral: string;
  /** tonic, subdominant or dominant: only for a chord of the key */
  fn: string;
  /** the key's role line (Intermediate up) */
  role?: { role: string; line: string };
  /** why a chord from outside is here */
  why: Reading[];
  /** a minor key's dominants (decision 4): V's leading tone; v's and VII's lack of one */
  note?: string;
}
export interface ChordReading {
  job: Job | null;
  goes: MoveData[]; leads: MoveData[];
  /** P, R, L for a triad on the map; the half-step moves in common use; the rare ones (Advanced) */
  smooth: MoveData[]; steps: MoveData[]; rare: MoveData[];
  chroma: MoveData[]; subs: MoveData[];
  /** the same root as other chord types */
  colors: TypedChord[];
}
const NOTHING: ChordReading = { job: null, goes: [], leads: [], smooth: [], steps: [], rare: [], chroma: [], subs: [], colors: [] };

/** A minor key's three dominants, one way on the map, in the panel and on the neck (decision 4). V takes the raised 7th,
 *  the leading tone (harmonic minor), a half step under the tonic: the strong pull home. v and VII have none: a weak,
 *  modal pull home; VII is also V of III. Each line only where the chord has (or lacks) the note it speaks of. */
function minorDominant(c: TypedChord, key: Key, core: string) {
  if (key.kind !== 'm' || key.mode) return undefined;
  const lt = spellUp(key.tonic, 6, 11), hasLt = c.notes.some(n => pcOf(n) === pcOf(lt));
  if (core === 'V' && hasLt) return `Uses the raised 7th, ${lt}: the leading tone, a half step under ${key.tonic}.`;
  if ((core === 'v' || core === 'VII') && !hasLt) return 'No leading tone: a weak, modal pull home.'
    + (core === 'VII' ? ` It is also V of III (${c.root} → ${spellUp(key.tonic, 2, 3)}).` : '');
  return undefined;
}

/** a sus chord with a ♭7 on the key's 5th degree (G7sus4, G9sus4, and F/G or Dm7/G read as it, in C) is the dominant
 *  with its 3rd, the leading tone, held up by the 4th: it pulls home more softly, straight to I or through the chord
 *  with its 3rd (G9sus4 → G9 → C). On any other root no function is claimed (B♭/C in C is no dominant): decision 32 */
function susDominant(c: TypedChord, key: Key) {
  if (key.mode || !has(c, '4') || !has(c, '♭7') || has(c, '3') || has(c, '♭3') || mod(pcOf(c.root) - pcOf(key.tonic), 12) !== 7) return undefined;
  const home = pretty(key.tonic) + key.kind, with3 = c.root + (has(c, '13') ? '13' : has(c, '9') ? '9' : '7');
  return `The dominant without its leading tone: a softer pull home, to ${home} directly or with its 3rd first (${c.name} → ${with3} → ${home}).`;
}

/** the chord's job in the home key: its numeral, function, role, and why a chord from outside is there; null for notes
 *  the app cannot name */
/** a chord typed under the other name of the key's own notes (C♯ in D♭ major, G♭ in F♯, Fdim in F♯): the same
 *  chord spelled as the key spells it (D♭, F♯, E♯dim), so it is read as the key's chord it is, not by its letters as
 *  a chord from outside (R7D4). Null where the chord is spelled as the key spells it, or its notes are not the key's */
export function keySpelling(c: TypedChord, key: ChordCtx['key'], lv: Level = 'advanced'): TypedChord | null {
  if (c.foreignBass || inKey(key, c.notes)) return null;
  const steps = key.mode ? scaleOf(key) : key.kind ? [0, 2, 3, 5, 7, 8, 10, 9, 11] : [0, 2, 4, 5, 7, 9, 11], deg = key.kind && !key.mode ? [0, 1, 2, 3, 4, 5, 6, 5, 6] : [0, 1, 2, 3, 4, 5, 6];
  const scale = steps.map((f, i) => pretty(spellUp(key.tonic, deg[i], f)));
  const as = (n: string) => scale.find(x => pcOf(x) === pcOf(n));
  const root = as(c.root), [sym, bass] = c.name.slice(c.root.length).split('/');
  if (root && (!bass || as(bass))) {
    const k = chordOf(root + sym + (bass ? '/' + as(bass) : ''));
    if (k && inKey(key, k.notes) && k.notes.every((n, i) => pcOf(n) === pcOf(c.notes[i]))) return k;
  }
  // (Beginner keeps the name players write, B, one name a chord as the map draws it; from Intermediate the degree's
  // letter, C♭, with its numeral: RR2D3)
  return lv === 'beginner' ? null : onDegree(c, key);
}
/** the root a chord the key numbers takes on its degree's letter (C♭ for ♭VII of D♭), where that differs from its
 *  name and spells the chord with no double sharp or flat; undefined otherwise */
export function degreeName(c: { name: string; root: string }, key: ChordCtx['key']): string | undefined {
  const t = chordOf(c.name);
  if (!t) return undefined;
  const num = numeralFor(key, t), m = num.match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)/);
  if (!m) return undefined;
  const d = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(m[2].toUpperCase());
  const root = pretty(spellUp(key.tonic, d, mod(pcOf(c.root) - pcOf(key.tonic), 12)));
  // (not a °7 or +, named by what it leads to, G♯°7 beside E7; nor on E♯ or B♯, the sharp side's leading-tone chords)
  if (DOUBLE.test(root) || /^(E♯|B♯)$/.test(root) || /^(°7|dim7|\+|aug)/.test(c.name.slice(c.root.length))) return undefined;
  const k = chordOf(root + c.name.slice(c.root.length).split('/')[0]);
  return k && !k.notes.some(n => DOUBLE.test(n)) ? root : undefined;
}
/** A chord from outside the key typed under the name players write, where the key numbers it on another letter:
 *  B in E♭ major is ♭VI, written C♭ (C♭ E♭ G♭); G♯ in C is ♭VI, A♭; E in E♭ is ♭II, F♭. Read as the key writes it,
 *  every note, numeral and line is then spelled from the degree (RR2D3, RR2D8). Not where that spelling takes a
 *  double sharp or flat (the Neapolitan of A♭ is B𝄫, no root players write: SPELL-2) */
function onDegree(c: TypedChord, key: ChordCtx['key']): TypedChord | null {
  const root = c.unnamed ? undefined : degreeName(c, key);
  if (!root || root[0] === c.root[0]) return null;
  const [sym, bass] = c.name.slice(c.root.length).split('/');
  const k = chordOf(root + sym + (bass ? '/' + pretty(spellUp(root, mod('CDEFGAB'.indexOf(bass[0]) - 'CDEFGAB'.indexOf(c.root[0]), 7), mod(pcOf(bass) - pcOf(c.root), 12))) : ''));
  return k && !k.notes.some(n => /𝄪|𝄫|♯♯|♭♭/.test(n)) && k.notes.length === c.notes.length && k.notes.every((n, i) => pcOf(n) === pcOf(c.notes[i])) ? k : null;
}
export function jobIn(c: TypedChord, ctx: ChordCtx, lv: Level): Job | null {
  if (saysLess(c)) return null;
  const { key } = ctx, inside = inKey(key, c.notes);
  // a bass outside the chord (G7/C♯) is not the plain chord the numerals, roles and cadences are written for: it gets
  // whether its notes lie in the key, and the moves of its own notes, only
  if (c.foreignBass) return { inside, isHome: false, num: '', numeral: '', core: '', fn: '', why: [] };
  const fq = familyQ(c), cq = coreQ(c), num = numeralFor(key, c), core = numeralOf(key, c.root, cq);
  const known = knownKind(c), tq = triadQ(c), dom7 = has(c, '3') && has(c, '♭7');
  // home is the tonic triad, with or without color: not a sus, an augmented chord or a dominant 7th on its root (finding RA9)
  // (by its core triad: Am7, Am6 and Am9 are home in A minor, as Cmaj7 is in C major: RSA19)
  const isHome = same(c, cq, { root: key.tonic }, key.kind) && !c.bass && tq !== null && !dom7, fn = inside && tq !== null && !key.mode ? functionOf(core) : '';
  // a role only where its premises hold (requirement SAY-3): the chord is a kind the panel knows and holds the triad
  // the role is read from, and a secondary dominant has no major 7th
  const why: Reading[] = known && tq !== null && !key.mode && (!inside || (ctx.row && !ctx.row.home && !ctx.row.key))
    ? outsideReadings(key, ctx.triad ?? bareTriad(c.root, tq), !!ctx.row?.group.includes('near'), ctx.row?.td12 ?? 99, ctx.homeName)
      .filter(w => !(w.head.startsWith('V of') && has(c, '7')))
      // (a dominant 7th is not a Neapolitan, a Picardy third, a borrowed ♭III or ♭VI, or a minor key's v: D♭7 in C is a
      // tritone substitute, A7 in A minor V7/iv, A♭7 in C holds G♭, which C minor lacks; a major 7th is no dominant:
      // finding RA8)
      .filter(w => !(dom7 && TRIAD_ONLY.test(w.head)) && !(has(c, '7') && /^(Neapolitan|The minor key’s dominant)/.test(w.head)))
      .filter(w => readingHolds(key, w.head, c.notes)) : [];
  const r = inside && atLeast(lv, 'intermediate') && known && !key.mode ? roleIn(key, core) : undefined;
  // a °7 spelled outside the key that holds the notes of the key's leading-tone 7th (B°7 = G♯°7 in A minor): its
  // spelling is outside, its sound is the key's own, and the panel says so (RA15)
  const ltc = spellUp(key.tonic, 6, 11), ltn = chordNotes(ltc, '°7'), same7 = !key.mode && isDim7(c) && !inside && pcOf(c.root) !== pcOf(ltc)
    && c.notes.every(n => ltn.some(x => pcOf(x) === pcOf(n)));
  const own = modeNote(key), shows = key.mode && inside && c.notes.some(n => pcOf(n) === pcOf(own));
  const note = shows ? `Holds the ${MODE[key.mode!].own[2]}, ${pretty(own)}: the note that makes the mode ${modeLabel(key.mode!)}.` : same7 ? `Spelled from ${c.root}, these are the notes of the key’s leading-tone 7th, ${pretty(ltc)}°7 (${ltn.map(pretty).join(' ')})${key.kind ? '' : ', borrowed from the parallel minor'}: it leads home as that chord does.`
    : susDominant(c, key) ?? (known ? minorDominant(c, key, core) : undefined);
  // (shown in the one count; core stays the classical address the tables use: decision 26)
  const sh = (t: string) => shownNumeral(t, key);
  // (a numeral only where the name is spelled on its degree, and ♭iii, ♭vi at Advanced: RR2D8, RR2D9)
  const numShown = onLetter(num, c, key) && (atLeast(lv, 'advanced') || !advancedOnly(num, key)) ? num : '';
  return { inside, isHome, num: sh(numShown), numeral: sh(num), core, fn, why: why.map(w => ({ ...w, head: sh(w.head), why: sh(w.why) })),
    ...(r?.role && r.line && !isHome ? { role: { role: r.role, line: sh(r.line) } } : {}), ...(note ? { note: sh(note) } : {}) };
}

/** the key's own leading-tone 7th under another spelling: B°7 (B D F A♭) in A minor is G♯°7, the same four frets, so it is
 *  a chord of the key, not one from outside (a minor key's; a major key's is borrowed). Its name in the key, or '' */
export function asLeadingTone7(c: TypedChord, key: Key): string {
  const lt = spellUp(key.tonic, 6, 11), own = chordNotes(lt, '°7').map(pcOf);
  return key.kind === 'm' && !key.mode && isDim7(c) && !c.foreignBass && c.notes.every(n => own.includes(pcOf(n))) ? `${pretty(lt)}°7` : '';
}
/** why a chord from outside the key is there, in a word or two (THEORY-15), from the panel's own readings: borrowed
 *  (from the parallel key or its modes), the dominant or the leading-tone chord of a chord of the key, a tritone
 *  substitute, the Neapolitan, the blues' IV7, or outside where none holds. '' for a chord of the key, for home with a
 *  color, and for the key's own V or I with an altered 5th or 9th (G+, G7♭9), which its numeral says */
export function outsideWord(c: TypedChord, j: Job | null, key: Key): string {
  if (!j || j.inside || j.isHome || asLeadingTone7(c, key)) return '';
  const heads = j.why.map(w => w.head), at = mod(pcOf(c.root) - pcOf(key.tonic), 12), dom7 = has(c, '3') && has(c, '♭7'), tq = triadQ(c);
  const ns = c.notes.map(pcOf), all = (st: number[]) => ns.every(p => st.some(x => (pcOf(key.tonic) + x) % 12 === p)), aug = has(c, '3') && has(c, '♯5');
  if (at === 7 && has(c, '3') && (dom7 || aug) || at === 0 && aug && !dom7) return '';
  if (heads.includes('Neapolitan')) return 'Neapolitan';
  if (heads.some(h => /^(Parallel minor|Borrowed|Minor iv|Mixolydian v|Picardy third|Dorian IV)/.test(h))) return 'borrowed';
  const own = (root: string) => (['', 'm'] as const).find(q => inKey(key, chordNotes(root, q), true));
  const V = (root: string) => key.kind === 'm' && !key.mode && mod(pcOf(root) - pcOf(key.tonic), 12) === 7;
  const called = (root: string) => pretty(root) + (V(root) ? '' : own(root) ?? '');
  if (heads.some(h => h.startsWith('V of '))) return `dominant of ${called(spellUp(c.root, 3, 5))}`;
  // (with a mode as home: a dominant of one of its chords, a leading-tone chord into one, or outside)
  if (key.mode) { const down = spellUp(c.root, 3, 5), up = spellUp(c.root, 1, 1);
    if (tq === '' && !has(c, '7') && own(down) !== undefined) return `dominant of ${called(down)}`;
    return has(c, '♭3') && has(c, '♭5') && !/𝄪|𝄫|♯♯|♭♭/.test(up) && own(up) !== undefined ? `leading-tone chord of ${called(up)}` : 'outside'; }
  if (!key.kind && at === 5 && dom7) return 'from the blues';
  // a dominant 7th a half step above a chord of the key, by its frets (F♯7 is G♭7): the substitute of that chord's own dominant
  const steps = scaleOf(key), down = steps.findIndex(x => x === mod(at - 1, 12));
  if (dom7 && down >= 0) { const to = spellUp(key.tonic, down, steps[down]); if (own(to) !== undefined) return `tritone substitute, to ${called(to)}`; }
  // borrowed: a minor or diminished chord whose notes the parallel minor has (iiø7, B°7 in C); in a minor key, any chord of
  // the parallel major or of Dorian (Bm7, F♯ø7 in A minor); ♭II with a major 7th, of the parallel Phrygian
  const NAT = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], PHR = [0, 1, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
  const lead = spellUp(c.root, 1, 1);      // the note a leading tone rises to: the next letter, so E♭°7, which falls to D, is none
  const leads = has(c, '♭3') && has(c, '♭5') && !/𝄪|𝄫|♯♯|♭♭/.test(lead) && at !== 11 && own(lead) !== undefined;
  if (key.kind ? all(DOR) || all(MAJ) : (tq === 'm' || has(c, '♭5') && has(c, '♭3')) && all(NAT)) return 'borrowed';
  if (leads) return `leading-tone chord of ${called(lead)}`;
  if (!key.kind && has(c, '♭3') && has(c, '♭5') && all(HAR) || at === 1 && has(c, '7') && has(c, '3') && all(PHR)) return 'borrowed';
  return 'outside';
}
/** the readings written for a triad alone (RA8) */
const TRIAD_ONLY = /^(Neapolitan|Picardy third|Borrowed ♭III|Borrowed ♭VI|The minor key’s dominant|Parallel minor|Mixolydian v)$/;
/** a diminished 7th (1 ♭3 ♭5 𝄫7) */
const isDim7 = (c: TypedChord) => has(c, '♭3') && has(c, '♭5') && (has(c, '𝄫7') || has(c, '6')) && c.notes.length === 4;
/** Where a diminished 7th leads. Its four notes lie a minor 3rd apart, so each can be a leading tone: it is vii°7 of
 *  every chord whose root is a half step above one of its notes (C♯°7 = E°7 = G°7 = B♭°7 leads to D, F, A♭ and B).
 *  Its targets are the key's major and minor triads (a minor key's V too) on those roots, in the key's order, the
 *  typed root's own target first; each row names the spelling that leads there, from its leading tone. A diminished
 *  triad is never a target, and the common-tone diminished is left out (say less). */
export function dim7Targets(c: TypedChord, key: Key): MoveData[] {
  const tonic = keyChords(key)[0], first = (pcOf(c.root) + 1) % 12;
  const ts = keyChords(key).filter(y => (y.q === '' || y.q === 'm') && c.notes.some(n => (pcOf(n) + 1) % 12 === pcOf(y.root)));
  // the key's home first where it is a target (B°7 in A minor is A minor's vii°7 respelled: to Am before C; RA15), then
  // the typed root's own target
  const isHome = (y: { root: string; q: string }) => pcOf(y.root) === pcOf(tonic.root) && y.q === tonic.q;
  ts.sort((a, b) => +isHome(b) - +isHome(a) || +(pcOf(b.root) === first) - +(pcOf(a.root) === first));
  return ts.flatMap(y => {
    const yc = chordOf(y.root + y.q), as = chordOf(spellUp(y.root, 6, 11) + '°7');
    if (!yc || !as) return [];
    const home = same(y, y.q, tonic, tonic.q), tn = numeralOf(key, y.root, y.q);
    return [{ dir: 'out' as const, other: otherOf(yc), nums: home ? `vii°7 → ${tn}` : tn ? `vii°7/${tn} → ${tn}` : '', term: 'Leading-tone diminished 7th',
      why: `As ${as.name} (${as.notes.join(' ')}): its ${pretty(as.root)}, the leading tone, rises a half step to ${y.root}, and the other notes step onto ${yc.name}.`,
      ...voiceMoves(c.notes, yc.notes), home }];
  });
}

/** everything the chord panel claims about chord c in the home key, at level lv. "Where it goes" and "What leads here" are
 *  one relation read from either end (ARCH D5, THEORY-11): what the chord's own reading finds, what the other chord's
 *  reading finds of this one, and the links of the progressions in use, under one name */
export function readIn(c: TypedChord, ctx: ChordCtx, lv: Level): ChordReading {
  const own = readRaw(c, ctx, lv);
  if (!own.job || c.foreignBass) return own.finish(own.goes, own.leads);
  const me = pid(c), t = relation(ctx.key, lv), goes = [...own.goes], leads = [...own.leads];
  const at = (l: Raw[], o: { name: string; root: string }) => l.find(m => pid(m.other) === pid(o));
  // (a chord and its own 7th are one way to go: G stands for G7 beside it, unless a progression in use has just that chord)
  const lib = libraryLinks(ctx.key, lv), fams = (l: Raw[]) => new Set(l.map(m => family(m.other, ctx.key))), gf = fams(goes), lf = fams(leads);
  const news = (f: Set<string>, k: string, e: Link) => { const ok = !f.has(k) || (!isDim7(e.from) && !!e.used && (pid(e.from) === me || pid(e.to) === me)); f.add(k); return ok; };
  // (a progression's change is the chord's whether the chart writes its 7th or not: Fm7 → B♭7 is Fm's too)
  const mf = family(otherOf(c), ctx.key), mine = (x: TypedChord, f: string, e: Link) => pid(x) === me || (!!e.used && !isDim7(x) && f === mf && e.ff !== e.tf);
  // (a change of exactly these chords names the row, before one of their 7ths)
  const plain = c.notes.length === 3 && triadQ(c) !== null, exact = t.filter(e => pid(e.from) === me || pid(e.to) === me), kin = t.filter(e => e.used && e.ff !== e.tf && (e.ff === mf || e.tf === mf) && !exact.includes(e))
    // (said by its use: the names of triads' moves are the triads' own; and a 7th from outside the key is its own chord, Gmaj7 in C)
    .filter(e => (plain || ofKey(ctx.key, c.notes)) && [e.from, e.to].every(x => /^(m|°|7|maj7|m7|ø7|m7♭5)?$/.test(x.name.slice(x.root.length)))).map((e): Link => ({ ...e, say: byUse(lib.get(`${pid(e.from)}>${pid(e.to)}`)![0]), weak: true }));
  const usedIn = (e: Link) => { const u = lib.get(`${pid(e.from)}>${pid(e.to)}`); return u ? { used: u } : {}; };
  for (const e of [...exact, ...kin]) {
    const g0 = e.named && pid(e.from) === me ? at(goes, e.to) : undefined;
    if (g0) Object.assign(g0, { term: e.say.term, why: e.say.why, story: undefined });
    if (mine(e.from, e.ff, e) && !at(goes, e.to) && news(gf, e.tf, e)) goes.push({ ...facts(c, e.to), dir: 'out', other: otherOf(e.to), ...e.say, nums: numsOf(ctx.key, c, e.to), home: isHomeChord(e.to, ctx.key), rank: 200 + e.at, ...usedIn(e) });
    if (mine(e.to, e.tf, e)) {
      const l = at(leads, e.from);
      if (l) { if (e.say.term !== l.term && (!e.weak || e.named || /^on the way/.test(l.term))) Object.assign(l, { term: e.say.term, why: e.say.why, story: e.say.story }); }
      else if (news(lf, e.ff, e)) leads.push({ ...facts(e.from, c), dir: 'in', other: otherOf(e.from), ...e.say, nums: numsOf(ctx.key, e.from, c), landsHome: own.job.isHome, rank: 200 + e.at, ...usedIn(e) });
    }
  }
  // (each row knows the progressions it is a link of)
  for (const m of goes) { const u = lib.get(`${me}>${pid(m.other)}`); if (u) m.used = u; }
  for (const m of leads) { const u = lib.get(`${pid(m.other)}>${me}`); if (u) m.used = u; }
  const smooth = own.finish([], []);
  for (const m of [...goes, ...leads]) if (m.dir === 'out') { const s = [...smooth.smooth, ...smooth.steps].find(x => pid(x.other) === pid(m.other)); if (s?.badge) m.also = s.badge; }
  const tier = (m: Raw, i: number) => ({ m, i, t: tierOf(m, c, ctx.key, own.job!.inside || own.job!.isHome) });
  const order = (l: Raw[]) => l.map(tier).sort((a, b) => a.t - b.t || a.i - b.i).map(x => x.m);
  // (Beginner's lists leave out, from both ends, what only surprises from outside the key, and altered triads: they come with
  // the next level, D5 rule 10)
  const early = (m: Raw) => { const from = m.dir === 'in' ? m.other : c, alt = (o: { name: string }) => /\+$/.test(o.name);
    return lv !== 'beginner' || alt(c) || !alt(m.other) && (ofKey(ctx.key, from.notes) || !/^(Deceptive resolution|Leading-tone 7th)/.test(m.term)); };
  const g = goes.filter(early), l = leads.filter(early);
  return own.finish(own.job.inside || own.job.isHome ? order(g) : g, order(l));
}
type Raw = MoveData & { rank?: number };
const pid = (o: { name: string; root: string }) => `${pcOf(o.root)}|${o.name.slice(o.root.length).replace(/^m7♭5$/, 'ø7')}`;
/** the notes are the key's own, by pitch, a minor key's raised 7th among them */
const ofKey = (key: Key, notes: string[]) => { const own = (key.mode ? scaleOf(key) : key.kind ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).map(s => mod(pcOf(key.tonic) + s, 12)); return notes.every(n => own.includes(pcOf(n))); };
/** a chord and its own 7th, as one: the root and the triad; a dominant 7th from outside the key stands apart (C7 in C) */
export const family = (o: Pick<Other, 'name' | 'root' | 'notes'>, key: Key) => { const x = chordOf(o.name), q = x ? coreQ(x) : '';
  // (by pitch: B♭7 is D♯ minor's own V7, A♯7, under the name players write)
  const alone = !x || triadQ(x) === null || isDim7(x) || (has(x, '3') && has(x, '♭7') && !ofKey(key, x.notes));
  return `${pcOf(o.root)}|${alone ? o.name.slice(o.root.length) : q}`; };
const facts = (a: TypedChord, b: TypedChord) => voiceMoves(a.notes, b.notes);
const isHomeChord = (x: TypedChord, key: Key) => pcOf(x.root) === pcOf(key.tonic) && x.type?.sym === key.kind;
const numsOf = (key: Key, a: TypedChord, b: TypedChord) => `${numeralFor(key, a)} → ${numeralFor(key, b)}`;
/** the order of a list (ARCH D5, rule 7), in tiers: the key's own V7 into home, and a dominant 7th that is in the key; the
 *  key's other chords; from outside it, the dominants of its chords and borrowed ones; a tritone substitute */
function tierOf(m: Raw, c: TypedChord, key: Key, inside: boolean): number {
  const from = m.dir === 'in' ? m.other : c, to = m.dir === 'in' ? c : m.other, o = m.other;
  const own = ofKey(key, o.notes), dom = has7(from) && mod(pcOf(from.root) - pcOf(to.root), 12) === 7;
  if (/^Tritone substitute/.test(m.term)) return 4;
  // (a mode's cadence onto its home)
  if (key.mode && own && /cadence/i.test(m.term) && pcOf(to.root) === pcOf(key.tonic)) return 0;
  if (dom && (inside ? own : true)) return 0;
  // (among the key's own: a move with a name of its own, one in use in a progression or a cadence first; the way that surprises
  // after the one expected; then those known only from a progression; a diminished or an augmented triad, which players seldom choose, last.
  // Read off the whole library, so that a list keeps its order from level to level, F120)
  if (own) return 1 + (/^in /.test(m.term) ? 0.5 : inUse(key).has(`${pid(from)}>${pid(to)}`) || /^To the dominant/.test(m.term) ? 0 : 0.2) + (/^Deceptive/.test(m.term) ? 0.2 : 0) + (/[°+]$/.test(o.name) ? 0.6 : 0);
  return m.dir === 'out' && !inside ? 2 : 3;
}
/** the changes of every progression and cadence of the key, at any level: a chord and its 7th alike */
const IN_USE = new Map<string, Set<string>>();
function inUse(key: Key): Set<string> {
  const k = `${key.tonic}${key.kind}${key.mode ?? ''}`; let u = IN_USE.get(k);
  if (!u) { IN_USE.set(k, u = new Set());
    for (const x of [...progressionsOf(modeOf(key), 'advanced').flatMap(links), ...cadencesOf(modeOf(key), 'advanced').flatMap(c => { const n = numerals(c); return n.slice(1).map((b, i) => [n[i], b] as [string, string]); })])
      { const [a, b] = x.map(n => pid(chordAt(key.tonic, n))); for (const f of [a, a.replace(/\|7$/, '|')]) for (const t of [b, b.replace(/\|7$/, '|')]) u.add(`${f}>${t}`); } }
  return u;
}
const has7 = (o: { name: string; root: string }) => /^(7|9|13|7♭9)$/.test(o.name.slice(o.root.length));
/** the links of the progressions in use in the key, at the level: "from>to" → the progressions */
const LIB = new Map<string, Map<string, Progression[]>>();
export function libraryLinks(key: Key, lv: Level): Map<string, Progression[]> {
  const k = `${key.tonic}${key.kind}${key.mode ?? ''}${lv}`;
  let m = LIB.get(k);
  if (!m) { LIB.set(k, m = new Map());
    for (const pr of progressionsOf(modeOf(key), lv)) for (const [a, b] of links(pr)) {
      const id = `${pid(chordAt(key.tonic, a))}>${pid(chordAt(key.tonic, b))}`; m.set(id, [...(m.get(id) ?? []), pr]); } }
  return m;
}
/** every move between the chords a key's lists draw on, each once: the readings of each chord's own "where it goes" and
 *  "what leads here", and the library's links */
interface Link { from: TypedChord; to: TypedChord; say: { term: string; why?: string; story?: string }; at: number;
  /** said from the arriving chord's own reading, or by use: it renames nothing */
  weak?: true;
  /** a mode's cadence: its name stands over the root motion's */
  named?: true;
  /** a change of a progression in use; and the two chords' families */
  used?: true; ff: string; tf: string }
const byUse = (pr: Progression) => ({ term: `in ${titleOf(pr)}`, why: `${pr.name ? `${pr.name}. ` : ''}${pr.about}` });
const REL = new Map<string, Link[]>();
function relation(key: Key, lv: Level): Link[] {
  const k = `${key.tonic}${key.kind}${key.mode ?? ''}${lv}`, had = REL.get(k);
  if (had) return had;
  const pool = new Map<string, TypedChord>(), add = (x: TypedChord | null) => { if (x && !pool.has(pid(x))) pool.set(pid(x), x); };
  for (const y of keyChords(key)) { add(chordOf(y.root + y.q)); if (y.q !== '°') { add(chordOf(spellUp(y.root, 4, 7) + '7')); if (lv !== 'beginner') add(chordOf(spellUp(y.root, 6, 11) + '°7')); } }
  if (lv !== 'beginner' && !key.mode) add(chordAt(key.tonic, '♭II')); if (key.kind && !key.mode) add(chordAt(key.tonic, '♭III+'));
  if (key.mode) for (const y of keyChords(key)) add(chordOf(y.root + (y.q === '°' ? 'ø7' : y.q === 'm' ? 'm7' : inKey(key, chordNotes(y.root, '7')) ? '7' : 'maj7')));
  else for (const x of SEVENTHS[key.kind]) add(degreeChord(key, x));
  if (!key.mode) for (const e of EVERYDAY[key.kind]) for (const x of [e.from, e.to]) add(degreeChord(key, x));
  const lib = progressionsOf(modeOf(key), lv);
  // (a mode's cadences: its ways home, named, before its progressions' changes)
  const cads = key.mode ? cadencesOf(key.mode, lv) : [];
  for (const pr of lib) for (const [a, b] of links(pr)) { add(chordAt(key.tonic, a)); add(chordAt(key.tonic, b)); }
  const ctx: ChordCtx = { key, keyName: '', homeName: '', triad: null, row: null }, out = new Map<string, Omit<Link, 'ff' | 'tf'>>();
  const put = (from: TypedChord, to: TypedChord, say: Link['say'], weak?: true) => { const id = `${pid(from)}>${pid(to)}`; if (!out.has(id)) out.set(id, { from, to, say, at: out.size, ...(weak ? { weak } : {}) }); };
  const said = (m: Raw) => ({ term: m.term, why: m.why, story: m.story });
  const raw = [...pool.values()].map(x => ({ x, r: readRaw(x, ctx, lv) }));
  const ch = (m: Raw) => pool.get(pid(m.other)) ?? chordOf(m.other.name);
  for (const cd of cads) { const n = numerals(cd), x = chordAt(key.tonic, n[0]), y = chordAt(key.tonic, n[1]);
    out.set(`${pid(x)}>${pid(y)}`, { from: x, to: y, say: { term: cd.name, why: cd.about }, at: 0, named: true }); }
  for (const { x, r } of raw) for (const m of r.goes) { const y = ch(m); if (y) put(x, y, said(m)); }
  for (const { x, r } of raw) for (const m of r.leads) { const y = ch(m); if (y) put(y, x, said(m), true); }
  for (const pr of lib) for (const [a, b] of links(pr)) { const x = chordAt(key.tonic, a), y = chordAt(key.tonic, b);
    put(x, y, byUse(pr), true); }
  const lk = libraryLinks(key, lv), fam = new Map<string, string>(), fm = (x: TypedChord) => { let f = fam.get(x.name); if (f === undefined) fam.set(x.name, f = family(otherOf(x), key)); return f; };
  const l = [...out.values()].map((e): Link => ({ ...e, ff: fm(e.from), tf: fm(e.to), ...(lk.has(`${pid(e.from)}>${pid(e.to)}`) ? { used: true as const } : {}) }));
  REL.set(k, l);
  return l;
}
/** a chord on a degree of the key; as players write it where the letter would take a double sharp or flat (D in D♭, not E𝄫) */
const degreeChord = (key: Key, [d, f, q]: [number, number, string]) => { const r = spellUp(key.tonic, d, f); return chordOf((DOUBLE.test(r) ? plainName(r) : r) + q); };
/** the 7th chords on a key's own degrees */
const SEVENTHS: Record<'' | 'm', [number, number, string][]> = {
  '': [[0, 0, 'maj7'], [1, 2, 'm7'], [2, 4, 'm7'], [3, 5, 'maj7'], [4, 7, '7'], [5, 9, 'm7'], [6, 11, 'ø7']],
  m: [[0, 0, 'm7'], [1, 2, 'ø7'], [2, 3, 'maj7'], [3, 5, 'm7'], [4, 7, 'm7'], [4, 7, '7'], [5, 8, 'maj7'], [6, 10, '7'], [6, 11, '°7']],
};
interface RawReading { job: Job | null; goes: Raw[]; leads: Raw[]; finish: (goes: Raw[], leads: Raw[]) => ChordReading }
function readRaw(c: TypedChord, ctx: ChordCtx, lv: Level): RawReading {
  const job = jobIn(c, ctx, lv);
  if (!job) return { job, goes: [], leads: [], finish: () => NOTHING };
  const { key } = ctx, foreign = !!c.foreignBass;
  const fq = familyQ(c), cq = coreQ(c), { numeral: num, core, isHome } = job, tonic = { root: key.tonic };
  const beginner = lv === 'beginner', adv = atLeast(lv, 'advanced'), mid = atLeast(lv, 'intermediate');
  const known = knownKind(c) && !foreign, inside = job.inside, fn = job.fn;

  // A major chord with a major 7th on the key's 5th degree is no dominant (Gmaj7 in C: G B D F♯ has no tritone, and
  // F♯ is outside the key): it takes none of V's moves, neither a cadence onto home nor a run-up into it. G6 and
  // Gadd9, all notes in the key and no 7th, keep them (finding RSA2)
  const restingV = core === 'V' && has(c, '7');
  // ---- where it goes: the key's own moves out of it (the move tables read backward), then the chord's
  // resolutions, the one onto home first
  const goes: (MoveData & { rank: number })[] = [];
  // (a sus or augmented chord is not its triad: the key's moves out of the triad are not its moves, RA9)
  // (an outside chord with a color its family lacks, DmMaj7 in C, is not that family's chord: ii's moves are not its
  // own, and "the ii–V" would misname DmMaj7 → G, whose C♯ is a line rising to D: R7D15)
  // (a dominant 7th with tensions, G7♭9 or E13, is its V7 still: G B D F intact, it keeps V7's cadences, RR2D1)
  const asFamily = inside || isHome || chordNotes(c.root, fq).length === c.notes.length
    || (fq === '7' && !c.bass && chordNotes(c.root, '7').every(n => c.notes.some(x => x === n)));
  if (known && triadQ(c) !== null && !restingV && asFamily) for (const y of keyChords(key)) {
    const yt = bareTriad(y.root, y.q);
    for (const i of movesIn(key, yt)) if (same(i, i.quality, c, fq)) {
      const yc = chordOf(y.root + y.q);
      if (!yc || goes.some(g => g.other.name === yc.name)) continue;
      const to = numeralOf(key, y.root, y.q), at = GOES[key.kind][core]?.indexOf(to) ?? -1;
      goes.push({ dir: 'out', other: otherOf(yc), nums: `${num} → ${to}`, term: i.term, why: i.why, story: i.story,
        ...voiceMoves(c.notes, yc.notes), home: same(y, y.q, tonic, key.kind), rank: at >= 0 ? at : 20 + i.rank });
    }
  }
  // a major key's ♭VI, borrowed from the parallel minor: its three standard destinations, from Intermediate
  // (A♭ in C: to G, every voice down a half step; to B♭, the Aeolian cadence ♭VI–♭VII–I; home, C held)
  // (the plain triad only: A♭+, A♭sus4 and A♭maj7 do not move this way, finding RA10)
  if (mid && known && !key.kind && !key.mode && core === '♭VI' && triadQ(c) === '' && c.notes.length === 3) {
    // (the key's own letters for the notes it lands on and the tonic it holds, whatever the spelling typed)
    // (the moving voices named as the chord spells them, as its voice line does: C♯ for D♭ in A typed in D♭, RA20)
    const [b6, one, b3] = c.notes, t = key.tonic, [two, three, five, lt] = [[1, 2], [2, 4], [4, 7], [6, 11]].map(([l, f]) => spellUp(t, l, f));
    // (the tonic named by the key's letter only where the chord spells it so: A C♯ E in D♭ has C♯, RR2D3)
    const tonicNote = pretty(one) === pretty(t) ? `${one}, the tonic` : 'the tonic';
    const rows: [TypedChord | null, string, string, string][] = [
      [chordOf(five), 'V', 'Borrowed ♭VI to the dominant',
        `Every voice falls a half step: ${b6} to ${five}, ${one} to ${lt} (the leading tone), ${b3} to ${two}. A predominant borrowed from the parallel minor.`],
      [chordOf(spellUp(key.tonic, 6, 10)), '♭VII', 'Aeolian cadence (♭VI–♭VII–I)',
        `Both chords are borrowed from the parallel minor; ♭VII then steps up to I. The cadence of rock and film scores.`],
      [chordOf(t), 'I', 'Borrowed ♭VI home (chromatic mediant)',
        `Two major chords a major 3rd apart share one note, ${tonicNote}. ${b6} falls to ${five} and ${b3} rises to ${three}: the minor key’s colors turn back into the major’s.`]];
    rows.forEach(([yc, to, term, why], i) => { if (yc) goes.push({ dir: 'out', other: otherOf(yc), nums: `${num} → ${to}`, term, why,
      ...voiceMoves(c.notes, yc.notes), home: to === 'I', rank: i }); });
  }
  // (the tritone sub's own resolution, down a half step to a chord outside the key, is for Advanced)
  for (const r0 of foreign ? [] : resolutions(c, root => inKey(key, [root, spellUp(root, 2, 4), spellUp(root, 4, 7)]))) {
    // (a chord of the key is the key's by its sound: C♯m, as the map names it in E♭, goes to A♭, not to a G♯ outside: F254)
    const own = inKey(key, r0.chord.notes) ? null : keySpelling(r0.chord, key, 'beginner') ?? (key.mode ? null : keySpelling(r0.chord, { tonic: key.tonic, kind: key.kind ? '' : 'm' }, 'beginner')), r = own && !DOUBLE.test(own.notes.join()) ? { ...r0, chord: own } : r0;
    // (G7 read as ♭II7 of F♯ is not where G7 goes in C: only a substitute that lands in the key, D♭7 → C)
    if (r.term === 'Tritone substitute' && (!adv || !inKey(key, r.chord.notes))) continue;
    // (a ii°–V that points at a minor chord the key does not hold is not where it goes: C° → F in C would be the ii–V of
    // B♭ minor; B° → E points at Am, D° → G at home: RR2C7)
    if (r.term === 'Minor ii–V' && !keyChords(key).some(y => (y.q === 'm' || y.q === '') && pcOf(y.root) === mod(pcOf(c.root) - 2, 12))) continue;
    // a cadence that leaves the key (D♭ → G♭ read in C) only at Advanced; onto the tonic's root (V7 → i) at every level
    const leaves = !inKey(key, r.chord.notes) && pcOf(r.chord.root) !== pcOf(key.tonic);
    // (a mode's home is its own chord, not the major or minor one on the same root: G → Dm in D Dorian, never D)
    if (key.mode && pcOf(r.chord.root) === pcOf(key.tonic) && !inKey(key, r.chord.notes)) continue;
    // (but a dominant 7th's own resolution, down a 5th, is there in every key, whether or not the key holds the chord it
    // lands on: E♭7 → A♭ in C, D♭7 → G♭; at Beginner where it has no other way to go: THEORY-10)
    const ownPull = c.type?.sym === '7' && r.chord.name === r.chord.root && pcOf(r.chord.root) === mod(pcOf(c.root) + 5, 12)
      && !goes.some(g => pcOf(g.other.root) === pcOf(r.chord.root)) && (mid || !goes.some(g => g.home || !/^Tritone/.test(g.term)));
    if (!adv && leaves && !ownPull) continue;
    if (beginner && !inKey(key, r.chord.notes) && !ownPull) continue;      // G7 → Cm in C: the parallel minor is not for Beginner
    if (goes.some(g => pcOf(g.other.root) === pcOf(r.chord.root) && g.other.name.slice(g.other.root.length) === r.chord.name.slice(r.chord.root.length))) continue;
    // its name where the numerals hold in the key (G7 → C in C: V7 → I); else what holds in any key (C → G in
    // A minor is III → VII: up a 5th, no plagal cadence)
    // (a dominant 7th in any dress, G7♯5♯9, G7♭9/B, or a sus dominant, is the key's own where its root is: its way home is no secondary dominant's: F332, H4)
    const pulls = !foreign && (has(c, '♭7') && has(c, '3') || has(c, '4') && !has(c, '♭3'));
    const fromV = has(c, '3') && (has(c, '♭7') || has(c, '♯5')) && mod(pcOf(c.root) - pcOf(key.tonic), 12) === 7 && !inKey(key, c.notes);
    const holds = (asFamily || pulls) && !key.mode && holdsInKey(r, key.tonic, key.kind === 'm');   // (DmMaj7 → G is a root motion, not "the ii–V": R7D15)
    // a move out of the key is worth a row when it lands in the parallel key (C → Fm, E → A in A minor) or its
    // cadence holds; one named only by its root motion (C → D♭: up a half step) is not where the chord goes
    if (leaves && !ownPull && !holds && (key.mode || !inKey({ tonic: key.tonic, kind: key.kind ? '' : 'm' }, r.chord.notes))) continue;
    const to = numeralFor(key, r.chord), named = holds
      ? { term: key.kind === 'm' ? r.term.replace(' to ♭VI', '') : r.term, about: r.about }
      // (into a mode's home it is no secondary dominant either: home's own V7, which the mode has not got)
      : key.mode && fromV && pcOf(r.chord.root) === pcOf(key.tonic) ? { term: 'V7, from outside the mode', about: `${list(c.notes.filter(n => !inKey(key, [n])).map(pretty))} ${c.notes.filter(n => !inKey(key, [n])).length > 1 ? 'are' : 'is'} not in the mode: for a moment the music is in plain major or minor.` } : asMotion(c, r, !!to);
    const at = GOES[key.kind][core]?.indexOf(to.replace(/7$/, '')) ?? -1;
    goes.push({ dir: 'out', other: otherOf(r.chord), nums: `${num} → ${to}`, term: named.term, why: named.about,
      ...voiceMoves(c.notes, r.chord.notes), home: same(r.chord, familyQ(r.chord), tonic, key.kind),
      // (a suspension's first row is its own resolution, Csus4 → C: RA9)
      rank: named.term === 'Suspension' ? -1 : (at >= 0 && inKey(key, r.chord.notes) ? at : 50 + goes.length) + (leaves ? 100 : 0) });
  }
  // the two classical predominants with an altered note, where the chord is one: the Neapolitan (♭II) and the
  // German sixth (sounds as the dominant 7th on ♭6), both to V (Advanced)
  const V = chordOf(spellUp(key.tonic, 4, 7)), sharp4 = spellUp(key.tonic, 3, 6);
  // (at every level and first: ♭II → V is where the Neapolitan goes, R7C7)
  if (V && !key.mode && num === '♭II' && !goes.some(g => g.other.name === V.name)) goes.push({ dir: 'out', other: otherOf(V), nums: `${num} → V`, term: 'Neapolitan to dominant',
    why: `A predominant a half step above home, usually in first inversion: ${c.root[0] === spellUp(key.tonic, 1, 1)[0] ? `its ♭2 (${c.root}) falls to the leading tone (${V.notes[1]}) and its ♭6 to 5 (${V.root})`
      // (spelled off the ♭2's letter, A for B𝄫 in A♭, its notes are not named as the key's degrees: RR2D3)
      : `its root falls to the leading tone (${V.notes[1]}) and its 5th to the dominant (${V.root})`}. Dark and dramatic, mostly in minor keys.`,
    ...voiceMoves(c.notes, V.notes), rank: -1 });
  // (on ♭6 only, 8 half steps above the tonic: ♭VI7 in a major key, VI7 in a minor one. A7 in C, VI7 of a major key, is
  // V7/ii, and A–F♯ is a major 6th: finding RA1)
  if (adv && V && !key.mode && c.type?.sym === '7' && mod(pcOf(c.root) - pcOf(key.tonic), 12) === 8) {
    // spelled from ♭6 by letter (A♭ C E♭ F♯ in C; B𝄫 D♭ F♭ G in D♭, typed A7)
    const b6 = spellUp(key.tonic, 5, 8), ger = [b6, spellUp(b6, 2, 4), spellUp(b6, 4, 7), sharp4].map(pretty);
    // the same sound as the tritone sub of V7/V, which the resolutions list already: one row, both names
    const k = goes.findIndex(g => g.other.name === V.name);
    if (k >= 0) goes.splice(k, 1);
    goes.push({ dir: 'out', other: otherOf(V), nums: `Ger+6 → V`, term: 'German augmented 6th (= subV7/V)',
      why: `Heard as ${c.name}, but spelled ${ger.join(' ')}: the augmented 6th ${ger[0]}–${ger[3]} spreads outward by half steps onto the octave ${V.root}, the dominant. Classical harmony’s strongest approach to V; jazz hears the same chord as the tritone substitute of V7/V.`,
      ...voiceMoves(c.notes, V.notes), rank: -1 });
  }
  // ♭VII7 in a major key: the backdoor cadence, first (B♭7 → C: A♭ falls to G, F to E, B♭ rises to C; RA11)
  const I = chordOf(key.tonic);
  if (!key.kind && !key.mode && I && c.type?.sym === '7' && mod(pcOf(c.root) - pcOf(key.tonic), 12) === 10 && !foreign && known)
    goes.push({ dir: 'out', other: otherOf(I), nums: `${num} → I`, term: 'Backdoor cadence',
      why: `${c.name} comes from the parallel minor: its ${c.notes[3]} falls a half step to ${I.notes[2]} and its root rises a whole step to ${key.tonic}. Jazz's other way home besides V7 → I.`,
      ...voiceMoves(c.notes, I.notes), home: true, rank: -2 });
  // a minor key's Dorian IV returns to i, the i–IV vamp run backward (D → Am in A minor, A held; RA23)
  const i = chordOf(key.tonic + 'm');
  if (key.kind && !key.mode && i && mid && known && triadQ(c) === '' && c.notes.length === 3 && mod(pcOf(c.root) - pcOf(key.tonic), 12) === 5 && !foreign)
    goes.push({ dir: 'out', other: otherOf(i), nums: `${num} → i`, term: 'Dorian IV back to i',
      why: `The i–IV vamp of Dorian rock and soul, run back home: ${key.tonic} is held, and the raised 6th, ${c.notes[1]}, falls back to 5.`,
      ...voiceMoves(c.notes, i.notes), home: true, rank: -1 });
  // the everyday moves out of just this chord that the tables do not hold (F7 → C in C, Dm7 → E7 in A minor: PRAC1)
  const spelled = (x: [number, number, string]) => degreeChord(key, x);
  // (a dominant 7th with tensions, or over one of its own notes, is that dominant 7th: F9, C13, C7/E)
  const isChord = (x: TypedChord | null) => !!x && !foreign && pcOf(x.root) === pcOf(c.root)
    && (x.type?.sym === '7' ? fq === '7' && x.notes.every(n => c.notes.some(y => pcOf(y) === pcOf(n))) : !c.bass && x.type?.sym === c.type?.sym && x.notes.length === c.notes.length);
  const sameRow = (u: { name: string; root: string }, w: { name: string; root: string }) => pcOf(u.root) === pcOf(w.root) && u.name.slice(u.root.length) === w.name.slice(w.root.length);
  const everyday = known && !key.mode ? EVERYDAY[key.kind].filter(e => mid || !e.mid) : [];
  for (const e of everyday) if (isChord(spelled(e.from))) {
    const to = spelled(e.to), there = e.mid && to && goes.find(g => sameRow(g.other, to));
    if (there) Object.assign(there, { term: e.term, why: e.why });      // (one name from both ends: Gm7 → C7)
    if (to && !goes.some(g => sameRow(g.other, to))) goes.push({ dir: 'out', other: otherOf(to), nums: num ? `${num} → ${numeralFor(key, to)}` : '', term: e.term, why: e.why,
      ...voiceMoves(c.notes, to.notes), home: !e.to[0] && to.type?.sym === key.kind, rank: e.rank });
  }
  // (a tritone substitute is Advanced's, as where it leads in is; below, only the two every player meets, into home and
  // onto the V: F7 → Em in C is no place a Beginner's F7 goes)
  if (!adv) goes.splice(0, goes.length, ...goes.filter(g => !/^Tritone substitute/.test(g.term) || g.home
    || (pcOf(g.other.root) === mod(pcOf(key.tonic) + 7, 12) && g.other.q === '')));
  goes.sort((a, b) => a.rank - b.rank);
  // the key's own tonic before its parallel-mode one (G♯° in A minor: Am, then A; RA18)
  const hm = goes.findIndex(g => g.home), pm = goes.findIndex(g => !g.home && pcOf(g.other.root) === pcOf(key.tonic));
  if (hm > pm && pm >= 0) goes.splice(pm, 0, ...goes.splice(hm, 1));
  // an inverted V is no full close (F332, H6)
  if (c.bass && !foreign) for (const g of goes) if (/^Authentic cadence/.test(g.term)) { const to = chordOf(g.other.name); if (to) Object.assign(g, { term: 'Authentic cadence, imperfect', why: imperfect(c, to), story: undefined }); }
  // a diminished 7th: read by where its notes lead, in place of the rows above (which read it from its root alone)
  if (isDim7(c) && !foreign) goes.splice(0, goes.length, ...dim7Targets(c, key).map(m => ({ ...m, rank: 0 })));

  // ---- what leads here: the key's ranked moves into its core triad, to this chord's own notes
  const v7 = chordNotes(spellUp(c.root, 4, 7), '7'), tt: Tritone = { lt: v7[1], sev: v7[3], root: c.root, third: chordNotes(c.root, cq)[1], to3rd: cq === 'm' ? 3 : 4 };
  // (a diminished 7th the key does not hold, B°7 with A♭ in A minor, is not its triad's job, ii°, the predominant: it is
  // read by where its notes lead, and nothing is read into it: finding RA6)
  // (a sus or augmented chord is not its triad, and no cadence closes on a dominant 7th: V7 → I7 is no authentic
  // cadence, RA9)
  const dom7 = has(c, '3') && has(c, '♭7');
  // (a relation between two triads is not one into a 7th chord: Am → Fmaj7 is no leading-tone exchange, A♭7 in C holds
  // a G♭ that C minor lacks, so "both from the parallel minor" and the borrowed ♭VI are the triad's: RR2D15)
  const plainTriad = c.notes.length === 3 && triadQ(c) !== null;
  const triadOnly = (t: string) => !plainTriad && (/^Leading-tone exchange/.test(t) || (!inside && /^(Borrowed|relative step|Down a (whole|half) step|Modal mixture|Up a whole step to ♭VII)/.test(t)));
  // (a dominant 7th from outside the key is on its way to the chord a 5th below: the triad's sentences are not its own,
  // Am → C7 is no "same seven notes"; what is true is where it leads: PRAC1, ARCH D5 rule 5)
  const onward = dom7 && !inside && !isHome ? keyChords(key).find(y => (y.q === '' || y.q === 'm') && pcOf(y.root) === mod(pcOf(c.root) + 5, 12)) : undefined;
  const fits = (i: ReturnType<typeof movesIn>[number]) => {
    if (!dom7 || inside || i.quality === '7') return i;
    // (nor a triad's step into the plain chord: Em → F, B° → C say nothing of F7 and C7)
    if (i.quality === '°' || (i.quality === 'm' && !onward)) return null;
    if ((onward && pcOf(i.root) === pcOf(onward.root)) || (/^Up a (5th|half step)$/.test(i.term) && i.quality === 'm')) return null;   // (F → C7 → F says nothing)
    return onward ? { ...i, term: `on the way to ${onward.root}${onward.q}`, why: `${c.name} is the dominant 7th of ${onward.root}${onward.q}.`, story: undefined } : i;
  };
  const leads: MoveData[] = !known || triadQ(c) === null || restingV || (isDim7(c) && !inKey(key, c.notes)) ? [] : movesIn(key, bareTriad(c.root, cq))
    .filter(i => !triadOnly(i.term))
    // (a tritone substitute is jazz harmony, past a first-year player: at Advanced, as where it goes and the
    // substitutes are, RSA16)
    .filter(i => !same(i, i.quality, c, fq) && !(dom7 && /cadence/i.test(i.term)) && !(!adv && /^Tritone substitute/.test(i.term))).flatMap(i => fits(i) ?? []).flatMap(i => {
    const vm = voiceMoves(chordNotes(i.root, i.quality), c.notes), oc = chordOf(i.chord);
    const dom = i.quality === '7' && pcOf(i.root) === mod(pcOf(c.root) + 7, 12);
    return oc ? [{ dir: 'in' as const, other: otherOf(oc), nums: `${i.numeral} → ${num}`, term: i.term, why: i.why, story: i.story, ...vm, landsHome: isHome,
      ...(dom && cq !== '°' ? { tritone: tt } : {}) }] : [];
  })
    // the chord's own dominant 7th first, at every level: the strongest pull into a chord (Beginner meets dominant
    // 7ths already: G7 into C, the blues); the rest keep the key's order (Zahid, 2026-12-16)
    .map((m, k) => ({ m, k })).sort((a, b) => +!!b.m.tritone - +!!a.m.tritone || a.k - b.k).map(({ m }) => m);
  // the everyday moves into just this chord, after its own dominant 7th; not a m7 whose triad's row is there already
  const more = everyday.flatMap(e => {
    const from = spelled(e.from);
    return from && isChord(spelled(e.to)) && !leads.some(l => sameRow(l.other, from) || (from.type?.sym === 'm7' && pcOf(l.other.root) === pcOf(from.root))) ? [{ dir: 'in' as const, other: otherOf(from), nums: numeralFor(key, from) ? `${numeralFor(key, from)} → ${num}` : '',
      term: e.term, why: e.why, ...voiceMoves(from.notes, c.notes), landsHome: isHome }] : [];
  });
  if (c.bass && !foreign) for (const l of leads) if (/^Authentic cadence/.test(l.term)) { const from = chordOf(l.other.name); if (from) Object.assign(l, { term: 'Authentic cadence, imperfect', why: imperfect(from, c), story: undefined }); }
  // (after the key's own rows, which a level's short list must not lose, F → C; first where the chord is from outside)
  leads.splice(inside ? leads.length : leads.filter(l => l.tritone).length, 0, ...more);

  // ---- smoothest moves: P, R, L for a triad on the map; any chord's half-step moves
  const smooth: MoveData[] = [];
  const shown = new Set<string>();
  if (ctx.triad) for (const o of movesOut(key, ctx.triad)) {
    const tg = o.move.target, oc = chordOf(triadName(tg));
    if (!oc) continue;
    shown.add(`${pcOf(oc.root)}|${oc.name.slice(oc.root.length)}`);
    // (its line is written for the triad: said only of a plain triad, RA19; and the same in every key: PANEL-5)
    smooth.push({ dir: 'out', other: otherOf(oc), badge: o.move.key, ...(mid && c.notes.length === 3 ? { why: o.plain } : {}),
      term: o.move.name, ...voiceMoves(c.notes, oc.notes) });
  }
  const steps = halfSteps(c).filter(m => !shown.has(`${pcOf(m.chord.root)}|${m.chord.name.slice(m.chord.root.length)}`));   // by pitch: A♭m is G♯m
  // (a chord on the same root keeps this chord's spelling: D♭7 → D♭7sus4, not C♯7sus4: RSA19)
  const own = (x: TypedChord) => pcOf(x.root) === pcOf(c.root) && x.root !== c.root ? chordOf(c.root + x.name.slice(x.root.length)) ?? x : x;
  // (the label spelled as its voice line is, from the chord it lands on: F → G♭ into D♭7sus4, not F → F♯: R7D12)
  const landed = (m: (typeof steps)[number]) => own(m.chord).notes.find(n => pcOf(n) === pcOf(m.to)) ?? m.to;
  // (the note that moves, as this chord spells it: F𝄪 in G♯mMaj7, not G: RR2C1)
  const mine = (n: string) => c.notes.find(x => pcOf(x) === pcOf(n)) ?? n;
  const step = (m: (typeof steps)[number]): MoveData => ({ dir: 'out', other: otherOf(own(m.chord)), badge: m.dir > 0 ? '↑' : '↓',
    ...(mid ? { nums: `${mine(m.from)} → ${landed(m)}` } : {}), term: m.use ? m.use.name + (m.use.as ? ` (${m.use.as})` : '') : m.kind,
    why: m.use?.about, held: c.notes.filter(n => pcOf(n) !== pcOf(m.from)),
    moves: [{ from: mine(m.from), to: landed(m), frets: m.dir }] });
  // a triad's P and L are its half-step moves already: its other ones from Intermediate; any other chord's at every level
  const common = ctx.triad && beginner ? [] : steps.filter(m => m.use).map(step);
  const rare = adv ? steps.filter(m => !m.use).map(step) : [];

  // ---- chromatic moves: a triad's mediants (Intermediate), its slide and hexatonic pole (Advanced)
  // (a chromatic move is spelled from this chord, by letter, where that is the key's own letter for the degree: C♭, a
  // major 3rd below E♭, is ♭VI of E♭, not B: RR2D8)
  const chroma: MoveData[] = (mid && !foreign ? chromaticMoves(c).filter(m => m.level === 'intermediate' || adv) : [])
    .map(m => m.spelled && degreeName(m.spelled, key) === m.spelled.root ? { ...m, chord: m.spelled } : m).map(m => ({ dir: 'out', other: otherOf(m.chord),
    term: m.term, why: m.about,
    ...voiceMoves(c.notes, m.chord.notes) }));

  // ---- stands in for: the key's chords with the same job and two notes in common; a dominant's tritone sub
  const subs: MoveData[] = [];
  if (mid && inside && fn) {
    for (const y of keyChords(key)) {
      const yn = chordNotes(y.root, y.q), yc = chordOf(y.root + y.q);
      if (!yc || same(y, y.q, c, cq)) continue;
      const shared = yn.filter(n => c.notes.some(m => pcOf(m) === pcOf(n))).length;
      const yf = functionOf(numeralOf(key, y.root, y.q));
      // a minor key's VI stands in for i as well as being a subdominant: that is why V → VI is the deceptive cadence
      const yn2 = numeralOf(key, y.root, y.q), iVI = key.kind === 'm' && [core, yn2].sort().join() === 'VI,i';
      if (shared >= 2 && (yf === fn || iVI)) subs.push({ dir: 'out', other: otherOf(yc), nums: yn2,
        term: iVI ? `VI stands in for i, ${shared} notes shared` : `Also ${fn}, ${shared} notes shared`,
        ...(iVI ? { why: 'That is why V → VI is the deceptive cadence: VI takes the place of i.' } : {}), ...voiceMoves(c.notes, yc.notes) });
    }
    if (adv && fq === '7') {
      const sc = chordOf(spellUp(c.root, 4, 6) + '7');
      // numbered by the chord it resolves to, a 4th above this one (subV7/III for D♭7 in A minor, not ♭IV7); onto the
      // tonic it is the key's ♭II7 (finding RA12)
      const tg = spellUp(c.root, 3, 5), tq = (['', 'm'] as const).find(q => inKey(key, chordNotes(tg, q), true));
      const subNum = !sc ? '' : pcOf(tg) === pcOf(key.tonic) || tq === undefined ? numeralFor(key, sc) : applied('subV7', numeralOf(key, tg, tq));
      if (sc) subs.push({ dir: 'out', other: otherOf(sc), nums: subNum, term: 'Tritone substitute',
        why: `The same tritone (${c.notes[1]}–${c.notes[3]}) over a root a tritone away: it resolves to the same chord.`,
        ...voiceMoves(c.notes, sc.notes) });
    }
  }

  // ---- color it: the same root as other chord types
  const fam = !mid ? [] : has(c, '♭3') ? (has(c, '♭5') ? [] : ['m', 'm6', 'm7', 'm9', 'mMaj7']) : has(c, '♭7') && has(c, '3') ? ['7', '9', '13', '7♭9', '7sus4']
    : has(c, '3') ? ['', '6', 'add9', 'maj7', 'maj9', '7', 'sus4', 'sus2'] : [];
  // (on a root the key writes for its degree, C♭ in D♭, a color whose notes would take a double flat is named as
  // players write it: B7, not C♭7 with its B𝄫)
  const colors = fam.map(s => { const x = chordOf(c.root + s); return x && x.notes.some(n => DOUBLE.test(n)) ? chordOf(plainName(c.root) + s) ?? x : x; })
    .filter((x): x is TypedChord => !!x && x.name !== c.name);

  const one = (l: MoveData[]) => byPitch(l.map(m => oneSpelling(asPlayed(m, key, beginner, c), c, key, beginner)), c).map(m => mid ? augSecond(m, key) : m)
    .map(m => motionClaims(m, c, key)).map(trueCounts).map(m => onLetters(m, c, key, adv)).map(wholePair).map(m => key.kind === 'm' ? minorShown(m) : m);
  return { job, goes, leads, finish: (goes, leads) => ({ job, goes: one(goes), leads: one(leads), smooth: one(smooth), steps: one(common), rare: one(rare), chroma: one(chroma), subs: one(subs), colors }) };
}

/** One spelling rule (SPELL-2). A root on a pitch of the key's scale takes the scale's letter (in D♭, the chord a
 *  whole step above B is D♭m, i of the parallel minor, not C♯m). A chord from outside the key is spelled from what
 *  it does (V of vi in C is E, with G♯; ♭VI is A♭; a tritone substitute sits a letter above its target), but where
 *  that puts a double flat or sharp, or an F♭, C♭, E♯ or B♯ the key does not have, on its root, the root takes the
 *  name players write (A7, not B𝄫7). Its notes are spelled from the new root, and its numeral read again from it
 *  (the reader numbers A in D♭ as ♭VI, as it numbers B𝄫). */
/** The one name a chord has on the map, large, and in the head of its panel, at every level (F254); at Beginner in a row
 *  too (findings RSA4, RSA17). The root's letter is decided by the key and by the chord's family, major, minor or diminished, never by a
 *  note added to it, so that a chord and its 7th are never on two letters (F332). A root that is a note of the key takes the key's spelling
 *  (E♭ in E♭ major, A♯ in D♯ minor). Any other root takes the name players write: of the fret's two names, the one whose family triad has
 *  fewer notes spelled with a double sharp or flat or as E♯, B♯, F♭, C♭ (C♯m, not D♭m with its F♭; B♭m, not A♯m with its E♯; G, not A𝄫);
 *  where both are clean (F♯ and G♭), the key's side: sharps in a sharp key, else flats. The rule reads the pitch and the family only, so
 *  the same chord has the same name everywhere on the screen. */
export function beginnerChordName(name: string, key: ChordCtx['key']): string {
  const c = chordOf(name);
  if (!c) return name;
  const sym = name.slice(c.root.length), pc = pcOf(c.root);
  // (a root has one letter for each of its three families, so that a note added never changes it: F♯°7 and F♯ø7 as F♯°; G♭7 and G♭sus4 as G♭, the
  //  ♭II7 of F and the ♭VII7 of A♭, though its ♭7 is an F♭: F332)
  const minor3 = has(c, '♭3') && !has(c, '3'), fam = minor3 ? (has(c, '♭5') && !has(c, '5') ? '°' : 'm') : '';
  const scale = scaleOf(key).map((f, d) => spellUp(key.tonic, d, f)), raised = key.kind && !key.mode ? [spellUp(key.tonic, 5, 9), spellUp(key.tonic, 6, 11)] : [];
  /** the notes of the family's triad that no player writes so */
  const odd = (root: string) => { const x = chordOf(root + fam); return x ? x.notes.filter(n => /^(E♯|B♯|F♭|C♭)$|♯♯|♭♭|𝄪|𝄫/.test(n)).length : 99; };
  // (a minor key's leading-tone chord is its own, E♯°7 in F♯ minor; so is a major chord on its raised 6th, F♯7 on the way to B7 in A minor, where its
  //  notes are plain: E♭ in F♯ minor, not D♯ with its F𝄪)
  const own = scale.find(n => pcOf(n) === pc) ?? (fam === '°' ? raised.find(n => pcOf(n) === pc) : fam === '' ? raised.slice(0, 1).find(n => pcOf(n) === pc && !odd(n)) : undefined);
  // (the key's letter on an E♯, B♯, F♭ or C♭ root only for the key's own chords: E♯° (vii°) in F♯ major, but F major
  // there is F, not E♯ (E♯ G𝄪 B♯), and Fm in D♯ minor, not E♯m: RR2E4. A root players write keeps the key's letter, the
  // double sharp or flat inside included, as charts write it: A♯ (V of vi) in F♯ major, G♭m (the borrowed iv) in D♭.
  // None stands on a double sharp: G°7 in G♯ minor, as players write it)
  const ownNotes = [...scale, ...raised.slice(1)].map(pretty);
  const clean = (r: string) => !/♯♯|♭♭|𝄪|𝄫/.test(pretty(r)) && (!/^(E♯|B♯|F♭|C♭)$/.test(pretty(r)) || !!chordOf(pretty(r) + fam)?.notes.every(n => ownNotes.includes(n)));
  if (own && clean(own)) return pretty(own) + sym;
  const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const sharpKey = scale.some(n => n.includes('♯')), side = (n: string) => (n.includes(sharpKey ? '♯' : '♭') ? 0 : 1);
  return [...new Set([SHARP[pc], FLAT[pc]])].sort((a, b) => odd(a) - odd(b) || side(a) - side(b))[0] + sym;
}
export function asPlayed(m: MoveData, key: ChordCtx['key'], beginner = false, c?: TypedChord): MoveData {
  const r = m.other.root, scale = scaleOf(key).map((f, d) => spellUp(key.tonic, d, f));
  // (a minor key's raised 7th is a root's letter only for the leading-tone chords, vii°, vii°7, viiø7: A♭7, the
  // tritone substitute of V7/III in A minor, is not G♯7, nor F's mediant G♯: finding RA3)
  if (key.kind && /^[°ø]/.test(m.other.name.slice(r.length))) scale.push(spellUp(key.tonic, 6, 11));
  // One spelling on a row (R7C10, R7E8): a chord on the picked chord's root keeps its name (D♭7 → D♭7sus4, not
  // C♯7sus4), a dominant and the chord it pulls into are spelled from one side (C♯7 → F♯m, not D♭7), and at Beginner
  // a chord that shares notes with the picked one names them as it does (B → D♯m keeps D♯–F♯; not E♭m). Never with a
  // root on E♯, B♯, F♭ or C♭, nor a double sharp or flat (D♯7 has F𝄪): then, as for any chord, the key's spelling,
  // and at Beginner the one name the map draws (C♯7's E♯ is its 3rd, as players write it)
  const q = m.other.name.slice(r.length), up = c ? mod(pcOf(r) - pcOf(c.root), 12) : -1;
  const fine = (n: string | undefined): n is string => !!n && !/^(E♯|B♯|F♭|C♭)$/.test(n) && !!chordOf(n + q)?.notes.every(x => !/♯♯|♭♭|𝄪|𝄫/.test(x));
  const pair = !c ? undefined : up === 0 ? c.root : (q === '7' || q === '+') && up === 7 ? spellUp(c.root, 4, 7) : c.name.slice(c.root.length) === '7' && up === 5 ? spellUp(c.root, 3, 5) : undefined;
  const odd = (n: string) => chordOf(n + q)!.notes.filter(x => c!.notes.some(y => pcOf(y) === pcOf(x) && y !== x)).length;
  const mapName = beginner ? chordOf(beginnerChordName(m.other.name, key))?.root : undefined;
  const shares = beginner && c && mapName ? [mapName, r, plainName(r)].filter(fine).sort((u, w) => odd(u) - odd(w))[0] : undefined;
  // (a dominant and the chord it pulls into are named from one side even where that puts a double sharp in the
  // dominant: D♯7, with its F𝄪, leads to G♯; E♭7 "keeps D♯" and writes the leading tone G → G♯: RR2C4. Its root is
  // still one players write)
  // (the same root keeps this chord's own name, C♭ beside C♭, where its notes take no double flat: G♭m's B𝄫 is not
  // written, F♯m is)
  const pc = pair ? chordOf(pair + q) : null;
  const pairOk = !!pc && !DOUBLE.test(pair!) && (up === 0 ? !pc.notes.some(n => DOUBLE.test(n)) : !/^(E♯|B♯|F♭|C♭)$/.test(pair!));
  // (from Intermediate, a chord the key numbers is spelled on its degree's letter where that takes no double sharp or
  // flat: C♭, ♭VII of D♭, not B; F♭, ♭II of E♭, not E. Not where it would spell a kept note otherwise than this chord
  // does, nor a chromatic move, which is spelled from this chord: E → G♯m is a major 3rd up: RR2D3, RR2D8)
  const deg0 = !beginner && c ? degreeName(m.other, key) : undefined, deg = /^(Chromatic mediant|Slide|Hexatonic pole)/.test(m.term) ? undefined : deg0;
  const degOk = !!deg && !m.held.some(h => { const x = chordOf(deg + q)!.notes.find(n => pcOf(n) === pcOf(h)), y = c!.notes.find(n => pcOf(n) === pcOf(h)); return x && y && x !== y; });
  // (a chord already on its degree's letter keeps it: C♭, a major 3rd below E♭)
  const b = pairOk ? pair : deg0 === r ? r : degOk ? deg : shares && odd(shares) < odd(mapName!) ? shares : mapName;
  const p = b ?? scale.find(n => pcOf(n) === pcOf(r)) ?? plainName(r);
  if (p === r) return m;
  const was = chordOf(m.other.name), oc = chordOf(p + m.other.name.slice(r.length));
  if (!oc || !was) return m;
  const to = (n: string) => oc.notes.find(x => pcOf(x) === pcOf(n)) ?? n;
  // its numeral in the row: the end that is this chord, where it was read from the old spelling
  const n0 = numeralFor(key, was), n1 = numeralFor(key, oc), parts = m.nums?.split(' → ');
  const at = parts?.length === 1 ? 0 : m.dir === 'out' ? 1 : 0;   // (a chromatic or substitute row names only it)
  if (parts && parts[at] === n0) parts[at] = n1;
  // (its notes are where a move out lands, and where a move in starts)
  const moves = m.moves.map(v => m.dir === 'out' ? { ...v, to: to(v.to) } : { ...v, from: to(v.from) });
  // (a half-step row's label is its one voice move, spelled as the line is: R7D12)
  const label = (m.badge === '↑' || m.badge === '↓') && moves.length === 1 && m.nums ? `${moves[0].from} → ${moves[0].to}` : parts?.join(' → ');
  return { ...m, other: otherOf(oc), ...(label ? { nums: label } : {}), moves };
}
/** Decision 1 (K16). The shortest motion can take a voice by an augmented 2nd (ii° → V in A minor: F → G♯, three
 *  frets written as a step), which part-writing avoids as a melodic line. The row keeps the motion (the VL measure is
 *  the app's own and locked) and says so, from Intermediate. */
export function augSecond(m: MoveData, key: ChordCtx['key']): MoveData {
  const v = m.moves.find(x => Math.abs(x.frets) === 3 && [1, 6].includes(mod('CDEFGAB'.indexOf(x.to[0]) - 'CDEFGAB'.indexOf(x.from[0]), 7)));
  if (!v) return m;
  const at = (n: string) => mod(pcOf(n) - pcOf(key.tonic), 12);
  // (only between a minor key's ♭6 and its raised 7th, decision 1's case: elsewhere the step came from the app's own
  // respelling of a chord, D for E𝄫 in D♭, and as the chord is spelled it is a minor 3rd: finding RA14)
  const line = key.kind && at(v.from) === 8 && at(v.to) === 11
    ? `${v.from} → ${v.to} is an augmented 2nd. In part-writing ${v.from} falls to ${spellUp(key.tonic, 4, 7)} and the leading tone is reached from above.`
    : key.kind && at(v.from) === 11 && at(v.to) === 8
      ? `${v.from} → ${v.to} is an augmented 2nd. In part-writing the leading tone rises to the tonic, ${key.tonic}.` : '';
  return line ? { ...m, why: m.why ? `${m.why} ${line}` : line } : m;
}
/** A row's line is written for its relation between two triads, and the relation also matches 7ths and added notes,
 *  where a count in it can turn false ("two notes stay" onto ♭VImaj7, "none is held" onto i9: R7D1, R7D15). Every
 *  sentence that counts the notes held is checked against the row's own held notes, and one that is false is left
 *  out: the row says less rather than something untrue (THEORY-4, SAY-3). */
const HELD_CLAIMS: [RegExp, number][] = [[/\bthree notes stay\b/, 3], [/\btwo notes stay\b|\bshares? two notes\b/, 2], [/\bone note stays\b/, 1],
  [/\bno note is shared\b|\bnone is held\b|\bnothing is held\b|\bno common tone\b/, 0]];
export function heldClaimsHold(text: string, held: number): boolean {
  return HELD_CLAIMS.every(([re, n]) => !re.test(text) || n === held);
}
function trueCounts(m: MoveData): MoveData {
  const keep = (t?: string) => t === undefined ? t : t.split(/(?<=[.!?])\s+/).filter(x => heldClaimsHold(x, m.held.length)).join(' ');
  const why = keep(m.why), story = keep(m.story);
  return why === m.why && story === m.story ? m : { ...m, why: why || undefined, story: story || undefined };
}
/** the key's pitch classes: its scale, and a minor key's raised 7th */
export const keyPcs = (key: Key) => [...(key.mode ? scaleOf(key) : key.kind ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11])].map(x => (pcOf(key.tonic) + x) % 12);
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/;
/** One spelling on a row (SPELL-1; RR2C1, RR2C5): every note is spelled as the chord it belongs to is spelled on the
 *  row. A moving voice leaves a note of the chord it starts on and lands on a note of the one it ends on; a note both
 *  hold is kept. Where the far chord spells a kept note another way (Fm beside G♯'s B♯, F°7 beside E7's G♯), it takes
 *  the near chord's side if a name players write does so (G♯°7, a °7 or + named from any of its notes; E♯m in F♯ minor,
 *  whose raised 7th is E♯, from Intermediate), else the row names no note as kept: say less. */
function oneSpelling(m: MoveData, c: TypedChord, key: Key, beginner: boolean): MoveData {
  const near = c.notes, kept = m.held.map(pcOf);
  const clash = (far: string[]) => kept.filter(p => { const a = near.find(n => pcOf(n) === p), b = far.find(n => pcOf(n) === p); return a && b && a !== b; }).length;
  let other = m.other;
  // (the key's own chords keep the key's names: D♭ stays home in D♭, whatever the chord beside it spells)
  // (nor a chord on its degree's letter, D♭7 the ♭II7 and tritone substitute, whose C♭ is Cmaj7's B: its name stands
  // and the row names no note kept)
  const t = chordOf(other.name), num = t ? numeralFor(key, t) : '';
  const anchored = (!!num && !num.includes('/') && onLetter(num, other, key) && !/^(°7|\+|dim7|aug)$/.test(other.name.slice(other.root.length)))
    || /^Tritone substitute/.test(m.term);
  if (clash(other.notes) && !inKey(key, other.notes) && !anchored) {
    const sym = other.name.slice(other.root.length), symmetric = /^(°7|\+|dim7|aug)$/.test(sym);
    // (a °7 or + may be named from any of its notes, but a row whose name rests on its root, a leading-tone chord
    // stepping up into its target, a dominant's +, a progression's ♯iv°7 with its bass line, keeps that root)
    const roots = symmetric && !/^(Leading-tone|Secondary dominant|Augmented dominant|Authentic|in )/.test(m.term) ? [other.root, ...other.notes] : [other.root];
    const keyNote = (r: string) => !beginner && [...scaleOf(key).map((f, d) => spellUp(key.tonic, d, f)),
      ...(key.kind ? [spellUp(key.tonic, 6, 11)] : [])].map(pretty).includes(r);
    const names = roots.flatMap(r => [0, 1, 2, 3, 4, 5, 6].map(d => pretty(spellUp('CDEFGAB'[d], 0, mod(pcOf(r) - [0, 2, 4, 5, 7, 9, 11][d], 12)))))
      .filter(r => !DOUBLE.test(r) && (!/^(E♯|B♯|F♭|C♭)$/.test(r) || keyNote(r)));
    const tries = [...new Set(names)].map(r => chordOf(r + sym)).filter((x): x is TypedChord => !!x && !x.notes.some(n => DOUBLE.test(n))
      && x.notes.length === other.notes.length && x.notes.every(n => other.notes.some(y => pcOf(y) === pcOf(n))) && !clash(x.notes));
    if (tries.length) other = otherOf(tries.sort((a, b) => +(pcOf(b.root) === pcOf(other.root)) - +(pcOf(a.root) === pcOf(other.root)) || acc(a) - acc(b))[0]);
  }
  const src = m.dir === 'out' ? near : other.notes, dst = m.dir === 'out' ? other.notes : near;
  const as = (ns: string[], n: string) => ns.find(x => pcOf(x) === pcOf(n)) ?? n;
  const moves = m.moves.map(v => ({ ...v, from: as(src, v.from), to: as(dst, v.to) }));
  const held = m.held.map(n => as(near, n));
  // (a half-step row's label is its one voice move, spelled as the line is)
  const label = (m.badge === '↑' || m.badge === '↓') && moves.length === 1 && m.nums ? { nums: `${moves[0].from} → ${moves[0].to}` } : {};
  // (a dominant 7th and the chord it pulls into, named from two sides, B7 beside F♭: its leading tone would read D♯ →
  // F♭, a letter skipped for a half step. The row names its chords and says no voice: RR2C4)
  const [dom, tgt] = m.dir === 'in' ? [other, { root: c.root, name: c.name }] : [{ root: c.root, name: c.name }, other];
  const domQ = dom.name.slice(dom.root.length);
  const apart = /^(7|9|13|7♭9)$/.test(domQ) && pcOf(dom.root) === (pcOf(tgt.root) + 7) % 12 && dom.root[0] !== spellUp(tgt.root, 4, 7)[0];
  return { ...m, other, held, moves, ...label, ...(clash(other.notes) || apart ? { noKeeps: true as const } : {}), ...(apart ? { noLine: true as const } : {}) };
}
const acc = (c: TypedChord) => c.notes.join('').replace(/[^♯♭]/g, '').length;
/** A row's sentence about how a voice moves holds only where the row's own voice line shows it (RR2D6): "the leading
 *  tone rises to the root" beside a leading tone held as the major 7th (G7 → Cmaj7) or falling (A7 → Dm7's C) is left
 *  out, with the tritone diagram; the vii°7's "closing inward … none is held" is said only into the plain triad. */
function motionClaims(m: MoveData, c: TypedChord, key: Key): MoveData {
  const tgt = m.dir === 'out' ? m.other : { root: c.root, notes: c.notes };
  // (the leading tone rises to the tonic: the root of home, the 3rd of ♭VI in a deceptive cadence)
  const rises = (to: string) => m.moves.some(v => v.frets === 1 && pcOf(v.to) === pcOf(to));
  const ltOk = rises(tgt.root) || rises(key.tonic);
  const sevOk = m.moves.some(v => v.frets < 0 && v.frets >= -2 && pcOf(v.to) === pcOf(tgt.notes[1] ?? ''));
  const bad = (x: string) => (/leading tone[ ,)]*(\([^)]*\) )?rises|its 3rd rises a half step|its own leading tone rises/i.test(x) && !ltOk)
    || (/\b(the|its) (♭?7th|♭7) falls (a (half|whole) step )?(to|onto)/i.test(x) && !sevOk) || (/closing inward/.test(x) && tgt.notes.length !== 3);
  // (a line on the bass, or on the strongest close, is written for chords on their roots: G7/B → Am does not step up to vi, B falls to A: F332)
  const low = !!c.bass && !/, imperfect$/.test(m.term);
  const keep = (t?: string) => t === undefined ? t : t.split(/(?<=[.!?])\s+/).filter(x => !bad(x) && !(low && /\bbass\b|\bstrongest (close|pull)\b/i.test(x))).join(' ');
  let why = keep(m.why);
  const story = keep(m.story), dropTt = m.tritone && !(rises(tgt.root) && sevOk);
  if (why === m.why && story === m.story && !dropTt) return m;
  // what the line does show, where a dominant 7th leads in (its 3rd and 7th as the near chord's lines): the 3rd held
  // as the new major 7th, or falling a half step to the new 7th, the guide-tone line of jazz (RR2D6)
  if (m.tritone && why !== m.why) {
    const lt = m.tritone.lt, v = m.moves.find(x => pcOf(x.from) === pcOf(lt)), seventh = c.notes.find(n => [10, 11].includes(mod(pcOf(n) - pcOf(c.root), 12)));
    const said = m.held.some(h => pcOf(h) === pcOf(lt)) && seventh && pcOf(seventh) === pcOf(lt) ? `Its leading tone, ${lt}, is held as the new major 7th.`
      : v && v.frets === -1 && seventh && pcOf(v.to) === pcOf(seventh) ? `Its 3rd, ${v.from}, falls a half step to the new 7th, ${v.to}: the guide-tone line of jazz.` : '';
    why = [why, said].filter(Boolean).join(' ');
  }
  const { tritone: _t, ...rest } = m;
  return { ...(dropTt ? rest : m), why: why || undefined, story: story || undefined };
}
/** A numeral stands only where the chord's name is spelled on its degree (RR2D8): G♯m in C is not ♭vi (that is
 *  A♭m), C♯ not ♭II; the chord is still named, by its relation. ♭iii and ♭vi are Advanced's (decision 23, RR2D9). */
export function onLetter(num: string, chord: { name: string; root: string }, key: Key) {
  const mm = num.match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)/);
  if (!mm || num.includes('/') || num.includes(' of ')) return true;
  const d = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(mm[2].toUpperCase()), root = chord.root;
  if (root[0] === 'CDEFGAB'[('CDEFGAB'.indexOf(key.tonic[0]) + d) % 7]) return true;
  // (where the degree's letter would spell the chord with a double flat or sharp, B𝄫 for ♭II of A♭, C♭7's B𝄫, the
  // numeral follows the pitch: decision 23)
  const on = pretty(spellUp(key.tonic, d, mod(pcOf(root) - pcOf(key.tonic), 12))), k = chordOf(on + chord.name.slice(root.length).split('/')[0]);
  return DOUBLE.test(on) || !k || k.notes.some(n => DOUBLE.test(n));
}
const advancedOnly = (num: string, key: Key) => !key.kind && /^♭(iii|vi)(?![i])/.test(num);
function onLetters(m: MoveData, c: TypedChord, key: Key, adv: boolean): MoveData {
  // (a °7 row is numbered as the respelling it names, "As G♯°7": not this chord's letters)
  if (m.nums === undefined || m.badge === '↑' || m.badge === '↓' || /^Leading-tone diminished 7th/.test(m.term)) return m;
  const parts = m.nums.split(' → '), at = parts.length === 1 ? 0 : m.dir === 'out' ? 1 : 0;
  const ok = (n: string, x: { name: string; root: string }) => onLetter(n, x, key) && (adv || !advancedOnly(n, key));
  const out = parts.map((n, i) => (i === at ? ok(n, m.other) : ok(n, c)) ? n : '');
  return out.join(' → ') === m.nums ? m : { ...m, nums: out.join(' → ') };
}
/** a minor key's row as shown: its numerals and sentences in the one count (decision 26) */
function minorShown(m: MoveData): MoveData {
  const f = (t?: string) => t === undefined ? t : countMinor(t);
  return { ...m, ...(m.nums !== undefined ? { nums: f(m.nums) } : {}), ...(m.why !== undefined ? { why: f(m.why) } : {}), ...(m.story !== undefined ? { story: f(m.story) } : {}), term: countMinor(m.term) };
}
/** a row's numerals stand as a pair or not at all: where one end has none (decision 23), "V → " would read as a slip */
function wholePair(m: MoveData): MoveData {
  if (m.nums === undefined || m.nums.split(' → ').every(x => x.trim())) return m;
  const { nums: _drop, ...rest } = m; return rest;
}
/** a chord listed once in a section: rows matched by pitch (its root's and the rest of its symbol), the first kept */
function byPitch(l: MoveData[], c?: TypedChord) {
  // (a °7 is one chord from any of its notes: the row that names it from its leading tone, F♯°7 into G, not D♯°7)
  const seen = new Set<string>(), key = (m: MoveData) => { const q = m.other.name.slice(m.other.root.length); return q === '°7' ? `${pcOf(m.other.root) % 3}°7` : `${pcOf(m.other.root)}|${q}`; };
  const rises = (m: MoveData) => m.dir === 'in' && !!c && (pcOf(m.other.root) + 1) % 12 === pcOf(c.root);
  return l.filter(m => { const k = key(m), best = l.find(x => key(x) === k && rises(x)) ?? m; return (best === m || !rises(best)) && !seen.has(k) && !!seen.add(k); });
}
