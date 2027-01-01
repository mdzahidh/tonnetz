// The one place a chord is given its name (ARCH D8). The map owns names: whichever way a chord comes in (picked on the map, put on the strings by
// hand, read from a file, moved to another key), its name in a key is decided here, by one rule, and every view and the song take it as it is.
// What the user types is theirs, and keeps its letters. Pure: no DOM.
import { mod } from '../core/cd';
import { beginnerChordName, chordOf } from './chordRead';
import { TWIN, type TypedChord } from './chordText';
import { keySpelled, oneNoteName } from './homeMap';
import { pcOf, plainName, pretty, spellUp } from './theory';
import type { Key } from './transitions';

const DOUBLE = /𝄪|𝄫|♯♯|♭♭/, LET = 'CDEFGAB', ROOT = /^[A-G](?:[♯♭]{1,2}|𝄪|𝄫)?/, OVER = /\/([A-G](?:[♯♭]{1,2}|𝄪|𝄫)?)$/;
const tone = (c: TypedChord | null, n: string) => c?.notes.find(x => pcOf(x) === pcOf(n));

const FRET = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** one name for a note in a key (oneNoteName): the key's letter, else the one players use */
export const noteIn = (pc: number, key: Key): string => keySpelled(pcOf(key.tonic), key.kind, key.mode).map(pretty).find(n => pcOf(n) === pc) ?? oneNoteName([FRET[pc], ...(TWIN[FRET[pc]] ? [TWIN[FRET[pc]]] : [])], pc, pcOf(key.tonic), key.kind, key.mode).replace(/ \(.*\)$/, '');
/** Notes that spell no chord, each by its name in the key, but each on a letter of its own where that can be: D F♯ G E, not D G♭ G E */
export function notesIn(pcs: number[], key: Key): string[] {
  const own = keySpelled(pcOf(key.tonic), key.kind, key.mode).map(pretty);
  // (the notes from outside the key are all sharps or all flats, whichever spells more of the 5ths and 3rds between the notes as 5ths and 3rds: F♯ C♯ A B E,
  //  the open strings with two fretted, and not G♭ D♭ beside an A and a B: F335)
  const side = (acc: string) => pcs.map(p => { const n = noteIn(p, key); return own.includes(n) || n.length < 2 || n.includes(acc) ? n : TWIN[n] ?? n; });
  const STEPS: Record<number, number> = { 3: 2, 4: 2, 7: 4 }, spells = (ns: string[]) => ns.reduce((s, a) => s + ns.filter(b => { const st = STEPS[mod(pcOf(b) - pcOf(a), 12)]; return st !== undefined && mod(LET.indexOf(b[0]) - LET.indexOf(a[0]), 7) === st; }).length, 0);
  const asIs = pcs.map(p => noteIn(p, key)), ns = [side('♯'), side('♭')].reduce((best, x) => (spells(x) > spells(best) ? x : best), asIs);
  return ns.map((n, i) => { const has = (x: string) => ns.some((m, k) => k !== i && m[0] === x[0]), twin = TWIN[n]; return twin && has(n) && !has(twin) ? twin : n; });
}
/** The chord as it is called in a key, by the map's rule (F254): a root that is a note of the key by the key's letter, any other by the name
 *  players write (in F♯ major a C chord is C, not B♯; in E♭ an E chord is E, not F♭). The bass is spelled as the chord spells it. Notes that
 *  spell no chord are each named in the key */
export function nameIn(c: TypedChord, key: Key): TypedChord {
  if (c.unnamed) return chordOf(notesIn(c.notes.map(pcOf), key).join(' ')) ?? c;
  const bare = c.name.replace(OVER, ''), over = beginnerChordName(bare, key), own = chordOf(over); if (!own) return c;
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
  const near = (n: string) => pretty(spellUp(to, mod(LET.indexOf(n[0]) - LET.indexOf(from[0]), 7), mod(pcOf(n) - pcOf(from), 12))), note = (n: string) => { const r = near(n); return DOUBLE.test(r) ? pretty(plainName(r)) : r; }, root = (n: string) => pretty(plainName(near(n)));
  // (the key's own chord on such a letter keeps it, as the one rule has it: E♯°7, the leading-tone chord of F♯ minor; C♭, the IV of G♭: F332)
  const own1 = (n: string) => { const was = ROOT1.exec(n)?.[0] ?? '', r = was ? near(was) : '', x = n.replace(OVER1, '').replace(ROOT1, r); return kind !== undefined && /^[EBCF][♯♭]$/.test(r) && beginnerChordName(x, { tonic: to, kind }) === x ? r : root(was); };
  return names.map(n => {
    // (a chord the app has no name for is called by its notes, D F♯ G E: every one of them moves)
    if (n.includes(' ')) return n.split(' ').map(x => x.replace(ROOT1, note)).join(' ');
    const low = OVER1.exec(n)?.[1], over = (ROOT1.test(n) ? n.replace(ROOT1, () => own1(n)) : n); if (!low) return over;
    const own = (x: string) => chordOf(x.replace(OVER1, ''))?.notes.find(y => pcOf(y) === pcOf(note(low))), put = (x: string, b: string) => x.replace(OVER1, `/${b}`), is = own(over); if (!is) return put(over, note(low)); if (!DOUBLE.test(is)) return put(over, is);
    const twin = over.replace(ROOT1, x => TWIN[x] ?? x), its = own(twin); return its && !DOUBLE.test(its) ? put(twin, its) : put(over, note(low));
  });
}
