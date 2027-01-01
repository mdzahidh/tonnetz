// Asking the models (scripts/ask.ts, bin/ask; F337): what whoever writes a statement is told. The answers here are standard theory, written by hand.
import { describe, expect, it } from 'vitest';
import { ask, keyFrom } from '../scripts/ask';

const said = (q: string) => ask(q).join('\n').replace(/ {2,}/g, ' ');
describe('asking the models (F337, SAY-10)', () => {
  it('a chord: its notes, its numeral, its place, its scale and a shape with its pitches', () => {
    const a = said('Fm6 in C'); for (const x of ['notes F (1) A♭ (♭3) C (5) D (6)', 'numeral iv6', 'outside: A♭', 'why borrowed', 'scale F Dorian', 'C (Minor plagal cadence)']) expect(a).toContain(x);
    const b = said('Db7 in C'); for (const x of ['C♭ 7', 'numeral ♭II7', 'why tritone, toward C', 'D♭ Lydian dominant']) expect(b).toContain(x);
    expect(said('G#dim7 in Am')).toContain('numeral vii°7'); expect(said('G7 in G mixolydian')).toContain('place home');
  });
  it('a move: what stays, what moves, and its name only where it is true', () => {
    const a = said('G7 C in C'); for (const x of ['V7 → I', 'keeps G', 'B → C (+1), D → C (−2), F → E (−1)', 'called Authentic cadence']) expect(a).toContain(x);
    expect(said('Dm7b5 G7 in Cm')).toContain('called Minor ii–V'); expect(said('C F#7 in C')).toContain('called no name');
  });
  it('a key, a mode, a note and a shape', () => {
    expect(said('key D Dorian')).toContain('notes D 1 E 2 F ♭3 G 4 A 5 B 6 C ♭7'); expect(said('key D Dorian')).toContain('G IV');
    expect(said('F# in Bb')).toContain('G♭ in B♭ major'); expect(said('F# in G')).toContain('the key’s own'); expect(said('x32010 in G')).toContain('x32010 plays C');
    expect([keyFrom('Bb minor'), keyFrom('D#'), keyFrom('H')]).toEqual([{ tonic: 'B♭', kind: 'm' }, { tonic: 'E♭', kind: '' }, null]);
  });
  it('the blues: the whole, a chord, a note and a change in it (F339)', () => {
    const a = said('blues in A'); for (const x of ['I7 A7: A C♯ E G', 'V7 E7: E G♯ B D', 'A 1 C ♭3 D 4 E♭ ♭5 E 5 G ♭7', '12 bars A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7', 'B♭7: tritone substitute for V7, to A7']) expect(a).toContain(x);
    expect(said('F#7 in A blues')).toContain('numeral VI7'); expect(said('Db7 in C blues')).toContain('tritone substitute for V7');
    const c = said('C in A blues'); for (const x of ['♭3, the blue third', 'over A7 ♭3: blue', 'over D7 ♭7: fit', 'fits in 3, the blue note in 7']) expect(c).toContain(x);
    expect(said('E7 D7 in A blues')).toContain('the blues retrogression'); expect(said('Db7 in Db')).toContain('D♭7 in D♭ major');
  });
  it('a chord given by its notes, and a chord with no numeral of its own', () => { expect(said('C E G B A in C')).toContain('Cmaj7add13 in C major'); expect(said('G#m in C')).toContain('numeral ♭vi'); expect(said('F# in C')).toContain('numeral none'); });
  it('a chord the key writes by another name is counted by that name, as the panel and the map count it (F386)', () => {
    for (const [q, xs] of [['B in Bbm', ['C♭ ♭2 E♭ 4 G♭ ♭6', 'written C♭', 'numeral ♭II']], ['B in Ab', ['C♭ ♭3 E♭ 5 G♭ ♭7', 'numeral ♭III']], ['E in Gb', ['F♭ ♭7 A♭ 2 C♭ 4', 'numeral ♭VII']]] as const) for (const x of xs) expect(said(q), q).toContain(x); });
  it('what it cannot read, it says so', () => { expect(said('Hm in C')).toContain('not a chord'); expect(said('C in Q')).toContain('not a key'); });
});
