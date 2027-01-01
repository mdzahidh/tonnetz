// box-grips (18b) and upper-triads (19c; docs/BOOK_FIGURES-III-V.md), chord grids drawn from the app's own voicings.
// box-grips: one chord in each of the key's five boxes (boxes, chordShapeIn, boxShapes in src/view/voicings.ts), each
// headed by its box and the shape the chord takes there, its doubled notes marked by degree under the strings.
// upper-triads: the key's triads over the chord's root in the bass (triadsOver in src/view/chordScale.ts, triadOver
// in voicings.ts), each with the degrees its notes are over the root and the chord the triad makes over the chord
// (the app's reading); a triad holding the avoid note is marked; from Advanced the slash name. A click strums a grid.
import { H } from '../../view/svg';
import { mod } from '../../core/cd';
import { boxShapes, boxes, chordShapeIn, triadOver, type Voicing } from '../../models/voicings';
import { TUNING, midiHz } from '../../models/pitch';
import { readChord } from '../../models/chordText';
import { chordScale, triadsOver } from '../../models/chordScale';
import { pcOf } from '../../models/note';
import type { Level } from '../book';
import { tone } from '../listen';
import { frame, readout } from './kit';
import { chordOf } from './chords35';
import { gripGrid } from './gripGrid';
import { fretText } from './boxesFig';
import type { BookState } from './state';

const DEG: Record<number, string> = { 0: '1', 3: '♭3', 4: '3', 7: '5', 10: '♭7', 11: '7' };
const strum = (st: BookState, v: Voicing) => st.voice([{ amps: [], dur: 2.2, voices: v.frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])).map((m, i) => ({ ...tone(midiHz(m)), at: i * 0.045 })) }]);
/** a grip as a pressable card: the grid, and a line under it */
function card(st: BookState, v: Voicing, title: string, sub: string, under: (string | null)[], note: string, cls = '', warn = false) {
  const b = H('button', { type: 'button', class: `book-grip ${cls}`.trim(), 'aria-pressed': 'false', 'aria-label': `${title}, ${sub}: ${fretText(v)}. Play it` },
    gripGrid(v.frets, { title, sub, under }), H('span', { class: 'book-grip-note' + (warn ? ' warn' : '') }, note));
  return b;
}

/** the chord in each of the key's boxes: the box, the shape it takes there, its grip and each string's degree */
export function boxGripsOf(key: string, chord: string) {
  const c = chordOf(chord), r = pcOf(c.root), tones = c.notes.map(pcOf), minor = c.kind === 'm';
  return boxes(pcOf(key), false).map(b => {
    const v = boxShapes(tones, r, [], b)[0];
    return { box: b, shape: chordShapeIn(b, r, minor), v, degrees: v ? v.frets.map((f, s) => (f === null ? null : DEG[mod(TUNING[s] + f - r, 12)] ?? '?')) : [] };
  });
}
export function boxGrips(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  void level;
  const key = p.key ?? 'C', chord = p.chord ?? 'G', rows = boxGripsOf(key, chord), out = readout();
  const cards = rows.filter(x => x.v).map(x => {
    const b = card(st, x.v!, `${x.box.shape} box`, `${x.shape} shape`, x.degrees, fretText(x.v!));
    b.addEventListener('click', () => { cards.forEach(o => o.setAttribute('aria-pressed', String(o === b))); strum(st, x.v!);
      const count = (d: string) => x.degrees.filter(y => y === d).length;
      out.textContent = `${chord} in the ${x.box.shape} box, its ${x.shape} shape: ${fretText(x.v!)}; the root ${count('1')}×, the 3rd ${count('3')}×, the 5th ${count('5')}×.`; });
    return b;
  });
  out.textContent = `${chord} in each of ${key}'s five boxes. Click a grid to hear it.`;
  return frame('book-fig-bgrips', H('div', { class: 'book-grips' }, ...cards), out);
}

/** the triads of the chord's scale over its root, but the root's own (each a grip over the root in the bass) */
export function upperTriadsOf(key: string, chord: string) {
  const r = readChord(chord);
  if (!r.ok) throw new Error(r.error);
  const sc = chordScale(r.chord, { tonic: key, kind: '' }), root = pcOf(r.chord.root);
  return triadsOver(r.chord, sc).filter(t => t.labels[0] !== '1').map(t => ({ ...t, v: triadOver(root, t.notes.map(pcOf), 0) }));
}
export function upperTriads(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', chord = p.chord ?? 'Cmaj7', root = chordOf(chord).root, rows = upperTriadsOf(key, chord), out = readout();
  const lab = (pc: number) => { const t = rows.flatMap(x => x.notes.map((n, i) => [pcOf(n), x.labels[i]] as const)).find(([q]) => q === pc); return pc === pcOf(root) ? '1' : t?.[1] ?? ''; };
  const cards = rows.filter(x => x.v).map(x => {
    const title = level === 'advanced' ? `${x.name}/${root}` : x.name, under = x.v!.frets.map((f, s) => (f === null ? null : lab(mod(TUNING[s] + f, 12))));
    const note = x.avoid ? `holds the avoid note, the ${x.avoid.label}` : x.inside ? `inside ${chord}` : `over ${chord}: ${x.result}`;
    const b = card(st, x.v!, title, x.labels.join(' '), under, note, x.avoid ? 'avoid' : '', !!x.avoid);
    b.addEventListener('click', () => { cards.forEach(o => o.setAttribute('aria-pressed', String(o === b))); strum(st, x.v!);
      out.textContent = `${x.name} over ${root} (${fretText(x.v!)}): ${x.notes.join(' ')} are the ${x.labels.join(', ')} of ${root}. ${x.avoid ? `It holds the ${x.avoid.label}, ${x.avoid.why}.` : x.inside ? `All three are in ${chord}.` : `Over ${chord} it makes ${x.result}.`}`; });
    return b;
  });
  out.textContent = `The key's triads over ${root} in the bass. Click one to hear it.`;
  return frame('book-fig-utri', H('div', { class: 'book-grips' }, ...cards), out);
}
