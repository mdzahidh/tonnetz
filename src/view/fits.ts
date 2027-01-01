// What else fits here (F246, COMP-8): the chords that connect a chord's two neighbors on the timeline. No list of substitutes of its
// own: a chord is offered where the app already names a move into it from the chord before, and a move from it into the
// chord after, and those two names are its reasons (reviewed with Fable, 2026-12-27). It offers, in the key's own order; it says nothing of which is best (G12). Pure.
import { mod } from '../core/cd';
import { bluesMoves } from '../models/bluesMoves';
import { chordOf, type TypedChord } from '../models/chordText';
import { keyChords, readIn, type Level, type MoveData } from './chordRead';
import { isDominant, sourcesOf } from '../models/facts';
import { DECEPTIVE, endsOf, holds, is, named } from '../models/moves';
import { plainMove } from './plainWords';
import { chordsOf, modeOf, progressionsOf, titleOf } from './progressions';
import { pcOf, halfStepsUp } from '../models/note';
import { inKey } from './transitions';
import type { Key } from '../models/scales';

export interface Fit { chord: TypedChord; /** the move from the chord before, by name; the move into the chord after */ from: string | null; into: string | null }
const MOST: Record<Level, number> = { beginner: 4, intermediate: 6, advanced: 8 };
const same = (a: { root: string; notes: string[] }, b: { root: string; notes: string[] }) => pcOf(a.root) === pcOf(b.root) && a.notes.length === b.notes.length && a.notes.every(n => b.notes.some(m => pcOf(m) === pcOf(n)));

/** nothing new: the chord here, or one of its notes fewer (G for G7) */
const isPartOf = (c: TypedChord, here: TypedChord) => pcOf(c.root) === pcOf(here.root) && c.notes.every(n => here.notes.some(m => pcOf(m) === pcOf(n)));
/** (a move known by a progression stays as the panel writes it: in I–IV–V–I) */
const cap = (t: string) => (/^in |^[iv]+(?![a-z])/.test(t) ? t : t[0].toUpperCase() + t.slice(1));
const third = (c: { formula: string[] }) => c.formula.includes('3') || c.formula.includes('♭3');
/** the root's way from one chord to the next, by its interval: true of any two chords, said where no better name is */
function rootWay(a: TypedChord, b: TypedChord, lv: Level): string {
  const up = halfStepsUp(a.root, b.root);
  return ['', 'Up a half step', 'Up a whole step', 'Up a 3rd', 'Up a 3rd', 'Down a 5th', lv === 'beginner' ? 'Six frets away' : 'A tritone away', 'Up a 5th', 'Down a 3rd', 'Down a 3rd', 'Down a whole step', 'Down a half step'][up];
}
/** the same chord with or without its 7th: G and G7 */
const kin = (a: { root: string; notes: string[] }, b: { root: string; notes: string[] }) => pcOf(a.root) === pcOf(b.root) && (a.notes.every(n => b.notes.some(m => pcOf(m) === pcOf(n))) || b.notes.every(n => a.notes.some(m => pcOf(m) === pcOf(n))));

const BELOW: Record<Level, Level | null> = { beginner: null, intermediate: 'beginner', advanced: 'intermediate' };
/** in a key: `before` and `after`, null where the song begins or ends there. A level offers everything the one before it does, and adds (LVL-2, V2M11) */
export function fitsIn(key: Key, lv: Level, here: TypedChord, before: TypedChord | null, after: TypedChord | null): Fit[] {
  const all = fitsAt(key, lv, here, before, after), less = BELOW[lv] ? fitsIn(key, BELOW[lv], here, before, after) : [], had = (f: Fit) => less.some(x => same(x.chord, f.chord));
  return [...all.filter((f, i) => i < MOST[lv] || had(f)), ...less.filter(f => !all.some(x => same(x.chord, f.chord))).map(({ chord }) => ({ chord, from: before && rootWay(before, chord, lv), into: after && rootWay(chord, after, lv) }))];
}
/** what one level finds of itself, all of it */
function fitsAt(key: Key, lv: Level, here: TypedChord, before: TypedChord | null, after: TypedChord | null): Fit[] {
  if (!before && !after) return [];
  const ctx = { key, keyName: '', homeName: '', triad: null, row: null }, read = (c: TypedChord | null, dir: 'goes' | 'leads') => (c ? readIn(c, ctx, lv)[dir] : []);
  const out = read(before, 'goes'), into = read(after, 'leads');
  const home = !!after && pcOf(after.root) === pcOf(key.tonic) && third(after), fifth = (c: TypedChord) => mod(pcOf(c.root) - pcOf(after!.root), 12) === 7;
  // a progression in use is a reason only where it holds these very chords in a row
  const inRow = (x: TypedChord) => progressionsOf(modeOf(key), lv).find(pr => { const cs = chordsOf(pr, key.tonic), row = [before, x, after].filter((c): c is TypedChord => !!c), ends = Math.max(0, cs.length - row.length + 1);
    // (the chord itself exactly; a neighbor with or without its 7th, but not the blues' I7 for a I)
    const is = (a: TypedChord, c: TypedChord) => same(a, c) || c !== x && kin(a, c) && inKey(key, a.notes, true) && inKey(key, c.notes, true); return [...Array(ends).keys()].some(i => row.every((c, k) => is(cs[i + k], c))); });
  const used = (x: TypedChord) => { const pr = inRow(x); return !pr ? null : lv !== 'beginner' ? `in ${titleOf(pr)}` : pr.styles.length ? `Used in ${pr.styles.slice(0, 2).join(' and ')}` : null; };
  // (a predominant goes to the dominant, whichever chord does its job: V7, vii°7, ♭II7)
  const toV = out.some(m => named(m.term, 'Predominant to dominant'));
  const say = (m: MoveData, a: TypedChord, b: TypedChord): string => {
    if (lv === 'beginner') { const w = m.term, plain = plainMove(w, !!(m.landsHome ?? m.home), { dir: m.dir, from: a.name, to: b.name, fromNotes: a.notes, toNotes: b.notes, tonic: key.tonic });
      if (!holds(w, endsOf(key, a, b))) return rootWay(a, b, lv);
      return cap(/^Its own pull chord/.test(plain) ? `The chord that pulls to ${b.name}` : /^Same job/.test(plain) ? 'A close neighbor' : plain); }
    const t = named(m.term, 'Descending fifth') ? 'Down a 5th' : m.term;
    // (a name matched by the triad, of the chord with its 7th: said only where it is true of these notes: Am → Fmaj7 swaps no one note, V2M13)
    if (!holds(t, endsOf(key, a, b))) return rootWay(a, b, lv);
    // (a major triad from outside the key falling a 5th is a dominant without its 7th: D before G in C)
    return cap(m.dir === 'in' && named(t, 'Down a 5th') && a.notes.length === 3 && sourcesOf(key, a).some(s => s.is === 'dominant') ? 'Secondary dominant (no 7th)' : t);
  };
  const seen: TypedChord[] = [], found: (Fit & { at: number })[] = [], add = (chord: TypedChord | null, at: number) => {
    if (!chord || seen.some(x => same(x, chord)) || isPartOf(chord, here) || [before, after].some(x => x && same(x, chord))) return;
    const o = before ? out.find(m => same(m.other, chord)) ?? out.find(m => kin(m.other, chord) && !is(m.term, 'closes') && !named(m.term, ...DECEPTIVE, 'Deceptive resolution', 'I becomes V7 of IV', 'i becomes V7 of iv')) : null, n = after ? into.find(m => same(m.other, chord)) : null, row = used(chord);
    const job = home && toV && n && (is(n.term, 'sub') || named(n.term, 'Leading-tone chord', 'Leading-tone seventh', 'Leading-tone triad', 'Leading-tone triad, minor', 'Leading-tone 7th', 'Leading-tone diminished 7th')) ? (lv === 'beginner' ? 'The run-up to the tension chord' : 'Predominant to dominant') : null;
    if (before && !o && !job || after && !n && !(o && row)) return;
    // (a chord that would have to be a tritone substitute's own target says nothing a player could use: E7, E♭)
    if (o && is(o.term, 'sub')) return;
    let a = !before ? null : job ?? say(o!, before, chord), b = !after ? null : n ? say(n, chord, after) : row!;
    // (known only from a progression these three are not in: the plain root motion, for a chord of the key; else it is not offered)
    const plain = (x: TypedChord, y: TypedChord) => row ?? (inKey(key, chord.notes) ? rootWay(x, y, lv) || null : null);
    if (/^in |^Used in /.test(a ?? '')) a = plain(before!, chord); if (/^in |^Used in /.test(b ?? '')) b = plain(chord, after!); if (before && !a || after && !b) return;
    seen.push(chord); found.push({ chord, from: a, into: b, at: at - (after && !before && fifth(chord) ? 3 : 0) });
  };
  const place = (l: MoveData[], c: MoveData) => { const i = l.findIndex(m => kin(m.other, c.other)); return i < 0 ? l.length : i; };
  if (before) out.forEach((m, i) => add(chordOf(m.other.name), i + (after ? place(into, m) : 0)));
  if (after) into.forEach((m, i) => add(chordOf(m.other.name), i + (before ? place(out, m) : 0)));
  // (of a dominant and the same without its 7th, the dominant: one line for one idea)
  let list = found.sort((a, b) => a.at - b.at).filter(f => !found.some(g => g !== f && kin(g.chord, f.chord) && g.chord.notes.length > f.chord.notes.length && /cadence|dominant/i.test(g.into ?? '')));
  // (a Beginner's F and F7 with the same words: the plain one. V2M13)
  if (lv === 'beginner') list = list.filter(f => !list.some(g => g !== f && kin(g.chord, f.chord) && g.chord.notes.length < f.chord.notes.length && g.from === f.from && g.into === f.into));
  // where the named moves are few, the key's own chords, by the way their roots go. Not after a dominant 7th, which has somewhere to be
  if (list.length < 3 && before && after && !isDominant(before)) for (const y of keyChords(key)) { const c = y.q === '°' ? null : chordOf(y.root + y.q); if (!c || isPartOf(c, here) || [before, after, ...list.map(f => f.chord)].some(x => pcOf(x.root) === pcOf(c.root))) continue; list.push({ chord: c, from: rootWay(before, c, lv), into: rootWay(c, after, lv), at: 99 }); }
  return list.map(({ at: _, ...f }) => f);
}
/** in a blues: before one of its three chords, the substitutes players use there; and those of the three that go between. `then`: the
 *  chord after the one after (the ii of I7 is there for the IV7 that follows it, the ii of V7 for the I7) */
export function fitsInBlues(root: string, lv: Level, here: TypedChord, before: TypedChord | null, after: TypedChord | null, then: TypedChord | null = null): Fit[] {
  const { moves, subs } = bluesMoves(root), named = (n: string) => chordOf(n)!, is = (n: string, c: TypedChord | null) => !!c && same(named(n), c);
  // (V7 before IV7 is bar 9, on the way home: between I7 and a IV7 that stays, as in bar 4, it is no place for it. V2M13)
  const own = moves.filter(m => is(m.to.name, after) && (m !== moves[3] || is(moves[0].from.name, then))).flatMap((m): Fit[] => { const way = before && moves.find(x => is(x.from.name, before) && x.to.name === m.from.name); if (before && !way) return [];
    const t = (x: typeof m) => cap(lv === 'beginner' ? x.plain.term : x.term); return [{ chord: named(m.from.name), from: way ? t(way) : null, into: t(m) }]; });
  const others = lv === 'beginner' ? [] : subs.filter(s => is(s.next.name, after) && (s.to === s.next && s.numeral !== 'ii7' || is(s.numeral === 'ii7' ? moves[1].to.name : s.to.name, then)) && (s.numeral !== '♯iv°7' || is(moves[1].from.name, before))).map((s): Fit => ({ chord: named(s.src.name), from: null, into: cap(s.term) }));
  return [...own, ...others].filter(f => ![here, before, after].some(x => x && same(x, f.chord)));
}
