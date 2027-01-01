// neck-triads (14b, 18a; docs/BOOK_FIGURES-III-V.md): the app's neck with the chords named drawn as close triads on one
// set of three neighboring strings (closeTriads, src/view/voicings.ts), each shape's notes joined. Next and back step
// through them: the notes two neighbors share stay lit, the note that moves carries its arrow and its frets. With one
// chord only, the steps are that chord's forms up the neck, each named by its lowest note and, from Intermediate, its
// inversion. A click on a shape sounds it.
import { midiHz } from '../../models/pitch';
import { H, S } from '../../view/svg';
import { mod } from '../../core/cd';
import { closeTriads, type NeckTriad } from '../../models/voicings';
import { moves, triadName } from '../../view/theory';
import { pcOf } from '../../models/note';
import type { Level } from '../book';
import { tone } from '../listen';
import { ICON, bar, button, frame, pressable, readout } from './kit';
import { bookNeck, midiAt, nameAt, neckDot } from './neckKit';
import { chordOf } from './chords35';
import { triadIn } from './flip';
import { pcOfKey } from './mapPiece';
import type { BookState } from './state';

/** the string sets as the app names them, low string first: 6-4 is strings 6, 5, 4 (index 0 the low E) */
export const SETS: Record<string, number> = { '6-4': 0, '5-3': 1, '4-2': 2, '3-1': 3 };
export const INVERSION = ['root position', '1st inversion', '2nd inversion'];
export interface Shape { chord: string; t: NeckTriad; strings: number[] }
/** a chord's close forms on one string set, up the neck */
export function formsOn(chord: string, set: number, maxFret = 13): Shape[] {
  const c = chordOf(chord), cyc = c.notes.map(pcOf);
  return closeTriads(cyc, maxFret).filter(t => t.set === set).map(t => ({ chord, t, strings: [set, set + 1, set + 2] }));
}
/** the chords in turn on one set: the first nearest the nut, each next the form nearest the one before */
export function walkOn(chords: string[], set: number): Shape[] {
  const out: Shape[] = [];
  for (const c of chords) {
    const fs = formsOn(c, set), prev = out[out.length - 1];
    const cost = (s: Shape) => (prev ? s.t.frets.reduce((a, f, i) => a + Math.abs(f - prev.t.frets[i]), 0) : 0) * 100 + Math.max(...s.t.frets);
    out.push(fs.reduce((a, b) => (cost(b) < cost(a) ? b : a)));
  }
  return out;
}
/** the steps a figure shows: the chords in turn, or one chord's forms up the neck (and the first again an octave up) */
export function stepsOf(chords: string[], set: number): Shape[] {
  return chords.length > 1 ? walkOn(chords, set) : formsOn(chords[0], set);
}

export function neckTriads(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const chords = (p.chords ?? 'C').split(',').map(s => s.trim()), set = SETS[p.set ?? '3-1'] ?? 3, r0 = mod(pcOfKey(p.key ?? 'C'), 12);
  const steps = stepsOf(chords, set), hi = Math.max(5, ...steps.flatMap(s => s.t.frets)) + 1;
  let at = 0;
  const neck = bookNeck(`The ${chords.join(', ')} chord${chords.length > 1 ? 's' : ''} on strings ${p.set ?? '3-1'}`, 0, hi, { strings: [0, 1, 2, 3, 4, 5], fw: Math.min(44, 600 / (hi + 1)) });
  const out = readout();
  const sound = (s: Shape) => st.voice([{ amps: [], dur: 2, voices: s.t.frets.map((f, i) => tone(midiHz(midiAt(s.strings[i], f)))) }]);
  const lowest = (s: Shape) => nameAt(s.strings[0], s.t.frets[0]);
  /** the flip between two neighbors, when one note moves: its letter (P, R, L) */
  const flipOf = (a: string, b: string) => {
    try { const m = moves(triadIn(r0, a)).find(x => triadName(x.target) === b || (pcOf(x.target.names[0]) === pcOf(chordOf(b).root) && !!x.target.kind === /m$/.test(b))); return m?.key ?? ''; } catch { return ''; }
  };
  const draw = () => {
    neck.under.replaceChildren(); neck.dots.replaceChildren(); neck.over.replaceChildren();
    const s = steps[at], prev = at > 0 && chords.length > 1 ? steps[at - 1] : null;
    // the shape joined, then its notes
    const xy = s.t.frets.map((f, i) => [neck.x(f), neck.y(s.strings[i])] as const);
    neck.under.append(S('path', { d: xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''), class: 'book-join' }));
    const g = S('g', { class: 'book-shape' });
    s.t.frets.forEach((f, i) => {
      const moved = prev && prev.t.frets[i] !== f;
      g.append(neckDot(neck, s.strings[i], f, nameAt(s.strings[i], f), moved ? 'on ring' : 'on'));
      if (moved) {
        // the move along its string: from where the note was (a hollow dot) to where it is, its frets under the string
        const f0 = prev!.t.frets[i], y = neck.y(s.strings[i]), d = f > f0 ? 1 : -1, x0 = neck.x(f0) + d * 12, x1 = neck.x(f) - d * 13;
        neckDot(neck, s.strings[i], f0, '', 'dim');
        neck.over.append(S('path', { d: `M${x0} ${y}L${x1} ${y}M${x1 - d * 6} ${y - 5}L${x1} ${y}L${x1 - d * 6} ${y + 5}`, class: 'book-arrowline' }),
          S('text', { x: (neck.x(f0) + neck.x(f)) / 2, y: y + 17, 'text-anchor': 'middle', class: 'book-arrowtext' }, `${f > f0 ? '+' : '−'}${Math.abs(f - f0)}`));
      }
    });
    neck.dots.append(g);
    pressable(g, `Play ${s.chord}, frets ${s.t.frets.join(' ')}`, () => sound(s));
    const name = chords.length > 1 ? s.chord : `${s.chord}, ${lowest(s)} lowest`;
    const inv = level !== 'beginner' ? `, ${INVERSION[s.t.inv]}` : '';
    const fl = prev ? flipOf(prev.chord, s.chord) : '';
    const what = prev ? s.t.frets.map((f, i) => (f !== prev.t.frets[i] ? `${nameAt(s.strings[i], prev.t.frets[i])} → ${nameAt(s.strings[i], f)}, ${f > prev.t.frets[i] ? 'up' : 'down'} ${Math.abs(f - prev.t.frets[i])}` : '')).filter(Boolean).join('; ') : '';
    out.textContent = `${at + 1} of ${steps.length}. ${name}${inv}: frets ${s.t.frets.join(' ')} (${s.t.frets.map((f, i) => nameAt(s.strings[i], f)).join(' ')})` + (what ? `. ${what}${fl ? ` (${fl})` : ''}.` : '.') + (chords.length === 1 && at === steps.length - 1 && s.t.frets[0] >= 12 ? ' The first form again, an octave up.' : '');
    back.disabled = at === 0; next.disabled = at === steps.length - 1;
  };
  const back = button('Back', ICON.left, () => { at = Math.max(0, at - 1); draw(); sound(steps[at]); }, { label: 'Back a step' });
  const next = button('Next', ICON.right, () => { at = Math.min(steps.length - 1, at + 1); draw(); sound(steps[at]); }, { label: 'Next step' });
  draw();
  return frame('book-fig-ntri', neck.svg, bar(back, next, H('span', { class: 'book-hint' }, 'Click the shape to hear it.')), out);
}
