// The recorded guitars (DO-8, F132): every note of the neck has one near it, and is played from where it is struck.
import { describe, expect, it } from 'vitest';
import index from '../src/assets/sound/sounds.json';
import { nearest, struck } from '../src/view/guitars';
import { LAST_FRET } from '../src/models/voicings';
import { TUNING } from '../src/models/pitch';

describe('the recorded guitars (DO-8, F132)', () => {
  it('every note of the neck is within three frets of a recorded one, and the slots follow one another', () => {
    for (const [name, slots] of Object.entries(index)) {
      const notes = slots.map(([key, at, long]) => ({ key, at, end: at + long }));
      for (let m = Math.min(...TUNING); m <= Math.max(...TUNING) + LAST_FRET; m++) expect(Math.abs(nearest(notes, m).key - m), `${name}, ${m}`).toBeLessThanOrEqual(3);
      slots.slice(1).forEach(([, at], i) => expect(Math.abs(at - slots[i][1] - slots[i][2])).toBeLessThan(0.002));
    }
  });
  it('a note is found where it is struck, however late the decoder puts it, and a faint noise before it is passed over', () => {
    for (const late of [0, 0.026, 0.05]) {
      const d = new Float32Array(2000).map((_, i) => { const t = i / 1000 - late; return t >= 0.06 && t < 0.9 ? 0.8 : t >= 1.06 ? 0.3 : t >= 0.03 && t < 0.06 ? 0.06 : 0.004; });
      const [a, b] = struck(d, [[40, 0, 1], [45, 1, 1]], 1000); expect(a.at).toBeCloseTo(0.056 + late, 2); expect(b.at).toBeCloseTo(1.058 + late, 2); expect(b.end).toBe(2);
    }
  });
});
