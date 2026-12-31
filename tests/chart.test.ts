// The song as a chord chart (F315, DO-39): what stands in each bar, and that nothing on the timeline is left out or moved.
import { describe, expect, it } from 'vitest';
import { chartOf, type ChartBar } from '../src/view/chart';
import { lengthOf, readSong } from '../src/view/song';
import type { Feel } from '../src/view/timed';

const feel = (meter = 4): Feel => ({ meter, strum: 'usual', flat: false, shuffle: false }), chart = (row: string, meter = 4) => chartOf(readSong(row, meter), feel(meter));
const bar = (b: ChartBar) => `${b.open ? '|:' : ''}${b.meter ? `(${b.meter})` : ''}${b.key ? `[${b.key}]` : ''}${b.marks.map(m => (m.count ? `${m.count.replace(' ', '')}:` : '') + (m.kind === 'chord' ? m.name : m.kind === 'rest' ? '-' : '/')).join(' ')}${b.times > 1 ? `:|${b.times}` : ''}`, said = (row: string, meter = 4) => chart(row, meter).rows.map(r => r.map(bar).join(' | ')).join(' || ');
describe('a chord chart (F315, DO-39)', () => {
  it('a bar of one chord, or of chords that share it evenly, is their names; any other shows the beats between', () => {
    expect(said('C_Am.2_F.2_G7.3_C.1')).toBe('(4)C | Am F | G7 / / C'); expect(said('C.2_F.1_G.1')).toBe('(4)C / F G'); expect(said('C_F.2_G.1', 3)).toBe('(3)C | F / G');
  });
  it('a chord held on into a bar is held there, not struck: slashes, never the sign for a bar repeated', () => { expect(said('C.8_G.6_F.2')).toBe('(4)C | / / / / | G | / / F /'); });
  it('a chord that comes in between two beats says where', () => { expect(said('C.3h_F.4h')).toBe('(4)C / / / 4&:F | / / / /'); });
  it('rests, and the end of the song inside a bar', () => { expect(said('C.2_r.2_G')).toBe('(4)C - | G'); expect(said('r_C.1')).toBe('(4)- | C - - -'); });
  it('repeats, a meter that changes and keys stand where they are', () => { expect(said('x3_C_G_end_Am')).toBe('|:(4)C | G:|3 | Am'); expect(said('C_m.2_D.2_m_Em')).toBe('(4)C | (2)D | (4)Em'); expect(said('k.G_G_k.Bb_Bb_F')).toBe('(4)G | [B♭]B♭ | F'); });
  it('four bars to a row, a repeat not cut in two; fewer where they are crowded', () => {
    expect(chart('C_F_G_Am_C_F').rows.map(r => r.length)).toEqual([4, 2]); expect(chart('C_F_x2_G_Am_C_end_F').rows.map(r => r.length)).toEqual([2, 4]); const c = chart(Array(4).fill('F#m7b5.1_B7b9.1_Emaj7#11.1_C#m9.1').join('_')); expect(c.per).toBe(2); expect(c.rows.map(r => r.length)).toEqual([2, 2]);
  });
  it('the shapes it is played in, each once, in the order they come', () => { const c = chart('G.4.320033_C_G.4.320033_G.4.355433_r_C'); expect(c.shapes.map(s => `${s.name} ${s.grip.map(f => f ?? 'x').join('')}`)).toEqual(['G 320033', 'C x32010', 'G 355433']); });
  it('whatever the song: every chord struck stands on its beat, once, and every bar is full', () => {
    let seed = 5; const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
    for (let k = 0; k < 400; k++) { const meter = 2 + rnd(7), slots = readSong(Array.from({ length: 1 + rnd(14) }, () => `${rnd(9) ? '' : `m.${2 + rnd(6)}_`}${rnd(7) ? ['C', 'Am7', 'F#m7b5', 'G7'][rnd(4)] : 'r'}.${rnd(7)}${rnd(4) ? '' : 'h'}`).join('_'), meter); if (!slots.length) continue;
      const c = chartOf(slots, feel(meter)), found: string[] = []; let at = 0; for (const b of c.rows.flat()) { for (const m of b.marks) if (m.kind === 'chord') found.push(`${m.name}@${at + m.at}`); const full = b.marks.reduce((n, m) => n + m.len, 0); expect(b.marks[0].at).toBe(0); at += full; }
      let t = 0; const want = slots.flatMap(s => { const a = t; t += s.beats; return s.name ? [`${s.name}@${a}`] : []; }); expect(found).toEqual(want); expect(at).toBeGreaterThanOrEqual(lengthOf(slots)); }
  });
});
