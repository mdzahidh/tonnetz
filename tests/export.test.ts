// The Composer's files for other software (COMP-9, F122), read back by a program that is not ours (alphaTab reads MusicXML and Guitar
// Pro; the MIDI file by the small reader below), and held against what the app plays.
import { importer, Logger, LogLevel, model } from '@coderline/alphatab';
import { describe, expect, it } from 'vitest';
import { guitarProOf } from '../src/view/guitarpro';
import { midiOf } from '../src/view/midi';
import { kindOf, musicXmlOf } from '../src/view/musicxml';
import { schedule } from '../src/view/play';
import { scoreOf, signature, UNIT, type Song4 } from '../src/view/score';
import { gripOf, passes, playedLength, readSong, writeSong } from '../src/view/song';
import { PATTERNS } from '../src/view/strum';
import { laidOut, timed } from '../src/view/timed';
import { chordOf } from '../src/models/chordText';
import { CHORD_TYPES } from '../src/models/chordTypes';

Logger.logLevel = LogLevel.Error;      // (it says of each MusicXML note that a staff in standard notation shows no fret)
const song = (row: string, o: Partial<Song4['feel']> & { bpm?: number; sound?: string; key?: Song4['key'] } = {}): Song4 => { const { bpm = 92, sound = 'nylon', key = { tonic: 'C', kind: '' }, ...f } = o, feel = { meter: 4, strum: 'usual', flat: false, shuffle: false, ...f }; return { slots: readSong(row, feel.meter), feel, bpm, sound, key, title: 'Progression in C major' }; };
type Struck = [at: number, pitch: number, len: number];
const sorted = (x: Struck[]) => x.map(([a, m, l]): Struck => [Math.round(a * 1000) / 1000, m, Math.round(l * 1000) / 1000]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
/** what our own page says: each stroke once, ties joined, the bars in the order written */
const page = (s: Song4) => { const out: Struck[] = [], open = new Map<number, Struck>(); for (const b of scoreOf(s)) for (const x of b.beats) for (const n of x.notes) { const at = (b.at + x.at) / UNIT; if (x.from) { const o: Struck = [at, n.m, x.len / UNIT]; out.push(o); open.set(n.s, o); } else open.get(n.s)![2] += x.len / UNIT; } return sorted(out); };
/** the same as alphaTab read it */
function read(bytes: Uint8Array | string) {
  const score = importer.ScoreLoader.loadScoreFromBytes(typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes), bars = score.tracks[0].staves[0].bars, out: Struck[] = [], open = new Map<number, Struck>(); let at = 0;
  for (const b of bars) { let t = 0; for (const x of b.voices[0].beats) { const len = 4 / x.duration * (x.dots ? 1.5 : 1) * (x.tupletNumerator > 1 ? x.tupletDenominator / x.tupletNumerator : 1); for (const n of x.notes) { const m = n.realValue; const k = n.string > 0 ? n.string : m; if (n.isTieDestination) open.get(k)![2] += len; else { const o: Struck = [at + t, m, len]; out.push(o); open.set(k, o); } } t += len; } at += b.masterBar.timeSignatureNumerator * 4 / b.masterBar.timeSignatureDenominator; expect(t, `bar ${b.index + 1} is full`).toBeCloseTo(b.masterBar.timeSignatureNumerator * 4 / b.masterBar.timeSignatureDenominator); }
  return { score, notes: sorted(out), bars };
}
const SONGS: [string, Song4][] = [
  ['four chords', song('C_Am_F_G7')], ['pushed', song('C.3h_F.4h_G.2_Am.1h_E7.0h')], ['three beats', song('C_F_G7_C', { meter: 3 })], ['a rest, and an end inside a bar', song('Dm7.2_r.1_G13.2')],
  ['repeats', song('x3_C_G_end_x2_Am.2_F.2_end_C')], ['a repeat inside a bar', song('C.2_x2_G.3_end_F.3')], ['triads', song('C.4.x-x-10-9-8-x_G.4.xx543x')], ['triads, short and pushed', song('C.1.x-x-10-9-8-x_G.1.xx543x_C.1h.x-x-10-9-8-x_G.1.xx543x_C.0h.x-x-10-9-8-x_G.3.xx543x')],
  ['flats and sharps', song('G♭_B♭m7_E♭7_A♭maj7_D♭6_F♯m7b5_B7b9'.replace(/♭/g, 'b').replace(/♯/g, '#'), { key: { tonic: 'G♭', kind: '' } })], ['long', song('C.16_G.9')],
];
describe('files for other software (F122, COMP-9)', () => {
  for (const [what, s] of SONGS) it(`${what}: Guitar Pro and MusicXML hold every note, on its string, as long as written, in every strum`, () => {
    expect(s.slots.length, writeSong(s.slots, 4)).toBeGreaterThan(1);
    for (const p of PATTERNS) for (const shuffle of [false, true]) { const x = { ...s, feel: { ...s.feel, strum: p.id, shuffle } }, own = page(x); expect(own.length).toBeGreaterThan(3);
      const gp = read(guitarProOf(x)), mx = read(musicXmlOf(x)); expect(gp.notes, p.id).toEqual(own); expect(mx.notes, p.id).toEqual(own);
      for (const r of [gp, mx]) { expect(r.score.tempo).toBe(92); expect(r.score.title.replace(/\u00a0/g, ' ')).toBe('Progression in C major'); expect(r.score.masterBars[0].tripletFeel, p.id).toBe(!shuffle ? model.TripletFeel.NoTripletFeel : p.id === 'sixteenths' ? model.TripletFeel.Triplet16th : model.TripletFeel.Triplet8th);
        const grips = [...new Map(x.slots.filter(q => q.name).map(q => [q.name!, gripOf(q)!]))]; for (const [name, g] of grips) { const named = r === mx && !!kindOf(chordOf(name)!.formula).degrees.length, c = [...r.score.tracks[0].staves[0].chords!.values()].find(k => { const [a, b] = [k.name, name].map(n => n.replace(/♯/g, '#').replace(/♭/g, 'b')); return named ? a.startsWith(b) : a === b; }); expect(c, name).toBeTruthy(); expect([...c!.strings].reverse().map(f => (f < 0 ? null : f)), name).toEqual(g); } } } });
  it('the page is what sounds: the same strokes at the same times, a rest where there is one', () => {
    for (const [what, s] of SONGS) if (!s.slots.some(x => x.rep)) for (const p of PATTERNS) { const x = { ...s, feel: { ...s.feel, strum: p.id } }, heard = schedule(timed(x.slots, passes(x.slots), x.feel), 0, x.feel.meter).notes.flatMap(n => n.ms.map(m => [Math.round(n.at * 1000), m].join())); expect(page(x).map(n => [Math.round(n[0] * 1000), n[1]].join()).sort(), `${what} ${p.id}`).toEqual(heard.sort()); }
  });
  it('F294: a stroke that rings over the barline is written held over it, tied; into another chord, a rest', () => {
    const x = song('C_C_G', { strum: 'D-DUDUD-' }); x.slots[1].strum = x.slots[2].strum = '-UDUDUDU'; const own = page(x);
    expect(own.filter(n => n[0] === 3).map(n => n[2])).toEqual([1.5, 1.5, 1.5, 1.5, 1.5]); expect(own.filter(n => n[0] === 7.5).every(n => n[2] === 0.5)).toBe(true);
    for (const make of [guitarProOf, musicXmlOf]) { const r = read(make(x)); expect(r.notes).toEqual(own); expect(r.bars.map(b => b.voices[0].beats[0].notes.length ? 'held' : 'rest')).toEqual([expect.anything(), 'held', 'rest']); }
  });
  it('F296: a song whose meter changes is written bar for bar, each with its count', () => {
    const s = song('G_m.2_C.2_m.6_D.6_Em.6_m_G', { meter: 8 }); expect(scoreOf(s).map(b => b.time.join('/'))).toEqual(['8/4', '2/4', '6/4', '6/4', '8/4']); const own = page(s);
    for (const make of [guitarProOf, musicXmlOf]) { const r = read(make(s)); expect(r.notes).toEqual(own); expect(r.bars.map(b => `${b.masterBar.timeSignatureNumerator}/${b.masterBar.timeSignatureDenominator}`)).toEqual(['8/4', '2/4', '6/4', '6/4', '8/4']); } expect(midi(midiOf(s)).times).toEqual(['0 8/4', '3840 2/4', '4800 6/4', '10560 8/4']);
  });
  it('F295: a slide in a MIDI file: each string that moves goes on at its new pitch, softer, as the first ends', () => {
    const s = song('Cadd9.4.x32033_s.--D-D-D-_D F# G E A.4.x54055.sl', { strum: 'D-D-D-D-' }), m = midi(midiOf(s)), at = (t: number) => m.notes.filter(n => n.at === t * 480).map(n => n.m); expect(at(3)).toEqual([48, 52, 55, 62, 67]); expect(at(4)).toEqual([50, 54, 64, 69]); expect(m.left).toBe(0);
    expect(m.notes.filter(n => n.at === 3 * 480 && n.m !== 55).every(n => n.to === 4 * 480)).toBe(true); expect(m.notes.find(n => n.at === 3 * 480 && n.m === 55)!.to).toBe(5 * 480);
  });
  it('a repeat is written with its signs and its count; one inside a bar cuts the bar in two', () => {
    for (const make of [guitarProOf, musicXmlOf]) { const bars = (row: string) => read(make(song(row))).bars.map(b => `${b.masterBar.timeSignatureNumerator}/${b.masterBar.timeSignatureDenominator}${b.masterBar.isRepeatStart ? ' [' : ''}${b.masterBar.repeatCount > 1 ? ` ]${b.masterBar.repeatCount}` : ''}`);
      expect(bars('x3_C_G_end_C')).toEqual(['4/4 [', '4/4 ]3', '4/4']); expect(bars('C.2_x2_G.3_end_F.3')).toEqual(['2/4', '2/4 [', '1/4 ]2', '3/4']); expect(bars('C.3h_x2_G.4_end_F.0h')).toEqual(['7/8', '1/8 [', '7/8 ]2', '1/8']); }
  });
  it('strokes: down and up; a triad one note at a time rings', () => {
    const gp = read(guitarProOf(song('C'))).bars[0].voices[0].beats; expect(gp.map(b => model.BrushType[b.brushType])).toEqual(['BrushDown', 'BrushDown', 'BrushUp', 'None', 'BrushUp', 'BrushDown', 'BrushUp'].slice(0, gp.length)); expect(gp.map(b => b.notes.length)).toEqual([5, 5, 4, 4, 4, 5, 4].slice(0, gp.length));
    expect(read(guitarProOf(song('C.4.x-x-10-9-8-x'))).bars[0].voices[0].beats.every(b => b.notes.every(n => n.isLetRing))).toBe(true); expect(musicXmlOf(song('C')).match(/<down-bow\/>|<up-bow\/>/g)!.join('')).toBe('<down-bow/><down-bow/><up-bow/><up-bow/><down-bow/><up-bow/>');
  });
  it('MIDI: as it sounds, repeats played out, every note let go before it is struck again', () => {
    for (const [what, s] of SONGS) for (const p of PATTERNS) for (const shuffle of [false, true]) { const x = { ...s, feel: { ...s.feel, strum: p.id, shuffle } }, m = midi(midiOf(x)), heard = schedule(timed(x.slots, passes(laidOut(x.slots, x.feel)), x.feel), 0, x.feel.meter), want = new Set(heard.notes.flatMap(n => n.ms.map(k => `${Math.round(n.at * 480)} ${k}`)));
      expect(new Set(m.notes.map(n => `${n.at} ${n.m}`)), `${what} ${p.id}`).toEqual(want); expect(m.end).toBe(Math.round(playedLength(x.slots) * 480)); expect(m.left).toBe(0); for (const n of m.notes) expect(n.to).toBeGreaterThan(n.at); }
    // (V2W1: a pushed chord in a shuffle comes in on the swung "and", and its next strokes are on the beat)
    expect([...new Set(midi(midiOf(song('C.3h_F.4h', { strum: 'downs', shuffle: true }))).notes.map(n => Math.round(n.at / 160) / 3))].map(x => Math.round(x * 1000) / 1000).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 3.667, 4, 5, 6, 7]);
    const m = midi(midiOf(song('x3_C_G_end_Am', { bpm: 120, sound: 'jazz' }))); expect(m.bpm).toBe(120); expect(m.program).toBe(26); expect(m.marks).toEqual(['0 C', '1920 G', '3840 C', '5760 G', '7680 C', '9600 G', '11520 Am']); expect(m.times).toEqual(['0 4/4']);
    expect(midi(midiOf(song('C.2_x2_G.3_end_F.3'))).times).toEqual(['0 2/4', '1920 1/4', '2400 2/4', '3360 1/4', '3840 3/4']);
  });
  it('a chord symbol says the chord: every kind, with what is added, changed or left out', () => {
    const k = (n: string) => { const { kind, degrees } = kindOf(chordOf(n)!.formula); return [kind, ...degrees.map(d => `${d.type} ${d.value}${d.alter ? (d.alter > 0 ? '+' : '') + d.alter : ''}`)].join(', '); };
    expect(k('C')).toBe('major'); expect(k('Cm7♭5')).toBe('half-diminished'); expect(k('C7♯9')).toBe('dominant, add 9+1'); expect(k('C7♭5')).toBe('dominant, alter 5-1'); expect(k('C7sus4')).toBe('suspended-fourth, add 7'); expect(k('Cadd9')).toBe('major, add 9'); expect(k('C5')).toBe('power'); expect(k('C6')).toBe('major-sixth'); expect(k('C13')).toBe('dominant-13th'); expect(k('Cmaj7♯11')).toBe('major-seventh, add 11+1'); expect(k('CmMaj7')).toBe('major-minor'); expect(k('C°7')).toBe('diminished-seventh');
    for (const t of CHORD_TYPES) expect(k('C' + t.sym), t.sym).not.toMatch(/subtract (?!5|3|9)/);
  });
  it('the key signature of every key and mode', () => { expect([['C', ''], ['A', 'm'], ['G♭', ''], ['C♯', 'm'], ['E♭', 'm']].map(([tonic, kind]) => signature({ tonic, kind: kind as '' }))).toEqual([0, 0, -6, 4, -6]); expect(signature({ tonic: 'D', kind: 'm', mode: 'dorian' })).toBe(0); expect(signature({ tonic: 'E', kind: 'm', mode: 'phrygian' })).toBe(0); expect(signature({ tonic: 'F', kind: '', mode: 'lydian' })).toBe(0); expect(signature({ tonic: 'G', kind: '', mode: 'mixolydian' })).toBe(0); });
});

/** a small reader of a MIDI file */
function midi(b: Uint8Array) {
  let i = 14; const notes: { at: number; to: number; m: number }[] = [], marks: string[] = [], times: string[] = [], held = new Map<number, { at: number; to: number; m: number }>(); let bpm = 0, program = -1, end = 0; expect([...b.slice(8, 14)]).toEqual([0, 1, 0, 2, 1, 224]);
  while (i < b.length) { expect(String.fromCharCode(...b.slice(i, i + 4))).toBe('MTrk'); const z = i + 8 + (b[i + 4] << 24 | b[i + 5] << 16 | b[i + 6] << 8 | b[i + 7]); i += 8; let t = 0; const num = () => { let n = 0, x; do { x = b[i++]; n = n << 7 | x & 127; } while (x & 128); return n; };
    while (i < z) { t += num(); const s = b[i++]; if (s === 0xff) { const kind = b[i++], n = num(), d = b.slice(i, i += n); if (kind === 6) marks.push(`${t} ${String.fromCharCode(...d)}`); if (kind === 0x51) bpm = Math.round(6e7 / (d[0] << 16 | d[1] << 8 | d[2])); if (kind === 0x58) times.push(`${t} ${d[0]}/${2 ** d[1]}`); if (kind === 0x2f) end = Math.max(end, t); }
      else if (s === 0xc0) program = b[i++]; else { const m = b[i++], v = b[i++]; if (s === 0x90 && v) { expect(held.has(m), `${m} struck while it sounds`).toBe(false); const n = { at: t, to: 0, m }; notes.push(n); held.set(m, n); } else { held.get(m)!.to = t; held.delete(m); } } } expect(i).toBe(z); }
  return { notes, marks, times, bpm, program, end, left: held.size };
}
