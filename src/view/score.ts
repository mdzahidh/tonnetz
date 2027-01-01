// A song of the Composer as a page of music (F122): its bars, and in each the strokes with their written lengths, tied where a
// value runs on, from which the files for other software are written (musicxml.ts, guitarpro.ts; midi.ts takes the times as
// they sound). Pure.
//
// Time is counted in twelfths of a beat, which holds sixteenths (3), eighth triplets (4) and sixteenth triplets (2) whole. A
// shuffle is written as print writes it: even eighths, or sixteenths, and the word at the top.
import { chordOf } from './chordRead';
import { MODE, type ModeName } from './modes';
import { broken } from './play';
import { groups } from './bars';
import { tonicName } from './homeMap';
import { moveNames } from './naming';
import { barsOf, keyIn, repeatAt, slidBy, startOf, writtenOn, type Slot } from './song';
import { pitches } from './instrument';
import { patternOf, strummed, strumOf, swings } from './strum';
import { pcOf } from './theory';
import { oneByOne, type Feel } from './timed';
import { mod } from '../core/cd';
import type { Frets } from './grips';
import { TUNING } from './voicings';

export const UNIT = 12;
export interface Song4 { slots: Slot[]; feel: Feel; bpm: number; title: string; key: { tonic: string; kind: '' | 'm'; mode?: ModeName }; sound: string; /** the shapes are played over a capo at this fret (F314) */ capo?: number }
/** a note: its string (0 the low E), its fret, its pitch, and its name in the chord */
export interface Note { s: number; f: number; m: number; step: string; alter: number; octave: number }
export interface Beat {
  /** where it stands in the bar, and how long: in twelfths of a beat */
  at: number; len: number;
  /** its written value: the note (1 a whole, 4 a quarter, 16 …), dotted or not, one of three in the time of two */
  value: 1 | 2 | 4 | 8 | 16; dot: boolean; trip: boolean;
  /** none: a rest */
  notes: Note[];
  /** the first piece of a stroke, or one held on; held on into the next */
  from: boolean; on: boolean;
  stroke: 'down' | 'up' | null; /** let ring: a triad one note at a time */ ring: boolean; /** the strings muted: written with crosses */ dead: boolean; /** slid into from the beat before, not struck; and the beat it is slid from, on the strings that move (F295) */ slid: boolean; slides: number[];
  /** the slot whose chord starts here */
  chord?: number; /** the chord before ends here, and a rest begins: marked N.C., or a reader holds the chord on through it (V2C14) */ none?: true }
export interface Bar { at: number; len: number; time: [number, number]; open: boolean; /** played so many times, back to the last open one */ times: number; beats: Beat[] }

const FIFTHS: Record<string, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
export const alterOf = (n: string) => [...n.slice(1)].reduce((a, x) => a + (({ '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 } as Record<string, number>)[x] ?? 0), 0);
/** the key signature, in sharps (or flats, below 0) */
export function signature(k: Song4['key']): number { const f = FIFTHS[k.tonic[0]] + 7 * alterOf(k.tonic) + (k.mode ? [0, -2, -4, 1, -1][MODE[k.mode].at] : k.kind ? -3 : 0); return f > 7 ? f - 12 : f < -7 ? f + 12 : f; }

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** a song as it sounds over its capo (F314): the key, and each chord's name there; none on: as it is played */
export interface Over { up: number; key: Song4['key']; name(n: string): string }
export function overCapo({ capo: up = 0, key }: Pick<Song4, 'capo' | 'key'>): Over { if (!up) return { up, key, name: n => n }; const tonic = tonicName(mod(pcOf(key.tonic) + up, 12), key.kind, key.mode); return { up, key: { ...key, tonic }, name: n => moveNames([n], key.tonic, tonic, key.kind)[0] }; }
/** the notes of a shape, from the low string, each called what it is in its chord: E♯ is not F. `up`: over a capo, `name` what it sounds */
export function notesOf(name: string, g: Frets, up = 0): Note[] {
  const own = chordOf(name)!.notes; return g.flatMap((f, s) => { if (f === null) return []; const m = TUNING[s] + f + up, n = own.find(x => pcOf(x) === mod(m, 12))!, alter = alterOf(n); return [{ s, f, m, step: n[0], alter, octave: (m - alter - PC[n[0]]) / 12 - 1 }]; });
}

interface Stroke { at: number; to: number; notes: Note[]; stroke: Beat['stroke']; ring: boolean; dead?: boolean; slid?: boolean; chord?: number; none?: true }
function strokesOf(slots: Slot[], f: Feel, over?: Over): Stroke[] {
  let t = 0; const out: Stroke[] = [], bs = barsOf(slots, f.meter);
  slots.forEach((s, i) => {
    const a = t, to = Math.round((t += s.beats) * UNIT), g = writtenOn(s), at = (x: number) => Math.round((a + x) * UNIT); if (!g || !s.name) { out.push({ at: at(0), to, notes: [], stroke: null, ring: false, ...(!s.name && slots[i - 1]?.name ? { none: true as const } : {}) }); return; }
    const all = over ? notesOf(over.name(s.name), g, over.up) : notesOf(s.name, g), ms = pitches(g), one = oneByOne(s, f), slid = !!slidBy(slots, i) && !one && !oneByOne(slots[i - 1], f) && slots[i - 1].rep === s.rep && !out[out.length - 1].dead, p = patternOf(s.strum ?? f.strum), bar = strumOf(p, false);
    const hits: Omit<Stroke, 'to'>[] = one ? broken(ms, s.beats).map(x => ({ at: at(x.at), notes: [all[ms.indexOf(x.m)]], stroke: null, ring: true }))
      : bar ? strummed(ms, a, s.beats, bar, bs, 0, p.own && (slid || !s.slid), slid).map(h => ({ at: at(h.at), notes: h.up ? all.slice(-h.ms.length) : all, stroke: h.up ? 'up' : 'down', ring: false, dead: h.dead })) : [{ at: at(0), notes: all, stroke: null, ring: false }];
    if (slid && bar && hits[0]?.at !== at(0)) hits.unshift({ at: at(0), notes: all, stroke: null, ring: false }); if (slid) hits[0].slid = !hits[0].stroke;
    // (a strum that begins with a rest: the stroke before is held into it where the chord is the same, as it sounds, F294; not into or out of a repeat)
    const was = slots[i - 1], before = out[out.length - 1], first = hits[0]?.at ?? to; if (first > at(0)) { if (was?.name === s.name && was.rep === s.rep && String(writtenOn(was)) === String(g) && before.notes.length && !before.dead) before.to = first; else hits.unshift({ at: at(0), notes: [], stroke: null, ring: false }); }
    out.push(...hits.map((h, k) => ({ ...h, to: hits[k + 1]?.at ?? to, ...(k ? {} : { chord: i }) })));
  });
  return out;
}
const VALUE: [number, Beat['value'], boolean][] = [[48, 1, false], [36, 2, true], [24, 2, false], [18, 4, true], [12, 4, false], [9, 8, true], [6, 8, false], [3, 16, false]];

/** `over`: its notes as they sound over the capo; else as the shapes are written */
export function scoreOf({ slots, feel }: Pick<Song4, 'slots' | 'feel'>, over?: Over): Bar[] {
  const bs = barsOf(slots, feel.meter), all = strokesOf(slots, feel, over), last = all[all.length - 1]?.to ?? 0; if (!last) return [];
  const reps = [...new Set(slots.flatMap(s => (s.rep ? [s.rep] : [])))].map(r => { const [a, z] = repeatAt(slots, r); return { a: Math.round(startOf(slots, a) * UNIT), z: Math.round((startOf(slots, z) + slots[z].beats) * UNIT), n: r.n }; });
  // (a repeat that starts or ends inside a bar cuts it in two, each with its own count)
  const z0 = bs.at(last / UNIT - 1e-6), end = (z0.a + z0.len) * UNIT, cuts = [...new Set([...Array(z0.i + 2).keys()].map(k => bs.nth(k).a * UNIT).concat(reps.flatMap(r => [r.a, r.z])))].sort((x, y) => x - y);
  const edges = new Set(all.flatMap(x => [x.at, x.to]));
  /** the triplet a point stands in: a beat's three eighths or a half beat's three sixteenths; none where it divides evenly */
  const triplet = (p: number): { a: number; z: number } | null => { const b = Math.floor(p / UNIT) * UNIT, off = [...Array(UNIT - 1).keys()].map(k => k + 1).filter(k => edges.has(b + k)); if (off.every(k => k % 3 === 0)) return null; if (off.every(k => k % 4 === 0)) return { a: b, z: b + UNIT };
    const h = b + (p - b >= 6 ? 6 : 0); return off.some(k => b + k > h && b + k < h + 6 && k % 3) ? { a: h, z: h + 6 } : null; };
  const bars = cuts.slice(0, -1).map((a, k): Bar => {
    const z = cuts[k + 1], len = z - a, beats: Beat[] = [];
    for (const x of [...all, ...(end > last ? [{ at: last, to: end, notes: [], stroke: null, ring: false } as Stroke] : [])]) { let p = Math.max(x.at, a); const to = Math.min(x.to, z);
      while (p < to) {
        const t = triplet(p), o = p % UNIT, own = bs.at(p / UNIT), into = p - own.a * UNIT; let n: number, value: Beat['value'], dot = false;
        if (t) { n = Math.min(to, t.z) - p; const third = (t.z - t.a) / 3; value = t.z - t.a === UNIT ? (n === third ? 8 : 4) : n === third ? 16 : 8; }
        else { let room = to - p; for (let q = Math.floor(p / 6) * 6 + 6; q < p + room; q += 6) if (triplet(q)) room = q - p;      // (up to the first triplet)
          if (o) room = Math.min(room, UNIT - o); else if (into) { let g = 0; for (const n of own.len === 4 ? [2, 2] : groups(own.len)) { g += n * UNIT; if (g > into) break; } room = Math.min(room, g - into); }      // (the middle of a bar of four is always seen, and the parts of a longer one)
          [n, value, dot] = VALUE.find(([v]) => v <= room)!; }
        beats.push({ at: p - a, len: n, value, dot, trip: !!t, notes: x.notes, from: p === x.at, on: p + n < x.to && !!x.notes.length, stroke: p === x.at ? x.stroke : null, ring: x.ring, dead: !!x.dead, slid: !!x.slid && p === x.at, slides: [], ...(p === x.at && x.chord !== undefined ? { chord: x.chord } : {}), ...(p === x.at && x.none ? { none: true as const } : {}) }); p += n;
      } }
    return { at: a, len, time: len % UNIT ? [len / 6, 8] : [len / UNIT, 4], open: reps.some(r => r.a === a), times: reps.find(r => r.z === z)?.n ?? 1, beats };
  });
  bars.flatMap(b => b.beats).forEach((b, i, xs) => { if (b.slid && i) xs[i - 1].slides = b.notes.filter(n => xs[i - 1].notes.some(o => o.s === n.s && o.f !== n.f)).map(n => n.s); });
  return bars;
}
/** what the shuffle swings in each bar, when it is one: a passage's strum may be in sixteenths where the song's is not */
export function swung({ slots, feel: f }: Pick<Song4, 'slots' | 'feel'>, bars: Bar[]): ('eighths' | 'sixteenths' | null)[] {
  let t = 0; const at = slots.map(s => { const a = t * UNIT; t += s.beats; return { a, z: t * UNIT, by: swings(patternOf(s.strum ?? f.strum)) }; });
  return bars.map(b => (!f.shuffle ? null : at.some(s => s.by === 'sixteenths' && s.a < b.at + b.len && s.z > b.at) ? 'sixteenths' : 'eighths'));
}
/** the key each bar is in: a passage's own where it has one (D7), from the bar it holds the start of */
export function keysIn({ slots, key }: Pick<Song4, 'slots' | 'key'>, bars: Bar[]): Song4['key'][] {
  let t = 0; const ends = slots.map(s => (t += s.beats) * UNIT); return bars.map(b => keyIn(slots[ends.findIndex(z => z > b.at + 1e-6)]?.key ?? '') ?? key);
}
/** a name in plain letters, for a file's name or a program that has no sharp sign */
export const ascii = (s: string) => s.replace(/♯|𝄪/g, x => (x === '♯' ? '#' : '##')).replace(/♭|𝄫/g, x => (x === '♭' ? 'b' : 'bb')).replace(/°/g, 'dim').replace(/ø/g, 'm7b5').replace(/[^\x20-\x7e]/g, '');
export const xml = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
