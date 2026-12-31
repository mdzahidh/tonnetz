// A chord's outline as it lies on the map, small: beside its name in the panels.
import { xy, type Pt } from '../core/cd';
import { S } from './svg';

/** a chord's shape on the lattice, small: its tones at their true places (the map's geometry), the
 *  intervals between neighbors drawn as on the map, the root filled */
export function glyph(shape: Pt[]) {
  const ps = shape.map(p => xy(p)).map(([x, y]) => [x, -y] as Pt);
  const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
  const k = Math.min(56 / w, 34 / h, 30), W = 72, Hh = 46;
  const at = ([x, y]: Pt): Pt => [8 + (x - x0) * k + (56 - w * k) / 2, 6 + (y - y0) * k + (34 - h * k) / 2];
  const svg = S('svg', { class: 'cglyph', width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' });
  const adj = (u: Pt, v: Pt) => { const da = v[0] - u[0], db = v[1] - u[1]; return Math.abs(da) + Math.abs(db) === 1 || da * db === -1 && Math.abs(da) === 1; };
  for (let i = 0; i < shape.length; i++) for (let j = i + 1; j < shape.length; j++) for (let l = j + 1; l < shape.length; l++)
    if (adj(shape[i], shape[j]) && adj(shape[j], shape[l]) && adj(shape[i], shape[l]))
      svg.append(S('polygon', { points: [i, j, l].map(n => at(ps[n]).join(',')).join(' '), class: 'gtri' }));
  for (let i = 0; i < shape.length; i++) for (let j = i + 1; j < shape.length; j++) if (adj(shape[i], shape[j])) {
    const [[x1, y1], [x2, y2]] = [at(ps[i]), at(ps[j])], m3 = Math.abs(shape[j][0] - shape[i][0]) === 1 && shape[j][1] - shape[i][1] === -(shape[j][0] - shape[i][0]);
    svg.append(S('line', { x1, y1, x2, y2, class: m3 ? 'gm3' : 'ged' }));
  }
  for (let i = 1; i < shape.length; i++) if (!shape.some((o, j) => j !== i && adj(o, shape[i]))) {
    const [[x1, y1], [x2, y2]] = [at(ps[0]), at(ps[i])];
    svg.append(S('line', { x1, y1, x2, y2, class: 'gfar' }));
  }
  ps.forEach((p, i) => { const [x, y] = at(p); svg.append(S('circle', { cx: x, cy: y, r: 3.6, class: i ? 'gdot' : 'groot' })); });
  return svg;
}
