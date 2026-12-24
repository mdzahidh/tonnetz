// Where a lit chord's tag stands (src/view/tagPlace.ts): F141.
import { describe, expect, it } from 'vitest';
import { placeTag, type Block } from '../src/view/tagPlace';

const down: [number, number][] = [[0, 0], [1.6, 0], [0.8, 1.6]], up: [number, number][] = [[0, 0], [1.6, 0], [0.8, -1.6]];
describe('a tag outside its triangle (F141)', () => {
  it('with nothing in the way it lies along the level edge, outside', () => {
    const a = placeTag(down, 0.9, 0.3, [], 0.4), b = placeTag(up, 0.9, 0.3, [], 0.4);
    expect(a.y + 0.15).toBeLessThan(0); expect(a.x).toBeCloseTo(0.8); expect(b.y - 0.15).toBeGreaterThan(0); expect(b.x).toBeCloseTo(0.8);
  });
  it('goes where it covers nothing, when there is such a place', () => {
    const wall: Block = { x: -2, y: -1.2, w: 6, h: 1.2, cost: 8 }, s = placeTag(down, 0.9, 0.3, [wall], 0.4);
    expect(s.cost).toBeLessThan(1); expect(s.y - 0.15).toBeGreaterThanOrEqual(0);
  });
});
