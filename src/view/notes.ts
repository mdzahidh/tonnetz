// A note on its own: the chords built on it (any key), and what it is in the home key (its degree, its role
// in Zahid's notes, the key's chords that hold it, the key's own chords on it, what it means when it is off
// the scale). Pure: no DOM. Chord spellings and the lattice shapes follow the map: the 5-limit lattice,
// (a, b) = 3ᵃ·5ᵇ, fifths → and major thirds ↗.
import majorJson from '../../reference/key-story/data/major.json';
import minorJson from '../../reference/key-story/data/minor.json';
import { mod, type Pt } from '../core/cd';
import { pretty, spellUp, halfStepsUp } from '../models/note';
import { stepRatio } from './theory';
import { MODE, modeLabel, scaleOf, type Key } from '../models/scales';
import { degreeIn, numeralOf, type Quality } from '../models/numerals';
import { inKey } from './transitions';
import { keyChords, ownTriads } from '../models/keyChords';
import { tonesOf } from '../models/chordText';

// ---------------------------------------------------------------- the note in the key
interface MajorNote { deg: string; pc: number; ratio: [number, number] }
interface MinorNote { deg: string; pc: number; ratio: [number, number] }
const MAJ = (majorJson as unknown as { notes: MajorNote[] }).notes, MIN = (minorJson as unknown as { notes: MinorNote[] }).notes;
const cents = ([n, d]: [number, number]) => Math.round(1200 * Math.log2(n / d));

/** what a note off the scale usually means, by half steps above the tonic: standard teaching. Each reading of the
 *  pitch (♭2 or ♯1) has its own line, and the note's line says first what it is as spelled, by the degree its
 *  heading gives (numbered against the major scale in either mode, decision 2) */
const OFF: Record<'' | 'm', Record<number, [string, string][]>> = {
  '': {
    1: [['♭2', 'the Neapolitan’s root and the Phrygian color'], ['♯1', 'it leads up to 2: the 3rd of V7/ii']],
    3: [['♭3', 'the blue note, and the 3rd of the parallel minor (modal mixture: i, ♭III, ♭VI)'], ['♯2', 'it leads up to 3: the 3rd of V7/iii']],
    6: [['♯4', 'the Lydian 4th, and the leading tone of V: the 3rd of V7/V'], ['♭5', 'the blues’ passing note']],
    8: [['♭6', 'borrowed from the parallel minor (iv, ♭VI)'], ['♯5', 'it leads up to 6: the 3rd of V7/vi']],
    10: [['♭7', 'the Mixolydian 7th and the blues’ ♭7; the root of the borrowed ♭VII (♭VII → I, sometimes called the Mixolydian cadence), and the 7th of I7 (V7/IV)']],
  },
  m: {
    1: [['♭2', 'the Neapolitan’s root (♭II) and the Phrygian color']],
    4: [['3', 'the Picardy third, the parallel major’s 3rd; and the 3rd of V7/iv, where it leads up to 4']],
    6: [['♭5', 'the blue note'], ['♯4', 'it leads up to 5: the 3rd of V7/V']],
    9: [['6', 'the raised 6th of melodic minor and Dorian: it makes iv major (IV)']],
    11: [['7', 'the raised 7th of harmonic minor: the leading tone, a half step below home. It makes V and V7, the real pull home']],
  },
};
/** a note off the scale, said as spelled: its own reading first, then the other */
function offLine(key: Key, s: number, degree: string) {
  const rs = OFF[key.kind][s];
  if (!rs) return undefined;
  const mine = rs.find(([d]) => d === degree), own = mine ?? rs[0], others = rs.filter(r => r !== own);
  // spelled another way (D♯ in C, ♯2): the same pitch as the reading that has a line, said so
  return (mine ? `${own[0]}: ${own[1]}.` : `${degree}, the same pitch as ${own[0]}: ${own[1]}.`) + others.map(([d, t]) => ` As ${d}, ${t}.`).join('');
}
/** a note of the key: its scale-degree name and its tendency, as harmony textbooks teach them (decision 3, RR4.4),
 *  by half steps above the tonic. The notes' own roles are not shown: they are metaphors (K33) */
const DEGREE: Record<'' | 'm', Record<number, [string, string]>> = {
  '': { 0: ['tonic', 'home, at rest'], 2: ['supertonic', 'tends to 1'], 4: ['mediant', 'stable; makes the key major'],
    5: ['subdominant', 'tends down a half step to 3'], 7: ['dominant', 'stable'], 9: ['submediant', 'tends down to 5'],
    11: ['leading tone', 'a half step under the tonic; tends up to 1'] },
  m: { 0: ['tonic', 'home, at rest'], 2: ['supertonic', 'tends to 1'], 3: ['mediant', 'stable; makes the key minor'],
    5: ['subdominant', 'tends down to ♭3'], 7: ['dominant', 'stable'], 8: ['submediant', 'tends down a half step to 5'],
    10: ['subtonic', 'a whole step under the tonic; no leading-tone pull'] },
};
/** the order the key's chords are listed in, the most used first (classical numerals, as numeralOf writes them) */
const COMMON: Record<'' | 'm', string> = { '': 'I IV V V7 vi ii iii vii°', m: 'i iv V V7 VI III VII v ii°' };
const inUse = (key: Key): [string, Quality][] => { const own = keyChords(key), all = [...own, ...own.filter(c => c.at === 7 && c.q === '').map(c => ({ ...c, q: '7' as const }))];
  return COMMON[key.kind].split(' ').map(n => all.find(c => numeralOf(key, c.root, c.q) === n)!).map(c => [c.root, c.q]); };
const ROLE = ['root', '3rd', '5th', '7th'];
const notesOf = (root: string, q: string) => tonesOf(q).map(([s, f]) => spellUp(root, s, f));

export interface NoteInKey {
  degree: string; onScale: boolean; off?: string;
  /** a note of the key: its scale-degree name and tendency (standard terms) */
  name?: string; tendency?: string; ratio?: [number, number]; cents?: number;
  /** the key's chords that hold the note, most common first, and its part in each */
  inChords: { chord: string; numeral: string; root: string; quality: Quality; part: string }[];
  /** the key's own chords on the note (on the scale only): triad and 7th */
  onIt: { chord: string; numeral: string; root: string; quality: Quality | 'maj7' | 'm7' | 'ø7' }[];
  facts: string[];
}
export function noteInKey(key: Key, note: string): NoteInKey {
  const s = halfStepsUp(key.tonic, note), degree = pretty(degreeIn(key, note));   // 𝄫7, as the map writes it
  const onScale = inKey(key, [note], true);
  const out: NoteInKey = { degree, onScale, inChords: [], onIt: [], facts: [] };
  if (!onScale && !key.mode) out.off = offLine(key, s, degree);
  // its pure ratio, from the notes' data (written for C major and A minor), and its degree's name and tendency
  const d = key.kind === '' ? MAJ.find(n => n.pc === s) : MIN.find(n => mod(n.pc - 9, 12) === s);
  if (d && !key.mode) Object.assign(out, { ratio: d.ratio, cents: cents(d.ratio) });
  // (with a mode as home the textbook tendencies, which lean on a leading tone, are not claimed: only home is)
  const dn = onScale && (!key.mode || s === 0) ? DEGREE[key.kind][s] : undefined;
  if (dn) Object.assign(out, { name: dn[0], tendency: dn[1] });
  // the key's chords that hold it, as spelled: in A minor A♭ is no tone of E (V); G♯ is (RB6)
  const common: [string, Quality][] = key.mode ? ownTriads(key).map(y => [y.root, y.q]) : inUse(key);
  for (const [root, q] of common) {
    const ns = notesOf(root, q), i = ns.findIndex(n => pretty(n) === pretty(note));
    if (i >= 0) out.inChords.push({ chord: root + q, numeral: numeralOf(key, root, q), root, quality: q, part: ROLE[i] });
  }
  // the key's own chords on it: stack the scale's 3rds (natural minor; V and V7 on 5 in minor too)
  if (onScale) {
    const scale = scaleOf(key), d = scale.indexOf(s);
    const up = (k: number) => mod(scale[(d + k) % 7] - s, 12), [t3, t5, t7] = [up(2), up(4), up(6)];
    const q: Quality = t3 === 4 ? '' : t5 === 6 ? '°' : 'm';
    const q7 = q === '' ? (t7 === 11 ? 'maj7' : '7') : q === 'm' ? 'm7' : 'ø7';
    const tri = numeralOf(key, note, q);
    out.onIt.push({ chord: note + q, numeral: tri, root: note, quality: q },
      { chord: note + q7, numeral: tri.replace(/°$/, 'ø') + (q7 === 'maj7' ? 'maj7' : '7'), root: note, quality: q7 });
    // (and the key's V, which the chords that hold the note list too: RR2E15)
    if (key.kind === 'm' && !key.mode && s === 7) out.onIt.push({ chord: note, numeral: 'V', root: note, quality: '' }, { chord: note + '7', numeral: 'V7', root: note, quality: '7' });
  }
  // facts
  const name = pretty(note);
  if (s === 0) out.facts.push(`Home: every chord of the key is heard against ${name}.`);
  if (key.mode && s === MODE[key.mode].own[1]) out.facts.push(`The ${MODE[key.mode].own[2]}: the note that makes the mode ${modeLabel(key.mode)}.`);
  const tt = key.mode ? [] : key.kind ? [2, 8] : [11, 5];
  if (tt.includes(s)) out.facts.push(key.kind
    ? `One end of the natural minor’s tritone (2–♭6), the one in ii° and iiø7: ♭6 falls to 5, so it leads to the dominant. V7’s own tritone takes the raised 7th: 7–4.`
    : `One end of the scale’s tritone (7–4): the restless interval in V7 and vii° that pulls home.`);
  if (key.kind && !key.mode && s === 10) out.facts.push(`Raised a half step it becomes the leading tone (as in the minor key’s V).`);
  // (its pure pitch is not said here: the notes' ratio is chosen by pitch class, and a key holds two Ds, 9/8 and 10/9.
  // The Advanced panel reads it from the lattice point clicked: purePitch. Finding N5)
  return out;
}

/** the name a lattice point (da, db) steps from home goes by on the lattice: a 5th is four letters up, a major 3rd two
 *  (the 3ᵃ·5ᵇ spelling the map's points carry) */
export const latticeName = (home: string, da: number, db: number) => pretty(spellUp(home, mod(4 * da + 2 * db, 7), mod(7 * da + 4 * db, 12)));
const sup = (k: number) => String(k).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
const latticeOf = (da: number, db: number) => [da ? `3${da === 1 ? '' : sup(da)}` : '', db ? `5${db === 1 ? '' : sup(db)}` : ''].filter(Boolean).join('·') || '1';
/** a pure pitch against its fret, said one way only: the pure note above or below the fret (RR2E12) */
export const againstFret = (dev: number) => Math.abs(dev) < 0.05 ? 'the pure note is on it' : `the pure note is ${Math.abs(dev).toFixed(1)}¢ ${dev > 0 ? 'above' : 'below'} it`;
const measure = (da: number, db: number) => {
  const [num, den] = stepRatio([da, db]), c = 1200 * Math.log2(num / den), et = mod(7 * da + 4 * db, 12) * 100;
  return { num, den, c, et, dev: ((c - et + 1800) % 1200) - 600 };
};
/** The Advanced map's hover on a note: the lattice point's ratio above home, its cents and its fret (named by the
 *  point's own lattice spelling: the ratio is that point's, RR2E7) */
export function pureHover([da, db]: Pt, home: string, nm: string): string {
  const { num, den, c, et, dev } = measure(da, db);
  return `${nm}: ${num}/${den} (${latticeOf(da, db)} on the lattice) above ${home}, ${c.toFixed(1)}¢, octaves folded; its fret is ${et}¢: ${againstFret(dev)}`;
}

/** A note's pure pitch, for the Advanced note panel (N5): read from the lattice point clicked, (da, db) steps of a
 *  fifth and a major 3rd from home, so the key's two Ds differ (the D of V, 3², is 9/8, 203.9¢; the D of ii, 5·3⁻²,
 *  is 10/9, 182.4¢). The ratio folded into the octave, its cents, the harmonic it is where the steps all go one way,
 *  and how far its fret (12-TET) lies from it. Where the point's lattice name is not the name the panel is titled by
 *  (D over C𝄪 in F♯ major; A minor's lower G♯, on the lattice A♭, 48/25, a diminished octave, where the leading tone's own
 *  point is 15/8), that is said first, so no ratio is given as another note's (RR2E7). */
export function purePitch(da: number, db: number, home: string, nm: string): string[] {
  if (!da && !db) return ['Home: 1/1.'];
  const lattice = latticeOf(da, db), { num, den, c, et, dev } = measure(da, db), lat = latticeName(home, da, db);
  const n = 3 ** Math.abs(da) * 5 ** Math.abs(db);
  const ord = (k: number) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`;
  const out = lat === pretty(nm) ? [] : [`On the lattice this point is ${lat}: the same fret as ${nm}, reached by another chain of 5ths and 3rds, so its pure pitch is ${lat}’s.`];
  // (a point on home's own fret is a comma from it: said as that, not as 1178.5¢ above it; RB9)
  const comma = et === 0 && Math.abs(dev) > 1, side = dev < 0 ? 'below' : 'above';
  out.push(comma ? `From ${home}: ${num}/${den} (${lattice} on the lattice), a comma (${Math.abs(dev).toFixed(1)}¢) ${side} ${home}.`
    : `From ${home}: ${num}/${den} (${lattice} on the lattice), ${c.toFixed(1)}¢ above ${home}, octaves folded.`);
  // (a harmonic number only while it teaches: up to the 15th, as 3, 5, 9, 15; the 225th says nothing: RB9)
  // (named by the point's own name, which the ratio belongs to)
  if (n > 1 && n <= 15 && da >= 0 && db >= 0) out.push(`${lat} is the ${ord(n)} harmonic of ${home}, folded into the octave.`);
  else if (n > 1 && n <= 15 && da <= 0 && db <= 0) out.push(`${home} is the ${ord(n)} harmonic of ${lat}: ${lat} lies under home.`);
  out.push(comma ? `Its fret is ${home}’s own: 12-TET folds the comma away.` : `Its fret is ${et}¢ above ${home}: ${againstFret(dev)}.`);
  return out;
}
