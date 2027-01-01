// The Key tab's songs (F142): progressions a player knows by ear, by genre, each with the guitarist it is known by. Titles
// and names only; the chords are the song's main ones, checked against published sources (2026-12-27; the order of the chords again, song by song, 2026-12-31: audits/review-v02-book.md), without the voicings
// of the record. Each song's progression is a row of the library (progressions.ts), shown in the home key. Pure: no DOM.
import { fixed } from '../models/fixed';
import { calledKey, type KeyId } from './changeKey';
import type { Level } from './chordRead';
import { pcOf } from '../models/note';
import { chordsOf, modeOf, PROGRESSIONS, upTo, type Mode, type Progression } from './progressions';

type Heard = { root: string; notes: string[] };
export interface Song { mode: 'major' | 'minor'; genre: string; nums: string;
  /** none: the progression stands by its own name */
  title?: string; by?: string; band?: string;
  /** the part of the song */
  part?: string; note?: string;
  /** its original key's home, as it is played; `low`: on the record it sounds a half step lower; `often`: a standard, with a
   *  usual key and no original one; `called`: where "D minor" would not say it (a blues, a mode) */
  tonic?: string; low?: true; often?: true; called?: string;
  /** the chart's chords, but a passing bass, a suspension or a source that differs stands between two of them: never named as an example of a move */
  loose?: true }
const s = (mode: Song['mode'], genre: string, nums: string, title: string, by: string, band: string, part: string, tonic: string, note = '', more: Pick<Song, 'low' | 'often' | 'called' | 'loose'> = {}): Song => ({ mode, genre, nums, title, by, band, part, tonic, note, ...more });
const HARD = 'Classic and hard rock', METAL = 'Heavy metal', NINETIES = 'Grunge and the 90s', PSY = 'Psychedelic rock', POP = 'Pop', BLUES = 'Blues and rock ’n’ roll', JAZZ = 'Jazz', PROG = 'Instrumental and progressive', CLASSICAL = 'Classical';
const POWER = 'Played in power chords, which have no 3rd: the key says which are minor.', FORM = 'A 12-bar blues, with small changes of its own.';
/** in the order they are shown: the genres, and the songs in each; a choice, not a ranking */
export const SONGS: Song[] = [
  s('major', HARD, 'I ♭VII IV I', 'Sweet Child o’ Mine', 'Slash', 'Guns N’ Roses', 'Verse', 'D', '', { low: true }),
  s('major', HARD, 'I IV I V', 'You Shook Me All Night Long', 'Angus and Malcolm Young', 'AC/DC', 'Verse', 'G'),
  s('major', HARD, 'I IV V', 'I Love Rock ’n’ Roll', 'Joan Jett', 'The Blackhearts', 'Chorus', 'E'),
  s('major', HARD, 'I ♭VI ♭VII I', 'Crazy Little Thing Called Love', 'Freddie Mercury and Brian May', 'Queen', 'Chorus', 'D'),
  s('major', METAL, 'I V IV I', 'Crazy Train', 'Randy Rhoads', 'Ozzy Osbourne', 'Verse', 'A', 'The riff before it is in F♯ minor, its relative minor.'),
  s('major', NINETIES, 'I IV', 'Black', 'Mike McCready and Stone Gossard', 'Pearl Jam', 'Verse', 'E'),
  s('major', NINETIES, 'I III IV iv', 'Creep', 'Jonny Greenwood', 'Radiohead', 'Throughout', 'G'),
  s('major', PSY, '♭VI ♭III ♭VII IV I', 'Hey Joe', 'Jimi Hendrix', '', 'Throughout', 'E'),
  s('major', POP, 'I V vi IV', 'With or Without You', 'The Edge', 'U2', 'Throughout', 'D'),
  s('major', POP, 'I vi IV V', 'Every Breath You Take', 'Andy Summers', 'The Police', 'Verse', 'A', 'The chords have an added 9th.', { low: true }),
  s('major', POP, 'I vi V IV', 'Purple Rain', 'Prince', '', 'Verse', 'B♭'),
  s('major', BLUES, 'I7 IV7 I7 V7 I7', 'Johnny B. Goode', 'Chuck Berry', '', 'Throughout', 'B♭', 'A 12-bar blues: V7 in bars 9 and 10.', { called: 'B♭' }),
  s('major', BLUES, 'I7 IV7 I7 V7 IV7 I7', 'Pride and Joy', 'Stevie Ray Vaughan', '', 'Throughout', 'E', FORM, { low: true, called: 'E' }),
  s('major', BLUES, 'I V IV I V I V', 'Key to the Highway', 'Eric Clapton', 'Derek and the Dominos', 'Throughout', 'A', '', { called: 'A' }),
  { mode: 'major', genre: JAZZ, nums: 'ii V I' }, { mode: 'major', genre: JAZZ, nums: 'ii7 V7 Imaj7' },
  s('major', JAZZ, 'Imaj7 vi7 ii7 V7', 'Breezin’', 'George Benson', '', 'Theme', 'D', 'V is played suspended.'),
  s('major', PROG, 'I IV V', 'Always with Me, Always with You', 'Joe Satriani', '', 'Opening', 'B', 'V is played suspended. Its middle part keeps the home and turns minor: i–iv–V.'),
  s('major', PROG, 'I IV I vi II V', 'The Spirit Carries On', 'John Petrucci', 'Dream Theater', 'Verse', 'D', 'The bass walks between the chords.', { loose: true }),
  s('major', CLASSICAL, 'I V vi iii IV I IV V', 'Canon in D', 'Johann Pachelbel', '', 'Throughout', 'D'),
  s('minor', HARD, 'i ♭VII ♭VI', 'Stairway to Heaven', 'Jimmy Page', 'Led Zeppelin', 'Solo', 'A'),
  s('minor', HARD, 'i ♭VII ♭VI V', 'Sultans of Swing', 'Mark Knopfler', 'Dire Straits', 'Verse', 'D'),
  s('minor', HARD, 'i ♭VI ♭VII i', 'Ain’t Talkin’ ’bout Love', 'Eddie Van Halen', 'Van Halen', 'Main riff', 'A', '♭VI only passes: the song is mostly i and ♭VII.', { low: true }),
  s('minor', HARD, 'i ♭VI i ♭VII ♭VI', 'Crazy on You', 'Nancy Wilson', 'Heart', 'Chorus', 'A'),
  s('minor', METAL, 'i ♭VII ♭VI', 'Nothing Else Matters', 'James Hetfield', 'Metallica', 'Verse', 'E'),
  s('minor', METAL, 'i ♭VII ♭III ♭VII', 'Paranoid', 'Tony Iommi', 'Black Sabbath', 'Verse', 'E', POWER),
  s('minor', METAL, 'i ♭VI ♭VII i', 'Hallowed Be Thy Name', 'Dave Murray and Adrian Smith', 'Iron Maiden', 'Much of the song', 'E'),
  s('minor', METAL, 'i ♭III ♭VII ♭VI', 'Cemetery Gates', 'Dimebag Darrell', 'Pantera', 'Opening and verse', 'F♯'),
  s('minor', METAL, 'i ♭VII IVsus4 ♭II ♭III', 'A Tout le Monde', 'Marty Friedman', 'Megadeth', 'Opening', 'F♯', '', { low: true, loose: true }),
  s('minor', NINETIES, 'i iv ♭III ♭VI', 'Smells Like Teen Spirit', 'Kurt Cobain', 'Nirvana', 'Verse and chorus', 'F', POWER),
  s('minor', PSY, 'i ♭VII ♭VI iv i', 'Comfortably Numb', 'David Gilmour', 'Pink Floyd', 'Verse and last solo', 'B', 'The bass steps down between ♭VI and iv.', { loose: true }),
  s('minor', PSY, 'i7 IV7', 'Oye Como Va', 'Carlos Santana', '', 'Throughout', 'A', '', { called: 'A minor (Dorian)' }),
  s('minor', BLUES, 'i7 iv7 i7 ♭VImaj7 V7 i7', 'The Thrill Is Gone', 'B.B. King', '', 'Throughout', 'B'),
  s('minor', BLUES, 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i', 'Still Got the Blues', 'Gary Moore', '', 'Opening', 'A', '♭VII7 is played suspended.', { loose: true }),
  s('minor', BLUES, 'i ♭VI ♭III', 'Slow Dancing in a Burning Room', 'John Mayer', '', 'Opening', 'C♯'),
  s('minor', JAZZ, 'i iv V7 i', 'Minor Swing', 'Django Reinhardt', '', 'Main part', 'A'),
  s('minor', JAZZ, 'iiø7 V7 i', 'Blue Bossa', 'A jazz standard', '', 'Bars 5 to 7', 'C'),
  s('minor', JAZZ, 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i', 'Autumn Leaves', 'A jazz standard', '', 'Opening', 'G', '', { often: true }),
];
/** its original key, and what to call it */
export const keyOfSong = (x: Song): KeyId & { called: string } => { const k: KeyId = { tonic: x.tonic!, kind: x.mode === 'minor' ? 'm' : '' }; return { ...k, called: x.called ?? calledKey(k) }; };
export const progressionOf = (x: Song): Progression => PROGRESSIONS.find(p => p.mode === x.mode && p.nums === x.nums)!;
/** songs that make the very move from one chord to the other, side by side in them, in the home key (F265): the same roots and the same
 *  notes, no 7th more or less. Not where the players leave out or change what the move is about: power chords, a chord played as a sus, one that only passes */
export function songsWith(a: Heard, b: Heard, key: Parameters<typeof modeOf>[0] & { tonic: string }, lv: Level): Song[] {
  const same = (x: Heard, y: Heard) => pcOf(x.root) === pcOf(y.root) && x.notes.length === y.notes.length && x.notes.every(n => y.notes.some(m => pcOf(m) === pcOf(n)));
  return SONGS.filter(s => s.title && s.mode === modeOf(key) && s.note !== POWER && !s.loose && !/\bsus|only passes/.test(s.note ?? '') && upTo(lv)(progressionOf(s))
    && chordsOf(s, key.tonic).some((c, i, cs) => !!cs[i + 1] && same(c, a) && same(cs[i + 1], b)));
}
/** "As in Hey Joe (Jimi Hendrix) and Creep (Jonny Greenwood)": two at most, in the list's order; '' for none */
export const songsSaid = (xs: Song[]) => (xs.length ? `As in ${xs.slice(0, 2).map(s => `${s.title} (${/^A jazz standard/.test(s.by!) ? 'a jazz standard' : s.by})`).join(' and ')}.` : '');
/** a home's songs by genre, at a level: a song comes with the level its progression comes with */
export function songSet(mode: Mode, lv: Level): { genre: string; songs: Song[] }[] {
  // (ii–V–I in triads is Beginner's; from Intermediate it is in 7ths, as jazz plays it)
  const all = SONGS.filter(x => x.mode === mode && upTo(lv)(progressionOf(x)) && !(x.nums === 'ii V I' && lv !== 'beginner'));
  return [...new Set(all.map(x => x.genre))].map(genre => ({ genre, songs: all.filter(x => x.genre === genre) }));
}

fixed({ SONGS });
