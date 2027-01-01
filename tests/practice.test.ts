// C0 (PRAC1): what the chord panel lists as next and before, against what the notes do and what players play. The lists
// are read as the panel reads them (readIn), in all 24 keys at every level.
import { describe, expect, it } from 'vitest';
import { LEVELS, readIn } from '../src/view/chordRead';
import { chordOf } from '../src/models/chordText';
import { tonicName } from '../src/models/scales';
import { mod } from '../src/core/cd';
import { plainMove } from '../src/view/plainWords';
import { pcOf, spellUp } from '../src/models/note';

const KEYS = [...Array(12).keys()].flatMap(r => (['', 'm'] as const).map(kind => ({ tonic: tonicName(r, kind), kind })));
const id = (o: { name: string; root: string }) => `${pcOf(o.root)}${o.name.slice(o.root.length)}`;
const read = (name: string, key: (typeof KEYS)[number], lv: (typeof LEVELS)[number]) => readIn(chordOf(name)!, { key } as Parameters<typeof readIn>[1], lv);

describe('a dominant 7th and the chord a 5th below it, in every key (THEORY-10)', () => {
  it('leads into every major and minor triad, in all 24 keys at every level (G7 → C in A minor: F92)', () => {
    const bad: string[] = [];
    for (const key of KEYS) for (let f = 0; f < 12; f++) for (const q of ['', 'm']) for (const lv of LEVELS) {
      const x = chordOf(tonicName(f, q as '' | 'm') + q)!, want = `${mod(pcOf(x.root) + 7, 12)}7`;
      if (!read(x.name, key, lv).leads.some(m => id(m.other) === want)) bad.push(`${x.name} in ${key.tonic}${key.kind} (${lv})`);
    }
    expect(bad).toEqual([]);
  });
  it('goes there, major or minor, in all 24 keys from Intermediate; at Beginner it always goes somewhere', () => {
    const bad: string[] = [];
    for (const key of KEYS) for (let f = 0; f < 12; f++) for (const lv of LEVELS) {
      const x = chordOf(tonicName(f, '') + '7')!, goes = read(x.name, key, lv).goes, down = mod(pcOf(x.root) + 5, 12);
      if (lv === 'beginner' ? !goes.length : !goes.some(m => [`${down}`, `${down}m`].includes(id(m.other)))) bad.push(`${x.name} in ${key.tonic}${key.kind} (${lv}): ${goes.map(m => m.other.name)}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('the moves every player makes, both ways, in all 12 keys (PRAC1)', () => {
  // [letter steps, half steps, symbol] from the tonic
  type At = [number, number, string];
  const MOVES: Record<'' | 'm', [At, At][]> = {
    '': [[[3, 5, '7'], [0, 0, '7']], [[4, 7, '7'], [3, 5, '7']], [[4, 7, '7'], [0, 0, '7']], [[0, 0, '7'], [3, 5, '7']], [[0, 0, '7'], [4, 7, '7']], [[0, 0, ''], [0, 0, '7']], [[0, 0, '7'], [3, 5, '']]],
    m: [[[6, 10, '7'], [2, 3, '']], [[2, 3, '7'], [5, 8, '']], [[0, 0, 'm'], [0, 0, '7']], [[4, 7, '7'], [0, 0, '7']], [[0, 0, '7'], [3, 5, 'm']]],
  };
  it('the blues’ changes in 7ths, home turned dominant, ♭VII7 → ♭III, at every level', () => {
    const bad: string[] = [];
    for (const key of KEYS) for (const [f, t] of MOVES[key.kind]) for (const lv of LEVELS) {
      const [a, b] = [f, t].map(([s, h, q]) => chordOf(spellUp(key.tonic, s, h) + q)!);
      if (!read(a.name, key, lv).goes.some(m => id(m.other) === id(b))) bad.push(`${a.name} → ${b.name} not where ${a.name} goes, in ${key.tonic}${key.kind} (${lv})`);
      if (!read(b.name, key, lv).leads.some(m => id(m.other) === id(a))) bad.push(`${a.name} → ${b.name} not what leads to ${b.name}, in ${key.tonic}${key.kind} (${lv})`);
    }
    expect(bad).toEqual([]);
  });
  it('F7 goes to C before anywhere else in C, and to E in A minor; Dm7 to E7 in A minor', () => {
    const C = { tonic: 'C', kind: '' as const }, Am = { tonic: 'A', kind: 'm' as const };
    for (const lv of LEVELS) { expect(read('F7', C, lv).goes[0].other.name).toBe('C'); expect(read('F7', Am, lv).goes[0].other.name).toBe('E'); expect(read('Dm7', Am, lv).goes.slice(0, 3).map(m => m.other.name)).toContain('E7'); }
    expect(read('F7', C, 'beginner').goes.map(m => m.other.name)).not.toContain('Em');
  });
});

describe('the read of C0 (Fable, 2026-12-22)', () => {
  const C = { tonic: 'C', kind: '' as const }, Am = { tonic: 'A', kind: 'm' as const };
  const names = (l: { other: { name: string } }[]) => l.map(m => m.other.name);
  it('a dominant 7th with tensions, or over its own note, has its 7th’s moves: F9, C9, C13, C7/E in C', () => {
    for (const lv of LEVELS) { expect(names(read('F9', C, lv).goes)).toContain('C'); for (const n of ['C9', 'C13', 'C7/E']) expect(names(read(n, C, lv).leads)).toEqual(expect.arrayContaining(['G7', 'F7'])); }
  });
  it('the key’s own ways in stay on a level’s short list: F → C and F → G7 at Beginner, B♭ → C at Intermediate', () => {
    expect(names(read('C', C, 'beginner').leads).slice(0, 3)).toEqual(['G7', 'G', 'F']); expect(names(read('G7', C, 'beginner').leads).slice(0, 3)).toEqual(['Dm', 'F', 'C']);
    expect(names(read('C', C, 'intermediate').leads)).toContain('B♭');
  });
  it('one move has one name from both ends: Gm7 → C7 in C, Em7♭5 → A7 in A minor; no row says F → C7 → F', () => {
    for (const [a, b, k] of [['Gm7', 'C7', C], ['Em7♭5', 'A7', Am]] as const) {
      const out = read(a, k, 'intermediate').goes.find(m => m.other.name === b)!, into = read(b, k, 'intermediate').leads.find(m => m.other.name === a)!;
      expect(out.term).toBe(into.term); expect(out.why).toBe(into.why); }
    expect(names(read('C7', Am, 'intermediate').leads)).not.toContain('F');
  });
  it('Beginner: whose pull chord it is, however far from the key', () =>
    expect(plainMove('Dominant 7th', false, { dir: 'out', from: 'F♯7', to: 'B', fromNotes: ['F♯', 'A♯', 'C♯', 'E'], toNotes: ['B', 'D♯', 'F♯'], tonic: 'C' })).toBe('F♯7 is B’s own pull chord'));
});

describe('a sentence is true of its two chords (SAY-3, PRAC1)', () => {
  it('"the same seven notes", "share two notes" and the relative major’s IV–I are said only where they hold', () => {
    const bad: string[] = [];
    for (const key of KEYS.filter((_, i) => i % 5 === 0 || i === 1 || i === 19)) { const own = new Set((key.kind ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => mod(pcOf(key.tonic) + x, 12)));
      for (let f = 0; f < 12; f++) for (const q of ['', 'm', '7', 'm7', 'maj7', '6', 'm7♭5']) {
        const c = chordOf(tonicName(f, /^m(?!aj)/.test(q) ? 'm' : '') + q)!, r = read(c.name, key, 'intermediate');
        for (const m of [...r.goes, ...r.leads]) { const why = m.why ?? '', both = [...c.notes, ...m.other.notes].map(pcOf), n = m.other.notes.filter(x => c.notes.some(y => pcOf(x) === pcOf(y))).length;
          if (/same seven notes|of the relative major/.test(why) && both.some(p => !own.has(p))) bad.push(`${c.name}, ${m.other.name} in ${key.tonic}${key.kind}: ${why}`);
          const up = why.match(/3rd rises a half step to ([A-G][♯♭𝄪𝄫]*)/);   // (D7 → G7: its F♯ falls to F)
          if (up && !m.moves.some(v => v.frets === 1 && pcOf(v.to) === pcOf(up[1]))) bad.push(`${c.name}, ${m.other.name} in ${key.tonic}${key.kind}: ${why}`);
          if (/shares? two notes/.test(why) && n !== 2) bad.push(`${c.name}, ${m.other.name} share ${n}: ${why}`);
        } } }
    expect(bad).toEqual([]);
  });
});
