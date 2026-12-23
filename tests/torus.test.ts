import { describe, expect, it } from 'vitest';
import { fret, tri, xy, type Pt } from '../src/core/cd';
import { homeMap } from '../src/view/homeMap';
import { across, around, aroundNote, keyBand, keyCenter, seam, torusModel } from '../src/view/torus';
import { copiesOf } from '../src/view/copies';

const id = (p: Pt) => p.join(), KEYS = [...Array(12).keys()].flatMap(r => [[r, ''], [r, 'm']] as [number, '' | 'm'][]);

describe('F89: the whole torus laid flat', () => {
  it('in all 24 keys, wherever the seam is: 12 notes a row and the first again, the top row the bottom one’s notes; 24 chords a band, each once', () => {
    for (const [r, k] of KEYS) for (const d of [0, 3.5, -7, 12, 29.5]) {
      const flat = homeMap(r, k, 1), c = keyCenter(flat) + d, m = torusModel(flat, r, k, c), rows = [...new Set(m.notes.map(n => n.b))].sort((x, y) => y - x);
      expect(rows.length).toBe(4); expect(m.triangles.length).toBe(72);
      const fs = rows.map(b => m.notes.filter(n => n.b === b).sort((x, y) => x.a - y.a).map(n => fret([n.a, n.b])));
      for (const f of fs) { expect(f.length).toBe(13); expect(f[12]).toBe(f[0]); expect(new Set(f).size).toBe(12); }
      expect(rows[0] - rows[3]).toBe(3);
      for (const b of [0, 1, 2].map(i => rows[3] + i)) expect(new Set(m.triangles.filter(t => t.place[2] === b).map(t => `${t.row.root}|${t.place[0]}`)).size).toBe(24);
      const has = new Set(m.notes.map(n => id([n.a, n.b])));
      for (const t of m.triangles) {
        const q = tri(...t.place); expect(q.every(p => has.has(id(p)))).toBe(true);
        // its name and numbers are its own: the root is the chord's, and it has its three places
        expect(fret(t.place[0] === 'up' ? q[0] : q[0])).toBe(t.row.root);
      }
    }
  });
  it('in all 24 keys the key’s own part is where the key’s map has it: 24 bright chords, each once, at the same places and names', () => {
    for (const [r, k] of KEYS) {
      const flat = homeMap(r, k, 1), m = torusModel(flat, r, k, keyCenter(flat)), own = m.triangles.filter(t => !t.faded);
      expect(own.length).toBe(24); expect(new Set(own.map(t => t.row)).size).toBe(24);
      for (const t of flat.triangles.filter(x => !x.faded && x.numeral)) expect(own.some(u => u.place.join() === t.place.join() && u.names === t.names), `${t.chord} in ${r}${k}`).toBe(true);
      expect(new Set(m.triangles.filter(t => t.place[2] === keyBand(flat) && t.star).length ? [1] : []).size).toBe(1);
      // every triad has its three places, but for the ones the seam passes, which show at both ends
      for (const t of own) expect(copiesOf(tri(...t.place), m.notes, id).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('a place goes round to the window wherever it is; the two ends are one line of notes', () => {
    const flat = homeMap(0, '', 1);
    for (const c of [0, 5.5, -20, 31]) {
      const m = torusModel(flat, 0, '', c), places = new Set(m.triangles.map(t => t.place.join()));
      for (const t of flat.triangles.filter(x => !x.faded)) expect(places.has(around(c, t.place).join())).toBe(true);
      for (const n of m.notes) { const p = aroundNote(c, [n.a, n.b]); expect(fret(p)).toBe(fret([n.a, n.b])); expect(Math.abs(across(p) - c)).toBeLessThanOrEqual(6.5); }
      const [l, e] = seam(m); expect(l.map(fret)).toEqual(e.map(fret)); expect(new Set(l.map((p, i) => Math.round((xy(e[i])[0] - xy(p)[0]) * 1e6))).size).toBe(1);
    }
  });
});
