// Figure 4b, the open strings: the app's own neck (src/view/neck.ts), frets 0 to 5, no key marks, with the six open
// strings named and, between each pair, the number of frets from one to the next: 5, 5, 5, 4, 5. The reader clicks a
// string to hear it, and a pair to hear the lower string fretted against the upper one open (the same note).
import { S } from '../../view/svg';
import { neckFrame } from '../../view/neck';
import type { Box } from '../../models/voicings';
import { OPEN, OPEN_GAPS, fretHz } from '../tuning';
import { tone } from '../listen';
import { frame, pressable, readout } from './kit';
import type { BookState } from './state';

const FRETS = 5, SP = 24;

export function openStrings(st: BookState): HTMLElement {
  const none = { shape: '', lo: 0, hi: 0 } as Box;
  const f = neckFrame(none, [], 'E', false, 'The neck’s six open strings, and the frets from each to the next', { shade: false, sp: SP });
  const svg = f.svg;
  const right = f.x(FRETS) + 30, top = f.y(5) - 26, bottom = f.y(0) + 34;
  svg.setAttribute('viewBox', `0 ${top} ${right + 150} ${bottom - top}`);
  svg.classList.add('book-open');
  // (the neck is drawn to its last fret: past fret 5 it is covered, leaving room for the names and the brackets)
  svg.append(S('rect', { x: right - 8, y: top, width: 900, height: bottom - top, fill: 'var(--card)' }));
  const out = readout();
  out.textContent = `E2 ${OPEN[0].hz.toFixed(2)}, A2 ${OPEN[1].hz.toFixed(2)}, D3 ${OPEN[2].hz.toFixed(2)}, G3 ${OPEN[3].hz.toFixed(2)}, B3 ${OPEN[4].hz.toFixed(2)}, E4 ${OPEN[5].hz.toFixed(2)} Hz: ${OPEN_GAPS.join(' + ')} = 24 frets, two octaves.`;
  // each string: a wide clear band takes the click; its name and pitch at the right
  OPEN.forEach((s, i) => {
    const y = f.y(i), g = S('g', { class: 'book-ostr', 'data-string': i });
    g.append(S('rect', { x: 0, y: y - SP / 2, width: right + 4, height: SP, fill: 'transparent' }),
      S('text', { x: right + 22, y: y + 4, class: 'book-small' }, `${s.name}${s.oct} · ${s.hz.toFixed(2)} Hz`));
    pressable(g, `The open ${s.name} string, ${s.name}${s.oct}, ${s.hz.toFixed(2)} Hz: play it`, () => {
      st.voice([{ amps: [], dur: 2, voices: [tone(s.hz)] }]);
      out.textContent = `The open ${s.name} string: ${s.name}${s.oct}, ${s.hz.toFixed(2)} Hz.`;
    });
    svg.append(g);
  });
  // between each pair: the frets from one string to the next, on a bracket at the neck's right
  OPEN_GAPS.forEach((k, i) => {
    const y1 = f.y(i), y2 = f.y(i + 1), x = right - 6, g = S('g', { class: 'book-gap', 'data-gap': i });
    // the lower string's fret k marked: the upper string's open note
    g.append(S('circle', { cx: f.x(k), cy: y1, r: 9, class: 'book-same' }), S('text', { x: f.x(k), y: y1 + 4, 'text-anchor': 'middle', class: 'book-same-t' }, String(k)),
      S('path', { d: `M${x} ${y1 - 3}q8 0 8 ${(y2 - y1) / 2 + 3}q0 ${(y2 - y1) / 2 + 3} -8 ${(y2 - y1) / 2 + 3}`, class: 'book-brace' }),
      S('rect', { x: f.x(k) - 11, y: y2, width: x + 14 - f.x(k) + 11, height: y1 - y2, fill: 'transparent' }));
    const lo = OPEN[i], hi = OPEN[i + 1];
    pressable(g, `${lo.name} string at fret ${k} against the open ${hi.name}: the same note`, () => {
      const a = fretHz(lo.n + k), b = hi.hz;
      st.voice([{ amps: [], dur: 1.4, voices: [tone(a)] }, { amps: [], dur: 1.4, voices: [tone(b)] }, { amps: [], dur: 2, voices: [tone(a), tone(b)] }]);
      out.textContent = `${lo.name} string, fret ${k}: ${a.toFixed(2)} Hz; the open ${hi.name}: ${b.toFixed(2)} Hz. The same note.`;
    });
    svg.append(g);
  });
  return frame('book-fig-open', svg, out);
}
