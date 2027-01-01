// Resolutions: where a chord goes when it resolves, by what it is (a dominant 7th, a ii, a leading-tone chord …),
// as the standard cadences and progressions teach them, the commonest first. Named from the chord's own root:
// G7 reads as V7, so G7 → C is V7 → I. Pure: no DOM.
import { mod } from '../core/cd';
import { readChord, type TypedChord } from './chordText';
import { pcOf, spellUp, tritoneLine } from './theory';

export interface Resolution {
  /** the chord it resolves to */
  chord: TypedChord;
  /** "V7 → I": the move read with the source as its usual degree */
  numerals: string;
  /** the move's standard name, and a line on why it works */
  term: string; about: string;
}

type Family = 'dom' | 'sus' | 'maj' | 'majColor' | 'min' | 'hdim' | 'dim7' | 'dim' | 'aug' | 'sus2';
/** [letter steps, half steps, the target's chord symbol, numerals, term, about] */
type Rule = [number, number, string, string, string, string];

const DOM: Rule[] = [
  [3, 5, '', 'V7 → I', 'Authentic cadence', 'The tritone closes in: the 3rd rises a half step to the new root, the ♭7 falls a half step to its 3rd.'],
  [3, 5, 'm', 'V7 → i', 'Authentic cadence, minor', 'The same pull into a minor home: the ♭7 falls a whole step to the ♭3.'],
  [1, 2, 'm', 'V7 → vi', 'Deceptive cadence', 'The leading tone rises to the tonic note as in V7 → I, but the bass steps up to vi: the phrase goes on instead of closing.'],
  [1, 1, '', 'V7 → ♭VI', 'Deceptive cadence to ♭VI', 'The leading tone rises as in V7 → I, but the bass steps up a half step to ♭VI: the deceptive cadence of a minor key (V7 → ♭VI), and in a major key a turn to the ♭VI borrowed from its parallel minor.'],
  // (its line names the chord at hand's own tritone: built in resolutions(), from tritoneLine)
  [-1, -1, '', '♭II7 → I', 'Tritone substitute', 'Read as ♭II7, it stands in for the V7 a tritone away, and resolves to the same I, its root sliding down a half step instead of falling a 5th.'],
];
const RULES: Record<Family, Rule[]> = {
  dom: DOM,
  sus: [
    [0, 0, '', 'Vsus4 → V', 'Suspension', 'The 4th falls a half step to the 3rd: the suspension resolves.'],
    [3, 5, '', 'Vsus4 → I', 'Sus dominant', 'In pop and modern jazz a sus chord does the dominant’s job on its own: its root falls a 5th to home.'],
    [3, 5, 'm', 'Vsus4 → i', 'Sus dominant, minor', 'The dominant’s job with no leading tone: its root falls a 5th to the minor home, and its 4th is home’s own root.'],
  ],
  maj: [
    [3, 5, '', 'V → I', 'Authentic cadence', 'The strongest close in tonal music: the root falls a 5th to home, the 3rd (the leading tone) rises to it.'],
    [4, 7, '', 'IV → I', 'Plagal cadence', 'The “Amen” close: the root rises a 5th to home, and the key’s 4th falls to its 3rd.'],
    [3, 5, 'm', 'V → i', 'Authentic cadence, minor', 'The major V of a minor key (its raised 7th) pulls into the minor home.'],
    [1, 2, 'm', 'V → vi', 'Deceptive cadence', 'Instead of falling home to I, the bass steps up to vi.'],
    [1, 1, '', 'V → ♭VI', 'Deceptive cadence to ♭VI', 'Instead of falling home, the bass steps up a half step to ♭VI: a minor key’s deceptive cadence (V → ♭VI).'],
    [1, 2, '', '♭VII → I', 'Mixolydian cadence', 'The rock close: up a whole step to home, as in ♭VI → ♭VII → I.'],
  ],
  // a major chord with a 7th, 6th or 9th and no ♭7 is a resting chord, I or IV, never a V: Cmaj7's B is ♯4 of F.
  // These chords differ in their notes (C6 has no 7th, Cadd9 no 6th), so the line on how the notes move is built
  // from the two chords' notes (noteByNote), after the lead given here.
  majColor: [
    [3, 5, 'maj7', 'Imaj7 → IVmaj7', 'Up a 4th', 'Home to the subdominant, the root up a 4th.'],
    [4, 7, '', 'IVmaj7 → I', 'Plagal cadence', 'The “Amen” close in a jazz color: the root rises a 5th to home.'],
    [5, 9, 'm7', 'Imaj7 → vi7', 'Relative minor', 'To its relative minor, a quiet change of mood.'],
  ],
  min: [
    [3, 5, '7', 'ii → V7', 'The ii–V', 'The root falls a 5th to the dominant: the first step of ii–V–I, the backbone of jazz and standards.'],
    [4, 7, '', 'iv → I', 'Minor plagal cadence', 'The minor iv: its ♭3 (the key’s ♭6) sinks a half step to the 5th of home. A wistful “Amen”.'],
    [4, 7, 'm', 'iv → i', 'Plagal cadence, minor', 'In a minor key, iv falls back to i: the minor “Amen”.'],
    [3, 5, 'm', 'vi → ii', 'Down a 5th', 'Minor to minor, the root a 5th lower: one step around the circle of 5ths.'],
  ],
  hdim: [
    [3, 5, '7', 'iiø7 → V7', 'Minor ii–V', 'The ii–V of a minor key (iiø7 → V7 → i). The root falls a 5th; the ♭5, the key’s ♭6, falls a half step to the dominant’s root, and the 7th falls to its 3rd, the leading tone.'],
    [1, 1, '', 'viiø7 → I', 'Leading-tone 7th', 'A dominant 9th without its root: every note steps into the major chord a half step up.'],
  ],
  dim7: [
    [1, 1, 'm', 'vii°7 → i', 'Leading-tone diminished 7th', 'Each note moves a step into the minor chord a half step up: the root rises to its root, the 𝄫7 falls to its 5th.'],
    [1, 1, '', 'vii°7 → I', 'Leading-tone diminished 7th', 'The same pull into a major home, borrowed from minor: the darkest way into I.'],
    [0, 0, '', '°7 → I', 'Common-tone diminished', 'A neighbor chord: the root holds and the other notes step back onto the major chord on it.'],
  ],
  dim: [
    [1, 1, '', 'vii° → I', 'Leading-tone triad', 'Its root, the leading tone, rises a half step to the root of the chord it leads to.'],
    [1, 1, 'm', 'vii° → i', 'Leading-tone triad, minor', 'The same pull into a minor home.'],
    [3, 5, '', 'ii° → V', 'Minor ii–V', 'In a minor key ii° leads to V, as ii does in major.'],
  ],
  aug: [
    [3, 5, '', 'V+ → I', 'Augmented dominant', 'The ♯5 pushes up a half step to the new 3rd; the root falls a 5th as a dominant’s does.'],
    [3, 5, 'm', 'V+ → i', 'Augmented dominant, minor', 'Into a minor home the ♯5 is held as the new ♭3.'],
  ],
  sus2: [
    [0, 0, '', 'sus2 → I', 'Suspension', 'The 2nd rises a whole step to the 3rd.'],
    [0, 0, 'm', 'sus2 → i', 'Suspension', 'The 2nd rises a half step to a minor 3rd.'],
  ],
};

/** what the chord is, from its tones above the root */
function family(c: TypedChord): Family | null {
  const f = new Set(c.formula);
  const h = (x: string) => f.has(x);
  if (h('3') && h('♭7')) return 'dom';
  if (h('4') && !h('3') && !h('♭3')) return 'sus';
  if (h('2') && !h('3') && !h('♭3')) return 'sus2';
  if (h('♭3') && h('♭5')) return h('♭7') ? 'hdim' : h('𝄫7') || h('6') ? 'dim7' : 'dim';
  if (h('3') && h('♯5')) return h('7') ? null : 'aug';        // a maj7♯5 is no dominant: no resolution of its own (RA13)
  if (h('3') && (h('7') || h('6') || h('9'))) return 'majColor';
  if (h('3')) return 'maj';
  if (h('♭3')) return 'min';
  return null;
}
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SIMPLE: Record<string, string> = { 'F♭': 'E', 'C♭': 'B', 'E♯': 'F', 'B♯': 'C' };
/** a dominant 7th's root as players write it: where its root is E♯, B♯, F♭ or C♭, or any of its notes would take a
 *  double sharp or flat, the flat name (the V7 of A♯ is F7, not E♯7; of D♯, B♭7, not A♯7 with its C𝄪) */
const plainDom = (v: string) => /𝄪|𝄫|♯♯|♭♭/.test([v, spellUp(v, 2, 4), spellUp(v, 4, 7), spellUp(v, 6, 10)].join()) || SIMPLE[v] ? FLAT[pcOf(v)] : v;

/** the chord a tritone substitute resolves to, as players write it: E7, read as ♭II7, stands for B♭7 and goes to E♭,
 *  A7 to A♭, B7 to B♭, D7 to D♭; not to the D♯, G♯, A♯ or C♯ the letter below would give, major chords read as
 *  keys of 9, 8, 10 and 7 sharps (RR3H2). The row beside it writes ♭VI with flats too */
const SUB_TARGET = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** the chord's resolutions, the commonest first. `own`: in a key, whether the key writes a major chord on this root
 *  itself (C♯ minor's V is G♯, so there A7 slides to G♯, not A♭) */
export function resolutions(c: TypedChord, own?: (root: string) => boolean): Resolution[] {
  const fam = family(c);
  if (!fam) return [];
  // a minor 7th goes to the dominant 7th (ii7 → V7); a plain minor triad to the plain V
  return RULES[fam].flatMap(([steps, semis, sym0, numerals, term, about]) => {
    const s7 = c.formula.includes('♭7');
    // (a sus chord resolves to the same chord with its 3rd: G7sus4 → G7, G9sus4 → G9, G13sus4 → G13, so only the 4th
    // moves, to the 3rd: decision 32)
    const susTo = c.formula.includes('13') ? '13' : c.formula.includes('9') ? '9' : '7';
    const sym = fam === 'min' && sym0 === '7' && !s7 ? '' : fam === 'sus' && steps === 0 && s7 ? susTo
      : fam === 'majColor' && !c.formula.includes('7') ? sym0.replace(/maj7|7/, '') : sym0;
    let root = spellUp(c.root, mod(steps, 7), mod(semis, 12));
    if (/♯♯|♭♭|𝄪|𝄫/.test(root)) root = FLAT[pcOf(root)];
    root = SIMPLE[root] ?? root;
    if (numerals === '♭II7 → I' && !own?.(root)) root = SUB_TARGET[pcOf(root)];
    const r = readChord(root + sym);
    const [n0, n1] = numerals.split(' → ').map(x => x.replace(/maj7|7/, ''));
    const nums = fam === 'majColor' ? `${n0}${c.name.slice(c.root.length).replace(/\/.*$/, '')} → ${n1}${sym === 'maj7' ? 'maj7' : sym === 'm7' ? '7' : ''}`
      : sym === sym0 ? numerals : sym === susTo && fam === 'sus' && steps === 0 && s7 ? `V${sym}sus4 → V${sym}` : numerals.replace('V7', 'V');
    if (!r.ok) return [];
    // a resting major chord's notes, and a tritone substitute's tritone, are named from the chord at hand
    const line = fam === 'majColor' ? `${about} ${noteByNote(c, r.chord)}`
      : numerals === '♭II7 → I' ? `${about} ${tritoneLine(plainDom(spellUp(root, 4, 7)), c.root)}` : about;
    return [{ chord: r.chord, numerals: nums, term, about: line }];
  });
}

// ---------------------------------------------------------------- how the notes move, from the two chords' notes
/** a chord member's name from its formula label: "1" → "root", "♭3" → "3rd", "9" → "9th", "♯11" → "♯11" */
export function memberName(label: string) {
  if (label === '1') return 'root';
  const m = label.match(/^([♯♭𝄫]?)(\d+)$/);
  if (!m) return label;
  const n = +m[2], th = n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
  // a 3rd, 5th or 7th is named so whatever its quality (Am's C is its 3rd); an altered tension keeps its sign
  return [3, 5, 7].includes(n) || !m[1] ? `${n}${th}` : `${m[1]}${n}`;
}
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
export const list = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
export interface NoteMove { from: string; to: string; by: number }
/** the move from one chord to another, note by note: the notes both hold stay; each other note goes to a note of
 *  the new chord by the shortest way, every note of the new chord reached where there are enough notes to do it.
 *  `held` and `moves` name members by their formula labels, `by` in signed half steps */
export function noteMoves(a: TypedChord, b: TypedChord): { held: [string, string][]; moves: NoteMove[] } {
  const pa = a.notes.map(pcOf), pb = b.notes.map(pcOf);
  const held: [string, string][] = [], moving: number[] = [];
  pa.forEach((p, i) => { const j = pb.indexOf(p); if (j >= 0) held.push([a.formula[i], b.formula[j]]); else moving.push(i); });
  const open = pb.map((p, j) => j).filter(j => !pa.includes(pb[j]));
  const dist = (x: number, y: number) => { const d = mod(y - x, 12); return d > 6 ? d - 12 : d; };
  // every assignment of the moving notes to the new chord's notes (at most a few of each): fewest of the new
  // chord's notes left unreached, then the least motion, then the first found
  let best: number[] = [], bestCost = Infinity;
  const go = (k: number, pick: number[]) => {
    if (k === moving.length) {
      const cost = 100 * open.filter(j => !pick.includes(j)).length + pick.reduce((s, j, i) => s + Math.abs(dist(pa[moving[i]], pb[j])), 0);
      if (cost < bestCost) { bestCost = cost; best = [...pick]; }
      return;
    }
    for (let j = 0; j < pb.length; j++) go(k + 1, [...pick, j]);
  };
  go(0, []);
  const moves = moving.map((i, k) => ({ from: a.formula[i], to: b.formula[best[k]], by: dist(pa[i], pb[best[k]]) }));
  return { held, moves };
}
/** "Note by note: the root and 3rd stay, as the new 5th and 7th; the 5th steps down to the new root …" */
export function noteByNote(a: TypedChord, b: TypedChord) {
  const { held, moves } = noteMoves(a, b);
  const stay = held.length === 0 ? '' : held.length >= 3 ? `${WORDS[held.length]} notes stay`
    : `the ${list(held.map(h => memberName(h[0])))} ${held.length === 1 ? 'stays' : 'stay'}, as the new ${list(held.map(h => memberName(h[1])))}`;
  const go = moves.map(m => `the ${memberName(m.from)} ${Math.abs(m.by) <= 2 ? 'steps' : 'moves'} ${m.by > 0 ? 'up' : 'down'} to the new ${memberName(m.to)}`);
  const parts = [stay, list(go)].filter(Boolean).join('; ');
  return `Note by note: ${parts}.`;
}

// ---------------------------------------------------------------- read in a home key
// The table reads each move with its target as home (C → G as IV → I). In a key that names the move rightly only
// where the numerals hold there: in A minor C → G is III → VII, no plagal cadence, as C → Dm (III → iv) is no
// deceptive one. Elsewhere the move keeps what holds in any key: a dominant's pull onto the chord it points at, a
// leading-tone chord's onto the chord a half step up, a suspension; any other is named by its root motion.

/** the half steps above home of the degree a numeral names, as the table writes them (from the major scale, with
 *  its accidental): "♭VI" → 8, "vi" → 9, "I" → 0 */
const halfStepsOf = (num: string) => {
  const m = num.match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)/);
  if (!m) return null;
  const deg = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(m[2].toUpperCase());
  return mod([0, 2, 4, 5, 7, 9, 11][deg] + (m[1] === '♭' ? -1 : m[1] === '♯' ? 1 : 0), 12);
};
/** whether the move is what the table names it in this key: its target stands where the table's numeral puts it
 *  above home (the source follows, a fixed step from it). Compared in half steps, as a minor key writes its 7th
 *  degree VII where the table writes ♭VII: G → A in A minor is ♭VII → I, the Mixolydian close onto a Picardy A */
export function holdsInKey(r: Resolution, tonic: string, minor = false) {
  const t = r.numerals.split(' → ')[1] ?? '', to = halfStepsOf(t);
  // a major key's own diatonic minors (V → vi, vi → ii) are not a minor key's: there the deceptive cadence is V → VI
  if (minor && /^(ii|iii|vi)\b/.test(t)) return false;
  return to !== null && to === mod(pcOf(r.chord.root) - pcOf(tonic), 12);
}
const MOTION: Record<number, [string, string]> = {
  5: ['Down a 5th', 'The root falls a 5th (up a 4th): the strongest root motion, one step around the circle of 5ths.'],
  7: ['Up a 5th', 'The root rises a 5th: the circle of 5ths run backward, a softer, lighter move.'],
  2: ['Up a whole step', 'The root rises a whole step: no note is shared, every voice moves.'],
  1: ['Up a half step', 'The root rises a half step.'],
  10: ['Down a whole step', 'The root falls a whole step.'],
  11: ['Down a half step', 'The root slides down a half step.'],
};
/** an authentic cadence with either chord over another of its notes than its root: the bass does not fall a 5th, so it is no full close (an imperfect
 *  authentic cadence, as the textbooks have it). What the bass does is read from the two chords (F332, H6) */
export function imperfect(from: TypedChord, to: TypedChord): string {
  const low = from.bass ?? from.root, over = (c: TypedChord) => memberName(c.formula[c.notes.findIndex(n => pcOf(n) === pcOf(c.bass!))] ?? ''), up = (b: string) => { const d = mod(pcOf(b) - pcOf(low), 12); return d > 6 ? d - 12 : d; };
  const lead = `Not the full close, in which both chords stand on their roots: ${[from, to].filter(c => c.bass).map(c => `${c.name} is over its ${over(c)}`).join(' and ')}`;
  // (V7 over its 7th: the 7th falls to home's 3rd, so home comes over its 3rd)
  const iii = to.notes[1], at = from.formula[from.notes.findIndex(n => pcOf(n) === pcOf(low))], land = to.bass ?? (at === '♭7' ? iii : to.root), d = up(land);
  return `${lead}, and the bass ${d === 0 ? 'stays' : `${Math.abs(d) < 3 ? (d > 0 ? 'steps up' : 'steps down') : (d > 0 ? 'rises' : 'falls')} to ${land}`}${!to.bass && land !== to.root ? `, home over its 3rd (${to.name}/${land})` : ''}. Softer, and good inside a phrase.`;
}
/** the move named as it holds in a key where its numerals do not: what the chord itself does, or its root motion */
export function asMotion(c: TypedChord, r: Resolution, numbered = true): { term: string; about: string } {
  const fam = family(c), t = r.chord.name, iv = mod(pcOf(r.chord.root) - pcOf(c.root), 12);
  // (a secondary dominant is the dominant of a chord the key numbers; into any other chord, D♭7 → G♭ in C, it is that
  // chord's own dominant 7th: RR2E6. An augmented triad into one is named by its root motion)
  if (fam === 'dom' || fam === 'aug') {
    if (iv === 5 && !numbered) return fam === 'dom' ? { term: 'Dominant 7th', about: `Its 3rd rises a half step to ${r.chord.root}, its 7th falls to ${t}’s 3rd: for a moment ${t} is treated as home.` }
      : { term: MOTION[5][0], about: MOTION[5][1] };
    if (iv === 5) return { term: 'Secondary dominant', about: `Its 3rd rises a half step to ${r.chord.root}${fam === 'dom' ? `, its 7th falls to ${t}’s 3rd` : ''}: for a moment ${t} is treated as home.` };
    if (iv === 11) return { term: 'Tritone substitute', about: `It shares its tritone with the dominant 7th of ${t}, a tritone away, and resolves to ${t} with its root sliding down a half step.` };
    if (iv === 1 || iv === 2) return { term: 'Deceptive resolution', about: `It points at the chord a 5th below, but the bass steps up to ${t} instead.` };
  }
  // what holds in any key: a suspension settling, a leading-tone chord into the chord a half step up, a neighbor
  // a ii° or iiø7 falling a 5th onto a dominant points at the minor chord a 5th below that (B° → E in C: ii°–V of Am)
  if ((fam === 'dim' || fam === 'hdim') && iv === 5) return { term: 'Minor ii–V, applied',
    about: `${c.name} and ${t} make the ii–V of ${spellUp(r.chord.root, 3, 5)} minor: ${t} points on at ${spellUp(r.chord.root, 3, 5)}m.` };
  if (iv === 0 || ((fam === 'dim' || fam === 'dim7' || fam === 'hdim') && iv === 1)) return { term: r.term, about: r.about };
  const [term, about] = MOTION[iv] ?? [r.term, r.about];
  return { term, about };
}

// ---------------------------------------------------------------- chromatic moves of a major or minor triad
// The color shifts of film and late-Romantic harmony, as neo-Riemannian theory names them: the four chromatic
// mediants (same quality, root a 3rd away, one note shared), the slide (the 3rd kept, root and 5th a half step
// away) and the hexatonic pole (nothing kept, every voice a half step: the farthest triad a smooth move reaches).
export interface Chromatic { chord: TypedChord; term: string; about: string; level: 'intermediate' | 'advanced';
  /** the chord spelled by letter from this one (C♭, a major 3rd below E♭), where that takes no double flat or sharp */
  spelled?: TypedChord }
/** [letter steps, half steps, the target is minor, term, about, level]; from a major triad, then a minor one */
type CRule = [number, number, boolean, string, string, 'intermediate' | 'advanced'];
const MEDIANT_ABOUT = 'Same quality, the root a 3rd away, one note kept: a bright, cinematic shift.';
const MEDIANT_ABOUT_M = 'Same quality, the root a 3rd away, one note kept: a dark, shadowy shift.';
const CHROMATIC: Record<'' | 'm', CRule[]> = {
  '': [
    [2, 4, false, 'Chromatic mediant (major 3rd up)', MEDIANT_ABOUT, 'intermediate'],
    [5, 8, false, 'Chromatic mediant (major 3rd down)', MEDIANT_ABOUT, 'intermediate'],
    [2, 3, false, 'Chromatic mediant (minor 3rd up)', MEDIANT_ABOUT, 'intermediate'],
    [5, 9, false, 'Chromatic mediant (minor 3rd down)', MEDIANT_ABOUT, 'intermediate'],
    [0, 1, true, 'Slide', 'The 3rd is kept; root and 5th both slide up a half step, and major turns minor.', 'advanced'],
    [5, 8, true, 'Hexatonic pole', 'No note kept, yet every voice moves only a half step: the most distant triad a smooth move reaches. An eerie, uncanny sound in film scores.', 'advanced'],
  ],
  m: [
    [2, 4, true, 'Chromatic mediant (major 3rd up)', MEDIANT_ABOUT_M, 'intermediate'],
    [5, 8, true, 'Chromatic mediant (major 3rd down)', MEDIANT_ABOUT_M, 'intermediate'],
    [2, 3, true, 'Chromatic mediant (minor 3rd up)', MEDIANT_ABOUT_M, 'intermediate'],
    [5, 9, true, 'Chromatic mediant (minor 3rd down)', MEDIANT_ABOUT_M, 'intermediate'],
    [0, -1, false, 'Slide', 'The 3rd is kept; root and 5th both slide down a half step, and minor turns major.', 'advanced'],
    [2, 4, false, 'Hexatonic pole', 'No note kept, yet every voice moves only a half step: the most distant triad a smooth move reaches.', 'advanced'],
  ],
};
/** a major or minor triad's chromatic moves (none for any other chord) */
export function chromaticMoves(c: TypedChord): Chromatic[] {
  const f = c.formula.join(' '), kind = f === '1 3 5' ? '' : f === '1 ♭3 5' ? 'm' : null;
  if (kind === null) return [];
  return CHROMATIC[kind].flatMap(([steps, semis, minor, term, about, level]) => {
    const by = spellUp(c.root, mod(steps, 7), mod(semis, 12)), s = readChord(by + (minor ? 'm' : ''));
    let root = by;
    if (/♯♯|♭♭|𝄪|𝄫/.test(root)) root = FLAT[pcOf(root)];
    root = SIMPLE[root] ?? root;
    const r = readChord(root + (minor ? 'm' : ''));
    const spelled = s.ok && root !== by && !s.chord.notes.some(n => /♯♯|♭♭|𝄪|𝄫/.test(n)) ? { spelled: s.chord } : {};
    return r.ok ? [{ chord: r.chord, term, about, level, ...spelled }] : [];
  });
}
