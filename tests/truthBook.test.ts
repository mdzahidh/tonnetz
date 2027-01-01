// The book and the articles, sentence by sentence (F337, SAY-10): every claim of a form that arithmetic can settle (the notes of a chord, a numeral and its chord, a
// grip, an interval, a cadence's half step, a ratio in cents, a pitch in hertz, a key's sharps) is worked out by the second reader (claims.ts), which
// imports nothing of the app. What it cannot read is a person's to check, and the count says how much it read.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { accidentals } from '../src/models/note';
import { claims } from './claims';

const plain = (t: string) => t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\[[^\]|]*\|?([^\]]*)\]\]/g, '$1').replace(/\*\*?|`/g, '').replace(/\n(?=\S)/g, ' ');
const files = ['src/book', 'src/kb'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.md')).map(f => `${d}/${f}`)), text = new Map(files.map(f => [f, plain(readFileSync(f, 'utf8'))]));
describe('the book and the articles say what the models say (F337, SAY-10)', () => {
  it('every claim that can be worked out holds', () => {
    let read = 0; const wrong: string[] = []; for (const [f, t] of text) { const c = claims(t); read += c.read; wrong.push(...c.wrong.map(w => `${f}: ${w}`)); }
    expect(wrong).toEqual([]); expect(read).toBeGreaterThan(200);
  });
  it('every chord symbol in them is one the app reads', () => {
    const bad = new Set<string>(); let n = 0;
    for (const [f, t] of text) for (const m of t.matchAll(/(?<![\p{L}\p{N}♯♭/·°–-])([A-G][♯♭]?(?:m7♭5|mMaj7|maj7|maj9|m7|m6|m9|7♭9|7♯9|7♯5|7sus4|9sus4|sus4|sus2|add9|ø7|°7|°|13|m|7|6|9|\+)(?:\/[A-G][♯♭]?)?)(?![\p{L}\p{N}♯♭])/gu)) { n++; if (!chordOf(m[1])) bad.add(`${f}: ${m[1]}`); }
    expect([...bad]).toEqual([]); expect(n).toBeGreaterThan(1000);
  });
  it('F341 (SPELL-3): a triad takes every other letter from its root, a 7th chord the next one, on every root; the frets set the ♯s and ♭s', () => {
    const L = 'CDEFGAB', at = [0, 2, 4, 5, 7, 9, 11], wrong: string[] = [];
    const kinds: [string, number[]][] = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['°', [0, 3, 6]], ['+', [0, 4, 8]],
      ['7', [0, 4, 7, 10]], ['maj7', [0, 4, 7, 11]], ['m7', [0, 3, 7, 10]], ['mMaj7', [0, 3, 7, 11]], ['ø7', [0, 3, 6, 10]], ['°7', [0, 3, 6, 9]]];
    for (let l = 0; l < 7; l++) for (const a of [-1, 0, 1]) for (const [k, frets] of kinds) {
      const want = frets.map((f, i) => {
        const j = l + 2 * i, off = (((at[l] + a + f - at[j % 7]) % 12) + 18) % 12 - 6;
        return L[j % 7] + accidentals(off);
      });
      const name = L[l] + accidentals(a) + k, got = chordOf(name)?.notes.map(n => n.replace('𝄪', '♯♯').replace('𝄫', '♭♭'));
      if (got?.join(' ') !== want.join(' ')) wrong.push(`${name}: ${got?.join(' ')}, by the rule ${want.join(' ')}`);
    }
    expect(wrong).toEqual([]);
    const t = text.get('src/book/ch10-the-chords-between.md')!;
    for (const [c, n] of [['G♯m', 'G♯ B D♯'], ['A♭m', 'A♭ C♭ E♭'], ['C+', 'C E G♯'], ['G7', 'G B D F'], ['C7', 'C E G B♭'], ['C°7', 'C E♭ G♭ B𝄫'], ['Dsus4', 'D G A'], ['C6', 'C E G A']]) {
      expect(chordOf(c)!.notes.join(' ').replace('♭♭', '𝄫')).toBe(n); expect(t).toContain(n);
    }
  });
});
