// The chords a key makes of its own notes: 3rds stacked on each degree, triads and 7ths. Worked out from the scale, so a key, a mode or a scale has them without a
// table. Pure: no DOM.
import { mod } from '../core/cd';
import { chordOf, isNamed } from './chordText';
import { spellUp } from './note';
import type { Quality } from './numerals';
import { scaleOf, type Key } from './scales';

/** a chord on a degree: how many letters and half steps above home its root lies */
export interface OnDegree<Q extends string> { step: number; at: number; root: string; q: Q }
/** the chord type of these half steps, by its symbol */
const symOf = (fs: number[]) => isNamed(fs) ?? (() => { throw new Error(`no chord type: ${fs}`); })();
function stacked(key: Key, size: 3 | 4, scale = scaleOf(key)): OnDegree<string>[] {
  return scale.map((at, step) => ({ step, at, root: spellUp(key.tonic, step, at), q: symOf([0, 2, 4, 6].slice(0, size).map(k => mod(scale[(step + k) % 7] - at, 12))) }));
}
/** a minor key's dominant takes the raised 7th; the chord is put after the key's own v */
const withRaised = <Q extends string>(key: Key, own: OnDegree<Q>[], dominant: Q): OnDegree<Q>[] => key.kind !== 'm' || key.mode ? own
  : own.flatMap(c => (c.at === 7 ? [c, { ...c, q: dominant }] : [c]));
/** the seven triads on a key's (or a mode's) own seven notes */
export const ownTriads = (key: Key) => stacked(key, 3) as OnDegree<Quality>[];
/** the key's own triads, a minor key's major V too */
export const keyChords = (key: Key) => withRaised<Quality>(key, ownTriads(key), '');
/** the seven 7th chords on its own notes */
export const ownSevenths = (key: Key) => stacked(key, 4);
/** the key's own 7th chords; a minor key's V7 and the diminished 7th on its raised 7th too */
export const keySevenths = (key: Key) => [...withRaised(key, ownSevenths(key), '7'), ...(key.kind === 'm' && !key.mode ? [{ step: 6, at: 11, root: spellUp(key.tonic, 6, 11), q: '°7' }] : [])];
/** a chord's name on a degree */
export const nameOn = (c: OnDegree<string>) => chordOf(c.root + c.q)!.name;
