// The demo (F290, F357, USER-4): what its cards say is true of the chords it plays, by the models, and in few words
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { gripText, plays, usualGrip } from '../src/models/instrument';
import type { Frets } from '../src/models/grips';
import { pitches } from '../src/models/pitch';
import { boxes, shapesInBoxes } from '../src/models/voicings';
import { pcOf } from '../src/models/note';
import { keyPcs } from '../src/models/scales';
import { BACK, FIND, HOME, SAY, SONG, TIME, WITHOUT } from '../src/view/tour';
import { patternOf, strokes } from '../src/view/strum';

const noteAt = (m: number) => `${'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[m % 12]}${Math.floor(m / 12) - 1}`, notes = (n: string) => chordOf(n)!.notes, pcs = (n: string) => notes(n).map(pcOf), key = keyPcs({ tonic: 'A', kind: 'm' }, true);
describe('the demo (F290, F357, USER-4)', () => {
  it('F369: the song’s bass walks down A G F E in the shapes the models give, and E7 has another shape on the same low E, at every level, its D an octave higher', () => {
    const low = (g: Frets) => Math.min(...pitches(g)), us = (n: string) => usualGrip(chordOf(n)!)!; expect(SONG.at(-1)).toBe(FIND); for (const n of [...SONG, WITHOUT, BACK]) expect(plays(us(n), chordOf(n)!), n).toBe(true);
    expect(SONG.map(n => noteAt(low(us(n))))).toEqual(['A2', 'G2', 'F2', 'E2']); expect([FIND, WITHOUT, BACK].map(n => low(us(n)))).toEqual([40, 40, 40]);
    for (const beginner of [true, false]) { const more = shapesInBoxes(chordOf(BACK)!, boxes(9, true), beginner)[0].map(v => v.frets).filter(g => low(g) === 40 && String(g) !== String(us(BACK))); expect(more.map(gripText), `beginner ${beginner}`).toEqual(['022130']);
      const ds = (g: Frets) => pitches(g).filter(m => m % 12 === 2); expect(ds(us(BACK))).toEqual([50]); expect(ds(more[0])).toEqual([62]); } });
  it('of the song’s four chords only E leaves the scale of A minor, by its G♯ alone', () => { for (const s of SONG) expect(notes(s).filter(n => !key.includes(pcOf(n))), s).toEqual(s === FIND ? ['G♯'] : []); });
  it('Em is E with G♯ let down to G, in the scale; E7 has the G♯ again and one note more', () => {
    expect(notes(FIND).filter(n => !notes(WITHOUT).includes(n))).toEqual(['G♯']); expect(notes(WITHOUT).filter(n => !notes(FIND).includes(n))).toEqual(['G']); expect(pcs(WITHOUT).every(p => key.includes(p))).toBe(true);
    expect(notes(BACK).slice(0, 3)).toEqual(notes(FIND)); expect(notes(BACK)).toHaveLength(4); });
  it('from E7 home: E stays, G♯ and B rise a half step, D falls two, and nothing moves further', () => {
    const to = pcs(HOME), by = (n: string) => to.map(p => ((p - pcOf(n) + 18) % 12) - 6); expect(SAY.move[0]).toBe('E stays. G♯ and B rise one fret, D falls two. Nothing jumps: that’s why it’s so smooth.');
    expect(by('E')).toContain(0); expect(by('G♯')).toContain(1); expect(by('B')).toContain(1); expect(by('D')).toContain(-2); });
  it('the strum goes the way the hand swings', () => { for (const s of strokes(patternOf(TIME.strum), 4)!) expect(s.up).toBe(s.at % 1 !== 0); });
  it('no card has more than 30 words, nor a term the reader may not know', () => { for (const s of Object.values(SAY)) { const c = s.join(' '); expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(30); expect(c).not.toMatch(/tonnetz|triad|tonic|dominant|diatonic|borrowed|interval|cadence|numeral|V7/i); } });
});
