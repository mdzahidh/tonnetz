// The neck, small, for the figures of Parts IV and V: a stretch of the app's neck (high E on top, as in tab and as the
// app draws it), its strings named, the nut, the frets numbered as the app numbers them, and layers for the figure's
// own bands, lines and dots. Its own drawing, so a figure never moves the app's picked box.
import { S } from '../../view/svg';
import { TUNING, STRING_NAMES } from '../../models/pitch';
import { mod, NAMES } from '../../core/cd';

export interface BookNeck {
  svg: SVGSVGElement;
  /** under the dots: bands, lines */
  under: SVGGElement;
  /** the dots */
  dots: SVGGElement;
  /** over everything: arrows, labels */
  over: SVGGElement;
  /** fret f's middle (an open string: left of the nut); string s's line (0 the low E) */
  x(f: number): number; y(s: number): number;
  lo: number; hi: number; top: number; bottom: number;
}
export interface NeckOpts { fw?: number; sp?: number; strings?: number[]; top?: number; marks?: number[] }

/** a neck from fret lo to fret hi (lo 0: the nut and the open strings), the strings asked for (default all six) */
export function bookNeck(label: string, lo: number, hi: number, o: NeckOpts = {}): BookNeck {
  const fw = o.fw ?? 40, sp = o.sp ?? 24, strings = o.strings ?? [0, 1, 2, 3, 4, 5], top = o.top ?? 34;
  const X0 = lo === 0 ? 54 : 34, x = (f: number) => (f === 0 && lo === 0 ? X0 - 16 : X0 + (f - lo + (lo === 0 ? 0 : 1) - 0.5) * fw);
  const wire = (f: number) => X0 + (f - lo + (lo === 0 ? 0 : 1)) * fw;
  const hiS = Math.max(...strings), loS = Math.min(...strings);
  const y = (s: number) => top + (hiS - s) * sp, bottom = y(loS);
  const W = wire(hi) + 16, H = bottom + 34;
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'book-figsvg book-neck', role: 'img', 'aria-label': label }) as SVGSVGElement;
  // (a short stretch of neck is not blown up to the page's width: at most a quarter larger than drawn)
  svg.style.maxWidth = `${Math.round(W * 1.25)}px`;
  const base = S('g'), under = S('g'), dots = S('g'), over = S('g');
  svg.append(base, under, dots, over);
  for (const s of strings) base.append(S('text', { x: (lo === 0 ? 8 : 6), y: y(s) + 4.5, class: 'book-neck-name' }, STRING_NAMES[s]),
    S('line', { x1: lo === 0 ? X0 : X0 - 6, y1: y(s), x2: wire(hi) + 6, y2: y(s), class: 'book-neck-str' }));
  if (lo === 0) base.append(S('line', { x1: X0, y1: top - 3, x2: X0, y2: bottom + 3, class: 'book-neck-nut' }));
  for (let f = Math.max(1, lo === 0 ? 1 : lo); f <= hi; f++) base.append(S('line', { x1: wire(f), y1: top, x2: wire(f), y2: bottom, class: 'book-neck-fret' }));
  if (lo !== 0) base.append(S('line', { x1: wire(lo - 1), y1: top, x2: wire(lo - 1), y2: bottom, class: 'book-neck-fret' }));
  for (const f of o.marks ?? [3, 5, 7, 9, 12, 15, 17]) if (f >= Math.max(lo, 1) && f <= hi)
    base.append(S('text', { x: x(f), y: bottom + 24, 'text-anchor': 'middle', class: 'book-neck-num' }, String(f)));
  return { svg, under, dots, over, x, y, lo, hi, top, bottom };
}

/** the pitch at string s, fret f, as MIDI */
export const midiAt = (s: number, f: number) => TUNING[s] + f;
/** its pitch class's plain name (sharps and flats as the app's NAMES) */
export const nameAt = (s: number, f: number) => NAMES[mod(TUNING[s] + f, 12)];

/** a dot on the neck: a circle with its text (a letter or a number), its class saying how it is lit */
export function neckDot(n: BookNeck, s: number, f: number, text: string, cls = '', r = 11) {
  const g = S('g', { class: `book-ndot ${cls}`.trim(), 'data-s': s, 'data-f': f });
  g.append(S('circle', { cx: n.x(f), cy: n.y(s), r }));
  if (text) g.append(S('text', { x: n.x(f), y: n.y(s) + 4.2, 'text-anchor': 'middle' }, text));
  n.dots.append(g);
  return g;
}
/** the app's home star (a five-pointed star), centred at x, y */
export function star(x: number, y: number, r = 7) {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return `${(x + q * Math.cos(a)).toFixed(2)},${(y + q * Math.sin(a)).toFixed(2)}`; });
  return S('polygon', { points: pts.join(' '), class: 'book-star' });
}
/** a band over a box's frets, its name over it */
export function boxBand(n: BookNeck, lo: number, hi: number, name: string, cls = '', row = 0) {
  const x1 = lo === 0 ? n.x(0) - 14 : n.x(lo) - 20, x2 = n.x(hi) + 20, g = S('g', { class: `book-box ${cls}`.trim() });
  g.append(S('rect', { x: x1, y: n.top - 14, width: x2 - x1, height: n.bottom - n.top + 28, rx: 7, class: 'book-box-band' }));
  if (name) g.append(S('text', { x: (x1 + x2) / 2, y: n.top - 20 - row * 16, 'text-anchor': 'middle', class: 'book-box-name' }, name));
  n.under.append(g);
  return g;
}
