// The ⓘ popups' facts: for each term, a sentence about what is on screen (the home key or the chord selected).
// Pure: no DOM, so each fact can be tested in every key (info.ts draws the popup).
import { NAMES, pcTD, type Row } from '../core/cd';
import { homeMap, keySpelled, mapRoot, shownTriad, tonicName } from './homeMap';
import { beginnerChordName, chordOf, readIn } from './chordRead';
import { plainMove } from './plainWords';
import { blues, dominantOf, keysOf, markOver, pcOf, plainName, spellUp, triadName, type Triad } from './theory';
import { countMinor, interpretation, movesIn, movesOut, movesToAnyKey } from './transitions';

export interface InfoContext {
  home: [number, '' | 'm'];
  homeName: string;          // "C" or "Am"
  keyName: string;           // "C major"
  rows: Row[];               // the home's whole neighborhood (all 24 triads and the key's diminished chord)
  sel: Triad | null;         // the chord selected on the map
  selRow: Row | null;
  level?: 'beginner' | 'intermediate' | 'advanced';
  /** a mode is home: the facts are written for the 24 keys, so none is given (say less) */
  mode?: boolean;
}
/** each term's article is in the knowledge base (src/kb/<key>.md); here only its fact: a sentence about what is on
 *  screen, the home key or the chord selected */
interface Entry { fact(c: InfoContext): string;
  /** what a Beginner's popup says where the standard answer uses a term or a measure the level has not got
   *  (finding H4): another one-line answer, another fact, or none ('' says less) */
  plain?: { lead?: string; fact?(c: InfoContext): string } }

const triads = (c: InfoContext) => c.rows.filter(r => r.kind !== '°' && !r.home);
/** the key's own chord: one of its seven, or a minor key's major V, its dominant (decision 22; RRA7) */
const own = (c: InfoContext, r: Row) => r.order === 0 || (c.home[1] === 'm' && r.kind === '' && r.root === (c.home[0] + 7) % 12);
/** a row's chord as the panels name it (R7E8): a key chord by the key's spelling, any other by its plain name, so no
 *  sentence lists B♭♭ or F♯♯m where the map and the panel say A and Gm */
const rowName = (c: InfoContext, r: Row) => {
  const spelt = own(c, r) ? keySpelled(...c.home).find(n => pcOf(n) === r.root) : undefined;
  return (spelt ?? plainName(r.chord.replace(/m$/, ''))) + (r.kind === 'm' ? 'm' : '');
};
/** a chord named in a sentence without a double sharp or flat: B𝄫 is written A, as the map draws it (R7E8) */
const drawnChord = (n: string) => n.replace(/^([A-G](?:𝄪|𝄫|♯♯|♭♭))/, (_, r: string) => plainName(r.replace(/𝄪/g, '♯♯').replace(/𝄫/g, '♭♭')));
/** the blues root as the Blues tab names it (C♯ in D♭ major, E♭ in D♯ minor), so a fact and the tab agree */
const bluesRoot = (c: InfoContext) => NAMES[c.home[0]];
/** a term in mid-sentence: lower case, but a mode's or a nation's name keeps its capital (Neapolitan) */
const lowerTerm = (t: string) => /^(Aeolian|Dorian|Phrygian|Lydian|Mixolydian|Ionian|Locrian|Neapolitan|Picardy|German|French|Italian)\b/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
/** the home chord, as the map names it: what a fact about a chord is about while none is picked */
const HOMES = new Map<string, Triad>();
const homeTriad = (c: InfoContext) => {
  const id = c.home.join(''), got = HOMES.get(id);
  if (got) return got;
  const m = homeMap(...c.home), t = shownTriad(m.triangles.find(x => x.home)!, ...c.home);
  HOMES.set(id, t);
  return t;
};
const list = (xs: string[]) => xs.length < 3 ? xs.join(' and ') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];

// the open strings E A D G B E: in A the roots A D E are all open bass strings; in E, E and A are, and B is not
// (B7, x21202, is the open chord players use for it)
/** which of a blues' three roots are open bass strings (E, A, D), said of the root on screen and of no other
 *  (finding RSB9): A has all three (A D E); E two (E A; its V, B7, is the open chord x21202); D two (D A); G one (D);
 *  B one (E); where none is, nothing is said */
export function openRoots(root: string): string {
  const cs = blues(root).chords, open = cs.filter(c => ['E', 'A', 'D'].includes(c.root)).map(c => c.root);
  if (!open.length) return '';
  const n = ['', 'one', 'two', 'all three'][open.length];
  return `In ${root}, ${n}${open.length < 3 ? ' of the three' : ''} roots (${list(open)}) ${open.length === 1 ? 'is an open bass string' : 'are open bass strings'}.`
    + (root === 'E' ? ' B7 is an easy open chord.' : '');
}

/** the two major keys that hold a triad and are neighbors on the circle of fifths: its own key (where a major triad
 *  is I, a minor triad vi) and the next key clockwise (where it is IV, or ii). For Am: C and G (F and F♯ differ) */
export function neighborKeys(t: Triad): [string, string] {
  const k = keysOf(t).major, at = (n: string) => k.find(x => x.numeral === n)!.key;
  return t.kind ? [at('vi'), at('ii')] : [at('I'), at('IV')];
}

/** a key by the name the sentence spells it with, and, where the app's key list has it under the other name, that
 *  name once (finding RSB8): from F♯ major the key a 5th up is C♯ major, which the list calls D♭ major */
export const keyAs = (name: string, k: '' | 'm') => {
  const w = k ? 'minor' : 'major', listed = tonicName(pcOf(name), k);
  return listed === name ? `${name} ${w}` : `${name} ${w} (listed here as ${listed} ${w})`;
};
/** one step along the row of fifths: the next key, and the one note that changes. Spelled from the home key's own
 *  name, so the two keys are a 5th apart as written (D♯ minor → A♯ minor, B becomes B♯), and a minor key lands on a
 *  minor key (RSB8, RSB11). The note that rises is the major key's 4th, the minor key's 6th */
const slideLine = (c: InfoContext) => {
  const [r, k] = c.home, h = tonicName(r, k), was = k ? spellUp(h, 5, 8) : spellUp(h, 3, 5);
  return `Slide the outline one step right and you are in ${keyAs(spellUp(h, 4, 7), k)}: only one note changes, ${was} becomes ${spellUp(was, 0, 1)}. Neighboring keys on the circle of fifths are neighbors on the map.`;
};
/** the loop of P and L from a chord: six chords, each pair on one root (P keeps the root, so its name too), the pairs
 *  a major 3rd apart (L). A pair that holds one of the key's own chords is spelled as the key spells it; the others
 *  are spelled on from the pair before, with a root respelled where it would take a double accidental or E♯ B♯ F♭
 *  C♭. A loop of major 3rds must change spelling once: the change falls between chords from outside the key, across
 *  an L, never across a P and never on the key's own chord (R7E4: A → Am → F → Fm → C♯ → C♯m in A major) */
export function loopPL(c: InfoContext, t: Triad): string[] {
  const [r, mk] = c.home, own = keySpelled(r, mk);
  const nat = (mk ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => (r + x) % 12);
  const isKey = (pc: number, q: '' | 'm') => [0, q ? 3 : 4, 7].every(x => nat.includes((pc + x) % 12)) || (!!mk && !q && pc === (r + 7) % 12);
  const keyName = (pc: number) => own.find(n => pcOf(n) === pc);
  const clean = (n: string) => !/^(E♯|B♯|F♭|C♭)$/.test(n) && [3, 4].every(f => !/♯♯|♭♭|𝄪|𝄫/.test(spellUp(n, 2, f)) && !/♯♯|♭♭|𝄪|𝄫/.test(spellUp(n, 4, 7)));
  // (each L leaves from the pair's second chord, the one P made: up a major 3rd from a major chord, down from a minor)
  const q0 = t.kind, q1: '' | 'm' = q0 ? '' : 'm', roots: string[] = [];
  let root = t.names[0];
  for (let pair = 0; pair < 3; pair++) {
    if (pair) root = plainName(q1 ? spellUp(root, 5, 8) : spellUp(root, 2, 4));
    const pc = pcOf(root);
    if ((isKey(pc, q0) || isKey(pc, q1)) && keyName(pc)) root = keyName(pc)!;
    // (a pair from outside the key on the name whose two triads are both clean: F♯ and F♯m, not G♭ and G♭m with its B𝄫;
    // B♭ and B♭m, not A♯ with its C𝄪: RR2E8)
    else if (pair && !clean(root)) root = [SHARPS[pc], FLATS[pc]].find(clean) ?? root;
    roots.push(root);
  }
  const out = [roots[0] + q0, roots[0] + q1, roots[1] + q0, roots[1] + q1, roots[2] + q0, roots[2] + q1];
  return out.map(n => n.replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫'));
}
/** the major keys written on sheet music (up to seven sharps or flats) */
const WRITTEN_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'F', 'B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭'];
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const none = { fact: () => '' };
const RAW: Record<string, Entry> = {
  intervals: none, modes: none, boxes: none, voicings: none, closeTriads: none, upperTriads: none, cadence: none, progressions: none,
  vl: {
    fact: c => {
      const ts = triads(c), smooth = ts.filter(r => r.vl <= 2).sort((a, b) => a.vl - b.vl);
      const outside = smooth.filter(r => !own(c, r)), far = ts.filter(r => r.order === 0).sort((a, b) => b.vl - a.vl)[0];
      return `From ${c.homeName}, ${smooth.length} chords are within 2 half steps: ${list(smooth.map(r => rowName(c, r)))}.`
        + (outside.length && far ? ` ${outside.length === 1 ? 'One is' : `${outside.length} of them are`} outside the key (${list(outside.map(r => rowName(c, r)))}), while ${rowName(c, far)} (${far.key}), inside it, is ${far.vl} half steps away. Close for the hand is not the same as close in the key.` : '');
    },
  },
  // (the two distances, read on an example in the key: its 3rd, and its own chord one half step away)
  distances: {
    fact: c => {
      const sp = keySpelled(...c.home), f = (((pcOf(sp[2]) - pcOf(sp[0])) % 12) + 12) % 12, nv = Math.min(f, 12 - f);
      const ch = triads(c).filter(r => own(c, r)).sort((a, b) => a.vl - b.vl || b.td12 - a.td12)[0];
      return `${sp[2]}, the key’s 3rd, is VL ${nv}, TD₁₂ ${pcTD(f).toFixed(2)}: ${nv} half steps from ${sp[0]}, yet ${f === 4 ? 'a major 3rd, 5:4' : 'a minor 3rd, 6:5'}, a simple ratio, so a small TD₁₂.`
        + (ch && ch.vl === 1 ? ` ${rowName(c, ch)} is VL 1, TD₁₂ ${ch.td12.toFixed(2)}: only one note moves, a half step, yet a half step is far from any simple ratio (its simplest is 16:15), so a larger TD₁₂.` : '');
    },
  },
  td: {
    fact: c => {
      const ts = triads(c), near = [...ts].sort((a, b) => a.td12 - b.td12)[0];
      const twist = ts.filter(r => r.vl <= 2 && !own(c, r)).sort((a, b) => b.td12 - a.td12)[0];
      return `The chord with the lowest TD₁₂ from ${c.homeName} is ${rowName(c, near)}${near.key ? ` (${near.key})` : ''}, at ${near.td12.toFixed(2)}.`
        + (twist ? ` ${c.homeName} → ${rowName(c, twist)} moves only ${twist.vl} half step${twist.vl === 1 ? '' : 's'}, yet its TD₁₂ is ${twist.td12.toFixed(2)}: near for the hand, far in tonal distance.` : '');
    },
  },
  scale: {
    fact: c => {
      const [r, k] = c.home, tonic = tonicName(mapRoot(r, k), '');
      const lt = spellUp(tonic, 6, 11), four = spellUp(tonic, 3, 5), v = spellUp(tonic, 4, 7), h = tonicName(r, k);
      const tt = !k ? `The tritone here is ${lt}–${four}; put ${v} under it and you get ${v}7, the dominant 7th that resolves to ${tonic}. `
        : `${c.keyName} (natural minor) has its relative major’s tritone, ${lt}–${four}, in ii°; for a real pull home, minor keys raise the 7th: ${spellUp(h, 4, 7)}7 → ${c.homeName}. `;
      return tt + slideLine(c);
    },
    plain: { lead: 'The scale boundary outlines the key’s chords on the map, all in one place; the red band marks the scale’s diminished chord.', fact: c => slideLine(c) },
  },
  circle: {
    fact: c => {
      const [r, k] = c.home, tonic = tonicName(mapRoot(r, k), '');
      const arc = [spellUp(tonic, 3, 5), tonic, spellUp(tonic, 4, 7), spellUp(tonic, 1, 2), spellUp(tonic, 5, 9), spellUp(tonic, 2, 4), spellUp(tonic, 6, 11)];
      // a minor key has its relative major's seven notes, counted from its own tonic (the 5th of the arc):
      // A minor is F C G D A E B, four fifths below A to two above; its neighbors are the minor keys a 5th away
      const h = tonicName(r, k);
      if (k) return `${c.keyName} is the arc ${arc.join(' ')}: four fifths below the tonic to two above. One step clockwise is ${keyAs(spellUp(h, 4, 7), 'm')}, one step back ${keyAs(spellUp(h, 3, 5), 'm')}: each keeps six of these notes.`;
      return `${c.keyName} is the arc ${arc.join(' ')}: a fifth below the tonic to five above. One step clockwise, ${keyAs(spellUp(tonic, 4, 7), '')}, keeps six of them and sharpens ${arc[0]}.`;
    },
    // (Beginner reads "home" for the tonic everywhere else: RSB11)
    plain: { fact: c => INFO.circle.fact(c).replace(/the tonic/g, 'home') },
  },
  color: {
    fact: c => {
      const ts = triads(c), near = ts.filter(r => r.td12 < 5.5), out = near.filter(r => !own(c, r));
      return `${near.length} of the 23 other triads are near ${c.homeName} (TD₁₂ < 5.5)${out.length ? `, and ${out.length} of those are outside the key: ${list(out.map(r => rowName(c, r)))}. By the app’s own measure, they are the outside chords nearest home.` : '.'}`;
    },
    plain: { lead: 'The color code paints each chord by its job in the key (home, away from home, tension) or by whether it is major or minor.', fact: () => '' },
  },
  moves: {
    fact: c => {
      // (no chord picked: the home chord, so the example is the key on screen: R7E13)
      const t = c.sel ?? homeTriad(c);
      const hex = loopPL(c, t);
      return `Alternate P and L from ${hex[0]} and after six chords you are back where you started: ${hex.join(' → ')} → ${hex[0]}. This hexatonic cycle is a favorite of film composers.`;
    },
    plain: { fact: c => {
      const hex = loopPL(c, c.sel ?? homeTriad(c));
      return `Alternate P and L from ${hex[0]} and after six chords you are back where you started: ${hex.join(' → ')} → ${hex[0]}. Film composers love this loop of six chords.`;
    } },
  },
  v7: {
    fact: c => {
      const t = c.sel;
      if (!t) return 'Any major or minor chord can be approached from its own V7.';
      const d = dominantOf(t), rn = c.selRow?.key;
      // the V7's notes against the key's own (natural minor in a minor key): G7 (G B D F) is in A minor, as its VII7
      const r5 = spellUp(t.names[0], 4, 7), v7pcs = [r5, spellUp(r5, 2, 4), spellUp(r5, 4, 7), spellUp(r5, 6, 10)].map(pcOf);
      const scale = (c.home[1] ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(s => (c.home[0] + s) % 12);
      const own = v7pcs.every(p => scale.includes(p));
      return rn && rn !== 'I' && rn !== 'i'
        ? own ? `${triadName(t)} is ${rn} in ${c.keyName}, and ${d.v7} is the key’s own chord: ${d.v7} → ${triadName(t)} treats ${triadName(t)} as home for a moment. Musicians call ${d.v7} the dominant of ${rn}, written V7/${rn}.`
          : `${triadName(t)} is ${rn} in ${c.keyName}, so ${d.v7} → ${triadName(t)} borrows a dominant from outside the key. Musicians call ${d.v7} a secondary dominant, written V7/${rn}.`
        : `${d.v7} → ${triadName(t)} works from anywhere: whatever came before, ${d.v7} announces that ${triadName(t)} is coming.`;
    },
  },
  toAny: {
    fact: c => {
      const t = c.sel;
      if (!t) return 'Click a chord to see the moves that lead to it in any key.';
      const any = movesToAnyKey(t);
      return `${drawnChord(any[0].chord)} and ${drawnChord(any[1].chord)} lead to ${triadName(t)} in every key, and ${any.slice(2).map(a => drawnChord(a.chord)).join(', ')} lead back by one flip. Below them, the home key decides which of these matter most, and adds its own.`;
    },
  },
  readings: {
    fact: c => {
      const t = c.sel;
      if (!t) return 'Click a chord to see which of its moves the key gives a meaning to.';
      const key = { tonic: tonicName(...c.home), kind: c.home[1] }, os = movesOut(key, t), n = os.filter(o => interpretation(o)).length;
      return `${['None', 'One', 'Two', 'All three'][n]} of ${triadName(t)}’s ${n === 3 ? '' : 'three '}moves ${n < 2 ? 'reads' : 'read'} differently in ${c.keyName}.`;
    },
  },
  into: {
    fact: c => {
      const t = c.sel;
      if (!t) return '';                    // a typed chord is on show, not one picked on the map: nothing to add
      // the chord panel's own first row into it, with its numeral and term (decision 23's numerals, one source: RR2E6)
      const key = { tonic: tonicName(...c.home), kind: c.home[1] }, ch = chordOf(triadName(t));
      const m = ch && readIn(ch, { key, keyName: c.keyName, homeName: c.homeName, triad: t, row: c.selRow }, c.level ?? 'intermediate').leads[0];
      const num = m?.nums?.split(' → ')[0];
      // ("leads to", not "pulls toward": in a deceptive cadence G7 pulls toward C and lands on Am, finding RSB2)
      return m ? `In ${c.keyName}, the first move that leads to ${triadName(t)} is ${m.other.name}${num ? ` (${num})` : ''}: ${lowerTerm(m.term)}.` : '';
    },
    // Beginner: the panel's own first row, in its words and with the map's chord names, and no numeral (RSB2)
    plain: { fact: c => {
      const t = c.sel;
      if (!t) return '';
      const key = { tonic: tonicName(...c.home), kind: c.home[1] }, name = beginnerChordName(triadName(t), key), ch = chordOf(name);
      const m = ch && readIn(ch, { key, keyName: c.keyName, homeName: c.homeName, triad: t, row: c.selRow }, 'beginner').leads[0];
      return m ? `In ${c.keyName}, the first chord that leads into ${name} is ${m.other.name}. ${plainMove(m.term, !!(m.landsHome ?? m.home), { dir: 'in', from: m.other.name, to: name, fromNotes: m.other.notes, toNotes: ch.notes, tonic: key.tonic })}.` : '';
    } },
  },
  sub: {
    fact: c => {
      const t = c.sel ?? homeTriad(c);
      const d = dominantOf(t), two = spellUp(t.names[0], 1, 2);
      // (into a minor chord it is the minor ii–V–i, iiø7–V7–i: RR2E10)
      return `${t.kind ? 'iiø–V–i' : 'ii–V–I'} into ${triadName(t)}: ${two}${t.kind ? 'ø7' : 'm7'} → ${d.v7} → ${triadName(t)}. With the substitute: ${two}${t.kind ? 'ø7' : 'm7'} → ${d.sub} → ${triadName(t)}, and the bass walks down by half steps, ${two}, ${d.subNotes[0]}, ${t.names[0]}.`;
    },
  },
  keys: {
    fact: c => {
      const t = c.sel;
      if (!t) return '';
      // (the chord named as those keys spell it, I or vi of the first: A♯ is B♭ in B♭ major and F major: R7E3)
      // (the keys by the names the key list gives them, the second a 5th above the first: D♭m is vi of E major, as
      // C♯m, and ii of B major, not of C♭ major)
      const own = tonicName(pcOf(neighborKeys(t)[0]), ''), next = spellUp(own, 4, 7), nm = t.kind ? spellUp(own, 5, 9) + 'm' : own;
      // (where the chord's own spelling names two keys of the circle, the keys are named so: G♭ is in G♭ major and D♭
      // major, not "G♭ (written F♯ there) … F♯ major and C♯ major (listed here as D♭ major)": RR2E11)
      const mine = t.kind ? spellUp(t.names[0], 2, 3) : t.names[0], mineNext = spellUp(mine, 4, 7);
      const listed = (n: string) => tonicName(pcOf(n), '') === n;
      if (nm !== triadName(t) && WRITTEN_KEYS.includes(mine) && WRITTEN_KEYS.includes(mineNext) && (listed(mine) || listed(mineNext)))
        return `${triadName(t)} is in ${keyAs(mine, '')} and ${keyAs(mineNext, '')}, two of its keys that are neighbors on the circle of fifths: they differ by one note, so ${triadName(t)} can be the pivot of a move from one key to the other.`;
      const as = nm === triadName(t) ? nm : `${triadName(t)} (written ${nm} there)`;
      return `${as} is in ${own} major and ${keyAs(next, '')}, two of its keys that are neighbors on the circle of fifths: they differ by one note, so ${nm} can be the pivot of a move from one key to the other.`;
    },
  },
  function: {
    fact: c => {
      // (a minor key's V, its dominant, beside its v: decision 22, RRA7)
      const ts = c.rows.filter(r => r.order === 0 && r.kind !== '°'), V = c.rows.find(r => r.order > 0 && own(c, r));
      const named = ts.flatMap(r => [`${rowName(c, r)} (${r.key})`, ...(V && r.key === 'v' ? [`${rowName(c, V)} (V)`] : [])]);
      return `In ${c.keyName}: ${named.join(', ')}.`;
    },
  },
  bluesScale: {
    fact: c => `The "minor" notes of the blues are not foreign to its major-sounding chords: in a blues in ${bluesRoot(c)}, the ♭3 and ♭7 are the frets nearest the 7th harmonics of the IV and the I (31¢ above them).`,
  },
  twelveBar: {
    fact: c => openRoots(bluesRoot(c)),
  },
  fit: {
    // the root's ♭3 over the three chords: the I's ♭3 (the blue note), the IV's ♭7 (harmonic 7), the V's ♭6 (rubs)
    fact: c => {
      const b = blues(bluesRoot(c)), n = b.note('♭3'), [I, IV, V] = b.chords;
      const mark = (ch: typeof I) => ({ fit: 'fits (✓)', blue: 'is the blue note (~)', color: 'fits (✓)', rub: 'rubs (X)' })[markOver(n, ch)];
      return `Take ${n.name} in a blues in ${I.root}: over ${I.name} it ${mark(I)}, the chord’s ♭3 against its 3; over ${IV.name} it ${mark(IV)}, the chord’s ♭7; over ${V.name} it ${mark(V)}. Same note, three marks.`;
    },
    // (Beginner's chips show ✓ and X; the harmonic numbers are Advanced's: RSB7)
    plain: { lead: 'A lead note fits a chord when it is one of the chord’s own notes (root, 3rd, 5th, ♭7) or its 9th.' },
  },
  bends: {
    fact: () => 'The ♭3 curl over the I chord is the signature sound of the blues: it lives in the half step between the ♭3 and the chord’s 3rd.',
  },
  blue3: {
    fact: c => {
      const b = blues(bluesRoot(c));
      return `In ${bluesRoot(c)} it lives between ${b.note('♭3').name} and ${b.note('3').name}: curl ${b.note('♭3').name} over ${b.chords[0].name}, and leave it alone over ${b.chords[1].name}, where ${b.note('♭3').name} is the chord’s own ♭7.`;
    },
  },
  harmonic7: {
    // the 6th is 900¢ above the root; 7/4 is 968.8¢: 69¢ up, and 31¢ under the fretted ♭7 (1000¢). Named in the blues
    // on screen, as blue3 and fit are (RR3H6): in A, F♯ over A7 and G
    fact: c => { const r = bluesRoot(c); return `Bend the 6th (${spellUp(r, 5, 9)} over ${r}7) up about 69¢, two thirds of a half step, and it reaches ${r}’s 7th harmonic, 7/4, 31¢ under the fretted ♭7 (${spellUp(r, 6, 10)}).`; },
  },
  keyFundamentals: {
    fact: c => {
      const t = tonicName(mapRoot(...c.home), '');
      // (all three are a blues' roots, I, IV and V; said in a major home only, where the Blues view's blues is in that
      // key: a minor home's map is its relative major's, and its blues is on its own tonic: RR2E13)
      return `In ${t} major: ${spellUp(t, 3, 5)} → ${t} → ${spellUp(t, 4, 7)}.` + (c.home[1] ? '' : ` They are the IV, I and V of a 12-bar blues in ${t}.`);
    },
  },
  keyTriads: {
    fact: c => {
      const t = tonicName(mapRoot(...c.home), '');
      return `${spellUp(t, 3, 5)} ${spellUp(t, 5, 9)} ${t}, ${t} ${spellUp(t, 2, 4)} ${spellUp(t, 4, 7)} and ${spellUp(t, 4, 7)} ${spellUp(t, 6, 11)} ${spellUp(t, 1, 2)}: every note of ${t} major, each once (only ${t} and ${spellUp(t, 4, 7)} twice).`;
    },
  },
  keyScale: {
    fact: () => 'The two whole-tone sizes differ by the syntonic comma, 81/80 (21.5¢): the reason no fixed tuning gets every chord of a key pure.',
  },
  keyChords: {
    fact: c => {
      const t = tonicName(mapRoot(...c.home), '');
      return `In ${t} major, ii is ${spellUp(t, 1, 2)}m: on the map its ${spellUp(t, 1, 2)} is up and to the left of ${spellUp(t, 3, 5)}, not the ${spellUp(t, 1, 2)} to the right of ${spellUp(t, 4, 7)}.`;
    },
    // (Beginner: no numeral and no "tritone" in the popup, LVL-3; reached from the knowledge base's key page: RR2E16)
    plain: { lead: 'The chords between: a key’s three minor chords lie between its three major ones on the map.', fact: c => {
      const t = tonicName(mapRoot(...c.home), ''), d = spellUp(t, 1, 2);
      return `In ${t} major, the ${d} of ${d}m is up and to the left of ${spellUp(t, 3, 5)} on the map, not the ${d} to the right of ${spellUp(t, 4, 7)}.`;
    } },
  },
  keyNeck: {
    fact: () => '',
    // (Beginner's neck has no modes and no All boxes: RSB7)
    plain: { lead: 'The neck under the map shows the key’s notes, and on top the scale or the chord on display, one box at a time.' },
  },
  keyRelative: {
    fact: c => c.home[1] ? `${c.keyName} uses the notes of ${tonicName(mapRoot(...c.home), '')} major.` : `${c.keyName}’s relative minor is ${tonicName(c.home[0] + 9, 'm')} minor.`,
  },
  fundamentals: {
    fact: c => {
      const r = bluesRoot(c), [I, IV, V] = blues(r).chords;
      return `In ${r} the three roots are ${IV.root} ← ${I.root} → ${V.root}. ${openRoots(r)}`.trim();
    },
  },
  majorPentatonic: {
    fact: () => 'Between the two pentatonics lie the blues’ gap bends: ♭3 → 3, the blue third, and 6 → ♭7.',
  },
  chordText: {
    fact: () => '',
    plain: { lead: 'Writing a chord: type a chord symbol or its notes, and the map draws it and the neck shows its shapes in the key.' },
  },
  // (the rows under it say where each change happens and what it does; the two guide tones are Intermediate's: RSB4)
  bluesMoves: { fact: () => '', plain: { lead: 'The 12 bars change chord five ways. Each change here says where it happens in the form and what it does.' } },
  chordScale: {
    fact: () => '',
  },
  avoidNote: {
    fact: () => '',
  },
  pentatonic: {
    fact: c => {
      const r = bluesRoot(c);
      return `Drop the ${r} minor key’s tritone and the pentatonic is what is left: five notes with no half step and no tritone between any two of them.`;
    },
    plain: { fact: c => {
      const r = bluesRoot(c);
      return `Leave out two notes of the ${r} minor scale, ${spellUp(r, 1, 2)} and ${spellUp(r, 5, 8)}, and the pentatonic is what is left: five notes with no half step between any two of them.`;
    } },
  },
};

/** every fact in a minor home passes through the one count (decision 26): its chords on ♭3, ♭6, ♭7 read ♭III ♭VI ♭VII */
const counted = (f: (c: InfoContext) => string) => (c: InfoContext) => { if (c.mode) return ''; const t = f(c); return c.home[1] === 'm' ? countMinor(t) : t; };
export const INFO: Record<string, Entry> = Object.fromEntries(Object.entries(RAW).map(([k, e]) => [k, {
  ...e, fact: counted(e.fact), ...(e.plain ? { plain: { ...e.plain, ...(e.plain.fact ? { fact: counted(e.plain.fact) } : {}) } } : {}) }]));
