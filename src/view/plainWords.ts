// The chord panel's Beginner wording (no DOM): a chord type, a chord's job, a move's name and an outside chord's
// heading, each in words a first-year student has, and each still true (requirement LVL-3, finding K35). A term the
// level has not got (audit.json, beginner_jargon) appears in none of them; tests/plainWords.test.ts holds that.
import { isDominant } from './facts';
import type { Fit } from './fits';
import { AUTHENTIC, DECEPTIVE, MOVES, nameOf, named, type Move } from './moves';
import { beginnerChordName, has, type Job } from './chordRead';
import type { TypedChord } from './chordText';
import { pcOf, spellUp } from './theory';
import { borrowsLine, type Key } from './transitions';

export const PLAIN_FN: Record<string, string> = {
  tonic: 'Restful: it shares notes with home and can stand in for it.', subdominant: 'Moves away from home.',
  dominant: 'The tension chord: it pulls you home.',
};
/** a chord type in a beginner's words (K35): what it sounds like and where it is met, with no term the level has
 *  not got (tritone, the mode names, numerals in a sentence). Each line is true of the type in any key; where no
 *  plain line would be, none is shown. The standard line is Intermediate's */
export const PLAIN_USE: Record<string, string> = {
  '': 'Bright and stable: the chord a major key is built on.',
  m: 'The darker twin: the chord a minor key is built on.',
  '7': 'Restless: it wants to move on, most often to the chord a 5th below. In a blues, all three chords are this type.',
  maj7: 'Soft and open: a gentle, jazzy major chord.',
  m7: 'Mellow: a softer minor chord, at home in jazz, funk and soul.',
  sus4: 'No 3rd: neither major nor minor. Its 4th usually falls back to the 3rd.',
  sus2: 'No 3rd, open and airy: rock and pop guitar.',
  '6': 'A sweet major chord: swing endings and old pop.',
  m6: 'A minor chord with an added 6th: bittersweet, a jazz sound.',
  add9: 'A major chord with one added note, the 9th: shimmering pop guitar.',
  '°': 'Tense and unstable: it does not rest, it leads on to another chord.',
  'ø7': 'Dark and tense: in a minor key it starts the run-up to home.',
  '°7': 'Very tense: a passing chord between two others, not one to rest on.',
  '+': 'Unsettled: one note is pushed up, a step toward the next chord.',
  '9': 'A dominant 7th with one more note on top: funk, soul, blues.',
  maj9: 'Lush: a jazz and soul home chord.',
  m9: 'Smooth: jazz and R&B minor.',
  '7♭9': 'Very tense: it pulls hard toward a minor chord a 5th below.',
  '13': 'A big, rich dominant 7th: big band and jazz.',
};
/** the one type name a beginner is given the plainer of its two standard names for */
export const PLAIN_NAME: Record<string, string> = { 'ø7': 'minor 7th flat 5 (m7♭5)' };
/** why a chord from outside the key matters, in a beginner's words: the heading of its first reading. "V of vi" is
 *  the pull chord of the chord it leads to, named (RSA12) */
const HEAD: Record<string, (tonic: string) => string> = { 'Borrowed ♭III': t => `Borrowed from ${t} minor`, 'Borrowed ♭VI': t => `Borrowed from ${t} minor`, 'Borrowed ♭VII': t => `Borrowed from ${t} minor`, 'Minor iv': t => `Borrowed from ${t} minor`,
  'Mixolydian v': t => `Borrowed from ${t} minor`, 'Dorian IV': t => `Borrowed from ${t} major`, 'Parallel minor': () => 'Home, turned minor', 'Picardy third': () => 'Home, turned major', Neapolitan: () => 'A half step above home',
  'The minor key’s dominant': () => 'The minor key’s tension chord' };
export const plainHead = (head: string, tonic: string, target?: string) => target ? `The pull chord of ${target}` : HEAD[head]?.(tonic) ?? head;
/** a move's standard name in a beginner's words (moves.ts keeps them beside the name) */
export const plainTerm = (t: string, home = false) => { const n = nameOf(t), p = n && (MOVES[n] as Move).plain; return p ? home ? p[0] : p[1] ?? p[0] : t; };

/** the two ends of a row: the chord it starts on and the chord it lands on, with their notes, and the key's tonic */
export interface MoveEnds { dir: 'in' | 'out'; from: string; to: string; fromNotes: string[]; toNotes: string[]; tonic: string }
const WORD = ['no', 'one', 'two', 'three', 'four', 'five'];
const rootOf = (name: string) => name.match(/^[A-G](?:𝄪|𝄫|♯♯|♭♭|[♯♭])?/)?.[0] ?? name;
/** A row's Beginner name, true of the two chords as the row shows them (RR5.11). The table's name is written for two
 *  plain triads; a chord with more notes, or a move the other way, can make it false. Here every name that counts
 *  notes is counted again (RSA7), a sus is named by which way it moves (RSA5), a fall that is not a 5th is not called
 *  one (RSA14), and a name that described one chord says which (RSA8). */
export function plainMove(term: string, home: boolean, e: MoveEnds): string {
  const p = plainTerm(term, home), fp = new Set(e.fromNotes.map(pcOf)), tp = new Set(e.toNotes.map(pcOf));
  const shared = [...tp].filter(x => fp.has(x)).length, gone = [...fp].filter(x => !tp.has(x)).length, come = [...tp].filter(x => !fp.has(x)).length;
  const rise = (pcOf(rootOf(e.to)) - pcOf(rootOf(e.from)) + 12) % 12, sus = (n: string) => /sus/.test(n);
  if (named(term, 'on the way to')) return term[0].toUpperCase() + term.slice(1);   // (Am → C7 in A minor: On the way to F)
  if (named(term, ...DECEPTIVE)) return `Surprise: ${e.to} instead of home`;
  // (a sus is named by which way its note moves: the 3rd rises to a 4th, falls to a 2nd; a suspended note "settles"
  // only where it moves and the chord keeps its root: Gsus4 → Cm keeps the C: R7C2, R7C4)
  if (named(term, 'Suspension')) {
    if (sus(e.to) && !sus(e.from)) return /sus2/.test(e.to) ? 'The 3rd drops: a note left hanging' : 'The 3rd lifts: a note left hanging';
    const sn = (pcOf(rootOf(e.from)) + (/sus2/.test(e.from) ? 2 : 5)) % 12;
    if (sus(e.from) && (tp.has(sn) || rise !== 0)) return tp.has(sn) ? 'The held note stays as the chord changes under it' : 'The held note moves on, to a new chord';
    return p;
  }
  // (VI → ii° in minor: the root falls a diminished 5th, no "5th" a student can check: RR2C10)
  if (named(term, 'Descending fifth') && rise !== 5) return 'On to a tense chord';
  // (the tension chord is the major chord on the 5th; the minor v has no leading tone and is not it: decision 22, RR2C6)
  if (named(term, 'Up a 5th') && (pcOf(rootOf(e.to)) - pcOf(e.tonic) + 12) % 12 === 7 && tp.has((pcOf(rootOf(e.to)) + 4) % 12)) return 'Up a 5th, to the tension chord';
  // (the strongest ending is the plain V or V7 in root position onto home; over another bass, or as G6 or Gadd9, it
  // still pulls home, but is not the strongest close: RR2C8)
  if (named(term, ...AUTHENTIC) && home && !/^(|7|9|13|7[♭♯](9|11|13)|7♭9)$/.test(e.from.slice(rootOf(e.from).length))) return 'Pulls home';
  if (named(term, 'Down a 3rd', 'Up a 3rd')) return shared >= 2 ? `A close neighbor: ${WORD[shared]} notes shared` : 'A close neighbor';
  if (named(term, 'Leading-tone exchange', 'L (leading-tone exchange)') && !(gone === 1 && come === 1)) return `A close neighbor: ${WORD[shared]} notes shared`;
  if (named(term, 'Relative major', 'Relative minor') && !(shared * 2 > Math.max(fp.size, tp.size))) return `Other mood: ${WORD[shared]} notes shared`;
  if (named(term, 'Borrowed subdominant', 'Borrowed ♭III', 'Borrowed ♭VI')) {
    const minor = [0, 2, 3, 5, 7, 8, 10].map(s => (pcOf(e.tonic) + s) % 12);
    return [...tp].every(x => minor.includes(x)) ? p : 'To a chord from outside the key';
  }
  // (beside the chord it pulls into, the name says whose pull chord it is)
  if (named(term, 'Secondary dominant', 'Dominant 7th') && e.dir === 'out') return `${e.from} is ${e.to}’s own pull chord`;
  return p;
}

/** the job line Beginner reads under a chord's name: inside the key its role (a minor key's VII7 is the relative
 *  major's tension chord, RSA10); outside it, why it is there (the pull chord of the chord it leads to, RSA12) and
 *  how many notes it borrows. '' where there is nothing to say: no empty line is drawn (RSA19) */
export function plainJob(j: Job, c: TypedChord, key: Key): string {
  // the home chord over another of its notes (C/E): home itself, turned over, not a stand-in for it (RR2C3)
  const home = [key.tonic, spellUp(key.tonic, 2, key.kind ? 3 : 4), spellUp(key.tonic, 4, 7)];
  if (j.inside && !j.isHome && c.bass && j.core === (key.kind ? 'i' : 'I') && home.every(n => c.notes.some(x => pcOf(x) === pcOf(n))))
    return `The home chord, with ${c.bass} in the bass.`;
  // (a stand-in for home: the notes it shares with home, counted, Am7 holds all three of C's: RR2C3)
  const shared = home.filter(n => c.notes.some(x => pcOf(x) === pcOf(n))).length;
  if (j.inside) return j.isHome ? 'Where the music rests.'
    : j.core === 'VII' && isDominant(c) ? `The tension chord of ${spellUp(key.tonic, 2, 3)}, the relative major: it pulls there, not home.`
      : j.core === 'v' || j.core === 'VII' ? 'Leans toward home, more softly than the major chord on the 5th.'
        // (the tension chord is the major chord on the 5th; the chord on the 7th does its job with it: RR3H10)
        : j.fn === 'dominant' && /^vii/.test(j.core) ? 'A tension chord too: like the major chord on the 5th, it pulls you home.'
        : j.fn === 'tonic' ? `Restful: it shares ${WORD[shared]} notes with home and can stand in for it.` : PLAIN_FN[j.fn] ?? '';
  // (a °7 spelled from another of its notes that sounds as the key's own leading-tone 7th: D°7 in C minor is B°7)
  if (j.note && /leading-tone 7th/.test(j.note)) return 'The same notes as the key’s own diminished 7th chord: it leads home too.';
  const w0 = j.why[0]?.head, src = j.why[0]?.src, bl = borrowsLine(key, c.notes);
  if (!w0) return 'It uses notes from outside the key.';
  if (w0 === 'Close by') return `${bl[0].toUpperCase()}${bl.slice(1)}.`;
  const tgt = src?.is === 'dominant' ? beginnerChordName(spellUp(c.root, 3, 5) + src.q, key) : undefined;
  // (the pull chord of a chord named on another letter than the chord's own 5th below: F A C is no pull chord of A♯,
  // whose is E♯ G𝄪 B♯; said less, RR2C4)
  if (tgt && tgt[0] !== spellUp(c.root, 3, 5)[0]) return 'It uses notes from outside the key.';
  // ("borrowed from C minor" only where C minor holds every note: B♭maj7 in C has A, C major's own, RR2C9)
  const minor = [0, 2, 3, 5, 7, 8, 10].map(x => (pcOf(key.tonic) + x) % 12);
  if (src?.is === 'borrowed' && !key.kind && !c.notes.every(n => minor.includes(pcOf(n)))) return `${bl[0].toUpperCase()}${bl.slice(1)}.`;
  // ("borrowed from A major" only where A major holds every note: D7 in A minor has C, so it is the major 4 chord of
  // folk and soul, not a borrowing: R7C6)
  const major = [0, 2, 4, 5, 7, 9, 11].map(x => (pcOf(key.tonic) + x) % 12);
  if (w0 === 'Dorian IV' && !c.notes.every(n => major.includes(pcOf(n)))) return `The major 4 chord of folk and soul: ${bl}.`;
  return `${plainHead(w0, key.tonic, tgt)}: ${bl}.`;
}

/** a chord's degree in a beginner's words, numbered as the map numbers its notes: against the major scale from the
 *  tonic (decision 2), so in A minor C is "the ♭3 chord" over the note the map marks ♭3, and the classical numeral
 *  follows in brackets (decision 19, finding RSA11). "The 7 chord" would read as a 7th chord: the 7th degree is
 *  said in words, and a minor key's leading-tone chord is "on the raised 7th" */
export function plainDegree(num: string, root: string, key: Key): string {
  if (!/^[♭♯]*(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)/.test(num)) return num;
  const L = 'CDEFGAB', deg = (L.indexOf(root[0]) - L.indexOf(key.tonic[0]) + 7) % 7;
  const acc = ((pcOf(root) - pcOf(key.tonic) - [0, 2, 4, 5, 7, 9, 11][deg]) % 12 + 18) % 12 - 6;
  const n = (acc < 0 ? '♭'.repeat(-acc) : '♯'.repeat(acc)) + (deg + 1);
  if (deg < 6) return `the ${n} chord`;
  return n !== '7' ? `the chord on the ${n}` : key.kind ? 'the chord on the raised 7th' : 'the chord on the 7th degree';
}
/** its reasons, in one line: from the chord before, into the chord after; once where one progression in use holds both */
export const fitSaid = (f: Pick<Fit, 'from' | 'into'>, before: string | null, after: string | null) => f.from && f.from === f.into ? f.from
  : [...(f.from && before ? [`From ${before}: ${f.from}`] : []), ...(f.into && after ? [`To ${after}: ${f.into}`] : [])].join(' · ');
