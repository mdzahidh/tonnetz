// The keys of a song, read from its chords (F286, COMP-11), and how a song holds them.
import { describe, expect, it } from 'vitest';
import { chordAt } from '../src/view/progressions';
import { keyRuns, keySpan, moveSong, put, readSong, remove, unkeyed, writeSong, type Slot } from '../src/view/song';
import { keysOf } from '../src/view/songKeys';
import { SONGS } from '../src/view/songs';

const row = (s: string) => readSong(s, 4), times = (s: string, n: number) => Array(n).fill(s).join('_'), read = (s: string) => keysOf(row(s))?.map(k => `${k.key}@${k.from}`).join(' ') ?? null;
describe('the keys of a song (F286, COMP-11)', () => {
  it('a change of key is found where the new key’s first chord stands', () => {
    expect(read(`${times('G_C_Em_D', 4)}_${times('Bb_Eb_Cm_F', 4)}`)).toBe('G@0 B♭@16');
    expect(read(`${times('C_Am_F_G', 4)}_${times('D_Bm_G_A', 4)}`)).toBe('C@0 D@16');
    expect(read(`${times('Am_Dm_E7_Am', 4)}_${times('A_D_E7_A', 4)}`)).toBe('Am@0 A@16');
    expect(read(`r_r_${times('G_Cadd9_Em7_Cadd9', 4)}_${times('Gm_Cm7_F_Bb', 2)}_D_D_${times('G_Cadd9_Em7_Cadd9', 2)}`)).toBe('G@0 Gm@18 G@26');
  });
  it('a borrowed chord, a secondary dominant or a chromatic line is no change of key', () => {
    for (const s of ['C_E7_Am_F', 'C_A7_D7_G7', 'C_F_Fm_C', 'G_B_C_Cm', 'C_Bb_F_C', 'Am_G_F_E7']) expect(keysOf(row(times(s, 4)))?.length ?? 1, s).toBe(1);
  });
  it('the songs of the library, four times round: the home known for nine in ten, a change of key found in none', () => {
    let right = 0; for (const s of SONGS) { const tonic = s.tonic ?? 'C', got = keysOf(Array(4).fill(0).flatMap(() => s.nums.split(' ').map((n): Slot => ({ name: chordAt(tonic, n).name, beats: 4 })))); expect(got?.length ?? 1, s.nums).toBe(1); if (got?.[0].key === tonic + (s.mode === 'minor' ? 'm' : '')) right++; }
    expect(right / SONGS.length).toBeGreaterThan(0.9);
  });
  it('where nothing stands out no key is named', () => { expect(keysOf([])).toBeNull(); expect(read('r_r')).toBeNull(); expect(read('C5_F#5_Eb5_A5')).toBeNull(); });
  it('a song holds its keys: in a link, moved to another key, and as chords go in and out', () => {
    const s = row('k.G_G_C_k.Gm_Gm_Cm.4.x35543_r'); expect(s.map(x => x.key)).toEqual(['G', 'G', 'Gm', 'Gm', 'Gm']); expect(writeSong(s, 4)).toBe('k.G_G_C_k.Gm_Gm_Cm.4.x35543_r'); expect(keyRuns(s).map(r => `${r.key} ${r.from}-${r.to}`)).toEqual(['G 0-1', 'Gm 2-4']);
    expect(moveSong(s, 'G', 'A').map(x => x.key)).toEqual(['A', 'A', 'Am', 'Am', 'Am']);
    expect(put({ slots: s, at: 1 }, [{ name: 'D7', beats: 4 }]).slots.map(x => x.key)).toEqual(['G', 'G', 'G', 'Gm', 'Gm', 'Gm']); expect(remove({ slots: s, at: 2 }).slots.map(x => x.key)).toEqual(['G', 'G', 'Gm', 'Gm']);
    const plain = { slots: row('C_F_G_C'), at: 0 }, two = keySpan(plain, 2, 3, 'G', 'C'); expect(two.slots.map(x => x.key)).toEqual(['C', 'C', 'G', 'G']); expect(keySpan(two, 2, 3, 'C', 'C').slots.some(x => x.key)).toBe(false); expect(unkeyed(two).slots).toEqual(plain.slots); expect(row('k.H_C').map(x => x.key)).toEqual([undefined]);
  });
});
