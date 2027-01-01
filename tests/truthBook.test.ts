// The book and the articles, sentence by sentence (F337, SAY-10): every claim of a form that arithmetic can settle (the notes of a chord, a numeral and its chord, a
// grip, an interval, a cadence's half step, a ratio in cents, a pitch in hertz, a key's sharps) is worked out by the second reader (claims.ts), which
// imports nothing of the app. What it cannot read is a person's to check, and the count says how much it read.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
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
});
