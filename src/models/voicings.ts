// Guitar voicings of a chord in standard tuning, and their orders. Pure: no DOM.
//
// A voicing plays a block of adjacent strings (at least three, the lowest on the bass note) inside a window of
// four frets; the open position also takes open strings. It holds every chord tone, except that the 5th may be
// left out of a chord of four notes or more (and the 9 of a 13th chord), as guitarists do. It needs at most four
// fingers, where one finger can barre the lowest fret across the strings above it. Each position up the neck
// keeps its fullest, easiest voicing.
import { MINOR_PENTA } from './scales';
import { TUNING } from './pitch';
import { mod } from '../core/cd';
import { standardness, taught } from './grips';
import type { TypedChord } from './chordText';
import { pcOf } from './note';

/** the string set of a grip on three strings side by side, as a triad is played (0: the three low ones); −1 for any other */
export const threeOn = (g: (number | null)[]) => { const on = g.flatMap((f, s) => (f === null ? [] : [s])); return on.length === 3 && on[2] - on[0] === 2 ? on[0] : -1; };
export interface Voicing {
  frets: (number | null)[];       // per string, low E first; null is muted
  midi: number[];                 // the notes sounded, low to high
  pos: number;                    // its position: the lowest fretted fret, 0 in the open position
  fingers: number;
  barre: number | null;           // the barred fret, if any
}

/** the chord's pitch classes (0 = C), its bass, and the ones that may be left out */
export function voicings(tones: number[], bass: number, optional: number[] = []): Voicing[] {
  const pcs = [...new Set(tones.map(t => mod(t, 12)))], need = pcs.filter(p => !optional.includes(p));
  const best = new Map<number, [number, Voicing]>();
  for (let p = 0; p <= 12; p++) {
    const lo = p === 0 ? 0 : p, hi = p === 0 ? 3 : p + 3;
    const opts = TUNING.map(t => {
      const o: number[] = [];
      for (let f = lo; f <= hi; f++) if (pcs.includes(mod(t + f, 12))) o.push(f);
      return o;
    });
    const cur: (number | null)[] = [];
    const walk = (s: number, started: boolean, ended: boolean) => {
      if (s === 6) { consider(cur.slice()); return; }
      // mute: before the block, or after it
      cur[s] = null; walk(s + 1, started, started || ended);
      if (ended) return;
      for (const f of opts[s]) {
        if (!started && mod(TUNING[s] + f, 12) !== mod(bass, 12)) continue;   // the lowest note is the bass
        cur[s] = f; walk(s + 1, true, false);
      }
      cur[s] = null;
    };
    const consider = (fr: (number | null)[]) => {
      const played = fr.flatMap((f, s) => (f === null ? [] : [[s, f]]));
      if (played.length < 3) return;
      const got = new Set(played.map(([s, f]) => mod(TUNING[s] + f, 12)));
      if (!need.every(x => got.has(x))) return;
      const fretted = played.filter(([, f]) => f > 0);
      // each position once: the open position rings an open string; another starts on its own fret
      if (p === 0 ? fretted.length === played.length : Math.min(...fretted.map(x => x[1])) !== p) return;
      const fg = fingering(fr);
      if (!fg) return;
      const { fingers, barre } = fg;
      const v: Voicing = { frets: fr, midi: played.map(([s, f]) => TUNING[s] + f), pos: p, fingers, barre };
      // fullest first, then the fewest fingers, then the most chord tones, then the lowest top note
      const score = played.length * 10 - fingers * 3 + got.size * 4 - v.midi[v.midi.length - 1] / 100;
      const had = best.get(v.pos);
      if (!had || score > had[0]) best.set(v.pos, [score, v]);
    };
    walk(0, false, false);
  }
  return [...best.values()].sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

/** the chord's pitch classes, its bass, what a guitarist may leave out (the 5th of a four-note chord, the 9 of a 13th),
 *  and its added notes */
export function partsOf(c: TypedChord): { pcs: number[]; bass: number; optional: number[]; voice: Voice } {
  // an 11th chord with a major 3rd is played without it, the 3rd a ♭9 under the 11 (C11 as B♭/C, x3333x), and a minor
  // 13th may leave out its 11 as well as its 5th (decision 24, R7F9). Only a chord with a 7th: an add11 keeps its 3rd,
  // which is what makes it an add chord and not a sus4 (Cadd11 x32011, RR2F6)
  const r = pcOf(c.root), eleven = c.formula.includes('11') && c.formula.includes('3') && c.formula.some(f => /^[♭𝄫]?7$/.test(f));
  const pcs = [...new Set(c.notes.map(pcOf))].filter(p => !(eleven && mod(p - r, 12) === 4)), rel = pcs.map(p => mod(p - r, 12));
  const optional = pcs.length >= 4 && rel.includes(7) ? [mod(r + 7, 12)] : [];
  if (rel.includes(9) && rel.includes(10) && rel.includes(2) && pcs.length >= 6) optional.push(mod(r + 2, 12));
  if (rel.includes(9) && rel.includes(3) && rel.includes(5) && rel.includes(10)) optional.push(mod(r + 5, 12));
  // the added notes (2, 4, 6, 9, 11, 13), the tensions among them (9, 11, 13) and the guide tones (3rd, 7th): what a
  // good voicing keeps off the note above the bass, and above the 3rd and 7th. A suspended note is none of these: it
  // stands in the 3rd's place, so it may lie right above the bass and below the 7th, as in the open Csus4 x33011,
  // Gsus4 330013 and the 11th's x3333x (RR2F2, RR2F5): the 4 or 2 of a chord with no 3rd, the 11 of an 11th played
  // without its 3rd
  const third = c.formula.some(f => f === '3' || f === '♭3');
  const sus = new Set(c.notes.filter((_, i) => (!third && /^(2|4)$/.test(c.formula[i])) || (eleven && c.formula[i] === '11')).map(pcOf));
  const by = (re: RegExp) => [...new Set(c.notes.filter((_, i) => re.test(c.formula[i])).map(pcOf))].filter(p => !sus.has(p));
  const voice = { upper: by(/^[♭♯]?(2|4|6|9|11|13)$/), tension: by(/^[♭♯]?(9|11|13)$/), guide: by(/^(♭?3|[♭𝄫]?7)$/) };
  return { pcs, bass: c.bass ? pcOf(c.bass) : r, optional, voice };
}

// ---------------------------------------------------------------- the key's five boxes (CAGED)
/** a box: one of the key's five scale positions, named by the open-chord shape its tonic chord takes there, and
 *  its frets. `up`: the box at the nut where the home chord's shape would need frets below the nut, so that shape is
 *  played only in the box's copy an octave up (R7F3). `again`: the same box 12 frets up, wherever it is whole on the
 *  neck (F35, F157): the box moved exactly 12 frets, for the lowest the 12th fret its new nut (12–15 or 12–16), so the
 *  same fingering plays it there */
export interface Box { shape: string; lo: number; hi: number; up?: true; again?: Box }
/** the neck's last fret: 22, the usual count on an electric guitar (F157) */
export const LAST_FRET = 22;
// each box's frets from the fret e of the major tonic on the low E string (C major, e = 8: E 7–10, D 9–13,
// C 0–3 (12–15), A 2–6, G 4–8). Each holds an unbroken run of the scale, string to string: the A box takes the
// one-fret stretch it needs (in C, F on the B string's 6th fret, between E and G)
const MAJOR_BOXES: [string, number, number][] = [['E', -1, 2], ['D', 1, 5], ['C', 4, 7], ['A', 6, 10], ['G', 8, 12]];
// the same boxes in the relative minor, named by the minor tonic chord's shape (Am in C's C box is the open Am)
const MINOR_NAME: Record<string, string> = { E: 'D', D: 'C', C: 'A', A: 'G', G: 'E' };
/** each shape's lowest root string (0 the low E) and its lowest fret from that root, major and minor alike: E 022100
 *  and Em 022000 on the 6th, from 0; A x02220 on the 5th; D xx0232 on the 4th; C x32010 on the 5th, 3 below its root;
 *  G 320003 on the 6th, 3 below */
const SHAPE_ROOT: Record<string, [number, number]> = { E: [0, 0], A: [1, 0], D: [2, 0], C: [1, -3], G: [0, -3] };

/** the key's five boxes up the neck, each at its lowest place. A box that would start at fret −1 is the open
 *  position, frets 0–4: the notes it would have at fret −1 are there 4 frets up on the string below (E major's
 *  G♯: fret 4 of the low E string, not fret −1 of the A string). Each that is whole within the neck comes again an octave up (`again`):
 *  the five boxes fill twelve frets, and the cycle starts over at the 12th, which players treat as a new nut:
 *  a copy is the box moved 12 frets, note for note (open strings fretted at the 12th) */
export function boxes(tonic: number, minor: boolean): Box[] {
  const e = mod((minor ? tonic + 3 : tonic) - 4, 12);
  const out = MAJOR_BOXES.map(([n, a, b]): Box => {
    const lo = mod(e + a + 1, 12) - 1, hi = lo + b - a;
    const shape = minor ? MINOR_NAME[n] : n, top = lo < 0 ? Math.max(hi, 4) : hi;
    // at the nut, the home chord takes the box's shape only where the shape's root lies in the box and its lowest
    // fret is not below the nut: the open D in D's D box (xx0232), not B's C shape (it would need fret −1)
    const [rs, off] = SHAPE_ROOT[shape], r = mod(tonic - TUNING[rs], 12), plays = lo >= 0 || (r <= top && r + off >= 0);
    return { shape, lo: Math.max(0, lo), hi: top, ...(plays ? {} : { up: true as const }) };
  }).sort((x, y) => x.lo - y.lo);
  return out.map(b => (b.hi + 12 > LAST_FRET ? b : { ...b, again: { shape: b.shape, lo: b.lo + 12, hi: b.hi + 12 } }));
}
/** the shape a chord takes in one of the key's boxes: the chord's own five shapes lie in the windows boxes() gives
 *  for its root (major, or minor named by the minor chord's shapes), and the box takes the one whose window sits
 *  nearest it, around the neck. A chord other than the tonic takes another shape than the box's name: in C major's
 *  G box (frets 4–8), G is played in its D shape (xx5787), and in the E box (7–10) in its C shape */
export function chordShapeIn(b: Box, root: number, minor: boolean): string {
  const mid = (x: Box) => (x.lo + x.hi) / 2, gap = (d: number) => Math.min(mod(d, 12), mod(-d, 12));
  const own = boxes(root, minor);
  return own.reduce((p, q) => (gap(mid(q) - mid(b)) < gap(mid(p) - mid(b)) ? q : p)).shape;
}
/** where each CAGED shape has its roots: string (0 the low E … 5 the high E) → frets from the root on its lowest
 *  string. E: 6, 4, 1 (022100); D: 4, 2 (xx0232); C: 5, 2 (x32010); A: 5, 3 (x02220); G: 6, 3, 1 (320003). Minor
 *  shapes keep their roots where the major ones have them (Em 022000, Am x02210, Dm xx0231) */
const ROOTS: Record<string, Record<number, number>> = {
  E: { 0: 0, 2: 2, 5: 0 }, D: { 2: 0, 4: 3 }, C: { 1: 0, 4: -2 }, A: { 1: 0, 3: 2 }, G: { 0: 0, 3: -3, 5: 0 },
};
/** the two forms that share a lowest root string, as their open major chords lie, fret by fret from that root (the
 *  strings below it unused): on the 6th, E 022100 and G 320003; on the 5th, A x02220 and C x32010; on the 4th, D
 *  xx0232 and the E shape's top, xx3211 (F) */
const OPEN_FORM: Record<number, [number[], number[]]> = {
  0: [[0, 2, 2, 1, 0, 0], [0, -1, -3, -3, -3, 0]],
  1: [[0, 0, 2, 2, 2, 0], [0, 0, -1, -3, -2, -3]],
  2: [[0, 0, 0, 2, 3, 2], [0, 0, 0, -1, -2, -2]],
};
/** the CAGED shape a voicing is, read from where its roots lie: every root on a string where that shape has one, at
 *  its fret (xx3211, F, is the top of the E shape: roots on the 4th and 1st strings; xx0232 the D shape: 4th and
 *  2nd). A partial grip takes the name of the full shape it is part of. Where its roots fit two shapes (a root on
 *  the 4th string alone: E or D), the way the hand reaches from the root decides; where it reaches both ways, or
 *  the roots fit no shape (no root, or the bass of a slash chord alone), the one whose window, among the chord's
 *  own five, holds most of its notes, then the box's own (`prefer`). The name never depends on the box where the
 *  form alone decides it: 242222 (F♯m7) is the E form in every box. Null when no root is played */
export function shapeOf(v: Voicing, root: number, minor = false, prefer?: string): string | null {
  const rs = v.frets.flatMap((f, s) => (f !== null && mod(TUNING[s] + f, 12) === mod(root, 12) ? [[s, f]] : []));
  if (!rs.length) return null;
  const fits = Object.keys(ROOTS).filter(n => rs.every(([s]) => s in ROOTS[n]) &&
    new Set(rs.map(([s, f]) => mod(f - ROOTS[n][s], 12))).size === 1);
  if (fits.length === 1) return fits[0];
  // two shapes share the roots played (RNA1, RR2F1). From a root on the 6th string they are E (022100, 242222 for
  // F♯m7) and G (320003); on the 5th, A (x02220, x24342 for Bmaj7) and C (x32010, x-10-9-10-10-x for G9); on the
  // 4th, D (xx0232, xx2434 for E7) and E's top (xx3211). First, the form whose open chord its other strings lie
  // nearest, fret for fret from the root (7x776x, Bø7, is the E form with its 5th lowered, not a G form); then the
  // way the hand reaches from the root: a grip at or above it is the upper form (E, A, D), one below it the lower
  // (G, C, E's top); on the 3rd string, up G, down A; on the 2nd, up C, down D; on the 1st, up E, down G
  let lean: string | null = null;
  if (fits.length === 2) {
    const [s0, f0] = rs[0], WAY: Record<number, [string, string]> = { 0: ['E', 'G'], 1: ['A', 'C'], 2: ['D', 'E'], 3: ['G', 'A'], 4: ['C', 'D'], 5: ['E', 'G'] };
    const [u, d] = WAY[s0];
    if (fits.includes(u) && fits.includes(d)) {
      const off = OPEN_FORM[s0];
      if (off) {
        const cost = (t: number[]) => v.frets.reduce<number>((c, f, s) => (f === null || s <= s0 ? c : c + Math.abs(f - f0 - t[s])), 0);
        const cu = cost(off[0]), cd = cost(off[1]);
        if (Math.abs(cu - cd) >= 2) return cu < cd ? u : d;
      }
      const rest = v.frets.filter((f, s): f is number => f !== null && f > 0 && s !== s0);
      const up = rest.filter(f => f > f0).length, down = rest.filter(f => f < f0).length;
      if (up && !down) return u;
      if (down && !up) return d;
      // (all at the root's fret: from the 6th, 5th or 4th string the barre of the upper form, 2x222x the E form's
      // m7; on the top strings both forms hold it, xxx555 in A's C6 x35555 and G's 8-7-5-5-5-5, so the box decides)
      if (rest.length && !up && !down && s0 <= 2) return u;
      if (up !== down) lean = up > down ? u : d;
    }
  }
  // a hybrid, reaching both ways (C6 87798x: E 3rd-string and 2nd-string notes, G 5th- and 4th-string ones): the
  // form whose window among the chord's own five holds most of it (C6's E window, frets 7–10: R7F11), then the box's
  // own name, then the way most of its notes lie
  const own = boxes(root, minor), within = (f: number, b: Box) => (f === 0 ? b.lo === 0 : [0, 12, -12].some(d => f + d >= b.lo && f + d <= b.hi));
  const score = (n: string) => { const b = own.find(x => x.shape === n); return b ? v.frets.filter(f => f !== null && within(f, b)).length : -1; };
  const pool = fits.length ? fits : Object.keys(ROOTS), top = Math.max(...pool.map(score)), best = pool.filter(n => score(n) === top);
  if (best.length === 1) return best[0];
  if (prefer && best.includes(prefer)) return prefer;
  if (lean && best.includes(lean)) return lean;
  return best[0];
}
/** in the box at the nut a pitch is played once: a note that the next string up has within the box is left to it
 *  (the B on the G string's 4th fret is the open B string), so the open boxes hold two pentatonic notes a string, as
 *  taught (R7F15) */
export function playedTwice(s: number, f: number, b: Box): boolean {
  if (b.lo !== 0 || s >= 5 || f === 0) return false;
  const g = TUNING[s] + f - TUNING[s + 1];
  return g >= 0 && g <= b.hi;
}
/** a scale's notes in a box, as [string, fret] (0 the low E), up to the last fret: those inside the box, each pitch once
 *  at the nut (playedTwice), a string keeping two notes */
export function scaleInBox(pcs: number[], b: Box): [number, number][] {
  const out: [number, number][] = [];
  for (let s = 0; s < 6; s++) {
    const on = [...Array(LAST_FRET + 1).keys()].filter(f => pcs.includes(mod(TUNING[s] + f, 12)) && (f === 0 ? b.lo === 0 : f >= b.lo && f <= b.hi));
    const twice = on.filter(f => playedTwice(s, f, b));
    for (const f of on) if (!(twice.includes(f) && on.length - twice.length >= 2)) out.push([s, f]);
  }
  return out;
}
/** how each of a scale's notes becomes another scale's, in frets: the notes they share stay, and the rest are matched where
 *  they move least (A natural minor to harmonic: G up 1) */
export function scaleShift(from: number[], to: number[]): Map<number, number> {
  const a = from.filter(p => !to.includes(p)).sort((x, y) => x - y), b = to.filter(p => !from.includes(p)).sort((x, y) => x - y), step = (p: number, q: number) => mod(q - p + 6, 12) - 6;
  const turn = (k: number) => a.map((p, i) => step(p, b[(i + k) % b.length])), cost = (l: number[]) => l.reduce((s, d) => s + Math.abs(d), 0);
  const best = a.length && a.length === b.length ? b.map((_, k) => turn(k)).reduce((m, l) => (cost(l) < cost(m) ? l : m)) : [];
  return new Map(from.map(p => [p, a.includes(p) ? best[a.indexOf(p)] ?? 0 : 0]));
}
/** a scale beside the key's own, in a box: the box's own pattern with the notes that differ moved in place, as players learn
 *  harmonic minor from the natural; a note moved past the nut is played on the string below */
export function alteredInBox(key: number[], pcs: number[], b: Box): [number, number][] {
  const by = scaleShift(key, pcs);
  return scaleInBox(key, b).flatMap(([s, f]): [number, number][] => { const g = f + by.get(mod(TUNING[s] + f, 12))!;
    return g > LAST_FRET ? [] : g >= 0 ? [[s, g]] : s ? [[s - 1, g + TUNING[s] - TUNING[s - 1]]] : []; });
}
/** the blues scale in a box as players learn it (RR2F4): the box's minor pentatonic, and each ♭5 once, on the string
 *  of the 4 just below it, a fret past the box where the box ends there (A blues, box 1 at frets 5–8: the 5th string
 *  5 6 7, the 3rd string 5 7 8; box 2 at 7–10: the 6th and 1st strings 8 10 11), never the 7-note box's own band,
 *  which drew E♭ twice in box 1 and none in box 2 */
export function bluesInBox(root: number, b: Box): [number, number][] {
  const pent = scaleInBox(MINOR_PENTA.map(i => mod(root + i, 12)), b);
  // (at the nut a 4 the box keeps twice, on a string and as the next open string, gets one ♭5, the lower fret: F♯
  // blues, the 2nd string's 1st fret, not the 3rd string's 5th)
  const flat5 = pent.filter(([s, f]) => mod(TUNING[s] + f - root, 12) === 5 && f + 1 <= LAST_FRET).map(([s, f]) => [s, f + 1] as [number, number])
    .sort((x, y) => x[1] - y[1]).filter((n, i, xs) => xs.findIndex(m => TUNING[m[0]] + m[1] === TUNING[n[0]] + n[1]) === i);
  return [...pent, ...flat5];
}
/** a shape lies in the box: its fretted notes inside it, open strings only in a box at the nut */
export const inBox = (frets: (number | null)[], b: Box) =>
  frets.every(f => f === null || (f === 0 ? b.lo === 0 : f >= b.lo && f <= b.hi));

/** the drop-3 voicings (decision 9): the root on the 6th string, the 5th string muted by the finger on it, then 7th,
 *  3rd and 5th (or the ♭5): G7 3x343x, Gmaj7 3x443x, Gm7 3x333x, Bø7 7x776x; and by the same hand the 13th (G13
 *  3x345x, the 13 in the 5th's place: RR2F7) and the diminished 7th (G°7 3x232x: RR2F15). (A shell is root, 3rd and
 *  7th alone, 3x34xx; RNA7.) Frets from the root's */
const SHELLS: (number | null)[][] = [[0, null, 0, 1, 0, null], [0, null, 1, 1, 0, null], [0, null, 0, 0, 0, null], [0, null, 0, 0, -1, null],
  [0, null, 0, 1, 2, null], [0, null, -1, 0, -1, null]];

/** the chord's shapes inside a box (the rules of voicings(), the hand still within four frets): the fullest,
 *  easiest one for each string the bass can sit on, low E first; with shells, the drop-3 voicings that fit as well */
export function boxVoicings(tones: number[], bass: number, optional: number[], b: Box, voice: Voice = PLAIN, shells = false, alsoStandard?: Voicing[]): Voicing[] {
  const pcs = [...new Set(tones.map(t => mod(t, 12)))], need = pcs.filter(p => !optional.includes(p));
  const opts = TUNING.map(t => {
    const o: number[] = [];
    for (let f = b.lo === 0 ? 0 : b.lo; f <= b.hi; f++) if (pcs.includes(mod(t + f, 12))) o.push(f);
    return o;
  });
  const best = new Map<number, [number, Voicing]>(), std = new Map<string, Voicing>();
  const consider = (fr: (number | null)[], shell = false) => {
    const played = fr.flatMap((f, s) => (f === null ? [] : [[s, f]]));
    if (played.length < 3) return;
    const got = new Set(played.map(([s, f]) => mod(TUNING[s] + f, 12)));
    if (!need.every(x => got.has(x))) return;
    const fretted = played.filter(([, f]) => f > 0).map(x => x[1]);
    if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 3) return;
    const fg = fingering(fr);
    if (!fg) return;
    const v: Voicing = { frets: fr, midi: played.map(([s, f]) => TUNING[s] + f), pos: fretted.length ? Math.min(...fretted) : 0, ...fg };
    // of equals, the narrower hand: B in E major's open box is x24442, not x21402 (a four-fret stretch round an open B)
    const span = fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0;
    const score = played.length * 10 - fg.fingers * 3 + got.size * 4 - span / 2 - v.midi[v.midi.length - 1] / 100 - misvoiced(v, voice) * 100 + standardness(fr) * 40 - (wholeG(v) ? 30 : 0);
    const low = played[0][0] + (shell ? 6 : 0), had = best.get(low);
    if (!had || score > had[0]) best.set(low, [score, v]);
    if (standardness(fr) && !misvoiced(v, voice)) std.set(fretString(v), v);
  };
  blocks(opts, bass, fr => consider(fr));
  if (shells) for (const t of SHELLS) for (let r = Math.max(1, b.lo); r <= b.hi; r++) {
    const fr = t.map(o => (o === null ? null : r + o));
    if (mod(TUNING[0] + r, 12) === mod(bass, 12) && inBox(fr, b) && fr.every((f, s) => f === null || pcs.includes(mod(TUNING[s] + f, 12)))) consider(fr, true);
  }
  const out = [...best.entries()].sort((x, y) => x[0] - y[0]).map(x => x[1][1]);
  if (alsoStandard) alsoStandard.push(...[...std.values()].filter(v => !out.some(o => fretString(o) === fretString(v))));
  return out;
}

/** what a voicing must know of the chord's notes, as pitch classes: its added notes (2, 4, 6, 9, 11, 13), of those its
 *  tensions (9, 11, 13 and their altered forms), and its guide tones (3rd and 7th) */
export interface Voice { upper: number[]; tension: number[]; guide: number[] }
const PLAIN: Voice = { upper: [], tension: [], guide: [] };

/** the chord's shapes in a box as the neck offers them: well voiced first, then a grip players are taught (an open
 *  chord, then the E, A and D forms), then the fullest (one note per string), then the fewest fingers; after them,
 *  any other taught grip the box holds, which lost its bass string to another shape (Cadd9 x32033 beside x32030, G
 *  320033 beside 320003, C9 x32333 beside x3233x: RR2F7) */
// (a shape that breaks the rules of voicing is not offered at all unless players are taught it: in the box where
// C13 has only 857556, its 9 on the bass and its 13 under the 3rd and 7th, the box says no shape fits; RNA2, RNA3)
export const boxShapes = (tones: number[], bass: number, optional: number[], b: Box, voice: Voice = PLAIN, shells = false) => {
  const more: Voicing[] = [];
  const order = (a: Voicing, z: Voicing) => misvoiced(a, voice) - misvoiced(z, voice)
    || +wholeG(a) - +wholeG(z) || standardness(z.frets) - standardness(a.frets) || +oddSplit(a) - +oddSplit(z) || z.midi.length - a.midi.length || a.fingers - z.fingers;
  const main = boxVoicings(tones, bass, optional, b, voice, shells, more).filter(v => !misvoiced(v, voice) || standardness(v.frets) > 0).sort(order);
  return [...main, ...more.sort(order)];
};

/** The one shape with open strings ringing among notes up the neck that is practical in a box where the movable shapes give none (F310):
 *  Dadd9add11 x54055, Emadd9 075077. Strict, so that nothing is offered only because it is possible: four strings or more side by
 *  side, one or more of them open and two to four fingers on the rest, within three frets of each other; every note of the chord
 *  there (its 5th left out only with a 7th in it, as elsewhere); each string at least as high as the one below it, with no gap over
 *  an octave but over the bass, no 2nd at the bottom, and at most one half step between two strings; and well voiced, as every shape is */
export function openShape(p: ReturnType<typeof partsOf>, b: Box, seventh: boolean): Voicing | null {
  if (b.lo === 0 || b.hi > 12) return null;
  const opts = TUNING.map(t => [0, ...Array.from({ length: b.hi - b.lo + 1 }, (_, i) => b.lo + i)].filter(f => p.pcs.includes(mod(t + f, 12))));
  let best: [number, Voicing] | null = null;
  blocks(opts, p.bass, fr => {
    const midi = fr.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])), held = fr.filter((f): f is number => !!f), n = midi.length;
    if (n < 4 || held.length === n || held.length < 2 || held.length > 4 || Math.max(...held) - Math.min(...held) > 2) return;
    const got = new Set(midi.map(m => mod(m, 12))), steps = midi.slice(1).map((m, i) => m - midi[i]);
    if (!p.pcs.every(x => got.has(x) || seventh && p.optional.includes(x)) || steps.some((d, i) => d < 0 || i > 0 && d > 12) || steps[0] < 3 || steps.filter(d => d === 1).length > 1) return;
    const fg = fingering(fr); if (!fg) return;
    const v: Voicing = { frets: fr, midi, pos: Math.min(...held), ...fg }; if (misvoiced(v, p.voice) || oddSplit(v)) return;
    const score = got.size * 20 + n * 10 - fg.fingers * 3 - (Math.max(...held) - Math.min(...held)) + new Set(midi).size * 2 + standardness(fr) * 40;
    if (!best || score > best[0]) best = [score, v];
  });
  return best && (best as [number, Voicing])[1];
}
/** a chord's shapes in each of the key's boxes, as the neck offers them; a box that has none, here or 12 frets up, takes the practical one
 *  with open strings, where there is one that no other box shows. At Beginner only an open chord as charts write it (E 022100 in G♭, not x76454 up the neck: F382),
 *  or the one shape of a chord that has no other anywhere */
export function shapesInBoxes(c: TypedChord, bs: Box[], beginner: boolean): Voicing[][] {
  const p = partsOf(c), of = (b: Box) => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, !beginner), out = bs.map(of), seventh = c.formula.some(f => /^[♭𝄫]?7$/.test(f));
  const known = beginner && out.some(l => l.length);
  bs.forEach((b, i) => { if (out[i].length || b.again && of(b.again).length) return; const v = openShape(p, b, seventh); if (v && (!known || standardness(v.frets) === 2) && !out.some(l => l.some(w => fretString(w) === fretString(v)))) out[i] = [v]; });
  return out;
}

/** a shape no chart gives that splits the hand: fretted notes on both sides of two or more open strings ringing
 *  between them (F6/9 100011: the index on the 6th string, the middle and ring on the top two; A♭mMaj7 421003). It
 *  comes after a shape that keeps the hand together (F6/9 xx3233), however many strings that one has (RR2F15). A
 *  taught grip is never one (G 320003, D/F♯ 200232) */
export const oddSplit = (v: Voicing) => {
  if (standardness(v.frets)) return false;
  const fretted = v.frets.flatMap((f, s) => (f !== null && f > 0 ? [s] : []));
  return fretted.some((s, i) => i > 0 && v.frets.slice(fretted[i - 1] + 1, s).filter(f => f === 0).length >= 2);
};

/** the whole G-form barre, the 6th string three frets past the barre with the 1st string played too (C7 875556, C6
 *  875555) or more notes past it (Cadd9 87575x): it plays, but players take its parts (8-7-5-5-5-x, x-x-5-5-5-8), so
 *  it comes after them (RNA5) */
export const wholeG = (v: Voicing) => {
  const fretted = v.frets.filter((f): f is number => f !== null && f > 0), lo = Math.min(...fretted);
  return v.frets[0] !== null && v.frets[0] - lo >= 3 && v.frets.filter(f => f === lo).length >= 2
    && (v.frets[5] !== null || v.frets.filter((f, s) => s > 0 && f !== null && f > lo).length > 1);
};

/** how far a voicing breaks the rules of voicing (G8):
 *  - an added note sits higher up, never right above the bass, where it muddies the chord (Em6 022020, not 042000;
 *    Cadd9 x32030, not x30010); a suspended 4th or 2nd is no added note (Csus4 x33011, partsOf);
 *  - a tension sits above the 3rd and the 7th, the chord's guide tones (C9 x3233x, its D over E and B♭; not
 *    x30310; A13 with its F♯ over the G, not x04020) */
export const misvoiced = (v: Voicing, voice: Voice) => {
  const low = (pcs: number[]) => Math.min(...v.midi.filter(m => pcs.includes(mod(m, 12))));
  const above = voice.tension.every(t => !v.midi.some(m => mod(m, 12) === t) || voice.guide.every(g => !(low([g]) < Infinity) || low([t]) > low([g])));
  return (v.midi.length > 1 && voice.upper.includes(mod(v.midi[1], 12)) ? 1 : 0) + (above ? 0 : 1);
};

/** every block of adjacent strings from the options per string, its lowest note the bass */
function blocks(opts: number[][], bass: number, consider: (fr: (number | null)[]) => void) {
  const cur: (number | null)[] = [];
  const walk = (s: number, started: boolean, ended: boolean) => {
    if (s === 6) { consider(cur.slice()); return; }
    cur[s] = null; walk(s + 1, started, started || ended);
    if (ended) return;
    for (const f of opts[s]) {
      if (!started && mod(TUNING[s] + f, 12) !== mod(bass, 12)) continue;
      cur[s] = f; walk(s + 1, true, false);
    }
    cur[s] = null;
  };
  walk(0, false, false);
}

/** the fingers a shape needs: one per fretted note, or one barre across the lowest fret and one per note above
 *  it; null when it needs more than four, or the index finger across an open string that should ring */
function fingering(fr: (number | null)[]): { fingers: number; barre: number | null } | null {
  const played = fr.flatMap((f, s) => (f === null ? [] : [[s, f]])), fretted = played.filter(([, f]) => f > 0);
  if (!fretted.length) return { fingers: 0, barre: null };
  const minF = Math.min(...fretted.map(x => x[1])), on = fretted.filter(x => x[1] === minF).map(x => x[0]);
  // a grip with a taught fingering is held as taught, a barre by another finger included (C6 x35555: 1 3 3 3 3, the
  // ring across the top four strings, RR2F3; C9 x32333: 2 1 3 3 3)
  const t = taught(fr);
  if (t) {
    const used = t.filter((g): g is number => g !== null);
    return { fingers: new Set(used).size, barre: used.filter(g => g === 1).length > 1 ? minF : null };
  }
  // up to four fretted notes take a finger each, open strings ringing between them (A7 x02020, D°7 xx0101); only a
  // barre, needed for more, would lie across an open string (G4). But between two notes on the lowest fret, an open
  // string and a note further up cannot both lie: the hand arched over the one would deaden the other (F 10321x,
  // Fmaj7 102210, B♭maj7 x10231 are no grips; D/F♯ 200232 is, the open strings and the 3 between other pairs)
  for (let i = 1; i < on.length; i++) {
    const inside = played.filter(([s]) => s > on[i - 1] && s < on[i]);
    if (inside.some(([, f]) => f === 0) && inside.some(([, f]) => f > minF)) return null;
  }
  if (fretted.length <= 4) return fingersFor(fr) ? { fingers: fretted.length, barre: null } : null;
  if (played.some(([s, f]) => s > on[0] && f < minF)) return null;              // an open string under the barre
  const fingers = 1 + fretted.filter(([, f]) => f > minF).length;
  return fingers > 4 || !fingersFor(fr) ? null : { fingers, barre: minF };
}

/** the fingers a player puts on a shape, per string (1 index … 4 little; null on an open or muted string), or null
 *  when no hand plays it. The rules guitar methods teach:
 *  - one finger per fret from the index at the lowest fret (at fret 1 in the open position): a note k frets above
 *    it wants finger k + 1 (Am barre 577555: 1 3 4 1 1 1, not 1 2 3; Cmaj7 x32000: 3 2), squeezed together only
 *    where the fingers run out (A-shape barre x35553: 2 3 4); of equals, the higher fingers (Em 022000: 2 3);
 *  - a higher finger never sits on a lower fret, and reaches at most one fret past its place;
 *  - on one fret, the lower string takes the lower finger (E 022100: 2 3 1; G 320003: 3 2 4);
 *  - a finger past the index may lie beyond higher ones (on higher strings) a fret behind them (D xx0232: 1 3 2),
 *    two frets behind only one of them, the next string over or along the slant (x-8-7-5-6-5: 4 3 1 2 1); never
 *    crossed (x10331 has no fingering);
 *  - at most three fingers side by side on one fret;
 *  - open strings may ring between fretted notes (A7 x02020), never under a barre;
 *  - the index barres the lowest fret when the shape needs more than four fingers (F 133211: 1 3 4 2 1 1), and may
 *    lie across adjacent strings on that fret where it frees the fourth finger (xx3211: 3 2 1 1; A x02220 stays
 *    1 2 3), but never across an open string
 *    or a muted one, which it would sound; it does not barre strings apart (D xx0232 is 1 3 2, not a barre).
 *  - with a barre, at most one note a full three frets past it: the whole G-shape barre (13-12-10-10-10-13 for F)
 *    is no shape players hold; they take its parts (xx-10-10-10-13, or 13-12-10-10-10-x); and not notes two frets
 *    past it on both sides of it (Cmaj7 875557: they take xx5557).
 *  Of the fingerings these allow, the one nearest one finger per fret wins, a barre not needed counting one more */
export function fingersFor(fr: (number | null)[]): (number | null)[] | null {
  const t = taught(fr);
  if (t) return t;
  const notes = fr.flatMap((f, s) => (f === null || f === 0 ? [] : [{ s, f }]));
  const out: (number | null)[] = fr.map(() => null);
  if (!notes.length) return out;
  const minF = Math.min(...notes.map(n => n.f)), atMin = notes.filter(n => n.f === minF);
  const lo = atMin[0].s, hi = atMin[atMin.length - 1].s;
  // a barre: every string between its ends played at or above its fret; laid only where it costs less (below)
  const canBarre = atMin.length > 1 && fr.slice(lo, hi + 1).every(f => f !== null && f >= minF);
  // (also where the fingers alone cannot: D° xx0131 is the index across fret 1, the 3rd finger on the 2nd string)
  const options = [false, ...(canBarre ? [true] : [])];
  // the index's fret: the first in the open position (the hand stays there, Cmaj7 x32000 is 3 2), else the lowest
  const base = fr.includes(0) ? 1 : minF;
  let best: [number, number[]] | null = null;
  for (const barre of options) {
    const rest = barre ? notes.filter(n => n.f !== minF) : notes;
    const fixed = barre ? atMin.map(n => ({ ...n, g: 1 })) : [];
    const free = barre ? [2, 3, 4] : [1, 2, 3, 4];
    if (rest.length > free.length) continue;
    const g: number[] = [];
    const walk = (i: number, used: Set<number>) => {
      if (i === rest.length) {
        const all = [...fixed, ...rest.map((n, j) => ({ ...n, g: g[j] }))];
        // four fingers side by side on one fret only with no open string ringing between them (Gm7 3x333x, the 5th
        // string muted, holds; F9 101011, round open strings, does not)
        if (all.some(a => { const on = all.filter(n => n.f === a.f), lo = Math.min(...on.map(n => n.s)), hi = Math.max(...on.map(n => n.s));
          return new Set(on.map(n => n.g)).size > 3 && fr.some((f, s) => f === 0 && s > lo && s < hi); })) return;
        // a finger past the index may lie beyond higher ones, on higher strings and behind them, as the hand slants
        // (D xx0232: the 2 under the 3; E-shape barre: the 2 under the 3 and 4). Two frets behind, only one of them,
        // on the next string or with a finger on a string between (Aadd9 x02420; C-shape barre x-8-7-5-6-5);
        // else the fingers cross (x10331, Gm7 310031, Bm x20402)
        const far = (a: typeof all[0]) => all.filter(b => b.g > a.g && b.s < a.s && b.f - a.f >= 2);
        if (all.some(a => a.g > 1 && (far(a).length > 1 || far(a).some(b => b.s < a.s - 1 &&
          !all.some(m => m !== a && m !== b && m.s > b.s && m.s < a.s && m.f >= a.f && m.f <= b.f))))) return;
        for (const a of all) for (const b of all) {
          if (a.g >= b.g) continue;
          if (a.f > b.f || b.f - a.f > b.g - a.g + 1) return;           // order up the neck, and the reach
          if (a.f === b.f && a.s > b.s) return;                          // on one fret, the lower string first
        }
        // with the index across the strings, one note at most a full three frets past it (the G-shape barre,
        // 3 2 1 1 1 4 with both outer strings at the far end, is a stretch players leave for its parts)
        if (barre && all.filter(n => n.f - minF >= 3).length > 1) return;
        // nor notes two frets past it on both sides of it, below its lowest string and above its highest: the hand
        // cannot reach round both ends (Cmaj7 875557, A♭maj7 431113; the dominant form 875556 reaches one fret, G5)
        if (barre && all.some(n => n.s < lo && n.f - minF >= 2) && all.some(n => n.s > hi && n.f - minF >= 2)) return;
        // ties go to the higher fingers, which keep the index free (Em 022000: 2 3; Fm 133111: 1 3 4 1 1 1)
        // (a barre is one finger: its cost counted once, plus a little where the notes could take a finger each;
        // so A6 x02222 is one finger across, Dm7 xx0211 2 1 1, but A x02220 stays 1 2 3)
        const cost = (barre ? Math.abs(1 - (minF - base + 1)) + (notes.length <= 4 ? 1.5 : 0) : 0)
          + all.filter(n => !barre || n.f !== minF).reduce((c, n) => c + Math.abs(n.g - (n.f - base + 1)) - n.g / 1000, 0);
        if (!best || cost < best[0]) best = [cost, all.map(n => n.s * 10 + n.g)];
        return;
      }
      for (const k of free) if (!used.has(k)) { g[i] = k; used.add(k); walk(i + 1, used); used.delete(k); }
    };
    walk(0, new Set());
  }
  if (!best) return null;
  for (const x of (best as [number, number[]])[1]) out[Math.floor(x / 10)] = x % 10;
  return out;
}

/** a triad over a bass note, as guitarists play an upper-structure triad: the triad on three adjacent strings
 *  (the top three first), the bass on a lower string, the strings between muted, within four frets; the one
 *  nearest the home position */
export function triadOver(bass: number, triad: number[], home: number): Voicing | null {
  let best: [number, Voicing] | null = null;
  const want = new Set(triad.map(t => mod(t, 12)));
  for (let p = 0; p <= 12; p++) {
    const lo = p === 0 ? 0 : p, hi = p === 0 ? 3 : p + 3;
    const opt = (s: number, pcs: Set<number>) => { const o: number[] = []; for (let f = lo; f <= hi; f++) if (pcs.has(mod(TUNING[s] + f, 12))) o.push(f); return o; };
    for (const top of [3, 2, 1]) for (let b = 0; b < top; b++)
      for (const fb of opt(b, new Set([mod(bass, 12)]))) for (const f1 of opt(top, want)) for (const f2 of opt(top + 1, want)) for (const f3 of opt(top + 2, want)) {
        const got = new Set([f1, f2, f3].map((f, i) => mod(TUNING[top + i] + f, 12)));
        if (got.size !== want.size) continue;
        const fr: (number | null)[] = [null, null, null, null, null, null];
        fr[b] = fb; fr[top] = f1; fr[top + 1] = f2; fr[top + 2] = f3;
        const fretted = fr.filter((f): f is number => f !== null && f > 0);
        if (p === 0 ? fretted.length === 4 : Math.min(...fretted) !== p) continue;
        const fg = fingering(fr);
        if (!fg) continue;
        const v: Voicing = { frets: fr, midi: fr.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])), pos: p, ...fg };
        const score = Math.abs(p - home) * 10 + (3 - top) * 3 + (top - b - 1) * 2;
        if (!best || score < best[0]) best = [score, v];
      }
  }
  return best?.[1] ?? null;
}

/** `stretch`: the shape spans five frets (a diminished triad in root position on strings 6–4 or 5–3, B–D–F at
 *  7–5–3): drawn like every other inversion (VOIC-4, decision 29), with a note that it is a stretch */
export interface NeckTriad { set: number; inv: number; frets: number[]; stretch?: true }
/** a three-note chord in close position on each set of three adjacent strings (0: E A D … 3: G B E), in every
 *  inversion, up the neck to maxFret: the triads guitarists learn string set by string set. cyc: its pitch
 *  classes rising from the root (A C E); inversion i puts cyc[i] lowest. Each shape fits a four-fret window */
export function closeTriads(cyc: number[], maxFret = 15): NeckTriad[] {
  const out: NeckTriad[] = [];
  for (let set = 0; set < 4; set++) for (let inv = 0; inv < 3; inv++) {
    const want = [0, 1, 2].map(i => mod(cyc[(inv + i) % 3], 12));
    for (let f0 = 0; f0 <= maxFret; f0++) {
      if (mod(TUNING[set] + f0, 12) !== want[0]) continue;
      let m = TUNING[set] + f0;
      const fr = [f0];
      for (let i = 1; i < 3; i++) { m += mod(want[i] - m, 12) || 12; fr.push(m - TUNING[set + i]); }   // the next one up
      // (a span of four frets between the outer notes, five frets under the hand, is only the root-position
      // diminished triad on the two low sets, two minor 3rds each two frets back: players do play it, a stretch near
      // the nut and easier higher up, so it is drawn and marked: decision 29, RR2A4)
      const span = Math.max(...fr) - Math.min(...fr);
      if (fr.every(f => f >= 0 && f <= maxFret) && span <= 4) out.push({ set, inv, frets: fr, ...(span === 4 ? { stretch: true as const } : {}) });
    }
  }
  return out.sort((a, b) => a.set - b.set || Math.min(...a.frets) - Math.min(...b.frets));
}

/** pick up to n voicings spread along the neck: the best ones, no two within a fret of each other */
export function spread(vs: Voicing[], n = 6) {
  const out: Voicing[] = [];
  for (const v of vs) if (out.length < n && out.every(o => Math.abs(o.pos - v.pos) >= 2)) out.push(v);
  return out;
}

/** how far the hand moves between two voicings, in half steps: each note to the nearest note of the other
 *  voicing, both ways, halved (register matters here, unlike the map's VL, which counts pitch classes) */
export function handMove(a: Voicing, b: Voicing) {
  const near = (x: number, ys: number[]) => Math.min(...ys.map(y => Math.abs(x - y)));
  return (a.midi.reduce((s, x) => s + near(x, b.midi), 0) + b.midi.reduce((s, y) => s + near(y, a.midi), 0)) / 2;
}

/** the key's home position: where its tonic chord is first played, nearest the nut */
export const homePosition = (tonic: number[]) => Math.min(...voicings(tonic, tonic[0]).map(v => v.pos));

/** the frets as a chord chart writes them, low E first: x32010, or with dashes past fret 9 */
export const fretString = (v: Voicing) => {
  const xs = v.frets.map(f => (f === null ? 'x' : String(f)));
  return xs.some(x => x.length > 1) ? xs.join('-') : xs.join('');
};
