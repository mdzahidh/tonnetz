// Between two shapes on the neck (no DOM), what the map cannot show (NECK-14, F201): which finger goes where, and what the voices do.
import { mod } from '../core/cd';
import type { Frets } from './grips';
import { pcOf, pretty } from './theory';
import type { Key } from './transitions';
import type { TypedChord } from './chordText';
import { fingersFor, TUNING } from './voicings';
import { voiceReason, wayNotes } from './wayPanel';

export interface Place { s: number; f: number }
/** stay: on the same string and fret · slide: along one string, a guide finger · jump: to another string · lift, land: in one shape only */
export interface FingerMove { k: number; how: 'stay' | 'slide' | 'jump' | 'lift' | 'land'; from: Place | null; to: Place | null }
/** a usual fingering of each shape, and each finger's way between them; null where one has none. A finger laid across several strings (a
 *  barre) is taken where it has a string in common with itself, else at the nearest two */
export function fingerMoves(a: Frets, b: Frets): FingerMove[] | null {
  const ga = fingersFor(a), gb = fingersFor(b); if (!ga || !gb) return null;
  const at = (fr: Frets, g: (number | null)[], k: number): Place[] => g.flatMap((x, s) => (x === k ? [{ s, f: fr[s]! }] : []));
  return [1, 2, 3, 4].flatMap((k): FingerMove[] => {
    const p = at(a, ga, k), q = at(b, gb, k);
    if (!p.length && !q.length) return [];
    if (!p.length || !q.length) return [{ k, how: p.length ? 'lift' : 'land', from: p[0] ?? null, to: q[0] ?? null }];
    const [from, to] = p.flatMap(x => q.map(y => [x, y] as const)).sort((m, n) => Math.abs(m[0].s - m[1].s) - Math.abs(n[0].s - n[1].s) || m[0].s - n[0].s)[0];
    return [{ k, from, to, how: from.s !== to.s ? 'jump' : from.f === to.f ? 'stay' : 'slide' }];
  });
}

const pitches = (fr: Frets) => fr.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])).sort((x, y) => x - y);
/** the voices of two shapes, low to high, as [from, to] in MIDI: no two cross, every note of each has a part, and together they move the
 *  least. With more notes on one side, two go to one or one to two */
export function voicePairs(a: Frets, b: Frets): [number, number][] {
  const p = pitches(a), q = pitches(b), cost = p.map(() => q.map(() => Infinity)), back = p.map(() => q.map(() => [0, 0]));
  p.forEach((x, i) => q.forEach((y, j) => {
    const [c, di, dj] = !i && !j ? [0, 0, 0] : ([[1, 1], [1, 0], [0, 1]].filter(([m, n]) => i >= m && j >= n).map(([m, n]) => [cost[i - m][j - n], m, n]).sort((m, n) => m[0] - n[0])[0]);
    cost[i][j] = c + Math.abs(x - y); back[i][j] = [di, dj]; }));
  const out: [number, number][] = []; let i = p.length - 1, j = q.length - 1;
  for (;;) { out.unshift([p[i], q[j]]); if (!i && !j) return out; const [m, n] = back[i][j]; i -= m; j -= n; }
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

/** the words for the voices: the pulls first, then every voice low to high, and how far they move in all beside the least the notes could
 *  (VL), where both shapes have all their chord's notes */
export function voiceWords(ca: TypedChord, a: Frets, cb: TypedChord, b: Frets, key: Key, beginner: boolean): string[] {
  const name = (c: TypedChord, m: number) => pretty(c.notes.find(n => pcOf(n) === mod(m, 12)) ?? ''), out: string[] = [], ps = pulls(ca, a, cb, b, key), way = (x: Pull) => `${pretty(x.from)} → ${pretty(x.to)}`;
  const good = ps.filter(x => x.off === 0); if (good.length) out.push(`${good.map(way).join(' and ')} ${good.length > 1 ? 'resolve' : 'resolves'}`);
  for (const x of ps) if (x.off === null) out.push(`${pretty(x.from)} pulls to ${pretty(x.to)}, which this ${cb.name} leaves out`);
    else if (x.off) out.push(`${way(x)}: the ${pretty(x.to)} comes ${Math.abs(x.off) === 1 ? 'an octave' : `${Math.abs(x.off)} octaves`} ${x.off > 0 ? 'higher' : 'lower'}`);
  const vs = voicePairs(a, b), all = vs.reduce((t, [x, y]) => t + Math.abs(x - y), 0), least = wayNotes(ca, cb).moves.reduce((t, m) => t + Math.abs(m.frets), 0);
  const gone = [[ca, a], [cb, b]].flatMap(([c, g]) => { const has = new Set(pitches(g as Frets).map(x => mod(x, 12))), no = (c as TypedChord).notes.filter(n => !has.has(pcOf(n))); return no.length ? [`${(c as TypedChord).name} without its ${no.map(pretty).join(' and ')}`] : []; });
  out.push(`Voices, low to high: ${vs.map(([x, y]) => (x === y ? `${name(ca, x)} stays` : `${name(ca, x)} → ${name(cb, y)} ${y > x ? '+' : '−'}${Math.abs(y - x)}`)).join(', ')}`);
  out.push(`${all} half step${all === 1 ? '' : 's'} in all${gone.length ? ` (${gone.join(', ')})` : beginner ? '' : `; the least these notes allow is ${least} (VL)`}`);
  return out;
}
