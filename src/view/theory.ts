// Music theory for the chord panel: spelling by letter and interval, the three one-step moves
// (neo-Riemannian P, R, L) as reflections on the lattice, the dominant seventh that resolves to a
// chord and its tritone substitute, the keys that contain a triad, and a chord's function in a key.
// Pure: no DOM. Spellings follow standard practice: an interval is a letter step plus a size in frets.
import { NAMES, fret, mod, spell, tri, type Pt, type TriKind } from '../core/cd';

const LETTERS = 'CDEFGAB', LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const ACC: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

export const pcOf = (n: string) => {
  const acc = [...n.slice(1)].reduce((s, c) => s + (c === '♯' ? 1 : c === '♭' ? -1 : c === '𝄪' ? 2 : c === '𝄫' ? -2 : 0), 0);
  return mod(LETTER_PC[LETTERS.indexOf(n[0])] + acc, 12);
};
/** the note `steps` letters and `semis` frets above n, spelled by letter (C + (4, 7) = G, C + (1, 1) = D♭) */
export function spellUp(n: string, steps: number, semis: number) {
  const li = mod(LETTERS.indexOf(n[0]) + steps, 7), acc = mod(pcOf(n) + semis - LETTER_PC[li] + 6, 12) - 6;
  return LETTERS[li] + (ACC[acc] ?? (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc)));
}
/** a chord root as players write it: no double accidentals, no E♯ B♯ F♭ C♭ (E7, not F♭7; G°7, not F𝄪°7) */
export function plainName(n: string) {
  if (!/[𝄫𝄪]|♯♯|♭♭/.test(n) && !['E♯', 'B♯', 'F♭', 'C♭'].includes(n)) return n;
  const pc = pcOf(n), nat = LETTER_PC.indexOf(pc), sharp = /[♯𝄪]/.test(n);
  return nat >= 0 ? LETTERS[nat] : sharp ? LETTERS[LETTER_PC.indexOf(pc - 1)] + '♯' : LETTERS[LETTER_PC.indexOf((pc + 1) % 12)] + '♭';
}
/** the blues' ♭5 above a root: spelled ♭5 unless that takes a double flat or an F♭/C♭, then as the ♯4, the name
 *  players write (in A it is E♭, the usual spelling of the blues scale; in E♭ the blue 5th is A, not B𝄫). Strictly a
 *  passing note is spelled by its direction (E♭ falling to D, D♯ rising to E): a convention the app does not follow */
export function flatFive(root: string) {
  const n = spellUp(root, 4, 6);
  return /𝄫|♭♭/.test(n) || n === 'F♭' || n === 'C♭' ? spellUp(root, 3, 6) : n;
}
/** core spellings use repeated ♯/♭; show doubles with their proper signs */
/** Decision 6: how TD is introduced, word for word, wherever the app introduces it. */
/** What the screen says of the figure it shows (decision 17): its name, that it is the app's own, and no more. The definition is the `td` article's. */
export const TD_IS = "TD₁₂ is tonal distance on the frets: this app's own measure, a model and not a standard unit.";
/** The definition, as the `td` article gives it (decision 6; the odd limit credited as a notion, RRA6). */
export const TD_DEF = "TD is this app's own measure. For two notes it is log₂ of the interval's odd limit, a notion from Harry Partch; for two chords it adds that up over the voices. It is a model, not a standard unit.";
export const pretty = (n: string) => n.replace('♯♯', '𝄪').replace('♭♭', '𝄫');

// ---------------------------------------------------------------- a triangle and its parts
export interface Triad { kind: '' | 'm'; place: [TriKind, number, number]; root: Pt; third: Pt; fifth: Pt; names: [string, string, string] }
export function triadAt(k: TriKind, a: number, b: number): Triad {
  // tri() lists root, 3rd, 5th in that order: up (a,b) (a,b+1) (a+1,b) · dn (a,b+1) (a+1,b) (a+1,b+1)
  const [root, third, fifth] = tri(k, a, b);
  const nm = [root, third, fifth].map(x => pretty(spell(...x))) as [string, string, string];
  return { kind: k === 'up' ? '' : 'm', place: [k, a, b], root, third, fifth, names: nm };
}
/** the same three notes under the root's other name (B𝄫 D♭ F♭ as A C♯ E): the triad twelve fifths along, where the lattice spells it so */
export const spelledAs = (t: Triad, root: string): Triad => [0, 12, -12].map(d => triadAt(t.place[0], t.place[1] + d, t.place[2])).find(x => x.names[0] === pretty(root)) ?? t;
export const triadName = (t: Triad) => t.names[0] + t.kind;
export const qualityName = (t: Triad) => `${t.names[0]} ${t.kind ? 'minor' : 'major'}`;

// ---------------------------------------------------------------- P, R, L
export type MoveKey = 'P' | 'R' | 'L';
export interface Move {
  key: MoveKey; name: string;
  edge: [Pt, Pt]; keeps: [string, string];
  from: string; to: string; frets: number;      // the one voice that moves, signed frets
  target: Triad;
}
const MOVE_NAME: Record<MoveKey, [string, string]> = {          // [from a major chord, from a minor chord]
  P: ['Parallel minor', 'Parallel major'],
  R: ['Relative minor', 'Relative major'],
  L: ['Leading-tone exchange', 'Leading-tone exchange'],
};
/** a move's badge says what it is, from the move itself: "P: parallel (C → Cm)", "R: relative (C → Am)",
 *  "L: leading-tone exchange (C → Em)" */
export const moveTip = (t: Triad, m: Move) =>
  `${m.key}: ${m.name.replace(/ (major|minor)$/, '').toLowerCase()} (${triadName(t)} → ${triadName(m.target)})`;
/** reflect the triangle across one edge: the new note is e1 + e2 − (the note left behind) */
export function moves(t: Triad): Move[] {
  // P keeps the perfect fifth. R keeps the major third shared by a chord and its relative (C–E in C
  // and Am); L keeps the minor third shared across the leading-tone exchange (E–G in C and Em).
  // In a major triad the major third is root–3rd; in a minor triad it is ♭3rd–5th, so R and L swap edges.
  const [maj3, min3]: [Pt, Pt][] = t.kind ? [[t.third, t.fifth], [t.root, t.third]] : [[t.root, t.third], [t.third, t.fifth]];
  const other = (e: [Pt, Pt]) => [t.root, t.third, t.fifth].find(p => p !== e[0] && p !== e[1])!;
  const spec: [MoveKey, Pt, Pt, Pt][] = [
    ['P', t.root, t.fifth, t.third],
    ['R', ...maj3, other(maj3)],
    ['L', ...min3, other(min3)],
  ];
  return spec.map(([key, e1, e2, v]) => {
    const w: Pt = [e1[0] + e2[0] - v[0], e1[1] + e2[1] - v[1]];
    const pts = [e1, e2, w], a = Math.min(...pts.map(p => p[0])), b = Math.min(...pts.map(p => p[1]));
    const target = triadAt(t.kind ? 'up' : 'dn', a, b);
    return { key, name: MOVE_NAME[key][t.kind ? 1 : 0], edge: [e1, e2], keeps: [pretty(spell(...e1)), pretty(spell(...e2))],
      from: pretty(spell(...v)), to: pretty(spell(...w)), frets: mod(fret(w) - fret(v) + 6, 12) - 6, target };
  });
}
export const stepWords = (f: number) =>
  `${f > 0 ? 'up' : 'down'} a ${['', 'half step', 'whole step', 'minor 3rd', 'major 3rd'][Math.abs(f)] ?? `${Math.abs(f)} frets`}`;

/** chord symbols around a cycle of moves, e.g. P,L from C: C Cm A♭ A♭m E Em */
export function cycle(root: number, kind: '' | 'm', seq: MoveKey[]) {
  const step = (r: number, k: '' | 'm', m: MoveKey): [number, '' | 'm'] =>
    m === 'P' ? [r, k ? '' : 'm'] : m === 'R' ? (k ? [mod(r + 3, 12), ''] : [mod(r + 9, 12), 'm']) : (k ? [mod(r + 8, 12), ''] : [mod(r + 4, 12), 'm']);
  const out: string[] = [];
  let r = root, k = kind;
  for (let i = 0; i < 12; i++) {
    out.push(NAMES[r] + k);
    [r, k] = step(r, k, seq[i % seq.length]);
    if (r === root && k === kind) break;
  }
  return out;
}

// ---------------------------------------------------------------- what resolves to it
export interface Dominant {
  v7: string; notes: string[]; tritone: [string, string];
  resolves: [string, string, number][];          // the tritone: [from, to, signed frets]
  voices: { role: string; from: string; to: string; frets: number; job: string }[];   // all four voices of V7 → the chord
  sub: string; subNotes: string[];
}
/** V7 of a triad (root R): R+P5 with its M3 (the leading tone) and m7 (4̂); the tritone 7̂–4̂ resolves by step */
export function dominantOf(t: Triad): Dominant {
  const R = t.names[0], V = spellUp(R, 4, 7), lt = spellUp(R, 6, 11), four = spellUp(R, 3, 5);
  // the substitute: a half step above the target, by letter (D♭7 → C), named as players write it where that
  // letter takes a double flat or an F♭ / C♭ root (E7 → E♭, not F♭7; A7 → A♭, not B𝄫7): its notes from that root
  const s0 = spellUp(R, 1, 1), sub = plainName(s0), two = spellUp(R, 1, 2), third = t.names[1], minor = !!t.kind;
  return {
    v7: V + '7', notes: [V, lt, two, four], tritone: [lt, four],
    resolves: [[lt, R, 1], [four, third, minor ? -2 : -1]],
    voices: [
      { role: 'root', from: V, to: V, frets: 0, job: 'held: it is the target’s 5th' },
      { role: '3rd', from: lt, to: R, frets: 1, job: 'leading tone, onto the root' },
      { role: '5th', from: two, to: third, frets: minor ? 1 : 2, job: 'onto the 3rd, from below' },
      { role: '7th', from: four, to: third, frets: minor ? -2 : -1, job: 'onto the 3rd, from above' },
    ],
    sub: sub + '7', subNotes: sub === s0 ? [sub, four, spellUp(R, 5, 8), spellUp(R, 0, 11)] : [sub, spellUp(sub, 2, 4), spellUp(sub, 4, 7), spellUp(sub, 6, 10)],
  };
}

// ---------------------------------------------------------------- keys that contain it
const MAJOR_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭'];
const MINOR_KEYS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'D', 'G', 'C', 'F', 'B♭', 'E♭', 'A♭'];
/** a key as written on sheet music: a theoretical key (G♯ major) becomes its enharmonic twin (A♭ major) */
const practical = (n: string, list: string[]) => list.includes(n) ? n
  : list.filter(k => pcOf(k) === pcOf(n)).sort((x, y) => x.length - y.length)[0];
/** the major and minor keys whose chords include this triad, with its numeral in each: natural minor, plus the
 *  major V every minor key takes from its harmonic form (E is V in A minor) */
export function keysOf(t: Triad) {
  const R = t.names[0];
  const maj: [number, number, string][] = t.kind ? [[6, 10, 'ii'], [5, 8, 'iii'], [2, 3, 'vi']] : [[0, 0, 'I'], [4, 7, 'IV'], [3, 5, 'V']];
  const min: [number, number, string][] = t.kind ? [[0, 0, 'i'], [4, 7, 'iv'], [3, 5, 'v']] : [[5, 9, 'III'], [2, 4, 'VI'], [1, 2, 'VII'], [3, 5, 'V']];
  // (a key written under its other name spells the chord on another letter: A♭ is V of C♯ minor written G♯, RR2D17)
  const fmt = (list: string[], rows: [number, number, string][]) => rows.map(([s, f, rn]) => {
    const key = practical(spellUp(R, s, f), list), there = pretty(spellUp(key, mod(7 - s, 7), mod(12 - f, 12)));
    return { key, numeral: rn, ...(there !== pretty(R) ? { written: there + t.kind } : {}) };
  });
  return { major: fmt(MAJOR_KEYS, maj), minor: fmt(MINOR_KEYS, min) };
}

// ---------------------------------------------------------------- function in the home key
const FUNCTION: Record<string, string> = {
  I: 'tonic', vi: 'tonic', iii: 'tonic', IV: 'subdominant', ii: 'subdominant', V: 'dominant', 'vii°': 'dominant',
  // minor: VII, the chord on the subtonic (♭7), is a dominant without a leading tone: it leads to III as its V, or
  // back to i in the Aeolian cadence (VI–VII–i). Three functions, as Riemann's theory has them; "subtonic" is a degree
  i: 'tonic', III: 'tonic', iv: 'subdominant', VI: 'subdominant', 'ii°': 'subdominant', v: 'dominant', VII: 'dominant',
};
export const functionOf = (numeral: string) => FUNCTION[numeral] ?? '';

// ---------------------------------------------------------------- the blues
// The 12-bar blues' three roots, I IV V, one step each way along the fifths row. Each chord is harmonics 4–7 of
// its root (a dominant 7th). The lead is one fixed scale; over each chord a note either fits (it is a
// low harmonic of that root: 1, 3, 5, 7 or 9) or rubs (X). Fit is judged in 12-TET pitch classes.
export type BluesDegree = '1' | '2' | '♭3' | '3' | '4' | '♭5' | '5' | '6' | '♭7';
const DEG: Record<BluesDegree, [number, number]> = {        // [letter steps, frets] above the root
  '1': [0, 0], '2': [1, 2], '♭3': [2, 3], '3': [2, 4], '4': [3, 5], '♭5': [4, 6], '5': [4, 7], '6': [5, 9], '♭7': [6, 10],
};
export const BLUES_SCALE: BluesDegree[] = ['1', '♭3', '4', '♭5', '5', '♭7'];
export const COMPOSITE_EXTRA: BluesDegree[] = ['2', '3', '6'];      // the major pentatonic's own notes
/** harmonic number of a pitch class `frets` above a fundamental: 1 3 5 7 9, else null (X) */
const HARMONIC: Record<number, number> = { 0: 1, 7: 3, 4: 5, 10: 7, 2: 9 };
export const harmonicOf = (frets: number) => HARMONIC[mod(frets, 12)] ?? null;

export interface BluesChord { numeral: 'I7' | 'IV7' | 'V7'; root: string; name: string; tones: string[]; step: number }
export interface BluesNote { degree: BluesDegree; name: string; pc: number }
export interface Bend { from: BluesNote; to: string; toPc: number; frets: number; harmonic: number; star: boolean }

export function blues(root: string) {
  const chords: BluesChord[] = ([['I7', 0, 0, 0], ['IV7', 3, 5, -1], ['V7', 4, 7, 1]] as const).map(([numeral, s, f, step]) => {
    const r = spellUp(root, s, f);
    return { numeral, root: r, name: r + '7', tones: [r, spellUp(r, 2, 4), spellUp(r, 4, 7), spellUp(r, 6, 10)], step };
  });
  const note = (d: BluesDegree): BluesNote => { const [s, f] = DEG[d]; const n = d === '♭5' ? flatFive(root) : spellUp(root, s, f); return { degree: d, name: n, pc: pcOf(n) }; };
  return { chords, note, form: [0, 0, 0, 0, 1, 1, 0, 0, 2, 1, 0, 2].map(i => chords[i]) };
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

/** intervals from a root against its major scale, the guitarist's numbers, one per fret: 1 ♭2 2 ♭3 … 7 */
export const INTERVALS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'] as const;
const STEPS = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
export type Interval = typeof INTERVALS[number];
/** the note k frets above a root, spelled as that interval (♭3 above A is C, 3 is C♯) */
export const intervalNote = (root: string, k: number) => {
  if (mod(k, 12) === 6) return flatFive(root);
  const n = spellUp(root, STEPS[mod(k, 12)], mod(k, 12));
  return /[𝄫𝄪]/.test(n) ? plainName(n) : n;        // ♭2 of A♭: A, not B𝄫
};
const fretOf = (i: Interval) => INTERVALS.indexOf(i);

/** the tritone a substitute shares with a dominant 7th, named from the dominant (its 3rd and 7th) and then as the
 *  substitute writes it, where its spelling differs: F7 and B7 share A and E♭, written D♯ in B7; G7 and D♭7 share B
 *  and F, B written C♭ in D♭7. The roles swap: the dominant's 7th is the substitute's 3rd, and its 3rd the 7th */
export function tritoneLine(dom: string, sub: string) {
  const lt = spellUp(dom, 2, 4), sev = spellUp(dom, 6, 10), s3 = spellUp(sub, 2, 4), s7 = spellUp(sub, 6, 10);
  const as = [[sev, s3], [lt, s7]].filter(([a, b]) => a !== b).map(([a, b]) => `${a} written ${b}`);
  return `The same tritone as ${dom}7’s, ${lt} and ${sev}${as.length ? ` (${as.join(', ')} in ${sub}7)` : ''}, with the roles swapped: ${sev}, ${dom}7’s 7th, is the 3rd of ${sub}7, and ${lt}, its 3rd, is the 7th.`;
}
// ---------------------------------------------------------------- an interval on the lattice, by its ratio
/** a lattice step (a, b) = 3ᵃ·5ᵇ as a ratio folded into one octave, [1, 2): (−2, 1) is 5/9 → 10/9 */
export function stepRatio([a, b]: Pt): [number, number] {
  let n = 3 ** Math.max(a, 0) * 5 ** Math.max(b, 0), d = 3 ** Math.max(-a, 0) * 5 ** Math.max(-b, 0);
  while (n >= 2 * d) d *= 2;
  while (n < d) n *= 2;
  return [n, d];                       // n and d are a power of 2 times an odd number, and never share a factor
}
/** the standard names of the 5-limit intervals a major key's notes make, by ratio (both whole tones are a major
 *  2nd, both minor 7ths a minor 7th); any other ratio has no name here */
const RATIO_NAME: Record<string, string> = {
  '1/1': 'unison', '16/15': 'minor 2nd', '9/8': 'major 2nd', '10/9': 'major 2nd', '6/5': 'minor 3rd', '5/4': 'major 3rd',
  '4/3': 'perfect 4th', '45/32': 'augmented 4th', '64/45': 'diminished 5th', '3/2': 'perfect 5th', '8/5': 'minor 6th',
  '5/3': 'major 6th', '16/9': 'minor 7th', '9/5': 'minor 7th', '15/8': 'major 7th',
};
/** the interval from one lattice point up to another (within an octave): its ratio, its size in cents, its name */
export function stepInterval(from: Pt, to: Pt) {
  const ratio = stepRatio([to[0] - from[0], to[1] - from[1]]);
  return { ratio, cents: 1200 * Math.log2(ratio[0] / ratio[1]), name: RATIO_NAME[ratio.join('/')] ?? null };
}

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
const BLUES_SET = new Set<string>(['1', '♭3', '4', '♭5', '5', '♭7']);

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
/** an interval as a word: 5 is "5th" */
export const ordinal = (l: string) => l === '1' ? 'root' : l.replace(/\d+$/, n => n + (/1\d$/.test(n) ? 'th' : n.endsWith('1') ? 'st' : n.endsWith('2') ? 'nd' : n.endsWith('3') ? 'rd' : 'th'));
