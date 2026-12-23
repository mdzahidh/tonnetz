// The whole torus laid flat (F89, a prototype: opened with ?torus): one trip along the line of fifths across, twelve
// notes, and one trip up the major thirds, three bands of triangles. Four rows of notes, the top one the bottom one's
// again; each row's thirteenth note its first again. Every chord is drawn three times: its place in the key's own part
// of the map as there, its other two as copies, named.
//
// The lattice and its geometry are the map's own (xy, locked): only how much of it is drawn changes. The seam, where the
// left edge meets the right, follows the view (`center`, in fifths across), so dragging sideways goes round and round.
import { fret, mod, names, pcTD, tri, xy, type Pt, type TriKind } from '../core/cd';
import type { MapModel, MapNote, MapTriangle } from '../core/map';
import { keyDegree } from './homeMap';

/** how far across a point lies, in fifths: a row up is half a fifth to the right */
export const across = (p: Pt) => p[0] + p[1] / 2;
/** the first of a row's twelve notes with the view centered at `center` */
const first = (center: number, b: number) => Math.ceil(center - 6 - b / 2 - 1e-9);
/** the row of the key's six chords on the flat map: the middle band */
export const keyBand = (m: MapModel) => m.keyPlaces[0][2];
/** the middle of the key's own chords, in fifths across: where the view of a key opens */
export const keyCenter = (m: MapModel) => {
  const xs = m.keyPlaces.flatMap(p => tri(...p)).map(across); return (Math.min(...xs) + Math.max(...xs)) / 2;
};
/** the same place twelve fifths along, in the window drawn round `center` (a triangle by its place) */
export function around(center: number, [kind, a, b]: [TriKind, number, number]): [TriKind, number, number] {
  const f = kind === 'up' ? first(center, b) : first(center, b + 1);
  return [kind, f + mod(a - f, 12), b];
}
export function aroundNote(center: number, [a, b]: Pt): Pt { const f = first(center, b); return [f + mod(a - f, 12), b]; }

/** flat: the key's own map (homeMap, with its row below); r0, k0: the key, which numbers the notes */
export function torusModel(flat: MapModel, r0: number, k0: '' | 'm', center: number): MapModel {
  const b0 = keyBand(flat), key = (k: TriKind, a: number, b: number) => `${k}|${mod(a, 12)}|${b}`;
  const own = new Map(flat.triangles.filter(t => !t.faded).map(t => [key(...t.place), t]));
  const like = new Map(flat.triangles.filter(t => !t.faded).map(t => [`${t.row.root}|${t.place[0]}`, t]));
  const triangles: MapTriangle[] = [];
  for (const b of [b0 + 1, b0, b0 - 1]) for (const kind of ['up', 'dn'] as const) for (let i = 0; i < 12; i++) {
    const a = (kind === 'up' ? first(center, b) : first(center, b + 1)) + i, place: [TriKind, number, number] = [kind, a, b];
    const mine = own.get(key(kind, a, b)), root = fret(kind === 'up' ? [a, b] : [a, b + 1]);
    const t = mine ?? like.get(`${root}|${kind}`)!;                 // (every chord has its one place in the key's part)
    triangles.push({ ...t, place, faded: !mine, star: !!mine && t.star });
  }
  const nk = (a: number, b: number) => `${mod(a, 12)}|${b}`;
  const usedNotes = new Map(flat.notes.filter(n => n.used).map(n => [nk(n.a, n.b), n]));
  const byFret = new Map<number, MapNote>();
  for (const n of flat.notes) if (n.used && !byFret.has(fret([n.a, n.b]))) byFret.set(fret([n.a, n.b]), n);
  const home = flat.notes.find(n => n.root)!, notes: MapNote[] = [];
  for (const b of [b0 + 2, b0 + 1, b0, b0 - 1]) for (let i = 0; i <= 12; i++) {
    const a = first(center, b) + i, p: Pt = [a, b], mine = usedNotes.get(nk(a, b)), t = mine ?? byFret.get(fret(p)), f = mod(fret(p) - fret([home.a, home.b]), 12);
    // (named as the key's own part of the map names that fret: one name a note, whichever copy)
    notes.push({ a, b, xy: xy(p), names: t?.names ?? names(p).map(s => `${s} (${keyDegree(s, fret(p), r0, k0)})`), vl: Math.min(f, 12 - f), td12: pcTD(f),
      used: !!mine, root: !!mine?.root, tritoneEnd: !!mine?.tritoneEnd });
  }
  // the scale boundary and its red band move as one piece, to the window's turn that holds the most of them
  const turn = 12 * Math.round((center - keyCenter(flat)) / 12), along = (p: Pt): Pt => [p[0] + turn, p[1]];
  return { ...flat, rows: [b0 - 1, b0 + 1], triangles, notes, tritone: { ...flat.tritone, chain: flat.tritone.chain.map(along) },
    keyPlaces: flat.keyPlaces.map(([k, a, b]) => [k, a + turn, b]) };
}
/** the whole torus in view (lattice units, y down), centered on it */
export function torusBox(m: MapModel): [number, number, number, number] {
  const ps = m.notes.map(n => xy([n.a, n.b])), xs = ps.map(p => p[0]), ys = ps.map(p => -p[1]), pad = 0.55;
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
}
/** the two ends that are one: each row's first note, and its thirteenth, top row first */
export const seam = (m: MapModel): [Pt[], Pt[]] => {
  const rows = [...new Set(m.notes.map(n => n.b))].sort((x, y) => y - x);
  const end = (pick: (...x: number[]) => number) => rows.map(b => [pick(...m.notes.filter(n => n.b === b).map(n => n.a)), b] as Pt);
  return [end(Math.min), end(Math.max)];
};
