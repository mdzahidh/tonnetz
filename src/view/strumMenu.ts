// The Strum menu of the Composer (DO-21, DO-32): the standard strums, one's own, and the boxes one's own is made in; for the whole song, or for
// the chords chosen. It comes when the menu is first opened.
//
// The hand swings evenly, down on the beat and up between, so a box pressed gets the stroke that falls there; pressed again it is turned the
// other way, then muted, then empty.
import { groups } from './bars';
import { barIn, inMeter, isOwn, nameOf, ownId, patternOf, PATTERNS } from './strum';
import { H, S } from './svg';
import './strumMenu.css';

export interface StrumState {
  /** the beats of the bar it is made in */ meter: number; shuffle: boolean; flat: boolean; /** the song has triads, played a note at a time or strummed */ triads: boolean;
  /** the strum of what the menu is for, and the song's; `aim`: the chords it is for, as said; null: the song */
  now: string; song: string; aim: string | null;
  /** the strums of one's own that the song has */
  own: string[];
  draw(id: string): Node; choose(id: string): void; feel(shuffle: boolean): void; flatten(on: boolean): void }

const down = (k: number) => k % 2 === 0, natural = (k: number, dead: boolean) => { const s = down(k) ? 'D' : 'U'; return dead ? s.toLowerCase() : s; };
/** what a press makes of box k: its own stroke, the other way, muted, empty */
export function pressed(bar: string, k: number): string { const x = bar[k], to = x === '-' ? natural(k, false) : x === natural(k, false) ? (down(k) ? 'U' : 'D') : /[DU]/.test(x) ? natural(k, true) : '-'; return bar.slice(0, k) + to + bar.slice(k + 1); }
/** the same bar in finer or coarser boxes: each stroke where it was, as the hand then swings; what falls between is dropped */
export function counted(bar: string, meter: number, per: 2 | 4): string { const from = bar.length / meter; if (from === per) return bar;
  return [...Array(meter * per).keys()].map(k => { const x = per > from ? (k % 2 ? '-' : bar[k / 2]) : bar[k * 2]; return x === '-' ? x : natural(k, /[du]/.test(x)); }).join(''); }
/** any strum as a bar to work on */
export const barOf = (id: string, meter: number) => barIn(patternOf(id), meter) ?? 'D' + '-'.repeat(2 * meter - 1);
const SAID: Record<string, string> = { D: 'down', U: 'up', d: 'down, muted', u: 'up, muted', '-': 'nothing' };

export function strumItems(o: StrumState): Node[] {
  const { meter } = o, button = (on: boolean, go: () => void, kids: Node[], more: Record<string, string> = {}) => { const b = H('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(on), ...more }, ...kids);
    b.addEventListener('click', e => { const menu = b.closest('.cmenu-host')!.parentElement!, i = [...b.closest('.cmenu')!.querySelectorAll('button')].indexOf(b as HTMLButtonElement); go(); if (!e.detail) menu.querySelectorAll<HTMLElement>('.cmenu button')[i]?.focus(); }); return b; };
  const row = (id: string, name: string, on: boolean, to = id) => button(on, () => o.choose(to), [o.draw(id), H('span', {}, name)]);
  const pair = (name: string, ...xs: [string, boolean, () => void, string?][]) => H('div', { class: 'ctriads', role: 'group', 'aria-label': name }, H('span', {}, name), ...xs.map(([text, on, go, tip]) => button(on, go, [H('span', {}, text)], tip ? { title: tip } : {})));
  const as = o.aim !== null && !o.now, mine = isOwn(o.now) ? inMeter(o.now, meter) : null, per = mine ? mine.length / meter : 2;
  /** a long bar in two rows or more, as it is felt */
  const rows = (n: number): [number, number][] => { let a = 0; return groups(meter).map(g => [a, a += g * n / meter]); };
  const editor = () => { const at = (k: number) => (k % per ? (per === 2 ? '&' : ['', 'e', '&', 'a'][k % 4]) : String(k / per + 1));
    return H('div', { class: 'cedit', role: 'group', 'aria-label': 'Your own strum, box by box' }, ...rows(mine!.length).map(([a, z]) => H('div', { class: `cboxes by${per}` }, ...[...mine!].slice(a, z).map((x, j) => [x, a + j] as const).map(([x, k]) => button(x !== '-', () => o.choose(ownId(pressed(mine!, k), meter)), [H('i', {}, at(k)), glyph(x)], { role: 'button', class: k % per ? '' : 'beat', 'aria-label': `${at(k)}: ${SAID[x]}` })))),
      pair('Each beat in', ['Eighths', per === 2, () => o.choose(ownId(counted(mine!, meter, 2), meter))], ['Sixteenths', per === 4, () => o.choose(ownId(counted(mine!, meter, 4), meter))]),
      H('p', {}, 'Press a box for a stroke; again to turn it, to mute it (✕), to empty it.')); };
  return [...(o.aim !== null ? [H('p', { class: 'cscope' }, `For ${o.aim}`), row(o.song, 'As the song', as, '')] : []),
    ...PATTERNS.map(p => row(p.id, nameOf(p, meter), p.id === o.now)), ...o.own.map(id => row(id, 'Your own', id === o.now)),
    ...(mine ? [editor()] : [button(false, () => o.choose(ownId(barOf(o.now || o.song, meter), meter)), [H('span', { class: 'cmake' }, 'Make your own …')], { role: 'menuitem' })]),
    ...(o.aim !== null ? [] : [pair('Feel', ['Straight', !o.shuffle, () => o.feel(false), 'Down and up evenly apart'], ['Shuffle', o.shuffle, () => o.feel(true), 'Each beat long and short, about 2 to 1, as most blues are played. It moves the strokes between the beats: a strum with none sounds the same']),
      ...(o.triads ? [pair('Triads', ['A note at a time', !o.flat, () => o.flatten(false)], ['Strummed', o.flat, () => o.flatten(true)])] : [])])];
}
/** a stroke in its box, by the signs of print: ⊓ down, V up, a cross where the strings are muted */
const glyph = (x: string): Node => { const g = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  g.append(S('path', { d: x === 'D' ? 'M3.500 13V3.500h9V13' : x === 'U' ? 'M3.500 3l4.500 10.500L12.500 3' : x === '-' ? 'M8 8' : 'M4 4l8 8M12 4l-8 8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
