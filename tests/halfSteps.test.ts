import { describe, expect, it } from 'vitest';
import { readChord } from '../src/models/chordText';
import { halfSteps } from '../src/view/halfSteps';

const moves = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return halfSteps(r.chord).map(m => `${m.from}→${m.to} ${m.chord.name}`); };

describe('half-step moves', () => {
  it('G7: each moving note lands on a named chord', () => {
    const m = moves('G7');
    expect(m).toContain('F→F♯ Gmaj7');
    expect(m).toContain('G→G♯ G♯°7');
    expect(m).toContain('D→D♯ G+7');
  });
  it('a major triad gives P and L', () => {
    const m = moves('C');
    expect(m).toContain('E→E♭ Cm');      // P
    expect(m).toContain('C→B Em');       // L
  });
  it('Cmaj7: its 7th down makes C7, its root up Em6 (C♯ E G B)', () => {
    expect(moves('Cmaj7')).toContain('B→B♭ C7');
    expect(moves('Cmaj7')).toContain('C→C♯ Em6');
  });
  it('a sus4 resolves by a half step to its major and minor', () => {
    expect(moves('Csus4')).toContain('F→E C');
  });
  it('every move changes one note by a half step and keeps the size', async () => {
    const { pcOf } = await import('../src/models/note');
    for (const s of ['C7', 'Dm7', 'Bø7', 'C°7', 'Cmaj9', 'Csus2', 'C6', 'C+']) {
      const r = readChord(s); if (!r.ok) throw new Error(s);
      const a = new Set(r.chord.notes.map(pcOf));
      for (const m of halfSteps(r.chord)) {
        const b = new Set(m.chord.notes.map(pcOf));
        expect(b.size, `${s} ${m.from}→${m.to}`).toBe(a.size);
        expect([...a].filter(p => !b.has(p)), `${s} ${m.from}→${m.to}`).toEqual([pcOf(m.from)]);
        expect(((pcOf(m.to) - pcOf(m.from)) % 12 + 12) % 12).toBe(m.dir > 0 ? 1 : 11);
      }
    }
  });
  it('C°7 is symmetric: every note down a half step gives a dominant 7th', () => {
    expect(moves('C°7').filter(x => x.includes('→') && /7$/.test(x) && !/°7|ø7/.test(x)).length).toBeGreaterThanOrEqual(4);
  });
  it('sorts the moves: known ones named, the rest theoretical', () => {
    const use = (c: string) => { const r = readChord(c); if (!r.ok) throw new Error(c);
      return Object.fromEntries(halfSteps(r.chord).map(m => [m.chord.name, m.use ? m.use.name + (m.use.as ? ` (${m.use.as})` : '') : null])); };
    expect(use('G7')).toEqual({ 'G♯°7': 'Diminished 7th ↔ dominant 7th', G7sus4: 'Suspension', Gm7: 'Major ↔ minor', 'G+7': 'Altered 5th',
      'G7♭5': 'Altered 5th', Gmaj7: 'Major 7th ↔ dominant', G6: 'Line cliché' });
    const dm7 = use('Dm7');
    expect(dm7.F7).toBe('Line cliché (F6 → F7)');
    expect(dm7['Dø7']).toBe('Half-diminished ↔ minor 7th');
    expect(dm7.DmMaj7).toBe('Line cliché');
    expect(dm7['D♭+maj7']).toBeNull();
    expect(dm7['B♭add9']).toBeNull();
    expect(use('Cmaj7').C7).toBe('Major 7th ↔ dominant');
    expect(use('Cmaj7').Em6).toBeNull();
    expect(use('Csus4').C).toBe('Suspension');
  });
});

describe('THEORY-6: half- and fully diminished 7ths, in the right keys (the fresh read of RR2, RA7)', () => {
  // the 7th chord on a degree: stack the scale's 3rds; its quality from the frets above its root
  const seventh = (scale: number[], d: number) => {
    const at = (k: number) => ((scale[(d + k) % 7] - scale[d]) % 12 + 12) % 12;
    return [at(2), at(4), at(6)].join();
  };
  const MAJOR = [0, 2, 4, 5, 7, 9, 11], NATURAL = [0, 2, 3, 5, 7, 8, 10], HARMONIC = [0, 2, 3, 5, 7, 8, 11];
  it('ø7 (3, 6, 10) is vii of major and ii of minor; °7 (3, 6, 9) is vii of harmonic minor; natural minor’s vii is a major 7th chord', () => {
    expect(seventh(MAJOR, 6)).toBe('3,6,10');
    expect(seventh(NATURAL, 1)).toBe('3,6,10');
    expect(seventh(HARMONIC, 6)).toBe('3,6,9');
    expect(seventh(NATURAL, 6)).toBe('4,7,10');      // G7 in A minor: no diminished chord there
  });
  it('the row says so, and not "natural minor"', () => {
    const r = readChord('Bø7'); if (!r.ok) throw new Error(r.error);
    const row = halfSteps(r.chord).find(m => m.use?.name === 'Half- ↔ fully diminished');
    expect(row?.use?.about).toBe('The 7th moves: the half-diminished 7th is vii in a major key (ii in a minor one), the fully diminished 7th vii in harmonic minor.');
  });
});
