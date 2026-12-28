// The Key tab's songs (F142): progressions a player knows by ear, by genre, each with the guitarist it is known by. Titles
// and names only; the chords are the song's main ones, checked against published sources (2026-12-27), without the voicings
// of the record. Each song's progression is a row of the library (progressions.ts), shown in the home key. Pure: no DOM.
import type { Level } from './chordRead';
import { PROGRESSIONS, upTo, type Mode, type Progression } from './progressions';

export interface Song { mode: 'major' | 'minor'; genre: string; nums: string;
  /** none: the progression stands by its own name */
  title?: string; by?: string; band?: string;
  /** the part of the song, and the key it is in: "Verse, in D minor" */
  where?: string; note?: string }
const s = (mode: Song['mode'], genre: string, nums: string, title: string, by: string, band: string, where: string, note = ''): Song => ({ mode, genre, nums, title, by, band, where, note });
const HARD = 'Classic and hard rock', METAL = 'Heavy metal', NINETIES = 'Grunge and the 90s', PSY = 'Psychedelic rock', POP = 'Pop', BLUES = 'Blues and rock ’n’ roll', JAZZ = 'Jazz', PROG = 'Instrumental and progressive', CLASSICAL = 'Classical';
const POWER = 'Played in power chords, which have no 3rd: the key says which are minor.', FORM = 'A 12-bar blues, with small changes of its own.';
/** in the order they are shown: the genres, and the songs in each; a choice, not a ranking */
export const SONGS: Song[] = [
  s('major', HARD, 'I ♭VII IV I', 'Sweet Child o’ Mine', 'Slash', 'Guns N’ Roses', 'Verse, played in D, sounding in D♭'),
  s('major', HARD, 'I IV V', 'You Shook Me All Night Long', 'Angus and Malcolm Young', 'AC/DC', 'Verse, in G major'),
  s('major', HARD, 'I IV V', 'I Love Rock ’n’ Roll', 'Joan Jett', 'The Blackhearts', 'Chorus, in E major'),
  s('major', HARD, 'I ♭VI ♭VII I', 'Crazy Little Thing Called Love', 'Brian May', 'Queen', 'Chorus, in D major'),
  s('major', METAL, 'I V IV I', 'Crazy Train', 'Randy Rhoads', 'Ozzy Osbourne', 'Verse, in A major', 'The riff before it is in F♯ minor, its relative minor.'),
  s('major', NINETIES, 'I IV', 'Black', 'Mike McCready and Stone Gossard', 'Pearl Jam', 'Verse, in E major'),
  s('major', NINETIES, 'I III IV iv', 'Creep', 'Jonny Greenwood', 'Radiohead', 'Throughout, in G major'),
  s('major', PSY, '♭VI ♭III ♭VII IV I', 'Hey Joe', 'Jimi Hendrix', '', 'Throughout, played in E, sounding in E♭'),
  s('major', POP, 'I V vi IV', 'With or Without You', 'The Edge', 'U2', 'Throughout, in D major'),
  s('major', POP, 'I vi IV V', 'Every Breath You Take', 'Andy Summers', 'The Police', 'Verse, played in A, sounding in A♭', 'The chords have an added 9th.'),
  s('major', POP, 'I vi V IV', 'Purple Rain', 'Prince', '', 'Verse, in B♭ major'),
  s('major', BLUES, 'I7 IV7 I7 V7 IV7 I7', 'Johnny B. Goode', 'Chuck Berry', '', 'Throughout, in B♭', FORM),
  s('major', BLUES, 'I7 IV7 I7 V7 IV7 I7', 'Pride and Joy', 'Stevie Ray Vaughan', '', 'Throughout, played in E, sounding in E♭', FORM),
  s('major', BLUES, 'I V IV I V I V', 'Key to the Highway', 'Eric Clapton', 'Derek and the Dominos', 'Throughout, in A'),
  { mode: 'major', genre: JAZZ, nums: 'ii V I' }, { mode: 'major', genre: JAZZ, nums: 'ii7 V7 Imaj7' },
  s('major', JAZZ, 'Imaj7 vi7 ii7 V7', 'Breezin’', 'George Benson', '', 'Theme, in D major', 'V is played suspended.'),
  s('major', PROG, 'I IV V', 'Always with Me, Always with You', 'Joe Satriani', '', 'Opening, in B major', 'Its middle part keeps the home and turns minor: i–iv–V.'),
  s('major', PROG, 'I IV I vi II V', 'The Spirit Carries On', 'John Petrucci', 'Dream Theater', 'Verse, in D major'),
  s('major', CLASSICAL, 'I V vi iii IV I IV V', 'Canon in D', 'Johann Pachelbel', '', 'Throughout, in D major'),
  s('minor', HARD, 'i ♭VII ♭VI', 'Stairway to Heaven', 'Jimmy Page', 'Led Zeppelin', 'Solo, in A minor'),
  s('minor', HARD, 'i ♭VII ♭VI V', 'Sultans of Swing', 'Mark Knopfler', 'Dire Straits', 'Verse, in D minor'),
  s('minor', HARD, 'i ♭VI ♭VII i', 'Ain’t Talkin’ ’bout Love', 'Eddie Van Halen', 'Van Halen', 'Main riff, played in A minor, sounding in A♭ minor', '♭VI only passes: the song is mostly i and ♭VII.'),
  s('minor', HARD, 'i ♭VI i ♭VII ♭VI', 'Crazy on You', 'Nancy Wilson', 'Heart', 'Chorus, in A minor'),
  s('minor', METAL, 'i ♭VII ♭VI', 'Nothing Else Matters', 'Kirk Hammett and James Hetfield', 'Metallica', 'Verse, in E minor'),
  s('minor', METAL, 'i ♭VII ♭III i', 'Paranoid', 'Tony Iommi', 'Black Sabbath', 'Verse, in E minor', POWER),
  s('minor', METAL, 'i ♭VI ♭VII i', 'Hallowed Be Thy Name', 'Dave Murray and Adrian Smith', 'Iron Maiden', 'Much of the song, in E minor'),
  s('minor', METAL, 'i ♭III ♭VII ♭VI', 'Cemetery Gates', 'Dimebag Darrell', 'Pantera', 'Opening and verse, in F♯ minor'),
  s('minor', METAL, 'i ♭III IV ♭II ♭III', 'A Tout le Monde', 'Marty Friedman', 'Megadeth', 'Opening, in F♯ minor', 'IV is played as a sus4.'),
  s('minor', NINETIES, 'i iv ♭III ♭VI', 'Smells Like Teen Spirit', 'Kurt Cobain', 'Nirvana', 'Verse and chorus, in F minor', POWER),
  s('minor', PSY, 'i ♭VII ♭VI iv i', 'Comfortably Numb', 'David Gilmour', 'Pink Floyd', 'Verse and last solo, in B minor'),
  s('minor', PSY, 'i ♭VII IV ♭VI ♭VII', 'White Room', 'Eric Clapton', 'Cream', 'Verse, in D minor'),
  s('minor', PSY, 'i7 IV7', 'Oye Como Va', 'Carlos Santana', '', 'Throughout, in A Dorian'),
  s('minor', BLUES, 'i7 iv7 i7 ♭VImaj7 V7 i7', 'The Thrill Is Gone', 'B.B. King', '', 'Throughout, in B minor'),
  s('minor', BLUES, 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i', 'Still Got the Blues', 'Gary Moore', '', 'Opening, in A minor'),
  s('minor', BLUES, 'i ♭VI ♭III', 'Slow Dancing in a Burning Room', 'John Mayer', '', 'Opening, in C♯ minor'),
  s('minor', JAZZ, 'i iv V7 i', 'Minor Swing', 'Django Reinhardt', '', 'Main part, in A minor'),
  s('minor', JAZZ, 'iiø7 V7 i', 'Blue Bossa', 'A jazz standard', '', 'Bars 5 to 7, in C minor'),
  s('minor', JAZZ, 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 iiø7 V7 i', 'Autumn Leaves', 'A jazz standard', '', 'Opening, often in G minor'),
];
export const progressionOf = (x: Song): Progression => PROGRESSIONS.find(p => p.mode === x.mode && p.nums === x.nums)!;
/** a home's songs by genre, at a level: a song comes with the level its progression comes with */
export function songSet(mode: Mode, lv: Level): { genre: string; songs: Song[] }[] {
  // (ii–V–I in triads is Beginner's; from Intermediate it is in 7ths, as jazz plays it)
  const all = SONGS.filter(x => x.mode === mode && upTo(lv)(progressionOf(x)) && !(x.nums === 'ii V I' && lv !== 'beginner'));
  return [...new Set(all.map(x => x.genre))].map(genre => ({ genre, songs: all.filter(x => x.genre === genre) }));
}
