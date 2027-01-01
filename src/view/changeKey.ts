// Changing key (COMP-3): what two keys share, and a way from one to the other a player would use. Pure: no DOM.
// The standard ways, in order: a pivot chord, one that is in both keys and leads to the new key's dominant (its ii, iv,
// IV, ♭VI or vi); else a chord borrowed in one of the two (iv, ♭VI, ii° of the new key's other mode; iv, ♭VI, ♭III, ♭VII,
// i of the old one's); else the new key's ♭II; and always the new dominant straight away. What follows the pivot is a
// cadence in the new key, its own V7 and home.
import { keyNotes, type Key } from '../models/scales';
import type { Level } from './chordRead';
import { ownTriads } from '../models/keyChords';
import { numeralOf, shownNumeral } from '../models/numerals';
import { chordAt } from './progressions';
import type { TypedChord } from '../models/chordText';
import { pcOf, pretty, spellUp, halfStepsUp } from '../models/note';

export interface KeyId { tonic: string; kind: '' | 'm' }
export const calledKey = (k: KeyId) => `${k.tonic} ${k.kind ? 'minor' : 'major'}`;
/** a key's own major and minor triads, as the models stack them on its scale: numerals counted from the same home, whatever the key's name */
const triadsOf = (kind: '' | 'm') => ownTriads({ tonic: 'C', kind }).filter(c => c.q === '' || c.q === 'm').map(c => ({ ...c, num: shownNumeral(numeralOf({ tonic: 'C', kind }, c.root, c.q), { tonic: 'C', kind }) }));
const OWN = { '': triadsOf('').map(c => c.num), m: triadsOf('m').map(c => c.num) };
/** the chords it borrows on the way: a major key all of its parallel minor's, a minor key the major IV */
const LENT: Record<'' | 'm', string[]> = { '': OWN.m, m: ['IV'] };
/** the roles a chord can take on the way to the new dominant, the strongest first */
const ROLES: Record<'' | 'm', string[]> = { '': ['ii', 'IV', 'vi'], m: ['iv', '♭VI'] };
const LENT_ROLES: Record<'' | 'm', string[]> = { '': ['iv', '♭VI'], m: ['♭II'] };
const same = (a: TypedChord, b: TypedChord) => pcOf(a.root) === pcOf(b.root) && a.name.slice(a.root.length) === b.name.slice(b.root.length);
const find = (nums: string[], k: KeyId, c: TypedChord) => nums.find(n => same(chordAt(k.tonic, n), c));
/** a key's seven notes, spelled */
export const notesOf = (k: KeyId) => keyNotes(k);

/** the notes that come in and go out, by pitch, each as its key spells it */
export function noteChange(from: KeyId, to: KeyId): { out: string[]; in: string[] } {
  const a = notesOf(from), b = notesOf(to), has = (l: string[], n: string) => l.some(x => pcOf(x) === pcOf(n));
  return { out: a.filter(n => !has(b, n)), in: b.filter(n => !has(a, n)) };
}
export interface Shared { chord: TypedChord; from: string; to: string }
/** the major and minor triads both keys hold, each with its numeral in either */
export function sharedChords(from: KeyId, to: KeyId): Shared[] {
  return OWN[from.kind].flatMap(n => { const c = chordAt(from.tonic, n), m = find(OWN[to.kind], to, c); return m ? [{ chord: c, from: n, to: m }] : []; });
}
export interface Route { chords: TypedChord[]; nums: string[]; kind: 'pivot' | 'borrowed' | 'dominant'; name: string; about: string; plain: string }
/** ways from one key to another, the first the one to try first; at Beginner, no borrowed chord */
export function routes(from: KeyId, to: KeyId, lv: Level): Route[] {
  const home = chordAt(from.tonic, from.kind ? 'i' : 'I'), v7 = chordAt(to.tonic, 'V7'), end = chordAt(to.tonic, to.kind ? 'i' : 'I');
  const nk = calledKey(to), ok = calledKey(from), out: Route[] = [], n0 = from.kind ? 'i' : 'I', n1 = to.kind ? 'i' : 'I';
  const put = (mid: TypedChord[], nums: string[], kind: Route['kind'], name: string, about: string, plain: string) => out.push({ chords: [home, ...mid, v7, end], nums: [n0, ...nums, 'V7', n1], kind, name, about, plain });
  const own = OWN[from.kind], lent = LENT[from.kind];
  const seek = (theirs: string[], mine: string[]) => theirs.flatMap(t => { const c = chordAt(to.tonic, t), m = find(mine, from, c); return m && !same(c, home) && !same(c, end) ? [{ t, m, c: chordAt(from.tonic, m) }] : []; })[0];
  // (named as the old key spells it; and as the new one does where that differs)
  const also = (c: TypedChord, t: string) => { const w = chordAt(to.tonic, t).name; return w === c.name ? '' : `, written ${w} there`; };
  // (the new leading tone, named where the two spellings show the half step: D♯ to E, not D to D♯)
  const lt = `${v7.name} is the new key’s dominant: its ${v7.notes[1][0] === end.root[0] ? '3rd rises a half step' : `leading tone, ${v7.notes[1]}, rises`} to ${end.root}.`;
  const p = seek(ROLES[to.kind], own);
  if (p) put([p.c], [`${p.m} = ${p.t}`], 'pivot', `Through ${p.c.name}, in both keys`, `${p.c.name} is ${p.m} in ${ok} and ${p.t} in ${nk}${also(p.c, p.t)}: the pivot chord. ${v7.name} then makes the new home.`, `${v7.name} is the tension chord of ${end.name}.`);
  else if (lv !== 'beginner') {
    const a = seek(LENT_ROLES[to.kind].filter(x => x !== '♭II'), own), b = a ?? seek(ROLES[to.kind], lent), c = b ?? seek(['♭II'], own);
    if (c) { const old = c === b && c !== a, nn = c.c.name;      // (borrowed in the old key, or in the new one)
      put([c.c], [`${c.m} = ${c.t}`], 'borrowed', c.t === '♭II' ? `Through ${nn}, a half step above the new home` : `Through ${nn}, a borrowed chord`,
        `${c.m === 'i' ? `${nn} is ${ok}’s home chord turned minor, and ${c.t} in ${nk}` : c.m === c.t ? `${nn} is ${c.m} in both, borrowed in ${old ? ok : nk}`
          : `${nn} is ${c.m} in ${ok}${old ? ', borrowed,' : ''} and ${c.t} in ${nk}${old || c.t === '♭II' ? '' : ', borrowed'}`}${also(c.c, c.t)}. ${v7.name} then makes the new home.`, ''); }
  }
  // the new dominant, straight away: home's own root under it where home is the new key's V (C → C7 → F)
  const asV = pcOf(home.root) === pcOf(v7.root), role = find([...OWN[to.kind], ...(to.kind ? [] : ['i'])], to, home);
  put([], [], 'dominant', asV ? `${home.name} turns into ${v7.name}` : `Straight to ${v7.name}`,
    halfStepsUp(to.tonic, from.tonic) === 0 ? `${v7.name} is the dominant of ${home.name} and of ${end.name}: one home, major or minor.`
      : asV ? (from.kind ? `${home.name}’s root is ${nk}’s 5th: with a major 3rd and a ♭7 it is the new dominant.` : `Add the ♭7, ${v7.notes[3]}, and home is ${nk}’s dominant.`)
        : `${role ? `${home.name} is ${role} in ${nk} already. ` : ''}${lt}`,
    `${v7.name} is the tension chord of ${end.name}.`);
  return out;
}
/** the degrees whose chords are the homes of the closely related keys, the nearest first */
const NEAR = { '': [6, 5, 4, 3, 2], m: [3, 5, 4, 7, 6] };
/** the closely related keys, each the key of a chord of this one: the relative, and the keys a 5th up and down with theirs (one note's difference at most) */
export function nearKeys(k: KeyId): KeyId[] {
  return NEAR[k.kind].flatMap(d => triadsOf(k.kind).filter(c => c.step + 1 === d)).map(c => ({ tonic: pretty(spellUp(k.tonic, c.step, c.at)), kind: c.q as '' | 'm' }));
}
export const idOf = (key: Key): KeyId => ({ tonic: key.tonic, kind: key.kind });
