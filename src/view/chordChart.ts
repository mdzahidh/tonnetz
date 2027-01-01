// A chord chart, the small window of the neck the panel draws for a chord (chordShapes.ts) and the book's chord grids
// draw (src/book/figures/chordGrids.ts). Its own module, so the book can draw it without the panel's modules.
import { mod } from '../core/cd';
import { S } from './svg';
import type { Voicing } from '../models/voicings';

// ---------------------------------------------------------------- a chord diagram
/** a small window of the neck, drawn as the neck under the map is: strings across, high E on top, frets left to
 *  right with the nut at the left (or the first fret's number below); x and o left of the nut, each dot named by
 *  its part of the chord, the root filled; `hl` marks the notes of an upper triad */
export function diagram(v: Voicing, labelOf: (midi: number) => string, rootPc: number, hl?: (midi: number) => boolean) {
  const fr = v.frets.filter((f): f is number => f !== null && f > 0);
  const hi = fr.length ? Math.max(...fr) : 0, lo = fr.length ? Math.min(...fr) : 1;
  const start = hi <= 4 ? 1 : lo, cols = Math.max(4, hi - start + 1);
  const X0 = 22, DX = 22, Y0 = 9, DY = 15, W = X0 + DX * cols + 6, Ht = Y0 + DY * 5 + 20;
  const y = (s: number) => Y0 + (5 - s) * DY;                       // string s: 0 the low E (bottom) … 5 the high E (top)
  const svg = S('svg', { class: 'fd', width: W, height: Ht, viewBox: `0 0 ${W} ${Ht}`, 'aria-hidden': 'true' });
  for (let s = 0; s < 6; s++) svg.append(S('line', { x1: X0, y1: y(s), x2: X0 + DX * cols, y2: y(s), class: 'fd-str' + (v.frets[s] === null ? ' muted' : '') }));
  for (let c = 0; c <= cols; c++) svg.append(S('line', { x1: X0 + c * DX, y1: y(5), x2: X0 + c * DX, y2: y(0), class: c === 0 && start === 1 ? 'fd-nut' : 'fd-fret' }));
  if (start > 1) svg.append(S('text', { x: X0 + DX * 0.5, y: Ht - 4, class: 'fd-pos', 'text-anchor': 'middle' }, `${start}`));
  if (v.barre !== null) {
    const ss = v.frets.map((f, s) => [f, s] as const).filter(([f]) => f !== null);
    const from = ss.find(([f]) => f === v.barre)![1], to = ss[ss.length - 1][1], x = X0 + (v.barre - start + 0.5) * DX;
    svg.append(S('line', { x1: x, y1: y(from), x2: x, y2: y(to), class: 'fd-barre' }));
  }
  let k = 0;
  v.frets.forEach((f, s) => {
    const yy = y(s), xo = X0 - 11;
    if (f === null) { svg.append(S('path', { d: `M${xo - 4} ${yy - 4}l8 8M${xo + 4} ${yy - 4}l-8 8`, class: 'fd-x' })); return; }
    const midi = v.midi[k++], cls = mod(midi, 12) === rootPc ? ' fd-root' : hl?.(midi) ? ' fd-hl' : '';
    if (f === 0) { svg.append(S('circle', { cx: xo, cy: yy, r: 4.6, class: 'fd-open' + cls })); return; }
    const x = X0 + (f - start + 0.5) * DX;
    svg.append(S('circle', { cx: x, cy: yy, r: 7.2, class: 'fd-dot' + cls }),
      S('text', { x, y: yy + 3.4, class: 'fd-lab' + cls, 'text-anchor': 'middle' }, labelOf(midi)));
  });
  return svg;
}
