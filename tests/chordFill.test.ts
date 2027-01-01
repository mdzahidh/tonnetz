// @vitest-environment happy-dom
// The Composer's chords in the map's colors (F164, F173).
import { describe, expect, it } from 'vitest';
import { distances } from '../src/core/cd';
import { colourOf, DEFAULT_ENCODING } from '../src/core/colour';
import { chordOf } from '../src/models/chordText';
import { keyPcs, tonicName } from '../src/models/scales';
import { homeMap } from '../src/view/homeMap';
import { pcOf } from '../src/models/note';
import { chordFill, FN_FILL, MAJOR_FILL, MINOR_FILL, triFill } from '../src/view/mapView';

type Code = 'fn' | 'mm' | 'td' | 'vl';
const fillIn = (r: number, k: '' | 'm', color: Code) => { const m = homeMap(r, k), L = { color, home: [r, k] as [number, '' | 'm'] }, enc = { ...DEFAULT_ENCODING, colour_by: color === 'vl' ? 'vl' as const : 'td' as const };
  return { m, tri: (t: (typeof m.triangles)[number]) => triFill(t, L, enc), of: (n: string) => chordFill(chordOf(n)!, m, L, enc, keyPcs({ tonic: tonicName(r, k), kind: k })) }; };

describe('F164: a chord in the Composer wears its color on the map (DO-14)', () => {
  it('in every key and every color code, each triad has its triangle’s color; its 7th chord too by quality, its own by distance', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) for (const color of ['mm', 'td', 'vl'] as const) {
      const f = fillIn(r, k, color);
      for (const t of f.m.triangles.filter(x => !x.faded)) { const n = t.names[0]; if (!chordOf(n)) continue;
        expect(f.of(n), `${n} in ${tonicName(r, k)}${k}, ${color}`).toBe(f.tri(t)); 
          const own = distances(chordOf(tonicName(r, k) + k)!.notes.map(pcOf), chordOf(`${n}7`)!.notes.map(pcOf));      // (what the card of a move from home says)
          expect(f.of(`${n}7`), `${n}7 in ${tonicName(r, k)}${k}, ${color}`).toBe(color === 'mm' ? f.tri(t) : colourOf(own.vl, own.td12, { ...DEFAULT_ENCODING, colour_by: color })); }
    }
  });
  it('by distance every chord has a color, triad or not (F173), and G7 is not as near C as G is', () => {
    const { of } = fillIn(0, '', 'td');
    for (const n of ['B°', 'Bm7♭5', 'Gsus4', 'Caug', 'C5']) expect(of(n), n).not.toBe(null);
    expect(distances([0, 4, 7], [7, 11, 2, 5]).td12).toBeGreaterThan(distances([0, 4, 7], [7, 11, 2]).td12); expect(of('G7')).not.toBe(of('G'));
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
