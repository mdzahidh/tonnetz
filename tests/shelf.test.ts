// The songs kept by name in this browser (DO-40): the list, a song put on it and taken off, what an untitled song is called, how long ago.
import { describe, expect, it } from 'vitest';
import { agoSaid, calledBy, gather, newId, packed, SHELF, shelf, shelve, unpacked, unshelve, type Kept } from '../src/view/shelf';

const store = (first: Record<string, string> = {}) => { const m = new Map(Object.entries(first)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
const song = (id: string, when: number, o: Partial<Kept> = {}): Kept => ({ id, title: '', row: 'C_F_G7', meter: 4, bpm: 92, strum: 'usual', flat: false, shuffle: false, capo: 0, where: '0', when, ...o });

describe('the songs kept (DO-40)', () => {
  it('a second song does not cost the first: both are kept, the one worked on last first', () => {
    const s = store(); shelve(s, song('a', 100, { title: 'Low tide' })); shelve(s, song('b', 200));
    expect(shelf(s).map(k => k.id)).toEqual(['b', 'a']);
    shelve(s, song('a', 300, { title: 'Low tide', row: 'G_D_Em_C', where: '7' }));
    expect(shelf(s).map(k => [k.id, k.row, k.where])).toEqual([['a', 'G_D_Em_C', '7'], ['b', 'C_F_G7', '0']]);
  });
  it('a song only looked at, or only given another home, keeps the day it was last worked on', () => {
    const s = store(); shelve(s, song('a', 100)); shelve(s, song('b', 200)); shelve(s, song('a', 999, { where: '9m' }), false);
    expect(shelf(s).map(k => [k.id, k.when, k.where])).toEqual([['b', 200, '0'], ['a', 100, '9m']]);
    shelve(s, song('c', 50), false); expect(shelf(s).find(k => k.id === 'c')?.when).toBe(50);      // (new to the list: its own day)
  });
  it('taken off, a song is gone and the others stay', () => {
    const s = store(); shelve(s, song('a', 1)); shelve(s, song('b', 2)); unshelve(s, 'a'); unshelve(s, 'nobody');
    expect(shelf(s).map(k => k.id)).toEqual(['b']);
  });
  it('what the browser holds is read with care: a broken list is empty, a broken entry is left out', () => {
    expect(shelf(store({ [SHELF]: '{not json' }))).toEqual([]);
    expect(shelf(store({ [SHELF]: '{"a":1}' }))).toEqual([]);
    expect(shelf(store({ [SHELF]: JSON.stringify([null, 3, { id: 'x' }, { id: 'y', row: '' }, song('ok', 5)]) })).map(k => k.id)).toEqual(['ok']);
  });
  it('a browser that will not keep it says so, and nothing breaks', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(shelve(full, song('a', 1))).toBe(false); expect(shelve(store(), song('a', 1))).toBe(true);
  });
  it('ids do not repeat', () => { expect(new Set(Array.from({ length: 500 }, newId)).size).toBe(500); });
});

describe('all the songs in one file (DO-41)', () => {
  const from = (l: Kept[], now = 1e6) => unpacked(packed(l), now)!;
  it('what is saved comes back whole in an empty browser', () => {
    const l = [song('a', 300, { title: 'Low tide', row: 'G_D_Em_C', bpm: 120, capo: 2, where: '7', shuffle: true }), song('b', 200, { meter: 3, where: 'blues-9' })], s = store();
    expect(gather(s, from(l))).toEqual({ added: 2, newer: [], had: 0 }); expect(shelf(s)).toEqual(l);
  });
  it('opened twice, nothing changes; a song here and not in the file stays', () => {
    const s = store(); shelve(s, song('a', 100)); shelve(s, song('mine', 50)); const was = shelf(s);
    expect(gather(s, from([song('a', 100)]))).toEqual({ added: 0, newer: [], had: 1 }); expect(shelf(s)).toEqual(was);
  });
  it('of two versions of one song the later stays, whichever side it is on', () => {
    const s = store(); shelve(s, song('a', 500, { row: 'G_C' })); shelve(s, song('b', 100, { row: 'A_D' }));
    expect(gather(s, from([song('a', 400, { row: 'E_A' }), song('b', 200, { row: 'D_G' })]))).toEqual({ added: 0, newer: ['b'], had: 1 });
    expect(Object.fromEntries(shelf(s).map(k => [k.id, k.row]))).toEqual({ a: 'G_C', b: 'D_G' });
  });
  it('another file is not taken for one, and a broken song is left out or made sound', () => {
    for (const t of ['', '{', 'null', '[]', '{"songs":[]}', '{"tonnetz":"songs"}']) expect(unpacked(t, 1)).toBeNull();
    const odd = { ...song('x', 9e15), meter: 99, bpm: 'fast', capo: 40, title: 7, strum: '<b>', where: null }, l = unpacked(JSON.stringify({ tonnetz: 'songs', songs: [null, { id: 'y' }, odd] }), 1000)!;
    expect(l).toEqual([{ ...song('x', 1000), title: '', where: '' }]);      // (a clock that ran ahead does not win for ever)
  });
  it('a browser that will not keep them says so', () => { expect(gather({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } }, [song('a', 1)])).toBeNull(); });
});

describe('what a song is called in the list', () => {
  it('its title; with none, its first chords, a chord held over a bar counted once', () => {
    expect(calledBy(' Low tide ', ['G', 'D'])).toBe('Low tide');
    expect(calledBy('', ['G', 'D', 'Em', 'C'])).toBe('G  D  Em  C');
    expect(calledBy('', ['Dm7', 'Dm7', null, 'G7', 'Cmaj7', 'A7', 'Dm7'])).toBe('Dm7  G7  Cmaj7  A7 …');
    expect(calledBy('  ', [])).toBe('Untitled'); expect(calledBy('', [null])).toBe('Untitled');
  });
});

describe('how long ago, by the calendar', () => {
  const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime(), now = at(2026, 12, 31, 9);
  it('today and yesterday go by the day, not by 24 hours', () => {
    expect(agoSaid(at(2026, 12, 31, 0), now)).toBe('today'); expect(agoSaid(at(2026, 12, 30, 23), now)).toBe('yesterday');
    expect(agoSaid(now + 5000, now)).toBe('today');      // (a clock set back)
  });
  it('then days, weeks, and the month', () => {
    expect(agoSaid(at(2026, 12, 28), now)).toBe('3 days ago'); expect(agoSaid(at(2026, 12, 18), now)).toBe('13 days ago');
    expect(agoSaid(at(2026, 12, 17), now)).toBe('2 weeks ago'); expect(agoSaid(at(2026, 11, 20), now)).toBe('5 weeks ago');
    expect(agoSaid(at(2026, 10, 1), now)).toBe('Oct 2026'); expect(agoSaid(at(2025, 3, 9), now)).toBe('Mar 2025');
  });
});
