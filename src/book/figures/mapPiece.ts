// Figure 8b, a piece of the map: a small still piece of the app's own map for a key, only the notes and triangles
// asked for (notes=C,G,E, or chords=F,C,G), with their edges, names and ▲ ▼ colors, drawn by the map's renderer. A
// click on a note sounds it, on a triangle its chord (on the frets).
import { pcOf } from '../../models/note';
import { POS, fret, names, tri, type Pt } from '../../core/cd';
import { C4 } from '../tuning';
import { tone } from '../listen';
import { frame, readout } from './kit';
import { keyTriangles, lattice } from './lattice';
import type { BookState } from './state';
import type { Level } from '../book';

/** a key's letter (C, B♭, F♯) as a pitch class */
export const pcOfKey = (k: string) => pcOf(k.replace('b', '♭').replace('#', '♯'));
/** what a piece shows: the triangles asked for, and the points (theirs, or the notes asked for, found on the key's own triangles) */
export function piece(key: string, notes: string[], chords: string[]) {
  const r0 = pcOfKey(key), own = keyTriangles(r0);
  const tris = chords.map(c => own.get(c)).filter(t => !!t);
  const ownPts = [...own.values()].filter(t => t.numeral).flatMap(t => tri(...t.place));
  const byName = (n: string) => ownPts.find(p => names(p).includes(n));
  const pts: Pt[] = tris.length ? tris.flatMap(t => tri(...t!.place)) : notes.map(byName).filter((p): p is Pt => !!p);
  return { r0, tris: tris.map(t => t!), pts: [...new Map(pts.map(p => [p.join(), p])).values()] };
}
/** a pitch class's fretted pitch from middle C up */
const hzOf = (pc: number) => C4 * 2 ** (pc / 12);

export function mapPiece(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const list = (s?: string) => (s ? s.split(',').map(x => x.trim()).filter(Boolean) : []);
  const { r0, tris, pts } = piece(params.key ?? 'C', list(params.notes), list(params.chords));
  // home: the key's root on its own row (row 0)
  const hp: Pt = [POS[r0], 0];
  const lat = lattice(`A piece of the map in ${params.key ?? 'C'}: ${params.chords ?? params.notes ?? ''}`, r0, hp, level);
  const out = readout();
  lat.draw(pts, {
    tris,
    onNote: p => { const f = hzOf(fret(p)); st.voice([{ amps: [], dur: 1.6, voices: [tone(f)] }]); out.textContent = `${names(p)[0]}: ${f.toFixed(2)} Hz.`; },
    onTri: t => {
      const pcs = tri(...t.place).map(fret), root = pcs[0], fs = [root, ...pcs.slice(1).map(pc => root + ((pc - root + 12) % 12))].map(hzOf);
      st.voice([{ amps: [], dur: 2.2, voices: fs.map(f => tone(f)) }]);
      out.textContent = `${t.chord}: ${tri(...t.place).map(p => names(p)[0]).join(' ')}.`;
    },
  });
  lat.fit(pts, 0.75, 3.2);
  out.textContent = tris.length ? 'Click a triangle to hear its chord, a note to hear it.' : 'Click a note to hear it.';
  return frame('book-fig-piece', lat.svg, out);
}
