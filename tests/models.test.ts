// The models by themselves (ARCH D9, F337; SAY-10): what a note, a scale, a key, a numeral, a chord, a pitch and a shape are, worked out a second time by another
// arithmetic. Here a written note is its place on the line of 5ths (… F C G D A E B F♯ …), which no model uses: one number that says both the letter and the
// fret, so a mistake in either count shows. Every note, every interval, every key, every chord the app knows.
import { describe, expect, it } from 'vitest';
import { CHORD_TYPES, chordOn } from '../src/models/chordTypes';
import { SYMBOLS, chordOf } from '../src/models/chordText';
import { usualGrip } from '../src/models/instrument';
import { calledIn, nameIn, noteIn, notesIn } from '../src/models/naming';
import { INTERVALS, TWIN, USUAL, degreeOver, intervalNote, isDouble, isOdd, pcOf, plainName, pretty, rootIn, spellUp, writtenOut } from '../src/models/note';
import { numeralAt, numeralFor, partsOfNumeral } from '../src/models/numerals';
import { STRING_NAMES, TUNING, midiHz, midiOf, pitchName, pitches } from '../src/models/pitch';
import { MODE, MODE_NAMES, WRITTEN_MAJOR, WRITTEN_MINOR, keyBySignature, keyNotes, tonicName, type Key } from '../src/models/scales';

// the line of 5ths: F −1, C 0, G 1 …; a sharp is 7 further on, a flat 7 back
const LINE = 'FCGDAEB';
const at = (n: string) => LINE.indexOf(n[0]) - 1 + 7 * ([...writtenOut(n).slice(1)].reduce((s, c) => s + (c === '♯' ? 1 : -1), 0));
const on = (k: number) => { const i = ((k + 1) % 7 + 7) % 7, acc = Math.floor((k + 1) / 7); return LINE[i] + (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc)); };
const fretOn = (k: number) => ((7 * k) % 12 + 12) % 12;
/** an interval's place on the line, by its name over the major scale */
const STEP: Record<string, number> = { '1': 0, '2': 2, '3': 4, '4': -1, '5': 1, '6': 3, '7': 5, '9': 2, '11': -1, '13': 3 };
const step = (d: string) => STEP[writtenOut(d).replace(/[♯♭]/g, '')] + 7 * [...writtenOut(d)].reduce((s, c) => s + (c === '♯' ? 1 : c === '♭' ? -1 : 0), 0);
const NOTES = Array.from({ length: 29 }, (_, i) => on(i - 14));                     // C♭♭ … B♯♯
const KEYS: Key[] = [...Array(12).keys()].flatMap(r => [{ tonic: tonicName(r, ''), kind: '' as const }, { tonic: tonicName(r, 'm'), kind: 'm' as const },
  ...MODE_NAMES.map(mode => ({ tonic: tonicName(r, MODE[mode].kind, mode), kind: MODE[mode].kind, mode }))]);
/** a scale's place on the line: seven notes side by side, from the tonic's reach to the left */
const LEFT: Record<string, number> = { '': -1, m: -4, dorian: -3, phrygian: -5, lydian: 0, mixolydian: -2 };
const SIDE = (k: Key) => at(k.tonic) + LEFT[k.mode ?? k.kind];

describe('the models, worked out a second time on the line of 5ths (F337, SAY-10)', () => {
  it('a note is the fret its letter and accidentals say, in every spelling, and back', () => {
    for (const n of NOTES) { expect(pcOf(n), n).toBe(fretOn(at(n))); expect(pcOf(pretty(n)), n).toBe(fretOn(at(n))); expect(writtenOut(pretty(n))).toBe(n); }
    for (const [i, n] of USUAL.entries()) expect(pcOf(n)).toBe(i);
    for (const [a, b] of Object.entries(TWIN)) { expect(pcOf(a)).toBe(pcOf(b)); expect(Math.abs(at(a) - at(b))).toBe(12); }
  });
  it('an interval up from any note lands on the right letter and the right fret, and is named back', () => {
    for (const n of NOTES.filter(x => x.length < 3)) for (const [d, [s, f]] of Object.entries({ '♭2': [1, 1], '2': [1, 2], '♯2': [1, 3], '♭3': [2, 3], '3': [2, 4], '4': [3, 5], '♯4': [3, 6], '♭5': [4, 6], '5': [4, 7], '♯5': [4, 8], '♭6': [5, 8], '6': [5, 9], '♭7': [6, 10], '7': [6, 11] } as Record<string, [number, number]>)) {
      const up = spellUp(n, s, f); expect(writtenOut(up), `${d} above ${n}`).toBe(on(at(n) + step(d))); expect(degreeOver(n, up), `${n} to ${up}`).toBe(d);
    }
    // (the guitarist's twelve, a plain name for one that would take a double)
    for (const n of USUAL) INTERVALS.forEach((d, k) => { const x = intervalNote(n, k); expect(pcOf(x), `${d} of ${n}`).toBe((pcOf(n) + k) % 12); expect(isDouble(x), `${d} of ${n}: ${x}`).toBe(false); });
  });
  it('a plain name is on the same fret, with no double and on no white key’s neighbor', () => { for (const n of NOTES) { const p = plainName(n); expect(pcOf(p)).toBe(pcOf(n)); expect(isDouble(p) || isOdd(p), `${n}: ${p}`).toBe(false); } });
  it('every key and mode: seven notes side by side on the line, each letter once, and never a double', () => {
    for (const k of KEYS) { const ns = keyNotes(k), want = [0, 1, 2, 3, 4, 5, 6].map(i => on(SIDE(k) + i));
      expect([...ns].sort(), `${k.tonic} ${k.mode ?? k.kind}`).toEqual([...want].sort()); expect(new Set(ns.map(n => n[0])).size).toBe(7); expect(ns.some(isDouble)).toBe(false); expect(ns[0]).toBe(k.tonic); }
  });
  it('a key signature has as many sharps or flats as its key writes', () => {
    for (let n = -7; n <= 7; n++) for (const [from, kind, list] of [['C', '', WRITTEN_MAJOR], ['A', 'm', WRITTEN_MINOR]] as const) {
      const t = keyBySignature(n, from), ns = keyNotes({ tonic: t, kind }); expect(list).toContain(t);
      expect(ns.filter(x => x.includes(n > 0 ? '♯' : '♭')).length, t).toBe(Math.abs(n)); expect(ns.some(x => x.includes(n > 0 ? '♭' : '♯'))).toBe(false); }
  });
  it('in every key a note has one name, the key’s own where it is the key’s, and no name is a double', () => {
    for (const k of KEYS) for (let p = 0; p < 12; p++) { const n = noteIn(p, k), own = keyNotes(k, true).find(x => pcOf(x) === p); expect(pcOf(n)).toBe(p); if (own) expect(n, `${p} in ${k.tonic}`).toBe(own); else expect(isDouble(n), `${n} in ${k.tonic}`).toBe(false); }
    for (const k of KEYS) for (const ps of [[0, 1, 2], [2, 6, 7, 4], [6, 1, 9, 11, 4]]) expect(notesIn(ps, k).map(pcOf)).toEqual(ps);
  });
  it('every chord the app knows, on every root: each note is where its degree puts it', () => {
    for (const r of [...new Set([...USUAL, ...Object.keys(TWIN), 'C♭', 'E♯'])]) for (const c of CHORD_TYPES) { const x = chordOn(r, c); x.notes.forEach((n, i) => expect(writtenOut(n), `${x.formula[i]} of ${x.name}`).toBe(on(at(r) + step(x.formula[i])))); expect(chordOf(x.name)?.notes, x.name).toEqual(x.notes); }
    for (const r of USUAL) for (const s of SYMBOLS) { const x = chordOf(r + s)!; x.notes.forEach((n, i) => expect(writtenOut(n), `${x.formula[i]} of ${x.name}`).toBe(on(at(r) + step(x.formula[i])))); }
  });
  it('a chord is called one thing in a key, on the same frets, whichever of its names it came by', () => {
    for (const k of KEYS) for (const r of USUAL) for (const s of ['', 'm', '7', 'm7', 'maj7', 'ø7', '°7', 'sus4', 'm7/B♭']) { if (s.includes('/') && r !== 'C') continue; const c = chordOf(r + s)!, twin = TWIN[r], n = nameIn(c, k);
      expect(n.notes.map(pcOf).sort()).toEqual(c.notes.map(pcOf).sort()); expect(isDouble(rootIn(n.name))).toBe(false);
      if (twin && !s.includes('/')) { expect(nameIn(chordOf(twin + s)!, k).name, `${twin}${s} in ${k.tonic}`).toBe(n.name); expect(calledIn(twin + s, k)).toBe(n.name); } }
  });
  it('a numeral is written and read back: its letter, its height and its case', () => {
    for (let d = 0; d < 7; d++) for (const off of [-1, 0, 1]) for (const q of ['', 'm', '°', '+'] as const) { const up = (fretOn(step(String(d + 1))) + off + 12) % 12, n = numeralAt(d, up, q), p = partsOfNumeral(n)!; expect([p.letter, p.at, p.lower], n).toEqual([d, up, q === 'm' || q === '°']); }
    for (const k of KEYS) for (const r of keyNotes(k)) for (const q of ['', 'm', '°']) { const n = numeralFor(k, chordOf(r + q)!); if (!n) continue; const p = partsOfNumeral(n)!; expect(p.lower, `${r}${q} in ${k.tonic}: ${n}`).toBe(q !== ''); }
  });
  it('a pitch: its name, its octave by its letter, its hertz, and back', () => {
    for (const [n, m] of [['C4', 60], ['A4', 69], ['B3', 59], ['C♭4', 59], ['B♯3', 60], ['E2', 40], ['G♯3', 56], ['F𝄪4', 67], ['E♭2', 39]] as const) { expect(midiOf(n), n).toBe(m); expect(pitchName(m, [n.replace(/\d/, '')]), n).toBe(n); }
    for (let m = 24; m < 97; m++) for (const n of NOTES.filter(x => pcOf(x) === m % 12)) expect(midiOf(pitchName(m, [n]))).toBe(m);
    expect(midiHz(69)).toBe(440); expect(midiHz(60)).toBeCloseTo(261.6256, 3); expect(midiHz(40)).toBeCloseTo(82.4069, 3);
    expect(TUNING.map((m, i) => pitchName(m, [STRING_NAMES[i]]))).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
  });
  it('a shape: the strings sound the chord’s own notes and no other, its bass the lowest', () => {
    for (const r of USUAL) for (const c of CHORD_TYPES) { const x = chordOf(r + c.sym)!, g = usualGrip(x); if (!g) continue; const ps = pitches(g); expect(ps.every(p => x.notes.some(n => pcOf(n) === p % 12)), `${x.name} ${g}`).toBe(true); expect(ps[0] % 12).toBe(pcOf(x.root)); expect([...ps].sort((a, b) => a - b)[0]).toBe(ps[0]); }
  });
});
