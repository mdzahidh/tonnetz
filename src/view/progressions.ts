// The library (ARCH D5, COMP-1): progressions and cadences in common use, each once, by numerals counted against the major
// scale from home (I ♭III iv ♭VII7), with its mode, name, styles and level. Every view that shows a progression reads it,
// in any key; the moves inside one are read off it, link by link (chordRead.ts). To add one, add a row. Pure: no DOM.
//
// What it claims: that the progression is in common use, in the styles named. No order of popularity, no count; the songs known by some of them are in songs.ts.
import { mod } from '../core/cd';
import type { Level } from './chordRead';
import type { ModeName } from './modes';
import { readChord, type TypedChord } from './chordText';
import { pcOf, pretty, spellUp } from './theory';

/** a home's mode: major and minor (which takes the raised 7th for its dominant), and the church modes as homes (D6) */
export type Mode = 'major' | 'minor' | ModeName;
export type Style = 'pop' | 'rock' | 'folk' | 'blues' | 'jazz' | 'classical' | 'soul' | 'flamenco' | 'film' | 'gospel';
export interface Progression {
  mode: Mode;
  /** its chords, spaces between: "ii7 V7 Imaj7" */
  nums: string;
  /** its name, where it has one players use; else it goes by its numerals */
  name?: string;
  styles: Style[];
  /** the level that meets it first */
  level: Level;
  /** it goes round: its last chord leads to its first */
  loop?: true;
  /** what makes it work, true in every key */
  about: string;
}
const p = (mode: Mode, level: Level, nums: string, name: string | undefined, styles: Style[], about: string, loop?: true): Progression =>
  ({ mode, level, nums, ...(name ? { name } : {}), styles, about, ...(loop ? { loop } : {}) });
const B = 'beginner', M = 'intermediate', A = 'advanced';

/** In the order they are listed (F120): the ones a guitarist meets first, each of the first few a different idea; a judgment
 *  of practice, not a count */
export const PROGRESSIONS: Progression[] = [
  // ---- major
  p('major', B, 'I IV V7 I', 'Three-chord song', ['folk', 'rock', 'pop'], 'Away from home, to the tension chord, and home: the three major chords of the key.'),
  p('major', B, 'I V vi IV', 'Four-chord loop', ['pop', 'rock'], 'Four chords that go round: IV leads back to I with home’s own note held.', true),
  p('major', B, 'I vi IV V', '50s progression', ['pop', 'soul'], 'Doo-wop’s loop: home, its relative minor, and the walk back up through IV and V.', true),
  p('major', B, 'ii V I', 'ii–V–I', ['jazz', 'pop', 'classical'], 'Two falls of a 5th that land on home.'),
  p('major', M, 'I7 IV7 I7 V7 IV7 I7', 'The 12-bar blues, in brief', ['blues'], 'All three chords are dominant 7ths, and home is one of them.'),
  p('major', M, 'I7 IV7 I7 V7 I7', '12-bar blues with V7 held, in brief', ['blues', 'rock'], 'V7 goes straight home, with no IV7 between.'),
  p('major', B, 'vi IV I V', undefined, ['pop', 'rock'], 'The four-chord loop begun on vi, for a darker start.', true),
  p('major', B, 'I IV V IV', undefined, ['rock', 'pop'], 'Up to V and back down by the way it came.', true),
  p('major', B, 'I V IV I', undefined, ['rock', 'folk'], 'V steps down to IV on the way home, as rock and blues do.'),
  p('major', B, 'I IV V', 'Three-chord loop', ['rock', 'folk', 'pop'], 'The key’s three major chords, round and round: up to the tension chord, and home.', true),
  p('major', B, 'I IV', 'Two-chord vamp', ['folk', 'gospel', 'rock'], 'Two chords rocking: home’s root is held between them.', true),
  p('major', B, 'I ii IV V', undefined, ['pop', 'folk'], 'ii and IV share two notes and one job, the way to V.', true),
  p('major', B, 'I V ii IV', undefined, ['pop', 'rock'], 'The four-chord loop with ii in vi’s place.', true),
  p('major', B, 'I iii IV V', undefined, ['pop', 'folk'], 'iii keeps two of home’s notes before the climb to V.', true),
  p('major', M, 'ii7 V7 Imaj7', 'ii–V–I in 7ths', ['jazz'], 'The 7th of each chord falls to the 3rd of the next, and home keeps its major 7th.'),
  p('major', M, 'Imaj7 vi7 ii7 V7', 'Turnaround', ['jazz', 'pop'], 'Four chords that turn back to the top: vi, ii and V fall by 5ths.', true),
  p('major', M, 'vi ii V I', undefined, ['jazz', 'pop'], 'Falls of a 5th from vi all the way home.'),
  p('major', M, 'I ♭VII IV I', 'Mixolydian loop', ['rock'], 'Two falls of a 4th, ♭VII to IV to I: the plagal move twice, with no leading tone.', true),
  p('major', M, 'I IV vi V', undefined, ['pop', 'rock'], 'The four-chord loop in another order: V leads back to I each time round.', true),
  p('major', M, 'vi V IV V', undefined, ['rock', 'pop'], 'Down by step and back, around vi.', true),
  p('major', M, 'IV V vi', undefined, ['pop', 'film'], 'The bass climbs by step, and vi takes the place of home.'),
  p('major', M, 'I V vi iii IV I IV V', 'Pachelbel’s sequence', ['classical', 'pop'], 'The bass falls a 4th three times, starting a 3rd lower each time; then IV and V lead back to home.', true),
  p('major', M, 'I ♭VI ♭VII I', undefined, ['rock', 'film'], 'Two major chords borrowed from the parallel minor climb by whole steps to home.'),
  p('major', M, 'I ♭III IV I', undefined, ['rock', 'blues'], '♭III is borrowed from the parallel minor; the roots are notes of the minor pentatonic.', true),
  p('major', M, 'I V ♭VII IV', undefined, ['rock', 'pop'], 'The Mixolydian loop with V in front.', true),
  p('major', M, 'I I7 IV iv', undefined, ['gospel', 'pop', 'jazz'], 'A line falls inside the chords, 1 ♭7 6 ♭6, on its way to 5.', true),
  p('major', M, 'I III7 vi', undefined, ['pop', 'soul', 'jazz'], 'III7 is the dominant 7th of vi.'),
  p('major', M, 'I II7 V7 I', undefined, ['folk', 'jazz', 'classical'], 'II7 is the dominant 7th of V: the dominant’s own dominant.'),
  p('major', M, 'I VI7 ii V7', 'Turnaround with a dominant VI', ['jazz', 'blues'], 'VI7 is the dominant 7th of ii, so the pull starts a chord earlier.', true),
  p('major', M, 'iii7 vi7 ii7 V7', undefined, ['jazz'], 'The turnaround with iii7 in place of home.', true),
  p('major', M, 'I III7 VI7 II7 V7 I', 'Ragtime progression', ['jazz', 'folk'], 'A chain of dominant 7ths, each the dominant of the next.'),
  p('major', M, 'I IV vii° iii vi ii V I', 'Circle of 5ths progression', ['classical', 'jazz'], 'Every root falls a 5th; from IV to vii° the 5th is a diminished one, which keeps the chain in the key.'),
  p('major', M, 'IV V iii vi', 'Royal road (J-pop)', ['pop'], 'V goes to iii in place of I, so the loop never quite comes home.', true),
  p('major', M, 'I ii iii IV', undefined, ['pop', 'soul'], 'The key’s chords climbed by step.'),
  p('major', M, 'IV iii ii I', undefined, ['pop', 'soul'], 'The key’s chords stepping down to home.'),
  p('major', M, 'I II IV I', undefined, ['pop', 'rock'], 'II brings the raised 4th, which falls back to 4 in IV.', true),
  p('major', M, 'I III IV II', undefined, ['soul'], 'Every chord is major: III and II come from outside the key, and each brings a note a half step above the key’s own.', true),
  p('major', M, 'I III IV iv', undefined, ['rock', 'pop'], 'III and iv come from outside the key: 5 rises to ♯5 and 6, then falls back through ♭6.', true),
  p('major', M, 'vi II7 IV I', undefined, ['pop', 'rock'], 'II7 goes to IV, not to V: its raised 4th falls a half step to 4.'),
  p('major', M, 'I I7 IV7 ♯iv°7 I V7', 'Gospel and blues turn', ['blues', 'gospel'], '♯iv°7 lifts IV’s root a half step. Players often put home’s 5 in the bass next, so that it walks 4 ♯4 5.'),
  p('major', M, 'IV ♯iv°7 V7 I', undefined, ['gospel', 'jazz'], 'The bass climbs by half steps, 4 ♯4 5; ♯iv°7 is the leading-tone chord of V.'),
  p('major', M, 'I ♯i°7 ii7 V7', undefined, ['jazz'], '♯i°7 fills the step between I and ii: it is the leading-tone chord of ii.', true),
  p('major', M, 'IVmaj7 iv7 ♭VII7 Imaj7', 'Backdoor ii–V', ['jazz', 'soul'], 'iv7 and ♭VII7 are borrowed from the parallel minor, and ♭VII7 steps up to home.'),
  p('major', M, 'I I+ I6 I7 IV', 'Major line cliché', ['pop', 'jazz'], 'One voice climbs by half steps over a held chord: 5 ♯5 6 ♭7. The ♭7 then falls a half step to 6, the 3rd of IV.'),
  p('major', A, 'ii7 ♭II7 Imaj7', 'ii–V–I with a tritone substitute', ['jazz'], '♭II7 holds the dominant’s tritone, and the bass falls to home by half steps.'),
  p('major', A, 'Imaj7 VI7 ii7 ♭II7', undefined, ['jazz'], 'The turnaround with a tritone substitute for its last chord.', true),
  p('major', A, 'iiø7 V7 I', undefined, ['jazz', 'classical'], 'A minor key’s ii–V that lands on a major home.'),
  p('major', A, 'I ♭II V I', undefined, ['classical', 'film'], '♭II, the Neapolitan, is a predominant a half step above home, at home in minor keys and used in major ones too.'),
  p('major', A, 'Imaj7 ♭III7 ♭VImaj7 VII7 IIImaj7 V7', 'Major-3rds cycle', ['jazz'], 'Three homes a major 3rd apart, each reached by its own dominant 7th: the cycle associated with John Coltrane.', true),
  p('major', B, 'I vi V IV', undefined, ['pop', 'rock'], 'The 50s progression with its last two chords the other way round: IV leads back to I.', true),
  p('major', B, 'I V IV I V I V', '8-bar blues, in brief', ['blues'], 'V comes in bar 2 already, and IV fills bars 3 and 4.', true),
  p('major', M, '♭VI ♭III ♭VII IV I', undefined, ['rock'], 'Every root falls a 4th: four plagal moves in a row, the last one home.', true),
  p('major', M, 'I IV I vi II V', undefined, ['rock', 'pop'], 'II is the dominant of V: its 3rd, the raised 4th, rises a half step to 5.', true),
  // ---- minor
  p('minor', B, 'i iv V7 i', undefined, ['folk', 'classical', 'pop'], 'The minor key’s three chords. V takes the raised 7th, the leading tone.'),
  p('minor', B, 'i ♭VII ♭VI V', 'Andalusian cadence', ['flamenco', 'rock', 'pop'], 'The bass steps down from home to V.', true),
  p('minor', B, 'i ♭VI ♭III ♭VII', undefined, ['pop', 'rock'], 'The four-chord loop’s chords, with the minor chord as home.', true),
  p('minor', B, 'i ♭VII ♭VI ♭VII', undefined, ['rock', 'pop'], 'Down by whole steps and back up, with no leading tone.', true),
  p('minor', B, 'i ♭VI ♭VII i', undefined, ['rock', 'film'], 'The bass climbs by whole steps to home: the Aeolian cadence.'),
  p('minor', B, 'i iv', undefined, ['folk', 'soul', 'blues'], 'Two minor chords rocking: home’s root is held between them.', true),
  p('minor', B, 'i iv v i', undefined, ['folk', 'pop', 'rock'], 'All natural minor: v has no leading tone, so the way home is soft.'),
  p('minor', B, 'i ♭III ♭VII ♭VI', undefined, ['pop', 'rock'], 'Three major chords of the key around a minor home.', true),
  p('minor', M, 'i v ♭VI ♭VII', undefined, ['pop', 'rock'], 'v, the minor chord on 5, keeps the loop in natural minor.', true),
  p('minor', M, 'i ♭VI iv V', undefined, ['pop', 'classical'], '♭VI and iv share two notes; V brings the leading tone.', true),
  p('minor', M, 'i ♭VII ♭III ♭VI iv V', undefined, ['pop', 'classical'], 'Out to the relative major, ♭III, and back to V.', true),
  p('minor', M, 'i ♭III iv V', undefined, ['pop', 'rock'], 'The bass climbs 1 ♭3 4 5.', true),
  p('minor', M, 'i ii° V i', undefined, ['classical'], 'ii° is a predominant of the minor key, most often with its 3rd, 4, in the bass.'),
  p('minor', M, 'iiø7 V7 i', 'Minor ii–V–i', ['jazz'], 'The minor key’s ii–V: the ♭5 of iiø7 falls to the root of V7.'),
  p('minor', M, 'i7 iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i7', 'Circle of 5ths in minor', ['jazz', 'soul'], 'iv7–♭VII7–♭IIImaj7 is a ii–V–I of the relative major, iiø7–V7–i7 the minor key’s own.'),
  p('minor', M, 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i', 'Circle of 5ths in minor, from iv', ['jazz'], 'A ii–V–I of the relative major, then the minor key’s own. Every root falls a 5th; from ♭VI to iiø7 the 5th is a diminished one.', true),
  p('minor', M, 'i7 iv7 i7 ♭VI7 V7 i7', 'Minor blues, in brief', ['blues', 'jazz'], '♭VI7 falls a half step to V7: every voice slides down one fret.'),
  p('minor', M, 'i7 viø7 iiø7 V7', 'Minor turnaround', ['jazz'], 'viø7, on the raised 6th, holds all of home’s triad over a new bass.', true),
  p('minor', M, 'i I7 iv V7', undefined, ['blues', 'jazz', 'classical'], 'I7, home with a major 3rd and a ♭7, is the dominant 7th of iv.', true),
  p('minor', M, 'i ♭VII7 ♭III', undefined, ['pop', 'classical'], '♭VII7 is the dominant 7th of the relative major.'),
  p('minor', M, 'i ♭III IV ♭VI', undefined, ['folk', 'rock'], 'IV has the raised 6th, which ♭VI takes back.', true),
  p('minor', M, 'i ♭III ♭VII IV', undefined, ['rock', 'pop'], 'IV has the raised 6th, Dorian’s own note.', true),
  p('minor', M, 'i IV', 'Dorian vamp', ['rock', 'soul', 'folk'], 'IV has the raised 6th, Dorian’s own note, over a minor home.', true),
  p('minor', M, 'i7 IV7', undefined, ['jazz', 'soul'], 'The Dorian vamp in 7ths: the two chords of a ii–V that never goes on to its I.', true),
  p('minor', M, 'i ♭VII iv', undefined, ['rock', 'pop'], 'Down a whole step, then a fall of a 4th to iv: natural minor throughout.', true),
  p('minor', M, 'i7 iv7 i7 V7 iv7 i7', 'Minor blues with V7–iv7', ['blues'], 'The 12-bar form in minor: V7 steps back down to iv7 on the way home.'),
  p('minor', M, 'i i(maj7) i7 i6', 'Minor line cliché', ['jazz', 'pop', 'film'], 'One voice falls by half steps over a held chord: 1 7 ♭7 6.', true),
  p('minor', M, 'i vii°7 i', undefined, ['classical'], 'vii°7 is the leading-tone chord: every voice steps into home.'),
  p('minor', A, 'iv ♭II V i', undefined, ['classical', 'film'], '♭II, the Neapolitan, is a predominant a half step above home.'),
  p('minor', A, 'viø7 II7 V7 i', undefined, ['jazz', 'classical'], 'viø7 and II7 are a minor ii–V into V.'),
  p('minor', B, 'i ♭VII ♭VI', undefined, ['rock', 'pop'], 'Down by whole steps, and from ♭VI back to home with two notes held.', true),
  p('minor', B, 'i ♭VI i ♭VII ♭VI', undefined, ['rock'], 'Home and ♭VI share two notes; the second time ♭VII comes between them, and the bass steps down.', true),
  p('minor', B, 'i ♭VII ♭III i', undefined, ['rock'], '♭III, the relative major, stands between ♭VII and home, and holds two of home’s notes.'),
  p('minor', B, 'i iv ♭III ♭VI', undefined, ['rock'], 'One move, up a 4th, made twice: from home, then from ♭III.', true),
  p('minor', B, 'i ♭VII ♭VI iv i', undefined, ['rock'], 'Down by whole steps, then home from iv: natural minor throughout.'),
  p('minor', B, 'i ♭VI ♭III', undefined, ['blues', 'pop', 'rock'], 'With ♭III heard as home, the same three chords are vi–IV–I: which one is home is the player’s to hear.', true),
  p('minor', M, 'i ♭VII IV ♭VI ♭VII', undefined, ['rock'], 'IV has the raised 6th, which ♭VI takes back; ♭VI and ♭VII then climb to home.', true),
  p('minor', M, 'i ♭VII IVsus4 ♭II ♭III', undefined, ['rock'], 'IVsus4 has no 3rd, so it is neither major nor minor; ♭II has the lowered 2nd, from outside natural minor.', true),
  p('minor', M, 'i7 iv7 i7 ♭VImaj7 V7 i7', 'Minor blues with ♭VImaj7', ['blues'], '♭VImaj7 is one of the key’s own chords, and its root falls a half step to V7’s.'),
  // ---- the modes as homes: each by the chords that hold its own note
  p('dorian', M, 'i IV', 'Dorian vamp', ['rock', 'soul', 'folk'], 'IV holds the 6, the note that makes the mode Dorian.', true),
  p('dorian', M, 'i7 IV7', undefined, ['jazz', 'soul'], 'The Dorian vamp in 7ths: the two chords of a ii–V that never goes on to its I.', true),
  p('dorian', M, 'i ii ♭III ii', undefined, ['rock', 'folk'], 'Up the mode by step and back; ii holds the 6.', true),
  p('dorian', M, 'i ♭VII IV i', undefined, ['rock', 'folk'], 'IV falls a 4th back to a minor home, with 6 falling to 5.', true),
  p('phrygian', M, 'i ♭II', undefined, ['film', 'rock'], '♭II holds the ♭2, a half step above home: the note that makes the mode Phrygian.', true),
  p('phrygian', M, 'i ♭II ♭III ♭II', undefined, ['rock', 'film'], 'Up the mode by step and back, falling a half step to home.', true),
  p('lydian', M, 'I II', undefined, ['film', 'pop', 'rock'], 'II holds the ♯4, the note that makes the mode Lydian.', true),
  p('lydian', M, 'Imaj7 II I', undefined, ['film', 'jazz'], 'Up a whole step and back: home’s major 7th, then II’s ♯4, and home again.', true),
  p('mixolydian', M, 'I ♭VII', undefined, ['rock', 'folk'], '♭VII holds the ♭7, the note that makes the mode Mixolydian.', true),
  p('mixolydian', M, 'I ♭VII IV I', 'Mixolydian loop', ['rock'], 'Two falls of a 4th, ♭VII to IV to I: the plagal move twice, with no leading tone.', true),
  p('mixolydian', M, 'I v ♭VII IV', undefined, ['rock', 'pop'], 'v, a minor chord on 5, holds the ♭7 too.', true),
  p('mixolydian', M, 'I7 v7', undefined, ['soul', 'jazz'], 'Home is a dominant 7th that stays home.', true),
];

/** a way to end a phrase: its last two chords (or three), named */
export interface Cadence { mode: Mode; nums: string; name: string; level: Level; about: string;
  /** its name in a beginner's words */
  plain?: string }
const c = (mode: Mode, level: Level, nums: string, name: string, about: string, plain?: string): Cadence => ({ mode, level, nums, name, about, ...(plain ? { plain } : {}) });
export const CADENCES: Cadence[] = [
  c('major', B, 'V7 I', 'Authentic cadence', 'The full close: the leading tone, 7, rises to 1, and V7’s own 7th, the key’s 4, falls to 3.', 'The full stop'),
  c('major', B, 'IV I', 'Plagal cadence', 'The “amen”: home’s root is held, 4 falls to 3 and 6 to 5.', 'The “amen” ending'),
  c('major', B, 'I V', 'Half cadence', 'The phrase stops on V and waits: a question.', 'Left open, like a question'),
  c('major', B, 'V7 vi', 'Deceptive cadence', 'The bass steps up to vi where home was due.', 'The surprise ending'),
  c('major', M, 'iv I', 'Minor plagal cadence', '♭6, borrowed from the parallel minor, falls a half step to 5.'),
  c('major', M, '♭VII I', 'Mixolydian cadence', 'Up a whole step, with no leading tone: rock’s close.'),
  c('major', M, '♭VI ♭VII I', 'Aeolian cadence', 'Two borrowed major chords climb by whole steps to home.'),
  c('major', M, 'iv7 ♭VII7 Imaj7', 'Backdoor cadence', 'Jazz’s other way home: up a whole step from ♭VII7.'),
  c('major', A, '♭II7 I', 'Tritone substitute', 'The dominant’s tritone over a bass that falls a half step.'),
  c('major', A, 'V7 ♭VI', 'Deceptive cadence to ♭VI', 'The bass steps up a half step, to a chord from the parallel minor.'),
  c('minor', B, 'V7 i', 'Authentic cadence', 'V takes the raised 7th, which rises a half step to home.', 'The full stop'),
  c('minor', B, 'iv i', 'Plagal cadence', 'Home’s root is held, and ♭6 falls a half step to 5.', 'The “amen” ending'),
  c('minor', B, 'iv V', 'Half cadence', 'The phrase stops on V and waits: a question. With iv’s ♭6 in the bass it is the Phrygian half cadence.', 'Left open, like a question'),
  c('minor', B, 'V7 ♭VI', 'Deceptive cadence', 'The bass steps up a half step to ♭VI where home was due.', 'The surprise ending'),
  c('minor', M, '♭VI ♭VII i', 'Aeolian cadence', 'Up by whole steps to home, with no leading tone.'),
  c('minor', M, 'V7 I', 'Picardy third', 'A minor piece that ends on the major chord of its home.'),
  c('minor', A, 'vii°7 i', 'Leading-tone 7th home', 'Every voice steps into home.'),
  c('minor', A, '♭II7 i', 'Tritone substitute', 'The dominant’s tritone over a bass that falls a half step.'),
  c('dorian', M, 'IV i', 'Dorian plagal cadence', 'IV’s 6 falls a whole step to 5, and home’s root is held.'),
  c('phrygian', M, '♭II i', 'Phrygian close', 'The bass falls a half step to home: the ♭2 to 1 the mode is known by.'),
  c('lydian', M, 'II I', 'Lydian close', '♯4 rises a half step to 5 as the bass falls a whole step.'),
  c('mixolydian', M, '♭VII I', 'Mixolydian cadence', 'Up a whole step to home, with no leading tone.'),
];

// ---------------------------------------------------------------- in a key
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], STEPS = [0, 2, 4, 5, 7, 9, 11];
/** a numeral read: letter steps and half steps above home, and the chord's symbol: "♭VII7" → [6, 10, "7"] */
export function readNumeral(n: string): [number, number, string] {
  const m = n.match(/^([♭♯]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/);
  if (!m) throw new Error(`no numeral: ${n}`);
  const deg = ROMAN.indexOf(m[2].toUpperCase()), minor = m[2] === m[2].toLowerCase(), rest = m[3];
  const sym = rest === '(maj7)' ? 'mMaj7' : /^[°ø+]/.test(rest) || !minor ? rest : 'm' + rest;
  return [deg, mod(STEPS[deg] + (m[1] === '♭' ? -1 : m[1] === '♯' ? 1 : 0), 12), sym];
}
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/, PLAIN = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** a numeral's chord from a home note, spelled on its degree; as players write it where that takes a double sharp or flat. A sharp root stays
 *  on its degree though the chord's 3rd is then a double sharp: D♯7 goes to G♯m, E♭7 would hide the fall of a 5th */
export function chordAt(tonic: string, numeral: string): TypedChord {
  const [d, f, sym] = readNumeral(numeral), read = (root: string) => { const r = readChord(root + sym); return r.ok ? r.chord : null; };
  const root = pretty(spellUp(tonic, d, f)), k = DOUBLE.test(root) ? null : read(root);
  if (k && (/^[DGA]♯$/.test(root) || !k.notes.some(n => DOUBLE.test(n)))) return k;
  const plain = read(PLAIN[pcOf(root)]);
  if (plain && (!k || !plain.notes.some(n => DOUBLE.test(n)))) return plain;
  if (k) return k;
  throw new Error(`no chord: ${numeral} from ${tonic}`);
}
export const numerals = (x: { nums: string }) => x.nums.split(' ');
export const titleOf = (x: { nums: string }) => numerals(x).join('–');
export const chordsOf = (x: { nums: string }, tonic: string) => numerals(x).map(n => chordAt(tonic, n));
const LV: Level[] = [B, M, A];
export const upTo = (lv: Level) => (x: { level: Level }) => LV.indexOf(x.level) <= LV.indexOf(lv);
export const modeOf = (key: { kind: string; mode?: Mode }): Mode => key.mode ?? (key.kind ? 'minor' : 'major');
export const progressionsOf = (mode: Mode, lv: Level) => PROGRESSIONS.filter(x => x.mode === mode).filter(upTo(lv));
export const cadencesOf = (mode: Mode, lv: Level) => CADENCES.filter(x => x.mode === mode).filter(upTo(lv));
/** the changes inside a progression, first chord to second, by their numerals; round to the top where it is a loop */
export function links(x: Progression): [string, string][] {
  const n = numerals(x), out: [string, string][] = n.slice(1).map((b, i) => [n[i], b]);
  if (x.loop) out.push([n[n.length - 1], n[0]]);
  return out.filter(([a, b], i) => a !== b && out.findIndex(o => o[0] === a && o[1] === b) === i);
}
