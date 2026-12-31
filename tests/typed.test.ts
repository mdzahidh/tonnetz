// Chords typed in a row (F313, DO-37): what each way of writing a chart puts on the timeline, and what is refused.
import { describe, expect, it } from 'vitest';
import { landsOn, putAt, putPassage, readSong, writeSong, type Slot } from '../src/view/song';
import { readRow, roomIn } from '../src/view/typed';

const said = (text: string, left = 4, meter = 4, before?: Slot) => { const r = readRow(text, { left, meter, before }); return 'error' in r ? `! ${r.error}` : r.slots.map(s => `${s.name ?? 'r'} ${s.beats}`).join(', '); };
describe('chords typed in a row (F313, DO-37)', () => {
  it('a chord has a bar, or what is left of the bar it comes into', () => {
    expect(said('Dm7')).toBe('Dm7 4'); expect(said('Dm7 G7 C')).toBe('Dm7 4, G7 4, C 4'); expect(said('G7', 2)).toBe('G7 2'); expect(said('G7 C', 2)).toBe('G7 2, C 4'); expect(said('C', 3, 3)).toBe('C 3');
    // (half a beat before the barline: the chord comes in early, and has the next bar)
    expect(said('G7 C', 0.5)).toBe('G7 4.5, C 4'); expect(roomIn(0.5, 3)).toBe(3.5); expect(roomIn(1, 4)).toBe(1);
  });
  it('a number is the beats of the chord before it, a slash one beat more', () => {
    expect(said('Dm7 2 G7 2 Cmaj7')).toBe('Dm7 2, G7 2, Cmaj7 4'); expect(said('C 3 G7')).toBe('C 3, G7 1'); expect(said('C 1.5 G7 2½')).toBe('C 1.5, G7 2.5'); expect(said('C6 6')).toBe('C6 6');
    expect(said('Dm7 / G7 / C ///')).toBe('Dm7 2, G7 2, C 4');
  });
  it('between barlines the chords of a bar share it', () => {
    expect(said('Dm7 G7 | Cmaj7')).toBe('Dm7 2, G7 2, Cmaj7 4'); expect(said('|Dm7 G7|Cmaj7|')).toBe('Dm7 2, G7 2, Cmaj7 4'); expect(said('C F G | C')).toBe('C 2, F 1, G 1, C 4'); expect(said('C G | Am', 3, 3)).toBe('C 2, G 1, Am 3');
    expect(said('C 3 G | Am')).toBe('C 3, G 1, Am 4'); expect(said('C | F G C F Am')).toBe('C 4, F 1, G 1, C 1, F 0.5, Am 0.5'); expect(said('F G | C', 2)).toBe('F 1, G 1, C 4');
  });
  it('% is the bar before once more; N.C. and - are rests', () => {
    expect(said('Dm7 G7 | % | C')).toBe('Dm7 2, G7 2, Dm7 2, G7 2, C 4'); expect(said('C %')).toBe('C 4, C 4'); expect(said('% | G', 4, 4, { name: 'Am', beats: 2 })).toBe('Am 4, G 4'); expect(said('C - G 2 N.C. 2')).toBe('C 4, r 4, G 2, r 2');
    expect(said('%')).toMatch(/^! % is the bar before/);
  });
  it('what is not a chart is refused, and says what', () => {
    for (const [t, w] of [['C H7', 'H7: A chord starts with its root'], ['2 C', 'has none'], ['C 40', 'half a beat to 16'], ['C 2 | G', 'C 2: 2 beats in a bar of 4.'], ['C 5 G | F', 'no room'], ['|: C | G :|', 'A repeat is set'], ['G7alt C', '“alt” leaves']]) expect(said(t), t).toContain(w);
    expect(said('')).toBe('! ');
    // (the last word may not be all there yet)
    expect(readRow('C Gma', { left: 4, meter: 4 })).not.toHaveProperty('error'); expect(readRow('C G7al', { left: 4, meter: 4 })).toMatchObject({ last: true }); expect(readRow('C G7al ', { left: 4, meter: 4 })).toMatchObject({ last: false }); expect(readRow('G7al C', { left: 4, meter: 4 })).toMatchObject({ last: false });
  });
  it('a chord whose length was said leaves what is left of a rest; one alone fills it', () => {
    const s = { slots: readSong('C_r_G', 4), at: 1 }, row = (t: string) => { const r = readRow(t, { left: 4, meter: 4 }); if ('error' in r) throw new Error(r.error); return r; };
    expect(landsOn(s.slots, 5)).toBe(4); expect(landsOn(s.slots, 12)).toBe(12); expect(landsOn(s.slots, 3)).toBe(4);
    expect(writeSong(putPassage(s, row('F 2').slots, 4, 1).slots, 4)).toBe('C_F.2_r.2_G'); expect(writeSong(putAt(s, row('F').slots, 4).slots, 4)).toBe('C_F_G'); expect(writeSong(putPassage(s, row('F Dm |').slots, 4, 1).slots, 4)).toBe('C_F.2_Dm.2_G');
  });
});
