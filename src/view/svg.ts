export const NS = 'http://www.w3.org/2000/svg';
/** home's color, one red everywhere: the star on the map's home note and home chord, the neck's 1 and home (CSS --home) */
export const HOME = '#c53030';
type Attrs = Record<string, string | number>;

/** a design token's value ('var(--map-ink)' → '#2a2a22'), read once and kept */
const tokens = new Map<string, string>();
export function token(v: string): string {
  let t = tokens.get(v);
  if (t === undefined) {
    const name = v.slice(4, -1).trim();
    t = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || v;
    tokens.set(v, t);
  }
  return t;
}

export function S<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, text?: string): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  // (a theme's token, var(--map-ink), is resolved to its value once per theme: SVG presentation attributes take no
  // var(), and a style per element slowed the map's redraw; F15)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, typeof v === 'string' && v.startsWith('var(') ? token(v) : String(v));
  if (text != null) e.textContent = text;
  return e;
}

export function H<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = String(v)) : e.setAttribute(k, String(v));
  e.append(...kids);
  return e;
}

/** the warning mark (a triangle with "!"), drawn in the text's colour: a chord or note outside the key */
export const warnIcon = (size = 15) => {
  const s = S('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M8 1.8 L15 14.2 H1 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
    S('path', { d: 'M8 6.2 V9.6 M8 11.9 V12', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
  return s;
};

/** the one close button (RR6.5): a drawn ✕, 16px in the text's color, on a 28px target; every card and drawer uses it */
export function closeButton(label: string, title = 'Close'): HTMLButtonElement {
  const g = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  g.append(S('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
  const b = H('button', { type: 'button', class: 'x-close', 'aria-label': label, title });
  b.append(g);
  return b;
}

/** a five-pointed star (the home mark) as a path, centered on (cx, cy), r its outer radius */
export const starPath = (cx: number, cy: number, r: number) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r;
  return `${i ? 'L' : 'M'}${(cx + k * Math.cos(a)).toFixed(2)} ${(cy + k * Math.sin(a)).toFixed(2)}`;
}).join('') + 'Z';
/** home's star on a map, `size` its outer radius: red, a fine line of the page's color round it, so that it stands off a fill, an edge or a ring (F388) */
export const starMark = (x: number, y: number, size: number, cls = '') => S('path', { d: starPath(x, y, size), fill: HOME, stroke: 'var(--map-bg)', 'stroke-width': size * 0.36, 'paint-order': 'stroke',
  'stroke-linejoin': 'round', 'pointer-events': 'none', class: `map-star${cls}` });
/** its size on a map, in the map's type size: the same for the home note and the home chord */
export const HOME_STAR = 0.9;
/** the home note's: on the top of its circle, over whatever rings it has; the name keeps the circle. The same on the map, its circle of 5ths and every
 *  small map. `r`: the circle's radius */
export const rimStar = (x: number, y: number, r: number, size: number) => starMark(x, y - r * 1.08, size, ' home-rim');
/** home's star in a line of a legend, where a ★ of type size `fs` would sit with its baseline at y (drawn: each font draws that glyph its own way) */
export const homeStar = (x: number, y: number, fs: number) => starMark(x, y - fs * 0.36, fs * 0.44);
/** the one mark for "add to the Composer", wherever it stands (F147): a note, and a plus */
export const ADD_HEAD = { cx: 4.4, cy: 12.3, rx: 2.5, ry: 2 }, ADD_LINES = 'M6.7 12V2.6c.5 1.9 3.300 2 3 4.900M12 8.700v5.200M9.400 11.300h5.200';
