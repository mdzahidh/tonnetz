// The stroke lit in the Strum button is the one that sounds (F287, DO-21)
import { describe, expect, it } from 'vitest';
import { patternOf, strokeAt, strokes } from '../src/view/strum';

const usual = strokes(patternOf('usual'), 4)!;   // D-DU-UDU: at 0, 1, 1.5, 2.5, 3, 3.5
describe('the stroke that sounds (F287, DO-21)', () => {
  it('is lit for half a beat from where it is struck, and none between', () => { expect([0, 0.4, 0.6, 1, 1.5, 2.1, 2.5, 3.9].map(b => strokeAt(usual, 4, 0, b))).toEqual([0, 0, -1, 1, 2, -1, 3, 5]); });
  it('comes round again in every bar', () => { expect([4, 4.6, 5].map(b => strokeAt(usual, 4, 0, b))).toEqual([0, -1, 1]); });
  it('is not one from before the chord came in', () => { expect(strokeAt(usual, 4, 1.25, 1.3)).toBe(-1); expect(strokeAt(usual, 4, 1.25, 1.5)).toBe(2); });
  it('of a chord struck once is its one, where it comes in', () => { expect([2, 2.4, 2.6, 4].map(b => strokeAt(null, 4, 2, b))).toEqual([0, 0, -1, -1]); });
  it('of a chord slid into is none where it comes in, and its own after (F295)', () => { const e = strokes(patternOf('eighths'), 4); expect([3.5, 3.9, 4, 4.5].map(b => strokeAt(e, 4, 3.5, b, true))).toEqual([-1, -1, 0, 1]); expect(strokeAt(null, 4, 2, 2, true)).toBe(-1); });
  it('follows the shuffle', () => { const s = strokes(patternOf('eighths'), 4, true); expect(strokeAt(s, 4, 0, 0.55)).toBe(-1); expect(strokeAt(s, 4, 0, 0.7)).toBe(1); });
});
