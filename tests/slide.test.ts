// F34: a new key slides the window across the plane, and on the circle of fifths turns the circle (MAP-11)
import { describe, expect, it } from 'vitest';
import { GLIDE, glideAt, glideFrom, slideMs } from '../src/view/panzoom';
import { homeNear, keyWindow, turnOf } from '../src/view/torus';
import { ringGeometry, ringTurnDeg, turnedRings } from '../src/view/rings';
import { homeMap } from '../src/view/homeMap';

describe('a new key slides the window (F34)', () => {
  it('draws every key on one plane: C at the origin, each tonic one fifth along per fifth up', () => {
    for (const [r, a] of [[0, 0], [7, 1], [2, 2], [5, -1], [6, 6], [1, -5]] as const) {
      const n = homeMap(r, '', 1).notes.find(x => x.root)!;
      expect([n.a, n.b]).toEqual([a, 0]);
    }
    // and a minor key on its relative major's map: the same window, nothing to slide
    expect(homeMap(9, 'm', 1).notes.map(n => [n.a, n.b])).toEqual(homeMap(0, '', 1).notes.map(n => [n.a, n.b]));
  });
  it('is quick, longer for a longer way, from 0.45 s to at most 0.8 s (F39)', () => {
    expect(slideMs(0)).toBe(450);
    expect(slideMs(0.4)).toBeLessThanOrEqual(600);
    expect(slideMs(0.2)).toBeGreaterThan(slideMs(0.1));
    expect(slideMs(5)).toBe(800);
  });
  it('turns the circle the short way, a fifth for each 30°', () => {
    expect(ringTurnDeg(0, 1)).toBe(30);
    expect(ringTurnDeg(0, -1)).toBe(-30);
    expect(ringTurnDeg(0, 11)).toBe(-30);
    expect(ringTurnDeg(-5, 6)).toBe(-30);       // D♭ to F♯: one fifth, the long way round the plane
    expect(Math.abs(ringTurnDeg(0, 6))).toBe(180);
  });
  it('turned, the new circle starts where the old one stood', () => {
    // (each on its own key's part of the plane, C's and D's: measured from its center)
    const old = ringGeometry(keyWindow(homeMap(0, '', 1)), 0), next = turnedRings(ringGeometry(keyWindow(homeMap(2, '', 1)), 2), ringTurnDeg(0, 2));
    for (const p of [[0, 0], [3, 1], [-2, -1], [5, 0]] as [number, number][]) {
      const [x0, y0] = old.P(p), [x1, y1] = next.P(p);
      expect(x1 - next.ccx).toBeCloseTo(x0 - old.ccx, 9); expect(y1 - next.ccy).toBeCloseTo(y0 - old.ccy, 9);
    }
    expect(turnedRings(old, 0)).toBe(old);
  });
  it('takes the short way round the torus: no key is more than half a turn from another (F97)', () => {
    for (let r = 0; r < 12; r++) for (let q = 0; q < 12; q++) {
      const from = keyWindow(homeMap(r, '', 1)), flat = homeMap(q, '', 1), to = homeNear(flat, from);
      expect(Math.abs(to.center - from.center)).toBeLessThanOrEqual(6);
      expect(to.bottom).toBe(from.bottom);
      expect(turnOf(flat, to)).toEqual(turnOf(flat, from));
    }
    // D♭ (five fifths down from C) to F♯ (six up): one fifth
    expect(homeNear(homeMap(6, '', 1), keyWindow(homeMap(1, '', 1))).center - keyWindow(homeMap(1, '', 1)).center).toBe(-1);
  });
});

describe('the map let go while dragging glides to rest (F110, MAP-28)', () => {
  it('starts at the hand\u2019s speed, only ever slows, and ends a set way on', () => {
    expect(glideAt(0)).toBe(0); expect(glideAt(16) / 16).toBeGreaterThan(0.95); expect(glideAt(4000)).toBeCloseTo(GLIDE, 3);
    for (let t = 16; t < 1500; t += 16) expect(glideAt(t + 16) - glideAt(t)).toBeLessThan(glideAt(t) - glideAt(t - 16));
  });
  it('a hand that stopped before letting go, or barely moved, leaves the map where it is; a flick is held to 4 px a ms', () => {
    expect(glideFrom([[0, 0, 0], [40, 40, 0]], 200)).toBeNull();
    expect(glideFrom([[0, 0, 0], [80, 4, 0]], 85)).toBeNull();
    expect(glideFrom([[0, 0, 0], [50, 50, 0]], 55)).toEqual([1, 0]);
    expect(Math.hypot(...glideFrom([[0, 0, 0], [20, 400, 300]], 22)!)).toBeCloseTo(4, 6);
  });
});
