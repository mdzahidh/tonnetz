// A key and its relative minor share every note and chord, so they share one map: a minor home is
// drawn on its relative major's map, and only the stars (and the numbers measured from home) move.
//
// Why this is safe: SPEC §5 builds a minor home's key and neighborhood around M, its relative
// major's tonic, so core returns the same picture for C and Am, only on another lattice copy
// (shifted by the comma 81/80, or by a further 12 fifths for E/C♯m, F♯/E♭m and B/A♭m, which then
// spells C♯m as D♭♭…). Drawing the major's copy keeps the two maps identical, spelling included.
// Every number still comes from core: the minor home's rows are matched to the major map by chord.
import { bare, degreeOfName, drawn, keyDegree, keyNameIn, oneNoteName, ordered, spellDegree } from '../models/naming';
import { fret, mod, names, pcTD, tri, xy, type Place, type Pt, type Row } from '../core/cd';
import { buildMap, type MapModel, type MapTriangle } from '../core/map';
import { MODE, type ModeName, type Home, homeCalled, keySpelled, mapRoot, otherName, tonicName } from '../models/scales';
import { numeralOf } from '../models/numerals';
import { pcOf, plainName, spellUp, standardDegree, writtenOut } from '../models/note';
import { triadAt, type Triad } from './theory';

const key = (r: Row) => `${r.root}|${r.kind}`;

export function shownNames(names: string[]): { name: string; alt?: string } {
  const [a, b] = ordered(names).map(n => drawn(n.replace(/ \(.*\)$/, '')));
  return b === undefined ? { name: a } : { name: a, alt: b };
}
type Level = 'beginner' | 'intermediate' | 'advanced';
/** The text the map draws for a note, line by line, at a level: Beginner one name, the key's or the fret's plain one,
 *  with its degree (a repeat, none); above it, a key's own note under the key's name alone (decision 21, R7E5–R7E7),
 *  else both names, the second without a degree (M4). A name the lattice reaches by a detour (C𝄪 under D) or whose
 *  letter count gives no degree players use (F under E♯ (3) in C♯ minor) comes second (`swapped`), in italics; the
 *  plain name over a double-sharp detour carries no degree, which belongs to another point (D (♭6) at 8/5, where this
 *  one is C𝄪, 25/16, in F♯ major). */
export function noteLines(ns: string[], f: number, used: boolean, level: Level, home?: Home): { lines: string[]; swapped: boolean } {
  const swapped = ns.length === 2 && ordered(ns)[0] !== ns[0], dbl = swapped && /♯♯|♭♭/.test(ns[0]);
  const keyNote = home ? keyNameIn(ns, ...home) : null;
  const raw = level === 'beginner' ? (used ? [home ? oneNoteName(ns, f, ...home) : ordered(ns)[0]] : [])
    : keyNote && used ? [keyNote.includes('(') ? keyNote : home ? oneNoteName([keyNote], f, ...home) : keyNote] : ordered(ns);
  // (Beginner's one name keeps its degree everywhere: it has no pure pitch for the degree to disagree with, RR2E2)
  return { lines: raw.map((ln, i) => drawn(used && i === 0 && (!dbl || level === 'beginner') ? ln : bare(ln))), swapped };
}
/** The note panel's title for a note clicked on the Key view's map: the first name the map draws there, and the
 *  other spelling as its "also" line (none at Beginner, and none for a key's own note: decision 21, RR2E15) */
export function noteTitle(ns: string[], f: number, used: boolean, level: Level, home: Home): { name: string; alt?: string } {
  if (level === 'beginner') return { name: bare(oneNoteName(ns, f, ...home)) };
  const kn = used ? keyNameIn(ns, ...home) : null;
  return kn ? { name: drawn(bare(kn)) } : shownNames(ns);
}

/** A point's names, the lattice's spelling first (its pure pitch is that one's), then the key's own spelling where the
 *  fret is one of the key's notes (the raised 6th and 7th of a minor key included), in place of the fret's other name:
 *  one name a fret across the map (RR2E2). C♯ minor's lower C (a diminished octave above C♯ on the lattice) is drawn B♯
 *  (7), as the B♯ above it, never "C (♭1)" (RR2E3); D♭ major's faded C𝄫 is B♭, as the key's 6th, not A♯ (RR2E9). */
export function keyNamed(ns: string[], f: number, r: number, k: '' | 'm', mode?: ModeName): string[] {
  const own = keySpelled(r, k, mode).find(n => mod(pcOf(n) - f, 12) === 0);
  if (own) return ns.some(n => writtenOut(bare(n)) === own) ? ns : [ns[0], `${own} (${keyDegree(own, r, k, mode)})`];
  // a note outside the key that no name gives a degree players use (C♯ minor's lower F, a "♭4"): its name by the one
  // count (E♯, the 3) stands beside the lattice's, and is drawn first (RR2E3)
  if (ns.some(n => standardDegree(degreeOfName(n)))) return ns;
  const sp = spellDegree(mod(f - r, 12), r, k, mode);
  return [ns[0], `${sp} (${keyDegree(sp, r, k, mode)})`];
}

/** The same map twelve fifths to the left, where the lattice itself spells it in flats: G♭ major's for F♯ major's (F371). A turn round the torus: every place, fret, distance and
 *  number is core's, and only the letters are the other copy's */
function onFlats(M: MapModel, r0: number): MapModel {
  const by = -12, dx = xy([by, 0])[0], at = <T extends Place>([t, a, b]: T) => [t, a + by, b] as T, pt = ([a, b]: Pt): Pt => [a + by, b];
  const rows = new Map(M.neighbourhood.map(r => { const place = at(r.place), [n, alt = ''] = place[0] === 'dim' ? [spellUp(tonicName(r0, ''), 6, 11)] : names(tri(place[0], place[1], place[2])[0]); return [key(r), { ...r, place, chord: n + r.kind, alt: alt && alt + r.kind }]; }));
  const ends = M.tritone.chain.map(pt), dim = rows.get(key(M.tritone.row))!;
  return { ...M, name: tonicName(r0, ''), window: [M.window[0] + dx, M.window[1] + dx], neighbourhood: M.neighbourhood.map(r => rows.get(key(r))!), keyPlaces: M.keyPlaces.map(at),
    triangles: M.triangles.map(t => { const place = at(t.place), row = rows.get(key(t.row))!; return { ...t, place, row, chord: row.chord, names: names(tri(...place)[0]).map(n => n + row.kind) }; }),
    notes: M.notes.map(n => { const p = pt([n.a, n.b]); return { ...n, a: p[0], xy: xy(p), names: names(p).map(s => `${s} (${keyDegree(s, r0, '')})`) }; }),
    tritone: { chord: `${dim.chord} (${dim.key})`, chain: ends, ends: [names(ends[0])[0], names(ends[2])[0]], row: dim } };
}
/** a major key's map as core draws it, or on its flat side */
const majorMap = (r0: number, below: number) => { const M = buildMap(mod(r0, 12), '', 3, below); return otherName(r0, '') !== null && r0 < 0 ? onFlats(M, r0) : M; };

/** below: rows of notes under the neighbourhood. The Key view adds one: it repeats the pitches three rows
 *  up, shifted along the fifths, so the map shows how its top continues (three major 3rds make an octave) */
export function homeMap(r0: number, k0: '' | 'm', below = 0, mode?: ModeName): MapModel {
  if (mode) return modeMap(r0, k0, mode, below);
  const M = majorMap(mapRoot(r0, k0), below);
  if (k0 === '') return { ...M, notes: M.notes.map(n => ({ ...n, names: keyNamed(n.names, fret([n.a, n.b]), r0, k0) })) };
  const m = buildMap(mod(r0, 12), 'm');
  const own = new Map(M.neighbourhood.map(r => [key(r), r]));
  // the minor home's numbers (numeral, VL, TD from home), at the major map's place and spelling
  const rowOf = new Map(m.neighbourhood.map(r => {
    const o = own.get(key(r))!;
    return [key(r), { ...r, place: o.place, chord: o.chord, alt: o.alt }];
  }));
  const I = M.triangles.find(t => t.star)!.place;              // the major's home ▲
  const star = ['dn', I[1] - 1, I[2]].join();                  // vi: the relative minor's ▼
  const ra = I[1] - 1, rb = I[2] + 1;                          // its root, a major 6th above the major's
  return {
    ...M,
    name: r0 < 0 ? tonicName(r0, 'm') + 'm' : m.name,
    neighbourhood: m.neighbourhood.map(r => rowOf.get(key(r))!),
    triangles: M.triangles.map(t => {
      const row = rowOf.get(key(t.row))!;
      // the major triad on the 5th is the key's V (harmonic minor's raised 7th is its leading tone): core counts the
      // natural minor and leaves it unnumbered; the map numbers it, as the panel and the neck do (decision 4)
      const V = !row.key && row.kind === '' && row.root === mod(r0 + 7, 12);
      return { ...t, row, numeral: V ? 'V' : row.key, home: row.home, star: t.place.join() === star,
        label: row.home ? 'home' : `${row.vl} | ${row.td12.toFixed(1)}` };
    }),
    notes: M.notes.map(n => {
      const p: Pt = [n.a, n.b], f = fret([n.a - ra, n.b - rb]);
      return { ...n, names: keyNamed(names(p).map(s => `${s} (${keyDegree(s, r0, 'm')})`), fret(p), r0, 'm'),
        vl: Math.min(f, 12 - f), td12: pcTD(f), root: n.a === ra && n.b === rb };
    }),
    tritone: { ...M.tritone, chord: `${M.tritone.row.chord} (${rowOf.get(key(M.tritone.row))!.key})`, row: rowOf.get(key(M.tritone.row))! },
  };
}

/** A mode as home (ARCH D6): its parent major's map, place for place and note for note; the numbers, the numerals, the
 *  distances and the star are the mode's home's. The distances are core's for the major or minor chord that is home. */
function modeMap(r0: number, k0: '' | 'm', mode: ModeName, below: number): MapModel {
  const M = homeMap(mapRoot(r0, k0, mode), '', below), m = buildMap(mod(r0, 12), k0), key4 = { tonic: tonicName(r0, k0, mode), kind: k0, mode };
  const from = new Map(m.neighbourhood.map(r => [key(r), r]));
  const rowOf = new Map(M.neighbourhood.map(o => {
    const r = from.get(key(o)), home = o.root === mod(r0, 12) && o.kind === k0;
    return [key(o), { ...o, ...(r ? { vl: r.vl, td12: r.td12, td: r.td } : {}), home, key: o.key ? numeralOf(key4, spellFrom(key4.tonic, o.root, MODE[mode].scale), o.kind) : '' }];
  }));
  const at = M.triangles.find(t => !t.faded && t.row.root === mod(r0, 12) && t.row.kind === k0 && t.numeral)!.place, [ra, rb] = [at[1], at[2] + (at[0] === 'dn' ? 1 : 0)];
  const dim = rowOf.get(key(M.tritone.row)) ?? M.tritone.row;
  return {
    ...M, name: homeCalled(r0, k0, mode), neighbourhood: M.neighbourhood.map(r => rowOf.get(key(r))!),
    triangles: M.triangles.map(t => { const row = rowOf.get(key(t.row))!;
      return { ...t, row, numeral: t.numeral ? row.key : t.numeral, home: row.home, star: t.place.join() === at.join(), label: row.home ? 'home' : `${row.vl} | ${row.td12.toFixed(1)}` }; }),
    notes: M.notes.map(n => { const p: Pt = [n.a, n.b], f = fret([n.a - ra, n.b - rb]);
      return { ...n, names: keyNamed(names(p).map(s => `${s} (${keyDegree(s, r0, k0, mode)})`), fret(p), r0, k0, mode), vl: Math.min(f, 12 - f), td12: pcTD(f), root: n.a === ra && n.b === rb }; }),
    tritone: { ...M.tritone, chord: `${M.tritone.row.chord} (${dim.key})`, row: dim },
  };
}
/** a root of the mode by its own letter, for its numeral */
const spellFrom = (tonic: string, root: number, scale: number[]) => { const f = mod(root - pcOf(tonic), 12), d = scale.indexOf(f); return spellUp(tonic, Math.max(0, d), f); };

/** the label the map draws for the key's diminished chord: its root is the tritone's first note, which core spells
 *  from the key (E major: D♯ of D♯–A), with core's numeral. Core's own chord name (E♭° there) is locked by golden/
 *  and stays as it is; only the label drawn changes */
export const dimLabel = (t: MapModel['tritone']) => `${t.ends[0]}°${t.chord.slice(t.chord.indexOf('°') + 1)}`;

/** a triangle's triad as the map names it: the key's spelling for the key's own chords, the plain name where the
 *  lattice's root is theoretical (C𝄪m is drawn Dm). What the facts say about the chord picked is spelled from it (R7E8) */
export function shownTriad(t: MapTriangle, r: number, k: '' | 'm', mode?: ModeName): Triad {
  const tr = triadAt(...t.place), own = t.numeral && !t.faded ? keyNameIn(t.names, r, k, mode) : null;
  const root = own ? writtenOut(own.replace(/m$/, '')) : plainName(tr.names[0]);
  if (root === tr.names[0]) return tr;
  // the same pitches at the place on the lattice that spells them so (a step by (4,−1) or (0,3) changes a note's name,
  // not its pitch), so the flips and loops from it are spelled from the name shown too: from G, not A𝄫m (R7E8)
  const [tk, a, b] = t.place;
  for (const p of [-3, -2, -1, 1, 2, 3, 0]) for (const q of [-2, -1, 0, 1, 2]) {
    const at = triadAt(tk, a + 4 * p, b - p + 3 * q);
    if (at.names[0] === root.replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫')) return at;
  }
  return { ...tr, names: [root, spellUp(root, 2, tr.kind ? 3 : 4), spellUp(root, 4, 7)] };
}
