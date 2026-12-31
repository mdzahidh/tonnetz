// Between two shapes on the neck (no DOM), what the map cannot show (NECK-14, F201): which finger goes where, and what the voices do.
import { distances, mod } from '../core/cd';
import type { Frets } from './grips';
import { pcOf, pretty } from './theory';
import type { Key } from './transitions';
import type { TypedChord } from './chordText';
import { heldBy } from './myFingers';
import { TUNING } from './voicings';
import { voiceReason, wayNotes } from './wayPanel';

export interface Place { s: number; f: number }
/** stay: on the same string and fret · slide: along one string, a guide finger · jump: to another string · lift, land: in one shape only */
export interface FingerMove { k: number; how: 'stay' | 'slide' | 'jump' | 'lift' | 'land'; from: Place | null; to: Place | null }
/** a usual fingering of each shape, or the user's own (F229), and each finger's way between them; null where one has none. A finger laid across several strings (a
 *  barre) is taken where it has a string in common with itself, else at the nearest two */
export function fingerMoves(a: Frets, b: Frets): FingerMove[] | null {
  const ga = heldBy(a), gb = heldBy(b); if (!ga || !gb) return null;
  const at = (fr: Frets, g: (number | null)[], k: number): Place[] => g.flatMap((x, s) => (x === k ? [{ s, f: fr[s]! }] : []));
  return [1, 2, 3, 4, 5].flatMap((k): FingerMove[] => {
    const p = at(a, ga, k), q = at(b, gb, k);
    if (!p.length && !q.length) return [];
    if (!p.length || !q.length) return [{ k, how: p.length ? 'lift' : 'land', from: p[0] ?? null, to: q[0] ?? null }];
    const [from, to] = p.flatMap(x => q.map(y => [x, y] as const)).sort((m, n) => Math.abs(m[0].s - m[1].s) - Math.abs(n[0].s - n[1].s) || m[0].s - n[0].s)[0];
    return [{ k, from, to, how: from.s !== to.s ? 'jump' : from.f === to.f ? 'stay' : 'slide' }];
  });
}

const pitches = (fr: Frets) => fr.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])).sort((x, y) => x - y);
export interface Voices { /** the voices that carry on, low to high, [from, to] in MIDI */ pairs: [number, number][]; /** notes that come in, or drop out */ added: number[]; dropped: number[]; total: number }
/** the voices of two shapes. As many carry on as the smaller shape has notes; no two cross, and together they move the least. The fuller
 *  shape's other notes come in, or drop out: no voice leaps to a string that was silent (F204). Of two ways as short, more notes held */
export function voicesOf(a: Frets, b: Frets): Voices {
  const p = pitches(a), q = pitches(b), flip = p.length > q.length, [s, l] = flip ? [q, p] : [p, q], step = (x: number, y: number) => Math.abs(x - y) + (x === y ? 0 : 0.001);
  const cost = Array.from({ length: s.length + 1 }, (_, i) => Array.from({ length: l.length + 1 }, () => (i ? Infinity : 0)));
  for (let i = 1; i <= s.length; i++) for (let j = i; j <= l.length; j++) cost[i][j] = Math.min(cost[i][j - 1], cost[i - 1][j - 1] + step(s[i - 1], l[j - 1]));
  const pairs: [number, number][] = [], left: number[] = [];
  for (let i = s.length, j = l.length; j > 0; j--) { if (i && cost[i][j] === cost[i - 1][j - 1] + step(s[i - 1], l[j - 1])) { pairs.unshift(flip ? [l[j - 1], s[i - 1]] : [s[i - 1], l[j - 1]]); i--; } else left.unshift(l[j - 1]); }
  return { pairs, added: flip ? [] : left, dropped: flip ? left : [], total: pairs.reduce((n, [x, y]) => n + Math.abs(x - y), 0) };
}
/** the voices that carry on have every note of both chords: only then is VL the least they could move */
export const carriesAll = (ca: TypedChord, cb: TypedChord, v: Voices) => ([[ca, 0], [cb, 1]] as const).every(([c, k]) => { const has = new Set(v.pairs.map(x => mod(x[k], 12))); return c.notes.every(n => has.has(pcOf(n))); });
const pcsIn = (c: TypedChord) => [...new Set(c.notes.map(pcOf))];
/** VL, as the panel gives it: every note of both chords has a part, so into a chord of more notes one voice may stand for two (C → Cmaj7: 1, C → B; F298) */
export const vlOf = (ca: TypedChord, cb: TypedChord) => distances(pcsIn(ca), pcsIn(cb)).vl;
/** the parts that make it up: paired from the chord of more notes, whose every note has one */
export function leastParts(ca: TypedChord, cb: TypedChord): { held: string[]; moves: { from: string; to: string; frets: number }[] } {
  if (cb.notes.length <= ca.notes.length) return wayNotes(ca, cb); const w = wayNotes(cb, ca);
  return { held: w.held.map(n => ca.notes.find(x => pcOf(x) === pcOf(n)) ?? n), moves: w.moves.map(m => ({ from: m.to, to: m.from, frets: -m.frets })) };
}

/** of the shapes a chord can take on this neck, the one whose voices move least from (or into) a given shape: only those that carry every note
 *  of both; of equals, the one that loses fewer notes, then whose top note moves less, then the nearest to the hand */
export function leastMove<T extends { frets: Frets }>(fixed: Frets, cf: TypedChord, cm: TypedChord, into: boolean, shapes: T[]): { shape: T; total: number } | null {
  const pos = (g: Frets) => Math.min(...g.filter((f): f is number => !!f)), rank = shapes.flatMap(shape => { const v = into ? voicesOf(shape.frets, fixed) : voicesOf(fixed, shape.frets); if (!(into ? carriesAll(cm, cf, v) : carriesAll(cf, cm, v))) return [];
    const top = Math.abs(Math.max(...pitches(shape.frets)) - Math.max(...pitches(fixed))); return [{ shape, total: v.total, by: [v.total, (into ? v.added : v.dropped).length, top, Math.abs(pos(shape.frets) - pos(fixed))] }]; });
  const best = rank.sort((x, y) => x.by.map((n, i) => n - y.by[i]).find(n => n) ?? 0)[0];
  return best ? { shape: best.shape, total: best.total } : null;
}

/** how far the hand goes between two shapes, in a usual fingering: each finger that is in both, its frets and strings; one more for each that
 *  lifts or comes down. The app's own count (F208); null where a shape has no fingering */
export function fingerTravel(a: Frets, b: Frets): number | null {
  const m = fingerMoves(a, b); return m && m.reduce((t, x) => t + (x.from && x.to && x.how !== 'lift' && x.how !== 'land' ? Math.abs(x.from.f - x.to.f) + Math.abs(x.from.s - x.to.s) : 1), 0);
}
/** the shape the fingers reach with the least travel from (or into) a given one; of equals, the one whose voices move less */
export function leastTravel<T extends { frets: Frets }>(fixed: Frets, into: boolean, shapes: T[]): { shape: T; total: number } | null {
  const best = shapes.flatMap(shape => { const [a, b] = into ? [shape.frets, fixed] : [fixed, shape.frets], total = fingerTravel(a, b); return total === null ? [] : [{ shape, total, by: voicesOf(a, b).total }]; }).sort((x, y) => x.total - y.total || x.by - y.by)[0];
  return best ? { shape: best.shape, total: best.total } : null;
}

export interface Pull { from: string; to: string; /** 0: in place; n: the note it pulls to is n octaves higher (or lower); null: not in the shape */ off: number | null }
/** the notes of the first chord that pull to one of the second's (a leading tone, a 7th, a suspended note), and whether these two shapes
 *  give each what it pulls to, in its own octave */
export function pulls(ca: TypedChord, a: Frets, cb: TypedChord, b: Frets, key: Key): Pull[] {
  const p = pitches(a), q = pitches(b);
  return wayNotes(ca, cb).moves.filter(m => voiceReason(ca, cb, m, key)).flatMap(m => {
    const src = p.filter(x => mod(x, 12) === pcOf(m.from)), dst = q.filter(x => mod(x, 12) === pcOf(m.to)); if (!src.length) return [];
    const offs = src.flatMap(x => dst.map(y => (y - x - m.frets) / 12)).sort((x, y) => Math.abs(x) - Math.abs(y));
    return [{ from: m.from, to: m.to, off: offs.length ? offs[0] : null }]; });
}

/** +2, −3, 0 */
export const steps = (n: number) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}` : '0');
export interface VoiceSaid { /** every voice, low to high: the note it leaves, the one it goes to, its half steps; '' for one that comes in or drops out */ rows: { from: string; to: string; by: number }[]; total: number; /** the least the notes allow, where these voices can be held to it */ vl: number | null; /** how the least is reached, octaves aside: the notes that move, and those that stay */ least: string; pulls: string[]; more: string[] }
/** what to say of the voices, each a line of its own: the moves and their total; whether each pull is answered; what comes in, drops out or
 *  is left out of a shape */
export function voiceSaid(ca: TypedChord, a: Frets, cb: TypedChord, b: Frets, key: Key): VoiceSaid {
  const name = (c: TypedChord, m: number) => pretty(c.notes.find(n => pcOf(n) === mod(m, 12)) ?? ''), ps = pulls(ca, a, cb, b, key), way = (x: Pull) => `${pretty(x.from)} → ${pretty(x.to)}`, said: string[] = [], more: string[] = [], v = voicesOf(a, b);
  const good = ps.filter(x => x.off === 0); if (good.length) said.push(`${good.map(way).join(' and ')} ${good.length > 1 ? 'resolve' : 'resolves'}`);
  for (const x of ps) if (x.off === null) said.push(`${pretty(x.from)} pulls to ${pretty(x.to)}, which this ${cb.name} leaves out`);
    else if (x.off) said.push(`${way(x)}: the ${pretty(x.to)} comes ${Math.abs(x.off) === 1 ? 'an octave' : `${Math.abs(x.off)} octaves`} ${x.off > 0 ? 'higher' : 'lower'}`);
  if (v.added.length) more.push(`Comes in: ${v.added.map(m => name(cb, m)).join(', ')}`);
  if (v.dropped.length) more.push(`Drops out: ${v.dropped.map(m => name(ca, m)).join(', ')}`);
  for (const [c, g] of [[ca, a], [cb, b]] as const) { const has = new Set(pitches(g).map(x => mod(x, 12))), no = c.notes.filter(n => !has.has(pcOf(n))); if (no.length) more.push(`${c.name} without its ${no.map(pretty).join(' and ')}`); }
  const rows = [...v.pairs.map(([x, y]) => ({ at: v.added.length ? y : x, from: name(ca, x), to: name(cb, y), by: y - x })), ...v.added.map(y => ({ at: y, from: '', to: name(cb, y), by: 0 })), ...v.dropped.map(x => ({ at: x, from: name(ca, x), to: '', by: 0 }))].sort((x, y) => x.at - y.at).map(({ from, to, by }) => ({ from, to, by }));
  const w = leastParts(ca, cb), least = [w.moves.map(m => `${pretty(m.from)} → ${pretty(m.to)} (${steps(m.frets)})`).join(', '), w.held.length ? `${w.held.map(pretty).join(' and ')} stay${w.held.length > 1 ? '' : 's'}` : ''].filter(Boolean).join('; ');
  return { rows, total: v.total, vl: carriesAll(ca, cb, v) ? vlOf(ca, cb) : null, least, pulls: said, more };
}
