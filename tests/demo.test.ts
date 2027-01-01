// The song to try (F288, COMP-12): every chord read, in the shape written, in its own key
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { demo, DEMO } from '../src/view/demo';
import { gripOf, keyRuns, startOf } from '../src/view/song';
import { gripText } from '../src/models/instrument';
import { chordOf } from '../src/models/chordText';
import { keysOf } from '../src/view/songKeys';
import { TOO_NARROW, TOO_SHORT } from '../src/view/smallScreen';

const { slots, meter } = demo.parts[0].take(), at = (i: number) => startOf(slots, i) / meter + 1;
describe('the song to try (F288, COMP-12)', () => {
  it('is a verse of 16 bars and a bridge of 8 played twice, every chord held as written', () => {
    expect(slots.map(s => s.name!.replace(/♯/g, '#')).join(' ')).toBe('Am Am7/G F#ø7 F Am G D E Am Am7/G F#ø7 F Am G C E A C#m F#m C#m Bm E');
    const written = [...DEMO.matchAll(/\.\d\.([x\d]{6})/g)].map(m => m[1]); expect(slots.map(s => gripText(gripOf(s)!))).toEqual(written);
    expect(at(16)).toBe(17); expect(slots.slice(16).every(s => s.rep?.n === 2 && s.strum)).toBe(true); expect(slots.slice(0, 16).some(s => s.rep || s.strum)).toBe(false);
  });
  it('changes key at bar 17, as the app reads it from the chords too', () => {
    const runs = keyRuns(slots); expect(runs.map(r => [r.key, at(r.from)])).toEqual([['Am', 1], ['A', 17]]);
    expect(keysOf(slots.map(({ key: _, ...s }) => s))?.map(r => [r.key, r.from])).toEqual([['Am', 0], ['A', 16]]);
  });
  it('walks its bass down A, G, F♯, F, as its note says', () => { expect(slots.slice(0, 4).map(s => { const c = chordOf(s.name!)!; return c.bass ?? c.root; })).toEqual(['A', 'G', 'F♯', 'F']); });
  it('the page asks for the small screen’s notice at the size the notice has', () => { expect(readFileSync('src/view/main.ts', 'utf8')).toContain(`innerWidth >= ${TOO_NARROW} && innerHeight >= ${TOO_SHORT}`); });
});
