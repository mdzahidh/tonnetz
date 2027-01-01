// A chord in a key: its chord scale, its tensions and avoid notes, and the triads over its root. Pure: no DOM.
//
// The chord scale (chord-scale theory, as taught at Berklee): the chord's own notes, and on every other letter
// the key's note. So Dm7 in C is D Dorian, and in B♭ D Phrygian; E7 in A minor takes its G♯ into the key's
// scale (E Phrygian dominant), and A7 in C (V7/ii) is C major with C♯ (A Mixolydian ♭13).
//
// An avoid note is a scale note a half step above a chord tone: voiced over the chord it makes a minor 9th
// (16/15 an octave up), the harshest of the common intervals, and it pulls the chord toward another one (F over
// Cmaj7 is Csus4 waiting to resolve). On a dominant 7th the ♭9 and ♭13 are standard tensions (the chord is
// tense already); only the 11, a half step above its 3rd, is avoided. In a sus chord the 3rd it replaces is
// avoided too.
import { mod } from '../core/cd';
import { readChord, typeOf, type TypedChord } from './chordText';
import { pcOf, pretty, spellUp } from './theory';
import { scaleOf } from './modes';
import type { Key } from './transitions';

const LETTERS = 'CDEFGAB';
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const steps = (root: string, n: string) => mod(LETTERS.indexOf(n[0]) - LETTERS.indexOf(root[0]), 7);
const frets = (root: string, n: string) => mod(pcOf(n) - pcOf(root), 12);
/** an interval named as a chord tone or a tension: [1, 9, 3, 11, 5, 13, 7] by letter steps, with ♭ ♯ against major */
function tensionName(s: number, f: number, asTone = false) {
  const acc = mod(f - MAJOR[s] + 6, 12) - 6, num = asTone ? s + 1 : [1, 9, 3, 11, 5, 13, 7][s];
  return (acc === -2 ? '𝄫' : acc < 0 ? '♭' : acc > 0 ? '♯' : '') + num;
}

/** the key's scale, spelled from its tonic (natural minor for a minor key; a mode's own where a mode is home) */
export const keyScale = (key: Key) => scaleOf(key).map((f, s) => pretty(spellUp(key.tonic, s, f)));

// the names of the seven-note scales, by their frets above the root
const MODES: Record<string, string> = {
  '0,2,4,5,7,9,11': 'Ionian (major)', '0,2,3,5,7,9,10': 'Dorian', '0,1,3,5,7,8,10': 'Phrygian', '0,2,4,6,7,9,11': 'Lydian',
  '0,2,4,5,7,9,10': 'Mixolydian', '0,2,3,5,7,8,10': 'Aeolian (natural minor)', '0,1,3,5,6,8,10': 'Locrian',
  '0,2,3,5,7,8,11': 'harmonic minor', '0,1,4,5,7,8,10': 'Phrygian dominant', '0,1,3,5,6,9,10': 'Locrian ♮6',
  '0,2,4,5,8,9,11': 'Ionian ♯5', '0,2,3,6,7,9,10': 'Dorian ♯4', '0,3,4,6,7,9,11': 'Lydian ♯2', '0,1,3,4,6,8,9': 'Ultralocrian', '0,1,3,5,6,8,9': 'Locrian 𝄫7',
  '0,2,3,5,7,9,11': 'melodic minor', '0,1,3,5,7,9,10': 'Dorian ♭2', '0,2,4,6,8,9,11': 'Lydian augmented',
  '0,2,4,6,7,9,10': 'Lydian dominant', '0,2,4,5,7,8,10': 'Mixolydian ♭13', '0,2,3,5,6,8,10': 'Locrian ♮2', '0,1,3,4,6,8,10': 'altered',
};

export interface ScaleNote {
  name: string; steps: number; frets: number;
  label: string;          // as a chord tone (1 ♭3 5 ♭7) or a tension (9 ♯11 ♭13)
  tone: boolean;          // a chord tone
  avoid?: string;         // why it is avoided: "a half step above the 3rd"
}
export interface ChordScale {
  name: string;           // "D Dorian", or the notes when the scale has no common name
  how: string;            // "the C major scale from D", "the A minor scale with the chord's G♯"
  notes: ScaleNote[];     // by letter from the root
  outside: boolean;       // the chord has a note off the key's scale: it is not one of the key's own chords
}

/** a chord's own scale in the blues: a dominant 7th's Mixolydian, the chord-scale convention (A7: A Mixolydian, the
 *  D major scale from A), never one read from a minor key, which the blues is not in; null for any other chord,
 *  which gets no scale line there (G7) */
export function bluesChordScale(c: TypedChord): ChordScale | null {
  if (!(c.formula.includes('3') && c.formula.includes('♭7'))) return null;
  return chordScale(c, { tonic: spellUp(c.root, 3, 5), kind: '' });
}

const DEGREE_LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
/** the same key under its other name, one letter away (D♭ ↔ C♯), where that name takes no E♯, B♯, F♭, C♭ or double */
function otherName(t: string): string | undefined {
  for (const d of [-1, 1]) {
    const L = LETTERS[mod(LETTERS.indexOf(t[0]) + d, 7)], acc = mod(pcOf(t) - pcOf(L) + 6, 12) - 6;
    const n = acc === 1 ? L + '♯' : acc === -1 ? L + '♭' : '';
    if (n && !/^(E♯|B♯|F♭|C♭)$/.test(n)) return n;
  }
  return undefined;
}
/** a major triad outside the key that is the V of one of the key's major or minor chords: its dominant 7th */
function readSeven(c: TypedChord, key: Key): TypedChord | null {
  const target = mod(pcOf(c.root) + 5, 12), own = key.mode ? scaleOf(key).filter((f, _, s) => s.includes(mod(f + 7, 12))) : key.kind ? [0, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9];
  const t = own.map(x => spellUp(key.tonic, DEGREE_LETTER[x], x)).find(n => pcOf(n) === target);
  // (spelled as the V of that chord: E is V of Am in C; F♭, the same fret, is no V of anything A: RR2D20)
  if (!t || steps(t, c.root) !== 4) return null;
  const r = readChord(pretty(c.root) + '7');
  return r.ok ? r.chord : null;
}
export function chordScale(c: TypedChord, key: Key, again = false): ChordScale {
  // a chord on a degree spelled off its letter (A, the ♭VI of D♭, is B𝄫 by letter) is read in the key's other name,
  // where its letter is the degree's (♭VI of C♯ minor's parallel): the same borrowed chord takes the same scale in every
  // key (R7D8)
  const deg = mod(pcOf(c.root) - pcOf(key.tonic), 12), alt = otherName(key.tonic);
  const onLetter = pretty(spellUp(key.tonic, DEGREE_LETTER[deg], deg)), odd = /𝄪|𝄫|♯♯|♭♭|^(E♯|B♯|F♭|C♭)$/.test(onLetter);
  // (the key's other name may itself take a double sharp, G♯ for A♭, and still give the chord's scale without one:
  // A, the ♭II of A♭, takes A Lydian from G♯ minor's notes, as C♭ in E♭ takes C♭ Lydian: RR2D4)
  if (!again && alt && odd && steps(key.tonic, c.root) !== DEGREE_LETTER[deg] && steps(alt, c.root) === DEGREE_LETTER[deg]) {
    const weak = (x: ChordScale) => /no scale|not a scale|the usual one/.test(x.how), here = chordScale(c, key, true);
    if (!weak(here)) return here;
    const r = chordScale(c, { ...key, tonic: alt }, true);
    if (r.notes.every(n => !/𝄪|𝄫|♯♯|♭♭/.test(pretty(n.name))) && !/𝄪|𝄫|♯♯|♭♭/.test(r.how) && !weak(r)) return r;
    return here;
  }
  // a major triad outside the key that is the V of one of its chords (A in C, V of ii) takes its V7's scale, as A7
  // does (A Mixolydian ♭13), its ♭7 an available tension: the triad and the 7th chord agree (R7D9)
  // (in any inversion, A/C♯ as A: the bass changes no note and no job; and with an added 9th its scale holds, RR2D5)
  const seven = (c.type?.sym === '' || c.type?.sym === 'add9') && !c.foreignBass ? readSeven(c, key) : null;
  if (seven) {
    const v7 = chordScale(seven, key), tones = new Set(c.notes.map(pcOf));
    if (v7.notes.length === 7 && c.notes.every(n => v7.notes.some(x => pcOf(x.name) === pcOf(n))) && !c.notes.every(n => keyScale(key).some(x => pcOf(x) === pcOf(n))))
      return { ...v7, notes: v7.notes.map(n => tones.has(pcOf(n.name)) ? n : { ...n, tone: false, label: tensionName(n.steps, n.frets) }) };
  }
  const root = c.root, ks = keyScale(key);
  const tonePcs = new Set(c.notes.map(pcOf)), toneFrets = [...tonePcs].map(p => mod(p - pcOf(root), 12));
  // two of the chord's notes on one letter (C7/C♯: C and C♯) fit no seven-note scale spelled by letter: the chord's
  // own notes, and no scale is offered (R7D5)
  if (new Set(c.notes.map(n => n[0])).size < c.notes.length) {
    const own = c.notes.map((n, i): ScaleNote => ({ name: n, steps: steps(root, n), frets: frets(root, n), label: c.formula[i], tone: true }));
    return { name: c.notes.map(pretty).join(' '), how: 'the chord’s own notes: two of them share a letter, so no seven-note scale holds them all',
      notes: own, outside: !c.notes.every(n => ks.some(x => pcOf(x) === pcOf(n))) };
  }
  // by letter: the chord's note, or the key's
  const byLetter = new Map<number, string>();
  for (const n of ks) byLetter.set(steps(root, n), n);
  const changed: string[] = [];
  for (const n of c.notes) {
    const s = steps(root, n), was = byLetter.get(s)!;
    if (pcOf(was) !== pcOf(n)) changed.push(n);
    byLetter.set(s, n);
  }
  // in a minor key the raised 7th is the key's own (harmonic minor): V, V7, vii°7 and i(maj7) take the harmonic
  // minor scale from their root and are not "outside" (decision 4)
  // (the raised 7th as spelled, G♯ in A minor: an A♭ is the same fret and another note, and B D F A♭ is no chord of A
  // harmonic minor; finding RA4)
  const lt = pretty(spellUp(key.tonic, 6, 11)), harmonic = key.kind === 'm' && !key.mode && changed.length > 0 && changed.every(n => pretty(n) === lt);
  const dominant = toneFrets.includes(4) && toneFrets.includes(10);
  const sus = !toneFrets.includes(3) && !toneFrets.includes(4) && (toneFrets.includes(5) || toneFrets.includes(2));
  const labelOf = (n: string) => c.formula[c.notes.findIndex(x => pcOf(x) === pcOf(n))];
  const build = (byLetter: Map<number, string>): ScaleNote[] => [...byLetter.entries()].sort((a, b) => a[0] - b[0]).map(([s, n]) => {
    const f = frets(root, n), tone = tonePcs.has(pcOf(n));
    const out: ScaleNote = { name: n, steps: s, frets: f, label: tone ? labelOf(n) : tensionName(s, f), tone };
    if (tone) return out;
    const below = c.notes.find(x => mod(f - frets(root, x), 12) === 1);
    if (sus && s === 2) out.avoid = 'it would cancel the suspension';
    else if (below && (!dominant || f === 5)) out.avoid = `a half step above the ${labelOf(below) === '1' ? 'root' : labelOf(below)}`;
    return out;
  });
  const modeOf = (ns: ScaleNote[]) => ns.length === 7 ? MODES[ns.map(n => n.frets).sort((a, b) => a - b).join()] : undefined;
  const keyName = `${pretty(key.tonic)} ${key.mode ? key.mode[0].toUpperCase() + key.mode.slice(1) : key.kind ? 'minor' : 'major'}`;
  let notes = build(byLetter), mode = modeOf(notes);
  if (harmonic) {
    const hm = `${pretty(key.tonic)} harmonic minor`;
    // the home minor-major 7th (AmMaj7 in A minor) takes melodic minor first, the jazz minor: its 6th (F♯) lies a
    // whole step above the 5th, so the 9, 11 and 13 are all free; harmonic minor's ♭6 (F) lies a half step above the
    // 5th and rubs, an avoid note. Harmonic minor is named second (decision 31, RR2D20)
    const MEL = [0, 2, 3, 5, 7, 9, 11];
    if (pcOf(root) === pcOf(key.tonic) && toneFrets.includes(3) && toneFrets.includes(7) && toneFrets.includes(11)
      && toneFrets.every(f => MEL.includes(f))) {
      const mel = new Map(byLetter), sixth = spellUp(root, 5, 9);
      mel.set(5, sixth);
      const mn = build(mel);
      if (modeOf(mn) === 'melodic minor')
        return { name: `${pretty(root)} melodic minor`, notes: mn, outside: false,
          how: `the jazz minor: its 6th, ${pretty(sixth)}, a whole step above the 5th, leaves the 9, 11 and 13 all free; ${hm} fits too, its ${pretty(byLetter.get(5)!)} rubbing a half step above the 5th` };
    }
    return { name: mode ? `${pretty(root)} ${mode}` : notes.map(n => pretty(n.name)).join(' '),
      how: (pcOf(root) === pcOf(key.tonic) ? `the ${hm} scale` : `the ${hm} scale from ${pretty(root)}`)
        + (c.formula.includes('𝄫7') ? '; the diminished scale (whole–half) fits any °7 too' : ''), notes, outside: false };
  }
  let how = changed.length
    ? `the ${keyName} scale with the chord’s ${changed.map(pretty).join(' and ')}`
    : pcOf(root) === pcOf(key.tonic) ? `the ${keyName} scale` : `the ${keyName} scale from ${pretty(root)}`;
  // the key's notes with the chord's in their place hold only where they make a scale players use over this kind of
  // chord (A♭ in C: A♭ B C D E♭ F G, "Lydian ♯2", is no one's; G♯m in C: G♯ A B C D♯ E F, no scale at all)
  if (changed.length && !suits(mode, toneFrets, changed.length)) mode = undefined;
  // a chord borrowed from the parallel key takes that key's scale only where the key's notes make none (A♭ in C:
  // C minor's, A♭ Lydian; E♭ keeps the key's A, E♭ Lydian: decision 16). A minor key's raised 6th and 7th are its own,
  // so E7 in A minor stays its V7
  // a major key's ♭VII (B♭, B♭maj7, B♭7 in C) takes the chord's notes with the key's, the standard chord-scale
  // derivation: B♭ Lydian, or B♭ Lydian dominant for B♭7; borrowing C minor's would bring an E♭ that neither the
  // chord nor the key has (decision 8). A minor key's own VII is its Mixolydian, the key's scale from it
  const flatSeven = !key.kind && mod(pcOf(root) - pcOf(key.tonic), 12) === 10 && steps(key.tonic, root) === 6
    && toneFrets.includes(4) && !!mode && suits(mode, toneFrets, changed.length);
  // a dominant 7th a half step above a root of the key, off the key itself, can be a tritone substitute (D♭7 in C,
  // for G7, resolving a half step down to C; B7 in B♭ too, however it is spelled, RNB2): the scale players use over it
  // is Lydian dominant, not one "borrowed" from a key. Only where that scale holds the chord (no ♭9, ♯9: RNB1), and
  // said as one reading among others (E♭7 in C is as often ♭III7, RNB5)
  const onto = ks.find(n => mod(pcOf(root) - pcOf(n), 12) === 1);
  if (!flatSeven && dominant && onto && !ks.some(n => pcOf(n) === pcOf(root)) && !sus) {
    const own = new Map<number, string>([0, 2, 4, 6, 7, 9, 10].map((f, i) => [i, spellUp(root, i, f)] as [number, string]));
    for (const n of c.notes) own.set(steps(root, n), n);
    const ln = build(own), lm = modeOf(ln);
    if (lm) return { name: `${pretty(root)} ${lm}`, notes: ln, outside: true,
      how: `the usual scale over a dominant 7th off the key, such as a tritone substitute (as one, it stands for ${pretty(spellUp(onto, 4, 7))}7 and resolves a half step down to ${pretty(onto)})` };
  }
  if (changed.length && !flatSeven && !key.mode) {
    const par: Key = { tonic: key.tonic, kind: key.kind ? '' : 'm' }, pl = new Map<number, string>();
    for (const n of keyScale(par)) pl.set(steps(root, n), n);
    const pch = c.notes.filter(n => pcOf(pl.get(steps(root, n))!) !== pcOf(n));
    for (const n of c.notes) pl.set(steps(root, n), n);
    const pn = build(pl), pm = modeOf(pn), parName = `${pretty(par.tonic)} ${par.kind ? 'minor' : 'major'}`;
    // (so a dominant 7sus4 keeps the key's scale where it makes one: C7sus4 in C is C Mixolydian, not C minor's Aeolian; RA16)
    // (decision 16: in a major key a borrowed chord keeps the key's notes where they make a scale players use, as the
    // ♭VII does: E♭ in C is E♭ Lydian, Gm G Dorian; the parallel key's scale only where the key makes none, A♭ in C,
    // A♭ Lydian. The other convention, the source key's scale throughout, is in the chordScale article)
    // (the parallel key's own home chord, Cm in C, borrows that key itself: C minor's scale, whatever the key makes)
    const parHome = pcOf(root) === pcOf(key.tonic) && toneFrets.includes(3);   // (a minor chord: C7sus4 is not, RA16)
    if (pm && suits(pm, toneFrets, pch.length) && ((!pch.length && !key.kind && (!mode || parHome)) || (!mode && pch.length < changed.length))) {
      notes = pn; mode = pm;
      // ("borrowed" only where the parallel key holds every note of the chord: G°7 in C keeps D♭ and F♭ from neither
      // key, and is not borrowed. Finding G17)
      how = pch.length ? `the ${parName} scale with the chord’s ${pch.map(pretty).join(' and ')}`
        : pcOf(root) === pcOf(par.tonic) ? `the ${parName} scale (borrowed from the parallel key)`
        : `the ${parName} scale from ${pretty(root)} (borrowed from the parallel key)`;
    }
  }
  // far from both, the key gives no context: the chord takes the scale players reach for over its kind of chord,
  // if that scale holds all its notes, and the line says so
  if (!mode && changed.length) {
    const d = DEFAULT_SCALE.find(([test]) => test(toneFrets));
    if (d && toneFrets.every(f => d[1].includes(f))) {
      const own = new Map<number, string>(d[1].map((f, s) => [s, spellUp(root, s, f)] as [number, string]));
      for (const n of c.notes) own.set(steps(root, n), n);
      notes = build(own); mode = modeOf(notes);
      how = `the usual one over a ${d[2]} (no scale of ${keyName} fits it)`;
    }
  }
  // (a minor key has its 6th and 7th both ways: a chord its harmonic or melodic minor holds by sound is the key's, however it is spelled. E+ and E7♯5 in
  // A minor are E G♯ C, harmonic minor's, the ♯5 heard as its ♭13: F332, H7)
  if (key.kind && !key.mode && !mode && changed.length) for (const [kind, fs] of [['harmonic', [0, 2, 3, 5, 7, 8, 11]], ['melodic', [0, 2, 3, 5, 7, 9, 11]]] as const) {
    const ns = fs.map((f, d) => spellUp(key.tonic, d, f)), heard = c.notes.map(n => [n, ns.find(x => pcOf(x) === pcOf(n))] as const); if (heard.some(([, x]) => !x) || !ns.includes(root)) continue;
    const all = build(new Map(ns.map(n => [steps(root, n), n] as [number, string]))).map(n => (n.tone ? { ...n, label: n.name === c.notes.find(x => pcOf(x) === pcOf(n.name)) ? n.label : tensionName(n.steps, n.frets) } : n)), m = modeOf(all); if (!m) continue;
    const other = heard.filter(([n, x]) => pretty(n) !== pretty(x!)).map(([n, x]) => `${pretty(n)} is its ${pretty(x!)}`);
    return { name: `${pretty(root)} ${m}`, notes: all, outside: false, how: `the ${pretty(key.tonic)} ${kind} minor scale from ${pretty(root)}${other.length ? `: ${other.join(' and ')}` : ''}` };
  }
  // (held by the sound, on a letter the key does not have for it: D♭+ in D minor is C♯ F A, and no seven letters run from D♭ there)
  const sounds = key.kind && !key.mode ? ([['', [0, 2, 3, 5, 7, 8, 10]], ['harmonic ', [0, 2, 3, 5, 7, 8, 11]], ['melodic ', [0, 2, 3, 5, 7, 9, 11]]] as const).find(([, fs]) => c.notes.every(n => fs.some(f => f === mod(pcOf(n) - pcOf(key.tonic), 12)))) : undefined;
  const fit = fitting(toneFrets), alone = sounds ? `the ${pretty(key.tonic)} ${sounds[0]}minor scale has its notes, as ${c.notes.map(n => pretty(spellUp(key.tonic, sounds[1].findIndex(f => f === mod(pcOf(n) - pcOf(key.tonic), 12)), mod(pcOf(n) - pcOf(key.tonic), 12)))).join(' ')}` : `no scale of ${keyName} fits it: its notes alone${fit ? ` (${fit} does)` : ''}`;
  const dim7 = c.formula.includes('𝄫7') ? '; the diminished scale (whole–half) fits any °7 too' : '';
  // a "scale" with two names on one fret (C°7 in C: C D E♭ F G♭ A B𝄫, A and B𝄫) is no scale: say less, the chord's
  // notes alone, and the symmetric scale players use where there is one (finding RA5)
  if (new Set(notes.map(n => pcOf(n.name))).size < notes.length) {
    const only = build(new Map(c.notes.map(n => [steps(root, n), n] as [number, string])));
    return { name: only.map(n => pretty(n.name)).join(' '), how: alone, notes: only, outside: changed.length > 0 };
  }
  // the key's notes with the chord's that make no scale players name (G7♯9 in C: G A♯ B C D E F) are no chord scale:
  // the chord's notes alone, with no tensions offered (R7D11)
  if (!mode && changed.length) {
    const only = build(new Map(c.notes.map(n => [steps(root, n), n] as [number, string])));
    return { name: only.map(n => pretty(n.name)).join(' '), how: alone, notes: only, outside: true };
  }
  return { name: mode ? `${pretty(root)} ${mode}` : notes.map(n => pretty(n.name)).join(' '), how: how + dim7, notes, outside: changed.length > 0 };
}

// the scales players use over a chord, and which kind each suits: the modes of major, harmonic minor's for a
// dominant (Phrygian dominant), melodic minor's (Mixolydian ♭13, Lydian dominant and the altered scale for a
// dominant, Locrian ♮2 for a half-diminished chord), and for a diminished 7th the 7th mode of harmonic minor
// (Ultralocrian) or of harmonic major (Locrian 𝄫7); the diminished scale, which fits any °7, is named beside them
const PLAIN_MODES = new Set(['Ionian (major)', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian (natural minor)', 'Locrian',
  'harmonic minor', 'melodic minor', 'Locrian ♮2', 'Ultralocrian', 'Locrian 𝄫7']);
const DOMINANT_MODES = new Set(['Phrygian dominant', 'Mixolydian ♭13', 'Lydian dominant', 'altered']);
function suits(mode: string | undefined, tones: number[], changed: number) {
  if (!mode) return false;
  if (PLAIN_MODES.has(mode)) return true;
  if (!DOMINANT_MODES.has(mode) || !tones.includes(4)) return false;
  // a dominant 7th takes any; a plain major triad only the dominant of a minor key (E in A minor: Phrygian
  // dominant, its 3rd the one note raised), not a far one (F♯ in C)
  return tones.includes(10) || (mode === 'Phrygian dominant' && changed <= 1);
}

// the scale players reach for over a chord with no context, by its kind (the common chord-scale defaults):
// [its kind, by the chord's frets above the root; the scale's frets; the chord named for the line]
const has = (fs: number[], ...want: number[]) => want.every(w => fs.includes(w));
/** the scale players take over a chord no key's scale fits, one that holds every note of it; none where no such scale is in use (F332, H3) */
const FITTING: [(fs: number[]) => boolean, number[], string][] = [
  [fs => has(fs, 3, 6, 9), [0, 2, 3, 5, 6, 8, 9, 11], 'the diminished scale, whole–half,'],
  [fs => has(fs, 4, 10, 7), [0, 1, 3, 4, 6, 7, 9, 10], 'the diminished scale, half–whole,'],
  [fs => has(fs, 4, 10), [0, 2, 4, 6, 8, 10], 'the whole-tone scale'],
  [fs => has(fs, 4, 10), [0, 1, 3, 4, 6, 8, 10], 'the altered scale'],
  [fs => has(fs, 4, 8, 11), [0, 2, 4, 6, 8, 9, 11], 'the Lydian augmented scale'],
  [fs => has(fs, 4, 8) && fs.length === 3, [0, 2, 4, 6, 8, 10], 'the whole-tone scale'],
];
export const fitting = (fs: number[]) => FITTING.find(([is, scale]) => is(fs) && fs.every(f => scale.includes(f)))?.[2] ?? '';
const DEFAULT_SCALE: [(fs: number[]) => boolean, number[], string][] = [
  [fs => has(fs, 3, 6, 10), [0, 1, 3, 5, 6, 8, 10], 'half-diminished chord'],
  [fs => has(fs, 3, 11), [0, 2, 3, 5, 7, 9, 11], 'minor-major 7th chord'],
  [fs => has(fs, 4, 10), [0, 2, 4, 5, 7, 9, 10], 'dominant 7th chord'],
  [fs => has(fs, 3, 7), [0, 2, 3, 5, 7, 9, 10], 'minor chord'],
  [fs => has(fs, 4, 7), [0, 2, 4, 5, 7, 9, 11], 'major chord'],
  [fs => has(fs, 5, 7) || has(fs, 2, 7), [0, 2, 4, 5, 7, 9, 10], 'sus chord'],
];

export interface OverTriad {
  name: string;           // the triad: "Am"
  notes: string[];
  labels: string[];       // its notes over the chord's root: ["5", "♭7", "9"]
  adds: string[];         // the tensions it adds to the chord
  inside: boolean;        // all its notes are chord tones
  result: string;         // the chord it makes over the root: "Dm9", or "Dm7(9, 11)"
  avoid?: { label: string; why: string };
  /** the result's notes as [letter steps, frets] above the chord's root, the chord's first */
  tones: [number, number][];
}
const QUALITY: Record<string, string> = { '4,7': '', '3,7': 'm', '3,6': '°', '4,8': '+' };

/** a 7th chord with tensions, named as lead sheets write it: the highest natural extension names the chord when the
 *  ones below it are there too (G7 + 9 + 11 is G11; + 9 + 13 is G13, with an 11 as G13(11)); anything else in
 *  parentheses (G7(♭9, ♭13), G7(11, 13)) */
function extended(c: TypedChord, base: string, adds0: string[]) {
  // a 7th the triad lacks goes into the symbol, where a bare 7 would read as ♭7: C with the major 7th, 9 and 11 is
  // Cmaj11, not C(7, 9, 11); E♭m with the major 7th E♭mMaj7; C6 with it Cmaj7(13) (R7D10)
  let sym = c.type?.sym ?? '', adds = adds0;
  const sev = adds.find(x => x === '7' || x === '♭7'), minor = sym === 'm' || sym === 'm6';
  if (sev && !c.bass && ['', 'm', '6', 'm6', 'add9'].includes(sym)) {
    const more = sym === '6' || sym === 'm6' ? ['13'] : sym === 'add9' ? ['9'] : [];
    adds = [...adds.filter(x => x !== sev), ...more];
    sym = minor ? (sev === '7' ? 'mMaj7' : 'm7') : sev === '7' ? 'maj7' : '7';
    if (!adds.length) return pretty(c.root) + sym;
  }
  const head = ({ '7': '', maj7: 'maj', m7: 'm', mMaj7: 'mMaj' } as Record<string, string>)[sym];
  if (head === undefined || c.bass) return `${base}(${adds.join(', ')})`;
  const has = (x: string) => adds.includes(x), alt = adds.filter(x => !['9', '11', '13'].includes(x));
  const top = has('9') && has('13') ? '13' : has('9') && has('11') ? '11' : has('9') ? '9' : null;
  if (!top) return sym !== (c.type?.sym ?? '') ? `${pretty(c.root)}${sym}(${adds.join(', ')})` : `${base}(${adds.join(', ')})`;
  const rest = [...(top === '13' && has('11') && head !== 'm' ? ['11'] : []), ...alt];
  return `${pretty(c.root)}${head}${top}${rest.length ? `(${rest.join(', ')})` : ''}`;
}
/** the scale's triads over the chord's root, stacked in thirds from it: on 1, 3, 5, 7, 9, 11, 13 */
export function triadsOver(c: TypedChord, sc: ChordScale): OverTriad[] {
  if (sc.notes.length !== 7) return [];
  const at = (s: number) => sc.notes[mod(s, 7)], root = c.root;
  const chordTones = c.notes.map(n => [steps(root, n), frets(root, n)] as [number, number]);
  const base = c.name.split('/')[0];
  return [0, 2, 4, 6, 1, 3, 5].flatMap(s => {
    const ns = [at(s), at(s + 2), at(s + 4)];
    const q = QUALITY[`${mod(ns[1].frets - ns[0].frets, 12)},${mod(ns[2].frets - ns[0].frets, 12)}`];
    if (q === undefined) return [];
    const extra = ns.filter(n => !n.tone);
    const tones = [...chordTones, ...extra.map(n => [n.steps, n.frets] as [number, number])];
    const type = typeOf(tones.map(t => t[1]));
    const adds = extra.map(n => n.label);
    const bad = extra.find(n => n.avoid);
    return [{
      name: pretty(ns[0].name) + q, notes: ns.map(n => pretty(n.name)), labels: ns.map(n => n.label), adds, inside: !extra.length,
      result: !extra.length ? c.name : type ? pretty(root) + type.sym : extended(c, base, adds),
      ...(bad ? { avoid: { label: bad.label, why: bad.avoid! } } : {}), tones,
    }];
  });
}

/** the triads inside a chord, each rising from its root (G7: G B D and B D F); a triad that is no stack of the
 *  scale's 3rds (a sus chord) is its own */
export function triadsIn(c: TypedChord, sc: ChordScale) {
  const r = pcOf(c.root), own = triadsOver(c, sc).filter(t => t.inside).map(t => ({ name: t.name, pcs: t.notes.map(pcOf) }));
  const pcs = [...new Set(c.notes.map(pcOf))];
  if (!own.length && pcs.length === 3) own.push({ name: c.name, pcs: pcs.sort((a, b) => mod(a - r, 12) - mod(b - r, 12)) });
  // with no seven-note scale to stack (C°7, 7♭9), the triads its own notes hold: C°7 holds four diminished triads,
  // C°, E♭°, G♭° and A° (R7F2)
  if (!own.length) for (const n of [...c.notes].sort((a, b) => mod(pcOf(a) - r, 12) - mod(pcOf(b) - r, 12)))
    for (const [t, f, q] of [[4, 7, ''], [3, 7, 'm'], [3, 6, '°'], [4, 8, '+']] as const) {
      const p = pcOf(n), tri = [p, mod(p + t, 12), mod(p + f, 12)];
      if (tri.every(x => pcs.includes(x))) own.push({ name: pretty(n) + q, pcs: tri });
    }
  return own;
}
