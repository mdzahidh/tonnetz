// The Composer's bass line (F346, DO-14): every change is seen, however wide the song's widest leap is.
import { describe, expect, it } from 'vitest';
import { bassHeights } from '../src/view/bars';

describe('the height of the bass line (F346)', () => {
  it('a half step is seen in a song that also leaps two octaves; a note keeps its height, and a higher one is higher', () => {
    const song = [40, 48, 50, 43, 40, 41, 64, 48], h = bassHeights(song, 22), ps = [...h.keys()];
    for (let i = 1; i < ps.length; i++) { expect(ps[i]).toBeLessThan(ps[i - 1]); expect(h.get(ps[i])! - h.get(ps[i - 1])!).toBeGreaterThanOrEqual(22 / (ps.length - 1) - 1e-9); }
    expect(h.get(64)).toBe(0); expect(h.get(40)).toBeCloseTo(22);
  });
  it('with room to spare a wide step is drawn wider than a narrow one', () => {
    const h = bassHeights([40, 41, 48], 22); expect(h.get(40)! - h.get(41)!).toBeGreaterThanOrEqual(5); expect(h.get(41)! - h.get(48)!).toBeGreaterThan(h.get(40)! - h.get(41)!);
  });
  it('one note all through stands in the middle; no note, no line', () => { expect(bassHeights([45, 45], 22).get(45)).toBe(11); expect(bassHeights([], 22).size).toBe(0); });
});
