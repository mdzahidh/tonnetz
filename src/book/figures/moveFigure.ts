// Figure 11b and 13b, a move: two chords as the Key view's move diagram draws them (lineDiagram.ts: the first chord
// above, the one it lands on below, a line from each note to where it goes, labeled in frets, the tritone in red),
// paired as the app's voice leading pairs them (transitions.ts, voiceMoves). The reader plays the two chords on the
// frets, then only the notes that pull (the tritone, or the notes a half step from their landing), and picks another
// move. A minor key's three endings stand side by side.
import { pitchName } from '../../models/pitch';
import { H } from '../../view/svg';
import { lineDiagram } from '../../view/lineDiagram';
import { featured, moveOf, strum, strumGrip } from '../keyTheory';
import { bar, choice, frame, playButton, readout } from './kit';
import type { BookState } from './state';

/** the moves a figure offers, by its first move (docs/BOOK_FIGURES.md, move) */
export const MOVE_LISTS: Record<string, [string, string][]> = {
  'C:G7>C': [['G7', 'C'], ['F', 'C'], ['G7', 'Am']],
  'Am:Em>Am': [['Em', 'Am'], ['E', 'Am'], ['E7', 'Am']],
};
const up = (k: number) => (k > 0 ? 'rises' : 'falls');
/** a move in words: what stays, what rises or falls, by how many frets */
export function moveWords(from: string, to: string): string {
  const m = moveOf(from, to);
  return [...m.held.map(n => `${n} stays`), ...m.voices.map(v => (v.also.length
    ? `${v.from} moves ${Math.abs(v.frets)} frets, to ${[v.to, ...v.also].join(' or ')}`
    : `${v.from} ${up(v.frets)} ${Math.abs(v.frets)} fret${Math.abs(v.frets) > 1 ? 's' : ''} to ${v.to}`))].join('. ') + '.';
}

function column(st: BookState, from: string, to: string, out: HTMLElement, busy: { on: string | null; sync: (() => void)[] }) {
  const m = moveOf(from, to), f = featured(from, to);
  const svg = lineDiagram({ src: { name: from, root: m.from.notes[0] }, dst: { name: to, root: m.to.notes[0] }, held: m.held, moves: m.moves });
  svg.classList.add('book-move-svg');
  const run = (tag: string, steps: Parameters<BookState['voice']>[0], said: string, secs: number) => {
    if (busy.on === tag) { st.quiet(); busy.on = null; busy.sync.forEach(s => s()); return; }
    st.voice(steps); busy.on = tag; busy.sync.forEach(s => s()); out.textContent = said;
    const t = window.setTimeout(() => { if (busy.on === tag) { busy.on = null; busy.sync.forEach(s => s()); } }, secs * 1000); st.onDispose(() => clearTimeout(t));
  };
  const both = `${from}>${to}`, two = `${from}>${to}:notes`;
  const pb = playButton(`${from} → ${to}`, () => run(both, [strumGrip(from, 1.6), strumGrip(to, 2.4)], moveWords(from, to), 4), () => busy.on === both, `Play ${from} then ${to}`);
  const nm = (ms: number[], spell: string[]) => ms.map(x => pitchName(x, spell));
  const word = f.from.length === 2 ? 'The two notes' : f.from.length === 1 ? 'The moving note' : '';
  const nb = word ? playButton(word, () => run(two, [strum(f.from, 1.6, nm(f.from, m.from.notes).join(' + ')), strum(f.to, 2.4, nm(f.to, m.to.notes).join(' + '))],
    `${nm(f.from, m.from.notes).join(' and ')}, then ${nm(f.to, m.to.notes).join(' and ')}` + (m.tritone && f.names.every(([a]) => m.tritone!.includes(a)) ? ': the tritone closes.' : '.'), 4),
    () => busy.on === two, `${word}: ${f.names.map(([a, b]) => `${a} to ${b}`).join(', ')}`) : null;
  busy.sync.push(pb.sync, ...(nb ? [nb.sync] : []));
  return H('div', { class: 'book-movecol', 'data-move': both }, svg, bar(pb.el, ...(nb ? [nb.el] : [])));
}

export function moveFigure(st: BookState, params: Record<string, string>): HTMLElement {
  const key = params.key ?? 'C', from = params.from ?? 'G7', to = params.to ?? 'C';
  const list = MOVE_LISTS[`${key}:${from}>${to}`] ?? [[from, to]], out = readout();
  const busy = { on: null as string | null, sync: [] as (() => void)[] };
  // a minor key's endings side by side (the page is wide enough for three); a major key's, one at a time, picked
  if (key.endsWith('m')) {
    out.textContent = list.map(([a, b]) => `${a} → ${b}: ${moveWords(a, b)}`).join(' ');
    return frame('book-fig-move side', H('div', { class: 'book-moves' }, ...list.map(([a, b]) => column(st, a, b, out, busy))), out);
  }
  const host = H('div', { class: 'book-moves' });
  const show = (i: number) => { busy.sync = []; host.replaceChildren(column(st, ...list[i], out, busy)); out.textContent = moveWords(...list[i]); };
  const pick = choice('Move', list.map(([a, b], i) => [String(i), `${a} → ${b}`] as [string, string]), '0', v => { st.quiet(); busy.on = null; show(+v); }, true);
  show(0);
  return frame('book-fig-move', ...(list.length > 1 ? [bar(pick.el)] : []), host, out);
}
