// No code keeps a copy of the theory (SAY-12, F343): the code is read, and every table, list or pattern of notes, degrees, numerals, chord types or half steps
// outside the models is either gone or on record with what it is for (audits/theory-in-code.json). One that has to be written out (the notes a sound plays) says which
// chord it is, and is held to the models here, so that it cannot go on saying the old thing when they change.
import { describe, expect, it } from 'vitest';
import { audited, copiesIn } from '../tools/process/theoryCopies.mjs';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { chordOf } from '../src/models/chordText';
import { plays, readGrip } from '../src/models/instrument';
import { halfStepsUp, pcOf } from '../src/models/note';

const what = (code: string) => copiesIn(code).map(c => c.what);
describe('no code keeps a copy of the theory (SAY-12)', () => {
  const { held, fresh, stale, loose } = audited();
  it('the reader knows a copy however it is written', () => {
    expect(what(`const t: number[] = [0, 4, 7, 10];`)).toEqual(['a list of half steps']); expect(what(`const q = ['maj7', 'm7', 'm7', 'maj7'];`)).toEqual(['a list of chord types']);
    expect(what(`const S = { '': [[2, 4], [4, 7]], m: [[2, 3], [4, 7]], '7': 1 } as const;`)).toEqual(['a table by chord type']); expect(what(`const k = [[0, 0, ''], [1, 2, 'm'], [2, 4, 'm']];`)).toEqual(['rows of steps']);
    expect(what(`const pc = { C: 0, D: 2, E: 4 };`)).toEqual(['a table by note']); expect(what(`'1 3 5 ♭7'.split(' ')`)).toEqual(['a string of degrees']); expect(what(`/^(7|9|13)$/.test(x)`)).toEqual(['a pattern of names']);
    expect(what(`const M = [['Dorian', 1], ['Lydian', 3], ['Ionian', 0]]; new Set(['C', 'D♭', 'D'])`)).toEqual(['rows by mode', 'a list of notes']);
    expect(what(`const a = [0, 1, 2, 3], b = ['left', 'right', 'up'], c = { x: 1, y: 2, z: 3 };`)).toEqual([]);
  });
  it('every place left is on record with what it is for, and no record is left of one that is gone', () => {
    expect(fresh.map(c => `${c.file}: ${c.what}: ${c.text.slice(0, 120)}`), 'ask the models (src/models) instead of keeping a copy; only what they cannot hold goes on record').toEqual([]);
    expect(loose.map(e => e.file), 'a reason is for one list: say which (“starts”), or that the file is a library').toEqual([]);
    expect(stale).toEqual([]); for (const c of held) expect(c.entry!.why.length, c.file).toBeGreaterThan(15);
  });
  it('inside the models too, a chord is one thing: its formula, and its symbol as it is read', () => {
    for (const t of CHORD_TYPES) { const c = chordOf('C' + t.sym)!; expect(c.formula, t.sym).toEqual(t.tones.map(x => x[0])); expect(c.notes.map(pcOf), t.sym).toEqual(t.tones.map(x => x[2])); expect(c.shape, t.sym).toEqual(t.tones.map(x => x[3])); }
  });
  it('what has to be written out is what the models say it is', () => {
    const wrong: string[] = []; let n = 0;
    const same = (pcs: number[], name: string, at: string) => { n++; const c = chordOf(name)!; if (!c || pcs.some(p => !c.notes.map(pcOf).includes(p))) wrong.push(`${at} is not ${name}`); };
    for (const c of held.filter(x => x.entry?.is)) {
      const is = c.entry!.is!, at = `${c.file}: ${c.text.slice(0, 60)}`;
      if (is === 'grips') for (const m of c.text.matchAll(/'?([A-G][♯♭]?[^\s:',]*)'?(?:: |, )'([x\d]{6})'/g)) { n++; if (!plays(readGrip(m[2])!, chordOf(m[1])!)) wrong.push(`${at}: ${m[2]} is not ${m[1]}`); }
      else if (is === 'pairs') for (const m of c.text.matchAll(/'?([A-G][♯♭]?(?:maj7|m7|ø7|7))'?(?:: \[|, '[^']*', )((?:'[^\]]*'))/g)) same(m[2].match(/[A-G][♯♭]?(?=\d)/g)!.map(pcOf), m[1], at);
      else if (/^\[\d/.test(c.text)) { const root = chordOf(is)!, low = root.bass ?? root.root; same((JSON.parse(c.text) as number[]).map(f => (pcOf(low) + f) % 12), is, at); }
      else same(c.text.match(/[A-G][♯♭]?/g)!.map(pcOf), is, at);
    }
    expect(wrong).toEqual([]); expect(n).toBeGreaterThan(45); expect(halfStepsUp('C', 'E')).toBe(4);
  });
});
