// The map's own drawing, small: the app's renderer (src/view/mapView.ts, renderMap) given a model cut to the points and
// triangles a figure asks for, at the locked geometry xy(a, b). Shared by tie-steps, comma-loop, walk, window and
// map-piece. (a, b) is 3ᵃ·5ᵇ with C at (0, 0), as in src/core.
import { S } from '../../view/svg';
import { degreeOf, fret, names, type Pt } from '../../core/cd';
import { buildMap, type MapModel, type MapNote, type MapTriangle } from '../../core/map';
import { DEFAULT_ENCODING } from '../../core/colour';
import { Pflat, renderMap, type MapHandle } from '../../view/mapView';
import type { Level } from '../book';
import { countMinor } from '../../view/transitions';

/** a lattice point as the map holds it, named and numbered from home (r0, major) */
export function mapNote([a, b]: Pt, r0: number, home: Pt, ownSpelling = false): MapNote {
  const f = fret([a - home[0], b - home[1]]);
  // (ownSpelling: a note outside the key goes by the grid's own spelling alone, the one its chords spell it by: the
  // A major triangle's top corner is C♯, its 3rd, not the key's ♭2, D♭; Chapter 14's flips)
  const nm = names([a, b])[0], deg = degreeOf(nm, fret([a, b]), r0, '');
  const own = ownSpelling && /[♯♭]/.test(deg) ? [nm] : null;
  return { ...(own ? { asNamed: true } : {}), a, b, xy: Pflat([a, b]), names: own ?? names([a, b]).map(n => `${n} (${degreeOf(n, fret([a, b]), r0, '')})`),
    vl: Math.min(f, 12 - f), td12: 0, used: true, root: a === home[0] && b === home[1], tritoneEnd: false };
}
/** the map's triangles for a key (its own places, no repeats), by chord name: "C", "Am" */
export function keyTriangles(r0: number, kind: '' | 'm' = ''): Map<string, MapTriangle> {
  const m = buildMap(r0, kind);
  return new Map(m.triangles.filter(t => !t.faded).map(t => [t.chord, t]));
}

export interface LatticeOpts { tris?: MapTriangle[]; onNote?: (p: Pt) => void; onTri?: (t: MapTriangle) => void; color?: 'off' | 'mm' | 'fn';
  /** (Part II) the key's scale boundary and its diminished chord's chain, as the map draws them; a click on that chord's name */
  scale?: boolean; pickDim?: () => void;
  /** a note outside the key by the grid's own spelling, no degree (the chords around it spell it so) */
  ownSpelling?: boolean }
export interface Lattice { svg: SVGSVGElement; handle: MapHandle; over: SVGGElement; /** a layer under the notes, over the triangles */ under(): SVGGElement; draw(points: Pt[], o?: LatticeOpts): void; fit(points: Pt[], pad?: number, minW?: number): void }

/** the map drawn on the points given (home: r0's point), and a layer over it for the figure's own marks */
export function lattice(label: string, r0: number, home: Pt, level: Level, kind: '' | 'm' = ''): Lattice {
  const svg = S('svg', { class: 'book-map', role: 'img', 'aria-label': label }) as SVGSVGElement;
  // (a minor home, Part II: the app's minor map, its numerals in the one count, ♭III ♭VI ♭VII, as the Key view draws them)
  const base = buildMap(r0, kind);
  let handle!: MapHandle;
  const over = S('g', { class: 'book-over', 'pointer-events': 'none' });
  const L = { scale: false, color: 'mm' as const, level, home: [r0, kind] as [number, '' | 'm'], ...(kind ? { numeralAs: countMinor } : {}) };
  const api: Lattice = {
    svg, over, get handle() { return handle; },
    under() { return (svg.querySelector('g.tris') ?? svg) as SVGGElement; },
    draw(points, o = {}) {
      const model: MapModel = { ...base, notes: points.map(p => mapNote(p, r0, home, !!o.ownSpelling)), triangles: o.tris ?? [] };
      handle = renderMap(svg, model, DEFAULT_ENCODING, { ...L, color: o.color ?? 'mm', scale: !!o.scale, pickDim: o.pickDim }, t => o.onTri?.(t), o.onNote ? p => o.onNote!(p) : undefined);
      svg.append(over);
    },
    /** the view: the points' bounds, padded, at least minW lattice units wide */
    fit(points, pad = 0.75, minW = 0) {
      const ps = points.map(Pflat), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
      let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad;
      if (x1 - x0 < minW) { const c = (x0 + x1) / 2; x0 = c - minW / 2; x1 = c + minW / 2; }
      const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
      svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
      // hairlines 1.3 screen px wide (the app's panZoom sets this as the view changes): the figure is about 700 px wide
      const upx = (x1 - x0) / 700;
      svg.style.setProperty('--upx', String(upx));
      svg.querySelectorAll('line.hair').forEach(l => l.setAttribute('stroke-width', String(1.3 * upx)));
    },
  };
  return api;
}
/** a point on screen, in the map's units */
export const at = (p: Pt) => Pflat(p);
/** a route from home: a steps along the 5ths, then b up (or down) the slant */
export function routePath(from: Pt, to: Pt): string {
  const mid: Pt = [to[0], from[1]], ps = [from, mid, to].map(at);
  return ps.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`).join('');
}
