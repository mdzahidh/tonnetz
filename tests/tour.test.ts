// The demo (F290, F357, USER-4): what its cards say is true of the chords it plays, by the models, and in few words
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { gripText, plays, readGrip } from '../src/models/instrument';
import { pcOf } from '../src/models/note';
import { keyPcs } from '../src/models/scales';
import { BACK, FIND, HOME, SAY, SONG, TIME, WITHOUT } from '../src/view/tour';
import { patternOf, strokes } from '../src/view/strum';

const notes = (n: string) => chordOf(n)!.notes, pcs = (n: string) => notes(n).map(pcOf), key = keyPcs({ tonic: 'A', kind: 'm' }, true);
describe('the demo (F290, F357, USER-4)', () => {
  it('each chord is in a shape that plays it', () => { for (const s of SONG) { const g = readGrip(s.grip)!; expect(plays(g, chordOf(s.name)!), s.name).toBe(true); expect(gripText(g)).toBe(s.grip); } expect(SONG.at(-1)!.name).toBe(FIND); });
  it('of the song’s four chords only E leaves the scale of A minor, by its G♯ alone', () => { for (const s of SONG) expect(notes(s.name).filter(n => !key.includes(pcOf(n))), s.name).toEqual(s.name === FIND ? ['G♯'] : []); });
  it('Em is E with G♯ let down to G, in the scale; E7 has the G♯ again and one note more', () => {
    expect(notes(FIND).filter(n => !notes(WITHOUT).includes(n))).toEqual(['G♯']); expect(notes(WITHOUT).filter(n => !notes(FIND).includes(n))).toEqual(['G']); expect(pcs(WITHOUT).every(p => key.includes(p))).toBe(true);
    expect(notes(BACK).slice(0, 3)).toEqual(notes(FIND)); expect(notes(BACK)).toHaveLength(4); });
  it('from E7 home: E stays, G♯ and B rise a half step, D falls two, and nothing moves further', () => {
    const to = pcs(HOME), by = (n: string) => to.map(p => ((p - pcOf(n) + 18) % 12) - 6); expect(SAY.move[0]).toBe('E stays. G♯ and B rise one fret, D falls two. Nothing jumps: that’s why it’s so smooth.');
    expect(by('E')).toContain(0); expect(by('G♯')).toContain(1); expect(by('B')).toContain(1); expect(by('D')).toContain(-2); });
  it('the strum goes the way the hand swings', () => { for (const s of strokes(patternOf(TIME.strum), 4)!) expect(s.up).toBe(s.at % 1 !== 0); });
  it('no card has more than 30 words, nor a term the reader may not know', () => { for (const s of Object.values(SAY)) { const c = s.join(' '); expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(30); expect(c).not.toMatch(/tonnetz|triad|tonic|dominant|diatonic|borrowed|interval|cadence|numeral|V7/i); } });
});
