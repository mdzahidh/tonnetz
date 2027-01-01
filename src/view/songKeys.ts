// The keys a song is in, read from its chords (F286, COMP-11). Offered, never set by itself: where one key ends and the next begins is a
// hearing, and this is one. Pure.
//
// First the seven notes: each stretch gets the major scale that leaves the fewest of its chords' notes out, by how long they sound, and a
// change of scale has to earn its place, so that a borrowed chord or a secondary dominant stays what it is, a color in the key. Then the
// home: of the chords the stretch has, the one it rests on, weighed as it is heard: how long it sounds, whether the stretch, and each phrase in it, begins on it, whether it
// ends on it, whether its own dominant leads to it, a dominant 7th more surely than a plain chord (G → C is V–I, or I–IV), and how few notes are outside its key. (Not simply the scale's first note: rock rests on others, as
// D C G D does on D.) Where none stands out, no key is named.
import { mod } from '../core/cd';
import { chordOf } from '../models/chordText';
import { isDominant } from '../models/facts';
import { HARMONIC, MELODIC, MINOR, homeRoot, tonicName } from '../models/scales';
import type { Slot } from './song';
import { pcOf, pretty, halfStepsUp, MAJOR } from '../models/note';

/** what a change costs, in notes outside the key times beats: four bars of one such note are a color, not a key */
const CHANGE = 10;
/** a stretch in one key: from which slot, to which, and the key: "G", "Gm" */
export interface Stretch { from: number; to: number; key: string }
export function keysOf(slots: Slot[]): Stretch[] | null {
  const cs = slots.map(s => (s.name ? chordOf(s.name) : null)), sets = cs.map(c => (c ? [...new Set(c.notes.map(pcOf))] : []));
  // ---- the seven notes: the cheapest way through, a change as late as it can be
  let cost = Array<number>(12).fill(0); const came: number[][] = [];
  sets.forEach((ns, i) => {
    const best = cost.indexOf(Math.min(...cost)), row: number[] = [];
    cost = cost.map((c, k) => { const move = i ? cost[best] + CHANGE : Infinity; row[k] = move <= c ? best : k; return Math.min(c, move) + slots[i].beats * ns.filter(n => !MAJOR.includes(mod(n - k, 12))).length; });
    came.push(row);
  });
  if (!cs.some(Boolean)) return null;
  const scale: number[] = []; let k = cost.indexOf(Math.min(...cost)); for (let i = slots.length - 1; i >= 0; i--) { scale[i] = k; k = came[i][k]; }
  // ---- the stretches, begun by a chord, not by the silence before it
  const out: { from: number; to: number; scale: number }[] = [];
  scale.forEach((s, i) => { const last = out[out.length - 1]; if (last && (last.scale === s || !cs[i])) last.to = i; else if (!last) out.push({ from: i, to: i, scale: s }); else out.push({ from: i, to: i, scale: s }); });
  // ---- home in each (`been`: a home the song has had already; it comes back to one more often than not)
  const been = new Set<number>(), root = (i: number) => (cs[i] ? pcOf(cs[i]!.root) : -1); let was = -1;
  const named = out.map((x, n): Stretch | null => {
    // (the dominant of the home it leaves, leading into a new stretch, still belongs to the old one: E at the end of a verse in A minor, before a bridge in A)
    if (n && root(x.from) === mod(was + 7, 12) && cs[x.from]!.formula.includes('3')) { let k = x.from; while (k < x.to && root(k) === root(x.from)) k++; if (root(k) === mod(root(x.from) + 5, 12)) { x.from = k; out[n - 1].to = k - 1; } }
    const { from, to } = x;
    const own = cs.slice(from, to + 1).flatMap((c, i) => (c ? [{ c, pcs: sets[from + i], beats: slots[from + i].beats }] : [])), all = own.reduce((n, x) => n + x.beats, 0), sum = (f: (x: (typeof own)[number]) => number) => own.reduce((n, x) => n + x.beats * f(x), 0) / all;
    // (the chord each phrase of sixteen beats begins on)
    const heads: (typeof own)[number][] = []; { let b = 0; for (const x of own) { if (Math.floor((b - 1e-6) / 16) < Math.floor((b + x.beats - 1e-6) / 16) || !b) heads.push(x); b += x.beats; } }
    // (the ii of a ii–V–I is on its way and is no home, however long it sounds: Dm7 G7 Cmaj7 is in C: F332, M2)
    const ii = new Set(own.filter((x, i) => { const [v, t] = [own[i + 1]?.c, own[i + 2]?.c], up = (c?: { root: string }) => (c ? halfStepsUp(x.c.root, c.root) : -1); return x.c.formula.includes('♭3') && up(v) === 5 && isDominant(v!) && up(t) === 10 && !(t!.formula.includes('♭7') && t!.formula.includes('3')); }));
    let top: { key: string; pc: number; score: number } | null = null;
    for (let pc = 0; pc < 12; pc++) for (const minor of [false, true]) {
      const is = (x?: (typeof own)[number]) => !!x && !ii.has(x) && pcOf(x.c.root) === pc && x.c.formula.includes(minor ? '♭3' : '3') && !x.c.formula.includes('♭5'), rests = sum(x => Number(is(x))); if (!rests) continue;
      // (a major key's ♭7 and a minor key's raised 6 and 7 are too common to count as outside)
      const inside = (minor ? [...new Set([...MINOR, ...HARMONIC, ...MELODIC])] : [...MAJOR, 10]).map(n => mod(n + pc, 12)), outside = sum(x => x.pcs.filter(n => !inside.includes(n)).length / x.pcs.length);
      const times = own.filter((x, i) => is(x) && !is(own[i - 1])).length, led = own.reduce((n, x, i) => { const v = own[i - 1]?.c; return n + (is(x) && v && pcOf(v.root) === mod(pc + 7, 12) && v.formula.includes('3') ? (v.formula.includes('♭7') ? 0.2 : 0.1) : 0); }, 0);
      const score = 0.7 * rests + (is(own[0]) ? 0.2 : 0) + 0.25 * heads.filter(x => is(x)).length / heads.length + (is(own[own.length - 1]) ? 0.1 : 0) + led / times + (been.has(pc) ? 0.3 : 0) - outside; if (!top || score > top.score + 1e-9) { const kind = minor ? 'm' : '', tonic = pretty(own.find(x => is(x))!.c.root); top = { key: tonicName(homeRoot({ tonic, kind }), kind) + kind, pc, score }; }
    }
    if (top) { been.add(top.pc); was = top.pc; }
    return top && top.score > 0.25 ? { from, to, key: top.key } : null;
  });
  if (!named.length || named.some(x => !x)) return null;
  named.forEach((x, n) => { x!.to = out[n].to; });
  // (two stretches with one home are one: its other color)
  const sure: Stretch[] = []; for (const x of named as Stretch[]) { const last = sure[sure.length - 1]; if (last?.key === x.key) last.to = x.to; else sure.push(x); }
  sure[0].from = 0; return sure;
}
