// The capo (F314, DO-38): the shapes stay and all sounds higher, in the app and in every file; a file's capo comes back with it; and the same
// sound in a key of open shapes.
import { importer, Logger, LogLevel } from '@coderline/alphatab';
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { capo, capoFrom, capoSays, setCapo, stepsOf, tunedTo } from '../src/view/capo';
import { chordOf, SYMBOLS } from '../src/models/chordText';
import { guitarProOf } from '../src/view/guitarpro';
import { midiOf } from '../src/view/midi';
import { musicXmlOf } from '../src/view/musicxml';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { openFile } from '../src/view/openFile';
import { notesOf, overCapo, signature, type Song4 } from '../src/view/score';
import { gripOf, moveSong, openUp, readSong, shapesLost, writeSong, writtenOn } from '../src/view/song';
import { gripText } from '../src/models/instrument';
import { pitches } from '../src/models/pitch';
import { pcOf } from '../src/models/note';

Logger.logLevel = LogLevel.Error;
if (typeof DOMParser === 'undefined') (globalThis as { DOMParser?: unknown }).DOMParser = new Window().DOMParser;
const song = (row: string, up: number, tonic = 'G', kind: '' | 'm' = ''): Song4 => ({ slots: readSong(row, 4), feel: { meter: 4, strum: 'downs', flat: false, shuffle: false }, bpm: 92, title: 'A song', key: { tonic, kind }, sound: 'nylon', capo: up });
const ROW = 'G.4.320033_Cadd9.4.x32033_D.2.xx0232_Em7.2.022033_C';
describe('a capo (F314, DO-38)', () => {
  it('stands at a fret from 1 to 11, or is off', () => { for (const [x, n] of [[3, 3], ['2', 2], [0, 0], [12, 0], [-1, -1], [-5, -5], [-6, 0], ['x', 0], [null, 0], [undefined, 0]] as const) expect(capoFrom(x)).toBe(n); setCapo(4); expect(capo()).toBe(4); setCapo(0); expect(capo()).toBe(0); });
  it('below 0 the strings are tuned down, said as players say it (F334)', () => expect([-1, -2, -3, -4, -5].map(n => `${capoSays(n)}, ${tunedTo(n)}`)).toEqual(['½ step down, E♭ standard', '1 step down, D standard', '1½ steps down, C♯ standard', '2 steps down, C standard', '2½ steps down, B standard']));
  it('in every file each note sounds higher by its fret, on the string and fret it is played at', () => {
    for (const up of [-5, -2, -1, 1, 2, 5, 11]) { const s = song(ROW, up), first = pitches(gripOf(s.slots[0])!).map(m => m + up);
      for (const bytes of [guitarProOf(s), new TextEncoder().encode(musicXmlOf(s))]) { const score = importer.ScoreLoader.loadScoreFromBytes(bytes), staff = score.tracks[0].staves[0], b = staff.bars[0].voices[0].beats[0]; expect(b.notes.map(n => n.realValue).sort((x, y) => x - y)).toEqual(first); }
      const gp = importer.ScoreLoader.loadScoreFromBytes(guitarProOf(s)), staff = gp.tracks[0].staves[0]; expect(staff.capo).toBe(Math.max(0, up)); expect([...staff.tuning].reverse()).toEqual([40, 45, 50, 55, 59, 64].map(m => m + Math.min(0, up))); expect(staff.bars[0].voices[0].beats[0].notes.map(n => n.fret).sort()).toEqual([0, 0, 2, 3, 3, 3]); expect(staff.bars[0].keySignature).toBe(signature(overCapo(s).key));
      const m = midiOf(s), on = new Set<number>(); for (let i = 0; i < m.length - 2; i++) if (m[i] === 0x90 && m[i + 1] < 128) on.add(m[i + 1]); for (const x of first) expect(on.has(x), `${up}: ${x}`).toBe(true); }
  });
  it('a file brings its capo, its shapes and the key they are in', async () => {
    for (const [tonic, kind, row] of [['G', '', ROW], ['A', 'm', 'Am.4.x02210_F_C_G']] as const) for (const up of [-5, -4, -3, -2, -1, 0, 1, 2, 3, 7]) { const s = song(row, up, tonic, kind);
      for (const [name, b] of [['a.gp', guitarProOf(s)], ['a.musicxml', new TextEncoder().encode(musicXmlOf(s))]] as const) { const o = await openFile({ name, arrayBuffer: async () => b.slice().buffer }), t = o.parts[0].take(); expect(t.capo, `${name} ${up}`).toBe(up); expect(t.slots.map(x => `${x.name} ${gripText(gripOf(x)!)}`).join(), name).toBe(s.slots.map(x => `${x.name} ${gripText(gripOf(x)!)}`).join()); expect(t.key ?? s.key, `${name} ${up}`).toEqual(s.key); expect(t.told.join()).toBe(up > 0 ? `it has a capo at fret ${up}, and so has the guitar here` : up ? `its guitar is tuned down ${stepsOf(-up)}, and so is the guitar here` : ''); } }
  });
  it('whatever the chord, the key and the fret, its notes have names where it sounds, each its own pitch', () => {
    const names = ['C', 'F♯', 'B♭', 'E♭'].flatMap(r => [...CHORD_TYPES.map(t => t.sym), ...SYMBOLS].map(t => r + t)).filter(n => { const c = chordOf(n); return c && !c.unnamed; }).concat('D F♯ G E', 'Am/F♯', 'D/F♯', 'C7/B♭');
    for (const [tonic, kind] of [['C', ''], ['E♭', ''], ['F♯', 'm']] as const) for (const up of [-5, -2, -1, 1, 3, 6, 11]) { const o = overCapo({ capo: up, key: { tonic, kind } }); for (const n of names) { const g = writtenOn({ name: n, beats: 4 }); if (!g) continue; const all = notesOf(o.name(n), g, up); expect(all.map(x => x.m), n).toEqual(pitches(g).map(m => m + up)); for (const x of all) expect((pcOf(x.step) + x.alter + 24) % 12, `${n} ${up}`).toBe(x.m % 12); } }
  });
  it('the same sound in a key of open strings: open shapes where a chord has one, the rest moved along, a triad still one', () => {
    const was = readSong('E♭.4.x68886_A♭.4.466544_Cm.4.x35543_G7.4.353433_E♭.4.x653xx'.replace(/♭/g, 'b'), 4), now = openUp(moveSong(was, 'E♭', 'C'));
    expect(now.map(s => `${s.name} ${gripText(gripOf(s)!)}`)).toEqual(['C x32010', 'F 133211', 'Am x02210', 'E7 020100', `C ${gripText(gripOf(now[4])!)}`]); expect(now[4].grip).toBeTruthy();
    expect(now.map(s => pitches(gripOf(s)!)[0] % 12)).toEqual(was.map(s => (pitches(gripOf(s)!)[0] - 3) % 12));
  });
  it('how many of the shapes chosen a move leaves behind is known', () => { const was = readSong(ROW, 4), now = moveSong(was, 'G', 'A'); expect(shapesLost(was, now)).toBe(4); expect(shapesLost(readSong('G.4.355433_C', 4), moveSong(readSong('G.4.355433_C', 4), 'G', 'A'))).toBe(0); expect(writeSong(now, 4)).toBe('A_Dadd9_E.2_F#m7.2_D'); });
});
