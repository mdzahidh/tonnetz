// Figure 9b, the scale on one string: one string of the app's neck (its lines and fret numbers), frets 0 to 13, the
// key's notes from the tonic to its octave marked and named, and over each step a bracket saying "whole" (two frets) or
// "half" (one). A click on a note sounds it; the play button runs the scale up.
import { S } from '../../view/svg';
import { mod } from '../../core/cd';
import { STRING_NAMES, TUNING, midiHz, pitchName } from '../../models/pitch';
import { pcOf } from '../../models/note';
import { scaleOf, strum } from '../keyTheory';
import { bar, frame, playButton, pressable, readout, svgBox } from './kit';
import type { BookState } from './state';

const LAST = 13, X0 = 46, FW = 44, W = X0 + FW * LAST + 24;
/** the key's notes on one string, from the tonic's first fret to its octave: fret, MIDI, name; and the steps between */
export function scaleOnString(key: string, string: string) {
  const s = STRING_NAMES.lastIndexOf(string) >= 0 ? (string === 'E' ? 5 : STRING_NAMES.indexOf(string)) : 4, open = TUNING[s];
  const scale = scaleOf(key), tonic = pcOf(scale[0]);
  const first = [...Array(12).keys()].find(f => f > 0 && mod(open + f, 12) === tonic)!;
  const notes = [...Array(LAST + 1).keys()].filter(f => f >= first && f <= first + 12 && scale.some(n => pcOf(n) === mod(open + f, 12)))
    .map(f => ({ fret: f, midi: open + f, name: pitchName(open + f, scale) }));
  const steps = notes.slice(1).map((n, i) => n.fret - notes[i].fret);
  return { s, notes, steps };
}

export function scaleString(st: BookState, params: Record<string, string>): HTMLElement {
  const key = params.key ?? 'C', string = params.string ?? 'B', { notes, steps } = scaleOnString(key, string), out = readout();
  const x = (f: number) => X0 + (f - 0.5) * FW, Y = 92, svg = svgBox(W, 140, `The scale of ${key} on the ${string} string: ${notes.map(n => n.name).join(' ')}`, 'fd book-onestring');
  svg.append(S('text', { x: 8, y: Y + 4, class: 'fd-pos' }, string),
    S('line', { x1: X0, y1: Y, x2: X0 + FW * LAST, y2: Y, class: 'fd-str' }), S('line', { x1: X0, y1: Y - 14, x2: X0, y2: Y + 14, class: 'fd-nut' }));
  for (let f = 1; f <= LAST; f++) svg.append(S('line', { x1: X0 + f * FW, y1: Y - 12, x2: X0 + f * FW, y2: Y + 12, class: 'fd-fret' }));
  for (let f = 0; f <= LAST; f++) svg.append(S('text', { x: f ? x(f) : X0 - 16, y: Y + 36, 'text-anchor': 'middle', class: 'fd-num' }, String(f)));
  // the brackets: whole or half, over each step
  steps.forEach((k, i) => {
    const a = x(notes[i].fret) + 6, b = x(notes[i + 1].fret) - 6, top = Y - 34;
    svg.append(S('path', { d: `M${a} ${top + 7}V${top}H${b}V${top + 7}`, class: 'book-bracket' + (k === 1 ? ' half' : '') }),
      S('text', { x: (a + b) / 2, y: top - 6, 'text-anchor': 'middle', class: 'book-small' + (k === 1 ? ' book-lit' : '') }, k === 2 ? 'whole' : k === 1 ? 'half' : `${k} frets`));
  });
  const play = (i: number) => { const n = notes[i]; st.voice([strum([n.midi], 1.4, n.name)]); out.textContent = `${n.name}, fret ${n.fret}: ${midiHz(n.midi).toFixed(2)} Hz.`; };
  notes.forEach((n, i) => {
    const g = S('g', { class: 'book-snote', 'data-fret': n.fret });
    g.append(S('circle', { cx: x(n.fret), cy: Y, r: 13, class: 'book-sdot' + (i === 0 || i === notes.length - 1 ? ' home' : '') }),
      S('text', { x: x(n.fret), y: Y + 4.5, 'text-anchor': 'middle', class: 'book-sname' }, n.name.replace(/\d+$/, '')));
    pressable(g, `${n.name}, fret ${n.fret}: play it`, () => play(i));
    svg.append(g);
  });
  let playing = false;
  const pb = playButton('Play the scale up', () => {
    if (playing) { st.quiet(); playing = false; pb.sync(); return; }
    st.voice(notes.map((n, i) => strum([n.midi], i === notes.length - 1 ? 1.5 : 0.5, n.name)));
    playing = true; pb.sync();
    const t = window.setTimeout(() => { playing = false; pb.sync(); }, (0.5 * (notes.length - 1) + 1.5) * 1000); st.onDispose(() => clearTimeout(t));
  }, () => playing);
  const halves = steps.flatMap((k, i) => (k === 1 ? [`${notes[i].name.replace(/\d+$/, '')}–${notes[i + 1].name.replace(/\d+$/, '')}`] : []));
  out.textContent = `Steps in frets: ${steps.join(' ')}. The half steps: ${halves.join(' and ')}.`;
  return frame('book-fig-scalestring', svg, bar(pb.el), out);
}
