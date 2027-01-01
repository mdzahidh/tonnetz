import { describe, expect, it } from 'vitest';
import { bluesNumeral, bluesTriadNames, chordInBlues, noteInBlues } from '../src/models/bluesContext';
import { NAMES } from '../src/core/cd';
import { pcOf, spellUp } from '../src/models/note';

describe('a note in the blues', () => {
  it('C in A: the blue third, fits only over D7 as its ♭7', () => {
    const n = noteInBlues('A', 'C');
    expect(n.interval).toBe('♭3');
    expect(n.scales).toEqual(['minor pentatonic', 'blues scale']);
    expect(n.over.map(o => [o.chord.name, o.interval, o.harmonic, o.mark, o.bend && `+${o.bend.frets} ${o.bend.to}`]))
      .toEqual([['A7', '♭3', null, 'blue', null], ['D7', '♭7', 7, 'fit', null], ['E7', '♭6', null, 'rub', '+2 D']]);
    expect(n.bars).toBe(3);      // D7 in bars 5, 6 and 10
  });
  it('F♯ in A: the 6, a color tone over A7 (its 13th), not a rub', () => {
    expect(noteInBlues('A', 'F♯').over[0].mark).toBe('color');
  });
  it('E in A: the 5th, fits over all three, every bar', () => {
    const n = noteInBlues('A', 'E');
    expect(n.over.map(o => o.harmonic)).toEqual([3, 9, 1]);
    expect(n.bars).toBe(12);
  });
  it('a note in neither pentatonic', () => {
    expect(noteInBlues('A', 'F').scales).toEqual([]);
  });
});

describe('a chord in the blues', () => {
  it('names the numeral from the root, minor in lower case', () => {
    expect(chordInBlues('A', 'C', '', ['C', 'E', 'G']).numeral).toBe('♭III');
    expect(chordInBlues('A', 'B', 'm', ['B', 'D', 'F♯']).numeral).toBe('ii');
    expect(chordInBlues('A', 'C', 'm', ['C', 'E♭', 'G']).numeral).toBe('♭iii');
    expect(chordInBlues('A', 'C', 'm', ['C', 'E♭', 'G']).role).toBe('');
  });
  it('♭III: all three notes in the minor pentatonic', () => {
    const c = chordInBlues('A', 'C', '', ['C', 'E', 'G']);
    expect(c.tones.map(t => `${t.name} ${t.interval}`)).toEqual(['C ♭3', 'E 5', 'G ♭7']);
    expect(c.tones.every(t => t.minor)).toBe(true);
  });
});

// R7F1: a triad in the Blues view is spelled from the blues' root, so its name, numeral and notes agree by letter
describe('a triad named from the blues’ root (R7F1)', () => {
  it('in A the VI is F♯, the ♭VI F, the II B with D♯ its ♯4; in E♭ the i is E♭m and the ♭VI C♭', () => {
    expect(bluesTriadNames('A', 6, '')).toEqual(['F♯', 'A♯', 'C♯']);
    expect(bluesTriadNames('A', 5, '')).toEqual(['F', 'A', 'C']);
    expect(bluesTriadNames('E♭', 3, 'm')).toEqual(['E♭', 'G♭', 'B♭']);
    expect(bluesTriadNames('E♭', 11, '')[0]).toBe('C♭');
    expect(chordInBlues('A', 'B', '', bluesTriadNames('A', 11, '')).tones.map(t => `${t.name} ${t.interval}`)).toEqual(['B 2', 'D♯ ♯4', 'F♯ 6']);
  });
  it('in all 12 roots, every triad’s root letter is the one its numeral counts, and its tones are named by letter', () => {
    const L = 'CDEFGAB', STEP = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
    for (const root of NAMES) for (let pc = 0; pc < 12; pc++) for (const k of ['', 'm'] as const) {
      const ns = bluesTriadNames(root, pc, k), d = (pc - pcOf(root) + 12) % 12;
      expect(pcOf(ns[0]), `${root} ${pc}`).toBe(pc);
      // (a root that would take a double flat, the ♭V of E♭ (B𝄫), is written plainly: A)
      if (!/𝄪|𝄫|♯♯|♭♭/.test(spellUp(root, STEP[d], d))) expect((L.indexOf(ns[0][0]) - L.indexOf(root[0]) + 7) % 7, `${root}: ${ns}`).toBe(STEP[d]);
      for (const t of chordInBlues(root, ns[0], k, ns).tones) expect(t.interval, `${root}: ${ns}`).toMatch(/^[♭♯]?[1-7]$/);
    }
  });
});

// R7F7: one count on one Blues screen: the map's numerals as the panel writes them (♭III ♭VI ♭VII, against the major scale)
describe('the Blues map counts as its panel does', () => {
  it('III, VI, VII become ♭III, ♭VI, ♭VII; the rest stay', () => {
    expect(['i', 'III', 'iv', 'v', 'VI', 'VII', 'V', 'ii°', 'VII7'].map(bluesNumeral)).toEqual(['i', '♭III', 'iv', 'v', '♭VI', '♭VII', 'V', 'ii°', '♭VII7']);
  });
});

import { blues, markOf } from '../src/models/blues';
describe('the blues note panel agrees with its table (R7F5, R7F6)', () => {
  it('in all 12 roots, "fits in N of the 12 bars" counts the bars whose chord the table marks as fitting', () => {
    for (const root of NAMES) for (let k = 0; k < 12; k++) {
      const note = spellUp(root, [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][k], k), n = noteInBlues(root, note);
      const fits = new Set(n.over.filter(o => o.harmonic !== null || o.mark === 'color').map(o => o.chord.name));
      expect(n.bars, `${note} in ${root}`).toBe(blues(root).form.filter(c => fits.has(c.name)).length);
    }
  });
  it('the ♭6 has a job, IV7’s blue third, and the 7 is V7’s 3rd', () => {
    const b6 = noteInBlues('A', 'F'), seven = noteInBlues('A', 'G♯');
    expect(b6.over.some(o => o.mark === 'blue' && o.chord.name === 'D7')).toBe(true);
    expect(b6.name).toMatch(/IV7/);
    expect(seven.role).toMatch(/V7’s own 3rd/);
    expect(markOf(0)).toBeDefined();
  });
});
