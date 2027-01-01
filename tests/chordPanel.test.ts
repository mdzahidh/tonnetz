import { describe, expect, it } from 'vitest';
import { readChord } from '../src/models/chordText';
import { numeralFor, ofNumeral } from '../src/models/numerals';

const C = { tonic: 'C', kind: '' as const }, Am = { tonic: 'A', kind: 'm' as const };
const num = (k: typeof C | typeof Am, n: string) => { const r = readChord(n); if (!r.ok) throw new Error(n); return numeralFor(k, r.chord); };

describe('numerals in the home key, for any chord', () => {
  it('the six move qualities as the move tables write them', () => {
    expect(num(C, 'G7')).toBe('V7');
    expect(num(C, 'Dm7')).toBe('ii7');
    expect(num(C, 'B°')).toBe('vii°');
    expect(num(Am, 'G♯°7')).toBe('vii°7');
  });
  it('any other chord: the core triad’s numeral, then the rest of its symbol', () => {
    expect(num(C, 'Fmaj7')).toBe('IVmaj7');
    expect(num(C, 'Gsus4')).toBe('Vsus4');
    expect(num(C, 'G9')).toBe('V9');
    expect(num(Am, 'Bø7')).toBe('iiø7');
    expect(num(C, 'Am6')).toBe('vi6');
    expect(num(C, 'A♭maj7')).toBe('♭VImaj7');
  });
});

describe('ofNumeral: applied numerals by level', () => {
  it('spells the slash out below Advanced and keeps it at Advanced', () => {
    expect(ofNumeral('V7/V → V', false)).toBe('V7 of V → V');
    expect(ofNumeral('subV7/ii → ii', false)).toBe('subV7 of ii → ii');
    expect(ofNumeral('(D → G, V/VII → VII)', false)).toBe('(D → G, V of VII → VII)');
    expect(ofNumeral('V7/V → V', true)).toBe('V7/V → V');
    expect(ofNumeral('ii → V', false)).toBe('ii → V');
  });
});

describe('numerals of chords with no type of their own', () => {
  it('keep their case and their symbol', async () => {
    const { readChord } = await import('../src/models/chordText');
    const { numeralFor, ofNumeral } = await import('../src/models/numerals');
    const C = { tonic: 'C', kind: '' as const };
    const n = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return numeralFor(C, r.chord); };
    expect(['Dm11', 'CmMaj7', 'G7sus4', 'G7♯9', 'C6/9'].map(n)).toEqual(['ii11', 'i(maj7)', 'V7sus4', 'V7♯9', 'I6/9']);
    expect(ofNumeral('I6/9 → V7/V', false)).toBe('I6/9 → V7 of V');
  });
});
