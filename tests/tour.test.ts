// The tour in a minute (F290, USER-4): what its cards say is true of the chords it plays, and in few words
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { gripText, plays, readGrip } from '../src/models/instrument';
import { pitches } from '../src/models/pitch';
import { pcOf } from '../src/models/note';
import { ON, PLAY, STEPS, TRY, YOURS } from '../src/view/tour';

const pcs = (n: string) => chordOf(n)!.notes.map(pcOf), key = [7, 9, 11, 0, 2, 4, 6], grip = (i: number) => readGrip(STEPS[i].grip)!;
describe('the tour in a minute (F290, USER-4)', () => {
  it('plays G, B, C and Cm, each in a shape that plays it', () => { expect(STEPS.map(s => s.name)).toEqual(['G', 'B', 'C', 'Cm']); STEPS.forEach((s, i) => { expect(plays(grip(i), chordOf(s.name)!)).toBe(true); expect(gripText(grip(i))).toBe(s.grip); }); });
  it('B is outside the key of G, and shares a note with home', () => { expect(pcs('B').some(p => !key.includes(p))).toBe(true); expect(pcs('B').filter(p => pcs('G').includes(p))).toEqual([11]); });
  it('B to C is the same shape, one fret up', () => { expect(grip(2)).toEqual(grip(1).map(f => (f === null ? null : f + 1))); });
  it('C to Cm is one note, one fret down', () => { const a = grip(2), b = grip(3); expect(a.map((f, i) => (f ?? 0) - (b[i] ?? 0)).filter(Boolean)).toEqual([1]); expect(pitches(a).length).toBe(pitches(b).length); });
  it('offers three others for the last chord, one of them outside the key', () => { expect(TRY.filter(n => pcs(n).some(p => !key.includes(p)))).toEqual(['E♭']); });
  it('no card has more than twelve words, nor a word of theory but “key” and “chord”', () => {
    const cards = [...STEPS, PLAY, YOURS].map(s => `${s.say} ${s.act}`).concat(ON);
    for (const c of cards) { expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(12); expect(c).not.toMatch(/tonnetz|triad|tonic|dominant|diatonic|borrowed|interval|voice|fifth|third|numeral/i); }
  });
});
