import { describe, expect, it } from 'vitest';
import { lacks } from '../src/view/smallScreen';

// (the page's size, then the screen's as an iPad gives it: as held upright, whichever way it is held)
describe('asked to turn the screen only where turning is enough (F274, PLAT-8)', () => {
  const at = (w: number, h: number, sw: number, sh: number, touch = true) => lacks(w, h, sw, sh, touch);
  it('an iPad mini, Air or Pro held upright is asked to turn, and has room once turned', () => {
    for (const [s, l] of [[744, 1133], [820, 1180], [834, 1194], [834, 1210], [1024, 1366], [1032, 1376]]) {
      expect(at(s, l - 74, s, l), `${s} × ${l}`).toBe('turn');
      expect(at(l, s - 110, s, l), `${s} × ${l}, turned`).toBeNull();
    }
  });
  it('a screen whose numbers turn with it (Android) too', () => { expect(at(800, 1200, 800, 1280)).toBe('turn'); expect(at(1280, 690, 1280, 800)).toBeNull(); });
  it('no turning where it would not help: a phone, a 10.2-inch iPad', () => { for (const [s, l] of [[390, 844], [440, 956], [768, 1024], [810, 1080]]) { expect(at(s, l - 74, s, l)).toBe('screen'); expect(at(l, s - 74, s, l)).toBe('screen'); } });
  it('a large window zoomed is let in: 1440 × 900 at 150 % and at 200 %, a big screen at 300 %; a phone and a small window are not (F322)', () => {
    const z = (ow: number, oh: number, by: number) => lacks(Math.round(ow / by), Math.round((oh - 87) / by), ow, oh, false, ow, oh); expect([z(1440, 900, 1.5), z(1440, 900, 2), z(1920, 1080, 3), z(1366, 768, 1.25)]).toEqual([null, null, null, null]);
    expect(lacks(390, 760, 390, 844, true, 390, 844)).toBe('screen'); expect(lacks(1000, 800, 1920, 1080, false, 1000, 887)).toBe('window'); expect(lacks(1000, 760, 1920, 1080, false, 1016, 860)).toBe('window');
  });
  it('nor for half an iPad beside another app, nor a window on a desktop', () => { expect(at(507, 950, 1024, 1366)).not.toBe('turn'); expect(at(1000, 1100, 1920, 1200, false)).toBe('window'); expect(at(1080, 1800, 1080, 1920, false)).not.toBe('turn'); });
});
