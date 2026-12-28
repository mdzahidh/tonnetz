// What lies on the map (a chord or a note chosen, its rings, badges and tag, a move's shapes and arrows, the scale's marks) goes along
// while the map bends into the circle of fifths and back (F23, F268). It is drawn on the flat map, as always; here each part is moved to
// where the bent map has its place: lines, triangles and arrows by their points, a ring with its note and in its size, and what
// is read (a badge, a name, a tag) as it stands, upright and as large, with what it belongs to.
import { xy, type Pt } from '../core/cd';
import type { RingGeo } from './rings';

const [AX, AY] = xy([1, 0]), [BX, BY] = xy([0, 1]), DET = AX * BY - AY * BX;
/** a place on the flat map, as fifths and thirds: between the notes too */
export const placeOf = (x: number, y: number): Pt => [(x * BY + y * BX) / DET, (-y * AX - x * AY) / DET];      // (screen: y down)

const NUM = /-?\d*\.?\d+(?:e-?\d+)?/gi;
const nums = (s: string | null) => (s ?? '').match(NUM)?.map(Number) ?? [];
type Look = Record<string, string>;
const read = (e: Element, ks: string[]): Look => Object.fromEntries(ks.map(k => [k, e.getAttribute(k) ?? '0']));
const SHAPES: Record<string, string[]> = { line: ['x1', 'y1', 'x2', 'y2'], circle: ['cx', 'cy', 'r'], polygon: ['points'], polyline: ['points'], path: ['d'] };

/** how what lies on the map is moved: `hub`, what a small mark stands beside, with how large names are there now (the + beside a chord's name) */
export function bender(hub: (g: Element, to: RingGeo) => { at: Pt; to: Pt; k: number } | null) {
  const flat = new WeakMap<Element, Look>();        // each part as it was drawn, on the flat map
  return (layers: Element[], to: RingGeo) => {
    const at = (x: number, y: number) => to.P(placeOf(x, y));
    const stand = (g: Element, x: number, y: number) => { const [u, v] = at(x, y); g.setAttribute('transform', `translate(${u - x} ${v - y})`); };
    const move = (e: Element): void => {
      const tag = e.tagName, cls = e.getAttribute('class') ?? '';
      if (tag === 'g') {
        const h = hub(e, to), first = e.querySelector('circle, rect, line, text'); if (!first) return;
        const c = first.tagName === 'circle' ? ['cx', 'cy'] : first.tagName === 'line' ? ['x1', 'y1'] : ['x', 'y'], [x, y] = c.map(k => Number(first.getAttribute(k)));
        if (h) { e.setAttribute('transform', `translate(${h.to[0] + h.k * (x - h.at[0]) - x} ${h.to[1] + h.k * (y - h.at[1]) - y})`); return; }
        if (/\bplate\b/.test(cls)) { stand(e, x + Number(first.getAttribute('width')) / 2, y + Number(first.getAttribute('height')) / 2); return; }
        if (/\b(badge|why|past|worn)\b/.test(cls)) { stand(e, x, y); return; }
        for (const k of e.children) move(k);
        return;
      }
      if (tag === 'text') { stand(e, Number(e.getAttribute('x')), Number(e.getAttribute('y'))); return; }
      const ks = SHAPES[tag]; if (!ks) return;
      let was = flat.get(e); if (!was) flat.set(e, was = read(e, ks));
      if (tag === 'line') { const [x1, y1, x2, y2] = ks.map(k => Number(was![k])), p = at(x1, y1), q = at(x2, y2); [p[0], p[1], q[0], q[1]].forEach((v, i) => e.setAttribute(ks[i], String(v))); }
      else if (tag === 'circle') { const x = Number(was.cx), y = Number(was.cy), p = at(x, y); e.setAttribute('cx', String(p[0])); e.setAttribute('cy', String(p[1])); e.setAttribute('r', String(Number(was.r) * to.noteScale(placeOf(x, y)))); }
      else { const v = nums(was[ks[0]]), ps: string[] = []; for (let i = 0; i + 1 < v.length; i += 2) ps.push(at(v[i], v[i + 1]).join(' ')); let i = 0;
        // (a path's letters kept, each pair of numbers after them a point)
        e.setAttribute(ks[0], tag === 'path' ? was.d.replace(/(-?\d*\.?\d+(?:e-?\d+)?)[ ,]+(-?\d*\.?\d+(?:e-?\d+)?)/gi, () => ps[i++]) : ps.join(' ')); }
    };
    for (const l of layers) for (const e of [...l.children]) move(e);
  };
}
