// @vitest-environment happy-dom
// A grip put on the neck by hand, read as a chord (F229; NECK-17).
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { gripPlays, nameGrip, typedGrip } from '../src/view/gripRead';
import { everyGrip } from '../src/models/grips';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { heldBy, holds, inReach, keepFingers, putFinger, THUMB } from '../src/view/myFingers';
import { fingerMoves } from '../src/view/shapeMoves';
import { readSong, writeSong } from '../src/view/song';
import { gripText, readGrip } from '../src/models/instrument';
import { pcOf } from '../src/models/note';
import type { Key } from '../src/models/scales';
import { boxes, boxShapes, partsOf } from '../src/models/voicings';

const spell: Key = { tonic: 'C', kind: '' };
const read = (g: string, now?: string) => nameGrip(readGrip(g)!, spell, now ? chordOf(now) : null);

describe('F232: a shape as it is typed (NECK-17)', () => {
  const got = (t: string) => { const r = typedGrip(t); return 'grip' in r ? gripText(r.grip) : `${r.said}|${r.offers.map(gripText).join(' ')}`; };
  it('six strings from the low E, with a dash, a space, a dot or a comma where a fret has two digits', () => {
    for (const [t, want] of [['133211', '133211'], ['X32010', 'x32010'], ['10-11-12-13-14-12', '10-11-12-13-14-12'], ['10 12 12 11 10 10', '10-12-12-11-10-10'], ['x–10–12–12–12–10', 'x-10-12-12-12-10'], ['xx-10-11-10-13', 'x-x-10-11-10-13'], ['x,3,2,0,1,0', 'x32010']]) expect(got(t), t).toBe(want);
  });
  it('fewer than six is never guessed at: both ways it can be meant are offered, two different chords', () => {
    expect(got('13211')).toBe('5 of 6 strings: write x for one not played|x13211 13211x'); expect(got('0232')).toMatch(/\|xx0232 0232xx$/); expect(got('133')).toMatch(/^3 of 6 strings.*\|$/);
    expect(read('13211x').chord?.name).toBe('FmMaj7'); expect(read('x13211').chord?.name).not.toBe('FmMaj7');
  });
  it('what cannot be a shape says why', () => { expect(got('x8101098')).toMatch(/dash/); expect(got('x-81')).toMatch(/ends at fret 22/); expect(got('C7')).toMatch(/Only fret numbers/); expect(got('1-2-3-4-5-6-7')).toMatch(/7 strings/); });
});
describe('F229: the chord a grip plays (NECK-17)', () => {
  it('the grips players know, by the names they know', () => {
    for (const [g, want] of [['x32010', 'C'], ['x02210', 'Am'], ['200232', 'D/F♯'], ['x32310', 'C7'], ['3x34xx', 'G7'], ['x3233x', 'C9'], ['x02030', 'A7sus4'], ['x7678x', 'E7♯9'], ['x355xx', 'C5'], ['xx55xx', 'C5/G'],
      ['x35xxx', 'C5'], ['x32210', 'Am/C'], ['x35555', 'C6'], ['0x2213', 'Am7/E'], ['x3323x', 'Dm7/C'], ['x02230', 'Asus4'], ['x7878x', 'Eø7'], ['x3211x', 'C+'], ['022100', 'E'], ['320003', 'G'], ['133211', 'F'], ['x24432', 'Bm'], ['xx0232', 'D'], ['x32000', 'Cmaj7'], ['x32030', 'Cadd9'], ['x54055', 'Dadd9add11'], ['x32011', 'Cadd11'], ['3x444x', 'Gmaj7♯5']]) expect(read(g).chord?.name, g).toBe(want);
  });
  it('C E G B A over C is Cmaj7add13, and Am9/C its other name, by hand, typed or in any key; over A it is Am9 (V2T39)', () => {
    expect(read('x32005').chord!.name).toBe('Cmaj7add13'); expect(read('x32005').others).toContain('Am9/C'); for (const [t, n] of [['C E G B A', 'Cmaj7add13'], ['E♭ G B♭ D C', 'E♭maj7add13'], ['A C E G B', 'Am9'], ['E A C G B', 'Am9/E'], ['C E G A', 'C6']] as const) expect(chordOf(t)!.name, t).toBe(n);
  });
  it('a chord keeps its name while its shape is changed and still plays it; else it is read afresh', () => {
    expect(read('32x001', 'G7').chord!.name).toBe('G7'); expect(read('32x001', 'G7').without).toEqual(['5']); expect(read('x32210', 'C6').chord!.name).toBe('C6'); expect(read('x32210').others).toContain('C6');
    expect(read('x32310', 'C').chord!.name).toBe('C7'); expect(read('032010', 'C').chord!.name).toBe('C/E');
  });
  it('notes that make no chord are said as notes, never named for a root that does not sound; one note is no chord', () => {
    for (const g of ['x54030', '000000', 'x3x3xx']) expect(read(g).chord!.unnamed, g).toBe(true);
    expect(read('x3x3xx').chord!.name).toBe('C B♭'); expect(read('x7878x').others.join()).not.toMatch(/C9/); expect(read('x3xxxx').chord).toBe(null); expect(read('x3xxx8').chord).toBe(null); expect(read('xxxxxx').chord).toBe(null);
  });
  it('every shape the neck offers for a chord, read back, is that chord, or that chord is among its other names', () => {
    let n = 0; const bad: string[] = [], syms = [...CHORD_TYPES.map(t => t.sym), '5', '7sus4', '7♯9', '6/9', 'm(maj7)', '9sus4', 'm11', 'maj7♯11'];
    for (const root of ['C', 'E♭', 'F♯', 'A']) for (const sym of syms) for (const inv of [0, 1]) {
      const c0 = chordOf(root + sym)!, c = inv ? chordOf(`${c0.name}/${c0.notes[1]}`)! : c0; if (c.unnamed || inv && /^5$|6\/9|9sus4/.test(sym)) continue; const q = partsOf(c);
      for (const b of boxes(0, false)) for (const v of boxShapes(q.pcs, q.bass, q.optional, b, q.voice, true)) {
        if (!gripPlays(v.frets, c)) continue; n++; const same = (x: string) => { const y = chordOf(x); return !!y && pcOf(y.root) === pcOf(c.root) && pcOf(y.bass ?? y.root) === pcOf(c.bass ?? c.root) && [...new Set(y.notes.map(pcOf))].sort().join() === [...new Set(c.notes.map(pcOf))].sort().join(); };
        const got = nameGrip(v.frets, spell); if (nameGrip(v.frets, spell, c).chord!.name !== c.name) bad.push(`${c.name} loses its name`);
        if (inv && new Set(v.midi.map(m => m % 12)).size < c.notes.length) continue;      // (with a note left out, only over its root)
        if (!got.chord || got.chord.unnamed || !gripPlays(v.frets, got.chord)) bad.push(`${c.name} ${v.frets.map(f => f ?? 'x').join('-')}: ${got.chord?.name}`); else if (!inv && ![got.chord.name, ...got.others].some(same)) bad.push(`${c.name} ${v.frets.map(f => f ?? 'x').join('-')}: ${got.chord.name}, ${got.others}`); } }
    expect(n).toBeGreaterThan(900); expect([...new Set(bad)].slice(0, 40)).toEqual([]);
  });
  it('every grip on the taught list has a name', () => { const bad = everyGrip().filter(g => { const r = nameGrip(g, spell); return !r.chord || r.chord.unnamed; }).map(g => g.map(f => f ?? 'x').join('-')); expect([...new Set(bad)].slice(0, 30)).toEqual([]); });
});
describe('F229: the fingers of a shape, usual or the player’s own (NECK-18)', () => {
  const g = (s: string) => readGrip(s)!, f = (s: string) => [...s].map(k => (k === '-' ? null : k === 'T' ? THUMB : Number(k)));
  it('one finger is at one fret; put on a string at its own fret it lies across, elsewhere the two change places', () => {
    expect(putFinger(g('x32310'), f('-3241-'), 4, 2)).toEqual(f('-3142-')); expect(putFinger(g('133211'), f('134211'), 5, 1)).toEqual(f('134211')); expect(putFinger(g('x02220'), f('--123-'), 3, 1)).toEqual(f('--113-'));
    // (no finger lies across an open string)
    expect(putFinger(g('2x0232'), f('1--243'), 5, 1)).toEqual(f('3--241'));
  });
  it('every finger put on any string of any taught grip leaves a fingering that holds', () => { let n = 0; for (const x of everyGrip()) { const u = heldBy(x); if (!u) continue; for (let s = 0; s < 6; s++) if (x[s]) for (const k of [1, 2, 3, 4, ...(s ? [] : [THUMB])]) { const y = putFinger(x, u, s, k); n++; if (y.some((v, t) => x[t] && !v)) continue; expect(holds(x, y), `${x} ${u} → ${s}:${k} ${y}`).toBe(true); } } expect(n).toBeGreaterThan(500); });
  it('the player’s own stay with the shape, for the neck and the finger travel, and go back to the usual', () => {
    const x = g('x32310'), usual = heldBy(x)!, own = f('-4231-'); keepFingers(x, own); expect(heldBy(x)).toEqual(own); expect(fingerMoves(x, x)!.map(m => m.k)).toEqual([1, 2, 3, 4]); keepFingers(x, null); expect(heldBy(x)).toEqual(usual);
    const none = g('x10331'); expect(heldBy(none)).toBe(null); expect(fingerMoves(none, x)).toBe(null); keepFingers(none, f('-1-342')); expect(heldBy(none)).toEqual(f('-1-342')); expect(fingerMoves(none, x)).not.toBe(null); keepFingers(none, null);
    keepFingers(x, f('-3-41-')); expect(heldBy(x), 'a string without a finger').toEqual(usual);
  });
  it('a shape with no usual fingering keeps its place in the Composer and in a link; one no hand reaches across does not', () => {
    for (const [n, s] of [['B♭', 'x10331'], ['C5', 'x35xxx']]) { const slots = [{ name: n, beats: 4, grip: g(s) }]; expect(readSong(writeSong(slots, 4), 4), n).toEqual(slots); }
    expect(inReach(g('x-3-14-0-13-0'))).toBe(false); expect(inReach(g('x-3-2-0-1-0'))).toBe(true);
  });
});
