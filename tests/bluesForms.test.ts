// The 12-bar forms (F213, BLUES-6): twelve bars each, in every root, the first as the Blues view draws it.
import { describe, expect, it } from 'vitest';
import { FORMS, formChords } from '../src/view/bluesForms';
import { blues } from '../src/models/blues';

const ROOTS = ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭'], named = (id: string, r: string) => formChords(FORMS.find(f => f.id === id)!, r).map(x => x.c.name).join(' ');
describe('the 12-bar forms (F213, BLUES-6)', () => {
  it('each fills twelve bars in every root, and the first is the form drawn', () => {
    for (const r of ROOTS) for (const f of FORMS) { const xs = formChords(f, r); expect(f.bars).toHaveLength(12); expect(xs.reduce((s, x) => s + x.part, 0)).toBeCloseTo(12); expect(new Set(xs.map(x => x.bar)).size).toBe(12); if (f.id === 'basic') expect(xs.map(x => x.c.name)).toEqual(blues(r).form.map(x => x.name)); }
  });
  it('are the chords players know them by', () => {
    expect(named('quick', 'A')).toBe('A7 D7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7');
    expect(named('minor', 'A')).toBe('Am7 Am7 Am7 Am7 Dm7 Dm7 Am7 Am7 F7 E7 Am7 E7');
    expect(named('jazz', 'B♭')).toBe('B♭7 E♭7 B♭7 B♭7 E♭7 E°7 B♭7 G7 Cm7 F7 B♭7 G7 Cm7 F7');
    // (V2M3: VI7 is the dominant of ii, so it is spelled a 5th above it)
    for (const [r, vi] of [['F♯', 'D♯7 G♯m7'], ['C♯', 'A♯7 D♯m7']]) { expect(named('jazz', r)).toContain(vi); expect(named('jazz', r)).not.toContain('♭'); }
  });
});
