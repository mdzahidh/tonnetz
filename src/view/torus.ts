// The map is the whole torus laid flat (F89, F97): one trip along the line of fifths across, twelve
// notes, and one trip up the major thirds, three bands of triangles. Four rows of notes, the top one the bottom one's
// again; each row's thirteenth note its first again. Every chord is drawn three times: its place in the key's own part
// of the map as there, its other two as copies, named.
//
// The lattice and its geometry are the map's own (xy, locked): only how much of it is drawn changes. The seam, where the
// left edge meets the right, follows the view (`center`, in fifths across), so dragging sideways goes round and round;
// so does the one where the top meets the bottom (`bottom`, the lowest row drawn), dragging up or down (F96). Going up
// three rows comes back to the same notes one and a half fifths further right: the top edge is the bottom one, slid.
import { fret, mod, names, pcTD, tri, xy, type Pt, type TriKind } from '../core/cd';
import type { MapModel, MapNote, MapTriangle } from '../core/map';
import { keyDegree } from '../models/naming';
import type { ModeName } from '../models/scales';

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
/** what of the endless plane is drawn: centered at `center` fifths across, from the row `bottom` up */
export interface Window { center: number; bottom: number }
/** the window a key opens in: its own part of the map in the middle */
export const keyWindow = (m: MapModel): Window => ({ center: Math.round(keyCenter(m) * 2) / 2, bottom: keyBand(m) - 1 });
/** the turn of the torus nearest a view: how far the key's own part is moved to stand there (fifths, rows) */
export function turnOf(m: MapModel, view: Window): Pt {
  const h = keyWindow(m), up = 3 * Math.round((view.bottom - h.bottom) / 3);
  return [12 * Math.round((view.center - h.center - up / 2) / 12) + 0, up + 0];     // (+ 0: never −0)
}
/** the window a key opens in, on that turn */
export function homeNear(m: MapModel, view: Window): Window {
  const h = keyWindow(m), t = turnOf(m, view);
  return { center: h.center + across(t), bottom: h.bottom + t[1] };
}
/** the same place on the torus, in the window drawn (a triangle by its place): three rows up is the same note again */
export function around(w: Window, [kind, a, b0]: [TriKind, number, number]): [TriKind, number, number] {
  const b = w.bottom + mod(b0 - w.bottom, 3), f = kind === 'up' ? first(w.center, b) : first(w.center, b + 1);
  return [kind, f + mod(a - f, 12), b];
}
/** (a note on the top row, which is the bottom one's again, stays there) */
export function aroundNote(w: Window, [a, b0]: Pt): Pt {
  const b = b0 === w.bottom + 3 ? b0 : w.bottom + mod(b0 - w.bottom, 3), f = first(w.center, b); return [f + mod(a - f, 12), b];
}

/** a run of notes a fifth apart, in the window drawn: in one piece, or in two where the seam cuts it (the first goes on
 *  to the seam, whose note is drawn at both ends) */
export function aroundRun(w: Window, run: Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (const p of run.map(q => aroundNote(w, q))) {
    const last = out.at(-1), e = last?.at(-1);
    if (e && e[0] + 1 === p[0] && e[1] === p[1]) last!.push(p);
    else { if (e) last!.push([e[0] + 1, e[1]]); out.push([p]); }
  }
  return out;
}

/** flat: the key's own map (homeMap, with its row below); r0, k0: the key, which numbers the notes */
export function torusModel(flat: MapModel, r0: number, k0: '' | 'm', { center, bottom }: Window, mode?: ModeName): MapModel {
  const key = (k: TriKind, a: number, b: number) => `${k}|${mod(a, 12)}|${mod(b, 3)}`;
  const own = new Map(flat.triangles.filter(t => !t.faded).map(t => [key(...t.place), t]));
  const like = new Map(flat.triangles.filter(t => !t.faded).map(t => [`${t.row.root}|${t.place[0]}`, t]));
  const triangles: MapTriangle[] = [];
  for (const b of [bottom + 2, bottom + 1, bottom]) for (const kind of ['up', 'dn'] as const) for (let i = 0; i < 12; i++) {
    const a = (kind === 'up' ? first(center, b) : first(center, b + 1)) + i, place: [TriKind, number, number] = [kind, a, b];
    const mine = own.get(key(kind, a, b)), root = fret(kind === 'up' ? [a, b] : [a, b + 1]);
    const t = mine ?? like.get(`${root}|${kind}`)!;                 // (every chord has its one place in the key's part)
    triangles.push({ ...t, place, faded: !mine, star: !!mine && t.star });
  }
  const nk = (a: number, b: number) => `${mod(a, 12)}|${mod(b, 3)}`;
  const usedNotes = new Map(flat.notes.filter(n => n.used).map(n => [nk(n.a, n.b), n]));
  const byFret = new Map<number, MapNote>();
  for (const n of flat.notes) if (n.used && !byFret.has(fret([n.a, n.b]))) byFret.set(fret([n.a, n.b]), n);
  // (the top row is the bottom one's notes again, but spelled for the chords under it: D's F♯, where the bottom has D♭'s G♭ side)
  const at = turnOf(flat, { center, bottom }), exact = new Map(flat.notes.filter(n => n.used).map(n => [`${n.a + at[0]}|${n.b + at[1]}`, n]));
  const home = flat.notes.find(n => n.root)!, notes: MapNote[] = [];
  for (const b of [bottom + 3, bottom + 2, bottom + 1, bottom]) for (let i = 0; i <= 12; i++) {
    const a = first(center, b) + i, p: Pt = [a, b], mine = exact.get(`${a}|${b}`) ?? usedNotes.get(nk(a, b)), t = mine ?? byFret.get(fret(p)), f = mod(fret(p) - fret([home.a, home.b]), 12);
    // (named as the key's own part of the map names that fret: one name a note, whichever copy)
    notes.push({ a, b, xy: xy(p), names: t?.names ?? names(p).map(s => `${s} (${keyDegree(s, r0, k0, mode)})`), vl: Math.min(f, 12 - f), td12: pcTD(f),
      used: !!mine, root: !!mine?.root, tritoneEnd: !!mine?.tritoneEnd });
  }
  // the scale boundary and its red band move as one piece, to the window's turn that holds the most of them
  const [turn, up] = turnOf(flat, { center, bottom }), along = (p: Pt): Pt => [p[0] + turn, p[1] + up];
  return { ...flat, rows: [bottom, bottom + 2], triangles, notes, tritone: { ...flat.tritone, chain: flat.tritone.chain.map(along) },
    keyPlaces: flat.keyPlaces.map(([k, a, b]) => [k, a + turn, b + up]) };
}
/** the two ends that are one: each row's first note, and its thirteenth, top row first */
export const seam = (m: MapModel): [Pt[], Pt[]] => {
  const rows = [...new Set(m.notes.map(n => n.b))].sort((x, y) => y - x);
  const end = (pick: (...x: number[]) => number) => rows.map(b => [pick(...m.notes.filter(n => n.b === b).map(n => n.a)), b] as Pt);
  return [end(Math.min), end(Math.max)];
};
/** the other two ends that are one: the bottom row and the top row, left to right */
export const seamRows = (m: MapModel): [Pt[], Pt[]] => {
  const bs = m.notes.map(n => n.b), row = (b: number) => m.notes.filter(n => n.b === b).map(n => [n.a, n.b] as Pt).sort((x, y) => x[0] - y[0]);
  return [row(Math.min(...bs)), row(Math.max(...bs))];
};
/** the row at the middle of a view, `y` up the map in lattice units */
export const rowAt = (y: number) => y / xy([0, 1])[1];
