// Any chord in the Blues view (F213): what is said of the chord in the Chord box, and of the way from it to the one in "To". Read in
// the blues, never in the minor key whose map it is drawn on: A7 in a blues in A is I7, home, and no dominant of D. Only what the blues' own
// lists name is given a name (bluesMoves.ts, bluesContext.ts); of anything else its notes, and how the root goes.
import { isDominant } from '../models/facts';
import { bluesMoves } from './bluesMoves';
import { chordInBlues } from './bluesContext';
import { rootLine } from './chordBuild';
import { atLeast, triadQ, type Level } from './chordRead';
import { has, chordOf, type TypedChord } from '../models/chordText';
import { changeLine } from './hear';
import { info } from './info';
import type { PlayEvents } from './progRow';
import { H } from './svg';
import { blues } from './theory';
import { pcOf, pretty } from '../models/note';
import { numeralFor, shownNumeral } from '../models/numerals';
import type { Key } from '../models/scales';
import { guideTones, notesSection, tritones, wayNotes } from './wayPanel';

const keyOn = (root: string): Key => ({ tonic: root, kind: 'm' });
const same = (a: { root: string; notes: string[] }, b: { root: string; notes: string[] }) => pcOf(a.root) === pcOf(b.root) && a.notes.length === b.notes.length && a.notes.every(n => b.notes.some(m => pcOf(m) === pcOf(n)));
const isName = (n: string, c: TypedChord) => { const x = chordOf(n); return !!x && same(x, c); };
/** a capital first, but not on a numeral: "ii–V home" */
const cap = (t: string) => (/^[iv]+(?![a-z])/.test(t) ? t : t[0].toUpperCase() + t.slice(1));
const dom7 = (c: TypedChord) => isDominant(c);
/** bars as a player says them: 1–4, 7, 8 and 11 */
export function barsSaid(bars: number[]): string {
  const runs: number[][] = []; for (const b of bars) { const r = runs[runs.length - 1]; if (r && b === r[r.length - 1] + 1) r.push(b); else runs.push([b]); }
  const xs = runs.flatMap(r => (r.length > 2 ? [`${r[0]}–${r[r.length - 1]}`] : r.map(String)));
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '';
}
/** its numeral from the blues' root, against the major scale as everywhere; '' where it has none */
export function numeralInBlues(root: string, c: TypedChord): string {
  if (c.unnamed) return '';
  const q = triadQ(c), sym = c.type?.sym;
  // (counted as its panel counts a triad: VI7 in the turnaround, where a minor key would have no VI)
  if ((q === '' || q === 'm') && sym !== undefined && !/^m[Mm]aj/.test(sym)) return chordInBlues(root, c.root, q, c.notes).numeral + sym.replace(/^m(?!aj)/, '');
  return shownNumeral(numeralFor(keyOn(root), c), keyOn(root));
}

/** what the chord is in the blues, in a line; '' where there is nothing sure to say */
export function roleInBlues(root: string, c: TypedChord, lv: Level): string {
  const b = blues(root), i = b.chords.findIndex(x => pcOf(x.root) === pcOf(c.root)), three = b.chords[i];
  if (three) {
    if (isName(three.name, c)) return `${three.numeral} of the 12 bars: bar${b.form.filter(x => x === three).length > 1 ? 's' : ''} ${barsSaid(b.form.flatMap((x, k) => (x === three ? [k + 1] : [])))}.`;
    const q = triadQ(c);
    if (dom7(c) && c.notes.length > 4 && !c.bass) return `${three.name}, the ${three.numeral}, with ${c.notes.length > 5 ? 'more notes' : 'one more note'} on top.`;
    if (q === '' && c.notes.length === 3) return `${three.name}, the ${three.numeral}, without its ♭7.`;
  }
  // (the rest is in terms that come with the next level)
  if (lv === 'beginner') return '';
  // (the substitutes: exactly the chord the blues' own list has)
  const sub = bluesMoves(root).subs.find(s => isName(s.src.name, c)); if (sub) return `${cap(sub.term)}. ${sub.why}`;
  const q = triadQ(c), sym = c.type?.sym ?? '', plain = q !== null && (c.notes.length === 3 || sym === '7' || sym === 'm7');
  if (!plain) return '';
  const role = chordInBlues(root, c.root, q as '' | 'm', c.notes).role;
  // (a role told of the 7th chord is the 7th chord's and its triad's; one told of a plain triad is the triad's alone)
  return c.notes.length === 3 || /^As |, as i7|, as iv7/.test(role) ? role : '';
}

const phead = (title: string, sub: string) => H('div', { class: 'phead' }, H('h2', {}, title, H('span', { class: 'sub' }, sub)));
/** the panel of a chord in the Chord box or in "To", in the blues on `root` */
export function renderBluesChord(box: HTMLElement, root: string, c: TypedChord, lv: Level) {
  const num = numeralInBlues(root, c), role = roleInBlues(root, c, lv), q = triadQ(c), tones = chordInBlues(root, c.root, q === 'm' ? 'm' : '', c.notes).tones, listed = (xs: typeof tones) => xs.map(x => x.name).join(' ');
  box.replaceChildren(phead(c.name, c.unnamed ? '' : c.type?.name ?? ''));
  if (num) box.append(H('p', { class: 'pkey' }, `${num} in a blues in ${root} `, info('bluesChords')));
  box.append(H('p', { class: 'pnotes' }, ...tones.flatMap((x, i) => [...(i ? [' · '] : []), H('b', {}, pretty(x.name)), ` ${c.formula[i] ?? ''}`])));
  if (role) box.append(H('p', { class: 'prole' }, role));
  if (!atLeast(lv, 'intermediate')) return;
  const share = (xs: typeof tones, s: string) => H('p', {}, `In the ${root} ${s} pentatonic: `, xs.length ? H('b', {}, listed(xs)) : 'none', xs.length === tones.length ? ' (all of them)' : xs.length ? ` (${xs.length} of ${tones.length})` : '');
  box.append(H('section', { class: 'psec' }, H('h3', {}, 'From the blues’ root', info('bluesChords')), H('p', { class: 'pnotes' }, ...tones.flatMap((x, i) => [...(i ? [' · '] : []), H('b', {}, pretty(x.name)), ` ${x.interval}`]))),
    H('section', { class: 'psec' }, H('h3', {}, 'Its notes in the lead', info('pentatonic')), share(tones.filter(x => x.minor), 'minor'), share(tones.filter(x => x.major), 'major')));
}

/** what the blues calls the move from one chord to the other; '' and '': it has no name for it */
export function bluesWay(root: string, a: TypedChord, b: TypedChord, lv: Level): { nums: string; head: string; why: string } {
  const { moves, subs } = bluesMoves(root), m = moves.find(x => isName(x.from.name, a) && isName(x.to.name, b)), beginner = lv === 'beginner';
  if (m) return { nums: `${m.from.numeral} → ${m.to.numeral}`, head: cap(beginner ? m.plain.term : m.term), why: beginner ? m.plain.why : m.why };
  const s = beginner ? undefined : subs.find(x => isName(x.src.name, a) && isName(x.next.name, b));
  if (s) return { nums: `${numeralInBlues(root, a)} → ${s.next.numeral}`, head: cap(s.term), why: s.why };
  const x = beginner ? '' : numeralInBlues(root, a), y = beginner ? '' : numeralInBlues(root, b);
  return { nums: x && y ? `${x} → ${y}` : '', head: rootLine(a, b, keyOn(root), lv).replace(/^.* · /, ''), why: '' };
}
export function renderBluesWay(box: HTMLElement, root: string, a: TypedChord, b: TypedChord, lv: Level, take?: PlayEvents['take']) {
  const w = bluesWay(root, a, b, lv), m = wayNotes(a, b), title = H('h2', { class: 'phalf way-head' }, [w.nums, w.head].filter(Boolean).join(' · '));
  box.replaceChildren(take ? changeLine(title, [a, b], take) : title);
  if (w.why) box.append(H('p', { class: 'plain' }, w.why));
  box.append(notesSection(a, b, m, keyOn(root), lv, pretty));
  if (!atLeast(lv, 'advanced') || a.unnamed || b.unnamed) return;
  const tt = tritones(a, m), g = guideTones(a, b);
  if (tt.length) box.append(H('section', { class: 'psec' }, H('h3', {}, tt.length > 1 ? 'The tritones' : 'The tritone', info('tritone')), ...tt.map(t => H('p', { class: 'plain' }, t))));
  if (g.length) box.append(H('section', { class: 'psec' }, H('h3', {}, 'Guide tones'), H('p', { class: 'about' }, `The 3rd and 7th of ${a.name}, the notes that say what chord it is.`), ...g.map(t => H('p', { class: 'way-row' }, t))));
}
export { inThree } from './bluesContext';
