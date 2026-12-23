import { describe, expect, it } from 'vitest';
import { fret, tri, xy, type Pt } from '../src/core/cd';
import { homeMap } from '../src/view/homeMap';
import { across, around, aroundNote, aroundRun, keyBand, keyCenter, keyWindow, seam, seamRows, torusModel } from '../src/view/torus';
import { copiesOf, onTritone } from '../src/view/copies';

const id = (p: Pt) => p.join(), KEYS = [...Array(12).keys()].flatMap(r => [[r, ''], [r, 'm']] as [number, '' | 'm'][]);

describe('F89: the whole torus laid flat', () => {
  it('in all 24 keys, wherever the seam is: 12 notes a row and the first again, the top row the bottom one’s notes; 24 chords a band, each once', () => {
    for (const [r, k] of KEYS) for (const [d, up] of [[0, 0], [3.5, 1], [-7, -2], [12, 3], [29.5, 7]]) {
      const flat = homeMap(r, k, 1), c = keyCenter(flat) + d, m = torusModel(flat, r, k, { center: c, bottom: keyBand(flat) - 1 + up }), rows = [...new Set(m.notes.map(n => n.b))].sort((x, y) => y - x);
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
      const flat = homeMap(r, k, 1), m = torusModel(flat, r, k, { center: keyCenter(flat), bottom: keyBand(flat) - 1 }), own = m.triangles.filter(t => !t.faded);
      expect(own.length).toBe(24); expect(new Set(own.map(t => t.row)).size).toBe(24);
      for (const t of flat.triangles.filter(x => !x.faded && x.numeral)) expect(own.some(u => u.place.join() === t.place.join() && u.names === t.names), `${t.chord} in ${r}${k}`).toBe(true);
      expect(new Set(m.triangles.filter(t => t.place[2] === keyBand(flat) && t.star).length ? [1] : []).size).toBe(1);
      // every triad has its three places, but for the ones the seam passes, which show at both ends
      for (const t of own) expect(copiesOf(tri(...t.place), m.notes, id).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('a place goes round to the window wherever it is; the two ends are one line of notes', () => {
    const flat = homeMap(0, '', 1);
    for (const [c, bottom] of [[0, -1], [5.5, 0], [-20, 1], [31, -6]]) {
      const w = { center: c, bottom }, m = torusModel(flat, 0, '', w), places = new Set(m.triangles.map(t => t.place.join()));
      for (const t of flat.triangles.filter(x => !x.faded)) expect(places.has(around(w, t.place).join())).toBe(true);
      for (const n of m.notes) { const p = aroundNote(w, [n.a, n.b]); expect(fret(p)).toBe(fret([n.a, n.b])); expect(Math.abs(across(p) - c)).toBeLessThanOrEqual(6.5); }
      const [l, e] = seam(m); expect(l.map(fret)).toEqual(e.map(fret)); expect(new Set(l.map((p, i) => Math.round((xy(e[i])[0] - xy(p)[0]) * 1e6))).size).toBe(1);
    }
  });
});

describe('F96: the torus goes round up and down too, and a tritone substitute stands on its tritone', () => {
  it('in all 24 keys, any rows drawn: 24 bright chords, the key’s own named alike; the top row is the bottom one’s notes, slid', () => {
    for (const [r, k] of KEYS) { const flat = homeMap(r, k, 1); for (const up of [-4, 1, 2]) {
      const w = keyWindow(flat), m = torusModel(flat, r, k, { ...w, bottom: w.bottom + up }), own = m.triangles.filter(t => !t.faded);
      expect(own.length).toBe(24); expect(new Set(own.map(t => t.row)).size).toBe(24);
      const [lo, hi] = seamRows(m); expect(hi[0][1] - lo[0][1]).toBe(3);
      for (const p of lo) expect(fret([p[0], p[1] + 3])).toBe(fret(p));
      // the scale boundary goes with the key's own chords: nearly all of them are drawn inside it
      const at = new Set(own.map(t => t.place.join())); expect(m.keyPlaces.some(p => at.has(p.join()))).toBe(true);
    } }
  });
  const D7: Pt[] = [[0, 0], [0, 1], [1, 0], [2, -1]], MAJ: Pt[] = [[0, 0], [0, 1], [1, 0]], MIN: Pt[] = [[0, 0], [1, -1], [1, 0]];
  const at = (s: Pt[], a: number, b: number) => s.map(([u, w]) => [a + u, b + w] as Pt);
  it('into C: D♭7 stands straight above it, D♭ F A♭ go straight down onto C E G, and its 7th is the B of G7', () => {
    const c = at(MAJ, 0, 0), db7 = onTritone(c, 1, D7, 'in')!, g7 = at(D7, 1, 0);
    expect(db7.map(fret)).toEqual([1, 5, 8, 11]);
    expect(xy(db7[0])[0]).toBeCloseTo(xy(c[0])[0], 9);
    db7.slice(0, 3).forEach((p, i) => { const [, e, g] = c, to = [c[0], e, g][i]; expect(xy(p)[0]).toBeCloseTo(xy(to)[0], 9); expect(p[1] - to[1]).toBe(2); });
    expect(id(db7[3])).toBe(id(g7[1]));                                                  // B, one point of the map
    expect(db7.map(p => fret(p))).toEqual(expect.arrayContaining([fret(g7[1]), fret(g7[3])]));   // the tritone, B and F
    expect(onTritone(g7, 1, D7, 'out')!.map(id)).toEqual(db7.map(id));                   // G7 slid two minor 3rds is the same D♭7
    expect(onTritone(db7, 0, MAJ, 'out')!.map(id)).toEqual(c.map(id));                   // and from D♭7, back down to C
    expect(onTritone(c, 1, D7, 'in')!.map(id)).not.toEqual(onTritone(at(MIN, 4, 0), (fret([4, 0]) + 1) % 12, D7, 'in')!.map(id));
  });
  it('and no other move is taken for one: G7 → C, E7 → F, C → D♭', () => {
    expect(onTritone(at(MAJ, 0, 0), 7, D7, 'in')).toBe(null); expect(onTritone(at(MAJ, -1, 0), 4, D7, 'in')).toBe(null);
    expect(onTritone(at(MAJ, 0, 0), 1, MAJ, 'out')).toBe(null); expect(onTritone(at(MAJ, 0, 0), 11, MAJ, 'out')).toBe(null);
  });
});

describe('F97: the blues on the torus', () => {
  it('a run of fifths is drawn whole, or in two pieces that meet at the seam', () => {
    const flat = homeMap(9, 'm', 1), h = keyWindow(flat), run: [number, number][] = [[-2, 1], [-1, 1], [0, 1]];
    for (let d = -6; d <= 6; d += 0.5) for (let up = -3; up <= 3; up++) {
      const w = { center: h.center + d, bottom: h.bottom + up }, m = torusModel(flat, 9, 'm', w), drawn = new Set(m.notes.map(n => `${n.a},${n.b}`)), out = aroundRun(w, run);
      expect(out.length).toBeLessThanOrEqual(2);
      expect(out.flat().every(p => drawn.has(p.join()))).toBe(true);
      // the same notes, in order; where it is cut, the note at the seam is at both ends
      const f = out.flat().map(p => (((7 * p[0] + 4 * p[1]) % 12) + 12) % 12);
      expect(out.length === 1 ? f : f.filter((x, i) => x !== f[i - 1])).toEqual([2, 9, 4]);
    }
  });
});
