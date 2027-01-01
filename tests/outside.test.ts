// Why a chord from outside the key is there, in a word (THEORY-15, F100): the classes checked by hand in C and A minor,
// then carried to every other key by its own spelling. Borrowed: every note in the parallel key. A dominant of X: the root
// a 5th above X, a chord of the key. A tritone substitute: a dominant 7th a half step above the chord it leads to. A
// leading-tone chord: a °7 or ø7 whose root rises a half step, to the next letter, onto a chord of the key.
import { describe, expect, it } from 'vitest';
import { jobIn, outsideWord } from '../src/view/chordRead';
import { readChord } from '../src/models/chordText';
import { spellUp } from '../src/models/note';
import { tonicName } from '../src/models/scales';

const word = (name: string, tonic: string, kind: '' | 'm') => {
  const r = readChord(name); if (!r.ok) return `cannot read ${name}`;
  const key = { tonic, kind }, j = jobIn(r.chord, { key, keyName: `${tonic} ${kind ? 'minor' : 'major'}`, homeName: tonic + kind, triad: null, row: null }, 'advanced');
  return outsideWord(r.chord, j, key);
};
// [letter steps, half steps, symbol, the word; {steps, half steps, quality} for the chord a dominant leads to]
type Row = [number, number, string, string | [number, number, '' | 'm']];
const MAJOR: Row[] = [
  [3, 5, 'm', 'borrowed'], [5, 8, '', 'borrowed'], [2, 3, '', 'borrowed'], [6, 10, '', 'borrowed'], [6, 10, '7', 'borrowed'], [0, 0, 'm', 'borrowed'], [4, 7, 'm', 'borrowed'], [3, 5, 'm7', 'borrowed'], [1, 2, 'm7b5', 'borrowed'],
  [1, 2, '', [4, 7, '']], [1, 2, '7', [4, 7, '']], [2, 4, '7', [5, 9, 'm']], [5, 9, '7', [1, 2, 'm']], [0, 0, '7', [3, 5, '']],
  [1, 1, '7', 'sub:0,0,'], [5, 8, '7', 'sub:4,7,'], [2, 3, '7', 'sub:1,2,m'], [1, 1, '', 'Neapolitan'], [3, 6, 'm', 'outside'], [3, 5, '7', 'from the blues'], [3, 5, '9', 'from the blues'],
  [3, 6, 'dim7', 'leads:4,7,'], [0, 1, 'dim7', 'leads:1,2,m'], [1, 3, 'dim7', 'leads:2,4,m'], [4, 8, 'dim7', 'leads:5,9,m'], [6, 11, 'dim7', 'borrowed'], [2, 3, 'dim7', 'leads:2,4,m'],      // (E♭°7 is D♯°7, the same four frets: F335)
  [4, 6, '7', 'sub:3,5,'], [3, 6, '7', 'sub:3,5,'], [4, 7, '+', ''], [4, 7, '7b9', ''], [0, 0, '+', ''], [1, 1, 'maj7', 'borrowed'],
  [0, 0, '', ''], [1, 2, 'm', ''], [4, 7, '7', ''], [6, 11, 'm7b5', ''],
];
const MINOR: Row[] = [
  [0, 0, '', 'borrowed'], [3, 5, '', 'borrowed'], [1, 1, '', 'Neapolitan'], [1, 2, '', [4, 7, '']], [1, 2, '7', [4, 7, '']], [1, 1, '7', 'sub:0,0,m'], [5, 8, '7', 'sub:4,7,'],
  [1, 2, 'm', 'borrowed'], [1, 2, 'm7', 'borrowed'], [5, 9, 'm7b5', 'borrowed'], [3, 5, '7', 'borrowed'], [1, 1, 'maj7', 'borrowed'], [4, 7, '+', ''],
  [1, 2, 'dim7', ''], [6, 11, 'dim7', ''], [3, 5, 'dim7', ''], [2, 4, 'dim7', 'leads:3,5,m'], [2, 4, 'm7b5', 'leads:3,5,m'],
  [6, 10, 'm', 'outside'], [4, 7, '7', ''], [4, 7, '', ''], [6, 10, '7', ''], [0, 0, 'm', ''],
];
describe('why a chord from outside is there', () => {
  for (const [kind, rows] of [['', MAJOR], ['m', MINOR]] as const) for (let r = 0; r < 12; r++) {
    const t = tonicName(r, kind);
    it(`${t} ${kind ? 'minor' : 'major'}`, () => {
      const bad: string[] = [];
      for (const [st, h, sym, want] of rows) {
        const root = spellUp(t, st, h); if (/♯♯|♭♭|𝄪|𝄫/.test(root)) continue;       // (no root players write)
        const m = typeof want === 'string' ? want.match(/^(leads|sub):(\d+),(\d+),(m?)$/) : null;
        const say = m ? `${m[1] === 'leads' ? 'leading-tone chord of ' : 'tritone substitute, to '}${spellUp(t, +m[2], +m[3])}${m[4]}` : typeof want === 'string' ? want : `dominant of ${spellUp(t, want[0], want[1])}${want[2]}`, got = word(root + sym, t, kind);
        if (got !== say) bad.push(`${root}${sym}: "${got}", not "${say}"`);
      }
      expect(bad).toEqual([]);
    });
  }
});
