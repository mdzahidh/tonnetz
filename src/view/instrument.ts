// The instrument (ARCH D8): the guitar, between the chord and the song. The map says what a chord is; here is how it is held and what then
// sounds: the open strings, the shape a chord gets when none is asked for, whether a shape plays a chord, and the notes a shape gives. It
// names nothing (that is the map's), and knows nothing of time (that is the Composer's). The capo is in capo.ts. Pure: no DOM.
import { mod } from '../core/cd';
import type { TypedChord } from './chordText';
import { everyGrip, type Frets } from './grips';
import { boxes, boxShapes, fingersFor, LAST_FRET, openShape, partsOf, TUNING, voicings, type Box, type Voicing } from './voicings';
import { pcOf } from './theory';

export const gripText = (g: Frets) => { const xs = g.map(f => (f === null ? 'x' : String(f))); return xs.some(x => x.length > 1) ? xs.join('-') : xs.join(''); };
export const readGrip = (s: string): Frets | null => {
  const xs = s.includes('-') ? s.split('-') : [...s];
  return xs.length === 6 && xs.every(x => x === 'x' || /^\d{1,2}$/.test(x) && Number(x) <= LAST_FRET) ? xs.map(x => (x === 'x' ? null : Number(x))) : null;
};
export const pitches = (g: Frets) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
/** does the shape play the chord: only its notes, three strings or more (a power chord: two), its lowest note in the bass */
export function plays(g: Frets, c: TypedChord): boolean {
  const ps = pitches(g), pcs = c.notes.map(pcOf);
  return ps.length > (new Set(pcs).size > 2 ? 2 : 1) && ps.every(p => pcs.includes(mod(p, 12))) && mod(ps[0], 12) === pcOf(c.bass ?? c.root);
}
const usual = new Map<string, Frets | null>();
let taughtOnes: Frets[] | null = null, windows: Box[] | null = null;
/** every box of every key, once: wherever the neck can draw a shape of a chord, whatever the key on show */
const everyBox = () => windows ??= [...new Map([...Array(12).keys()].flatMap(k => boxes(k, false)).flatMap(b => [b, ...(b.again ? [b.again] : [])]).map(b => [`${b.lo} ${b.hi}`, { shape: '', lo: b.lo, hi: b.hi }])).values()].sort((x, y) => x.lo - y.lo);
/** the shape a chord gets when none was chosen: the taught grip nearest the nut that holds every note it needs, the fuller of two; else the
 *  lowest a hand can hold on four strings or more, so that its bass is a bass (E7/G♯ is not xxx130); where that is far up the neck, or there
 *  is none, one with open strings, or any the neck offers in any key's boxes: a chord the neck can draw is one the Composer has a shape for
 *  (F312). It hangs on the chord alone, never on the key or the box on show, so a progression sounds the same wherever it is opened */
export function usualGrip(c: TypedChord): Frets | null {
  if (!usual.has(c.name)) {
    const p = partsOf(c), /* (a minor 6th without its 5th is the diminished triad on its 6th, A°/C for Cm6: F332, M4) */ need = p.pcs.filter(x => !p.optional.includes(x) || c.type?.sym === 'm6'), whole = (g: Frets) => { const ps = pitches(g).map(x => mod(x, 12)); return need.every(x => ps.includes(x)); };
    const at = (g: Frets) => Math.min(...g.map(f => (f === null ? 99 : f))), strings = (g: Frets) => g.filter(f => f !== null).length;
    const known = (taughtOnes ??= everyGrip()).filter(g => plays(g, c) && whole(g)).sort((a, b) => at(a) - at(b) || strings(b) - strings(a));
    const other = () => {
      const can = (v: Voicing) => plays(v.frets, c) && !!fingersFor(v.frets) && (c.type?.sym !== 'm6' || whole(v.frets)), full = (v: Voicing) => v.midi.length > 3, low = (a: Voicing, b: Voicing) => a.pos - b.pos || b.midi.length - a.midi.length || a.fingers - b.fingers;
      const any = voicings(p.pcs, p.bass, p.optional).filter(can).sort((a, b) => a.pos - b.pos), first = any.find(full); if (first && first.pos < 8) return first.frets;
      const seventh = c.formula.some(f => /^[♭𝄫]?7$/.test(f)), open = everyBox().flatMap(b => openShape(p, b, seventh) ?? []).filter(can).sort(low)[0], shapes = everyBox().flatMap(b => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true)).filter(can).sort(low);
      return (open ?? first ?? shapes.find(full) ?? any[0] ?? shapes[0])?.frets;
    };
    usual.set(c.name, known[0] ?? other() ?? null);
  }
  return usual.get(c.name)!;
}
/** a chord no hand holds whole (Cm11/G, all six notes) laid on the strings all the same: its bass lowest, every other note once, each string
 *  above the last, in as few frets as there are; of seven notes the 5th is left out */
const laid = new Map<string, Frets | null>();
function laidOn(c: TypedChord): Frets | null {
  if (!laid.has(c.name)) laid.set(c.name, (() => {
    const bass = pcOf(c.bass ?? c.root), fifth = c.formula.indexOf('5'), all = [...new Set(c.notes.map(pcOf))], pcs = all.length > 6 ? all.filter(p => p === bass || p !== pcOf(c.notes[fifth] ?? '')).slice(0, 6) : all, out: Frets = Array(6).fill(null);
    const lay = (s: number, left: number[], last: number, lo: number, hi: number): boolean => { if (!left.length) return true; if (6 - s < left.length) return false;
      for (let f = lo; f <= hi; f++) { const m = TUNING[s] + f, p = mod(m, 12); if (m <= last || !left.includes(p) || last < 0 && p !== bass) continue; out[s] = f; if (lay(s + 1, left.filter(x => x !== p), m, lo, hi)) return true; out[s] = null; } return false; };
    for (let w = 3; w <= 12; w++) for (let lo = 0; lo <= 9; lo++) for (let s = 0; s <= 6 - pcs.length; s++) if (lay(s, pcs, -1, lo, lo + w)) return out;
    return null; })());
  return laid.get(c.name)!;
}
/** how many frets the hand slides from one shape to another: every fretted string by as many, the open ones ringing on; 0: no slide. `some`: the
 *  first may be on fewer strings, as an upstroke has it */
export function slideOf(a: (number | null)[], b: (number | null)[], some = false): number {
  let by = 0, n = 0; for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] ?? null, y = b[i] ?? null; if (x === null && (y === null || some)) continue; if (x === null || y === null) return 0; if (x === y && !x) continue; if (!x || !y || by && y - x !== by) return 0; by = y - x; if (!by) return 0; n++; }
  return n > 1 ? by : 0;
}
/** the shape a chord is held in: the one asked for where it plays the chord, else its usual one; null: no hand holds it */
export const shapeFor = (c: TypedChord, own?: Frets | null): Frets | null => (own && plays(own, c) ? own : usualGrip(c));
/** the same for a page of notes: a chord that has no shape is written as it is laid on the strings (F312) */
export const writtenFor = (c: TypedChord, own?: Frets | null): Frets | null => shapeFor(c, own) ?? laidOn(c);
