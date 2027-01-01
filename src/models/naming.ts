// The one place a chord, and a note, is given its name in a key (ARCH D8, D9). The map owns names: whichever way a chord comes in (picked on the map, put on the strings by
// hand, read from a file, moved to another key), its name in a key is decided here, by one rule, and every view and the song take it as it is.
// What the user types is theirs, and keeps its letters. Pure: no DOM.
import { mod } from '../core/cd';
import { chordOf, has, type TypedChord } from './chordText';
import { FLATS, INTERVALS, INTERVAL_LETTER, SHARPS, TWIN, USUAL, degreeOver, halfStepsUp, isDouble, isOdd, isTheoretical, lettersUp, pcOf, plainName, pretty, spellUp, standardDegree, writtenOut, rootIn } from './note';
import { homeRoot, keyNotes, keySpelled, tonicName, type Key, type ModeName } from './scales';

// ---------------------------------------------------------------- a note in a key
/** a note's degree (♭3, ♯4 …) in the key on root r, counted by letter from the tonic as tonicName spells it and
 *  numbered against the major scale in either mode, with no caret: A minor's own notes are 1 2 ♭3 4 5 ♭6 ♭7, the
 *  guitar and jazz convention (decision 2). (Core's degreeOf spells the root its own way, E♭ for D♯ minor.) */
export const keyDegree = (nm: string, r: number, k: '' | 'm', mode?: ModeName) => drawn(degreeOver(tonicName(r, k, mode), bare(nm)));
/** a label as drawn: its degree without core's caret (2̂ → 2), and 𝄪 𝄫 for ♯♯ ♭♭ (decision 2: no carets; core's
 *  labels are locked and stay as they are, only what is drawn changes) */
export const drawn = (s: string) => s.replace(/\u0302/g, '').replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫');
/** a name the key spells this way: its degree carries no accidental (C𝄪 (7), the raised 7th of D♯ minor; F𝄪 (3), D♯
 *  minor's Picardy 3rd), so a double sharp is the key's own spelling, not a lattice detour */
export const keyOwn = (n: string) => /\(\d\u0302?\)$/.test(n);
/** a note's names in the order the map draws them, and as the note panel takes them: the name shown first (a fret's plain
 *  name before a spelling with a double sharp or flat, which the lattice reaches by a detour, unless that spelling is the
 *  key's own: finding RB1), then the other one */
export const ordered = (names: string[]) => names.length === 2 && !keyOwn(names[0])
  && (isDouble(names[0]) || !standardDegree(degreeOfName(names[0])) && standardDegree(degreeOfName(names[1]))) ? [names[1], names[0]] : names;
/** the degree a name carries, "(♭6̂)" → ♭6, or '' */
export const degreeOfName = (n: string) => drawn(n.match(/\(([^)]*)\)$/)?.[1] ?? '');
/** the name a degree of the one count spells from the tonic, by half steps above it (3 above D is F, 4 is F♯); doubles written out */
export const spellDegree = (semis: number, r: number, k: '' | 'm', mode?: ModeName) => writtenOut(spellUp(tonicName(r, k, mode), INTERVAL_LETTER[semis], semis));
/** a name without the degree it carries */
export const bare = (n: string) => n.replace(/ \(.*\)$/, '');
/** a note as a sentence names it (F91): a name that hides a plainer one on the same fret carries it, C♭ (B), unless it is
 *  the key's own (C♭ in G♭ major) */
export const alsoPlain = (n: string, key: { tonic: string; kind: string }): string => {
  const kind = key.kind === 'm' ? 'm' : '', ascii = writtenOut(n);
  return isTheoretical(n) && !keySpelled(homeRoot({ tonic: key.tonic, kind }), kind).includes(ascii) ? `${n} (${plainName(ascii)})` : n;
};
/** One name for a note in a key (RR6.6: R7E5, R7E6, R7E7): the key's own spelling where the note is the key's;
 *  else the map's, unless that is a theoretical name (C♭, F♭, E♯, B♯, a double sharp or flat), when the fret's plain
 *  name stands instead, as a player names it (B, not C♭, in C minor). Its degree is counted from the name kept. */
export function oneNoteName(names: string[], f: number, r: number, k: '' | 'm', mode?: ModeName): string {
  const own = keySpelled(r, k, mode), cand = ordered(names).map(bare), up = mod(f - r, 12), semi = INTERVALS[up] as string;
  // (a name whose degree, counted by letter, is not one of the twelve of the one count (♭1, ♭4, ♯3, 𝄫7 …) gives way to
  // the name the degree spells (G♭ in D minor, a "♭4", is F♯, its 3); where that is theoretical too (E♯ in C♯ minor),
  // the plain name stands with the degree by half steps: F (3))
  const ok = (n: string) => !isTheoretical(n) && keyDegree(n, r, k, mode) === semi;
  const fromDegree = spellDegree(up, r, k, mode);
  const nm = cand.find(n => own.includes(writtenOut(n))) ?? cand.find(ok) ?? (ok(fromDegree) ? fromDegree : null)
    ?? cand.find(n => !isTheoretical(n)) ?? USUAL[mod(f, 12)];
  return drawn(`${nm} (${own.includes(nm) ? keyDegree(nm, r, k, mode) : semi})`);
}
/** the key's own spelling among a note's or chord's names (its root by the key's letters), or null */
export function keyNameIn(names: string[], r: number, k: '' | 'm', mode?: ModeName): string | null {
  const own = keySpelled(r, k, mode);
  return names.find(n => { return own.includes(writtenOut(rootIn(n))); }) ?? null;
}
/** one name for a note in a key (oneNoteName): the key's letter, else the one players use */
export const noteIn = (pc: number, key: Key): string => keySpelled(homeRoot(key), key.kind, key.mode).map(pretty).find(n => pcOf(n) === pc) ?? oneNoteName([USUAL[pc], ...(TWIN[USUAL[pc]] ? [TWIN[USUAL[pc]]] : [])], pc, homeRoot(key), key.kind, key.mode).replace(/ \(.*\)$/, '');
/** Notes that spell no chord, each by its name in the key, but each on a letter of its own where that can be: D F♯ G E, not D G♭ G E */
export function notesIn(pcs: number[], key: Key): string[] {
  const own = keySpelled(homeRoot(key), key.kind, key.mode).map(pretty);
  // (the notes from outside the key are all sharps or all flats, whichever spells more of the 5ths and 3rds between the notes as 5ths and 3rds: F♯ C♯ A B E,
  //  the open strings with two fretted, and not G♭ D♭ beside an A and a B: F335)
  const side = (acc: string) => pcs.map(p => { const n = noteIn(p, key); return own.includes(n) || n.length < 2 || n.includes(acc) ? n : TWIN[n] ?? n; });
  const STEPS: Record<number, number> = { 3: 2, 4: 2, 7: 4 }, spells = (ns: string[]) => ns.reduce((s, a) => s + ns.filter(b => { const st = STEPS[halfStepsUp(a, b)]; return st !== undefined && lettersUp(a, b) === st; }).length, 0);
  const asIs = pcs.map(p => noteIn(p, key)), ns = [side('♯'), side('♭')].reduce((best, x) => (spells(x) > spells(best) ? x : best), asIs);
  return ns.map((n, i) => { const has = (x: string) => ns.some((m, k) => k !== i && m[0] === x[0]), twin = TWIN[n]; return twin && has(n) && !has(twin) ? twin : n; });
}

// ---------------------------------------------------------------- a chord in a key
/** The one name a chord has on the map, large, and in the head of its panel, at every level (F254); at Beginner in a row
 *  too (findings RSA4, RSA17). The root's letter is decided by the key and by the chord's family, major, minor or diminished, never by a
 *  note added to it, so that a chord and its 7th are never on two letters (F332). A root that is a note of the key takes the key's spelling
 *  (E♭ in E♭ major, A♯ in D♯ minor). Any other root takes the name players write: of the fret's two names, the one whose family triad has
 *  fewer notes spelled with a double sharp or flat or as E♯, B♯, F♭, C♭ (C♯m, not D♭m with its F♭; B♭m, not A♯m with its E♯; G, not A𝄫);
 *  where both are clean (F♯ and G♭), the key's side: sharps in a sharp key, else flats. The rule reads the pitch and the family only, so
 *  the same chord has the same name everywhere on the screen. */
export function calledIn(name: string, key: Key): string {
  const c = chordOf(name);
  if (!c) return name;
  const sym = name.slice(c.root.length), pc = pcOf(c.root);
  // (a root has one letter for each of its three families, so that a note added never changes it: F♯°7 and F♯ø7 as F♯°; G♭7 and G♭sus4 as G♭, the
  //  ♭II7 of F and the ♭VII7 of A♭, though its ♭7 is an F♭: F332)
  const minor3 = has(c, '♭3') && !has(c, '3'), fam = minor3 ? (has(c, '♭5') && !has(c, '5') ? '°' : 'm') : '';
  const scale = keyNotes(key), raised = key.kind && !key.mode ? [spellUp(key.tonic, 5, 9), spellUp(key.tonic, 6, 11)] : [];
  /** the notes of the family's triad that no player writes so */
  const odd = (root: string) => { const x = chordOf(root + fam); return x ? x.notes.filter(isTheoretical).length : 99; };
  // (a minor key's leading-tone chord is its own, E♯°7 in F♯ minor; so is a major chord on its raised 6th, F♯7 on the way to B7 in A minor, where its
  //  notes are plain: E♭ in F♯ minor, not D♯ with its F𝄪)
  const own = scale.find(n => pcOf(n) === pc) ?? (fam === '°' ? raised.find(n => pcOf(n) === pc) : fam === '' ? raised.slice(0, 1).find(n => pcOf(n) === pc && !odd(n)) : undefined);
  // (the key's letter on an E♯, B♯, F♭ or C♭ root only for the key's own chords: E♯° (vii°) in F♯ major, but F major
  // there is F, not E♯ (E♯ G𝄪 B♯), and Fm in D♯ minor, not E♯m: RR2E4. A root players write keeps the key's letter, the
  // double sharp or flat inside included, as charts write it: A♯ (V of vi) in F♯ major, G♭m (the borrowed iv) in D♭.
  // None stands on a double sharp: G°7 in G♯ minor, as players write it)
  const ownNotes = [...scale, ...raised.slice(1)].map(pretty);
  const clean = (r: string) => !isDouble(r) && (!isOdd(r) || !!chordOf(pretty(r) + fam)?.notes.every(n => ownNotes.includes(n)));
  if (own && clean(own)) return pretty(own) + sym;
  const sharpKey = scale.some(n => n.includes('♯')), side = (n: string) => (n.includes(sharpKey ? '♯' : '♭') ? 0 : 1);
  return [...new Set([SHARPS[pc], FLATS[pc]])].sort((a, b) => odd(a) - odd(b) || side(a) - side(b))[0] + sym;
}
const OVER = /\/([A-G](?:[♯♭]{1,2}|𝄪|𝄫)?)$/;
const tone = (c: TypedChord | null, n: string) => c?.notes.find(x => pcOf(x) === pcOf(n));
/** The chord as it is called in a key, by the map's rule (F254): a root that is a note of the key by the key's letter, any other by the name
 *  players write (in F♯ major a C chord is C, not B♯; in E♭ an E chord is E, not F♭). The bass is spelled as the chord spells it. Notes that
 *  spell no chord are each named in the key */
export function nameIn(c: TypedChord, key: Key): TypedChord {
  if (c.unnamed) return chordOf(notesIn(c.notes.map(pcOf), key).join(' ')) ?? c;
  const bare = c.name.replace(OVER, ''), over = calledIn(bare, key), own = chordOf(over); if (!own) return c;
  const low = OVER.exec(c.name)?.[1]; if (!low) return own;
  return chordOf(`${over}/${tone(own, low) ?? noteIn(pcOf(low), key)}`) ?? c;
}
/** a chord's name as a Guitar Pro file has it, in plain letters, in the letters this app writes: Edim7 is E°7, F#m7b5 F♯ø7 */
export const fromPlain = (symbol: string) => symbol.replace(/^([A-G][#b]?)dim(?=7?(\/|$))/, '$1°').replace(/^([A-G][#b]?)m7b5(?=\/|$)/, '$1ø7');
const ROOT1 = /^[A-G][♯♭]?/, OVER1 = /\/([A-G][♯♭]?)$/;
/** names in another key: each root keeps its place above home, letter and fret, but no chord stands on a double sharp or flat, nor on F♭, C♭, E♯
 *  or B♯ but the key's own (`kind`: the key it goes to is major or minor): ♭II7 in E♭ is E7, as charts write it (F312). A bass that is a note of its chord is spelled as the chord spells it, and
 *  where that is a double sharp or flat the two are respelled together: B♭/D, not A♯/D */
export function moveNames(names: string[], from: string, to: string, kind?: '' | 'm'): string[] {
  const near = (n: string) => pretty(spellUp(to, lettersUp(from, n), halfStepsUp(from, n))), note = (n: string) => { const r = near(n); return isDouble(r) ? pretty(plainName(r)) : r; }, root = (n: string) => pretty(plainName(near(n)));
  // (the key's own chord on such a letter keeps it, as the one rule has it: E♯°7, the leading-tone chord of F♯ minor; C♭, the IV of G♭: F332)
  const own1 = (n: string) => { const was = ROOT1.exec(n)?.[0] ?? '', r = was ? near(was) : '', x = n.replace(OVER1, '').replace(ROOT1, r); return kind !== undefined && /^[EBCF][♯♭]$/.test(r) && calledIn(x, { tonic: to, kind }) === x ? r : root(was); };
  return names.map(n => {
    // (a chord the app has no name for is called by its notes, D F♯ G E: every one of them moves)
    if (n.includes(' ')) return n.split(' ').map(x => x.replace(ROOT1, note)).join(' ');
    const low = OVER1.exec(n)?.[1], over = (ROOT1.test(n) ? n.replace(ROOT1, () => own1(n)) : n); if (!low) return over;
    const own = (x: string) => chordOf(x.replace(OVER1, ''))?.notes.find(y => pcOf(y) === pcOf(note(low))), put = (x: string, b: string) => x.replace(OVER1, `/${b}`), is = own(over); if (!is) return put(over, note(low)); if (!isDouble(is)) return put(over, is);
    const twin = over.replace(ROOT1, x => TWIN[x] ?? x), its = own(twin); return its && !isDouble(its) ? put(twin, its) : put(over, note(low));
  });
}
