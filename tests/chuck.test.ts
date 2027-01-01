// A muted stroke (F340, DO-32): the guitar's own strings, raked and choked; no note, no tap
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/view/guitars', () => ({ soundNow: () => 'nylon' }));
import { choked } from '../src/view/chuck';
import { DEMO } from '../src/view/demo';
import { strokes, patternOf } from '../src/view/strum';

const A = [45, 52, 57, 61, 64];
describe('a muted stroke (F340)', () => {
  it('rakes across the chord\'s own strings, the thick ones first going down, the thin ones first going up', () => {
    const down = choked(A, false), up = choked(A, true); expect(down.map(s => s.m)).toEqual(A); expect(up.map(s => s.m)).toEqual([...A].reverse());
    for (const x of [down, up]) x.forEach((s, i) => { if (i) { const gap = s.at - x[i - 1].at; expect(gap).toBeGreaterThan(0.005); expect(gap).toBeLessThan(0.012); } }); });
  it('chokes every string before its note is heard: a third of it left after a fiftieth of a second', () => { for (const s of choked(A, false)) { expect(s.fade).toBeGreaterThan(0.008); expect(s.fade).toBeLessThan(0.021); } });
  it('no two are the same', () => { expect(choked(A, false)).not.toEqual(choked(A, false)); });
  it('the song to try has them where players put them: downstrokes on beats 2 and 4, and every stroke the way the hand swings', () => {
    const bar = strokes(patternOf(/_s\.([DUdu-]+)/.exec(DEMO)![1]), 4)!; expect(bar.filter(s => s.dead).map(s => [s.at, s.up])).toEqual([[1, false], [3, false]]); for (const s of bar) expect(s.up).toBe(s.at % 1 !== 0);
  });
});
