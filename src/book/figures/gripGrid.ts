// A chord grid, small, for the figures of Parts IV and V (box-grips, upper-triads, twelve-bars): it lies as the app's neck does (F203),
// the high E on top and the nut at the left; the first fret's number under it when it is not the nut; ✕ left of a string not played, ○ left
// of an open one; at each string's right end a mark of the figure's choosing (a degree). Part II's chord-grids figure is built apart.
import { S } from '../../view/svg';

export interface GridOpts { title?: string; sub?: string; under?: (string | null)[]; cls?: string }
/** a grid for frets (low E first; null: not played) */
export function gripGrid(frets: (number | null)[], o: GridOpts = {}): SVGSVGElement {
  const played = frets.filter((f): f is number => f !== null && f > 0), lo = played.length ? Math.min(...played) : 1, hi = played.length ? Math.max(...played) : 1;
  const first = hi <= 4 ? 1 : lo, rows = Math.max(4, hi - first + 1);
  const X0 = 26, FW = 30, Y0 = o.sub ? 46 : 30, SP = 17, END = X0 + rows * FW, y = (s: number) => Y0 + (5 - s) * SP, W = END + (o.under ? 26 : 10), H = y(0) + (first > 1 ? 26 : 12);
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: `book-lygrid ${o.cls ?? ''}`.trim(), role: 'img', 'aria-label': `${o.title ?? 'A grip'}: ${frets.map(f => (f === null ? 'x' : f)).join(' ')}` }) as SVGSVGElement;
  if (o.title) svg.append(S('text', { x: (X0 + END) / 2, y: 13, 'text-anchor': 'middle', class: 'book-grid-title' }, o.title));
  if (o.sub) svg.append(S('text', { x: (X0 + END) / 2, y: 29, 'text-anchor': 'middle', class: 'book-grid-sub' }, o.sub));
  for (let s = 0; s < 6; s++) svg.append(S('line', { x1: X0, y1: y(s), x2: END, y2: y(s), class: 'book-grid-str' }));
  for (let r = 0; r <= rows; r++) svg.append(S('line', { x1: X0 + r * FW, y1: y(5), x2: X0 + r * FW, y2: y(0), class: r === 0 && first === 1 ? 'book-grid-nut' : 'book-grid-fret' }));
  if (first > 1) svg.append(S('text', { x: X0 + FW / 2, y: y(0) + 22, 'text-anchor': 'middle', class: 'book-grid-pos' }, `${first}`));
  frets.forEach((f, s) => {
    if (f === null) svg.append(S('path', { d: `M${X0 - 17} ${y(s) - 4}l8 8m0 -8l-8 8`, class: 'book-grid-x' }));
    else if (f === 0) svg.append(S('circle', { cx: X0 - 13, cy: y(s), r: 4.6, class: 'book-grid-open' }));
    else svg.append(S('circle', { cx: X0 + (f - first + 0.5) * FW, cy: y(s), r: 7.4, class: 'book-grid-dot' }));
    const u = o.under?.[s];
    if (u) svg.append(S('text', { x: END + 7, y: y(s) + 4, class: 'book-grid-deg' }, u));
  });
  return svg;
}
