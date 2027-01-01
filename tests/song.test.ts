// The Composer's timeline (DO-6, DO-14, COMP-4): what each edit does, kept in an address, moved to another key, given its
// shapes, and laid out in time.
import { change, cutLoose, heardAs, holdsOn, writtenOn, type Slot } from '../src/view/song';
import { readGrip } from '../src/view/instrument';
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/view/chordRead';
import { moveNames } from '../src/view/naming';
import { tonicName } from '../src/view/homeMap';
import { broken, heard, schedule } from '../src/view/play';
import { chordsOf, modeOf, progressionsOf } from '../src/view/progressions';
import { barsOf, beatsSaid, canPush, clear, clearSpan, gripOf, isTriad, lengthOf, LONGEST, meterRun, meterSpan, MOST, moveInto, moveSong, moveSpan, moveTo, passes, passesOf, push, put, putAt, putPassage, readSong, remove, removeRest, removeSpan, repeatPassage, setLength, setStart, slidBy, slotAt, split, startOf, strumSpan, swungSlots, writeSong, type Song } from '../src/view/song';
import { gripText, plays, slideOf, usualGrip } from '../src/view/instrument';
import { nameOf, patternOf, PATTERNS, STRUM, strokes, strummed, inMeter, isOwn, barIn, ownId, readOwn } from '../src/view/strum';
import { inRows } from '../src/view/bars';
import { barOf, counted, pressed } from '../src/view/strumMenu';
import { pcOf } from '../src/view/theory';
import { CHORD_TYPES } from '../src/view/notes';
import { SYMBOLS } from '../src/view/chordText';
import { timed } from '../src/view/timed';
import { numeralFor, type Key } from '../src/view/transitions';
import { boxes, boxShapes, fingersFor, partsOf, shapesInBoxes } from '../src/view/voicings';

const KEYS: Key[] = [...Array(12).keys()].flatMap(r => (['', 'm'] as const).map((kind): Key => ({ tonic: tonicName(r, kind), kind })));
const names = (key: Key) => progressionsOf(modeOf(key), 'advanced').map(p => chordsOf(p, key.tonic).map(c => c.name));
const pcs = (n: string) => chordOf(n)!.notes.map(pcOf).sort((a, b) => a - b).join();

const song = (text: string, at = 0): Song => ({ slots: readSong(text, 4), at }), out = (s: Song) => writeSong(s.slots, 4), total = (s: Song) => lengthOf(s.slots);
describe('the timeline (DO-6, DO-14)', () => {
  it('every progression of the library, in every key, comes back from an address as it went in', () => {
    for (const k of KEYS) for (const r of names(k)) { const u = new URL('https://example.org/'); u.searchParams.set('row', writeSong(r.map((name, i) => ({ name, beats: 1 + i % 5 })), 4)); expect(readSong(new URL(u.href).searchParams.get('row')!, 4).map(s => [s.name, s.beats])).toEqual(r.map((n, i) => [n, 1 + i % 5])); }
    for (const n of ['G7/B', 'F♯m7', 'B♭maj7', 'Csus4', 'C7sus4', 'E7♯9', 'A♭6', 'Bø7', 'C+', 'D9', 'AmMaj7']) expect(readSong(writeSong([{ name: chordOf(n)!.name, beats: 4 }], 4), 4)[0].name).toBe(chordOf(n)!.name);
  });
  it('a link from before the Composer, names alone, opens as a bar each', () => {
    expect(readSong('Dm7_G7_Cmaj7', 4)).toEqual([{ name: 'Dm7', beats: 4 }, { name: 'G7', beats: 4 }, { name: 'Cmaj7', beats: 4 }]); expect(readSong('C', 3)[0].beats).toBe(3);
  });
  it('what does not read is left out: a name, a length, a shape that is not the chord’s; and a timeline has an end', () => {
    expect(readSong('C_<b>_zz_G7_', 4).map(s => s.name)).toEqual(['C', 'G7']); expect(readSong('', 4)).toEqual([]); expect(readSong(Array(500).fill('C').join('_'), 4).length).toBe(MOST);
    expect(readSong('C.0_C.99_C.x_C.2', 4)).toEqual([{ name: 'C', beats: 2 }]);
    expect(readSong('C.4.x32010_C.4.320003_C.4.zz_G/B.2.x20033_r.2', 4)).toEqual([{ name: 'C', beats: 4, grip: [null, 3, 2, 0, 1, 0] }, { name: 'C', beats: 4 }, { name: 'C', beats: 4 }, { name: 'G/B', beats: 2, grip: [null, 2, 0, 0, 3, 3] }, { name: null, beats: 2 }]);
  });
  it('a chord goes in after the one chosen, or into a rest for as long as the rest was', () => {
    expect(out(put(song('C_G', 0), [{ name: 'Am', beats: 4 }]))).toBe('C_Am_G'); expect(out(put(song('C_r.2_G', 1), [{ name: 'Am', beats: 4 }]))).toBe('C_Am.2_G');
    expect(put({ slots: [], at: -1 }, [{ name: 'C', beats: 4 }])).toEqual({ slots: [{ name: 'C', beats: 4 }], at: 0 });
  });
  it('clear leaves a rest and delete closes the gap', () => { expect(out(clear(song('C_G.2_Am', 1)))).toBe('C_r.2_Am'); expect(out(remove(song('C_G.2_Am', 1)))).toBe('C_Am'); expect(remove(song('C'))).toEqual({ slots: [], at: -1 }); });
  it('a longer chord takes its beats from what follows and a shorter one leaves a rest: every later chord keeps its beat', () => {
    expect(out(setLength(song('C_G_Am'), 6))).toBe('C.6_G.2_Am'); expect(out(setLength(song('C_G_Am'), 8))).toBe('C.8_Am'); expect(out(setLength(song('C_G_Am'), 3))).toBe('C.3_r.1_G_Am'); expect(out(setLength(song('C_r.2_Am'), 3))).toBe('C.3_r.3_Am');
    for (let n = 1; n <= 12; n++) expect(total(setLength(song('C_G_Am'), n)), String(n)).toBe(12);
    expect(total(setLength(song('C_G', 1), 7))).toBe(11); expect(setLength(song('C'), 99).slots[0].beats).toBe(LONGEST); expect(setLength(song('C'), 0).slots[0].beats).toBe(0.5);
  });
  it('its start moves too (F214): earlier takes from what comes before, later leaves a rest there, and its end and every later chord keep their beat', () => {
    expect(out(setStart(song('C_r.1_G.3_Am', 2), 4))).toBe('C_G_Am'); expect(setStart(song('C_r.1_G.3_Am', 2), 4).at).toBe(1);
    expect(out(setStart(song('C_G_Am', 1), 5))).toBe('C.3_G.5_Am'); expect(out(setStart(song('C_G_Am', 1), 8))).toBe('G.8_Am'); expect(out(setStart(song('C_G_Am', 1), 3))).toBe('C_r.1_G.3_Am');
    expect(out(setStart(song('C_r.2_G_Am', 2), 3))).toBe('C_r.3_G.3_Am'); expect(out(setStart(song('C_G'), 9))).toBe('C_G'); expect(out(setStart(song('C_G'), 2))).toBe('r.2_C.2_G'); expect(out(setStart(song('x2_C_G_end_F', 1), 3))).toBe('x2_C_r.1_G.3_end_F');
    for (let n = 1; n <= 12; n++) expect(total(setStart(song('C_G_Am', 1), n)), String(n)).toBe(12);
    // the round trip that broke a song: the first chord a beat longer, then back, then the second brought to its barline again
    const s = setLength(setLength(song('C_G_Am_F'), 5), 4); expect(out(s)).toBe('C_r.1_G.3_Am_F'); expect(out(setStart({ ...s, at: 2 }, 4))).toBe('C_G_Am_F');
  });
  it('a rest deleted takes no barline along (F214): the chords beside it fill their own bars, whole bars of rest close up', () => {
    const del = (a: string, i: number, m = 4) => out(removeRest(song(a, i), m));
    expect(del('C_r.1_G.3_Am', 1)).toBe('C_G_Am'); expect(del('C.3_r.1_G_Am', 1)).toBe('C_G_Am'); expect(del('C.3_r.2_G.3_Am', 1)).toBe('C_G_Am'); expect(del('C.1_r.2_G.1_Am', 1)).toBe('C.1_G.3_Am');
    expect(del('C_r_G', 1)).toBe('C_G'); expect(del('C.2_r.8_G.2_Am', 1)).toBe('C_G_Am'); expect(del('r.1_C.3_G', 0)).toBe('C_G'); expect(del('C_r.2', 1)).toBe('C'); expect(del('C_G', 0)).toBe('C_G');
    expect(removeRest(song('C_r.1_G.3_Am', 1), 4).at).toBe(1); expect(removeRest(song('C.3_r.1_G', 1), 4).at).toBe(0);
    // whatever stood on a barline still does
    for (const m of [3, 4]) for (let a = 1; a <= 9; a++) for (let r = 1; r <= 9; r++) for (let b = 1; b <= 9; b++) { const s = song(`C.${a}_r.${r}_G.${b}_Am`, 1), to = removeRest(s, m), before = a + r + b, after = lengthOf(to.slots) - 4; expect((before - after) % m, `${a} ${r} ${b} in ${m}`).toBe(0); expect(to.slots.every(x => x.name), `${a} ${r} ${b}`).toBe(true); }
  });
  it('a chord dragged goes between two others, or into a rest and leaves one behind; no beat is lost', () => {
    expect(moveTo(song('C_G_Am', 2), 0)).toMatchObject({ at: 0 }); expect(out(moveTo(song('C_G_Am', 2), 0))).toBe('Am_C_G'); expect(out(moveTo(song('C_G_Am', 0), 3))).toBe('G_Am_C'); expect(out(moveTo(song('C_G_Am', 1), 2))).toBe('C_G_Am');
    expect(out(moveInto(song('C_G_r.2_Am', 0), 2))).toBe('r.4_G_C.2_Am'.replace('r.4', 'r')); expect(out(moveInto(song('C_G', 0), 1))).toBe('C_G');
  });
  it('which slot sounds at a beat', () => { const s = song('C.2_G.1_Am').slots; expect([0, 1.9, 2, 3, 6.9, 7, 50].map(b => slotAt(s, b))).toEqual([0, 0, 1, 2, 2, 2, 2]); });
  it('moved to another key, every chord is the same distance on and keeps its numeral', () => {
    for (const a of KEYS) for (const b of KEYS) if (a.kind === b.kind) { const by = pcOf(b.tonic) - pcOf(a.tonic) + 12;
      for (const r of names(a).slice(0, 12)) moveNames(r, a.tonic, b.tonic).forEach((n, i) => { const at = `${r[i]} from ${a.tonic} to ${b.tonic}: ${n}`;
        expect(chordOf(n), at).toBeTruthy(); expect(pcs(n), at).toBe(chordOf(r[i])!.notes.map(x => (pcOf(x) + by) % 12).sort((x, y) => x - y).join()); expect(numeralFor(b, chordOf(n)!), at).toBe(numeralFor(a, chordOf(r[i])!)); }); }
    expect(moveNames(['C', 'Am7', 'G7/B', 'B♭'], 'C', 'E')).toEqual(['E', 'C♯m7', 'B7/D♯', 'D']);
  });
  it('a shape moves with its chord where the hand can keep it, else the chord takes its usual one', () => {
    expect(writeSong(moveSong(readSong('F.4.133211_C.4.x32010_r', 4), 'C', 'D'), 4)).toBe('G.4.355433_D_r');
    for (const b of KEYS) for (const s of moveSong(readSong('F.4.133211_Dm7.4.x57565_G7.4.353433', 4), 'C', b.tonic)) expect(s.grip && plays(s.grip, chordOf(s.name!)!), s.name!).toBe(true);
  });
});
describe('a chord made two, and a passage played alone (F243, F244)', () => {
  const of = (row: string, at = 0) => ({ slots: readSong(row, 4), at });
  it('splits at the barline nearest the middle, else in halves, the longer first', () => {
    const cut = (row: string, at: number, meter = 4) => writeSong(split(of(row, at), meter).slots, 4);
    expect(cut('C_G7', 1)).toBe('C_G7.2_G7.2'); expect(cut('C_G7.3', 1, 3)).toBe('C_G7.2_G7.1'); expect(cut('C.3_G7.5', 1)).toBe('C.3_G7.1_G7'); expect(cut('C.8', 0)).toBe('C_C'); expect(cut('C.1', 0)).toBe('C.0h_C.0h');
  });
  it('keeps the shape and the repeat on both halves', () => {
    const s = split(of('x3_G7.4.320001_end_C'), 4).slots; expect(s[0].grip).toEqual(s[1].grip); expect(s[0].rep).toBe(s[1].rep); expect(s[0].rep?.n).toBe(3);
  });
  it('plays a passage from its first chord: a repeat wholly in it played out, a part of one once', () => {
    const { slots } = of('C_x2_Am_F_end_G7'), names = (a: number, z: number) => passesOf(slots, a, z).map(p => slots[p.i].name).join(' ');
    expect(names(1, 3)).toBe('Am F Am F G7'); expect(names(2, 3)).toBe('F G7');
    expect(passesOf(slots, 2, 3).map(p => [p.at, p.start])).toEqual([[0, 8], [4, 12]]);
  });
});
describe('a passage chosen (F236, DO-24)', () => {
  it('moves in one piece, the chord chosen in it still chosen, and a passage of one as a chord does', () => {
    const s = song('C_G.2_Am_F.3_Dm', 2);
    expect(out(moveSpan(s, 1, 2, 0))).toBe('G.2_Am_C_F.3_Dm'); expect(moveSpan(s, 1, 2, 0).at).toBe(1); expect(out(moveSpan(s, 1, 2, 5))).toBe('C_F.3_Dm_G.2_Am'); expect(moveSpan(s, 1, 2, 5).at).toBe(4);
    for (const g of [1, 2, 3]) expect(out(moveSpan(s, 1, 2, g))).toBe(out(s));
    for (let i = 0; i < 5; i++) for (let g = 0; g <= 5; g++) expect(out(moveSpan({ ...s, at: i }, i, i, g))).toBe(out(moveTo({ ...s, at: i }, g)));
    for (let a = 0; a < 5; a++) for (let z = a; z < 5; z++) for (let g = 0; g <= 5; g++) { const m = moveSpan({ ...s, at: a }, a, z, g); expect(total(m)).toBe(total(s)); expect(m.slots[m.at].name).toBe(s.slots[a].name); }
  });
  it('is cleared to rests, or taken out with its time', () => {
    const s = song('C_G.2_Am_F', 2); expect(out(clearSpan(s, 1, 2))).toBe('C_r.2_r_F'); expect(out(removeSpan(s, 1, 2))).toBe('C_F'); expect(removeSpan(s, 0, 3)).toEqual({ slots: [], at: -1 });
  });
  it('is repeated just as it is, and never round another repeat; a repeat wholly in it goes with it', () => {
    const r = repeatPassage(song('C_G_Am_F', 1), 1, 2); expect(out(r)).toMatch(/^C_x2_G_Am/); expect(out(repeatPassage(r, 0, 3))).toBe(out(r));
    const m = moveSpan(r, 1, 2, 0); expect(m.slots.map(x => x.name).join(' ')).toBe('G Am C F'); expect(m.slots.map(x => !!x.rep)).toEqual([true, true, false, false]); expect(moveSpan(r, 2, 3, 0).slots.map(x => !!x.rep)).toEqual([false, false, false, true]);
  });
  it('pasted, keeps each chord’s time: a rest gives way to it, and what is left of the rest stays', () => {
    const add = [{ name: 'Dm', beats: 1 }, { name: 'G', beats: 2 }];
    expect(out(putPassage(song('C_r_F', 1), add, 4))).toBe('C_Dm.1_G.2_r.1_F'); expect(out(putPassage(song('C_F'), add, 4))).toBe('C_Dm.1_G.2_F'); expect(out(putPassage(song('C_r.2_F'), [add[0]], 4))).toBe('C_Dm.2_F');
  });
});
describe('as on a page (DO-18)', () => {
  it('F300: a page of whole bars: one crowded bar thins out its own row, never the page', () => {
    const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0), rows = (r: { per: number; widths: number[] }) => Array.from({ length: Math.ceil(r.widths.length / r.per) }, (_, k) => r.widths.slice(k * r.per, k * r.per + r.per));
    const need = Array(40).fill(176), lens = Array(40).fill(8); let r = inRows(need, lens, 1280); expect(r.per).toBe(4); expect(new Set(r.widths)).toEqual(new Set([320]));
    need[13] = 700; r = inRows(need, lens, 1280); expect(r.per).toBe(4); expect(rows(r)[3].map(Math.round)).toEqual([193, 700, 193, 193]); expect(rows(r).every((w, k) => k === 3 || w.every(x => x === 320))).toBe(true);
    // (more than its row can hold: that row alone is drawn closer together; where most rows are crowded, fewer bars stand in each)
    need[13] = 2000; r = inRows(need, lens, 1280); expect([r.per, Math.round(sum(rows(r)[3]))]).toEqual([4, 1280]); expect(inRows(Array(40).fill(500), lens, 1280).per).toBe(2); expect(inRows(Array(40).fill(1500), lens, 1280).per).toBe(1);
    // (a bar of two beats among eights is a quarter as wide; a last row not full keeps the barlines of the others)
    r = inRows([64, 176, 176, 176, 176, 176], [2, 8, 8, 8, 8, 8], 1300); expect(r.widths.map(Math.round)).toEqual([100, 400, 400, 400, 325, 325]);
  });
});
describe('put in at the marker (DO-14, F159)', () => {
  const row = (t: string) => readSong(t, 4), names = (s: { slots: { name: string | null }[] }) => s.slots.map(x => x.name ?? 'r').join(' ');
  const G = [{ name: 'G', beats: 4 }];
  it('before the chord from its start to under its half, after it from the half on; at the end, last', () => {
    const s = { slots: row('C.4_F.4'), at: 0 };
    expect([0, 1, 2, 3, 4, 5, 6, 8].map(b => names(putAt(s, G, b)))).toEqual(['G C F', 'G C F', 'C G F', 'C G F', 'C G F', 'C G F', 'C F G', 'C F G']);
    expect(putAt(s, G, 5).at).toBe(1); expect(names(putAt({ slots: [], at: -1 }, G, 0))).toBe('G');
  });
  it('into a rest under the marker, for its time; past a rest at the end, after it', () => {
    const s = { slots: row('C.4_r.2_F.4'), at: 0 }, to = putAt(s, G, 5); expect([names(to), to.slots[1].beats]).toEqual(['C G F', 2]);
    expect(names(putAt({ slots: row('C.4_r.4'), at: 1 }, G, 8))).toBe('C r G');
  });
});
describe('the shape a chord is given (DO-14)', () => {
  it('is the one a method book shows first', () => {
    const want: Record<string, string> = { C: 'x32010', Am: 'x02210', G: '320003', F: '133211', Dm: 'xx0231', E: '022100', Bm: 'x24432', 'G/B': 'x20003', 'D/F♯': '200232', 'C/G': '332010', G7: '320001', B7: 'x21202', Gm7: '353333', C9: 'x32333', Bø7: 'x2323x', 'F♯m': '244222' };
    for (const [n, g] of Object.entries(want)) expect(gripText(usualGrip(chordOf(n)!)!), n).toBe(g);
  });
  it('plays the chord, and only the chord, over its own bass, for every chord of the library in every key', () => {
    for (const k of KEYS) for (const n of new Set(names(k).flat())) { const c = chordOf(n)!, g = usualGrip(c); expect(g && plays(g, c) && fingersFor(g), `${n}: ${g}`).toBeTruthy(); }
  });
});
describe('played in time (DO-5, DO-14)', () => {
  const s = [{ notes: [48], beats: 2 }, { notes: null, beats: 1 }, { notes: [55], beats: 4 }];
  it('each chord sounds on its beat for its length, a rest is silent, and the metronome marks each bar', () => {
    expect(schedule(s, 0, 4)).toEqual({ notes: [{ at: 0, beats: 2, ms: [48] }, { at: 3, beats: 4, ms: [55] }], clicks: [0, 1, 2, 3, 4, 5, 6].map(at => ({ at, first: at % 4 === 0 })), end: 7 });
    expect(schedule(s, 0, 3).clicks.filter(c => c.first).map(c => c.at)).toEqual([0, 3, 6]);
  });
  it('from the middle of a chord, the rest of it sounds', () => { const p = schedule(s, 4.5, 4); expect(p.notes).toEqual([{ at: 0, beats: 2.5, ms: [55] }]); expect(p.clicks[0]).toEqual({ at: 0.5, first: false }); expect(p.end).toBe(2.5); });
});

describe('a triad in the Composer (F211)', () => {
  const has = (t: string) => readSong(t, 4).map(isTriad);
  it('is a chord of three notes on three strings side by side, and no other shape is', () => { expect(has('C/G.4.xx555x_G/B.2.xxx433_C.4.x32010_C_Am/C.1.xxx555_r_G7.4.323001')).toEqual([true, true, false, false, true, false, false]); });
  it('is played one note at a time, low to high and back, all three even in one beat, inside its own time; other chords as before', () => {
    expect(broken([55, 60, 64], 4).map(x => [x.at, x.m])).toEqual([[0, 55], [0.5, 60], [1, 64], [1.5, 60], [2, 55], [2.5, 60], [3, 64], [3.5, 60]]);
    for (let b = 1; b <= 16; b++) { const q = broken([1, 2, 3], b); expect(new Set(q.map(x => x.m)).size).toBe(3); expect(new Set(q.map(x => x.at)).size).toBe(q.length); for (const x of q) { expect(x.beats).toBeGreaterThan(0); expect(x.at + x.beats).toBeLessThanOrEqual(b + 1e-6); } }
    const s = [{ notes: [55, 60, 64], beats: 2, broken: true }, { notes: [40, 47, 52], beats: 1 }], p = schedule(s, 0, 4); expect(p.notes.map(n => n.ms.length)).toEqual([1, 1, 1, 1, 3]); expect(p.end).toBe(3); expect(schedule(s, 1, 4).notes.map(n => [n.at, ...n.ms])).toEqual([[0, 64], [0.5, 60], [1, 40, 47, 52]]);
  });
  it('stays a triad in another key, all twelve, open strings or not', () => { for (const [k, g] of [['C/E', 'xxx988'], ['C/G', 'xx555x'], ['G', 'xx543x'], ['C/E', 'xx201x'], ['C/E', 'xxx-12-13-12']]) for (const to of ['Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']) { const s = [{ name: k, beats: 4, grip: readSong(`${k.replace('/', '/')}.4.${g}`, 4)[0].grip }]; if (!s[0].grip || !isTriad(s[0])) continue; const m = moveSong(s, 'C', to); expect(isTriad(m[0]), `${k} ${g} in ${to}: ${m[0].name} ${gripText(gripOf(m[0])!)}`).toBe(true); } });
});

describe('a song strummed (F212, DO-21)', () => {
  const G = [43, 47, 50, 55, 59, 67], bar = (id: string, m = 4) => strokes(patternOf(id), m), say = (id: string, m = 4) => bar(id, m)!.map(s => (s.up ? 'U' : 'D') + (s.at + 1)).join(' ');
  it('each pattern fills its bar, and the hand swings evenly: down on the beat, up between', () => {
    for (const p of PATTERNS) for (const m of [3, 4] as const) { const b = p.bar[m]; if (!b) continue; expect(b.length % m, p.id).toBe(0); expect([2, 4]).toContain(b.length / m); expect(b[0]).toBe('D'); [...b].forEach((x, i) => { if (x !== '-') expect(x, `${p.id} ${m} ${i}`).toBe(i % 2 ? 'U' : 'D'); }); }
    expect(say('usual')).toBe('D1 D2 U2.5 U3.5 D4 U4.5'); expect(say('usual', 3)).toBe('D1 D2 U2.5 D3 U3.5'); expect(say('sixteenths')).toBe('D1 U1.75 D2 U2.25 D2.5 U3.25 D3.5 U3.75 D4'); expect(bar('once')).toBeNull();
    expect(patternOf('nothing such').id).toBe(STRUM); expect(nameOf(patternOf('usual'), 3)).toBe('Down, down-up, down-up');
  });
  it('a chord is struck where it begins, goes on with the bar, and stops with its time', () => {
    const at = (start: number, beats: number, from = 0) => strummed(G, start, beats, bar('usual')!, 4, from).map(h => (h.up ? 'U' : 'D') + h.at).join(' ');
    expect(at(0, 4)).toBe('D0 D1 U1.5 U2.5 D3 U3.5'); expect(at(2, 2)).toBe('D0 U0.5 D1 U1.5'); expect(at(1, 1)).toBe('D0 U0.5'); expect(at(3, 5)).toBe('D0 U0.5 D1 D2 U2.5 U3.5 D4 U4.5'); expect(at(0, 4, 2.2)).toBe('D2.2 U2.5 D3 U3.5');
  });
  it('an upstroke catches the treble; the bass rings on under it, and no string is silent before it is struck again', () => {
    const hs = strummed(G, 0, 4, bar('usual')!, 4); expect(hs[2].ms).toEqual([50, 55, 59, 67]); expect(hs[1].rings.slice(0, 2)).toEqual([2, 2]); expect(hs[1].rings[5]).toBe(0.5);
    for (const m of G) { let t = 0; for (const h of hs) { const k = h.ms.indexOf(m); if (k < 0) continue; expect(h.at).toBeCloseTo(t); t = h.at + h.rings[k]; } expect(t).toBe(4); }
  });
  it('shuffled, what falls between the beats comes late, long and short 2 to 1, and what falls on them stays (F213)', () => {
    const at = (id: string, m = 4) => strokes(patternOf(id), m, true)!.map(s => Math.round(s.at * 300) / 300); expect(at('eighths')).toEqual([0, 0.67, 1, 1.67, 2, 2.67, 3, 3.67].map(x => Math.round(x * 3) / 3).map(x => Math.round(x * 300) / 300)); expect(at('downs')).toEqual([0, 1, 2, 3]); expect(strokes(patternOf('once'), 4, true)).toBeNull();
    for (const p of PATTERNS) for (const m of [3, 4]) { const a = strokes(p, m), b = strokes(p, m, true); a?.forEach((s, i) => { expect(b![i].up).toBe(s.up); if (s.up) expect(b![i].at).toBeGreaterThan(s.at); else expect(b![i].at).toBeCloseTo(s.at); }); }
    const tri = broken([55, 60, 64], 2, true); expect(tri.map(x => x.at)).toEqual([0, expect.closeTo(2 / 3), 1, expect.closeTo(5 / 3)]); expect(broken([55, 60, 64], 2).map(x => x.at)).toEqual([0, 0.5, 1, 1.5]);
  });
  it('in time: from the bar as written, the metronome unmoved; struck once, as before', () => {
    const s = { notes: G, beats: 4, strum: bar('eighths') }, p = schedule([{ notes: null, beats: 4 }, s, { ...s, start: 4 }], 0, 4); expect(p.notes.map(n => n.at)).toEqual([...Array(16).keys()].map(i => 4 + i / 2)); expect(p.end).toBe(12); expect(p.clicks).toHaveLength(12);
    expect(schedule([{ notes: G, beats: 4, strum: null }], 0, 4).notes).toEqual([{ at: 0, beats: 4, ms: G }]);
    expect(schedule([{ notes: [55, 60, 64], beats: 4, strum: bar('eighths'), broken: true }], 0, 4).notes.every(n => n.ms.length === 1)).toBe(true); expect(schedule([s], 1, 4).notes[0].at).toBe(0);
  });
});
describe('what is heard now (DO-5)', () => {
  it('is the clock less the browser’s and the device’s delay, by whichever report says more; a report that makes no sense is left out', () => {
    expect(heard({ currentTime: 10, baseLatency: 0.01, outputLatency: 0.2 }, 0)).toBeCloseTo(9.79);
    expect(heard({ currentTime: 10, baseLatency: 0.01, getOutputTimestamp: () => ({ contextTime: 9.7, performanceTime: 1000 }) }, 1100)).toBeCloseTo(9.8);
    expect(heard({ currentTime: 10, baseLatency: 0.01, getOutputTimestamp: () => ({ contextTime: 0, performanceTime: 0 }) }, 5000)).toBeCloseTo(9.99);
    expect(heard({ currentTime: 10, baseLatency: 0.01, getOutputTimestamp: () => ({ contextTime: 2, performanceTime: 5000 }) }, 5000)).toBeCloseTo(9.99);
  });
});

describe('what a link may carry (DO-6)', () => {
  it('a shape no hand can hold, or past the last fret, is not taken: the chord gets its usual one; a held one is', () => {
    for (const g of ['x-3-14-0-13-0', 'x-3-2-0-1-24']) expect(readSong(`C.4.${g}`, 4)[0].grip, g).toBeUndefined();
    expect(readSong('C.4.x32010', 4)[0].grip).toEqual([null, 3, 2, 0, 1, 0]);
  });
  it('every shape the neck offers in a box comes back from a link as it was', () => {
    for (const n of ['C', 'F♯m', 'B♭7', 'E7♯9', 'Gmaj7', 'Dm7♭5', 'A13', 'F6/9'.replace('/', '')]) { const c = chordOf(n); if (!c) continue; const p = partsOf(c);
      for (const b of boxes(0, false)) for (const v of boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true).filter(x => plays(x.frets, c))) { const s = [{ name: c.name, beats: 4, grip: v.frets }]; expect(readSong(writeSong(s, 4), 4), `${n} ${v.frets}`).toEqual(s); } }
  });
  it('a half-diminished chord keeps the name it was written with', () => { for (const n of ['Dm7♭5', 'Dø7', 'F♯m7♭5']) { const c = chordOf(n)!; expect(readSong(writeSong([{ name: c.name, beats: 4 }], 4), 4)[0].name).toBe(c.name); } });
});

describe('a chord that comes in off the beat (F269, DO-30)', () => {
  const at = (s: Song) => s.slots.map((_, i) => startOf(s.slots, i));
  it('half a beat is kept in an address, and a link without one reads as it did', () => {
    for (const t of ['C.3h_G.4h', 'C.0h_G.3h_Am', 'x2_C.1h_G.2h_end_r.0h_F']) expect(out(song(t)), t).toBe(t);
    expect(song('C.3h').slots[0].beats).toBe(3.5);
    for (const t of ['C.0', 'C.16h', 'C.h', 'C.-1h']) expect(song(t).slots, t).toEqual([]);
  });
  it('pushed, it comes in half a beat early, the one before gives way, and what follows stays; back on the beat, all as it was', () => {
    const s = song('C_G_Am', 1), p = push(s);
    expect(out(p)).toBe('C.3h_G.4h_Am'); expect(at(p)).toEqual([0, 3.5, 8]); expect(canPush(p)).toBe('back'); expect(push(p)).toEqual(s);
    expect(out(push(song('C_r_Am', 2)))).toBe('C_r.3h_Am.4h');
  });
  it('not the first chord, not a rest, not past the longest, and not when only half a beat stands before', () => {
    for (const [t, i] of [['C_G', 0], ['C_r_G', 1], ['C_G.16', 1], ['C.0h_G.0h', 1], ['x2_C_end_G', 1], ['Am.0h_C.16_G', 2]] as const) { const s = song(t, i); expect(canPush(s), t).toBe(null); expect(push(s)).toBe(s); }
  });
  it('lengths and starts go by halves, and every later chord keeps its beat', () => {
    expect(out(setLength(song('C_G_Am'), 3.5))).toBe('C.3h_r.0h_G_Am'); expect(out(setLength(song('C_G_Am'), 4.5))).toBe('C.4h_G.3h_Am');
    expect(out(setStart(song('C_G_Am', 1), 4.5))).toBe('C.3h_G.4h_Am'); expect(out(setLength(song('C'), 0.1))).toBe('C.0h');
  });
  it('split: at the barline, else on a beat, a single beat in its two halves', () => {
    expect(out(split(song('C.3h_G.4h', 1), 4))).toBe('C.3h_G.0h_G'); expect(out(split(song('C.3h_G.2h', 1), 4))).toBe('C.3h_G.0h_G.2'); expect(out(split(song('C.1'), 4))).toBe('C.0h_C.0h'); expect(out(split(song('C.0h'), 4))).toBe('C.0h');
  });
  it('the metronome stays on the beat, and the push is struck where it stands: halfway straight, a third before the beat in a shuffle', () => {
    const s = push(song('C_G', 1)).slots, plan = (x: typeof s, shuffle: boolean) => schedule(passes(x).map(p => ({ notes: [48, 52, 55, 60], beats: x[p.i].beats, start: p.start, strum: strokes(patternOf('eighths'), 4, shuffle)! })), 0, 4);
    for (const [x, sh, when] of [[s, false, 3.5], [swungSlots(s), true, 3 + 2 / 3]] as const) { const p = plan(x, sh);
      expect(p.clicks.map(c => +c.at.toFixed(6))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(p.clicks.filter(c => c.first).map(c => +c.at.toFixed(6))).toEqual([0, 4]);
      const hits = [...new Set(p.notes.map(n => +n.at.toFixed(3)))]; expect(hits.some(h => Math.abs(h - when) < 0.03), `${hits}`).toBe(true); expect(p.end).toBeCloseTo(8); }
  });
  it('a triad played one note at a time keeps inside an odd length', () => { for (const b of [0.5, 1.5, 3.5, 4.5]) for (const sh of [false, true]) { const n = broken([60, 64, 67], b, sh); expect(n.length, `${b}`).toBeGreaterThan(0); for (const x of n) { expect(x.at).toBeLessThan(b); expect(x.at + x.beats).toBeLessThanOrEqual(b + 1e-6); } } });
  it('in a shuffle a triad pushed is on the beat with its second note; with sixteenths the eighths stay even, the push halfway', () => {
    expect(broken([1, 2, 3], 4 + 1 / 3, true, true, 4.5).slice(0, 5).map(x => +(x.at + 2 / 3).toFixed(3))).toEqual([0.667, 1, 1.667, 2, 2.667]);
    expect(broken([1, 2, 3], 1 + 1 / 3, true, true, 1.5).map(x => +x.at.toFixed(3))).toEqual([0, 0.333, 1]);
    const s = push(song('C_G', 1)).slots, on = (strum: string) => +timed(s, passes(s), { meter: 4, strum, flat: false, shuffle: true })[0].beats.toFixed(3); expect(on('sixteenths')).toBe(3.5); expect(on('usual')).toBe(3.667); expect(on('once')).toBe(3.667);
  });
  it('said as a player says it', () => expect([0.5, 1, 1.5, 4].map(beatsSaid)).toEqual(['½ beat', '1 beat', '1½ beats', '4 beats']));
});

describe('strums of one’s own (F276, DO-32)', () => {
  const G = [43, 47, 50, 55, 59, 67], of = (id: string, start: number, beats: number, meter = 4) => strummed(G, start, beats, strokes(patternOf(id), meter)!, meter, 0, patternOf(id).own).map(h => `${h.dead ? 'x' : h.up ? 'U' : 'D'}${h.at}`).join(' ');
  it('is played as drawn: a rest on the first beat is a rest, a muted stroke stops every string; a chord pushed in, or met by no stroke, is struck where it begins', () => {
    expect(of('-D-D-D-D', 0, 4)).toBe('D0.5 D1.5 D2.5 D3.5'); expect(of('D-dU-UdU', 0, 4)).toBe('D0 x1 U1.5 U2.5 x3 U3.5'); expect(of('--D---D-', 3.5, 4.5)).toBe('D0 D1.5 D3.5'); expect(of('D-------', 2, 2)).toBe('D0');
    const h = strummed(G, 0, 4, strokes(patternOf('D-d-----'), 4)!, 4, 0, true); expect(h[0].rings).toEqual([1, 1, 1, 1, 1, 1]);
    // (the standard ones strike each chord as it comes in)
    expect(of('usual', 2, 2)).toBe('D0 U0.5 D1 U1.5');
  });
  it('F294: a strum two bars long: the last stroke rings over the barline till its strings are struck again, and only while the chord stays', () => {
    const s = (notes: number[] | null, id: string, start: number, beats = 4) => ({ notes, beats, start, strum: strokes(patternOf(id), 4), exact: true }), plan = (...x: ReturnType<typeof s>[]) => schedule(x, 0, 4).notes;
    const p = plan(s(G, 'D-DUDUD-', 0), s(G, '-UDUDUDU', 4)), last = p.find(n => n.at === 3)!, up = p.find(n => n.at === 4.5)!;
    expect(p.map(n => n.at)).toEqual([0, 1, 1.5, 2, 2.5, 3, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]); expect(last.rings).toEqual([2, 2, 1.5, 1.5, 1.5, 1.5]);      // (the bass till the downstroke on 2)
    for (const m of G) { let t = 0; for (const n of p) { const k = n.ms.indexOf(m); if (k < 0) continue; expect(n.at, `${m}`).toBeCloseTo(t); t = n.at + n.rings![k]; } expect(t).toBe(8); }
    expect(up.up).toBe(true); expect(up.loud).toBe(p.find(n => n.at === 1.5)!.loud); expect(up.ms).toHaveLength(4);      // (an upstroke like any other, no accent)
    // (another chord, a rest or a muted stroke ends it; over three bars it goes on; a bar begun inside changes nothing after it)
    const A = G.map(m => m + 2), end = (x: ReturnType<typeof plan>) => { const n = x.find(h => h.at === 3)!; return n.at + Math.max(...n.rings!); };
    expect(end(plan(s(G, 'D-DUDUD-', 0), s(A, '-UDUDUDU', 4)))).toBe(4); expect(end(plan(s(G, 'D-DUDUD-', 0), s(null, '-UDUDUDU', 4)))).toBe(4); expect(end(plan(s(G, 'D-DUDUD-', 0), s(G, '-u-U-U-U', 4)))).toBe(4.5); expect(end(plan(s(G, 'D-DUDUD-', 0), s(G, '-------U', 4), s(G, 'D-------', 8)))).toBe(8);
    expect(schedule([s(G, 'D-DUDUD-', 0), s(G, '-UDUDUDU', 4)], 2.5, 4).notes.find(n => n.at === 0.5)!.rings).toEqual(last.rings);
  });
  it('F296: a strum in a bar of any length is put together in threes and fours; one’s own says its beats, and is cut or begun again', () => {
    const say = (id: string, n: number) => barIn(patternOf(id), n); expect(say('usual', 8)).toBe('D-DU-UDUD-DU-UDU'); expect(say('usual', 5)).toBe('D-DUDUD-DU'); expect(say('usual', 6)).toBe('D-DUDUD-DUDU'); expect(say('usual', 7)).toBe('D-DU-UDUD-DUDU'); expect(say('usual', 2)).toBe('D-DU'); expect(say('once', 8)).toBeNull();
    for (const p of PATTERNS) for (let n = 1; n <= 12; n++) { const b = barIn(p, n); if (b) expect(b.length % n, `${p.id} ${n}`).toBe(0); }
    expect(readOwn('8:D-DUDUD--UDUDUDU')).toEqual({ beats: 8, bar: 'D-DUDUD--UDUDUDU' }); expect(readOwn('D-DUDUD--UDUDUDU')!.beats).toBe(4); for (const bad of ['8:D-DU', '13:' + 'D'.repeat(26), ':D-DU-UDU', '0:', '5:D']) expect(isOwn(bad), bad).toBe(false);
    expect(ownId('D-DU', 2)).toBe('2:D-DU'); expect(ownId('D-DU-UDU', 4)).toBe('D-DU-UDU'); expect(inMeter('8:D-DUDUD--UDUDUDU', 6)).toBe('D-DUDUD--UDU'); expect(inMeter('D-DU-UDU', 8)).toBe('D-DU-UDUD-DU-UDU');
  });
  it('F296: a song whose meter changes: its bars, the metronome’s first beats, a pushed chord bringing the new count; kept in a link, through edits', () => {
    const row = 'G.8_G.7h_m.6_C.6h_D.6_m_G.8', s = readSong(row, 8), bs = barsOf(s, 8); expect([0, 1, 2, 3, 4, 5].map(i => [bs.nth(i).a, bs.nth(i).len])).toEqual([[0, 8], [8, 8], [16, 6], [22, 6], [28, 8], [36, 8]]); expect(writeSong(s, 8)).toBe(row.replace(/G\.8/g, 'G'));
    for (const b of [0, 7.5, 15.5, 16, 21.9, 22, 28, 40]) { const k = bs.at(b); expect(k.a <= b && b < k.a + k.len, `${b}`).toBe(true); }
    expect(schedule(passes(s).map(p => ({ notes: null, beats: s[p.i].beats, start: p.start })), 0, bs).clicks.filter(c => c.first).map(c => c.at)).toEqual([0, 8, 16, 22, 28]);
    expect(meterRun(s, 2)).toEqual([2, 3]); const all = (x: Song) => { const y = barsOf(x.slots, 8), n: number[] = []; for (let k = y.nth(0); k.a < lengthOf(x.slots); k = y.nth(k.i + 1)) n.push(k.len); return n; };
    const at = (i: number) => ({ slots: s, at: i }); expect(all(meterSpan(at(2), 2, 3, 8, 8))).toEqual([8, 8, 8, 8, 8]); expect(all(remove(at(3)))).toEqual([8, 8, 6, 8]); expect(all(clear(at(3)))).toEqual([8, 8, 6, 6, 8]); expect(all(put(at(3), [{ name: 'E', beats: 6 }]))).toEqual([8, 8, 6, 6, 6, 8]); expect(all({ slots: moveSong(s, 'C', 'D'), at: 0 })).toEqual([8, 8, 6, 6, 8]);
    expect(split({ slots: readSong('m.6_G.12', 8), at: 0 }, 8).slots.map(x => x.beats)).toEqual([6, 6]); expect(readSong('m.13_G.4', 4)[0].meter).toBeUndefined(); expect(readSong('m.4_G', 4)[0].meter).toBeUndefined();
  });
  it('F296: a strum with no stroke in it strikes nothing: the chord before rings on over the barline', () => {
    const s = readSong('s.8:D-DUDUD---------_G_m.2_s.2:----_G.2_s_G.2', 8), n = schedule(timed(s, passes(s), { meter: 8, strum: 'downs', flat: true, shuffle: false }), 0, barsOf(s, 8)).notes; expect(n.map(x => x.at)).toEqual([0, 1, 1.5, 2, 2.5, 3, 10, 11]); expect(Math.max(...n[5].rings!)).toBe(7);
  });
  it('F311: a chord held on over a barline is struck where the playing starts in it, and where what it was held from is gone', () => {
    const at = (slots: Slot[], from = 0) => schedule(timed(slots, passes(slots), { meter: 4, strum: 'usual', flat: true, shuffle: false }), from, 4).notes.map(n => n.at + from).join(' '), two = readSong('C.4_s.--------_C.4_s_G.4', 4);
    expect(holdsOn(two, 1)).toBe(true); expect(at(two)).toBe('0 1 1.5 2.5 3 3.5 8 9 9.5 10.5 11 11.5'); expect(at(two, 4)).toBe('4 8 9 9.5 10.5 11 11.5'); expect(at(two, 5)).toBe('5 8 9 9.5 10.5 11 11.5');
    const cut = (s: Slot[]) => cutLoose(s), am = cut(change({ slots: two, at: 0 }, { name: 'Am', grip: undefined }).slots); expect(am[1].strum).toBe('once'); expect(at(am)).toContain(' 4 8'); expect(cut(two)).toBe(two);
    expect(cut(removeSpan({ slots: two, at: 0 }, 0, 0).slots)[0].strum).toBe('once'); expect(cut(change({ slots: two, at: 0 }, { grip: readGrip('x35553')! }).slots)[1].strum).toBe('once');
    expect(at(readSong('C.4_x2_s.--------_C.4_s_G.4_end', 4))).toContain(' 12 ');      // (the second time round, after G: struck)
  });
  it('F295: slid into only from a shape the hand can slide from, and struck where nothing rings: begun there, the second time round, after another chord', () => {
    expect(slideOf([null, 3, 2, 0, 3, 3], [null, 5, 4, 0, 5, 5])).toBe(2); expect(slideOf([null, 5, 4, 0, 5, 5], [null, 3, 2, 0, 3, 3])).toBe(-2); for (const g of [[null, 3, 2, 0, 1, 0], [3, 5, 4, 0, 5, 5], [null, 5, 5, 0, 5, 5], [null, 3, 2, 0, 3, 3]]) expect(slideOf([null, 3, 2, 0, 3, 3], g)).toBe(0);
    const at = (row: string, from = 0) => { const s = readSong(row, 4); return schedule(timed(s, passes(s), { meter: 4, strum: 'D-D-D-D-', flat: true, shuffle: false }), from, 4).notes.map(n => n.at + from).join(' '); }, A = 'Cadd9.4.x32033', B = 's.--D-D-D-_D F# G E A.4.x54055.sl';
    expect(at(`${A}_${B}`)).toBe('0 1 2 3 5 6 7'); expect(at(`${A}_${B}`, 4)).toBe('4 5 6 7'); expect(at(`G_${B}`)).toBe('0 1 2 3 4 5 6 7'); expect(at(`x2_${A}_${B}_end`)).toBe('0 1 2 3 5 6 7 8 9 10 11 13 14 15'); expect(at('Cadd9.4.x32033_s.once_D F# G E A.4.x54055.sl')).toBe('0 1 2 3');
    expect(writeSong(readSong(`${A}_${B}`, 4), 4)).toBe(`${A}_${B}`.replace('D F# G E A', 'Dadd9add11')); expect(readSong('C.4.x32010.sl', 4)[0].slid).toBe(true); expect(slidBy(readSong('C.4.x32010.sl', 4), 0)).toBe(0);
  });
  it('F294: a chord that comes in on an upstroke is struck on every string, its bass with it', () => {
    const h = strummed(G, 3.5, 4.5, strokes(patternOf('-UDUDUDU'), 4)!, 4, 0, true); expect(h[0]).toMatchObject({ at: 0, up: true, loud: 1 }); expect(h[0].ms).toEqual(G); expect(h[1].at).toBe(1); expect(h[1].ms).toHaveLength(4); expect(h[1].loud).toBeLessThan(0.7);
  });
  it('keeps its first beats in three, and plays its last one again in four', () => { expect(inMeter('D-DU-UDU', 3)).toBe('D-DU-U'); expect(inMeter('D-DUdU', 4)).toBe('D-DUdUdU'); expect(inMeter('D---D-DUD---D-DU', 3)).toHaveLength(12); });
  it('a passage has its own, kept in the address, by edits, in copies and another key; what is put between its chords joins it', () => {
    const s = song('C_Am_F_G', 0), own = strumSpan(s, 1, 2, 'D-dU-UdU'), row = 'C_s.D-dU-UdU_Am_F_s_G'; expect(writeSong(own.slots, 4)).toBe(row); expect(readSong(row, 4)).toEqual(own.slots); expect(strumSpan(own, 0, 3, '')).toEqual({ ...s });
    expect(readSong('s.nonsense_C_s.DUDU_F', 4).some(x => x.strum)).toBe(false);
    const put1 = put({ ...own, at: 1 }, [{ name: 'Dm', beats: 4 }]); expect(writeSong(put1.slots, 4)).toBe('C_s.D-dU-UdU_Am_Dm_F_s_G'); expect(writeSong(clear({ ...own, at: 1 }).slots, 4)).toBe('C_s.D-dU-UdU_r_F_s_G'); expect(writeSong(split({ ...own, at: 1 }, 4).slots, 4)).toBe('C_s.D-dU-UdU_Am.2_Am.2_F_s_G'); expect(writeSong(moveSong(own.slots, 'C', 'D'), 4)).toMatch(/^D_s\.D-dU-UdU_Bm_G_s_A$/);
  });
  it('a shuffle swings a passage by its own strum: a push in sixteenths stays on the even "and"', () => { const s = readSong('C.3h_s.sixteenths_F.4h', 4); expect(swungSlots(s, 'usual').map(x => x.beats)).toEqual([3.5, 4.5]); expect(swungSlots(readSong('C.3h_F.4h', 4), 'usual')[0].beats).toBeCloseTo(3 + 2 / 3); });
  it('a box pressed: the hand’s own stroke, turned, muted, empty; in finer boxes each stroke stands where it stood', () => {
    let b = '--------'; const seen = [0, 1].map(k => [1, 2, 3, 4].map(() => (b = pressed(b, k))[k]).join('')); expect(seen).toEqual(['DUd-', 'UDu-']);
    expect(counted('D-dU-UDU', 4, 4)).toBe('D---d-D---D-D-D-'); expect(counted('D---d-D---D-D-D-', 4, 2)).toBe('D-dU-UDU'); for (const p of PATTERNS) for (const m of [3, 4]) expect(isOwn(barOf(p.id, m)), p.id).toBe(true);
  });
});
describe('F311: no chord stands in a song and is not heard', () => {
  it('every chord the app names, on every root, over its root and its 3rd: its own notes only, all of them where no hand holds them, its bass the lowest', () => {
    const bad: string[] = []; let none = 0;
    for (const sym of [...CHORD_TYPES.map(t => t.sym), ...SYMBOLS]) for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const inv of [false, true]) { const c0 = chordOf(r + sym)!, c = inv ? chordOf(`${c0.name}/${c0.notes[1]}`)! : c0, s = { name: c.name, beats: 4 }, ms = heardAs(s), own = new Set(c.notes.map(pcOf));
      if (!gripOf(s)) none++; if (!ms || ms.some((m, i) => !own.has(m % 12) || i > 0 && m <= ms[i - 1] && !gripOf(s)) || ms[0] % 12 !== pcOf(c.bass ?? c.root) || !gripOf(s) && (new Set(ms.map(m => m % 12)).size !== own.size || ms[ms.length - 1] > 76)) bad.push(`${c.name}: ${ms}`); }
    expect(bad).toEqual([]); expect(none).toBeGreaterThan(10);
  });
});
describe('F311: a song moved to another key', () => {
  it('every note of a chord with no name moves, letter by letter, and it is heard', () => {
    for (const [n, want] of [['D F♯ G E', 'E G♯ A F♯'], ['C D♭ E', 'D E♭ F♯'], ['Dadd9add11', 'Eadd9add11'], ['Am7/G', 'Bm7/A'], ['C6/9', 'D6/9']]) { const [m] = moveSong([{ name: chordOf(n)!.name, beats: 4 }], 'C', 'D'); expect(m.name).toBe(want); expect(heardAs(m), want).not.toBe(null); }
    const back = moveSong(moveSong([{ name: 'D F♯ G E', beats: 4 }], 'G', 'E♭'), 'E♭', 'G')[0].name; expect(back).toBe('D F♯ G E');
  });
});
describe('F312: the shape a chord is given when none was chosen', () => {
  const g = (n: string) => gripText(usualGrip(chordOf(n)!)!), ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], SYMS = [...new Set([...CHORD_TYPES.map(t => t.sym), ...SYMBOLS, '5'])];
  it('is the one players know, near the nut where there is one, a slash chord on a real bass, a power chord on the low strings', () => {
    const want: Record<string, string> = { A9: 'x02423', G9: '3x0201', E9: '020102', E13: '020120', D13: 'x57577', Amaj9: 'x02424', Dadd9: 'x54230', 'F/G': '3x3211', 'E/G♯': '4x2400', 'F/C': 'x33211', 'D/A': 'x00232', 'E♭/B♭': 'x11343', 'D♭m/A♭': '446654', 'A♭m/E♭': 'x66444', 'Bm/F♯': '224432',
      G5: '355xxx', 'A♭5': '466xxx', 'E♭5': 'x688xx', E5: '022xxx', 'C7♯5♯9': 'x32344', 'C7♯9♭13': 'x32344', 'C7♯9': 'x3234x', 'F♯m(maj7)': '243222', 'C°': 'x3454x', 'D°': 'xx0131', 'Em/B': 'x22000', 'E/B': 'x22100', 'G/D': 'xx0003', 'A♭+': 'xx6554', Dadd9add11: 'x54055' };
    for (const [n, x] of Object.entries(want)) expect(g(n), n).toBe(x);
  });
  it('is on four strings or more wherever a hand can, and a chord the neck can draw in some key always has one', () => {
    const thin: string[] = [], none: string[] = [], all = Array.from({ length: 12 }, (_, k) => boxes(k, false));
    for (const sym of SYMS) for (const r of ROOTS) for (const n of [null, ...chordOf(r + sym)!.notes.slice(1)]) { const c = chordOf(r + sym + (n ? `/${n}` : ''))!, x = usualGrip(c); if (x && c.notes.length > 2 && x.filter(f => f !== null).length < 4) thin.push(c.name); if (!x && all.some(bs => shapesInBoxes(c, bs, false).some(l => l.some(v => fingersFor(v.frets) && plays(v.frets, c))))) none.push(c.name); }
    expect(thin.filter(n => !/add11/.test(n))).toEqual([]); expect(none).toEqual([]);
  }, 60000);
  it('is no triad: only a shape the user chose is played a note at a time', () => { for (const n of ['E/G♯', 'Badd11/E', 'D♭m/A♭', 'C']) expect(isTriad({ name: n, beats: 4 }), n).toBe(false); expect(isTriad({ name: 'F', beats: 4, grip: readGrip('xx321x')! })).toBe(true); });
  it('a chord no hand holds is laid on the strings, within five frets, and heard as it is written', () => {
    let n = 0; for (const c of ['Cm11/G', 'C11/E', 'Cm9/G', 'E7♯9/B', 'Fmaj13/C'].map(x => chordOf(x)!)) { const s = { name: c.name, beats: 4 }, w = writtenOn(s)!, on = w.filter((f): f is number => f !== null); expect(gripOf(s), c.name).toBe(null); n++; expect(Math.max(...on) - Math.min(...on), c.name).toBeLessThan(5); expect(plays(w, c), c.name).toBe(true); expect(new Set(on.map((_, i) => heardAs(s)![i] % 12)).size, c.name).toBe(new Set(c.notes.map(pcOf)).size); }
    expect(n).toBe(5);
  });
});
describe('F312: a song in another key is spelled as charts are', () => {
  const to = (names: string, from: string, key: string) => moveNames(names.split(' '), from, key).join(' ');
  it('no chord on F♭, C♭, E♯, B♯ or a double sharp or flat, from any key to any other', () => {
    for (const from of KEYS) for (const key of KEYS) if (from.kind === key.kind) for (const n of moveNames(['C', 'D♭7', 'D♯°7', 'E♭', 'F♯ø7', 'G/B', 'A♭7', 'B♭7/A♭'], from.tonic, key.tonic)) expect(/^(F♭|C♭|E♯|B♯|.♯♯|.♭♭|.?[𝄪𝄫])/.test(n) || /[𝄪𝄫]/.test(n), `${n}, ${from.tonic} to ${key.tonic}`).toBe(false);
  });
  it('the bossa, the blues and the slash chords a player found wrong', () => {
    expect(to('Fmaj7 G♭7 A♭°7 Gm7 C7/E', 'F', 'E♭')).toBe('E♭maj7 E7 G♭°7 Fm7 B♭7/D'); expect(to('A7 D7 E♭°7 F♯7 Bm7 E7', 'A', 'E♭')).toBe('E♭7 A♭7 A°7 C7 Fm7 B♭7'); expect(to('A7 D7 E♭°7', 'A', 'B♭')).toBe('B♭7 E♭7 E°7');
    expect(to('A/C♯', 'F', 'F♯')).toBe('B♭/D'); expect(to('F/A C7/E', 'F', 'F♯')).toBe('F♯/A♯ C♯7/E♯'); expect(to('G7/B', 'C', 'E')).toBe('B7/D♯');
  });
});
