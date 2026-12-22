import { describe, expect, it } from 'vitest';
import { fret, tri, vl, type Pt } from '../src/core/cd';
import { homeMap } from '../src/view/homeMap';
import { mapBox, ringGeometry, ringModel, tonicK } from '../src/view/rings';
import { copiesOf, shortest, travel } from '../src/view/copies';

const id = (p: Pt) => p.join();
const ids = (q: Pt[]) => q.map(id).sort().join('|');
const KEYS = [...Array(12).keys()].flatMap(r => [[r, ''], [r, 'm']] as [number, '' | 'm'][]);

describe('D4: a note is its fret, so the map is a torus', () => {
  it('two points are one fret exactly when they differ by a combination of (4, −1) and (0, 3)', () => {
    for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) {
      // (a, b) = i(4, −1) + j(0, 3)
      const i = a / 4, j = (b + i) / 3;
      expect(fret([a, b]) === 0, `(${a}, ${b})`).toBe(Number.isInteger(i) && Number.isInteger(j));
    }
  });
  it('in all 24 keys the map holds the 12 notes, and the 24 major and minor triads once each, the rest being faded copies', () => {
    for (const [r, k] of KEYS) {
      const m = homeMap(r, k), own = m.triangles.filter(t => !t.faded).map(t => `${t.row.root}|${t.place[0]}`);
      expect(new Set(m.notes.map(n => fret([n.a, n.b]))).size).toBe(12);
      expect(own.length).toBe(24); expect(new Set(own).size).toBe(24);
    }
  });
});

describe('F87: every copy on the map is found', () => {
  it('in all 24 keys, for every note and triad drawn: exactly the others with its fret, or its root and kind', () => {
    for (const [r, k] of KEYS) {
      const m = homeMap(r, k);
      for (const n of m.notes) expect(copiesOf([[n.a, n.b]], m.notes, id).flat().map(id).sort())
        .toEqual(m.notes.filter(o => o !== n && fret([o.a, o.b]) === fret([n.a, n.b])).map(o => id([o.a, o.b])).sort());
      for (const t of m.triangles) expect(copiesOf(tri(...t.place), m.notes, id).map(ids).sort(), t.chord)
        .toEqual(m.triangles.filter(u => u !== t && u.row.root === t.row.root && u.place[0] === t.place[0]).map(u => ids(tri(...u.place))).sort());
    }
  });
  it('on the circle of fifths every triad has its one copy, inside the ring or outside it, and every note its two', () => {
    for (const [r, k] of KEYS) {
      const m0 = homeMap(r, k), g = ringGeometry(mapBox(m0), tonicK(m0)), m = ringModel(m0, r, k, g), rid = (p: Pt) => id(g.wrap(p));
      for (const t of m.triangles) expect(copiesOf(tri(...t.place), m.notes, rid).length, t.chord).toBe(1);
      for (const n of m.notes) expect(copiesOf([[n.a, n.b]], m.notes, rid).length).toBe(2);
    }
  });
});

describe('F87: a move takes the shortest way on the torus', () => {
  const move = (h: Pt[], q: Pt[]) => ({ dir: 'out' as const, held: [], moves: vl(h, q).pairs.map(([from, to]) => ({ from, to })) });
  it('Dm → G in C goes to the G that shares its D, not across the map', () => {
    const m = homeMap(0, ''), at = (root: number, kind: string) => tri(...m.triangles.find(t => !t.faded && t.row.root === root && t.row.kind === kind)!.place);
    const dm = at(2, 'm'), g = at(7, ''), way = shortest([dm, ...copiesOf(dm, m.notes, id)], [g, ...copiesOf(g, m.notes, id)], move(dm, g))!;
    expect(ids(way.here)).toBe(ids(dm));
    expect(way.here.filter(p => way.other.some(q => id(q) === id(p))).map(fret)).toEqual([2]);
    expect(travel(way.here, way.other, move(dm, g))).toBeLessThan(0.6 * travel(dm, g, move(dm, g)));
  });
  it('in all 24 keys, between any two triads: no copy of the other chord is nearer the one picked than the one drawn', () => {
    for (const [r, k] of KEYS) {
      const m = homeMap(r, k), own = m.triangles.filter(t => !t.faded).map(t => tri(...t.place));
      for (const h of own) for (const q of own) if (h !== q) {
        const v = move(h, q), others = [q, ...copiesOf(q, m.notes, id)], way = shortest([h, ...copiesOf(h, m.notes, id)], others, v)!;
        expect(travel(way.here, way.other, v)).toBeLessThanOrEqual(Math.min(...others.map(o => travel(h, o, v))) + 0.5);
      }
    }
  });
});
