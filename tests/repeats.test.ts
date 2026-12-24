// Passages repeated in the Composer (F162, DO-18): the timeline, its address, and what is heard.
import { describe, expect, it } from 'vitest';
import { schedule } from '../src/view/play';
import { clear, heardAt, lengthOf, moveInto, moveSong, moveTo, passAt, passes, playedLength, put, putAt, readSong, remove, repeatAt, repeatBar, repeatSpan, repeatTimes, setLength, writeSong, type Song } from '../src/view/song';

const song = (text: string, at = 0, meter = 4): Song => ({ slots: readSong(text, meter), at }), out = (s: Song) => writeSong(s.slots, 4), heard = (s: Song) => passes(s.slots).map(p => s.slots[p.i].name ?? 'r').join(' ');
describe('a passage repeated (F162, DO-18)', () => {
  it('is kept in an address, two side by side stay two, and what does not read is left out', () => {
    for (const x of ['x2_C_G_end_Am', 'C_x4_Am.2_F.2.133211_end', 'x2_C_end_x2_G_end', 'x3_r_C_end']) expect(out(song(x))).toBe(x);
    expect(out(song('x1_C_end_G'))).toBe('C_G'); expect(out(song('x99_C_end'))).toBe('C'); expect(out(song('x2_C_G'))).toBe('x2_C_G_end'); expect(out(song('end_C_x3'))).toBe('C');
  });
  it('is played its number of times and then left; the time counts every round', () => {
    const s = song('Dm_x3_C.2_G.2_end_F'); expect(heard(s)).toBe('Dm C G C G C G F'); expect(playedLength(s.slots)).toBe(20); expect(lengthOf(s.slots)).toBe(12);
    const ps = passes(s.slots), p = passAt(ps, 9.5); expect([p.i, p.at, p.start, p.round]).toEqual([1, 8, 4, 2]); expect(passAt(ps, 99).i).toBe(3);
    expect([0, 4, 7, 8, 12].map(b => heardAt(s.slots, b))).toEqual([0, 4, 7, 16, 20]); expect(heardAt([], 3)).toBe(0);
  });
  it('the metronome counts the bars as they are written, though a repeat turns back in the middle of one', () => {
    const s = song('x2_C.3_end_G.1'), plan = schedule(passes(s.slots).map(p => ({ notes: null, beats: s.slots[p.i].beats, start: p.start })), 0, 4);
    expect(plan.clicks.filter(c => c.first).map(c => c.at)).toEqual([0, 3]); expect(plan.end).toBe(7);
    expect(schedule([{ notes: null, beats: 4 }], 1.5, 4).clicks.map(c => c.at)).toEqual([0.5, 1.5]);
  });
  it('takes the whole bar the chosen chord stands in, and the next where a chord is held over', () => {
    expect(out(repeatBar(song('C_G.2_Am.2_F', 2), 4))).toBe('C_x2_G.2_Am.2_end_F'); expect(out(repeatBar(song('C.6_G.2_F', 1), 4))).toBe('x2_C.6_G.2_end_F');
    expect(out(repeatBar(song('x2_C.2_end_G.2_F', 1), 4))).toBe('x2_C.2_end_x2_G.2_end_F'); expect(repeatBar(song('x2_C_end'), 4).slots).toEqual(song('x2_C_end').slots);
  });
  it('its times change, once is no repeat; its ends move as far as the next repeat', () => {
    const s = song('C_x2_G_Am_end_F_x2_Dm_end'), r = s.slots[1].rep!; expect(repeatAt(s.slots, r)).toEqual([1, 2]);
    expect(out(repeatTimes(s, r, 4))).toBe('C_x4_G_Am_end_F_x2_Dm_end'); expect(out(repeatTimes(s, r, 1))).toBe('C_G_Am_F_x2_Dm_end');
    expect(out(repeatSpan(s, r, 0, 2))).toBe('x2_C_G_Am_end_F_x2_Dm_end'); expect(out(repeatSpan(s, r, 1, 4))).toBe('C_x2_G_Am_F_end_x2_Dm_end'); expect(out(repeatSpan(s, r, 2, 2))).toBe('C_G_x2_Am_end_F_x2_Dm_end'); expect(out(repeatSpan(s, r, 1, 1))).toBe('C_x2_G_end_Am_F_x2_Dm_end');
  });
  it('what goes in between its chords is in it, what goes in at its ends is not; a copy brings no repeat along', () => {
    const c = [{ name: 'E7', beats: 4 }];
    expect(out(put(song('x2_C_G_end_F', 0), c))).toBe('x2_C_E7_G_end_F'); expect(out(put(song('x2_C_G_end_F', 1), c))).toBe('x2_C_G_end_E7_F'); expect(out(putAt(song('x2_C_G_end_F'), c, 0))).toBe('E7_x2_C_G_end_F');
    expect(out(put(song('x2_C_r_end_F', 1), c))).toBe('x2_C_E7_end_F'); const s = song('x2_C_end_F', 1); expect(out(put(s, [s.slots[0]]))).toBe('x2_C_end_F_C');
  });
  it('through the edits: a rest left and a chord shortened keep it whole, a chord dragged out leaves it, the last one deleted ends it', () => {
    expect(out(clear(song('x2_C_G_end_F', 1)))).toBe('x2_C_r_end_F'); expect(out(setLength(song('x2_C_G_end_F', 1), 2))).toBe('x2_C_G.2_r.2_end_F'); expect(out(setLength(song('x2_C_G_end_r', 1), 2))).toBe('x2_C_G.2_r.2_end_r');
    expect(out(moveTo(song('x2_C_G_end_F', 0), 3))).toBe('x2_G_end_F_C'); expect(out(moveTo(song('x2_C_G_end_F', 2), 1))).toBe('x2_C_F_G_end'); expect(out(moveTo(song('x3_C_end_G_F', 0), 3))).toBe('G_F_x3_C_end'); expect(out(moveTo(song('x3_C_end_x2_G_F_end', 0), 2))).toBe('x2_G_C_F_end');
    expect(out(moveInto(song('x2_C_G_end_r', 0), 2))).toBe('x2_r_G_end_C'); expect(out(remove(song('x2_C_end_F', 0)))).toBe('F');
    expect(writeSong(moveSong(readSong('x2_C_G_end_F', 4), 'C', 'D'), 4)).toBe('x2_D_A_end_G');
  });
  it('holds a five-minute song: 225 bars, two chords in each', () => { const s = song(Array(225).fill('C.2_G.2').join('_')); expect(playedLength(s.slots)).toBe(900); });
});
