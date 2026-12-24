// @vitest-environment happy-dom
// The Composer's chords in the map's colors (F164).
import { describe, expect, it } from 'vitest';
import { DEFAULT_ENCODING } from '../src/core/colour';
import { chordOf, keyPcs } from '../src/view/chordRead';
import { homeMap, tonicName } from '../src/view/homeMap';
import { chordFill, FN_FILL, MAJOR_FILL, MINOR_FILL, triFill } from '../src/view/mapView';

type Code = 'fn' | 'mm' | 'td' | 'vl';
const fillIn = (r: number, k: '' | 'm', color: Code) => { const m = homeMap(r, k), L = { color, home: [r, k] as [number, '' | 'm'] }, enc = { ...DEFAULT_ENCODING, colour_by: color === 'vl' ? 'vl' as const : 'td' as const };
  return { m, tri: (t: (typeof m.triangles)[number]) => triFill(t, L, enc), of: (n: string) => chordFill(chordOf(n)!, m, L, enc, keyPcs({ tonic: tonicName(r, k), kind: k })) }; };

describe('F164: a chord in the Composer wears its color on the map (DO-14)', () => {
  it('in every key and every color code, each triad and its 7th chord have the triangle’s color', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) for (const color of ['mm', 'td', 'vl'] as const) {
      const f = fillIn(r, k, color);
      for (const t of f.m.triangles.filter(x => !x.faded)) { const n = t.names[0]; if (!chordOf(n)) continue;
        expect(f.of(n), `${n} in ${tonicName(r, k)}${k}, ${color}`).toBe(f.tri(t)); expect(f.of(`${n}7`)).toBe(f.tri(t)); }
    }
  });
  it('major and minor; none where there is no major or minor triad', () => {
    const { of } = fillIn(0, '', 'mm');
    for (const n of ['C', 'G7', 'Fmaj7', 'E♭9']) expect(of(n), n).toBe(MAJOR_FILL);
    for (const n of ['Am', 'Dm7', 'Em9']) expect(of(n), n).toBe(MINOR_FILL);
    for (const n of ['B°', 'Bm7♭5', 'Gsus4', 'Caug', 'C5']) expect(of(n), n).toBe(null);
  });
  it('by function: the key’s own chords, their 7ths with them; a chord with a note from outside the key has none', () => {
    const { of } = fillIn(0, '', 'fn');
    for (const n of ['C', 'Cmaj7', 'Am7']) expect(of(n), n).toBe(FN_FILL.tonic);
    for (const n of ['F', 'Dm7']) expect(of(n), n).toBe(FN_FILL.subdominant);
    for (const n of ['G', 'G7']) expect(of(n), n).toBe(FN_FILL.dominant);
    for (const n of ['C7', 'D7', 'E7', 'Fm', 'F7', 'B♭']) expect(of(n), n).toBe(null);
    const a = fillIn(9, 'm', 'fn'); expect(a.of('E7')).toBe(FN_FILL.dominant); expect(a.of('G')).toBe(FN_FILL.softer); expect(a.of('Am')).toBe(FN_FILL.tonic); expect(a.of('A7')).toBe(null);
  });
});
