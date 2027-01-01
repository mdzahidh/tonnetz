// Two scales compared on the neck (F358, NECK-20): the modes of one home, and how each note goes from one scale to the other
import { describe, expect, it } from 'vitest';
import { keyNotes, MAJOR_TONICS, parallelModes, WRITTEN_MAJOR } from '../src/models/scales';
import { scaleShift } from '../src/models/voicings';
import { pcOf } from '../src/models/note';

describe('the modes of one home (F358)', () => {
  it('on G: G major’s notes, then those of C, F, B♭, E♭ and A♭ major, and D major’s in Lydian', () => {
    const on = Object.fromEntries(parallelModes('G').map(m => [m.name, m.notes.join(' ')]));
    expect(on).toEqual({ Lydian: 'G A B C♯ D E F♯', Ionian: 'G A B C D E F♯', Mixolydian: 'G A B C D E F', Dorian: 'G A B♭ C D E F', Aeolian: 'G A B♭ C D E♭ F', Phrygian: 'G A♭ B♭ C D E♭ F', Locrian: 'G A♭ B♭ C D♭ E♭ F' });
  });
  it('in every key: in the order of the degrees they are from, the same 1, every letter once, and the notes of the major key named', () => {
    for (const t of WRITTEN_MAJOR) { const l = parallelModes(t); expect(l.map(m => m.name)).toEqual(['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian']);
      l.forEach((m, i) => { expect(m.notes[0]).toBe(t); expect(new Set(m.notes.map(n => n[0])).size).toBe(7); const own = keyNotes({ tonic: m.parent, kind: '' }); expect(own.map(pcOf).sort(), `${t} ${m.name}`).toEqual(m.notes.map(pcOf).sort()); expect(pcOf(own[i]), `${t} ${m.name} on the ${i + 1} of ${m.parent}`).toBe(pcOf(t)); if (m.written) expect([...own].sort()).toEqual([...m.notes].sort()); }); } });
  it('F366: each is the plain major or minor scale with what it changes, as it is taught', () => {
    expect(parallelModes('A').map(m => `${m.name} ${m.quality}: ${m.was.join(' ')} → ${m.is.join(' ')}, ${m.parent}`)).toEqual(['Ionian Major:  → , A', 'Dorian Minor: ♭6 → 6, G', 'Phrygian Minor: 2 → ♭2, F', 'Lydian Major: 4 → ♯4, E', 'Mixolydian Major: 7 → ♭7, D', 'Aeolian Minor:  → , C', 'Locrian Diminished: 2 5 → ♭2 ♭5, B♭']); });
  it('from the highest to the lowest (Lydian, Ionian, Mixolydian, Dorian, Aeolian, Phrygian, Locrian) one note goes down a half step at a time', () => {
    for (const t of MAJOR_TONICS) { const by = new Map(parallelModes(t).map(m => [m.name, m.notes.map(pcOf)])), l = ['Lydian', 'Ionian', 'Mixolydian', 'Dorian', 'Aeolian', 'Phrygian', 'Locrian']; l.slice(1).forEach((m, i) => expect([...scaleShift(by.get(l[i])!, by.get(m)!).values()].filter(Boolean), `${t} ${m}`).toEqual([-1])); } });
  it('from a major key to the key a 5th up one note goes up, and to no key does a note move more than a whole step', () => {
    const notes = (t: string) => keyNotes({ tonic: t, kind: '' }).map(pcOf); expect([...scaleShift(notes('G'), notes('D'))].filter(([, by]) => by)).toEqual([[pcOf('C'), 1]]);
    for (const t of MAJOR_TONICS) for (const by of scaleShift(notes('C'), notes(t)).values()) expect(Math.abs(by)).toBeLessThanOrEqual(2); });
});
