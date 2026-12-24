// A chord's shape drawn small, lying as the neck does (the nut at the left, the low E at the bottom), for the Composer:
// every note played says its degree in the chord, the root in red, and the frets are numbered under it.
import { mod } from '../core/cd';
import type { TypedChord } from './chordText';
import type { Frets } from './grips';
import { S } from './svg';
import { pcOf } from './theory';
import { fingersFor, TUNING } from './voicings';

const X0 = 16, W = 16.5, G = 13, TOP = 7.5, Y = (s: number) => TOP + (5 - s) * G;
/** the frets shown: four, from the nut where the shape reaches it, else from its lowest; more where it stretches */
export function fretsOf(g: Frets): [number, number] {
  const f = g.filter((x): x is number => !!x), hi = Math.max(4, ...f), lo = Math.min(...f, hi);
  return hi <= 4 ? [1, 4] : [lo, Math.max(lo + 3, hi)];
}
export const gripWidth = (g: Frets) => { const [lo, hi] = fretsOf(g); return X0 + (hi - lo + 1) * W + 2; };
export const GRIP_H = 91;
export function gripSvg(g: Frets, c: TypedChord): SVGSVGElement {
  const [lo, hi] = fretsOf(g), n = hi - lo + 1, x = (k: number) => X0 + k * W, w = gripWidth(g);
  const svg = S('svg', { class: 'grip', viewBox: `0 0 ${w} ${GRIP_H}`, width: w, height: GRIP_H, role: 'img', 'aria-label': `${c.name}: ${g.map(f => f ?? 'x').join(' ')}` });
  for (let s = 0; s < 6; s++) svg.append(S('line', { x1: X0, y1: Y(s), x2: x(n), y2: Y(s), stroke: 'var(--neck-str)', 'stroke-width': 1.3 - s * 0.1, 'stroke-opacity': 0.75 }));
  for (let k = 0; k <= n; k++) { const nut = !k && lo === 1; svg.append(S('line', { x1: x(k), y1: Y(5), x2: x(k), y2: Y(0), stroke: nut ? 'var(--neck-nut)' : 'var(--line-strong)', 'stroke-width': nut ? 3 : 1 })); }
  // the index across the strings
  const one = (fingersFor(g) ?? []).flatMap((k, s) => (k === 1 ? [s] : []));
  if (one.length > 1) { const cx = x(g[one[0]]! - lo + 0.5); svg.append(S('line', { x1: cx, y1: Y(one[0]), x2: cx, y2: Y(one[one.length - 1]), stroke: 'var(--faint)', 'stroke-width': 7, 'stroke-linecap': 'round' })); }
  g.forEach((f, s) => {
    const cy = Y(s);
    if (f === null) { svg.append(S('path', { d: `M4.2 ${cy - 3}l6 6m0-6l-6 6`, stroke: 'var(--home)', 'stroke-width': 1.5 })); return; }
    const pc = mod(TUNING[s] + f, 12), root = pc === pcOf(c.root), i = c.notes.findIndex(m => pcOf(m) === pc), cx = f ? x(f - lo + 0.5) : 7.4;
    svg.append(S('circle', { cx, cy, r: f ? 6.4 : 6, fill: root ? 'var(--home)' : 'var(--card)', stroke: root ? 'var(--home)' : 'var(--ink)', 'stroke-width': 1.2 }),
      S('text', { x: cx, y: cy + 3, 'font-size': c.formula[i]?.length > 2 ? 7 : 8.6, 'font-weight': 700, fill: root ? 'var(--on-ink)' : 'var(--ink)', 'text-anchor': 'middle' }, c.formula[i] ?? ''));
  });
  for (let k = 0; k < n; k++) svg.append(S('text', { x: x(k + 0.5), y: Y(0) + 16, 'font-size': 9, 'font-weight': 600, fill: 'var(--mute)', 'text-anchor': 'middle' }, String(lo + k)));
  return svg;
}
