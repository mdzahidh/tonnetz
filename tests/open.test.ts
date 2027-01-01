// @vitest-environment happy-dom
// Songs from other programs (COMP-10, F272): our own files read back, files written by alphaTab's writer from its text notation, and
// MusicXML as other programs write it.
import { exporter, importer, Settings } from '@coderline/alphatab';
import { describe, expect, it } from 'vitest';
import { CHORD_TYPES } from '../src/view/notes';
import { chordOf } from '../src/view/chordRead';
import { guitarProOf, zip } from '../src/view/guitarpro';
import { musicXmlOf } from '../src/view/musicxml';
import { openFile, Unread } from '../src/view/openFile';
import type { Song4 } from '../src/view/score';
import { readStruck } from '../src/view/sheet';
import { schedule } from '../src/view/play';
import { barsOf, gripOf, heardAs, isTriad, keyIn, passes, readSong, writeSong } from '../src/view/song';
import { gripText } from '../src/view/instrument';
import { timed } from '../src/view/timed';
import { PATTERNS } from '../src/view/strum';
import { pcOf } from '../src/view/theory';

const bytes = (s: string | Uint8Array) => (typeof s === 'string' ? new TextEncoder().encode(s) : s);
const file = (name: string, s: string | Uint8Array) => { const b = bytes(s); return { name, arrayBuffer: async () => b.slice().buffer as ArrayBuffer }; };
const song = (row: string, o: Partial<Song4['feel']> & { key?: Song4['key']; bpm?: number } = {}): Song4 => { const { key = { tonic: 'C', kind: '' }, bpm = 92, ...f } = o, feel = { meter: 4, strum: 'usual', flat: false, shuffle: false, ...f }; return { slots: readSong(row, feel.meter), feel, bpm, sound: 'nylon', key, title: 'A song' }; };
const best = async (name: string, s: string | Uint8Array) => { const o = await openFile(file(name, s)); return { ...o, t: o.parts[0].take() }; };
/** the row as names, lengths and repeats, without shapes; and with its strums */
const strummedRow = (t: { slots: Song4['slots']; meter: number }) => writeSong(t.slots.map(({ grip: _, ...s }) => s), t.meter), row = (t: { slots: Song4['slots']; meter: number }) => strummedRow({ ...t, slots: t.slots.map(({ strum: _, ...s }) => s) });
const tex = (s: string) => new exporter.Gp7Exporter().export(importer.ScoreLoader.loadAlphaTex(s, new Settings()), new Settings());

describe('a file from another program (F272, COMP-10)', () => {
  it('our own files come back the same: chords, shapes, lengths, repeats, tempo, meter and shuffle, in every strum', async () => {
    for (const r of ['C_Am_F_G7', 'C.4.x32010_G.4.355433_Am.2.577555_F.2.133211', 'C.3h_F.4h_G.2_Am.2', 'Dm7_r_G13_C6', 'x3_C_G_end_x2_Am.2_F.2_end_C', 'C/E_G/B_Am7/G_D/F#', 'G5_C5_D5', 'E7#9_A7b9_Dø7_Bdim7_Caug_Fsus4_Fsus2_Gadd9'])
      for (const p of PATTERNS) for (const shuffle of [false, true]) { const s = song(r, { strum: p.id, shuffle, key: { tonic: 'G', kind: '' } }), want = writeSong(s.slots, 4), shapes = (x: Song4['slots']) => x.map(y => gripOf(y)?.join()).join(' ');
        for (const [n, f] of [['a.gp', guitarProOf(s)], ['a.musicxml', musicXmlOf(s)]] as const) { const { t, key } = await best(n, f); expect(row(t), `${n} ${p.id}`).toBe(row({ slots: readSong(want, 4), meter: 4 })); expect(shapes(t.slots), `${n} ${p.id} ${r}`).toBe(shapes(s.slots)); expect([t.bpm, t.meter, t.shuffle, key, t.told]).toEqual([92, 4, shuffle, { tonic: 'G', kind: '' }, []]); } }
    const three = await best('a.gp', guitarProOf(song('C_F_G7_C', { meter: 3 }))); expect([three.t.meter, row(three.t)]).toEqual([3, 'C_F_G7_C']);
  });
  it('V2C14: a rest after a chord in its bar comes back as a rest, and the chord after it', async () => {
    for (const r of ['G.2_r.2_C', 'G.2_r.2_r_G.1_r.3_C', 'E7_r_A.3_r.1_E7', 'x2_C.2_r.2_end_F']) for (const strum of ['usual', 'downs']) { const s = song(r, { strum }); for (const [n, f] of [['a.gp', guitarProOf(s)], ['a.musicxml', musicXmlOf(s)]] as const) expect(row((await best(n, f)).t), `${n} ${strum}`).toBe(row({ slots: s.slots, meter: 4 })); }
  });
  it('V2C14: a passage keeps its key: written where it begins, and offered when the file is opened, by the shapes over a capo too', async () => {
    for (const [r, keys] of [['k.G_G_C_D_G_k.Bb_Bb_Eb_F_Bb_k.G_G_D', ['G', 'B♭', 'G']], ['k.Em_Em_C_D_Em_k.Gm_Gm_Eb_F_Gm', ['Em', 'Gm']], ['k.C_C_G.3h_k.A_A.4h_D_E7_A', ['C', 'A']]] as const) for (const capo of [0, 2]) { const s = { ...song(r), capo }; s.key = keyIn(s.slots[0].key!)!;
      for (const [n, f] of [['a.gp', guitarProOf(s)], ['a.musicxml', musicXmlOf(s)]] as const) { const { t } = await best(n, f), put = t.slots.map((_, i) => t.keys!.find(k => i >= k.from && i <= k.to)!.key); expect(t.stated, `${n} ${r} ${capo}`).toBe(true); expect(t.keys!.map(k => k.key), `${n} ${capo}`).toEqual([...keys]); expect(put, `${n} ${r} ${capo}`).toEqual(s.slots.map(x => x.key)); } }
    // (in one key, or with no key chosen in the file: nothing is stated)
    for (const k of ['G', 'C']) { const o = (await best('a.gp', guitarProOf(song('C_G_C_G', { key: { tonic: k, kind: '' } })))).t; expect([o.stated, o.written]).toEqual([false, null]); }
  });
  it('V2C14: a signature with no mode is read by its chords: one flat under Dm and A7 is D minor', async () => {
    const s = song('k.Am_Am_Dm_E7_Am_k.Dm_Dm_Gm_A7_Dm'); s.key = { tonic: 'A', kind: 'm' }; expect((await best('a.xml', musicXmlOf(s).replace(/<mode>minor<\/mode>/g, ''))).t.keys!.map(k => k.key)).toEqual(['Am', 'Dm']);
  });
  it('every chord the app names comes back by its symbol alone from MusicXML', async () => {
    for (const t of CHORD_TYPES) for (const root of ['C', 'F♯', 'B♭']) { const n = chordOf(root + t.sym)!, x = musicXmlOf(song(writeSong([{ name: n.name, beats: 4 }], 4))).replace(/<note>.*<\/note>/s, '<note><rest/><duration>48</duration></note>'), got = chordOf((await best('a.xml', x)).t.slots[0].name!)!;
      expect(got.notes.map(pcOf).sort(), n.name).toEqual(n.notes.map(pcOf).sort()); expect(got.root).toBe(n.root); }
  });
  it('a damaged or hostile file is refused at once: a bar without end, a length of nothing, a file cut short, one too large (V2W2, V2W9, V2W10)', async () => {
    const ok = musicXmlOf(song('C_Am_F_G7')), no = (s: string) => expect(openFile(file('a.musicxml', s))).rejects.toThrow(/could not be read/); await openFile(file('a.musicxml', ok));
    await no(ok.replace(/<beat-type>4</, '<beat-type>0<')); await no(ok.replace(/<duration>\d+</, '<duration>100000000000<')); await no(ok.replace(/<divisions>\d+</, '<divisions>0<'));
    await expect(openFile({ ...file('a.musicxml', ok), size: 1e9 })).rejects.toThrow(/too large/);
  });
  it('the strums come back too: the song’s, and a passage’s own, with its muted strokes, straight and shuffled, in both meters (F276)', async () => {
    const back = async (r: string, o: Parameters<typeof song>[1]) => { const s = song(r, o); for (const [n, f] of [['a.gp', guitarProOf(s)], ['a.musicxml', musicXmlOf(s)]] as const) { const { t } = await best(n, f); expect([t.strum, strummedRow(t)], `${n} ${r} ${JSON.stringify(o)}`).toEqual([s.feel.strum, strummedRow({ slots: s.slots, meter: s.feel.meter })]); } };
    for (const shuffle of [false, true]) {
      for (const p of PATTERNS) await back('C_Am_F_G7', { strum: p.id, shuffle });
      await back('C_Am_s.sixteenths_F_G_s_C_Am', { shuffle }); await back('C_Am_F_s.-D-D-D-D_G_G_s_C', { strum: 'downs', shuffle }); await back('C_s.D-dUD-dU_Am_F_s_G_C_Am', { shuffle }); await back('C_G_C', { strum: '-D-D-D', meter: 3, shuffle });
      await back('x2_C_s.eighths_Am_end_s_F_G_C', { shuffle }); await back('C_Am.3h_F.4h_G', { shuffle }); }
  });
  it('a bar of the file is a bar here, with its own strokes: 8/4, 6/4, and a song whose meter changes, a chord tied over into the shorter bar (F282, F296)', async () => {
    const A = '(0.6 2.5 2.4 0.3 0.2 0.1)', D = '(x.6 0.5 0.4 2.3 3.2 2.1)'.replace('x.6 ', ''), half = (c: string) => `${c}.4 ${c}.8 ${c}.4 ${c}.8 ${c}.4`, late = (c: string) => `${c}.8 ${c}.4 ${c}.8 ${c}.4 ${c}.4`;
    const o = await best('a.gp', tex(`\\ts 8 4 ${half(A)} ${late(A)} | ${half(D)} ${late(D)}`)); expect(o.t.meter).toBe(8); expect(o.t.strum).toBe('8:D-DU-UD-DU-UD-D-'); expect(strummedRow(o.t)).toBe('Em_D/A'); expect(o.t.told).toEqual([]);
    const six = await best('a.gp', tex(`\\ts 6 4 ${A}.4 ${A} ${A} ${A} ${A} ${A} | ${D}.4 ${D} ${D} ${D} ${D} ${D}`)); expect([six.t.meter, six.t.strum, strummedRow(six.t)]).toEqual([6, 'downs', 'Em_D/A']);
    const tied = A.replace(/\d+\./g, '-.'), eight = `${A}.4 ${A} ${A} ${A} ${A} ${A} ${A} ${A}`, m = (await best('a.gp', tex(`\\ts 8 4 ${eight} | ${eight} | ${D}.1 ${D}.1 | \\ts 2 4 ${tied.replace(A, D).replace(/\(.*\)/, '(-.5 -.4 -.3 -.2 -.1)')}.2 | \\ts 6 4 ${A}.4 ${A} ${A} ${A} ${A} ${A} | \\ts 8 4 ${eight}`))).t;
    expect(m.meter).toBe(8); const bs = barsOf(m.slots, 8); expect([0, 1, 2, 3, 4, 5, 6].map(i => [bs.nth(i).a, bs.nth(i).len])).toEqual([[0, 8], [8, 8], [16, 8], [24, 2], [26, 6], [32, 8], [40, 8]]);
    expect(heard(m)).toBe([...Array(16).keys(), 16, 20, ...[...Array(14).keys()].map(k => 26 + k)].join(' ')); expect(m.told).toEqual([]);
    const s: Song4 = { slots: m.slots, feel: { meter: 8, strum: m.strum!, flat: true, shuffle: false }, bpm: 100, sound: 'nylon', key: { tonic: 'G', kind: '' }, title: 'A song' }; for (const [n, f] of [['b.gp', guitarProOf(s)], ['b.musicxml', musicXmlOf(s)]] as const) { const b = (await best(n, f)).t; expect([b.meter, strummedRow(b)], n).toEqual([8, strummedRow(m)]); expect(heard(b)).toBe(heard(m)); }
  });
  /** every stroke the Composer plays: when, in beats, and its notes, lowest first ("x": muted) */
  const heard = (t: { slots: Song4['slots']; meter: number; strum: string | null; shuffle: boolean }) => schedule(timed(readSong(writeSong(t.slots, t.meter), t.meter), passes(t.slots), { meter: t.meter, strum: t.strum ?? 'usual', flat: true, shuffle: t.shuffle }), 0, barsOf(t.slots, t.meter)).notes.map(n => `${n.at}${n.dead ? 'x' : ''}`).join(' ');
  const G = '(3.6 2.5 0.4 0.3 3.2 3.1)', D = '(5.5 4.4 0.3 5.2 5.1)', X = '(x.5 x.4 x.3 x.2 x.1)';
  it('F285: a chord with no plain name keeps its shape and is played, through a link too', async () => {
    const { t } = await best('a.gp', tex(`${G}.2 ${G}.2 | ${D}.2 ${D}.2`)); expect(t.slots.map(s => [s.name, s.grip && gripText(s.grip)])).toEqual([['G', '320033'], ['Dadd9add11', 'x54055']]);
    const back = readSong(writeSong(t.slots, 4), 4); expect(back.map(s => gripText(gripOf(s)!))).toEqual(['320033', 'x54055']); expect(heard(t)).toBe('0 2 4 6');
  });
  it('F285: after a bar of two beats the strums are still where the file has them', async () => {
    const { t } = await best('a.gp', tex(`\\ts 2 4 ${G}.4 ${G}.4 | \\ts 4 4 ${D}.4 ${D}.8 ${D}.4 ${D}.8 ${D}.4 | ${G}.4 ${G}.8 ${G}.4 ${G}.8 ${G}.4 | ${G}.2 ${G}.2`)); expect(heard(t)).toBe('0 1 2 3 3.5 4.5 5 6 7 7.5 8.5 9 10 12');
  });
  it('F285: a chord tied over a barline, or under a melody, is struck once and rings; one that comes in early is never a muted stroke', async () => {
    const tied = (s: string) => s.replace(/(\d+)\./g, '-.');
    expect(heard((await best('a.gp', tex(`${G}.1 | ${tied(G)}.1 | ${G}.4 ${G}.4 ${G}.2 | ${tied(G)}.1 | ${G}.1`))).t)).toBe('0 8 9 10 16');
    expect(heard((await best('a.gp', tex(`${G}.4 ${G} ${G} ${G} | ${G}.1 | 3.1.4 5.1 7.1 8.1 | ${G}.4 ${G} ${G} ${G}`))).t)).toBe('0 1 2 3 4 12 13 14 15');
    expect(heard((await best('a.gp', tex(`${G}.4 ${G} ${G} ${G}.8 ${D} | ${D}.4 ${D} ${D} ${X}.8 ${X} | ${G}.4 ${G} ${G} ${X}.8 ${D} | ${D}.4 ${D} ${D} ${X}.8 ${X}`))).t)).toBe('0 1 2 3 3.5 4 5 6 7x 7.5x 8 9 10 11x 11.5 12 13 14 15x 15.5x');
  });
  it('F295: a chord slid into is not struck: its strings ring on at the new frets; kept in a link and in saved files; a slide that is picked, or not of the whole hand, is a stroke', async () => {
    const A = '(3.5{SL} 2.4{SL} 0.3 3.2{SL} 3.1{SL})', a = '(3.5 2.4 0.3 3.2 3.1)', B = '(5.5 4.4 0.3 5.2 5.1)', bar = (x: string) => tex(`${a}.4 ${a}.8 ${a} ${a} ${a} ${x}.8 ${B}.8 | ${B}.4 ${B} ${B} ${B}`);
    const o = await best('a.gp', bar(A.replace(/SL/g, 'sl'))), t = o.t; expect(heard(t)).toBe('0 1 1.5 2 2.5 3 4 5 6 7'); expect(writeSong(t.slots, 4)).toMatch(/^Cadd9\.3h\.x32033_.*Dadd9add11\.4h\.x54055\.sl$/); expect(t.slots.map(s => !!s.slid)).toEqual([false, true]);
    const feel = { meter: 4 as const, strum: t.strum!, flat: true, shuffle: false }, plan = schedule(timed(t.slots, passes(t.slots), feel), 0, 4).notes.find(n => n.at === 3)!; expect(plan.bends).toEqual([[[0.5, 2]], [[0.5, 2]], [], [[0.5, 2]], [[0.5, 2]]]); expect(plan.rings).toEqual([1, 1, 1, 1, 1]);
    const s: Song4 = { slots: t.slots, feel, bpm: 100, sound: 'nylon', key: { tonic: 'G', kind: '' }, title: 'A song' }; for (const [n, f] of [['b.gp', guitarProOf(s)], ['b.musicxml', musicXmlOf(s)]] as const) { const b = (await best(n, f)).t; const as = (x: typeof t) => x.slots.map(y => [y.beats, gripText(y.grip!), !!y.slid, y.strum]); expect([b.strum, as(b)], n).toEqual([t.strum, as(t)]); expect(heard(b)).toBe(heard(t)); }
    // (as in the song it was found in: bars of eight, the second half's strum ending in muted strokes, one of them where the chord comes in)
    const w = (await best('a.gp', tex(`\\ts 8 4 ${a}.4 ${a}.8 ${a} ${a} ${a} ${A.replace(/SL/g, 'sl')}.8 ${B}.4 ${B}.8 ${B} ${B} ${B} ${B} ${X}.8 ${X}`))).t; expect(t.slots[1].slid).toBe(true); expect(heard(w)).toBe('0 1 1.5 2 2.5 3 4.5 5 5.5 6 6.5 7x 7.5x');
    // (a shift slide is picked where it arrives; one string sliding under a chord is not the hand)
    expect(heard((await best('a.gp', bar(A.replace(/SL/g, 'ss')))).t)).toBe('0 1 1.5 2 2.5 3 3.5 4 5 6 7'); expect(heard((await best('a.gp', tex(`${a}.4 ${a} ${a} (3.5{sl} 2.4 0.3 3.2 3.1).8 (5.5 4.4 0.3 0.2 0.1) | ${a}.1`))).t)).toBe('0 1 2 3 3.5 4');
  });
  it('a tempo that changes on the way is said (F285)', async () => {
    const o = await best('a.gp', tex(`\\tempo 100 . ${G}.1 | \\tempo 140 ${G}.1`)); expect(o.t.bpm).toBe(100); expect(o.t.told.join()).toMatch(/its tempo changes on the way: here it keeps the first/);
  });
  it('F285: two strings plucked together in a picked bar are no chord, and single notes between strums leave the strums as they are', async () => {
    const pluck = '(3.5 3.1).8 0.4 2.3 3.1 0.4 2.3 3.1 0.4', o = await best('a.gp', tex(`${pluck} | ${G}.4 ${G} ${G} ${G}`)); expect(row(o.t)).toBe('r_G');
    expect(heard((await best('a.gp', tex(`${G}.4 3.6.4 ${G}.4 2.5.4 | ${G}.4 3.6.4 ${G}.4 2.5.4`))).t)).toBe('0 2 4 6');
  });
  it('what is picked or in triplets is no strum, and that is said', async () => {
    const o = await best('a.gp', tex('(3.5{ch "C"} 2.4 0.3 1.2 0.1).4 (3.5 2.4 0.3 1.2 0.1) (3.5 2.4 0.3 1.2 0.1) (3.5 2.4 0.3 1.2 0.1) | 3.5{ch "C"}.4 2.4 0.3 1.2')); expect(o.t.strum).toBe('downs'); expect(o.t.told.join()).toMatch(/1 bar not strummed, or in triplets, has the song’s main strum/);
    const q = await best('a.gp', tex('3.5{ch "C"}.4 2.4 0.3 1.2')); expect(q.t.strum).toBeNull();
  });
  it('a part without symbols is read from its strums, never from single notes', async () => {
    // a riff bar, an open G and C, an upstroke of the top strings, a chord with no plain name, dead strings
    const o = await best('a.gp', tex('\\title "T" \\tempo 100 . \\track "Lead" 3.1.4 5.1 7.1 8.1 | r.1 | r.1 | r.1 | r.1 \\track "Rhythm" 3.6.4 5.6 3.5 5.5 | (3.6 2.5 0.4 0.3 0.2 3.1).2 (0.3 0.2 3.1).2 | (3.5 2.4 0.3 1.2 0.1).2 (0.5 2.4 2.3 1.2 0.1).2 | (3.5 5.4).1 | (0.6 1.5 1.4).2 (x.6 x.5 x.4).2'));
    expect(o.parts.map(p => p.name)).toEqual(['Rhythm']); expect(row(o.t)).toBe('r_G_C.2_Am.2_C5_E Bb D#'); expect(o.t.slots.map(s => (s.grip ? gripText(s.grip) : ''))).toEqual(['', '320003', 'x32010', 'x02210', 'x35xxx', '011xxx']); expect(o.t.bpm).toBe(100); expect(o.key).toBe(null);
    expect(o.t.told.join('; ')).toMatch(/^1 bar picked, not strummed, is a rest here$/);
    await expect(openFile(file('riff.gp', tex('3.6.4 5.6 3.5 5.5 | 3.1.1')))).rejects.toThrow(/No chords in riff\.gp/);
  });
  it('F299: a long song opens at once: a chord struck a thousand times is named once', async () => {
    const eighths = (g: string) => Array(8).fill(`${g}.8`).join(' '), f = tex(Array.from({ length: 160 }, (_, i) => eighths([G, D][i % 2])).join(' | ')); await best('a.gp', tex(`${G}.1`));
    const a = performance.now(), o = await best('a.gp', f); expect(o.parts[0].chords).toBe(160); expect(performance.now() - a).toBeLessThan(2000);      // (3.5 s when each stroke was named afresh; 0.2 s now)
  });
  it('F299: one track at a time, the one with most chords first, a bar it rests in a rest, never another track’s; the note on it says only what differs from the file, a sentence each', async () => {
    const two = tex(`\\track "One" ${G}.1 | ${D}.1 | ${G}.1 | r.1 | r.1 | r.1 | ${G}.1 \\track "Two" r.1 | ${D}.1 | r.1 | r.1 | (3.5 2.4 0.3 1.2 0.1).1 | r.1 | r.1`), o = await best('a.gp', two);
    expect(o.parts.map(p => p.name)).toEqual(['One', 'Two']); expect(row(o.t)).toBe('G_Dadd9add11_G_r_r_r_G'); expect(row(o.parts[1].take())).toBe('r_Dadd9add11_r_r_C');
    expect(o.t.said(false)).toBe('Its chords and strumming are here, not its melody.'); expect(o.t.said(true)).toBe('Its chords and strumming are here, not its melody. Undo brings your earlier song back.');
    const low = await best('a.gp', tex('\\tuning Eb4 Bb3 Gb3 Db3 Ab2 Eb2 . (0.6 2.5 2.4 1.3 0.2 0.1).1 | 3.5.4 2.4 0.3 1.2')); expect(low.t.said(false)).toBe('Its chords and strumming are here, not its melody. Its guitar is tuned a half step down: the shapes are the same here, and sound a half step higher. 1 bar picked, not strummed, is a rest here.');
  });
  it('a silence inside a bar is the chord’s own; a bar of nothing in a strummed part is a rest, and the chord comes back after it', async () => {
    const { t } = await best('a.gp', tex('(3.5{ch "C"} 2.4 0.3 1.2 0.1).4 r (3.5 2.4 0.3 1.2 0.1) r | r.1 | (3.5 2.4 0.3 1.2 0.1).1').slice()); expect(row(t)).toBe('C_r_C');
  });
  it('the notes of a strum: a power chord, an inversion; two notes a third apart name nothing; three with no plain name are their notes (F285)', () => {
    const spell = { tonic: 'C', kind: '' as const }, n = (...ms: number[]) => readStruck(ms, spell)?.name ?? null;
    expect([n(40, 47), n(40, 47, 52), n(52, 55, 60), n(48, 52), n(48, 49, 50), n(40, 47, 50, 56, 59, 64), n(45), n(50, 54, 55, 64, 69)]).toEqual(['E5', 'E5', 'C/E', null, 'C D♭ D', 'E7', null, 'Dadd9add11']);
  });
  it('endings are written out, a plain repeat stays one', async () => {
    const { t } = await best('a.gp', tex('\\ro (3.5 2.4 0.3 1.2 0.1).1 | \\ae 1 (0.5 2.4 2.3 1.2 0.1).1 | \\ae 2 \\rc 2 (3.6 2.5 0.4 0.3 0.2 3.1).1 | \\ro (0.4 2.3 3.2 2.1).1 | \\rc 3 (0.6 2.5 2.4 1.3 0.2 0.1).1'));
    expect(row(t).replace(/_end$/, '')).toMatch(/^C_Am_C_G_x3_D_E$/);
  });
  it('a capo and a lower tuning: chords by their shapes, and how much they sound away', async () => {
    const capo = await best('a.gp', tex('\\capo 2 . (3.5 2.4 0.3 1.2 0.1).1 | (3.6 2.5 0.4 0.3 0.2 3.1).1')); expect(row(capo.t)).toBe('C_G'); expect(gripText(capo.t.slots[0].grip!)).toBe('x32010'); expect(capo.t.told).toEqual(['it has a capo at fret 2, and so has the guitar here']); expect(capo.t.capo).toBe(2);
    const low = await best('a.gp', tex('\\tuning Eb4 Bb3 Gb3 Db3 Ab2 Eb2 . (0.6 2.5 2.4 1.3 0.2 0.1).1')); expect(row(low.t)).toBe('E'); expect(low.t.told[0]).toMatch(/^its guitar is tuned a half step down: the shapes are the same here, and sound a half step higher$/);
    const drop = await best('a.gp', tex('\\tuning E4 B3 G3 D3 A2 D2 . (0.6 0.5 0.4).2 (2.6 3.5 2.4 0.3 1.2 0.1).2')); expect(row(drop.t)).toBe('D5.2_C/E.2'); expect(drop.t.told).toEqual([]);
  });
  it('6/8 is two beats in a shuffle, a bar for a bar; 5/4 is 5/4; 7/8, no whole number of beats, keeps every length and says so', async () => {
    const six = await best('a.gp', tex('\\tempo 90 . \\ts 6 8 (3.5 2.4 0.3 1.2 0.1).2{d} | (0.5 2.4 2.3 1.2 0.1).2{d}')); expect([row(six.t), six.t.meter, six.t.bpm, six.t.shuffle]).toEqual(['C_Am', 2, 60, true]); expect(six.t.told[0]).toMatch(/^6\/8 is written here as 2\/4 with a shuffle/);
    const five = await best('a.gp', tex('\\ts 5 4 (3.5 2.4 0.3 1.2 0.1).2{d} (0.5 2.4 2.3 1.2 0.1).2 | (3.5 2.4 0.3 1.2 0.1).2{d} (0.5 2.4 2.3 1.2 0.1).2')); expect(five.t.slots.reduce((n, s) => n + s.beats, 0)).toBe(10); expect([five.t.meter, five.t.told]).toEqual([5, []]);
    const odd = await best('a.gp', tex('\\ts 7 8 (3.5 2.4 0.3 1.2 0.1).2 (0.5 2.4 2.3 1.2 0.1).4{d} | (3.5 2.4 0.3 1.2 0.1).2 (0.5 2.4 2.3 1.2 0.1).4{d}')); expect([odd.t.meter, odd.t.slots.reduce((n, s) => n + s.beats, 0)]).toEqual([4, 7]); expect(odd.t.told[0]).toMatch(/^it is in 7\/8/);
  });
  const xml = (measures: string, attr = '') => `<?xml version="1.0"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise version="3.1"><movement-title>Tune</movement-title><part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1">${measures.replace('<measure number="1">', `<measure number="1"><attributes><divisions>2</divisions><key><fifths>-3</fifths><mode>minor</mode></key><time><beats>4</beats><beat-type>4</beat-type></time>${attr}</attributes>`)}</part></score-partwise>`;
  const note = (d: number, p = 'G', o = 4) => `<note><pitch><step>${p}</step><octave>${o}</octave></pitch><duration>${d}</duration></note>`, sym = (r: string, kind: string, more = '', a = 0) => `<harmony><root><root-step>${r}</root-step>${a ? `<root-alter>${a}</root-alter>` : ''}</root><kind text="?">${kind}</kind>${more}</harmony>`;
  const TUNE = xml(`<measure number="1">${sym('C', 'minor-seventh')}${note(4)}${sym('F', 'dominant', '<bass><bass-step>A</bass-step></bass>')}${note(4)}</measure><measure number="2">${sym('B', 'major-seventh', '', -1)}${note(8)}</measure><measure number="3">${note(8)}</measure><measure number="4">${sym('G', 'dominant', '<degree><degree-value>9</degree-value><degree-alter>-1</degree-alter><degree-type>add</degree-type></degree>')}${note(7)}${sym('C', 'minor')}${note(1)}</measure><measure number="5">${note(8)}</measure>`);
  it('a lead sheet: its symbols, each held till the next, altered and slash chords whole, the melody left out', async () => {
    const { t, key, name } = await best('tune.musicxml', TUNE); expect(row(t)).toBe('Cm7.2_F7/A.2_Bbmaj7_Bbmaj7_G7b9.3h_Cm.4h'); expect(key).toEqual({ tonic: 'C', kind: 'm' }); expect(name).toBe('Tune'); expect(t.told).toEqual([]);
  });
  it('packed (.mxl), and in the two-byte letters older programs write', async () => {
    const z = zip([['META-INF/container.xml', bytes('<container><rootfiles><rootfile full-path="s.xml"/></rootfiles></container>')], ['s.xml', bytes(TUNE)]]); expect(row((await best('t.mxl', z)).t)).toMatch(/^Cm7\.2_F7\/A/);
    const wide = new Uint8Array(TUNE.length * 2 + 2); wide.set([0xff, 0xfe]); [...TUNE].forEach((c, i) => { wide[2 + 2 * i] = c.charCodeAt(0); }); expect(row((await best('t.xml', wide)).t)).toMatch(/^Cm7\.2_F7\/A/);
  });
  it('a symbol it cannot read is said, never guessed; "N.C." is a rest', async () => {
    const { t } = await best('t.xml', xml(`<measure number="1">${sym('C', 'major')}${note(8)}</measure><measure number="2"><harmony><root><root-step>G</root-step></root><kind text="7alt">other</kind></harmony>${note(8)}</measure><measure number="3"><harmony><kind text="N.C.">none</kind></harmony>${note(8)}</measure><measure number="4">${sym('F', 'major')}${note(8)}</measure>`));
    expect(row(t)).toBe('C_r_r_F'); expect(t.slots.filter(s => s.name).map(s => s.name)).toEqual(['C', 'F']); expect(t.told).toEqual(['not read: G7alt']);
  });
  it('what is no song says so', async () => {
    for (const [n, b] of [['a.pdf', 'x'], ['a.mid', 'x'], ['a.gp5', 'nonsense'], ['a.gp', 'nonsense'], ['a.musicxml', '<html/>'], ['a.xml', 'not xml'], ['a.mxl', 'PK']] as const) await expect(openFile(file(n, b)), n).rejects.toBeInstanceOf(Unread);
  });
  it('F312: a chord no hand holds is in the file by name and by its notes, and comes back; so does a triad played a note at a time', async () => {
    for (const r of ['C_Ab7#5#9_C', 'C_E7b9/G#_Am', 'C_Cm11b5_F', 'C_C11/E_F', 'Dm.2_Cm11/G.2_C', 'C_F.4.xx321x', 'C_F.2.xx321x_G.2.xx543x_C', 'C_F.1.xx321x_G.3_C', 'F.4.xxx565']) { const s = song(r), was = s.slots.map(x => heardAs(x)?.join()).join(' ');
      for (const [n, f] of [['a.gp', guitarProOf(s)], ['a.musicxml', musicXmlOf(s)]] as const) { const { t } = await best(n, f); expect(row(t), `${n} ${r}`).toBe(row({ slots: s.slots, meter: 4 })); expect(t.slots.map(x => heardAs(x)?.join()).join(' '), `${n} ${r}`).toBe(was); expect(t.slots.map(isTriad), `${n} ${r}`).toEqual(s.slots.map(isTriad)); expect(t.slots.some(x => x.strum), `${n} ${r}`).toBe(false); expect(t.told, `${n} ${r}`).toEqual([]); } }
  });
  it('F312: a name comes back from MusicXML as it was written, where it says the same notes as its parts', async () => { for (const n of ['A♭13sus4', 'D♭6/9', 'E°7', 'Am(maj7)']) { const c = chordOf(n)!; expect((await best('a.xml', musicXmlOf(song(writeSong([{ name: c.name, beats: 4 }], 4))))).t.slots[0].name).toBe(c.name); } });
});
