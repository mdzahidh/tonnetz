import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { keyChords, type Level } from '../src/view/chordRead';
import { fitsIn, fitsInBlues } from '../src/view/fits';
import { fitSaid } from '../src/view/plainWords';
import type { Key } from '../src/models/scales';
import { chordsOf } from '../src/view/progressions';
import { pcOf } from '../src/models/note';

const c = (n: string) => chordOf(n)!, C: Key = { tonic: 'C', kind: '' }, names = (key: Key, lv: Level, a: string | null, h: string, b: string | null) => fitsIn(key, lv, c(h), a ? c(a) : null, b ? c(b) : null).map(f => f.chord.name);
const LV: Level[] = ['beginner', 'intermediate', 'advanced'];
const KEYS: Key[] = [...['C', 'E♭', 'F♯', 'B'].map(t => ({ tonic: t, kind: '' as const })), ...['A', 'C', 'G♯'].map(t => ({ tonic: t, kind: 'm' as const })), { tonic: 'D', kind: 'm', mode: 'dorian' }, { tonic: 'G', kind: '', mode: 'mixolydian' }, { tonic: 'E', kind: 'm', mode: 'phrygian' }];

describe('what else fits here', () => {
  it('offers what players put there', () => {
    expect(names(C, 'intermediate', 'C', 'Am', 'F')).toEqual(expect.arrayContaining(['C7', 'Em', 'G', 'Dm']));
    expect(names(C, 'intermediate', 'F', 'G7', 'C')).toEqual(expect.arrayContaining(['Fm', 'B♭7']));
    expect(names(C, 'advanced', 'Dm7', 'G7', 'Cmaj7')).toContain('D♭7');
    expect(names(C, 'intermediate', 'C', 'Am', 'Dm')).toEqual(expect.arrayContaining(['A7', 'C♯°7']));
  });
  it('gives each its two reasons, each the app’s own name for that move, and never the neighbors, the chord itself or less of it', () => {
    for (const key of KEYS) for (const lv of LV) { const ks = keyChords(key).filter(x => x.q !== '°').map(x => c(x.root + x.q));
      for (const a of ks.slice(0, 4)) for (const b of ks) { const h = ks[4]; for (const f of fitsIn(key, lv, h, a, b)) {
        expect(f.from && f.into, `${a.name} ${f.chord.name} ${b.name}`).toBeTruthy(); expect(f.from).not.toMatch(/^Tritone sub/);
        // (a progression is named only where it holds the three in a row)
        const pr = [f.from!, f.into!].map(w => w.match(/^in (.*)$/)?.[1]).find(Boolean); if (pr) { const cs = chordsOf({ nums: pr.replaceAll('–', ' ') }, key.tonic).map(x => pcOf(x.root)), row = [a, f.chord, b].map(x => pcOf(x.root)); expect(cs.some((_, i) => row.every((x, k) => cs[i + k] === x)), `${row} in ${pr}`).toBe(true); }
        expect([a, b].some(x => pcOf(x.root) === pcOf(f.chord.root) && x.name.slice(x.root.length) === f.chord.name.slice(f.chord.root.length))).toBe(false); expect(pcOf(h.root) === pcOf(f.chord.root) && f.chord.notes.every(n => h.notes.some(m => pcOf(m) === pcOf(n)))).toBe(false);
      } } }
  });
  it('answers what the review asked for (Fable, 2026-12-27)', () => {
    const Am: Key = { tonic: 'A', kind: 'm' }, D: Key = { tonic: 'D', kind: 'm', mode: 'dorian' }, G: Key = { tonic: 'G', kind: '', mode: 'mixolydian' };
    expect(names(C, 'advanced', 'E7', 'Am', 'F')).not.toContain('E♭'); expect(names(C, 'advanced', 'C', 'Am', 'Dm')).not.toContain('E♭7'); expect(names(Am, 'intermediate', 'F', 'G', 'Am')[0]).toBe('E7'); expect(names(Am, 'intermediate', 'Dm', 'E7', 'Am')).toContain('G♯°7'); expect(names(Am, 'advanced', 'Dm', 'E7', 'Am')).toContain('B♭7');
    expect(names(C, 'beginner', 'Am', 'F', 'G')).toEqual(['Dm', 'C', 'Em']); expect(names(C, 'beginner', null, 'C', 'F')).toContain('C7'); for (const lv of LV) { expect(names(D, lv, 'Dm', 'C', 'G').length).toBeGreaterThan(1); expect(names(G, lv, 'G', 'F', 'C').length).toBeGreaterThan(1); }
    expect(fitsIn(C, 'advanced', c('F'), c('C'), c('C')).find(f => f.chord.name === 'Fm')?.from).toBe('Borrowed subdominant');
  });
  it('reads one side at the ends of a song, and nothing with no neighbor', () => { const f = fitsIn(C, 'intermediate', c('G7'), c('F'), null); expect(f.length).toBeGreaterThan(2); expect(f.every(x => x.into === null)).toBe(true); expect(fitsIn(C, 'advanced', c('C'), null, null)).toEqual([]); });
  it('uses no numeral at Beginner', () => { for (const x of fitsIn(C, 'beginner', c('Am'), c('C'), c('F'))) for (const t of [x.from!, x.into!]) expect(t).not.toMatch(/\b(I|IV|V7?|vi|ii|iii)\b/); });
  it('in the Blues: the substitutes where players use them, in every key', () => {
    const at = (r: string, a: string, h: string, b: string, t: string | null = null, lv: Level = 'intermediate') => fitsInBlues(r, lv, c(h), c(a), c(b), t ? c(t) : null).map(f => f.chord.name);
    expect(at('A', 'D7', 'D7', 'A7')).toEqual(['B♭7', 'D♯°7']); expect(at('A', 'A7', 'A7', 'A7', 'D7')).toContain('Em7'); expect(at('A', 'A7', 'A7', 'A7', 'A7')).not.toContain('Em7'); expect(at('A', 'A7', 'A7', 'E7', 'A7')).toEqual(['F7', 'Bm7']); expect(at('A', 'A7', 'A7', 'E7', 'D7')).toEqual(['F7']);
    expect(at('A', 'E7', 'E7', 'A7')).not.toContain('D♯°7'); expect(at('A', 'D7', 'D7', 'A7', null, 'beginner')).toEqual([]);
  });
  it('says its reasons in one line, once where one progression holds both', () => { expect(fitSaid({ from: 'X', into: 'Y' }, 'C', 'F')).toBe('From C: X · To F: Y'); expect(fitSaid({ from: 'in i–ii', into: 'in i–ii' }, 'Dm', 'G')).toBe('in i–ii'); });
});
