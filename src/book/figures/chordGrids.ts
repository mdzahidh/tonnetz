// Part II's chord grids (9c, 10c, 11c, 12b, 13d): a row of the app's own chord charts (chordShapes.ts, diagram), each in
// the grip the chapters name (keyTheory.ts), with its name, its numeral in the chapter's key and the note of each
// sounding string under it. A click on a grid strums it; with `marks=` (B>C,F>E: the notes rung in each grid, in turn)
// a second button plays only the marked notes, one grid after the next.
import { H, S } from '../../view/svg';
import { mod } from '../../core/cd';
import { diagram } from '../../view/chordChart';
import { pcOf } from '../../models/note';
import { TUNING } from '../../models/pitch';
import type { Voicing } from '../../models/voicings';
import { gripOf, numeralIn, strum, strumGrip, type Grip } from '../keyTheory';
import { bar, frame, playButton, readout } from './kit';
import type { BookState } from './state';

/** `marks=B>C,F>E`: the notes to ring in each grid, in order */
export const parseMarks = (s?: string) => (s ? s.split(',').map(g => g.split('>').map(x => x.trim()).filter(Boolean)) : []);
/** the notes of a grip that a mark rings: per grid, its marked note at the highest string that sounds it */
export function marked(grips: Grip[], marks: string[][]): number[][] {
  return grips.map((g, i) => (marks.map(m => m[i]).filter(Boolean) as string[]).map(n => Math.max(...g.midi.filter(m => mod(m, 12) === pcOf(n)))));
}
/** `numerals` false (`numerals=off`): a row whose chords the chapter does not read in its key (C7 as the V7 of F; one
 *  chord under a walking line) shows names only */
export function gridsOf(chords: string[], marks: string[][], key: string, numerals = true) {
  const grips = chords.map(gripOf), rings = marked(grips, marks);
  return grips.map((g, i) => ({ g, numeral: numerals ? numeralIn(key, g.name) : '', rings: rings[i] }));
}

export function chordGrids(st: BookState, params: Record<string, string>, key: string): HTMLElement {
  const chords = (params.chords ?? 'C').split(',').map(s => s.trim()).filter(Boolean), marks = parseMarks(params.marks);
  const rows = gridsOf(chords, marks, params.key ?? key, params.numerals !== 'off'), out = readout();
  const cells = rows.map(({ g, numeral, rings }) => {
    const v: Voicing = { frets: g.frets, midi: g.midi, pos: 0, fingers: 0, barre: null };
    const svg = diagram(v, m => g.names[g.midi.indexOf(m)].replace(/\d+$/, ''), pcOf(g.chord.notes[0]), m => rings.includes(m));
    // a marked note ringed (the chart's own mark gives way to the root's fill): drawn where the chart draws its dot
    const fr = g.frets.filter((f): f is number => f !== null && f > 0), hi = Math.max(0, ...fr), start = hi <= 4 ? 1 : Math.min(...fr);
    g.frets.forEach((f, s) => {
      if (f === null || !rings.includes(TUNING[s] + f)) return;
      const y = 9 + (5 - s) * 15, x = f === 0 ? 11 : 22 + (f - start + 0.5) * 22;
      svg.append(S('circle', { cx: x, cy: y, r: f === 0 ? 7.6 : 10.2, class: 'book-gridring' }));
    });
    const cell = H('button', { type: 'button', class: 'book-grid', 'data-chord': g.name, 'aria-label': `${g.name}${numeral ? ` (${numeral})` : ''}: ${g.names.join(' ')}. Play it` },
      H('span', { class: 'book-grid-name' }, H('b', {}, g.name), ...(numeral ? [H('span', { class: 'book-grid-num' }, numeral)] : [])),
      svg, H('span', { class: 'book-grid-notes' }, ...g.names.map((n, j) => H('span', { class: rings.includes(g.midi[j]) ? 'on' : '' }, n))));
    cell.addEventListener('click', () => { st.voice([strumGrip(g.name, 2.4)]); out.textContent = `${g.name}${numeral ? ` (${numeral})` : ''}: ${g.names.join(' ')}.`; });
    return cell;
  });
  const kids: Node[] = [H('div', { class: 'book-grids' }, ...cells)];
  if (rows.some(r => r.rings.length)) {
    let playing = false;
    const pb = playButton('Play the marked notes', () => {
      if (playing) { st.quiet(); playing = false; pb.sync(); return; }
      st.voice(rows.map(r => strum(r.rings, 1.3, `${r.g.name}: ${r.rings.map(m => r.g.names[r.g.midi.indexOf(m)]).join(' + ')}`)));
      playing = true; pb.sync();
      out.textContent = rows.map(r => r.rings.map(m => r.g.names[r.g.midi.indexOf(m)]).join(' + ')).join(', then ');
      const t = window.setTimeout(() => { playing = false; pb.sync(); }, rows.length * 1300); st.onDispose(() => clearTimeout(t));
    }, () => playing);
    kids.push(bar(pb.el));
  }
  out.textContent = 'Click a grid to hear it.';
  return frame('book-fig-grids', ...kids, out);
}
