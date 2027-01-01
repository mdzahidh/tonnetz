// Music theory for the chord panel: spelling by letter and interval, the three one-step moves
// (neo-Riemannian P, R, L) as reflections on the lattice, the dominant seventh that resolves to a
// chord and its tritone substitute, the keys that contain a triad, and a chord's function in a key.
// Pure: no DOM. Spellings follow standard practice: an interval is a letter step plus a size in frets.
import { WRITTEN_MAJOR, WRITTEN_MINOR, type Key } from '../models/scales';
import { keyChords } from '../models/keyChords';
import { numeralOf } from '../models/numerals';
import { pcOf, plainName, pretty, spellUp } from '../models/note';
import { NAMES, fret, mod, spell, tri, type Pt, type TriKind } from '../core/cd';

/** core spellings use repeated ♯/♭; show doubles with their proper signs */
/** Decision 6: how TD is introduced, word for word, wherever the app introduces it. */
/** What the screen says of the figure it shows (decision 17): its name, that it is the app's own, and no more. The definition is the `td` article's. */
export const TD_IS = "TD₁₂ is tonal distance on the frets: this app's own measure, a model and not a standard unit.";
/** The definition, as the `td` article gives it (decision 6; the odd limit credited as a notion, RRA6). */
export const TD_DEF = "TD is this app's own measure. For two notes it is log₂ of the interval's odd limit, a notion from Harry Partch; for two chords it adds that up over the voices. It is a model, not a standard unit.";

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
/** a key as written on sheet music: a theoretical key (G♯ major) becomes its enharmonic twin (A♭ major) */
const practical = (n: string, list: string[]) => list.includes(n) ? n
  : list.filter(k => pcOf(k) === pcOf(n)).sort((x, y) => x.length - y.length)[0];
/** the major and minor keys whose chords include this triad, with its numeral in each: natural minor, plus the
 *  major V every minor key takes from its harmonic form (E is V in A minor) */
export function keysOf(t: Triad) {
  const R = t.names[0];
  // (the key lies as far under the chord's root as the chord lies over it; a minor key's V, from its harmonic form, last)
  const held = (kind: '' | 'm') => { const key: Key = { tonic: 'C', kind }; return keyChords(key).filter(c => c.q === t.kind).map(c => [mod(7 - c.step, 7), mod(12 - c.at, 12), numeralOf(key, c.root, c.q)] as [number, number, string]).sort((a, b) => +(a[2] === 'V' && !!kind) - +(b[2] === 'V' && !!kind)); };
  const maj = held(''), min = held('m');
  // (a key written under its other name spells the chord on another letter: A♭ is V of C♯ minor written G♯, RR2D17)
  const fmt = (list: string[], rows: [number, number, string][]) => rows.map(([s, f, rn]) => {
    const key = practical(spellUp(R, s, f), list), there = pretty(spellUp(key, mod(7 - s, 7), mod(12 - f, 12)));
    return { key, numeral: rn, ...(there !== pretty(R) ? { written: there + t.kind } : {}) };
  });
  return { major: fmt(WRITTEN_MAJOR, maj), minor: fmt(WRITTEN_MINOR, min) };
}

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
