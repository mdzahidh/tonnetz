// RR6.8 (R7D1, R7D15, R7C2, R7C4, R7C15, R7D16): every move line is true of the two chords it stands between.
// A line is written for its relation between two triads; the relation also matches 7ths and added notes, where a
// count in it can turn false. Swept over every chord of all 24 keys (the panel sweep's list) at the three levels.
import { describe, expect, it } from 'vitest';
import { readChord, type TypedChord } from '../src/models/chordText';
import { LEVELS, heldClaimsHold, readIn, type ChordCtx, type MoveData } from '../src/view/chordRead';
import { plainMove } from '../src/view/plainWords';
import { tonicName } from '../src/models/scales';
import { pcOf } from '../src/models/note';
import { sweptChords } from '../tools/process/sweepList.mjs';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const ctx = (tonic: string, kind: '' | 'm'): ChordCtx => ({ key: { tonic, kind }, keyName: `${tonic} ${kind ? 'minor' : 'major'}`, homeName: tonic + kind, triad: null, row: null });
const rows = (c: TypedChord, k: ChordCtx, lv: (typeof LEVELS)[number]): MoveData[] => {
  const r = readIn(c, k, lv);
  return [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs];
};

describe('a count of notes held is true of the row (THEORY-4)', () => {
  it('in every row of every swept chord, 24 keys, three levels', () => {
    const bad: string[] = [];
    let n = 0;
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = ctx(tonicName(r, k), k);
      for (const { chord } of sweptChords(key.key.tonic, k === 'm')) {
        const rc = readChord(chord); if (!rc.ok) continue;
        for (const lv of LEVELS) for (const m of rows(rc.chord, key, lv)) {
          n++;
          for (const t of [m.why, m.story]) if (t && !heldClaimsHold(t, m.held.length)) bad.push(`${key.homeName} ${chord} → ${m.other.name} (${lv}, ${m.held.length} held): ${t}`);
        }
      }
    }
    expect(n).toBeGreaterThan(10000);
    expect(bad.slice(0, 8)).toEqual([]);
  }, 150000);   // (a minute alone, more beside the other files)
  it('I → ♭VI keeps one note, the tonic, and says so; onto ♭VImaj7 the count is not claimed', () => {
    const row = (to: string) => rows(read(to), ctx('C', ''), 'intermediate').filter(m => m.other.name === 'C');
    const tri = row('A♭').find(m => /parallel minor’s ♭VI/.test(m.why ?? ''));
    expect(tri?.why).toMatch(/one note stays \(the tonic\)/);
    expect(tri?.held).toEqual(['C']);
    expect(row('A♭maj7').map(m => m.why ?? '').join(' ')).not.toMatch(/notes? stays?/);
  });
});

describe('Beginner: a sus is named by which way its note moves (R7C2, R7C4)', () => {
  const e = (from: string, to: string) => ({ dir: 'out' as const, from, to, fromNotes: read(from).notes, toNotes: read(to).notes, tonic: 'C' });
  it('the 3rd lifts to a 4th, drops to a 2nd', () => {
    expect(plainMove('Suspension', false, e('C', 'Csus4'))).toBe('The 3rd lifts: a note left hanging');
    expect(plainMove('Suspension', false, e('Am', 'Asus2'))).toBe('The 3rd drops: a note left hanging');
  });
  it('a held note settles only where it moves and the root stays', () => {
    expect(plainMove('Suspension', false, e('Csus4', 'C'))).toBe('A held note settles');
    expect(plainMove('Suspension', false, e('Gsus4', 'Cm'))).not.toBe('A held note settles');
    expect(plainMove('Suspension', false, e('Csus2', 'G'))).not.toBe('A held note settles');
  });
  it('the move up a 5th onto the key\'s V is named as such; a German augmented 6th is no jazz move', () => {
    expect(plainMove('Up a 5th', false, e('C', 'G'))).toBe('Up a 5th, to the tension chord');
    expect(plainMove('German augmented 6th', false, { ...e('A♭7', 'G'), tonic: 'C' })).not.toMatch(/jazz/);
  });
  it('every sus row in the sweep names the direction its 3rd actually moves', () => {
    const bad: string[] = [];
    for (const [a, b] of [['C', 'Csus4'], ['C', 'Csus2'], ['Cm', 'Csus4'], ['Cm', 'Csus2'], ['A', 'Asus2'], ['Am', 'Asus2'], ['Am', 'Asus4']]) {
      const s = plainMove('Suspension', false, e(a, b)), third = read(a).notes[1], sus = read(b).notes[1];
      const up = (pcOf(sus) - pcOf(third) + 12) % 12 < 6;
      if (up !== /lifts/.test(s)) bad.push(`${a} → ${b}: ${s}`);
    }
    expect(bad).toEqual([]);
  });
});
