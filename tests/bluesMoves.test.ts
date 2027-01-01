import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bluesMoves } from '../src/models/bluesMoves';
import { blues, practiceMoves } from '../src/models/blues';
import { pcOf } from '../src/models/note';

// the guide tones (3 and ♭7) of each change in the 12-bar form, in A: computed from the chords, checked by hand
describe('the blues moves', () => {
  const { moves, subs } = bluesMoves('A');
  const get = (f: string, t: string) => moves.find(m => m.from.name === f && m.to.name === t)!;
  const line = (f: string, t: string) => get(f, t).voices.map(v => `${v.from}${v.frets > 0 ? '+' : ''}${v.frets}${v.to}`).sort().join(' ');
  it('names the five changes the form makes, at their bars', () => {
    expect(moves.map(m => `${m.from.name}>${m.to.name}:${m.bars.map(b => b.join('-')).join(',')}`)).toEqual(
      ['A7>D7:4-5', 'D7>A7:6-7,10-11', 'A7>E7:8-9,11-12', 'E7>D7:9-10', 'E7>A7:12-1']);
  });
  it('moves the guide tones by half steps, V → IV by whole steps', () => {
    expect(line('A7', 'D7')).toBe('C♯-1C G-1F♯');
    expect(line('D7', 'A7')).toBe('C+1C♯ F♯+1G');
    expect(line('A7', 'E7')).toBe('C♯+1D G+1G♯');
    expect(line('E7', 'D7')).toBe('D-2C G♯-2F♯');
    expect(line('E7', 'A7')).toBe('D-1C♯ G♯-1G');   // RR2A1: onto A7's own guide tones, 3 ↔ ♭7, as in A7 → D7
  });
  it('RR2A1: in all 12 roots every change lands on the next chord’s guide tones (its 3 and ♭7), never on its root', () => {
    for (const r of ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭']) for (const m of bluesMoves(r).moves) {
      const guideTones = [m.to.tones[1], m.to.tones[3]].map(pcOf).sort();
      expect(m.voices.map(v => pcOf(v.to)).sort(), `${r}: ${m.from.name} → ${m.to.name}`).toEqual(guideTones);
    }
  });
  it('RR2A1: the article’s table gives the same guide tones as the app, row by row', () => {
    const table = readFileSync('src/kb/bluesMoves.md', 'utf8');
    for (const m of moves) {
      const row = table.split('\n').find(l => l.startsWith(`| ${m.from.name} → ${m.to.name} |`))!;
      const cells = row.split('|')[3].split(',').map(x => x.trim().replace(/ → /, '>')).sort();
      expect(cells, `${m.from.name} → ${m.to.name}`).toEqual(m.voices.map(v => `${v.from}>${v.to}`).sort());
    }
  });
  it('keeps the shared notes', () => {
    expect(get('A7', 'D7').held).toEqual(['A']);
    expect(get('E7', 'D7').held).toEqual(['D']);
  });
  it('spells the substitutes from the root', () => {
    expect(subs.map(s => s.chord)).toEqual(['B♭7', 'D♯°7', 'Em7 → A7', 'F7', 'Bm7']);
  });
});

// RR5.2 (B8): at Beginner each change is said as what it is in the 12 bars, in words the level has
describe('the blues moves in a beginner’s words (B8)', () => {
  const JARGON: string[] = JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words;
  const hard = new RegExp(`\\b(${[...JARGON, 'guide tone', 'retrogression', 'leading tone', 'cadence', 'resolution', 'dominant 7th of'].join('|')})`, 'i');
  const ROOTS = ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭'];
  it('in all 12 roots: five plain lines, none with a term a Beginner has not met', () => {
    for (const r of ROOTS) {
      const { moves } = bluesMoves(r);
      expect(moves.map(m => m.plain.term)).toEqual(['to the IV: the first change', 'back home', 'up to the V', 'down to the IV', 'home from the V']);
      for (const m of moves) { expect(`${m.plain.term}. ${m.plain.why}`, `${r} ${m.from.name} → ${m.to.name}`).not.toMatch(hard); expect(m.plain.why).toMatch(new RegExp(`${m.from.name}|${m.to.name}`)); }
    }
  });
  it('each plain line is true of the form: I → IV is the first change, IV → I raises two notes a fret each, I → V opens the last line and ends the form, V → I restarts it', () => {
    for (const r of ROOTS) {
      const { moves } = bluesMoves(r), [toIV, home, toV, down, res] = moves;
      expect(Math.min(...moves.flatMap(m => m.bars.map(b => b[0]).filter(x => x < 12)))).toBe(toIV.bars[0][0]);   // the first change of the 12 bars
      expect(home.voices.map(v => v.frets)).toEqual([1, 1]);
      expect(toV.bars).toEqual([[8, 9], [11, 12]]);            // bar 9 opens the third line; bar 12 is the turnaround
      expect(down.bars).toEqual([[9, 10]]);
      expect(res.bars).toEqual([[12, 1]]);                     // the V of bar 12 sets up the next 12 bars
    }
  });
  it('the first three lead moves over each chord, as Beginner reads them, carry none of those terms either', () => {
    for (const r of ROOTS) for (const c of blues(r).chords) for (const m of practiceMoves(r, c).slice(0, 3))
      expect(m.why.split(' | ')[0], `${r} ${c.name}`).not.toMatch(hard);
  });
});
