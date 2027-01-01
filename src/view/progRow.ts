// A progression or a cadence as the panels show it: its name or numerals, its styles, its chords in the key, and a play
// button (COMP-2). The chord at hand is marked; while it plays, the chord sounding is lit here and drawn on the map and
// the neck. One look wherever it stands: the chord's view, the key's view.
import { calledKey, type KeyId } from './changeKey';
import { keyOfSong, type Song } from './songs';
import { calledIn } from '../models/naming';
import type { Level } from './chordRead';
import type { TypedChord } from '../models/chordText';
import { playChords, stopPlaying } from './play';
import { chordsOf, numerals, titleOf, type Style } from './progressions';
import { ADD_HEAD, ADD_LINES, H, S } from './svg';
import { pcOf } from '../models/note';
import type { Key } from '../models/scales';

export interface PlayEvents {
  /** the chord sounding, for the map and the neck; null when it stops */
  sound?(c: TypedChord | null): void;
  /** a chord gone to (a double click, or Go) */
  pick?(c: TypedChord): void;
  /** a chord shown, and nothing picked (one click, F139): the move from the chord at hand or into it where the two stand side
   *  by side, else the chord alone; null: no longer */
  show?(c: TypedChord | null, dir?: 'in' | 'out'): void;
  /** its chords put in the Composer (DO-6) */
  take?(cs: TypedChord[]): void;
}
export const playIcon = (on: boolean) => { const g = S('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true' });
  g.append(on ? S('rect', { x: 3.5, y: 3.5, width: 9, height: 9, rx: 1.5, fill: 'currentColor' }) : S('path', { d: 'M4.5 2.8v10.4L13 8z', fill: 'currentColor' })); return g; };
/** a play button for chords, and the lit chip of each as it sounds */
export function playButton(label: string, chords: () => TypedChord[], chips: () => HTMLElement[], ev: PlayEvents, secs?: number[]) {
  const b = H('button', { type: 'button', class: 'playb' }, playIcon(false));
  const sync = (on: boolean) => { b.replaceChildren(playIcon(on)); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Stop' : `Play ${label}`; b.setAttribute('aria-label', b.title); if (!on) b.title += '. Heard voice by voice, not in the shapes on the neck'; };
  sync(false);
  b.addEventListener('click', e => {
    e.stopPropagation();
    if (b.getAttribute('aria-pressed') === 'true') { stopPlaying(); return; }
    const cs = chords();
    if (!cs.length) return;
    const ok = playChords(cs, i => { chips().forEach((x, k) => x.classList.toggle('sounding', k === i)); if (i === null) sync(false); ev.sound?.(i === null ? null : cs[i]); }, secs);
    sync(ok);
  });
  return b;
}
/** a small line drawing for a button, in the text's color */
/** the sign of a shape that takes another's place in the song */
export const SWAP_IN = 'M3 5.5h9.5M9.8 2.8l2.8 2.7-2.8 2.7M13 10.5H3.5M6.2 7.8 3.4 10.500l2.8 2.7';
export const drawn = (d: string, size = 16) => { const g = S('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': 'true' }); g.append(S('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
export const addIcon = (size = 17) => { const g = drawn(ADD_LINES, size); g.prepend(S('ellipse', { ...ADD_HEAD, fill: 'currentColor' })); return g; };
/** the button that carries it */
export function addButton(what: string, go: () => void, cls = '') {
  const b = H('button', { type: 'button', class: `takeb ${cls}`.trim(), title: `Add ${what} to the Composer`, 'aria-label': `Add ${what} to the Composer` }, addIcon());
  b.addEventListener('click', go);
  return b;
}
/** a chord named in a panel: a click shows it, a second click no longer, a double click goes there (F139) */
export function showChip(b: HTMLElement, c: TypedChord, name: string, ev: PlayEvents, dir?: 'in' | 'out') {
  b.classList.add('mv'); b.dataset.goes = c.name; b.setAttribute('aria-pressed', 'false'); b.title = `Click to show ${dir ? 'the move' : name} on the map and the neck; double-click to go to ${name}`;
  b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; ev.show?.(on ? c : null, dir); b.setAttribute('aria-pressed', String(on)); });
  b.addEventListener('dblclick', e => { e.preventDefault(); ev.pick?.(c); });
  return b;
}
export interface Shown { nums: string; name?: string; plain?: string; styles?: Style[]; about: string; loop?: true }
/** the chord at hand among a progression's, itself or its own 7th or triad */
export const holds = (x: { nums: string }, key: Key, c: { root: string; notes: string[] }) => chordsOf(x, key.tonic).some(k => sameChord(k, c));
export const sameChord = (k: { root: string; notes: string[] }, c: { root: string; notes: string[] }) => pcOf(k.root) === pcOf(c.root)
  && (k.notes.every(n => c.notes.some(m => pcOf(m) === pcOf(n))) || c.notes.every(n => k.notes.some(m => pcOf(m) === pcOf(n))));
export function progRow(x: Shown, key: Key, lv: Level, ev: PlayEvents, here?: { root: string; notes: string[] }) {
  const beginner = lv === 'beginner', cs = chordsOf(x, key.tonic), ns = numerals(x);
  const names = cs.map(c => beginner ? calledIn(c.name, key) : c.name);
  // (Beginner reads no numerals, not in a name either: decision 25)
  const name = beginner && /[IiVv]–/.test(x.name ?? '') ? undefined : x.name, title = (beginner && x.plain) || (name ?? (beginner ? names.join(' – ') : titleOf(x)));
  return chordsRow({ id: titleOf(x), title, styles: x.styles ?? [], about: beginner ? '' : x.about, chords: cs, names, under: beginner ? [] : ns, loop: x.loop }, ev, here);
}
/** a song's progression (F142): its title, who is known for it, the part, what makes it work, and its original key: a button
 *  that makes that key home, to play along (F265) */
export function songRow(s: Song, x: Shown, key: Key, lv: Level, ev: PlayEvents, home: (k: KeyId) => void) {
  const beginner = lv === 'beginner', cs = chordsOf(x, key.tonic), who = s.by + (s.band && s.band !== s.by ? `, ${s.band}` : '');
  const row = chordsRow({ id: titleOf(x), title: s.title!, styles: [who], about: `${s.part}.${beginner ? '' : [x.about, s.note].filter(Boolean).map(t => ` ${t}`).join('')}`, chords: cs, names: cs.map(c => beginner ? calledIn(c.name, key) : c.name), under: beginner ? [] : numerals(x), loop: x.loop }, ev);
  const own = keyOfSong(s), here = pcOf(own.tonic) === pcOf(key.tonic), low = s.low ? [H('small', {}, 'On the record it sounds a half step lower.')] : [];
  const b = H('button', { type: 'button', class: 'okey', title: `Make ${calledKey(own)} home: the song in ${s.often ? 'its usual' : 'its original'} key` }, `${s.often ? 'Usual' : 'Original'} key: `, H('b', {}, own.called)); b.addEventListener('click', () => home(own));
  row.querySelector('.ptxt')!.append(H('p', { class: 'skey' }, here ? H('span', {}, `In its ${s.often ? 'usual' : 'original'} key`) : b, ...low));
  return row;
}
/** chords in a row, to hear and to pick: a progression, a cadence, the way to another key */
export function chordsRow(r: { id: string; title: string; styles?: string[]; about: string; chords: TypedChord[]; names: string[]; under: string[]; loop?: boolean }, ev: PlayEvents, here?: { root: string; notes: string[] }) {
  const { chords: cs, names, title } = r;
  // (the chord at hand shows nothing new: a click on it takes back what is shown. A chord beside it is a move, the way it is
  // played; round a loop the last chord stands before the first)
  const isHere = (i: number) => { const k = r.loop ? (i + cs.length) % cs.length : i; return !!here && !!cs[k] && sameChord(cs[k], here); };
  const chips = cs.map((c, i) => {
    const b = H('button', { type: 'button', class: 'pchip' + (isHere(i) ? ' here' : '') }, H('b', {}, names[i]), ...(r.under[i] ? [H('small', {}, r.under[i])] : []));
    if (isHere(i)) { b.dataset.goes = c.name; b.title = `${names[i]}, the chord on display`; b.addEventListener('click', () => ev.show?.(null)); return b; }
    return showChip(b, c, names[i], ev, isHere(i - 1) ? 'out' : isHere(i + 1) ? 'in' : undefined);
  });
  return H('div', { class: 'prow', 'data-prog': r.id },
    playButton(title, () => cs, () => chips, ev),
    H('div', { class: 'ptxt' }, H('p', { class: 'phd' }, H('b', {}, title), ...(r.styles?.length ? [H('span', { class: 'styles' }, r.styles.join(', '))] : [])),
      H('div', { class: 'pchips' }, ...chips), ...(r.about ? [H('p', { class: 'about' }, r.about)] : [])), ...(ev.take ? [addButton(title, () => ev.take!(cs))] : []));
}
/** building a chord, on the map or on the neck: a chord as the map draws it, one large triangle, told from the add button's note by its outline alone (F338) */
export const buildIcon = () => { const g = drawn('M8 2.400 14.300 13.400H1.700Z', 18); g.firstElementChild!.setAttribute('fill', 'currentColor'); g.firstElementChild!.setAttribute('fill-opacity', '0.16'); return g; };
