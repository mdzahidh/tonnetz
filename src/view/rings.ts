// The circle of fifths as three rings: the map's rows −1, 0, +1 around the key wrapped
// once around a center, drawn by the same renderer as the flat map, so everything on it works the same.
//
// A lattice point (a, b) lies on spoke a + b/2 (where it lies across the flat map: x / log₂3), so a triangle
// keeps its neighbors. Row 0 (the fifths) is the middle ring, row +1 (major thirds) the outer, row −1 (minor
// thirds) the inner, at R_out = 1.6 R and 1/R_out + 1/R_in = 2·cos 15° / R: three points on rays 15° apart are
// then collinear, so every ↘↘ chain (a diminished triad, its ends a tritone) is a straight line, as on the map.
// Twelve fifths close each ring (12-TET): a point and the one 12 fifths along are one note, one place.
//
// Getting there from the flat map (F23): the key's row of triangles stays; the row above slides one major third
// (four fifths: the same notes) down onto its right, the row below one up onto its left, each landing on the faded
// repeats at the ends, which go. That makes one strip of the 24 triads along the line of fifths (stripModel), which
// rolls into the outer ring (stripGeometry: along the strip becomes the angle, across it the radius); its ends,
// twelve fifths apart, meet at the bottom. Then the inner ring grows out of the circle of fifths (grow).
import { fret, mod, names, pcTD, spell, tri, xy, type Pt, type TriKind } from '../core/cd';
import type { MapModel, MapNote, MapTriangle } from '../core/map';
import { S, HOME, homeStar } from './svg';
import { keyDegree } from './homeMap';
import type { ModeName } from './modes';

const NR = 0.4, FS = 0.2;
const flatXY = (p: Pt): Pt => { const [x, y] = xy(p); return [x, -y]; };

/** the flat map's bounds (lattice units, y down), as its renderer frames them */
export function mapBox(m: MapModel): [number, number, number, number] {
  const ps = m.notes.map(n => flatXY([n.a, n.b])), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const minx = Math.min(...xs) - 0.5, miny = Math.min(...ys) - 0.5;
  return [minx, miny, Math.max(...xs) + 1.9 - minx, Math.max(...ys) + 0.95 - miny];
}
/** the major tonic's place on the line of fifths: the key's tritone chain starts at its 7th, one ↗ and one → up */
export const tonicK = (m: MapModel) => m.tritone.chain[0][0] - 1 + 4 * (m.tritone.chain[0][1] - 1);

export interface RingGeo {
  box: [number, number, number, number];
  ccx: number; ccy: number; R: number; Ro: number; Ri: number;
  /** the major tonic's k, at 12 o'clock */
  tk: number;
  /** 0: the inner ring still on the circle of fifths (it grows out of it) … 1: in place (the outer ring is in place) */
  grow: number;
  /** the strip rolling into the rings (F23): 0 straight, on the flat map … 1 closed; absent on the rings */
  bend?: number;
  /** the straight strip's inner row filling in (F23): 0 only the repeats carried from the map's lowest row (carried,
   *  ids of their places and points) … 1 all of it */
  fill?: number;
  carried?: Set<string>;
  P(p: Pt): Pt;
  /** a point's own copy in the drawn window: twelve fifths along is the same note */
  wrap(p: Pt): Pt;
  /** sizes on the rings relative to the flat map's: a note's, a triangle's */
  noteScale(p: Pt): number;
  triScale(q: Pt[]): number;
}
const start = (tk: number, b: number) => tk - 5 - 4 * b;   // each row's twelve: k = a + 4b from a fifth … six fifths round

/** the rings' center and radii in the flat map's box: the circle of fifths R, the outer ring Ro, the inner Ri */
function radii(box: [number, number, number, number]) {
  const [bx, by, bw, bh] = box, ccx = bx + bw / 2, ccy = by + bh / 2;
  const Ro = Math.min(bh, bw) / 2 - NR * 1.7, R = Ro / 1.6, Ri = 1 / (2 * Math.cos(Math.PI / 12) / R - 1 / Ro);
  return { ccx, ccy, R, Ro, Ri };
}
/** the whole circle, its outer notes whole, centered on the rings' center: what ⤢ shows on the circle of fifths */
export function ringBox(g: RingGeo): [number, number, number, number] {
  const r = g.Ro + NR * 1.7;
  return [g.ccx - r, g.ccy - r, 2 * r, 2 * r];
}
export function ringGeometry(box: [number, number, number, number], tk: number, grow = 1): RingGeo {
  const { ccx, ccy, R, Ro, Ri } = radii(box);
  const radius = (b: number) => b > 0 ? R + (Ro - R) * b : b < 0 ? R + (R - Ri) * grow * b : R;
  const P = ([a, b]: Pt): Pt => { const t = (a - tk + b / 2) * Math.PI / 6, r = radius(b); return [ccx + r * Math.sin(t), ccy - r * Math.cos(t)]; };
  const flatArea = Math.abs(area([[0, 0], [0, 1], [1, 0]].map(p => flatXY(p as Pt))));
  return {
    box, ccx, ccy, R, Ro, Ri, tk, grow, P,
    wrap: ([a, b]) => b >= -1 && b <= 1 ? [start(tk, b) + mod(a - start(tk, b), 12), b] : [a, b],
    noteScale: ([, b]) => b === 0 ? 0.95 : b > 0 ? 0.8 : 0.6,
    triScale: q => Math.max(0.45, Math.min(1.15, Math.sqrt(Math.abs(area(q.map(P))) / flatArea))),
  };
}
/** the rings turned by `deg` degrees (clockwise on screen) about their center: a new key turns the circle to its
 *  tonic at 12 o'clock (F34). Only the drawing turns; names stay upright, and what a point is (wrap) is unchanged */
export function turnedRings(g: RingGeo, deg: number): RingGeo {
  if (!deg) return g;
  const th = deg * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return { ...g, P: p => { const [x, y] = g.P(p), dx = x - g.ccx, dy = y - g.ccy; return [g.ccx + dx * c - dy * s, g.ccy + dy * c + dx * s]; } };
}
/** the shortest turn, in degrees, that takes the circle of tonic tk0 to the circle of tonic tk (12 o'clock: the
 *  tonic); a fifth is 30° */
export const ringTurnDeg = (tk0: number, tk: number) => { const k = ((tk - tk0) % 12 + 12) % 12; return (k > 6 ? k - 12 : k) * 30; };
/** the strip of the 24 triads (stripModel) rolling into the outer ring: bend 0 is the strip as the flat map draws it,
 *  bend 1 is ringGeometry's outer ring. Along the strip (x, which on the flat map is the place on the line of fifths)
 *  becomes the angle, across it (up from the line of fifths) the radius: the line of fifths is bent round a center
 *  that comes in from far below to the rings' center, the tonic held where 12 o'clock will be. */
export function stripGeometry(box: [number, number, number, number], tk: number, bend: number, fill = 1, carried?: Set<string>): RingGeo {
  const { ccx, ccy, R, Ro, Ri } = radii(box), v = Math.max(0, Math.min(1, bend));
  const [xT] = flatXY([tk, 0]), H = -flatXY([0, 1])[1], L3 = flatXY([1, 0])[0];
  // the strip's scale, on the way: along it to the ring's spacing, across it outward to the outer ring, inward to the inner
  const along = 1 + ((Math.PI / 6) * R / L3 - 1) * v, out = 1 + ((Ro - R) / H - 1) * v, inw = 1 + ((R - Ri) / H - 1) * v;
  const ax = xT + (ccx - xT) * v, ay = (ccy - R) * v;                                       // where the tonic is (row 0: y 0)
  const P = (p: Pt): Pt => {
    const [x, y] = flatXY(p), s = (x - xT) * along, h = -y * (y < 0 ? out : inw);
    if (v < 1e-6) return [ax + s, ay - h];
    const rho = R / v, phi = s / rho;
    return [ax + (rho + h) * Math.sin(phi), ay + rho - (rho + h) * Math.cos(phi)];
  };
  const flatArea = Math.abs(area([[0, 0], [0, 1], [1, 0]].map(p => flatXY(p as Pt))));
  return {
    box, ccx, ccy, R, Ro, Ri, tk, grow: 0, bend: v, fill, carried, P,
    wrap: p => p,                                       // a straight strip has two ends: twelve fifths apart are two places
    noteScale: ([, b]) => 1 + ((b === 0 ? 0.95 : b > 0 ? 0.8 : 0.6) - 1) * v,
    triScale: q => Math.max(0.45, Math.min(1.15, Math.sqrt(Math.abs(area(q.map(P))) / flatArea))),
  };
}
const area = (c: Pt[]) => ((c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1])) / 2;

/** the rings as a map model: 36 notes, and every triad twice, outside the circle of fifths (the chord itself)
 *  and inside (a repeat, drawn back as on the map: the parallel minor's side). The numbers come from the map. */
export function ringModel(m: MapModel, r0: number, k0: '' | 'm', g: RingGeo, mode?: ModeName): MapModel {
  const tk = g.tk;
  return bandModel(m, r0, k0, g.wrap, [0, -1].flatMap(b => [['up', b, start(tk, b)], ['dn', b, start(tk, b + 1)]] as [TriKind, number, number][]),
    [1, 0, -1].map(b => [b, start(tk, b), 12]), mode);
}

/** the strip (F23): the key's row of triangles with the rows above and below slid onto its ends, one row of the 24
 *  triads along the line of fifths from six fifths below the tonic to five above (G♭ … B, B♭m … D♯m in C), and under
 *  it their repeats (the inner ring's), with the notes on its three edges, thirteen each: its two ends, twelve fifths
 *  apart, are one note on the ring */
export function stripModel(m: MapModel, r0: number, k0: '' | 'm', tk: number, mode?: ModeName): MapModel {
  return bandModel(m, r0, k0, p => p, [['up', 0, tk - 6], ['dn', 0, tk - 6], ['up', -1, tk - 6], ['dn', -1, tk - 6]],
    [[1, tk - 6, 13], [0, tk - 6, 13], [-1, tk - 6, 13]], mode);
}
/** what of the strip's inner row comes from the map's lowest row (slid with the row above it, (a, b) → (a − 4, b + 1)):
 *  the ids of its triangles' places and of its notes; the rest fills in once the strip is straight */
export function carriedFrom(m: MapModel): Set<string> {
  const b0 = Math.min(...m.notes.map(n => n.b));
  return new Set([...m.triangles.filter(t => t.place[2] === b0).map(t => [t.place[0], t.place[1] - 4, b0 + 1].join()),
    ...m.notes.filter(n => n.b === b0).map(n => [n.a - 4, b0 + 1].join())]);
}

/** rows of triangles (kind, row, first a: twelve each; below row 0, a faded repeat inside the circle of fifths) and of
 *  notes (row, first a, how many), with the flat map's numbers, names and numerals */
function bandModel(m: MapModel, r0: number, k0: '' | 'm', wrap: (p: Pt) => Pt, tris: [TriKind, number, number][], rows: [number, number, number][], mode?: ModeName): MapModel {
  const id = (p: Pt) => p.join();
  const root = m.notes.find(n => n.root)!, ah = root.a, bh = root.b;
  const byChord = new Map(m.neighbourhood.filter(r => r.place[0] !== 'dim').map(r => [`${r.root}|${r.kind}`, r]));
  const keyPlaces = new Set(m.keyPlaces.map(p => p.join()));
  // the numerals as the flat map writes them (a minor key's major dominant is V there, not the core's v: RB3)
  const flatNum = new Map(m.triangles.filter(t => !t.faded && t.numeral).map(t => [`${fret(tri(...t.place)[0])}|${t.place[0]}`, t.numeral]));
  const triangles: MapTriangle[] = [];
  for (const [kind, b, a0] of tris) for (let i = 0; i < 12; i++) {
    // each chord once per band, its root in its row's window
    const a = a0 + i, q = tri(kind, a, b), r = byChord.get(`${fret(q[0])}|${kind === 'up' ? '' : 'm'}`);
    if (!r) continue;
    const inside = b < 0;
    triangles.push({ chord: r.chord, names: names(q[0]).map(n => n + r.kind), numeral: flatNum.get(`${fret(q[0])}|${kind}`) ?? r.key, order: r.order, place: [kind, a, b],
      home: r.home, star: r.home && !inside && keyPlaces.has([kind, a, b].join()), faded: inside,
      label: r.home ? 'home' : `${r.vl} | ${r.td12.toFixed(1)}`, row: r });
  }
  const chain = m.tritone.chain;
  const used = new Set([...triangles.filter(t => !t.faded).flatMap(t => tri(...t.place).map(p => id(wrap(p)))), ...chain.map(id)]);
  const notes: MapNote[] = [];
  for (const [b, a0, count] of rows) for (let i = 0; i < count; i++) {
    const a = a0 + i, p: Pt = [a, b], f = fret([a - ah, b - bh]);
    // named from the copy the key spells, twelve fifths along at the same place on the ring: G♯ (7), A minor's leading
    // tone, not the window's A♭ (♭1) (RB2); else the window's own
    const named = (q: Pt) => names(q).map(s => `${s} (${keyDegree(s, fret(q), r0, k0, mode)})`);
    const nm = [p, [a - 12, b] as Pt, [a + 12, b] as Pt].map(named).find(ns => /\(\d\u0302?\)$/.test(ns[0])) ?? named(p);
    notes.push({ a, b, xy: xy(p), names: nm, vl: Math.min(f, 12 - f), td12: pcTD(f),
      used: used.has(id(p)), root: a === ah && b === bh, tritoneEnd: id(p) === id(chain[0]) || id(p) === id(chain[2]) });
  }
  return { ...m, rows: [-1, 1], triangles, notes };
}

/** the plain circle of fifths: its ring, the key's seven notes as one arc (F … B in C), each note named once
 *  (the key's own as the key spells them, the rest with at most six accidentals, the bottom one both ways) */
export function plainCircle(g: { ccx: number; ccy: number; R: number; tk: number }, homeK: number) {
  const { ccx, ccy, R, tk } = g, NC = NR * 0.95;
  const at = (o: number): Pt => [ccx + R * Math.sin(o * Math.PI / 6), ccy - R * Math.cos(o * Math.PI / 6)];
  const grp = S('g', { 'pointer-events': 'none' });
  const [x1, y1] = at(-1), [x2, y2] = at(5);
  grp.append(S('circle', { cx: ccx, cy: ccy, r: R, fill: 'none', stroke: 'var(--faint)', 'stroke-width': FS * 0.1 }),
    S('path', { d: `M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`, fill: 'none', stroke: 'var(--map-ink)', 'stroke-opacity': 0.07, 'stroke-width': NC * 2.5, 'stroke-linecap': 'round' }));
  for (let o = -5; o <= 6; o++) {
    let n = tk + o; while (n > 6) n -= 12; while (n < -6) n += 12;
    const inKey = o >= -1 && o <= 5, both = Math.abs(n) === 6 && !inKey;
    const nm = inKey ? [spell(tk + o, 0)] : both ? [spell(6, 0), spell(-6, 0)] : [spell(n, 0)];
    const [x, y] = at(o), home = mod(tk + o - homeK, 12) === 0;
    grp.append(S('circle', { cx: x, cy: y, r: NC, fill: 'var(--map-note)', stroke: inKey ? 'var(--map-ink)' : 'var(--faint)', 'stroke-width': NC * (inKey ? 0.09 : 0.06) }));
    nm.forEach((t, i) => grp.append(S('text', { x, y: y + FS * (nm.length > 1 ? (i ? 0.75 : -0.08) : home ? 0.6 : 0.38), 'font-size': FS * (nm.length > 1 ? 0.75 : 1.05),
      'font-weight': 700, fill: inKey ? 'var(--map-ink)' : 'var(--mute)', 'text-anchor': 'middle' }, t)));
    if (home) grp.append(homeStar(x, y - NC * 0.25, FS * 0.9));
  }
  return grp;
}
