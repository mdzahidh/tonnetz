// The chord a grip plays (F229): a shape put on the neck by hand is read as a chord built on the map is (chordBuild.ts), its
// lowest note first, and then as players name what the neck itself offers: a chord whose 5th is left out is still that
// chord (C7 x32310). It is never named for a root that does not sound. Pure: no DOM.
import { mod } from '../core/cd';
import { readNotes, sameNotes, toggleNote } from './chordBuild';
import { readChord, type TypedChord } from './chordText';
import type { Frets } from './grips';
import { CHORD_TYPES } from './notes';
import { pcOf, pretty } from './theory';
import { LAST_FRET, partsOf, TUNING } from './voicings';

/** a note's names where the map draws it: the key's, and its other one */
export type Spell = (pc: number) => { name: string; alt?: string };
export interface GripName {
  /** the chord, or where none is named its notes; null: fewer than two different notes */
  chord: TypedChord | null;
  /** other names for the same notes over the same bass */
  others: string[];
  /** what the chord has and the grip leaves out, as intervals */
  without: string[];
}
/** A shape as a player writes it (F232): six strings, the low E first, a number for a fret and x for a string not played;
 *  with a dash, a space, a dot or a comma between them where a fret has two digits. Short of six it is never guessed at: 13211 is x13211
 *  or 13211x, two different chords, so both are offered */
export function typedGrip(text: string): { grip: Frets } | { said: string; offers: Frets[] } {
  const t = text.trim().toLowerCase().replace(/×/g, 'x').replace(/[–—−]/g, '-'), cut = /[\s\-.,]+/, apart = cut.test(t), no = (said: string, offers: Frets[] = []) => ({ said, offers });
  if (/[^0-9x\s\-.,]/.test(t)) return no('Only fret numbers, and x for a string not played');
  const xs = apart ? t.split(cut).filter(Boolean).flatMap(p => p.match(/x|\d+/g) ?? []) : [...t], n = xs.length;
  if (!n) return no('Six strings, the low E first: x32010');
  if (n > 6) return no(apart ? `${n} strings written: a guitar has 6` : 'Put a dash between frets from 10 up: x-8-10-10-9-8');
  if (xs.some(x => x.length > 2)) return no('Put a dash between two frets: 10-12');
  if (xs.some(x => Number(x) > LAST_FRET)) return no(`This neck ends at fret ${LAST_FRET}`);
  const g = xs.map(x => (x === 'x' ? null : Number(x))), rest: Frets = Array(6 - n).fill(null);
  return n === 6 ? { grip: g } : no(`${n} of 6 strings: write x for one not played`, n > 3 ? [[...rest, ...g], [...g, ...rest]] : []);
}
const midi = (g: Frets) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])).sort((a, b) => a - b);
/** does the grip play this chord: only its notes, its own bass at the bottom, and none left out but what players leave out */
export function gripPlays(g: Frets, c: TypedChord): boolean {
  const ps = midi(g), has = new Set(ps.map(p => mod(p, 12))), own = c.notes.map(pcOf), q = partsOf(c);
  return ps.length > 1 && [...has].every(p => own.includes(p)) && mod(ps[0], 12) === q.bass && q.pcs.every(p => has.has(p) || q.optional.includes(p));
}
/** the chords read by symbol on the note in the bass, the plainest first: those the map's reader knows by their notes, and
 *  the ones it does not (a power chord, the suspended and altered dominants, the 6/9 and the longer stacks) */
const ON_BASS = [...new Set(['5', ...CHORD_TYPES.map(t => t.sym), '7sus4', '7♯9', '6/9', 'm(maj7)', 'maj7♯11', '7♯5', '7♯11', '7♭13', 'madd9', 'm6/9', '9sus4', 'm11', '11', '13sus4', 'maj13', 'm13', '13♭9'])];
const spelled = (c: TypedChord) => c.notes.reduce((n, x) => n + (/𝄪|𝄫|♯♯|♭♭/.test(x) ? 3 : /^(E♯|B♯|C♭|F♭)/.test(x) ? 1 : 0), 0);
const on = (root: string, sym: string) => { const r = readChord(root.replace(/♯/g, '#').replace(/♭/g, 'b') + sym.replace(/♯/g, '#').replace(/♭/g, 'b')); return r.ok ? r.chord : null; };

/** `now`: the chord whose shape is being changed. While the grip still plays it, it keeps its name */
export function nameGrip(g: Frets, spell: Spell, now?: TypedChord | null): GripName {
  const pcs = [...new Set(midi(g).map(m => mod(m, 12)))];
  if (pcs.length < 2) return { chord: null, others: [], without: [] };
  const built = pcs.reduce<string[]>((ns, p) => { const n = spell(p); return toggleNote(ns, n.name, n.alt); }, []), read = readNotes(built);
  const names = spell(pcs[0]), roots = [...new Set([names.name, ...(names.alt ? [names.alt] : [])].map(pretty))];
  /** on the bass, by symbol; `whole`: with every note it has */
  const byBass = (whole: boolean) => ON_BASS.flatMap(sym => {
    const c = roots.map(r => on(r, sym)).filter((x): x is TypedChord => !!x && !x.foreignBass && !x.unnamed).sort((a, b) => spelled(a) - spelled(b))[0];
    return c && gripPlays(g, c) && (new Set(c.notes.map(pcOf)).size === pcs.length) === whole ? [c] : []; });
  const named = read && !read.unnamed ? read : null, out: TypedChord[] = [];
  if (now && !now.unnamed && !now.foreignBass && gripPlays(g, now)) out.push(now);
  if (named && !named.bass) out.push(named);
  if (!named?.bass || !['6', 'm6'].includes(named.type?.sym ?? '')) out.push(...byBass(true));
  if (named?.bass) {
    // (a 7th chord's inversion before a 6th chord's: C F A D is Dm7/C, also F6/C. A convention: 3rds stacked come first)
    const twin = ['6', 'm6'].includes(named.type?.sym ?? '') ? sameNotes(named).map(n => readChord(n)).flatMap(r => (r.ok && /^(m7|ø7)$/.test(r.chord.type?.sym ?? '') ? [r.chord] : [])) : [];
    out.push(...twin, ...byBass(true), named);
  }
  // (then whole over another of its notes: C7sus4/F, and two notes a 4th apart, the power chord with its 5th at the bottom)
  // (not the 6/9 or the 9sus4, whose five notes are a pentatonic's and lean on no root but the one in the bass: the open strings stay notes)
  if (!out.length) out.push(...ON_BASS.filter(s => !/6\/9|9sus4/.test(s)).flatMap(sym => pcs.slice(1).flatMap(p => { const n = spell(p); return [n.name, ...(n.alt ? [n.alt] : [])].flatMap(r => { const c = on(r, `${sym}/${names.name}`); return c && !c.foreignBass && !c.unnamed && new Set(c.notes.map(pcOf)).size === pcs.length && gripPlays(g, c) ? [c] : []; }).sort((a, b) => spelled(a) - spelled(b)).slice(0, 1); })).slice(0, 1));
  out.push(...byBass(false));
  const chord = out[0] ?? read, others = chord && !chord.unnamed ? [...new Set([...sameNotes(chord), ...out.slice(1).map(c => c.name)])].filter(n => n !== chord.name) : [];
  const has = new Set(pcs);
  return { chord, others: others.slice(0, 2), without: chord ? chord.formula.filter((_, i) => !has.has(pcOf(chord.notes[i]))) : [] };
}
