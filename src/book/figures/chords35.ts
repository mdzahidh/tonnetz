// What the figures of Parts III to V share about chords: a chord's name read into its notes (spelled by letter, as the
// app spells them), the move from one chord to another as the app pairs it (VL's pairing, transitions.ts voiceMoves),
// a chord's numeral in a key, and a chord voiced close above its root for the sound. Pure: no DOM.
import { mod } from '../../core/cd';
import { pcOf, spellUp } from '../../models/note';
import { numeralOf, type Quality } from '../../models/numerals';
import { voiceMoves } from '../../view/transitions';
import type { Key } from '../../models/scales';
import type { LineMove } from '../../view/lineDiagram';

export type Kind35 = '' | 'm' | '7' | 'maj7' | 'm7' | 'ø7' | '°';
/** each kind's notes above the root: [letter steps, frets] */
const SHAPE: Record<Kind35, [number, number][]> = {
  '': [[0, 0], [2, 4], [4, 7]], m: [[0, 0], [2, 3], [4, 7]], '°': [[0, 0], [2, 3], [4, 6]],
  '7': [[0, 0], [2, 4], [4, 7], [6, 10]], maj7: [[0, 0], [2, 4], [4, 7], [6, 11]], m7: [[0, 0], [2, 3], [4, 7], [6, 10]], 'ø7': [[0, 0], [2, 3], [4, 6], [6, 10]],
};
export interface Chord35 { name: string; root: string; kind: Kind35; notes: string[] }
/** "C", "Am", "A7", "D♭7", "Cmaj7", "Bø7", "B°" */
export function chordOf(name: string): Chord35 {
  const m = name.match(/^([A-G][♯♭]?)(maj7|m7|ø7|m|7|°)?$/);
  if (!m) throw new Error(`a chord the figures read: ${name}`);
  const root = m[1], kind = (m[2] ?? '') as Kind35;
  return { name, root, kind, notes: SHAPE[kind].map(([s, f]) => spellUp(root, s, f)) };
}
/** the move as the app pairs it: each voice the short way round, every target note reached, the fewest frets in all */
export function moveOf(from: string, to: string): LineMove & { total: number } {
  const a = chordOf(from), b = chordOf(to), { held, moves } = voiceMoves(a.notes, b.notes);
  return { src: { name: from, root: a.root, quality: qualityOf(a) }, dst: { name: to, root: b.root }, held, moves,
    total: moves.reduce((s, v) => s + Math.abs(v.frets), 0) };
}
const qualityOf = (c: Chord35): Quality | undefined => (c.kind === '' || c.kind === 'm' || c.kind === '7' || c.kind === 'm7' || c.kind === '°' ? c.kind : undefined);

/** a chord's numeral in a major or minor key: the app's own (numeralOf), and a dominant 7th a 5th above a chord of the
 *  key that is not home written as its secondary dominant (V7/ii); '' where analysis writes none */
export function numeralIn(key: Key, name: string, next?: string): string {
  const c = chordOf(name), q = qualityOf(c);
  if (c.kind === '7' && next) {
    const t = chordOf(next), tq = qualityOf(t);
    if (mod(pcOf(c.root) - pcOf(t.root), 12) === 7 && tq !== undefined) {
      const n = numeralOf(key, t.root, tq);
      if (n && !/^[Ii]$/.test(n)) return `V7/${n}`;
    }
  }
  return q === undefined ? '' : numeralOf(key, c.root, q);
}

/** MIDI of a pitch class nearest above `low` (inclusive) */
export const above = (pc: number, low: number) => low + mod(pc - low, 12);
/** a chord in close position from its root, the root at or above `low` (MIDI); each note above the last */
export function closeMidi(notes: string[], low = 55): number[] {
  const out: number[] = [];
  for (const n of notes) out.push(above(pcOf(n), out.length ? out[out.length - 1] + 1 : low));
  return out;
}
/** the two chords of a move, voiced: the first close above its root, each voice of the second where its move takes it */
export function movedMidi(m: LineMove, low = 55) {
  const from = closeMidi(chordOf(m.src.name).notes, low);
  const names = chordOf(m.src.name).notes;
  const to = names.map((n, i) => { const mv = m.moves.find(v => pcOf(v.from) === pcOf(n)); return from[i] + (mv ? mv.frets : 0); });
  return { from, to };
}
