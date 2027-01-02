// The demo (F290, F357, USER-4): what its cards say is true of the chords it plays, by the models, and in few words
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fret, tri, type Pt } from '../src/core/cd';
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
  it('what its last cards say of the map is so (F413): chords that touch share a note, at a side two; past any edge the same notes come again; each film’s place in the book is there', () => {
    const tris = [-2, -1, 0, 1, 2].flatMap(a => [-1, 0, 1].flatMap(b => (['up', 'dn'] as const).map(k => tri(k, a, b)))), common = (x: Pt[], y: Pt[]) => x.filter(p => y.some(q => String(p) === String(q))).length, pcsOf = (x: Pt[]) => x.map(fret); let n = 0;
    for (const x of tris) for (const y of tris) { const c = common(x, y); if (!c || x === y) continue; n++; expect(pcsOf(x).filter(p => pcsOf(y).includes(p)).length).toBeGreaterThanOrEqual(c); } expect(n).toBeGreaterThan(50);
    for (let a = 0; a < 12; a++) for (let b = 0; b < 3; b++) { expect(fret([a + 12, b])).toBe(fret([a, b])); expect(fret([a, b + 3])).toBe(fret([a, b])); }
    const src = readFileSync('src/view/tour.ts', 'utf8'), at = [...src.matchAll(/film: \['(\w+)', 'book:ch08#(\w+)'\]/g)], page = readFileSync('src/book/ch08-the-map-is-a-window.md', 'utf8'); expect(at.map(m => m[1])).toEqual(['round', 'neck']); for (const [, , id] of at) expect(page).toContain(`{#${id}}`); });
  it('no card has more than 30 words, nor a term the reader may not know', () => { for (const s of Object.values(SAY)) { const c = s.join(' '); expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(30); expect(c).not.toMatch(/tonnetz|triad|tonic|dominant|diatonic|borrowed|interval|cadence|numeral|V7/i); } });
});
