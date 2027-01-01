// The 12-bar blues in its usual forms (BLUES-6, F213): each bar's chords by numeral, in any root. The first is the form the
// Blues view draws; the others are the changes players make to it, a convention of practice. Pure.
import { fixed } from '../models/fixed';
import type { Level } from './chordRead';
import { chordOf, type TypedChord } from '../models/chordText';
import { formNumerals } from '../models/blues';
import { isOdd, plainName } from '../models/note';
import { chordsOf } from './progressions';

export interface BluesForm { id: string; name: string; level: Level; about: string; /** twelve bars, two chords in one a half bar each */ bars: string[]; /** songs in it (F142; songs.ts) */ songs?: string }
export const FORMS: BluesForm[] = [
  { id: 'basic', name: '12-bar blues', level: 'beginner', about: '', bars: formNumerals(),
    songs: 'Johnny B. Goode (Chuck Berry) and Pride and Joy (Stevie Ray Vaughan) are 12-bar blues; Johnny B. Goode stays on V for bars 9 and 10.' },
  { id: 'quick', name: 'Quick change', level: 'beginner', about: 'IV7 comes in bar 2 already, for one bar, and then goes back home.', bars: 'I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7'.split(' ') },
  { id: 'minor', name: 'Minor blues', level: 'intermediate', about: 'Home and the 4 chord are minor. In bars 9 and 10, ♭VI7 falls a half step to V7.', bars: 'i7 i7 i7 i7 iv7 iv7 i7 i7 ♭VI7 V7 i7 V7'.split(' '), songs: 'The Thrill Is Gone (B.B. King) is a minor blues, with ♭VImaj7 in place of ♭VI7.' },
  { id: 'jazz', name: 'Jazz blues', level: 'intermediate', about: 'VI7 in bar 8 leads to a ii–V in place of V–IV, and the last two bars turn round, two chords to a bar.', bars: ['I7', 'IV7', 'I7', 'I7', 'IV7', '♯iv°7', 'I7', 'VI7', 'ii7', 'V7', 'I7 VI7', 'ii7 V7'] },
];
/** a chord by the name the Blues gives it everywhere: no root on B♯ or E♯ (the ♯iv°7 of a blues in F♯ is C°7, as in the list of substitutes: V2M12) */
const plain = (c: TypedChord) => isOdd(c.root) ? chordOf(plainName(c.root) + c.name.slice(c.root.length)) ?? c : c;
/** its chords as they are played, each with how much of a bar it has */
export const formChords = (f: BluesForm, root: string): { c: TypedChord; part: number; bar: number }[] =>
  f.bars.flatMap((b, bar) => { const cs = chordsOf({ nums: b }, root).map(plain); return cs.map(c => ({ c, part: 1 / cs.length, bar })); });

fixed({ FORMS });
