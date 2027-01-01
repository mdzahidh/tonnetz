// One namer (ARCH D8, UXC-9, F319): a chord has one name in a key, whichever way it comes in.
import { describe, expect, it } from 'vitest';
import { chordOf, beginnerChordName } from '../src/view/chordRead';
import { nameGrip } from '../src/view/gripRead';
import { everyGrip } from '../src/view/grips';
import { tonicName } from '../src/view/homeMap';
import { pitches, readGrip } from '../src/view/instrument';
import { fromPlain, nameIn, noteIn } from '../src/view/naming';
import { readStruck } from '../src/view/sheet';
import { pcOf } from '../src/view/theory';
import type { Key } from '../src/view/transitions';

const KEYS: Key[] = (['', 'm'] as const).flatMap(kind => [...Array(12).keys()].map(r => ({ tonic: tonicName(r, kind), kind })));
const by = (g: string, tonic: string, kind: '' | 'm' = '') => nameGrip(readGrip(g)!, { tonic, kind }).chord?.name;

describe('one name for a chord in a key', () => {
  it('put on the strings by hand, an open chord is called what players call it, in every key', () => {
    for (const k of KEYS) for (const [g, names] of [['x32010', ['C']], ['022100', ['E']], ['xx0232', ['D']], ['320003', ['G']], ['x02210', ['Am']], ['133211', ['F', 'E♯']]] as const) expect(names, `${g} in ${k.tonic}${k.kind}`).toContain(by(g, k.tonic, k.kind));
    // (E♯ only where it is the key's own chord)
    expect([by('x32010', 'F♯'), by('022100', 'E♭'), by('xx0232', 'D♯', 'm'), by('133211', 'F♯')]).toEqual(['C', 'E', 'D', 'F']);
  });
  it('by hand, from a file’s notes and picked on the map: the same name', () => {
    for (const k of KEYS) for (const g of everyGrip().filter((_, i) => i % 7 === 0)) {
      const hand = nameGrip(g, k).chord, file = readStruck(pitches(g), k); if (!hand || !file) continue;
      expect(file.name, `${g} in ${k.tonic}${k.kind}`).toBe(hand.name);
      if (['', 'm'].includes(hand.type?.sym ?? '-') && !hand.bass) expect(hand.name).toBe(beginnerChordName(hand.name, k));
    }
  }, 60_000);
  it('the name changes, never the chord: its notes and its bass sound the same', () => {
    for (const k of KEYS) for (const n of ['C♭maj7/G♭', 'B♯7', 'F♭', 'D♯m7/F♯', 'A𝄫', 'G/C', 'D♭7♯9', 'E♯ø7/B']) { const c = chordOf(n)!, d = nameIn(c, k);
      expect(d.notes.map(pcOf).sort(), `${n} in ${k.tonic}${k.kind}: ${d.name}`).toEqual(c.notes.map(pcOf).sort()); expect(pcOf(d.bass ?? d.root)).toBe(pcOf(c.bass ?? c.root)); expect(nameIn(d, k).name).toBe(d.name); }
  });
  it('a triad over another bass note is a slash chord, not four loose notes (V2C15); a chord whose shape is changed keeps its name while it is still that chord', () => {
    expect(by('x32033', 'C')).toBe('Cadd9'); expect(by('x3543x', 'C')).toBe('G/C'); expect(nameGrip(readGrip('x32010')!, { tonic: 'C', kind: '' }, chordOf('B♯')).chord?.name).toBe('B♯');
  });
  it('Guitar Pro’s plain letters come back as the app writes them (V2C13)', () => { expect(['Edim7', 'F#m7b5', 'Bdim', 'Bdim7/D', 'Fm7b5/Ab', 'Cm7', 'Gdim9'].map(fromPlain)).toEqual(['E°7', 'F#ø7', 'B°', 'B°7/D', 'Fø7/Ab', 'Cm7', 'Gdim9']); });
  it('a note outside the key has one name too; loose notes stand each on a letter of its own', () => { expect(by('x54030', 'C')).toBe('D F♯ G E'); expect([noteIn(1, { tonic: 'C', kind: '' }), noteIn(6, { tonic: 'D', kind: 'm' }), noteIn(0, { tonic: 'C♯', kind: 'm' })]).toEqual(['D♭', 'F♯', 'B♯']); });
});
