// A chord built note by note, given a bass, set beside another (src/view/chordBuild.ts): F126, F129, F130.
import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordOn } from '../src/models/chordTypes';
import { fromBass, inversionOf, moveBetween, readNotes, rootLine, sameNotes, toggleNote, withBass } from '../src/view/chordBuild';
import { readChord, type TypedChord } from '../src/models/chordText';
import { pcOf } from '../src/models/note';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const build = (...ns: string[]) => ns.reduce((a, n) => toggleNote(a, n), [] as string[]);

describe('a chord built note by note (F129)', () => {
  it('each click puts one note in or takes it out, and the notes are named as a chord from the bottom', () => {
    const name = (...ns: string[]) => readNotes(build(...ns))!.name;
    expect(name('C', 'E', 'G')).toBe('C'); expect(name('C', 'E', 'G', 'A')).toBe('C6'); expect(name('A', 'C', 'E', 'G')).toBe('Am7');
    expect(name('E', 'G', 'C')).toBe('C/E'); expect(build('C', 'E', 'G', 'E')).toEqual(['C', 'G']);
  });
  it('a note takes the one of its two names that spells a chord', () => {
    expect(toggleNote(['C', 'G'], 'D♯', 'E♭')).toEqual(['C', 'G', 'E♭']);
    expect(toggleNote(['B', 'F♯'], 'E♭', 'D♯')).toEqual(['B', 'F♯', 'D♯']);
  });
  it('a chord on its root is preferred to another over a bass', () => {
    expect(toggleNote(['A', 'C', 'E♭'], 'F♯', 'G♭')).toEqual(['A', 'C', 'E♭', 'G♭']);
  });
  it('whatever notes are clicked, the chord read holds exactly them, and its name reads back as the same notes', () => {
    const ns = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], pcs = (a: string[]) => [...new Set(a.map(pcOf))].sort((x, y) => x - y).join();
    for (let m = 1; m < 4096; m++) { const set = ns.filter((_, i) => m >> i & 1); if (set.length < 2 || set.length > 5) continue;
      const c = readNotes(set); if (!c) continue;
      expect(pcs(c.notes), set.join(' ')).toBe(pcs(set));
      expect(pcs(read(c.name).notes), `${set.join(' ')} as ${c.name}`).toBe(pcs(set)); expect(pcOf(fromBass(c)[0]), c.name).toBe(pcOf(set[0])); }
  });
});

describe('the bass (F130)', () => {
  it('any note of the chord can be the bass, and the root gives the plain chord back', () => {
    expect(withBass(read('C'), 'E')).toBe('C/E'); expect(withBass(read('C/E'), 'G')).toBe('C/G'); expect(withBass(read('C/E'), 'C')).toBe('C');
    for (const t of CHORD_TYPES) for (const r of ['C', 'F♯', 'B♭']) { const c = chordOn(r, t); if (c.notes.length > 5) continue;
      for (const n of c.notes) { const o = read(withBass(read(c.name), n)); expect(o.notes.map(pcOf).sort().join(), o.name).toBe(c.notes.map(pcOf).sort().join()); expect(pcOf(o.bass ?? o.root), o.name).toBe(pcOf(n)); } }
  });
  it('is called by its standard name in chords of stacked 3rds, and by none in the others', () => {
    expect(['C', 'C/E', 'C/G', 'G7/F', 'Bdim/D', 'Cmaj7/B'].map(x => inversionOf(read(x)))).toEqual(['root position', '1st inversion', '2nd inversion', '3rd inversion', '1st inversion', '3rd inversion']);
    expect(['C6', 'Csus4', 'Cadd9'].map(x => inversionOf(read(x)))).toEqual(['', '', '']);
  });
  it('the same notes under another name keep every letter and the bass', () => {
    expect(sameNotes(read('C6'))).toEqual(['Am7/C']); expect(sameNotes(read('Am7'))).toEqual(['C6/A']); expect(sameNotes(read('Bm7b5'))).toEqual(['Dm6/B']);
    expect(sameNotes(read('C'))).toEqual([]); expect(sameNotes(read('G7'))).toEqual([]);
  });
});

describe('from any chord to any other (F126)', () => {
  const C = { tonic: 'C', kind: '' } as const;
  it('says how the root goes, and gives numerals only where both chords have one', () => {
    expect(rootLine(read('G7'), read('C'), C, 'intermediate')).toBe('V7 → I · The root goes up a 4th, or down a 5th.');
    expect(rootLine(read('Am'), read('F#m7'), C, 'intermediate')).toBe('The root goes down a minor 3rd.');
    expect(rootLine(read('C'), read('F#'), C, 'intermediate')).toContain('moves by a tritone');
    expect(rootLine(read('Am'), read('F#m7'), C, 'beginner')).toBe('The root moves 3 frets down.'); expect(rootLine(read('C'), read('Db'), C, 'beginner')).toBe('The root moves 1 fret up.');
    expect(rootLine(read('C'), read('C7'), C, 'beginner')).toBe('The root stays.');
  });
  it('its numerals count from the major scale in every key: a flat only where the root is lower than that degree', () => {
    const DEG: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 }; let seen = 0;
    for (const tonic of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const kind of ['', 'm'] as const)
      for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const q of ['', 'm', '7']) {
        if (r === tonic) continue;
        const m = rootLine(read(tonic + kind), read(r + q), { tonic, kind }, 'intermediate').match(/→ ([♭♯]?)([IViv]+)/); if (!m) continue;
        seen++; expect((DEG[m[2].toUpperCase()] + (m[1] === '♭' ? -1 : m[1] ? 1 : 0) + 12) % 12, `${r}${q} in ${tonic}${kind}: ${m[0]}`).toBe((pcOf(r) - pcOf(tonic) + 12) % 12);
      }
    expect(seen).toBeGreaterThan(300);
    expect(rootLine(read('Am'), read('E7'), C, 'intermediate')).toMatch(/^vi → III7 /);
  });
  it('its notes are those of the two chords, in the direction it is played', () => {
    const o = moveBetween(read('Am'), read('F#m7'), 'out'), i = moveBetween(read('Am'), read('F#m7'), 'in');
    expect([o.name, o.held.map(String).sort().join(' '), i.name]).toEqual(['F♯m7', 'A E', 'F♯m7']); expect(o.moves.length).toBeGreaterThan(0);
  });
});
