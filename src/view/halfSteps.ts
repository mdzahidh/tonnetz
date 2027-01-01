// Half-step moves: one note of a chord moves a half step, up or down, and the rest stay. For a triad these are
// the map's P and L (R moves a whole step); for a 7th chord or any other, they are the smoothest changes there are
// (VL 1). A move is kept when the notes it gives make a chord with a name. Pure: no DOM.
import { mod } from '../core/cd';
import { CHORD_TYPES } from '../models/chordTypes';
import { readChord, stepsOf, type TypedChord } from '../models/chordText';
import { pcOf, pretty, isDouble, FLATS, SHARPS } from '../models/note';

export interface HalfStep {
  /** the note that moves, as spelled in the chord, and where it goes (♯ up, ♭ down) */
  from: string; to: string; dir: 1 | -1;
  /** the chord it makes, named from its own root, and its type's name ("major 7th") */
  chord: TypedChord; kind: string;
  /** the known move it is, where it is one (a line cliché, a suspension …); null: correct, but rarely used */
  use: Use | null;
}
/** a move in common use: its name, a line on what it does, and (where the chords read better under other names
 *  for it, as Dm7 → F7 is F6 → F7) those names */
export interface Use { name: string; about: string; as?: string }

/** the chord types a move can land on: the app's own, then common 7ths it has no card for (named here only) */
const TYPES: { sym: string; name: string; frets: number[] }[] = [
  ...CHORD_TYPES.map(t => ({ sym: t.sym, name: t.name, frets: t.tones.map(x => x[2]) })),
  { sym: '+7', name: 'augmented 7th', frets: stepsOf('+7') }, { sym: 'mMaj7', name: 'minor-major 7th', frets: stepsOf('mMaj7') },
  { sym: '7sus4', name: 'dominant 7th sus4', frets: stepsOf('7sus4') }, { sym: '7♭5', name: 'dominant 7th ♭5', frets: stepsOf('7♭5') },
  { sym: '+maj7', name: 'augmented major 7th', frets: stepsOf('+maj7') },
];
const key = (xs: number[]) => [...new Set(xs.map(x => mod(x, 12)))].sort((a, b) => a - b).join();

/** the chord these pitch classes make, named from one of them: the old root kept where it can be, else the
 *  commonest type (the order of TYPES: triads, then 7ths, …); null where no type fits */
function nameOf(pcs: number[], spelled: Map<number, string>, oldRoot: number): { chord: TypedChord; kind: string } | null {
  const fits = pcs.flatMap(r => {
    const i = TYPES.findIndex(t => key(t.frets) === key(pcs.map(p => p - r)));
    return i >= 0 ? [[r, i] as const] : [];
  });
  if (!fits.length) return null;
  const [r, i] = fits.sort((a, b) => (+(b[0] === oldRoot) - +(a[0] === oldRoot)) || a[1] - b[1])[0];
  // its root spelled as the chord has it, or as a sharp or a flat: whichever spells the chord with the fewest
  // accidentals (F♯m6, not G♭m6; B♭add9, not A♯add9)
  const tries = [...new Set([spelled.get(r)!, SHARPS[r], FLATS[r]])].map(n => readChord(n + TYPES[i].sym))
    .flatMap(x => (x.ok ? [x.chord] : []));
  const best = tries.sort((a, b) => accidentals(a) - accidentals(b))[0];
  return best ? { chord: best, kind: TYPES[i].name } : null;
}
const accidentals = (c: TypedChord) => c.notes.join('').replace(/[^♯♭𝄪𝄫]/g, '').length + (/[𝄪𝄫]/.test(c.notes.join('')) ? 2 : 0);
/** a note without a double sharp or flat (B𝄫 is A) */
const plain = (n: string) => (isDouble(n) ? FLATS[pcOf(n)] : n);

// ---- which moves are in common use: standard teaching, as patterns over chord types. Same root unless said;
// either direction. A chord is read under every name it has (Dm7 is also F6), so a move counts where any
// reading fits a pattern
// a line is [the pair's first chord → its second, the way back] where the two directions read differently
const SAME: [string, string[][], string | [string, string]][] = [
  ['Major ↔ minor', [['', 'm'], ['7', 'm7'], ['6', 'm6'], ['maj7', 'mMaj7']], 'The 3rd moves a half step: the parallel major or minor (P on the map).'],
  ['Suspension', [['sus4', ''], ['7sus4', '7'], ['sus2', 'm']], 'A suspended note settles onto the 3rd, or the 3rd moves off to a suspension (up to the 4th, down to the 2nd).'],
  ['Line cliché', [['', '+'], ['+', '6'], ['6', '7'], ['m', 'mMaj7'], ['mMaj7', 'm7'], ['m7', 'm6']],
    'One voice walks by half steps inside a held chord: 5 ♯5 6 ♭7 over major, 1 7 ♭7 6 over minor.'],
  ['Major 7th ↔ dominant', [['maj7', '7']], ['The 7th drops a half step: a major 7th chord becomes a dominant 7th, which leans a 5th down (Cmaj7 → C7, the V7 of F).',
    'The ♭7 rises a half step to the major 7th: the dominant loses its pull and comes to rest.']],
  ['Altered 5th', [['7', '+7'], ['7', '7♭5']], 'The dominant’s 5th bends up or down a half step toward the next chord: jazz.'],
  ['Half-diminished ↔ minor 7th', [['ø7', 'm7']], 'The 5th moves: ii of a minor key and ii of a major key.'],
  ['Half- ↔ fully diminished', [['ø7', '°7']], 'The 7th moves: the half-diminished 7th is vii in a major key (ii in a minor one), the fully diminished 7th vii in harmonic minor.'],
  ['Diminished ↔ minor', [['°', 'm']], ['The 5th rises a half step: a passing diminished chord settles to minor.',
    'The 5th falls a half step: the minor chord darkens to diminished, and wants to move on.']],
];
type Reading = { r: number; sym: string };
/** the pattern the move fits, read first under the names shown (roots r0 and r1), then under any other */
function useOf(from: number[], to: number[], r0: number, r1: number): (Use & { x?: Reading; y?: Reading }) | null {
  const a = readings(from), b = readings(to), shown = (x: Reading, y: Reading) => +(x.r === r0 && y.r === r1);
  const hits = SAME.flatMap(([name, pairs, ab], k) => a.flatMap(x => b.flatMap(y => {
    if (x.r !== y.r) return [];
    const fwd = pairs.some(([p, q]) => x.sym === p && y.sym === q), back = pairs.some(([p, q]) => x.sym === q && y.sym === p);
    return fwd || back ? [{ name, about: typeof ab === 'string' ? ab : ab[fwd ? 0 : 1], x, y, k }] : [];
  })));
  hits.sort((u, w) => shown(w.x, w.y) - shown(u.x, u.y) || u.k - w.k);
  if (hits.length) { const { k: _k, ...h } = hits[0]; return h; }
  for (const x of a) for (const y of b) {
    if ((x.sym === '°7' && y.sym === '7') || (x.sym === '7' && y.sym === '°7'))
      return { name: 'Diminished 7th ↔ dominant 7th', about: 'A °7 is a 7♭9 without its root: one note of it moves, and a dominant 7th stands in its place.' };
    if ((x.sym === '' && y.sym === 'm' && y.r === mod(x.r + 4, 12)) || (x.sym === 'm' && y.sym === '' && x.r === mod(y.r + 4, 12)))
      return { name: 'L (leading-tone exchange)', about: 'The root of a major chord falls a half step: the minor chord a 3rd above (C → Em).' };
  }
  return null;
}
/** every name a set of pitch classes has: (root, type) */
const readings = (pcs: number[]): Reading[] => pcs.flatMap(r => TYPES.filter(t => key(t.frets) === key(pcs.map(p => p - r))).map(t => ({ r, sym: t.sym })));

/** every half-step move of a chord that lands on a named chord, its notes in order, up before down */
export function halfSteps(c: TypedChord): HalfStep[] {
  const notes = [...new Map(c.notes.map(n => [pcOf(n), plain(n)])).values()], pcs = notes.map(pcOf), root = pcOf(c.root);
  const out: HalfStep[] = [];
  notes.forEach((n, i) => {
    for (const dir of [1, -1] as const) {
      const to = mod(pcs[i] + dir, 12);
      if (pcs.includes(to)) continue;                  // it would double a note: a smaller chord, not a move
      const next = pcs.map((p, j) => (j === i ? to : p));
      const spelled = new Map(notes.map((m, j) => [pcs[j], m] as const));
      spelled.delete(pcs[i]); spelled.set(to, (dir > 0 ? SHARPS : FLATS)[to]);
      const named = nameOf(next, spelled, root);
      if (!named?.chord) continue;
      let chord: TypedChord = named.chord;
      // the moved note as the new chord spells it (A → B♭ in B♭add9)
      const u = useOf(pcs, next, root, pcOf(chord.root));
      // the names the pattern read the chords under, where they are not the ones shown (Dm7 → F7 is F6 → F7),
      // each root spelled as its chord has it
      let use: Use | null = null;
      if (u) {
        const { x, y, ...rest } = u;
        use = rest;
        if (x && y && (x.r !== root || y.r !== pcOf(chord.root))) {
          // one root, one spelling: the chord's before the move
          const nm = (rd: Reading) => pretty(notes.find(m => pcOf(m) === rd.r) ?? chord.notes.find(m => pcOf(m) === rd.r) ?? FLATS[rd.r]) + rd.sym;
          use.as = `${nm(x)} → ${nm(y)}`;
          // (the row is named as its term reads it: D°7 → Fø7, not → A♭m6, the same notes under another name)
          const asY = readChord(nm(y));
          if (asY.ok && asY.chord.notes.length === chord.notes.length && asY.chord.notes.every(m => next.includes(pcOf(m)) && !isDouble(m))) chord = asY.chord;
        }
      }
      out.push({ from: pretty(n), to: pretty(chord.notes.find(m => pcOf(m) === to) ?? spelled.get(to)!), dir, chord, kind: named.kind, use });
    }
  });
  return out;
}
