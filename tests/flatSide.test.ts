// F♯ major and G♭ major are one key under two names, and so are D♯ and E♭ minor and the modes on their notes: the song's letters say which (F371, SPELL-4). The flat home is the sharp one's
// map, place for place and number for number, with other letters.
import { describe, expect, it } from 'vitest';
import { fret, mod, spell, tri, xy } from '../src/core/cd';
import { homeCalled, homeRoot, homeUp, keyNotes, keysFrom, mapRoot, MAJOR_TONICS, MINOR_TONICS, MODE, MODE_NAMES, modeStep, otherName, tonicName, WRITTEN_MAJOR, type Home } from '../src/models/scales';
import { pcOf, pretty } from '../src/models/note';
import { noteIn } from '../src/models/naming';
import { homeMap } from '../src/view/homeMap';
import { nearKeys } from '../src/view/changeKey';
import { keysOf } from '../src/view/songKeys';
import { moveSong, readSong, writeSong } from '../src/view/song';

const G = homeRoot({ tonic: 'G♭', kind: '' }), E = homeRoot({ tonic: 'E♭', kind: 'm' });
describe('a key of two names (F371, SPELL-4)', () => {
  it('a home keeps the name it was written by, where neither name is the plainer, and nowhere else', () => {
    expect([G, E]).toEqual([-6, -9]); expect(homeCalled(G, '')).toBe('G♭ major'); expect(homeCalled(E, 'm')).toBe('E♭ minor'); expect(homeCalled(6, '')).toBe('F♯ major'); expect(homeCalled(3, 'm')).toBe('D♯ minor');
    for (const t of MAJOR_TONICS) expect(tonicName(homeRoot({ tonic: t, kind: '' }), '')).toBe(t); for (const t of MINOR_TONICS) expect(tonicName(homeRoot({ tonic: t, kind: 'm' }), 'm')).toBe(t);
    // (the one pair with as many sharps as flats; in any other, one name has fewer, and is used)
    const signs = (t: string) => keyNotes({ tonic: t, kind: '' }).filter(n => n.length > 1).length, pairs = WRITTEN_MAJOR.flatMap(a => WRITTEN_MAJOR.filter(b => a < b && pcOf(a) === pcOf(b)).map(b => [a, b])); expect(pairs.length).toBe(3);
    for (const [a, b] of pairs) { const r = pcOf(a), even = signs(a) === signs(b); expect(otherName(r, '') !== null, `${a} ${b}`).toBe(even); if (!even) expect(homeCalled(homeRoot({ tonic: a, kind: '' }), '')).toBe(homeCalled(homeRoot({ tonic: b, kind: '' }), '')); }
    expect(keyNotes({ tonic: 'G♭', kind: '' }).join(' ')).toBe('G♭ A♭ B♭ C♭ D♭ E♭ F'); expect(noteIn(11, { tonic: 'G♭', kind: '' })).toBe('C♭'); expect(noteIn(11, { tonic: 'F♯', kind: '' })).toBe('B');
  });
  it('its relative minor and its modes stay on its side, and so does the way back', () => {
    expect(mapRoot(E, 'm')).toBe(G); expect(homeUp(G, 9)).toBe(E);
    expect(MODE_NAMES.map(m => { const h: Home = [homeUp(G, modeStep(m)), MODE[m].kind, m]; expect(mapRoot(...h)).toBe(G); expect(homeRoot({ tonic: tonicName(...h), kind: h[1], mode: m })).toBe(h[0]); return homeCalled(...h); })).toEqual(['A♭ Dorian', 'B♭ Phrygian', 'C♭ Lydian', 'D♭ Mixolydian']);
  });
  it('the lists of keys have it under both names, every other key under one', () => {
    for (const k of ['', 'm'] as const) { const l = keysFrom(0, k).map(x => x.tonic); expect(l.length).toBe(13); expect(new Set(l).size).toBe(13); expect(l.filter(t => pcOf(t) === (k ? 3 : 6))).toEqual(k ? ['D♯', 'E♭'] : ['F♯', 'G♭']); }
  });
  it('its map is the sharp one’s, place for place, each number the same, and every note on the lattice’s own letter', () => {
    const homes: [Home, Home][] = [[[6, ''], [G, '']], [[3, 'm'], [E, 'm']], ...MODE_NAMES.map((m): [Home, Home] => [[mod(6 + modeStep(m), 12), MODE[m].kind, m], [homeUp(G, modeStep(m)), MODE[m].kind, m]])];
    for (const [s, f] of homes) { const a = homeMap(s[0], s[1], 1, s[2]), b = homeMap(f[0], f[1], 1, f[2]), at = homeCalled(...f); expect(b.triangles.length).toBe(a.triangles.length);
      a.triangles.forEach((t, i) => { const u = b.triangles[i], drop = ({ row, ...x }: typeof t) => [x.numeral, x.order, x.home, x.star, x.faded, x.label, row.root, row.kind, row.vl, row.td12, row.key]; expect(u.place, at).toEqual([t.place[0], t.place[1] - 12, t.place[2]]); expect(drop(u), at).toEqual(drop(t));
        expect(pretty(u.names[0].replace(/m$/, '')), at).toBe(pretty(spell(...tri(...u.place)[0]))); });
      a.notes.forEach((n, i) => { const m = b.notes[i]; expect([m.a, m.b, m.vl, m.td12, m.used, m.root, m.tritoneEnd], at).toEqual([n.a - 12, n.b, n.vl, n.td12, n.used, n.root, n.tritoneEnd]); expect(m.xy).toEqual(xy([m.a, m.b])); expect(fret([m.a, m.b])).toBe(fret([n.a, n.b])); });
      expect(b.keyPlaces.map(p => [p[0], p[1] + 12, p[2]])).toEqual(a.keyPlaces); expect(b.neighbourhood.map(r => [r.root, r.kind, r.vl, r.td12, r.key])).toEqual(a.neighbourhood.map(r => [r.root, r.kind, r.vl, r.td12, r.key])); }
    expect(homeMap(G, '').tritone.ends).toEqual(['F', 'C♭']); expect(homeMap(G, '').tritone.chord).toBe('F° (vii°)'); expect(homeMap(6, '').tritone.ends).toEqual(['E♯', 'B']);
  });
  it('a song in it is heard, moved and kept by its own letters', () => {
    const four = (s: string) => readSong(Array(4).fill(s).join('_'), 4);
    expect(keysOf(four('Gb_Ebm_Cb_Db7'))?.map(k => k.key)).toEqual(['G♭']); expect(keysOf(four('F#_D#m_B_C#7'))?.map(k => k.key)).toEqual(['F♯']); expect(keysOf(four('Ebm_Cb_Gb_Db'))?.map(k => k.key)).toEqual(['E♭m']);
    expect(keysOf([...four('F_Dm_Bb_C7'), ...four('Gb_Ebm_Cb_Db7')])?.map(k => k.key)).toEqual(['F', 'G♭']);
    expect(writeSong(moveSong(readSong('F#_D#m_B_C#7', 4), 'F♯', 'G♭', ''), 4)).toBe(writeSong(readSong('Gb_Ebm_Cb_Db7', 4), 4));
  });
  it('from D♭ major the key a 4th up is G♭ major, and from B major the key a 5th up is F♯ major', () => {
    const near = (tonic: string) => nearKeys({ tonic, kind: '' }).map(k => homeCalled(homeRoot(k), k.kind)); expect(near('D♭')).toContain('G♭ major'); expect(near('D♭')).toContain('E♭ minor'); expect(near('B')).toContain('F♯ major'); expect(near('B')).toContain('D♯ minor');
  });
});
