// A chord under the user's hands (D2): built note by note, given a bass, and set beside another one. Pure: what the clicks
// mean, never where they land.
import { chordOf, readChord, typeOf, type TypedChord } from '../models/chordText';
import type { Level } from './chordRead';
import type { Preview } from './panel';
import { pcOf, pretty, halfStepsUp } from '../models/note';
import { numeralFor, shownNumeral, type Quality } from '../models/numerals';
import { voiceMoves } from './transitions';
import type { Key } from '../models/scales';

const plain = (s: string) => s.replace(/♯/g, '#').replace(/♭/g, 'b');
/** a chord's notes from the bottom: its bass, then the others from the root up */
export const fromBass = (c: TypedChord) => c.bass ? [c.notes.find(n => pcOf(n) === pcOf(c.bass!)) ?? c.bass, ...c.notes.filter(n => pcOf(n) !== pcOf(c.bass!))] : [...c.notes];

/** a note clicked while a chord is built (F129): in, or out if it is there; the first one in is the bass. It takes the one of
 *  its names that spells a chord with the others, else the name on the map */
export function toggleNote(notes: string[], name: string, alt?: string): string[] {
  const rest = notes.filter(n => pcOf(n) !== pcOf(name));
  if (rest.length < notes.length) return rest;
  // (by the letters of the chord they name, and one that stands on its root first: A C E♭ and G♭ are A°7, not F♯°7/A)
  const fits = [name, ...(alt ? [alt] : [])].flatMap(n => { const r = readNotes([...notes, n]), c = r && !r.unnamed ? chordOf(r.name) : null;
    return c?.notes.some(x => pretty(x) === pretty(n)) ? [{ n, rooted: !c.bass }] : []; });
  const named = (fits.find(f => f.rooted) ?? fits[0])?.n;
  return [...notes, named ?? name];
}
export function readNotes(notes: string[]): TypedChord | null {
  const r = readChord(notes.map(plain).join(' ')); return r.ok ? r.chord : null;
}

/** the chord over another of its own notes: C with E in the bass is C/E, with C plain C (F130) */
export function withBass(c: TypedChord, note: string): string {
  const base = c.bass && c.name.endsWith(`/${pretty(c.bass)}`) ? c.name.slice(0, -pretty(c.bass).length - 1) : c.name;
  return pcOf(note) === pcOf(c.root) ? base : `${base}/${pretty(note)}`;
}
/** the standard word for where a chord of stacked 3rds stands on its bass; '' for any other chord */
export function inversionOf(c: TypedChord): string {
  if (!/^1 ♭?3 [♭♯]?5( (♭|𝄫)?7)?$/.test(c.formula.join(' '))) return '';
  const i = c.bass ? c.notes.findIndex(n => pcOf(n) === pcOf(c.bass!)) : 0;
  return ['root position', '1st inversion', '2nd inversion', '3rd inversion'][i] ?? '';
}
/** the other chord names the same notes spell, over the same bass: C6 is Am7/C. Only where the letters stack for it too */
export function sameNotes(c: TypedChord): string[] {
  if (c.unnamed || c.foreignBass || !c.type || c.notes.length < 3) return [];
  const low = c.bass ?? c.root, set = c.notes.map(pretty).sort().join();
  return c.notes.filter(n => pcOf(n) !== pcOf(c.root)).flatMap(r => {
    const t = typeOf(c.notes.map(n => pcOf(n) - pcOf(r))), o = t && chordOf(pretty(r) + t.sym);
    return o && o.notes.map(pretty).sort().join() === set ? [o.name + (pcOf(low) === pcOf(r) ? '' : `/${pretty(low)}`)] : [];
  });
}

/** a chord's look on the map: one of the panel's shapes, or its own */
export const lookOf = (c: TypedChord): { quality: Quality; shape?: TypedChord['shape'] } => {
  const s = c.type?.sym, q = !c.bass && (s === '' || s === 'm' || s === '7' || s === 'm7' || s === '°' || s === '°7') ? s as Quality : null;
  return q === null ? { quality: '', shape: c.shape } : { quality: q };
};
/** the move between the chord at hand and another, for the map, the neck and the card */
export function moveBetween(here: TypedChord, other: TypedChord, dir: 'in' | 'out'): Preview {
  const [a, b] = dir === 'out' ? [here, other] : [other, here];
  return { name: other.name, root: other.root, ...lookOf(other), dir, ...voiceMoves(a.notes, b.notes), here: { name: here.name, root: here.root, quality: lookOf(here).quality } };
}
const STEP = ['stays', 'goes up a half step', 'goes up a whole step', 'goes up a minor 3rd', 'goes up a major 3rd', 'goes up a 4th, or down a 5th', 'moves by a tritone',
  'goes up a 5th, or down a 4th', 'goes down a major 3rd', 'goes down a minor 3rd', 'goes down a whole step', 'goes down a half step'];
/** what is true of any two chords, where the move has no name of its own: their numerals, and how the root goes (F126) */
export function rootLine(from: TypedChord, to: TypedChord, key: Key, lv: Level): string {
  const d = halfStepsUp(from.root, to.root), n = d > 6 ? 12 - d : d;
  if (lv === 'beginner') return d ? `The root moves ${n} fret${n > 1 ? 's' : ''} ${d > 6 ? 'down' : 'up'}.` : 'The root stays.';
  const [x, y] = [from, to].map(c => shownNumeral(numeralFor(key, c), key));
  return `${x && y ? `${x} → ${y} · ` : ''}The root ${STEP[d]}.`;
}
