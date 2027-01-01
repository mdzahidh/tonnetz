// A chord typed as plain text: a lead-sheet symbol (Cmaj7, F#m7b5, G7/B, C7(b9,#11)) or its notes from the
// bottom (C E G Bb). Pure: no DOM. Each tone is placed on the lattice by its interval from the root as
// spelled (letter steps and frets), which picks one just ratio 3ᵃ·5ᵇ: the same ratios the note panel's
// chords use, so a typed C7 and the panel's C7 have the same shape.
import { fixed } from './fixed';
import { mod, type Pt } from '../core/cd';
import { CHORD_TYPES, type ChordType } from './chordTypes';
import { MAJOR, TWIN, halfStepsUp, isDouble, isOdd, lettersUp, pcOf, pretty, spellUp } from './note';

/** an interval by [letter steps, frets] → its lattice step (a, b) = 3ᵃ·5ᵇ */
const LATTICE: Record<string, Pt> = {
  '0,0': [0, 0],                                    // 1
  '1,1': [-1, -1], '1,2': [2, 0], '1,3': [1, 2],    // m2 16/15 · M2 9/8 · A2 (♯9) 75/64
  '2,3': [1, -1], '2,4': [0, 1],                    // m3 6/5 · M3 5/4
  '3,5': [-1, 0], '3,6': [2, 1],                    // P4 4/3 · A4 (♯11) 45/32
  '4,6': [2, -2], '4,7': [1, 0], '4,8': [0, 2],     // d5 36/25 (two minor 3rds) · P5 3/2 · A5 25/16
  '5,8': [0, -1], '5,9': [-1, 1],                   // m6 (♭13) 8/5 · M6 5/3
  '6,9': [3, -3], '6,10': [2, -1], '6,11': [1, 1],  // d7 216/125 (three minor 3rds) · m7 9/5 · M7 15/8
};
/** the same intervals named as scale degrees above the root */
const DEGREE: Record<string, string> = {
  '0,0': '1', '1,1': '♭2', '1,2': '2', '1,3': '♯2', '2,3': '♭3', '2,4': '3', '3,5': '4', '3,6': '♯4',
  '4,6': '♭5', '4,7': '5', '4,8': '♯5', '5,8': '♭6', '5,9': '6', '6,9': '𝄫7', '6,10': '♭7', '6,11': '7',
};
/** an interval's lattice step: the table's, or else the simplest 3ᵃ·5ᵇ with that spelling */
export function latticeOf(steps: number, frets: number): Pt {
  const k = `${mod(steps, 7)},${mod(frets, 12)}`;
  if (LATTICE[k]) return LATTICE[k];
  for (let r = 1; r < 12; r++) for (let a = -r; a <= r; a++) for (const b of [r - Math.abs(a), Math.abs(a) - r])
    if (mod(4 * a + 2 * b, 7) === mod(steps, 7) && mod(7 * a + 4 * b, 12) === mod(frets, 12)) return [a, b];
  return [0, 0];
}

const ACC: Record<string, string> = { '': '', '#': '♯', '♯': '♯', b: '♭', '♭': '♭', '##': '♯♯', '♯♯': '♯♯', '𝄪': '♯♯', bb: '♭♭', '♭♭': '♭♭', '𝄫': '♭♭' };
const NOTE = /^([A-Ga-g])(𝄪|𝄫|##|bb|♯♯|♭♭|#|b|♯|♭)?/;
/** a note at the start of s, as [its name (C, B♭, F♯♯), the characters read] */
function readNote(s: string): [string, number] | null {
  const m = s.match(NOTE);
  return m ? [m[1].toUpperCase() + ACC[m[2] ?? ''], m[0].length] : null;
}
const isNote = (s: string) => { const r = readNote(s); return !!r && r[1] === s.length; };
/** the interval from a root up to a note, as [letter steps, frets] */
const interval = (root: string, n: string): [number, number] => [lettersUp(root, n), halfStepsUp(root, n)];

// the degrees a symbol can name: [letter steps, frets] above the root
const DEG: Record<string, [number, number]> = {
  '1': [0, 0], '2': [1, 2], b3: [2, 3], '3': [2, 4], '4': [3, 5], b5: [4, 6], '5': [4, 7], '#5': [4, 8],
  '6': [5, 9], bb7: [6, 9], b7: [6, 10], '7': [6, 11],
  b9: [1, 1], '9': [1, 2], '#9': [1, 3], '11': [3, 5], '#11': [3, 6], b13: [5, 8], '13': [5, 9],
};
const ORDER = ['1', '2', 'b3', '3', '4', 'b5', '5', '#5', '6', 'bb7', 'b7', '7', 'b9', '9', '#9', '11', '#11', 'b13', '13'];
const label = (d: string) => d === 'bb7' ? '𝄫7' : d.replace('b', '♭').replace('#', '♯');

export interface TypedChord {
  name: string;          // as typed, with ♯ and ♭: "F♯m7♭5", "Am7/G"
  root: string;          // "F♯"
  notes: string[];       // spelled from the root, the root first (an added bass note last)
  formula: string[];     // "1 ♭3 ♭5 ♭7"
  shape: Pt[];           // each tone's lattice step from the root, the root first
  bass?: string;         // the note after a slash, or the lowest note listed
  type?: ChordType;      // the panel's chord type with the same tones, if any
  unnamed?: true;        // notes typed that spell no chord the app can name, in any inversion (C D♭ D)
  foreignBass?: true;    // the bass after a slash is not one of the chord's notes (G7/C♯): added to the chord
  written?: string;      // a slash chord read as the chord its notes make over the bass: C/A is Am7, written C/A
}
export type ReadResult = { ok: true; chord: TypedChord } | { ok: false; error: string };

const fail = (error: string): ReadResult => ({ ok: false, error });
/** the chord type whose tones above `root` are exactly these frets */
export const typeOf = (frets: number[]) => {
  const key = (xs: number[]) => [...new Set(xs.map(x => mod(x, 12)))].sort((a, b) => a - b).join();
  return CHORD_TYPES.find(c => key(c.tones.map(t => t[2])) === key(frets));
};
function build(name: string, root: string, tones: [string, number, number][], bass?: string): TypedChord {
  return {
    name, root, bass,
    notes: tones.map(([, s, f]) => pretty(spellUp(root, s, f))),
    formula: tones.map(t => t[0]),
    shape: tones.map(([, s, f]) => latticeOf(s, f)),
    type: typeOf(tones.map(t => t[2])),
  };
}

/** read a typed chord: a symbol, or two or more notes separated by spaces or commas */
export function readChord(text: string): ReadResult {
  const t = text.trim();
  if (!t) return fail('');
  const toks = t.split(/[\s,]+/).filter(Boolean);
  if (toks.length > 1 && toks.every(isNote)) return fromNotes(toks.map(x => readNote(x)![0]));
  return fromSymbol(toks.join(''));
}

/** the chord a name or its notes spell, or null */
export const chordOf = (name: string) => { const r = readChord(name); return r.ok ? r.chord : null; };
/** a chord's half steps above its root, in the order of its formula, by its symbol (“maj7”: 0 4 7 11) */
export const stepsOf = (sym: string) => { const c = chordOf('C' + sym); if (!c) throw new Error(`no chord type: ${sym}`); return c.notes.map(pcOf); };
/** its tones, each as letters and half steps above the root (a 3rd: 2 and 4, or 2 and 3) */
export const tonesOf = (sym: string) => chordOf('C' + sym)!.notes.map((n): [number, number] => [lettersUp('C', n), halfStepsUp('C', n)]);
/** its place on the map, from its root */
export const latticeShape = (sym: string) => chordOf('C' + sym)!.shape;
/** the symbol of the type these half steps are, if it has a name */
export const isNamed = (frets: number[]) => typeOf(frets)?.sym;
/** its notes part the octave evenly (+ and °7): any of them can be called the root */
export const even = (c: TypedChord) => { const fs = c.notes.map(n => halfStepsUp(c.root, n)).sort((a, b) => a - b); return !c.foreignBass && fs.length > 2 && fs.every((f, i) => f === i * 12 / fs.length); };
/** the chord has this degree */
export const has = (c: { formula: string[] }, d: string) => c.formula.includes(d);

/** the chords with a standard symbol that the panel has no type for, the plainest first; `ADDED`: the added 4ths, which are the
 *  chord only with every note there and on their root (F308: with a 3rd it is an added 11th, never a sus4) */
export const ADDED = ['add11', 'madd11', 'add9add11', 'madd9add11'];
/** how oddly a chord's notes are spelled: a double sharp or flat counts most, then E♯, B♯, C♭ and F♭ */
export const oddly = (notes: string[]) => notes.reduce((n, x) => n + (isDouble(x) ? 3 : isOdd(x) ? 1 : 0), 0);
const STACKED = ['mMaj7', 'maj7♯5'];
/** the ♯9 is mostly written as the ♭3 it sounds like: E G♯ B D G is E7♯9 (F312) */
const SHARP9 = ['7♯9', '7♯5♯9'];
export const SYMBOLS = ['7sus4', '7♯9', '7♯5♯9', '6/9', 'mMaj7', 'maj7♯5', 'maj7♯11', '7♯5', '7♯11', '7♭13', 'madd9', 'm6/9', '9sus4', 'm11', '11', '13sus4', 'maj13', 'm13', '13♭9', ...ADDED];
let known: { sym: string; tones: [string, number, number][] }[] | null = null;
const more = () => known ??= SYMBOLS.flatMap(sym => { const r = fromSymbol('C' + sym.replace(/♯/g, '#').replace(/♭/g, 'b')); return r.ok ? [{ sym, tones: r.chord.notes.map((n, i) => [r.chord.formula[i], ...interval('C', n)] as [string, number, number]) }] : []; });

/** notes from the bottom: a chord they spell in any inversion is named from the root their letters stack in 3rds from
 *  (E G C is C/E; D F A♭ B is B°7/D); otherwise the first is the root */
function fromNotes(ns: string[]): ReadResult {
  const seen = new Set<number>(), uniq = ns.filter(n => !seen.has(pcOf(n)) && seen.add(pcOf(n)));
  if (uniq.length < 2) return fail('Two different notes at least.');
  // the root is the note the letters stack in 3rds from: a diminished 7th or an augmented triad fits its type from every
  // one of its notes by fret, but by letter from one only (D F A♭ B is B°7 over D, 1 ♭3 ♭5 𝄫7, not D°7 with a 6;
  // E G♯ C is C+/E, not E+ with a ♭6: RR2A2). Where no root fits by letter, the first that fits by fret
  const fits = uniq.flatMap(root => {
    const type = typeOf(uniq.map(n => pcOf(n) - pcOf(root)));
    if (!type) return [];
    // its tones in the type's order and labels, each spelled as typed
    let byLetter = true;
    const tones = type.tones.map(([lab, s, f]) => {
      const n = uniq.find(x => halfStepsUp(root, x) === f)!;
      const [s2, f2] = interval(root, n);
      if (s2 !== s) byLetter = false;
      return [s2 === s ? lab : DEGREE[`${s2},${f2}`] ?? lab, s2, f2] as [string, number, number];
    });
    return [{ root, type, tones, byLetter }];
  });
  const fit = fits.find(x => x.byLetter) ?? fits[0];
  // (a minor 9th on its ♭3 is the major 7th chord there with a 6 on top, as C E G A over C is C6 and not Am7: C E G B A is Cmaj7add13, and Am9/C its other name: V2T39)
  if (fit?.byLetter && fit.type.sym === 'm9' && halfStepsUp(fit.root, uniq[0]) === 3) return fromSymbol(`${uniq[0].replace(/♯/g, '#').replace(/♭/g, 'b')}maj7add13`);
  if (fit) {
    const { root, type, tones } = fit, low = uniq[0] === root ? undefined : uniq[0];
    return { ok: true, chord: build(pretty(root) + type.sym + (low ? '/' + pretty(low) : ''), root, tones, low) };
  }
  // then the chords with a name of their own that the panel has no type for, every note there and each by its letter: on the
  // first note (D F♯ A E G is Dadd9add11), and the 7th chords among them in any inversion (E♭ F♯ G B is Gmaj7♯5/E♭)
  for (const root of uniq.length > 2 ? uniq : []) for (const x of more()) {
    if (root !== uniq[0] && !STACKED.includes(x.sym) || new Set(x.tones.map(t => mod(t[2], 12))).size !== uniq.length) continue;
    const at = x.tones.map(([, , f]) => uniq.find(u => halfStepsUp(root, u) === mod(f, 12))), right = at.every((n, i) => n && interval(root, n)[0] === x.tones[i][1]);
    if (at.some(n => !n) || !right && !STACKED.includes(x.sym) && !SHARP9.includes(x.sym)) continue;
    // (a 7th chord typed by other letters is spelled as its name says, E♭ in Gmaj7♯5 as D♯, on the simpler of its root's two names)
    const as = (r: string) => { const ns = x.tones.map(([, s, f]) => pretty(spellUp(r, s, f))), low = ns.find(n => pcOf(n) === pcOf(uniq[0]))!; return { ns, c: build(pretty(r) + x.sym + (low === pretty(r) ? '' : '/' + low), r, x.tones, low === pretty(r) ? undefined : low) }; };
    const ways = [root, ...(right || !TWIN[root] ? [] : [TWIN[root]])].map(as).sort((a, b) => oddly(a.ns) - oddly(b.ns)); return { ok: true, chord: ways[0].c };
  }
  const root = uniq[0];
  const tones = uniq.map(n => { const [s, f] = interval(root, n); return [DEGREE[`${s},${f}`] ?? '?', s, f] as [string, number, number]; });
  return { ok: true, chord: { ...build(uniq.map(pretty).join(' '), root, tones), unnamed: true } };
}

function fromSymbol(s: string): ReadResult {
  const r = readNote(s);
  if (!r) return fail(`A chord starts with its root, a letter A–G (or list its notes: C E G).`);
  const root = r[0];
  let q = s.slice(r[1]).replace(/6\/9/g, '69');
  // a bass note after the last slash
  let bass: string | undefined;
  const sl = q.lastIndexOf('/');
  if (sl >= 0) {
    const b = q.slice(sl + 1);
    if (!isNote(b)) return fail(`After “/” comes the bass note, a letter A–G${b ? `, not “${b}”` : ''}.`);
    bass = readNote(b)![0]; q = q.slice(0, sl);
  }
  const typed = q.replace(/69/g, '6/9');
  q = q.replace(/[(),]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#');
  const norm = q;
  const eat = (re: RegExp) => { const m = q.match(re); if (m) q = q.slice(m[0].length); return m; };

  let third: string | null = '3', fifth: string | null = '5', sev: string | null = null, plain = true, maj = false, dim = false;
  const ext = new Set<string>();
  // the quality
  if (eat(/^(ø|hdim)/)) { third = 'b3'; fifth = 'b5'; sev = 'b7'; eat(/^7/); plain = false; }
  else if (eat(/^(dim|°|o)/)) { third = 'b3'; fifth = 'b5'; dim = true; plain = false; }
  else if (eat(/^(aug|\+)/)) { fifth = '#5'; plain = false; }
  else if (eat(/^(min|MIN|Min|mi|MI|Mi|m(?!aj|a(?!dd))|-)/)) { third = 'b3'; plain = false; }   // "ma7" is maj7; "madd9" is minor add9
  const mj = eat(/^(maj|Maj|MAJ|ma|MA|M|Δ|△)/);
  if (mj) maj = true;
  // the 6th, 7th or extension: 9, 11 and 13 bring the 7th and the extensions below them (13 leaves out the
  // 11 unless the chord is minor, as in common practice)
  const number = (n: string) => {
    if (n === '5') { if (!plain || maj) return false; third = null; return true; }
    if (n === '6') { ext.add('6'); return true; }
    if (n === '69') { ext.add('6'); ext.add('9'); return true; }
    sev = maj ? '7' : dim ? 'bb7' : 'b7';      // (Cdim(maj7) is 1 ♭3 ♭5 7: the maj says which 7th, F312)
    if (+n >= 9) ext.add('9');
    if (n === '11' || n === '13' && third === 'b3') ext.add('11');
    if (n === '13') ext.add('13');
    return true;
  };
  const num = eat(/^(13|11|9|7|69|6|5)/);
  // (C7M, as charts in Brazil and France write Cmaj7)
  if (num && /^(7|9|13)$/.test(num[0]) && !dim && eat(/^M(?![a-zA-Z])/)) maj = true;
  if (num && !number(num[0])) return fail(`“5” alone is a power chord (C5): root and 5th.`);
  // symbols that charts write two ways: refused, with the two spellings that say which is meant
  const sofar = () => pretty(root) + norm.slice(0, norm.length - q.length);
  if (!num && /^2$/.test(q)) return fail(`“${sofar()}2” is written two ways: ${sofar()}sus2 (no 3rd) or ${sofar()}add9 (with the 3rd).`);
  if (!num && /^4$/.test(q)) return fail(`“${sofar()}4” is written two ways: ${sofar()}sus4 (no 3rd) or ${sofar()}add4 (with the 3rd).`);
  if (num?.[0] === '7' && /^\+$/.test(q)) return fail(`“${sofar()}+” is written two ways: ${pretty(root)}7♯5 (augmented, with the ♭7) or ${pretty(root)}maj7.`);
  if (mj && !num) { if (/^[Δ△]$/.test(mj[0])) sev = '7'; }   // CΔ is Cmaj7; CM and Cmaj are the major triad
  // then suspensions, additions, alterations and omissions, in any order
  let m: RegExpMatchArray | null;
  while (q) {
    // (both suspensions, Csus2sus4, keep both: C D F G; the second does not replace the first, RR2D12)
    if ((m = eat(/^sus(2|4)?/))) { const d = m[1] === '2' ? '2' : '4'; if (third === '2' || third === '4') ext.add(d); else third = d; continue; }
    if ((m = eat(/^add(b|#)?(2|4|6|9|11|13)/))) { ext.add((m[1] ?? '') + m[2]); continue; }
    // (Cm(♭6): the ♭13 by its other number)
    if (third === 'b3' && eat(/^b6/)) { ext.add('b13'); continue; }
    if ((m = eat(/^(b|#|\+|-)(5|9|11|13)/))) {
      const lab = (m[1] === '+' ? '#' : m[1] === '-' ? 'b' : m[1]) + m[2];
      if (m[2] === '5') fifth = lab; else { ext.delete(m[2]); ext.add(lab); }
      continue;
    }
    if ((m = eat(/^(no|omit)(3|5)/))) { if (m[2] === '3') third = null; else fifth = null; continue; }
    if (!sev && (m = eat(/^(13|11|9|7)/))) { number(m[0]); continue; }
    const at = norm.length - q.length;
    // (7alt is a standard lead-sheet symbol, the altered dominant, but it names no one set of notes: RR3H8)
    if (/^alt/i.test(q)) return fail(`“alt” leaves the altered notes to the player: write the ones you want, like ${pretty(root)}7♯5♯9.`);
    return fail(`Can’t read “${q}”${at > 0 ? ` after “${pretty(root)}${norm.slice(0, at)}”` : ''}.`);
  }
  const degs = ['1', third, fifth, sev, ...ext].filter((d): d is string => !!d && !!DEG[d]);
  degs.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const tones = [...new Set(degs)].map(d => [label(d), ...DEG[d]] as [string, number, number]);
  // a bass note that is not a chord tone is added to the chord
  const foreign = !!bass && !tones.some(t => mod(t[2], 12) === mod(pcOf(bass!) - pcOf(root), 12));
  if (foreign) {
    const [bs, bf] = interval(root, bass!);
    // (a degree the chord tables lack is named by letter against the major scale: C♯ under C7 is ♯1, A♯ under C ♯6)
    const acc = mod(bf - MAJOR[bs] + 6, 12) - 6;
    tones.push([DEGREE[`${bs},${bf}`] ?? (acc < 0 ? '♭'.repeat(-acc) : '♯'.repeat(acc)) + (bs + 1), bs, bf]);
  }
  // a bass that is one of the chord's notes has that note's letter, however it was typed: the 3rd of D is F♯, so D/F♯, never D/G♭ (F326). Kept
  // as typed where its letter would be one no chart writes: D♭m/E, G♭m/A
  const own = bass && !foreign ? tones.find(t => mod(t[2], 12) === mod(pcOf(bass!) - pcOf(root), 12)) : undefined, right = own ? pretty(spellUp(root, own[1], own[2])) : '';
  if (right && !isDouble(right) && !isOdd(right)) bass = right;
  const shown = (pretty(root) + typed.replace(/b(?=\d)/g, '♭').replace(/#/g, '♯')) + (bass ? '/' + pretty(bass) : '');
  const chord = build(shown, root, tones, bass);
  if (!foreign) return { ok: true, chord };
  // a bass that is no chord tone makes another chord: read from the bass up, it is the chord those notes name on the
  // bass (C/A is Am7, Cm/A Aø7, Am/F♯ F♯ø7), written as typed. Where they name none on the bass (F/G, C7/C♯), the
  // chord over the bass keeps its notes but no type: F A C over G is no "added 9th" (R7C3)
  // a triad over its own 7th (G/F, C/B♭, Am/G) is the 7th chord in third inversion, as analysis reads it (V⁴₂): G7/F,
  // C7/B♭, Am7/G (RA25)
  const seventh = mod(pcOf(bass!) - pcOf(root), 12), tri = typed === '' ? '' : typed === 'm' ? 'm' : null;
  const as7 = tri !== null && (seventh === 10 || seventh === 11) ? `${pretty(root)}${tri}${seventh === 10 ? '7' : tri ? 'Maj7' : 'maj7'}/${pretty(bass!)}` : null;
  if (as7) { const r7 = fromSymbol(as7.replace(/♯/g, '#').replace(/♭/g, 'b')); if (r7.ok && !r7.chord.foreignBass) return { ok: true, chord: { ...r7.chord, written: shown } }; }
  const up = fromNotes([bass!, ...chord.notes.filter(n => pcOf(n) !== pcOf(bass!))]);
  if (up.ok && !up.chord.unnamed && !up.chord.bass && pcOf(up.chord.root) === pcOf(bass!)) return { ok: true, chord: { ...up.chord, written: shown } };
  const sus = susOnBass(chord.notes, bass!);
  if (sus) return { ok: true, chord: { ...sus, written: shown } };
  return { ok: true, chord: { ...chord, type: undefined, foreignBass: true } };
}

/** a chord over a bass that makes the sus dominant on that bass, as players read it (decision 32, RR2D11): F/G is
 *  G F A C, a G9sus4 without its 5th (also written G11); Dm7/G is G D F A C, G9sus4; Fmaj7/G is G F A C E,
 *  G13sus4 without its 5th. From the bass the notes hold its 4th, ♭7 and 9 and no 3rd, and nothing but the 5th and
 *  13 besides: the dominant with its 3rd held up by a 4th, no leading tone. Named by the sus chord's type, the 5th
 *  left out where the notes leave it out (the 5th is the note a voicing drops first); null for any other set */
function susOnBass(notes: string[], bass: string): TypedChord | null {
  const fr = new Set(notes.map(n => halfStepsUp(bass, n)));
  if (![0, 2, 5, 10].every(f => fr.has(f)) || ![...fr].every(f => [0, 2, 5, 7, 9, 10].includes(f))) return null;
  const r = fromSymbol(`${bass.replace(/♯/g, '#').replace(/♭/g, 'b')}${fr.has(9) ? '13' : '9'}sus4`);
  if (!r.ok) return null;
  const keep = r.chord.formula.map(d => d !== '5' || fr.has(7));
  const pick = <T>(xs: T[]) => xs.filter((_, i) => keep[i]);
  return { ...r.chord, notes: pick(r.chord.notes), formula: pick(r.chord.formula), shape: pick(r.chord.shape) };
}

/** the notation, short: for the input's tooltip */
export const NOTATION_TIP = [
  'Type a chord symbol or its notes:',
  'C  Cm  C7  Cmaj7  Cm7  C6  C6/9  C9  C13',
  'Cdim  Cdim7  Cm7b5  Caug  Csus4  Csus2  C5',
  'C7b9  C7#11  Cadd9  C7(b9,#11)  C/E  Am7/G',
  'C E G Bb: notes from the bottom',
  '# is sharp, b is flat (F#m, Bb7).',
].join('\n');

fixed({ ADDED, SYMBOLS, NOTATION_TIP });
