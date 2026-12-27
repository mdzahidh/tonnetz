import { describe, expect, it } from 'vitest';
import { fret, tri, vl, type Pt } from '../src/core/cd';
import { homeMap } from '../src/view/homeMap';
import { ringGeometry, ringModel, tonicK } from '../src/view/rings';
import { keyWindow } from '../src/view/torus';
import { copiesOf, nearestCopy, travel } from '../src/view/copies';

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
  it('on the circle of fifths, the whole torus bent round, every triad has its two copies, one a band, and every note one on each other ring', () => {
    for (const [r, k] of KEYS) {
      const m0 = homeMap(r, k), w = keyWindow(m0), g = ringGeometry(w, tonicK(m0)), m = ringModel(m0, r, k, w), rid = (p: Pt) => id(g.wrap(p));
      for (const t of m.triangles) expect(copiesOf(tri(...t.place), m.notes, rid).length, t.chord).toBe(2);
      for (const n of m.notes) expect(copiesOf([[n.a, n.b]], m.notes, rid).length).toBe(3);
    }
  });
});

describe('F87: a move takes the shortest way on the torus', () => {
  const move = (h: Pt[], q: Pt[]) => ({ dir: 'out' as const, held: [], moves: vl(h, q).pairs.map(([from, to]) => ({ from, to })) });
  const steps = (q: Pt[]) => q.map(([a, b]) => [a - q[0][0], b - q[0][1]] as Pt);
  const rooted = (t: { place: ['up' | 'dn', number, number] }) => tri(...t.place);
  it('Dm → G in C goes to the G that shares its D, not across the map', () => {
    const m = homeMap(0, '', 1), has = new Set(m.notes.map(n => id([n.a, n.b]))), at = (root: number, kind: string) => rooted(m.triangles.find(t => !t.faded && t.row.root === root && t.row.kind === kind)!);
    const dm = at(2, 'm'), g = at(7, ''), v = move(dm, g), q = nearestCopy(dm, fret(g[0]), steps(g), v, p => has.has(id(p)));
    expect(dm.filter(p => q.some(u => id(u) === id(p))).map(fret)).toEqual([2]);
    expect(travel(dm, q, v)).toBeLessThan(0.6 * travel(dm, g, v));
  });
  it('in all 24 keys, between any two triads: notes held stay where they are drawn wherever a copy of the other chord holds them there, and none drawn is nearer', () => {
    for (const [r, k] of KEYS) {
      const m = homeMap(r, k, 1), has = new Set(m.notes.map(n => id([n.a, n.b]))), own = m.triangles.filter(t => !t.faded).map(rooted);
      for (const h of own) for (const o of own) if (h !== o) {
        const v = move(h, o), q = nearestCopy(h, fret(o[0]), steps(o), v, p => has.has(id(p)));
        for (const c of [o, ...copiesOf(o, m.notes, id)]) expect(travel(h, q, v)).toBeLessThanOrEqual(travel(h, c, v) + 0.5);
        // a chord that shares two notes shares an edge, at the map's edge as in its middle
        const shared = h.filter(p => o.some(u => fret(u) === fret(p))).length;
        if (shared === 2 && new Set([...h, ...o].map(fret)).size === 4 && vl(h, o).total <= 2) expect(h.filter(p => q.some(u => id(u) === id(p))).length).toBe(2);
      }
    }
  });
});
