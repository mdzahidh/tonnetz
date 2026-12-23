// The user's own progression (DO-6, COMP-4): kept in an address, moved to another key, continued.
import { describe, expect, it } from 'vitest';
import { chordOf, type Level } from '../src/view/chordRead';
import { tonicName } from '../src/view/homeMap';
import { chordsOf, modeOf, progressionsOf } from '../src/view/progressions';
import { moveRowTo, nextFrom, readRow, ROW_MAX, writeRow } from '../src/view/row';
import { pcOf } from '../src/view/theory';
import { numeralFor, type Key } from '../src/view/transitions';

const KEYS: Key[] = [...Array(12).keys()].flatMap(r => (['', 'm'] as const).map((kind): Key => ({ tonic: tonicName(r, kind), kind })));
const names = (key: Key) => progressionsOf(modeOf(key), 'advanced').map(p => chordsOf(p, key.tonic).map(c => c.name));
const pcs = (n: string) => chordOf(n)!.notes.map(pcOf).sort((a, b) => a - b).join();

describe('the row (DO-6)', () => {
  it('every progression of the library, in every key, comes back from an address as it went in', () => {
    for (const k of KEYS) for (const r of names(k)) { const u = new URL('https://example.org/'); u.searchParams.set('row', writeRow(r)); expect(readRow(new URL(u.href).searchParams.get('row')!)).toEqual(r); }
    for (const n of ['G7/B', 'F♯m7', 'B♭maj7', 'Csus4', 'C7sus4', 'E7♯9', 'A♭6', 'Bø7', 'C+', 'D9', 'AmMaj7']) expect(readRow(writeRow([chordOf(n)!.name]))).toEqual([chordOf(n)!.name]);
  });
  it('what does not read is left out, and a row has an end', () => {
    expect(readRow('C_<b>_zz_G7_')).toEqual(['C', 'G7']); expect(readRow('')).toEqual([]); expect(readRow(Array(200).fill('C').join('_')).length).toBe(ROW_MAX);
  });
  it('moved to another key, every chord is the same distance on and keeps its numeral', () => {
    for (const a of KEYS) for (const b of KEYS) if (a.kind === b.kind) { const by = pcOf(b.tonic) - pcOf(a.tonic) + 12;
      for (const r of names(a).slice(0, 12)) moveRowTo(r, a.tonic, b.tonic).forEach((n, i) => { const at = `${r[i]} from ${a.tonic} to ${b.tonic}: ${n}`;
        expect(chordOf(n), at).toBeTruthy(); expect(pcs(n), at).toBe(chordOf(r[i])!.notes.map(x => (pcOf(x) + by) % 12).sort((x, y) => x - y).join()); expect(numeralFor(b, chordOf(n)!), at).toBe(numeralFor(a, chordOf(r[i])!)); }); }
    expect(moveRowTo(['C', 'Am7', 'G7/B', 'B♭'], 'C', 'E')).toEqual(['E', 'C♯m7', 'B7/D♯', 'D']);
  });
  it('what comes next is the chord’s own "Where it goes": G7 in C goes home first, at every level (COMP-4)', () => {
    for (const lv of ['beginner', 'intermediate', 'advanced'] as Level[]) expect(nextFrom('G7', { tonic: 'C', kind: '' }, lv)[0].name).toBe('C');
    for (const k of KEYS) for (const r of names(k).slice(0, 6)) for (const n of r) expect(nextFrom(n, k, 'intermediate').length, `${n} in ${k.tonic}${k.kind}`).toBeGreaterThan(0);
  });
});
