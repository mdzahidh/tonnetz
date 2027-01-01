// The Composer (DO-6, DO-14, COMP-4; F123, F125): the user's own progression in time, over the neck in both views.
// Chords and rests stand on a timeline in beats and bars, each chord by its name, and under them the bass line their shapes
// make. Each chord keeps the shape it is played in, and the neck draws it when the chord is chosen or sounds (F172). It says what is there and nothing about what it means: a chord's job in the key is a reading,
// and the panel gives it to whoever asks (G12). The chord chosen here is the chord chosen everywhere (F136): the map, the
// neck and the panel follow. Kept in the address, so a link holds it, and in the browser.
import { mod } from '../core/cd';
import { calledIn } from '../models/naming';
import { chordOf, type TypedChord } from '../models/chordText';
import type { Level } from './chordRead';
import type { Fit } from './fits';
import { fitSaid } from './plainWords';
import type { Frets } from '../models/grips';
import { keysFrom, tonicName, type Key } from '../models/scales';
import { openMenu, type Item, type Steps } from './ctxMenu';
import { onMenu, type At } from './menu';
import { playShape, playSong } from './play';
import { popup } from './popup';
import { addIcon, playIcon, sameChord } from './progRow';
import { isMeter, METERS, onBar, type Bars, inRows, bassHeights } from './bars';
import { landsOn, openUp, shapesLost, barsOf, beatsSaid, BPM, canPush, change, clear, heardAs, clearSpan, cutLoose, gripOf, HALF, holdsOn, isTriad, lengthOf, LONGEST, meterRun, meterSpan, moveInto, moveSong, moveSpan, heardAt, passAt, passes, passesOf, playedLength, push, put, putAt, putPassage, readSong, remove, removeRest, removeSpan, repeatAt, repeatBar, repeatPassage, repeatSpan, repeatTimes, setLength, setStart, keyIn, keyRuns, keySpan, unkeyed, slidBy, slotAt, split, startOf, strumSpan, TIMES, writeSong, type Repeat, type Slot, type Song } from './song';
import { gripText, plays } from '../models/instrument';
import { pitches } from '../models/pitch';
import { barIn, isOwn as isOwnStrum, isSilent, nameOf, patternOf, STRUM, strokes, strokeAt } from './strum';
import { capo, capoFrom, CAPO_MOST, capoSays, DOWN_MOST, setCapo, stepsOf } from './capo';
import type { FileKind } from './files';
import { isMacRight, keys, withCmd } from './keys';
import type { Opened } from './openFile';
import { soundNow } from './guitars';
import { H, S } from './svg';
import { pcOf, pretty, halfStepsUp } from '../models/note';
import { laidOut, soundOf, timed } from './timed';
import { readRow, roomIn } from './typed';
import { gather, packed, unpacked, agoSaid, calledBy, newId, shelf, shelve, unshelve, type Kept } from './shelf';
import { download } from './download';
import { keysOf, type Stretch } from './songKeys';

export interface Offer { c: TypedChord; what: string }
interface Host {
  read(): { key: Key; lv: Level; open: boolean; /** the home is a blues, over its three dominant 7ths */ blues: boolean };
  /** what the add button offers: the chord on display, the quick look, the chord in "to" */
  offers(): Offer[];
  /** a chord chosen on the timeline: chosen in every view, in its shape */
  show(c: TypedChord, grip: Frets | null): void;
  /** the chord chosen in the view is this one */
  shows(c: TypedChord): boolean;
  /** a chord is chosen, anywhere */
  any(): boolean;
  /** the change from the chord chosen to this one, in this very shape, `both` on the neck with the way between them (F298, F303). `false`: there is none to go from, or it is that chord */
  change(to: TypedChord, grip: Frets | null, both: boolean): boolean;
  /** is this the chord in "to" */
  goes(c: TypedChord): boolean;
  /** nothing chosen any more, in any view (F267) */
  letGo(): void;
  /** the chord sounding, on the map and the neck; null when it stops */
  sound(c: TypedChord | null, grip?: Frets | null): void;
  /** the color the chord has on the map in the color code picked, and the ink a name takes over it; null: none (F164) */
  fill(c: TypedChord): [string, string] | null;
  /** the one shape this chord is drawn in on the neck now, if it is: what is added is what is seen (USER-3) */
  drawn(c: TypedChord): Frets | null;
  /** the chords that connect a chord's neighbors, as the app names the moves in this view (F246) */
  fits(here: TypedChord, before: TypedChord | null, after: TypedChord | null, then: TypedChord | null): Fit[];
  move(tonic: string): void;
  /** the right panel opened on the chord chosen (F255) */
  about(): void;
  /** another key made home, major or minor; `is`: it is home already, or no key is (the Blues) */
  home(k: { tonic: string; kind: '' | 'm' }): void;
  isHome(k: { tonic: string; kind: '' | 'm' }): boolean;
  /** the Composer unfolded, for a file dropped on the page */
  unfold(): void;
  /** the home of that kind on a fret, by its letter: E♭ for a blues, D♯ for a minor key */
  tonicAt(r: number): string;
  /** what that home is called: E minor, E Dorian, Blues in E */
  called(tonic: string): string;
  /** in rows: how tall they stand together, for so many of this height; what is more scrolls (F194) */
  height(lines: number, rowH: number): number;
  /** the capo was put on, moved or taken off (F314) */
  capoed(): void;
  /** the home the page counts from, as its address writes it, and the view; and the page taken there (a song kept comes back in its own: DO-40) */
  where(): string;
  goTo(where: string): void;
  /** what a home written so is called: "G major", "Blues in A" */
  whereSaid(where: string): string;
  /** its height, or how many chords it holds, changed */
  changed(): void;
}
const STORE = 'tonnetz-row', TEMPO = 92;
const ICON: Record<string, string> = {
  start: 'M4 4v9 #M13 4v9L6.5 8.5z', end: 'M13 4v9 #M4 4v9l6.5-4.5z', play: '#M5 3.5l9 5-9 5z', pause: '#M4.6 4h2.6v9H4.6z #M9.8 4h2.6v9H9.8z', stop: '#M4.5 4.5h8v8h-8z',
  loop: 'M3 8V7a3 3 0 0 1 3-3h7M11 1.8 13.4 4 11 6.2M14 9v1a3 3 0 0 1-3 3H4M6 10.8 3.6 13 6 15.2', click: 'M6 3h5l2.5 11h-10zM8.5 10.5 13 4',
  undo: 'M6 3 3 6l3 3M3 6h7a3.5 3.5 0 0 1 0 7H7', redo: 'M11 3l3 3-3 3M14 6H7a3.5 3.5 0 0 0 0 7h3', minus: 'M4 8.5h9', plus: 'M4 8.5h9M8.5 4v9',
  rest: 'M5 2.5l3.6 4-2 2 2.8 3.3c-2.6-1-4 .5-2 2.7 M13.6 6v5 M11.100 8.5h5', clear: 'M6.2 13.5 2.6 9.9a1 1 0 0 1 0-1.4L8 3.100a1 1 0 0 1 1.4 0l4 4a1 1 0 0 1 0 1.4l-5 5z M5.4 5.700l5.3 5.300 M8 13.5h6.5',
  left: 'M10 4h4.200v9H10z M7.200 8.5H2.400 M4.900 6 2.400 8.500 4.900 11', right: 'M7 4H2.800v9H7z M9.800 8.5h4.800 M12.100 6l2.500 2.500-2.500 2.500',
  close: 'M4 4l9 9 M13 4l-9 9',
  songs: 'M5.5 2.500h8v10.500 M3.500 5h7.500v9.500H3.500z M5.700 8h3.200 M5.700 10.700h3.200',
  del: 'M3 4.7h11 M6.5 4.5V3h4v1.5 M4.3 4.7l.7 9.3h7l.7-9.3 M7 7.3v4 M10 7.3v4',
  rows: 'M3 3.5h11v3.6H3z M3 9.900h11v3.600H3z M8.500 3.500v3.600 M8.500 9.900v3.600', repeat: 'M3 3v11 M14 3v11 M5.600 3v11 M11.400 3v11 #M7.900 5.500h1.300v1.700H7.900z #M7.900 9.800h1.300v1.700H7.900z',
  strum: 'M2.500 13V4h4.600v9 M10 4l2.400 9.500L14.800 4',
  more: '#M8.5 2.6a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z #M8.5 7a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z #M8.5 11.4a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z',
};
/** a drawing in the text's color; a path that starts with # is filled */
const icon = (k: string) => { const g = S('svg', { viewBox: '0 0 17 17', width: 18, height: 18, 'aria-hidden': 'true' });
  g.append(...ICON[k].split(/ (?=[M#])/).map(d => S('path', d[0] === '#' ? { d: d.slice(1), fill: 'currentColor' } : { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))); return g; };
/** the chevron of a button that opens a menu under it, as the neck's buttons have it */
const opens = () => { const g = S('svg', { class: 'copens', viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' }); g.append(S('path', { d: 'M2.5 4.5 6 8l3.5-3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };

export function makeComposer(host: Host) {
  /** `meter`: the beats of the song's bars; a passage may have its own (F296) */
  let song: Song = { slots: [], at: -1 }, meter = 4, bpm = TEMPO, loop = false, click = false;
  /** the strum the whole song is played with (F212) */
  let strum = STRUM, shuffle = false;
  /** what the song is called; '': not said */
  let title = '';
  /** which of the songs kept in this browser it is (DO-40) */
  let id = newId();
  /** in rows, as on a page, or in one long row */
  let rows = false;
  /** what the user chose, kept; and whether the song is too long for one row: only then do rows show anything else, and only then is
   *  there a button for them (F219). `rows` is the two together */
  let paged = false, over = false, need = 0;
  let past: Song[] = [], next: Song[] = [], clip: Slot[] | null = null, menu: 'add' | 'more' | 'strum' | 'songs' | null = null;
  /** where it was paused, in beats, and the beat it was started from; `stop` while it plays. `kept`: the marker was put down by hand, and the
   *  chord chosen meanwhile, which stays chosen (F266); `told`: a pause has chosen another since */
  /** `played`: how far the playing had come, repeats counted, to go on from in the same time round */
  let played = 0, paused: number | null = null, from = 0, kept: number | null = null, told = false, stop: (() => void) | null = null;
  // ---- kept
  const q = new URLSearchParams(location.search), asked = q.get('row'), linked = asked && readSong(asked, 4).length ? asked : null;
  /** a progression that came by a link takes the place of the user's own in the browser only when it is worked on; theirs is kept to go back to */
  let mine = linked === null;
  /** the chords of a file as they came, not worked on: another file may take their place, and the song kept from before stays kept */
  let asCame: Slot[] | null = null;
  const time = (m: unknown, b: unknown) => { meter = isMeter(Number(m)) ? Number(m) : 4; const t = Math.round(Number(b)); if (t) bpm = Math.max(BPM[0], Math.min(BPM[1], t)); };
  const headed = (t: unknown, c: unknown) => { title = typeof t === 'string' ? t.slice(0, 120) : ''; setCapo(c); };
  const hand = (s: unknown, f: unknown) => { shuffle = f === true || f === 'shuffle'; strum = patternOf(s).id; };
  const take = (text: string) => { song = { slots: readSong(text, meter), at: 0 }; if (!song.slots.length) song.at = -1; };
  // (this tab's own song, else the last one worked on in any)
  try { const s = JSON.parse(sessionStorage.getItem(STORE) || localStorage.getItem(STORE) || '{}'); paged = s.rows === true; if (linked === null) { time(s.meter, s.bpm); hand(s.strum, s.shuffle); headed(s.title, s.capo); take(String(s.row ?? '')); if (typeof s.id === 'string' && s.id) id = s.id; if (s.file) asCame = song.slots; if (Number.isInteger(s.at) && s.at >= -1 && s.at < song.slots.length) song.at = s.at; } } catch { /* no storage */ }
  if (linked !== null) { time(q.get('meter'), q.get('bpm')); hand(q.get('strum'), q.get('feel')); headed(q.get('title'), q.get('capo')); take(linked); }
  // (songs from before there was a shelf go onto it: the one kept, and the one kept from before it)
  try { for (const k of [STORE, `${STORE}-before`]) { const o = JSON.parse(localStorage.getItem(k) ?? 'null'); if (!o?.row || o.file) continue;
    const kid: string = k !== STORE ? newId() : o.id || (linked === null && o.row === writeSong(song.slots, meter) ? id : newId()); if (shelf(localStorage).some(x => x.id === kid)) continue;
    shelve(localStorage, { id: kid, title: typeof o.title === 'string' ? o.title : '', row: o.row, meter: isMeter(Number(o.meter)) ? Number(o.meter) : 4, bpm: Number(o.bpm) || TEMPO, strum: patternOf(o.strum).id, shuffle: o.shuffle === true, capo: capoFrom(o.capo), where: typeof o.where === 'string' ? o.where : host.where(), when: Date.now() - (k === STORE ? 0 : 1) });
    if (k === STORE && !o.id) localStorage.setItem(STORE, JSON.stringify({ ...o, id: kid })); }
    localStorage.removeItem(`${STORE}-before`); } catch { /* no storage */ }
  // (loaded again, this tab has the same chord chosen, not the first: F312)
  addEventListener('pagehide', () => { try { const s = sessionStorage.getItem(STORE); if (s && mine) sessionStorage.setItem(STORE, JSON.stringify({ ...JSON.parse(s), at: song.at })); } catch { /* no storage */ } });
  /** the page's address, with the song in it (a link to it) or without */
  function address(whole: boolean): string {
    const u = new URL(location.href), set = (k: string, v: string) => { if (whole && song.slots.length && v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
    set('row', writeSong(song.slots, meter)); set('meter', meter === 4 ? '' : String(meter)); set('bpm', bpm === TEMPO ? '' : String(bpm)); set('strum', strum === STRUM ? '' : strum); set('feel', shuffle ? 'shuffle' : ''); set('capo', capo() ? String(capo()) : ''); set('title', title);
    return u.href;
  }
  function keep(worked = true, clean = worked) {
    const row = writeSong(song.slots, meter);
    try {
      // (a linked song worked on is the user's from here; their own stays among their songs)
      if (worked) mine = true;
      if (mine) { for (const s of [localStorage, sessionStorage]) s.setItem(STORE, JSON.stringify({ id, row, meter, bpm, strum, shuffle, capo: capo(), title, where: host.where(), rows: paged, ...(song.slots === asCame ? { file: 1 } : {}) })); onShelf(worked); }
      // (a linked song not worked on: the view chosen is the user's all the same, their own song untouched)
      else localStorage.setItem(STORE, JSON.stringify({ ...JSON.parse(localStorage.getItem(STORE) || '{}'), rows: paged }));
    } catch { /* no storage */ }
    // (the address holds no song, so it stays short (F284); a link's stays true to the page until its song is worked on)
    if (clean) { const u = address(false); if (u !== location.href) try { history.replaceState(history.state, '', u); } catch { /* the browser limits how often */ } }
  }

  /** among the songs kept (DO-40) once it is the user's: worked on, not a file's or a link's chords as they came; emptied, it is not kept */
  let homeKept = '', /** said once: the browser's storage is full or shut */ toldFull = false;
  function onShelf(worked: boolean) { homeKept = host.where(); if (!mine || song.slots === asCame) return;
    if (!song.slots.length) unshelve(localStorage, id); else if (!shelve(localStorage, { id, title, row: writeSong(song.slots, meter), meter, bpm, strum, shuffle, capo: capo(), where: homeKept, when: Date.now() }, worked) && worked && !toldFull) { toldFull = true; tellFile('This browser would not keep this song. To keep it, save it as a file or copy its link, in the More menu.'); } }
  // ---- drawn
  const bar = H('div', { class: 'cbar', role: 'toolbar', 'aria-label': 'Composer' }), track = H('div', { class: 'ctrack', role: 'listbox', 'aria-multiselectable': 'true', 'aria-label': 'The progression' }), scroll = H('div', { class: 'cscroll' }, track);
  const file = H('div', { class: 'cfile', role: 'status', hidden: '' }), el = H('section', { class: 'composer', 'aria-label': 'Composer', tabindex: '0' }, bar, file, H('div', { class: 'cwrap' }, scroll));
  /** what is chosen, said to a screen reader; kept in place while the rest is drawn afresh */
  const live = H('p', { class: 'sr-only', 'aria-live': 'polite' }); el.append(live);
  // the marker out of sight: a button at the side it is on brings the view back to it, playing or not (F302)
  const buoy = H('button', { type: 'button', class: 'cbuoy', hidden: '', title: 'Back to the marker' }, S('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' }), 'Marker'); buoy.firstElementChild!.append(S('path', { d: 'M4 1.5 8.500 6 4 10.500', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.200, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); scroll.parentElement!.append(buoy);
  popup({ el: () => bar.querySelector('.cmenu-host.open'), open: () => !!menu && el.isConnected, close: () => { menu = null; aim = null; drawBar(); }, back: () => el });
  const here = (): Slot | undefined => song.slots[song.at];
  /** the shape a chord has in the song, where it stands nearest a slot, what follows first; null: it is not in it */
  const isIn = (s: Slot | undefined, c: TypedChord) => !!s?.name && chordOf(s.name)?.name === c.name, shapeNear = (c: TypedChord, at: number): Frets | null => { for (let d = 0; d < song.slots.length; d++) for (const s of [song.slots[at + d], song.slots[at - d]]) if (isIn(s, c)) return gripOf(s); return null; };
  /** the other end of a passage chosen by ⇧ and a click (F236), from the chord chosen; null: that chord alone. The one chosen stays
   *  the one chosen in every view; what is done here is done to the passage */
  let far: number | null = null;
  /** a passage being played (F243): from where to where, and what was chosen, which comes back after it */
  let lap: { a: number; z: number; at: number; far: number; before: number } | null = null;
  const unlap = () => { if (lap) { song = { ...song, at: lap.at }; far = lap.far; lap = null; } };
  const span = (): [number, number] => (lap ? [lap.a, lap.z] : far === null ? [song.at, song.at] : [Math.min(song.at, far), Math.max(song.at, far)]);
  const passage = () => { const [a, z] = span(); return song.slots.slice(a, z + 1); };
  const called = (n: string) => { const { key, lv } = host.read(); return lv === 'beginner' ? calledIn(n, key) : n; };
  // where each beat stands: a bar is as wide as its shortest chord needs, so every name can be read
  const BEAT = 22, EDGE = 10;   // room at the left for the marker on the first beat
  let perBeat: number[] = [], barX: number[] = [EDGE], barL: number[] = [0];
  /** in rows: as many whole bars in each as fit (bars.ts) */
  let wide = 0;
  /** the bars as they stand: worked out again when the song or its meter changes */
  let bs: Bars = barsOf([], meter), ruledFor: Slot[] | null = null, ruledBy = 0;
  function ruler() { if (ruledFor !== song.slots || ruledBy !== meter) { ruledFor = song.slots; ruledBy = meter; bs = barsOf(song.slots, meter); } return bs; }
  /** (by the width without the scroll bar that rows have, so that a song on the edge does not go to and fro) */
  const tooLong = () => need > scroll.offsetWidth - EDGE - 12;
  function measure() {
    ruler(); const all0 = lengthOf(song.slots), bars = all0 ? bs.at(all0 - 1e-6).i + 1 : 1;
    perBeat = Array(bars).fill(BEAT);
    song.slots.forEach((s, i) => { if (!s.name) return;
      const a0 = startOf(song.slots, i), a = namedAt(a0, s.beats), { i: k, a: b0, len } = bs.at(a), seg = Math.min(a0 + s.beats, b0 + len) - a;
      perBeat[k] = Math.max(perBeat[k], Math.ceil((called(s.name).length * 7.8 + 14) / seg)); });
    // (where the meter changes, room for the bar's number and its count)
    if (song.slots.some(s => s.meter)) for (let i = 0; i < bars; i++) { const { len } = bs.nth(i); if (!i || len !== bs.nth(i - 1).len) perBeat[i] = Math.max(perBeat[i], 64 / len); }
    wide = scroll.clientWidth;
    const room = wide - EDGE - 12, widths = perBeat.map((w, i) => w * bs.nth(i).len);
    need = widths.reduce((a, w) => a + w, 0); over = tooLong(); rows = paged && over;
    // (one size, whichever way it is laid out: the long row is the page's rows end to end, but that a crowded bar, drawn closer on the page, has all its room there)
    const page = over ? inRows(widths, widths.map((_, i) => bs.nth(i).len), room) : null, all = rows ? page!.per : bars; if (page) perBeat = page.widths.map((w, i) => (rows ? w : Math.max(w, widths[i])) / bs.nth(i).len);
    barX = []; barL = []; perBeat.forEach((_, i) => { barL.push(Math.floor(i / all)); barX.push(i % all ? barX[i - 1] + perBeat[i - 1] * bs.nth(i - 1).len : EDGE); });
  }
  /** the last bar on a line ends at this beat */
  const lineEnd = (l: number) => bs.nth(barL.lastIndexOf(l) + 1).a, barNo = (b: number) => Math.max(0, Math.min(perBeat.length - 1, bs.at(b).i)), lineOf = (b: number) => barL[barNo(b)], endX = (i: number) => barX[i] + perBeat[i] * bs.nth(i).len;
  const X = (b: number) => { const k = barNo(b); return barX[k] + (b - bs.nth(k).a) * perBeat[k]; };
  /** the piece of a chord held over a barline that has its name: the first, unless that is only the push before the bar */
  const namedAt = (a: number, beats: number) => { const k = bs.at(a), bar = k.a + k.len; return bar - a < 1 && a + beats > bar ? bar : a; };
  const beatAt = (x: number, y = 0) => { const l = Math.max(0, Math.min(barL[barL.length - 1], Math.floor(y / rowH()))); let k = barL.findIndex((m, i) => m === l && x < endX(i)); if (k < 0) k = barL.lastIndexOf(l); const b = bs.nth(k); return Math.max(0, Math.min(k === perBeat.length - 1 ? Infinity : b.a + b.len, b.a + (x - barX[k]) / perBeat[k])); };

  const btn = (k: string, label: string, go: () => void, o: { cls?: string; on?: boolean; off?: boolean } = {}) => {
    const b = H('button', { type: 'button', class: 'cicon ' + (o.cls ?? ''), title: label, 'aria-label': label.replace(/ \([^)]*\)$/, ''), ...(o.on === undefined ? {} : { 'aria-pressed': String(o.on) }) }, k === 'add' ? addIcon(18) : icon(k));
    b.disabled = !!o.off; 
    // (by the keyboard, the focus stays on the button, drawn afresh; by the pointer, the timeline takes it, with its keys)
    b.addEventListener('click', e => { go(); if (k === 'add' && toType()) return; const again = e.detail ? null : bar.querySelector<HTMLButtonElement>(o.cls === 'play' ? '.cicon.play' : `[aria-label="${b.getAttribute('aria-label')}"]`); (again && !again.disabled ? again : el).focus({ preventScroll: true }); }); return b; };
  function menuOf(kind: 'add' | 'more' | 'strum' | 'songs', b: HTMLElement, items: () => (Node)[]) {
    b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', String(menu === kind));
    return H('span', { class: 'cmenu-host' + (menu === kind ? ' open' : '') }, b, ...(menu === kind ? [H('div', { class: 'cmenu', role: 'menu' }, ...items())] : []));
  }
  const line = (go: () => void, ...kids: (Node | string)[]) => { const b = H('button', { type: 'button', role: 'menuitem' }, ...kids); b.addEventListener('click', go); return b; };
  // ---- another key, and the capo (F314)
  function intoKey(t: string, shape = (s: Slot[]) => s) { const { key, blues } = host.read(), from = key.tonic; homes.set(song, from); edit(x => ({ slots: shape(moveSong(x.slots, from, t, blues ? undefined : key.kind)), at: x.at }), false); host.move(t); tell(); }
  /** put on, moved or taken off: the shapes stay, and all sounds higher or lower */
  function putCapo(n: number) { setCapo(n); keep(); host.capoed(); if (stop) { pause(); play(); } }
  /** the song in the keys whose main chords are open shapes, over the capo that keeps its sound; nearest the nut first */
  function openKeys(): { t: string; at: number }[] { const { key, blues } = host.read(), now = pcOf(key.tonic), sounds = now + capo(); return (key.kind && !blues ? 'AED' : 'CAGED').split('').map(t => ({ t: host.tonicAt(pcOf(t)), at: mod(sounds - pcOf(t), 12) })).concat(capo() ? [{ t: host.tonicAt(mod(sounds, 12)), at: 0 }] : []).filter((x, i, xs) => pcOf(x.t) !== now && x.at <= 7 && xs.findIndex(y => pcOf(y.t) === pcOf(x.t)) === i).sort((a, b) => a.at - b.at); }
  function capoMenu(e: At, button = '') {
    const { key } = host.read(), sounds = () => host.called(host.tonicAt(mod(pcOf(key.tonic) + capo(), 12))), keys1 = song.slots.some(s => s.name) ? openKeys() : [];
    openMenu('Capo or tuning', [{ name: 'Capo at fret', icons: ['minus', 'plus'], labels: ['One fret lower', 'One fret higher'], read: () => ({ text: capo() > 0 ? String(capo()) : 'none', less: capo() > 0, more: capo() < CAPO_MOST }), step: by => putCapo(Math.max(0, capo()) + by) },
      { name: 'Tuned down', icons: ['minus', 'plus'], labels: ['Half a step less', 'Half a step more'], read: () => ({ text: capo() < 0 ? stepsOf(-capo()) : 'no', less: capo() < 0, more: capo() > -DOWN_MOST }), step: by => putCapo(Math.min(0, capo()) - by) },
      ...(keys1.length ? [null, { name: 'The same sound, other shapes', more: true, note: 'The song in a key of open strings, over the capo that keeps it where it sounds', go: () => openMenu(`Sounding in ${sounds()}`, openKeys().map(({ t, at }) => does(`Played in ${host.called(t)}, ${at ? `capo ${at}` : 'no capo'}${capo() < 0 ? ', in standard tuning' : ''}`, () => { feels.set(song, { capo: capo() }); setCapo(at); intoKey(t, openUp); host.capoed(); })), e) }] : [])], e, button);
  }
  // ---- the strum (F212)
  /** a bar of it as print shows it: ⊓ a downstroke, V an up, where they fall; struck once, the one that starts the bar */
  /** how many strokes a bar of it has room for */
  const placesOf = (id: string, n: number) => barIn(patternOf(id), n)?.length ?? 0;
  /** the display on the button is as wide as the song's fullest bar needs, whichever sounds, so that what stands beside it stays where it is (F305) */
  const faceWide = () => Math.max(132, 15 * Math.max(...[...new Set([{ strum, meter }, ...song.slots].map(s => `${s.meter ?? meter} ${s.strum ?? strum}`))].map(x => placesOf(x.slice(x.indexOf(' ') + 1), parseInt(x)))));
  function strokesOf(id: string, cls: string, meter: number) {
    const face = cls === 'face', big = !cls || face, W = face ? faceWide() : Math.max(big ? 190 : 122, placesOf(id, meter) * (big ? 9 : 7)), h = big ? 11 : 9, w = big ? 3 : 2.2, H0 = big ? 22 : 18, P = face ? 9 : 5, all = strokes(patternOf(id), meter, shuffle) ?? [{ at: 0, up: false }], g = S('svg', { class: `cstrokes ${cls}`, viewBox: `0 0 ${W} ${H0}`, width: W, height: H0, 'aria-hidden': 'true' }), x = (b: number) => P + b * (W - 6) / meter;
    for (let b = 0; b < meter; b++) g.append(S('path', { class: `sb${b ? '' : ' one'}`, d: `M${x(b) - (face ? 4 : 3)} ${H0 - 2}h${face ? 8 : 6}`, stroke: 'currentColor', 'stroke-width': 2.500 }));      // a mark under every beat, the first of the bar the brightest (F306)
    all.forEach((s, k) => { const mark = (cls: string) => S('path', { class: `${cls} ${s.up ? 'u' : 'd'}`, 'data-k': k, d: s.dead ? `M${x(s.at) - w} 4l${2 * w} ${h - 2}M${x(s.at) + w} 4l${-2 * w} ${h - 2}` : s.up ? `M${x(s.at) - w} 3l${w} ${h} ${w} ${-h}` : `M${x(s.at) - w} ${3 + h}v${-h}h${2 * w}v${h}`, fill: 'none', stroke: 'currentColor', 'stroke-width': big ? 2 : 1.700, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); g.append(...(cls === 'face' ? [mark('sg')] : []), mark('ss')); });      // (`sg`: its glow, lit with it)
    return g;
  }
  /** the chords the Strum menu is for, from where to where; null: the song (F276) */
  let aim: [number, number] | null = null, strumMenu: typeof import('./strumMenu') | null = null;
  // (asked for once the page has been drawn, so that the menu is there when it is opened)
  const getStrums = () => void import('./strumMenu').then(m => { strumMenu = m; if (menu === 'strum') drawBar(); }); addEventListener('load', getStrums, { once: true });
  const openStrum = (at: [number, number] | null) => { menu = 'strum'; aim = at; drawBar(); };
  /** the Strum menu, and the More menu, stand on the side of its button with more room, and scrolls where neither has enough */
  function fitMenuIn(scrolled: number) {
    // (what is typed goes in on the timeline, so its menu stands over it: F313)
    { const m = menu === 'add' && bar.querySelector<HTMLElement>('.cmenu'); if (m) m.classList.toggle('up', m.parentElement!.getBoundingClientRect().top - 14 > m.offsetHeight); }
    const m = (menu === 'strum' || menu === 'more' || menu === 'songs') && bar.querySelector<HTMLElement>('.cmenu'); if (!m) return; const r = m.parentElement!.getBoundingClientRect(), under = innerHeight - r.bottom - 14, over = r.top - 14, up = under < (menu === 'strum' ? 480 : m.offsetHeight) && over > under;
    m.classList.toggle('up', up); m.style.maxHeight = `${up ? over : under}px`; m.scrollTop = scrolled; }
  /** chosen: played on in it, or a bar of it heard on the chord chosen. The menu stays, so that the next can be tried */
  function setStrum(to: () => void) {
    to(); keep(); if (stop) { pause(); play(); return; }
    drawBar(); hearBar([here(), ...song.slots]);
  }
  function hearBar(from: (Slot | undefined)[]) {
    const s = from.find(x => x?.name), ms = s && heardAs(s);
    if (ms) playSong([{ notes: ms, beats: s.meter ?? meter, ...how(s) }], { bpm, meter: s.meter ?? meter, from: 0, click: () => false, again: () => false, tick: () => false, done: () => {} });
  }
  const how = (s: Slot) => soundOf(s, { meter, strum, shuffle });
  function strums(): Node[] {
    if (!strumMenu) { getStrums(); return [H('p', {}, H('span', { class: 'spin' }), ' Loading')]; }
    const at = aim, now = at ? song.slots[at[0]]?.strum ?? '' : strum, n = at ? at[1] - at[0] + 1 : 0, beats = (at && song.slots[at[0]]?.meter) || meter;
    return strumMenu.strumItems({ meter: beats, shuffle, now, song: strum, own: [...new Set([strum, ...song.slots.map(s => s.strum)])].filter((x): x is string => isOwnStrum(x) && !isSilent(x) && !(at && x === strum)), aim: !at ? null : n > 1 ? `the ${n} chosen` : `${called(song.slots[at[0]].name ?? 'the rest')} alone`,
      draw: id => strokesOf(id, '', beats), feel: on => setStrum(() => { shuffle = on; }),
      choose: id => { if (!at) { setStrum(() => { strum = id; }); return; } edit(x => strumSpan(x, at[0], at[1], id), false, undefined, far, true); openStrum(at); hearBar(song.slots.slice(at[0], at[1] + 1)); } });
  }
  /** the whole song as a file for other software (F122); what makes it comes when the menu opens */
  function saves(): Node[] {
    const making = import('./files'), as = (kind: FileKind, name: string, what: string) => line(() => { menu = null; drawBar(); const { key, blues } = host.read();
      void making.then(m => m.save(kind, { slots: blues ? song.slots.map(({ key: _, ...s }) => s) : song.slots, feel: { meter, strum, shuffle }, bpm, title: title || `Progression, ${host.called(key.tonic)}`, capo: capo(), key: blues ? { tonic: key.tonic, kind: '' } : keyIn(song.slots[0]?.key ?? '') ?? key, sound: soundNow() })); }, H('b', {}, name), H('span', {}, what));
    return [H('div', { class: 'csaves', role: 'group', 'aria-label': 'Save as a file' }, H('span', {}, 'Save as a file'), as('gp', 'Guitar Pro', 'Tab, for Guitar Pro 7 and 8'), as('musicxml', 'MusicXML', 'Notation, for MuseScore, Sibelius, Dorico'), as('mid', 'MIDI', 'The notes in time, for any music program'))];
  }
  /** the song as a page to print or read (F315) */
  const pageLine = () => line(() => { menu = null; halt(); drawBar(); const { key, blues } = host.read(), first = blues ? null : keyIn(song.slots[0]?.key ?? ''), up = (n: number) => (first ? keyName(tonicName(mod(pcOf(first.tonic) + n, 12), first.kind) + first.kind) : host.called(host.tonicAt(mod(pcOf(key.tonic) + n, 12)))), sounds = capo() ? `${capoSays(capo())}, sounds in ${up(capo())}` : '';      // (home goes with the chord chosen: the page starts in the song's first key)
    void import('./chartPage').then(m => m.openChart({ slots: song.slots, feel: { meter, strum, shuffle }, bpm, title, named: t => { title = t; keep(); }, key: first ? keyName(song.slots[0].key!) : host.called(key.tonic), capo: sounds, called, keyName, strokes: (id, n) => strokesOf(id, '', n), strumName: (id, n) => nameOf(patternOf(id), n) }, () => el.focus({ preventScroll: true })), () => tellFile('The page could not be fetched. Check the connection and try again.')); }, H('b', {}, 'A page to print …'), H('span', {}, 'A chord chart, to play from'));
  // ---- the songs kept in this browser, by name (DO-40)
  const keptSongs = (): Kept[] => { try { return shelf(localStorage); } catch { return []; } }, songName = () => calledBy(title, []);
  /** another song in place of this one, or a new one (null): this one stays among the songs kept. Its count, capo, title and home come with it; Undo belongs to a song, and starts afresh */
  function turnTo(k: Kept | null) {
    halt(); menu = null; time(k?.meter, k?.bpm ?? TEMPO); hand(k?.strum, k?.shuffle); headed(k?.title, k?.capo); host.capoed();
    id = k?.id ?? newId(); mine = true; asCame = brought = null; file.hidden = true; past = []; next = []; far = paused = kept = null;
    song = { slots: k ? readSong(k.row, meter) : [], at: k ? 0 : -1 }; if (k) host.goTo(k.where);
    keep(false, true); draw(); reveal(); tellOut(); tell(); el.focus({ preventScroll: true });
  }
  const songsB = () => { const b = H('button', { type: 'button', class: 'cicon csongs', title: 'Your songs: name this one, start a new one, open another', 'aria-label': `Song: ${songName()}. Your songs` }, icon('songs'), H('b', {}, songName()));
    b.addEventListener('click', e => { menu = menu === 'songs' ? null : 'songs'; drawBar(); if (!e.detail) bar.querySelector<HTMLElement>('.csongs')?.focus(); }); return b; };
  function songsMenu(): Node[] {
    const name = H('input', { type: 'text', class: 'ctype ctitle', 'aria-label': 'The song’s title', placeholder: 'Name this song', value: title, maxlength: '120', spellcheck: 'false', autocomplete: 'off' }) as HTMLInputElement;
    name.addEventListener('input', () => { title = name.value.trim(); keep(false); const b = bar.querySelector('.csongs'); if (b) { b.querySelector('b')!.textContent = songName(); b.setAttribute('aria-label', `Song: ${songName()}. Your songs`); } });
    name.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); menu = null; drawBar(); el.focus({ preventScroll: true }); } });
    const stays = mine && song.slots.length > 0 && song.slots !== asCame, now = Date.now();
    const rows = keptSongs().filter(k => k.id !== id).map(k => { const chords = readSong(k.row, k.meter), n = chords.filter(c => c.name).length, called1 = calledBy(k.title, chords.map(c => (c.name ? called(c.name) : null)));
      const off = H('button', { type: 'button', class: 'csong-off', title: `Take ${called1} off the list`, 'aria-label': `Take ${called1} off the list` }, icon('del'));
      // (two presses: the second, on the word, takes it off for good)
      off.addEventListener('click', () => { const sure = H('button', { type: 'button', class: 'csong-sure' }, 'Remove for good'); sure.addEventListener('click', () => { try { unshelve(localStorage, k.id); } catch { /* no storage */ } drawBar(); bar.querySelector<HTMLElement>('.ctitle')?.focus(); }); off.replaceWith(sure); sure.focus(); });
      return H('div', { class: 'csong' }, line(() => turnTo(k), H('b', {}, called1), H('span', {}, `${host.whereSaid(k.where)} · ${n} chord${n === 1 ? '' : 's'} · ${agoSaid(k.when, now)}`)), off); });
    return [H('div', { class: 'ctypes' }, name), ...(song.slots.length || title ? [line(() => turnTo(null), H('b', {}, 'New song'), H('span', {}, stays ? 'This one stays in your songs' : ''))] : []),
      ...(rows.length ? [H('div', { class: 'csaves csonglist', role: 'group', 'aria-label': 'Your songs' }, H('span', {}, 'Your songs'), ...rows)] : []),
      H('div', { class: 'csaves csongfile', role: 'group', 'aria-label': 'All your songs in one file' }, ...(keptSongs().length ? [line(saveAll, H('b', {}, 'Save all my songs'), H('span', {}, 'In one file'))] : []), line(() => { menu = null; drawBar(); pickFile.click(); }, H('b', {}, 'Open saved songs …'), H('span', {}, 'They join the songs here'))),
      H('p', { class: 'csongs-note' }, 'Your songs are kept in this browser only, and a browser may clear them: Safari does when you have used it for seven days without coming here. A file keeps them safe, and opens in any browser.')];
  }
  /** all the songs kept, in one file of the user's own (DO-41) */
  function saveAll() { const l = keptSongs(), d = new Date(), two = (n: number) => String(n).padStart(2, '0'); menu = null; drawBar(); el.focus({ preventScroll: true }); download(`Tonnetz songs ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`, 'application/json', packed(l)); }
  /** and back from it, or from another browser's */
  async function gatherFrom(f: File) {
    const from = unpacked(await f.text(), Date.now()); if (!from) { tellFile(`${f.name} is not a file of songs saved here.`); return; } if (!from.length) { tellFile(`${f.name} has no song in it.`); return; }
    let r: ReturnType<typeof gather> = null; try { r = gather(localStorage, from); } catch { /* no storage */ } if (!r) { tellFile('This browser would not keep these songs.'); return; }
    // (the song open here, worked on since in another browser: as it is there)
    const now = r.newer.includes(id) && mine ? keptSongs().find(k => k.id === id) : null; if (now) turnTo(now); else drawBar();
    const n = r.newer.length, songs = (x: number) => `${x} song${x === 1 ? '' : 's'}`;
    tellFile([r.added ? `${songs(r.added)} added to Your songs.` : '', n ? `${songs(n)} brought up to date: the file had the later version.` : '', r.had ? (r.added || n ? `${songs(r.had)} already here, left as ${r.had === 1 ? 'it is' : 'they are'}.` : 'Every song in the file is already here. Nothing was changed.') : ''].filter(Boolean).join(' '));
  }
  // ---- a song from another program (F272)
  /** the count and feel a song was played in, kept with it where a file has changed them, for undo */
  interface Held { meter: number; bpm: number; shuffle: boolean; strum: string; title: string; capo: number; id: string }
  const feels = new WeakMap<Song, Partial<Held>>(), feel = (): Held => ({ meter, bpm, shuffle, strum, title, capo: capo(), id });
  const pickFile = H('input', { type: 'file', accept: '.gp,.gpx,.gp5,.gp4,.gp3,.musicxml,.mxl,.xml,.json', hidden: '' }) as HTMLInputElement; el.append(pickFile);
  pickFile.addEventListener('change', () => { const f = pickFile.files?.[0]; pickFile.value = ''; if (f) void openFrom(f); });
  const openLine = () => line(() => { menu = null; drawBar(); pickFile.click(); }, H('b', {}, 'Open a file …'), H('span', {}, 'Guitar Pro or MusicXML'));
  /** one line under the bar: what is being read, what came in and how it differs from the file, or why nothing did */
  function tellFile(...kids: (Node | string)[]) {
    const x = H('button', { type: 'button', class: 'cicon', title: 'Close', 'aria-label': 'Close' }, icon('close')); x.addEventListener('click', () => { file.hidden = true; host.changed(); el.focus({ preventScroll: true }); });
    file.replaceChildren(H('div', {}, ...kids), x); file.hidden = false; host.changed();
  }
  /** the file's chords as they came in: not worked on yet, another part of the file takes their place, as one step to undo */
  let brought: { o: Opened; slots: Slot[] } | null = null, asking = 0, /** what is said of the file, once more: closed, its other tracks are still to be had (F299) */ again1 = () => {};
  async function openFrom(f: File) {
    const me = ++asking; halt(); tellFile(H('span', { class: 'spin', 'aria-hidden': 'true' }), ` Reading ${f.name} …`);
    try { if (/\.json$/i.test(f.name)) { await gatherFrom(f); return; } const o = await (await import('./openFile')).openFile(f); if (me === asking) bring(o, 0); }
    catch (e) { if (me === asking) tellFile(e instanceof Error && e.name === 'Unread' ? e.message : `${f.name} could not be opened. Check the connection and try again.`); }
  }
  /** a song to try (F288), in place of what is here, as a file's */
  async function tryOne() { const me = ++asking; host.unfold(); try { const { demo } = await import('./demo'); if (me === asking) { bring(demo, 0); el.focus({ preventScroll: true }); } } catch { if (me === asking) tellFile('The song could not be fetched. Check the connection and try again.'); } }
  const tryLine = () => line(() => { menu = null; drawBar(); void tryOne(); }, 'A song to try');
  /** the song another takes the place of is kept, for Undo and for a later visit */
  function aside() { feels.set(song, feel()); }
  /** the keys its chords are heard in, where it has none of its own and they change: read once for the same chords */
  let heard: { slots: Slot[]; runs: Stretch[] | null } | null = null;
  function keysHeard(): Stretch[] | null {
    if (host.read().blues || song.slots.some(s => s.key)) return null; if (heard?.slots !== song.slots) heard = { slots: song.slots, runs: keysOf(song.slots) };
    return heard.runs && heard.runs.length > 1 ? heard.runs : null;
  }
  /** they stand in the strip in outline, for a file's song or one of sixteen bars (a few chords being tried are not yet in keys), unless they were left out (F333) */
  const ONE = `${STORE}-one-key`, leftOut = (): string[] => { try { const x = JSON.parse(localStorage.getItem(ONE) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
  const leaveOut = (out: boolean) => { try { localStorage.setItem(ONE, JSON.stringify([...leftOut().filter(x => x !== id), ...(out ? [id] : [])].slice(-200))); } catch { /* no storage */ } };
  const found = () => { const runs = keysHeard(); return runs && (song.slots === asCame || song.slots.reduce((n, s) => n + s.beats, 0) >= 16 * meter) && !leftOut().includes(id) ? runs : null; };
  const withKeys = (slots: Slot[], runs: Stretch[]): Slot[] => slots.map((s, i) => ({ ...s, key: runs.find(r => i >= r.from && i <= r.to)!.key })), setKeys = (runs: Stretch[]) => { edit(x => ({ ...x, slots: withKeys(x.slots, runs) })); };
  /** the same offer, at hand for as long as the song has none of its own: the file's line closed, or the page loaded again (F325) */
  function keysLine(): Node[] {
    const runs = keysHeard(); if (!runs) return [];
    return [line(() => { menu = null; setKeys(runs); }, H('b', {}, `Set its keys: ${runs.slice(0, 4).map(r => pretty(r.key)).join(', ')}${runs.length > 4 ? ' …' : ''}`), H('span', {}, 'As its chords are heard'))];
  }
  /** the chords of one part of it, in place of what was here; Undo brings that back */
  function bring(o: Opened, k: number) {
    const t = o.parts[k].take(), again = brought?.o === o && song.slots === brought.slots && past.length > 0; halt();
    if (!t.slots.length) { tellFile(`${o.name}: ${o.parts[k].name} has no chord as long as half a beat, so nothing was taken.`); return; }
    const had = (again ? past[past.length - 1] : song).slots.length > 0; if (!again) aside();
    // (the keys the file itself says are its own, and set; those read from its chords stand in the strip in outline, and home follows both: F333, F367)
    const runs = !host.read().blues && t.keys && t.keys.length > 1 ? t.keys : null; if (runs && t.stated) t.slots = withKeys(t.slots, runs);
    asCame = t.slots;
    meter = t.meter; if (t.bpm) bpm = t.bpm; shuffle = t.shuffle; if (t.strum) strum = t.strum; title = o.name; if (!again) id = newId(); mine = true; setCapo(t.capo); host.capoed(); if (again) song = past.pop()!; else cameFrom.set(song, host.where()); edit(() => ({ slots: t.slots, at: 0 })); brought = { o, slots: song.slots };
    const pick = H('select', { 'aria-label': 'The track of the file its chords are from', title: 'One track of the file at a time: choose which' }, ...o.parts.map((p, i) => H('option', { value: i, ...(i === k ? { selected: '' } : {}) }, `${p.name}, ${p.chords} chord${p.chords === 1 ? '' : 's'}`))) as HTMLSelectElement;
    pick.addEventListener('change', () => { bring(o, Number(pick.value)); file.querySelector('select')?.focus(); });
    // (a song of one key: home goes there as it opens; after that it is where the user puts it)
    const one = t.key ?? (t.keys?.length === 1 ? keyIn(t.keys[0].key) : null), read = runs ? !t.stated : !t.key, all = barsOf(t.slots, meter), bar1 = (i: number) => all.at(startOf(t.slots, i) + 1e-6).i + 1;
    // (and the chord chosen stands on the neck in the file's own shape again, which a new home lets go)
    if (!runs && one && !host.read().blues && !host.isHome(one)) { host.home(one); tell(); }
    const say = host.read().blues ? '' : runs ? runs.map((r, i) => keyName(r.key) + (i ? ` from bar ${bar1(r.from)}` : '')).join(', ') : one ? keyName(one.tonic + one.kind) : '';
    again1 = () => tellFile(H('b', {}, o.name), ' · ', o.parts.length > 1 ? pick : o.parts[k].chords ? `${o.parts[k].name}, ${o.parts[k].chords} chord${o.parts[k].chords === 1 ? '' : 's'}` : o.parts[k].name, ...(say ? [' · ', H('span', read ? { class: 'ckeys', title: 'Read from its chords, which can be heard another way' } : { class: 'ckeys' }, `${say}${read ? ', as its chords are heard' : ''}`)] : []),
      H('p', {}, t.said(had))); again1();
  }
  const files = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragover', e => { if (files(e)) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; } });
  addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); const f = e.dataTransfer!.files[0]; if (f) { host.unfold(); void openFrom(f); } });
  /** the stroke heard now, lit on the button, which shows the strum of the chord that sounds; -1: none */
  let lit = -1, worn = '';
  function light(id: string, n: number, k: number) { if (`${n} ${id}` !== worn) { bar.querySelector('.face')?.replaceWith(strokesOf(id, 'face', n)); worn = `${n} ${id}`; lit = -1; const m = bar.querySelector<HTMLSelectElement>('.cmeter'); if (m && m.value !== String(n)) m.value = String(n); } if (k === lit) return; lit = k; bar.querySelectorAll<SVGElement>('.face [data-k]').forEach(x => x.classList.toggle('on', Number(x.dataset.k) === k)); }
  /** a chord put in: in the shape it is drawn in on the neck, where one is; else in its usual one */
  // (in the shape on the neck, unless its triads are on show there: those stay on the neck, F363)
  const slotOf = (c: TypedChord): Slot => { const g = host.drawn(c); return { name: c.name, beats: room(), ...(g && plays(g, c) && !isTriad({ name: c.name, beats: 1, grip: g }) ? { grip: g } : {}) }; };
  /** how long a chord put in at the marker is: its bar, or what is left of the one it comes into (F313) */
  const barAt = (name = true) => { const b = landsOn(song.slots, at(), name), k = ruler().at(b + 1e-6); return { left: k.a + k.len - b, meter: k.len, b }; }, room = (name = true) => { const k = barAt(name); return roomIn(k.left, k.meter); };
  // ---- chords typed in a row (F313): Enter puts them in at the marker, which goes on after them, and the line is there for the next
  let wrote = '';
  function toType(caret = wrote.length) { const x = bar.querySelector<HTMLInputElement>('.ctype'); x?.focus({ preventScroll: true }); x?.setSelectionRange(caret, caret); return !!x; }
  const typing = (first = '') => { menu = 'add'; wrote = first; drawBar(); toType(); };
  function typeLine(): Node[] {
    const box = H('input', { type: 'text', class: 'ctype', 'aria-label': 'Type chords', placeholder: 'Dm7 G7 | Cmaj7', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', value: wrote }), said = H('p', { class: 'ctype-said', 'aria-live': 'polite' });
    const read = () => { const { left, meter, b } = barAt(), i = b > 0 ? slotAt(song.slots, b - 1e-6) : -1; return readRow(box.value, { left, meter, before: song.slots[i] }); };
    // (what cannot be read is not called wrong while its last word is still being typed)
    const show = (now = false) => { const r = read(), bad = 'error' in r && !!r.error && (now || !r.last); said.classList.toggle('bad', bad); box.setAttribute('aria-invalid', String(bad));
      said.replaceChildren(...('error' in r ? bad ? [r.error] : [H('kbd', {}, 'Enter'), ' adds. ', H('b', {}, 'Dm7 2'), ' is two beats, ', H('b', {}, 'C G | Am'), ' two bars'] : [H('kbd', {}, 'Enter'), ' adds ', ...r.slots.flatMap((s, i) => [i ? ', ' : '', H('b', {}, s.name ? called(s.name) : 'rest'), ` ${s.beats % 1 ? `${Math.floor(s.beats) || ''}½` : s.beats}`]), r.slots.length === 1 && r.slots[0].beats <= 1 ? ' beat' : ' beats'])); };
    box.addEventListener('input', () => { wrote = box.value; show(); });
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const r = read(); if ('error' in r) { show(true); return; }
      const b = at(); wrote = ''; edit(s => (r.bare ? putAt(s, r.slots, b) : putPassage(s, r.slots, b, 1)), true, endOf); menu = 'add'; drawBar(); toType(); });
    show(); return [H('div', { class: 'ctypes' }, box, said)];
  }
  /** the meter where the chord chosen, or played, stands */
  const meterHere = () => song.slots[song.at]?.meter ?? meter;
  function drawBar() {
    lit = -1; worn = `${meterHere()} ${strum}`;
    const lone = !song.slots.length, { key } = host.read(), many = far !== null || !!lap;
    const tempo = H('input', { type: 'text', inputmode: 'numeric', class: 'cbpm', 'aria-label': 'Beats a minute', title: 'Tempo: type a number', value: String(bpm) });
    tempo.addEventListener('focus', () => tempo.select());
    tempo.addEventListener('change', () => { const v = Math.round(Number(tempo.value)); if (v) bpm = Math.max(BPM[0], Math.min(BPM[1], v)); tempo.value = String(bpm); keep(); if (stop) { pause(); play(); } else drawBar(); });
    tempo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { tempo.blur(); el.focus({ preventScroll: true }); } });
    const m = H('select', { class: 'cmeter', 'aria-label': 'Meter', title: song.slots.some(s => s.meter) ? 'Meter: beats in a bar, where the chord chosen stands' : 'Meter: beats in a bar' }, ...[...new Set([...METERS, meter, ...song.slots.flatMap(s => s.meter ?? [])])].sort((a, b) => a - b).map(k => H('option', { value: k, ...(k === meterHere() ? { selected: '' } : {}) }, `${k}/4`))) as HTMLSelectElement;
    const SIGNS = '⊓ down, V up, ✕ muted: a click with no pitch, the strings touched but not pressed. A line under each beat';
    const said = () => `Strum: ${nameOf(patternOf(strum), meterHere())}${shuffle ? ', shuffle' : ''}`;
    const face = H('button', { type: 'button', class: 'cstrum', title: `${said()}\n${SIGNS}`, 'aria-label': said() }, strokesOf(strum, 'face', meterHere()), icon('strum'), opens());
    face.addEventListener('click', e => { if (menu === 'strum') { menu = aim = null; drawBar(); } else openStrum(far === null ? null : span()); if (!e.detail) bar.querySelector<HTMLElement>('.cstrum')?.focus(); });
    // (in a song whose meter changes: of the passage in one meter that the chord chosen stands in)
    m.addEventListener('change', () => { halt(); const n = Number(m.value); if (song.slots.some(s => s.meter)) { edit(x => meterSpan(x, ...meterRun(x.slots, Math.max(0, x.at)), n, meter), false); return; } meter = n; keep(); draw(); });
    const move = H('select', { class: 'cmove', 'aria-label': 'Move it to another key' }, H('option', { value: '' }, 'Move to another key …'),
      ...(host.read().blues ? [...Array(11).keys()].map(i => host.tonicAt(mod(pcOf(key.tonic) + i + 1, 12))) : keysFrom(pcOf(key.tonic), key.kind, key.mode).map(k => k.tonic).filter(t => t !== key.tonic)).map(t => H('option', { value: t }, host.called(t)))) as HTMLSelectElement;
    move.addEventListener('change', () => { const t = move.value; if (!t) return; menu = null; const was = song.slots; intoKey(t); const lost = shapesLost(was, song.slots), at = capo() + halfStepsUp(key.tonic, t); if (!lost) return;
      // (shapes with an open string stay at the nut: said, with the way to keep them: F314)
      const keep1 = H('button', { type: 'button' }, `Keep the shapes: ${at > 0 ? 'c' + capoSays(at).slice(1) : at ? capoSays(at) : 'no capo'}`); keep1.addEventListener('click', () => { step(past, next); putCapo(at); file.hidden = true; host.changed(); el.focus({ preventScroll: true }); });
      tellFile(`${lost === 1 ? 'A shape' : `${lost} shapes`} you chose ${lost === 1 ? 'has' : 'have'} open strings and cannot move along the neck, so ${lost === 1 ? 'that chord has its' : 'those chords have their'} usual shape${lost === 1 ? '' : 's'} in ${host.called(t)}.`, ...(at <= CAPO_MOST ? [' ', keep1] : [])); });
    const link = line(() => { const to = address(true), p = navigator.clipboard?.writeText(to), say = (t: string) => { link.textContent = t; }, no = () => { try { history.replaceState(history.state, '', to); } catch { /* */ } say('Copy it from the address bar'); }; if (p) p.then(() => say('Link copied'), no); else no(); }, 'Copy a link to it');
    // in groups by what they act on (F158): playing, the count, putting in, the chord chosen, history; the view at the right
    const group = (name: string, cls: string, ...kids: Node[]) => H('div', { class: `cgrp ${cls}`, role: 'group', 'aria-label': name }, ...kids);
    const scrolled = bar.querySelector('.cmenu')?.scrollTop ?? 0, caret = document.activeElement?.classList.contains('ctype') ? (document.activeElement as HTMLInputElement).selectionStart ?? 0 : -1;
    bar.replaceChildren(
      group('Song', 'cg-song', menuOf('songs', songsB(), songsMenu)),
      group('Play', 'cg-play', btn('start', 'To the start', () => { halt(); choose(0); }, { off: lone }), btn(stop ? 'pause' : 'play', stop ? 'Pause (Space)' : many ? 'Play what is chosen (Space)' : 'Play from here (Space)', toggle, { cls: 'play', off: lone }),
        btn('stop', 'Stop, and back to where it started', back, { off: !stop && paused === null }), btn('end', 'To the end', toEnd, { off: lone }), btn('loop', 'Loop: play it, or the chords chosen, round and round', () => { loop = !loop; drawBar(); }, { on: loop }),
        H('span', { class: 'ctime', title: 'Time at the marker, and of the whole, repeats counted' }, H('b', {}, clock(stop ? played + (lap?.before ?? 0) : heardAt(song.slots, at()))), H('span', { class: 'cof' }, ` / ${clock(playedLength(song.slots))}`))),
      group('Tempo and meter', 'cg-count', H('label', { class: 'ctempo' }, tempo, H('span', { class: 'ck' }, 'bpm')), m, menuOf('strum', face, strums), btn('click', 'Metronome', () => { click = !click; drawBar(); if (stop) { pause(); play(); } }, { on: click })),
      group('Add at the marker', 'cg-add', menuOf('add', btn('add', 'Add a chord (type chords, or take the one on display)', () => { menu = menu === 'add' ? null : 'add'; wrote = ''; drawBar(); }), () => [...typeLine(), ...host.offers().map(o => line(() => { menu = null; add([slotOf(o.c)], true); }, H('b', {}, called(o.c.name)), H('span', {}, o.what)))]),
        btn('rest', 'Insert a rest', () => add([{ name: null, beats: room(false) }], true))),
      group('History', 'cg-past', btn('undo', `Undo (${keys('cmd', 'Z')})`, () => step(past, next), { off: !past.length }), btn('redo', `Redo (${keys('shift', 'cmd', 'Z')})`, () => step(next, past), { off: !next.length })),
      H('span', { class: 'cgap' }), group('View and more', 'cg-view', ...(over ? [btn('rows', rows ? 'In one long row' : 'In rows, as on a page', () => { paged = !rows; keep(false); draw(); reveal(); }, { on: rows })] : []), menuOf('more', btn('more', 'More: open a file, another key, a link, save a file, take everything out', () => { menu = menu === 'more' ? null : 'more'; drawBar(); }), () => [openLine(), ...(file.hidden && brought && brought.o.parts.length > 1 ? [line(() => { menu = null; drawBar(); again1(); file.querySelector('select')?.focus(); }, 'Another track of the file')] : []), ...keysLine(), ...(host.read().blues ? [] : [tryLine()]), ...(lone ? [] : [move, link, pageLine(), ...saves()]), ...(lone ? [] : [line(() => { menu = null; feels.set(song, feel()); title = ''; edit(() => ({ slots: [], at: -1 })); }, 'Take everything out')])])));
    fitMenuIn(scrolled); if (caret >= 0) toType(caret);
  }
  /** the home a progression was in before it was moved to another, for undo */
  const homes = new WeakMap<Song, string>(), /** where the app was when a file's song took this one's place: undone, it goes back there */ cameFrom = new WeakMap<Song, string>();
  const tellOut = () => { const s = here(); live.textContent = far !== null ? `${passage().length} chosen, ${passage().map(x => (x.name ? called(x.name) : 'a rest')).join(', ')}` : !s ? song.slots.length ? 'Nothing chosen' : 'Empty' : `${s.name ? called(s.name) : 'A rest'}, ${beatsSaid(s.beats)}, bar ${barsOf(song.slots, meter).at(startOf(song.slots, song.at)).i + 1}`; };
  /** beats as time at the tempo, as a player's transport shows it (F155): 0:05 */
  const clock = (beats: number) => { const s = Math.floor(beats * 60 / bpm + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const at = () => paused ?? (song.slots.length ? startOf(song.slots, Math.max(0, song.at)) : 0);
  const TOP = 19, TALL = 22, bassH = () => (rows ? 30 : 36), keyed = () => song.slots.some(s => s.key) && !host.read().blues, rowH = () => TOP + TALL + 4 + bassH() + (keyed() || found() ? 18 : 0);      // (as low as its names can be read in: the map and the neck need the height, F220)
  function draw() {
    if (!homeKept) homeKept = host.where(); else if (homeKept !== host.where()) try { onShelf(false); } catch { /* no storage */ }
    if (!host.read().open) { host.changed(); return; }
    measure(); drawBar();
    const { slots, at } = song, [first0, end0] = span(), by = TOP + TALL + 4, BASS = bassH(), ROW = rowH(), bars = perBeat.length, inside: (Node)[] = [];
    const lines = barL[bars - 1] + 1, one = lines === 1, sum = one ? endX(bars - 1) : 0, place = (l: number) => `top:${l * ROW}px;height:${ROW}px;`;
    el.classList.toggle('inrows', rows); track.style.width = one && over ? `${sum + 40}px` : '100%'; track.style.height = `${lines * ROW}px`; scroll.style.height = rows ? `${host.height(lines, ROW)}px` : '';
    const mixed = slots.some(s => s.meter), starts = new Set(slots.flatMap((s, i) => (s.rep && slots[i - 1]?.rep !== s.rep ? [startOf(slots, i)] : [])));
    // (nothing in it: no bar to count and no end to mark, only the words, F264)
    if (slots.length) for (let i = 0; i <= bars; i++) {
      if (i === bars || i && barL[i] !== barL[i - 1]) inside.push(H('div', { class: 'cline' + (i === bars ? ' end' : ''), style: `${place(barL[i - 1])}left:${endX(i - 1)}px` }));
      if (i < bars) inside.push(H('div', { class: 'cline' + (starts.has(bs.nth(i).a) ? ' rep' : ''), style: `${place(barL[i])}left:${barX[i]}px` }, String(i + 1), ...(mixed && (!i || bs.nth(i).len !== bs.nth(i - 1).len) ? [H('b', { title: `From here ${bs.nth(i).len} beats in a bar` }, `${bs.nth(i).len}/4`)] : [])));
      if (i < bars) for (let k = 1; k < bs.nth(i).len; k++) inside.push(H('i', { class: 'ctick', style: `top:${barL[i] * ROW + 10}px;left:${X(bs.nth(i).a + k)}px` }));
    }
    const low = slots.map(s => heardAs(s)?.[0] ?? null), down = bassHeights(low.filter((x): x is number => x !== null), BASS - 14);
    const y = (m: number, l: number) => l * ROW + by + down.get(m)!;
    const joins = S('svg', { class: 'cjoins', width: one ? sum : wide, height: lines * ROW, 'aria-hidden': 'true' }); let last: [x: number, y: number, row: number, pitch: number] | null = null;
    slots.forEach((s, i) => {
      const a = startOf(slots, i), z = a + s.beats, c = s.name ? chordOf(s.name) : null, g = gripOf(s), name = s.name ? called(s.name) : '', by = slidBy(slots, i), tied = holdsOn(slots, i);
      for (let b = a; b < z;) {      // (a chord held over a barline: a box in each bar)
        const e = Math.min(z, bs.nth(bs.at(b).i + 1).a), w = X(e - 1e-9) - X(b) - 5, first = b === a, named = b === namedAt(a, s.beats);
        const box = H('div', { class: `cslot${i === at ? ' sel' : ''}${(far !== null || lap) && i >= first0 && i <= end0 ? ' among' : ''}${first && !tied ? '' : ' held'}${e < z || holdsOn(slots, i + 1) ? ' on-over' : ''}${s.name ? '' : ' rest'}${named ? '' : first ? ' push' : ''}${w < 18 + 7.8 * (named ? name || 'rest' : 'held').length ? ' tight' : ''}`, 'data-i': i, ...(s.name ? { 'data-name': s.name, 'data-grip': (g ?? []).map(f => f ?? 'x').join(' ') } : {}), ...(s.key ? { 'data-key': s.key } : {}), ...(first ? { role: 'option', 'aria-selected': String(i >= first0 && i <= end0), 'aria-label': `${s.name ? name : 'A rest'}, ${beatsSaid(s.beats)}` } : { 'aria-hidden': 'true' }), style: `left:${X(b) + 3}px;top:${lineOf(b) * ROW + TOP}px;width:${w}px;height:${TALL}px`,
          title: `${s.name ? name : 'A rest'}, ${beatsSaid(s.beats)}${g ? `, played ${gripText(g)}${by ? ', slid into from the chord before' : tied ? ', held on from the bar before' : ''}. Press it to see it on the neck; drag it to another place; ${keys('shift')} and a click on another chooses all between, ${keys('cmd')} and a click makes it the chord to go to` : ''}` },
          ...(!named ? s.name && !first && w >= 44 ? [H('em', {}, 'held')] : [] : s.name ? [H('b', {}, name)] : [w < 34 ? icon('rest') : H('em', {}, 'rest')]));
        box.addEventListener('pointerdown', ev => grab(ev, i));
        const edge = (start: boolean) => { const h = H('span', { class: `clen${start ? ' a' : ''}`, title: `Drag to ${start ? 'start' : 'end'} it earlier or later; with ${keys('alt')}, by half beats` }); h.addEventListener('pointerdown', ev => stretch(ev, i, start)); box.append(h); };
        // (slid into: a line up or down between the two, as in tab, F295)
        if (first && by) { const v = S('svg', { class: 'cslide', width: 16, height: 18, viewBox: '0 0 16 18', 'aria-hidden': 'true', style: `left:${X(b) - 7.5}px;top:${lineOf(b) * ROW + TOP + TALL / 2 - 9}px` }), d = by > 0 ? 'M3 14L13 4' : 'M3 4L13 14'; v.append(S('path', { d, class: 'under' }), S('path', { d })); inside.push(v); }
        if (first && s.name) edge(true); if (e === z) edge(false);
        const b0 = b, w0 = w; inside.push(box); b = e;
        if (named && i === at && !stop) inside.push(moreOf(s.name ? name : 'the rest', X(b0) + 3, w0, lineOf(b0), lineOf(b0) * ROW + TOP));
      }
      if (low[i] === null || !c) { last = null; return; }
      const n = c.notes.find(m => pcOf(m) === mod(low[i]!, 12));
      for (let b = a; b < z;) {      // (held over the end of a row: on in the next)
        const l = lineOf(b), e = Math.min(z, lineEnd(l)), x0 = X(b) + 3, w = X(e - 1e-9) - X(b) - 5, top = y(low[i]!, l);
        // (its name where it changes and where a row begins, then a line for as long as it stays: F325)
        const on = last && last[2] === l ? last : null, same = on?.[3] === low[i];
        if (on) joins.append(S('line', { class: same ? '' : 'moves', x1: on[0], y1: on[1], x2: x0, y2: top + 7 }));
        last = [x0 + w, top + 7, l, low[i]!]; b = e;
        inside.push(H('div', { class: 'cbassn', style: `left:${x0}px;top:${top}px;width:${w}px`, title: `The lowest note of this shape${n ? `: ${pretty(n)}` : ''}` }, ...(n && !same ? [H('b', {}, pretty(n))] : [])));
      }
    });
    // the repeats, by the signs of print: ‖: and :‖ with how many times, each dragged to another place
    slots.forEach((s, i) => { const r = s.rep; if (!r || slots[i - 1]?.rep === r) return;
      const [a, z] = repeatAt(slots, r), b0 = startOf(slots, a), b1 = startOf(slots, z) + slots[z].beats - 1e-9;
      const sign = (end: boolean) => { const k = S('svg', { width: 13, height: 16, viewBox: '0 0 13 16', 'aria-hidden': 'true' }); k.append(S('path', { d: end ? 'M8.500 0v16' : 'M4.500 0v16', stroke: 'currentColor', 'stroke-width': 1.300 }), ...[5, 11].map(cy => S('circle', { cx: end ? 4 : 9, cy, r: 1.700, fill: 'currentColor' })));
        const g = H('span', { class: 'crepg', title: end ? `Played ${r.n} times. Drag to end it elsewhere` : 'The repeat starts here. Drag to start it elsewhere' }, ...(end ? [H('b', { 'data-n': r.n }, `×${r.n}`)] : []), k); g.addEventListener('pointerdown', ev => bracket(ev, r, end));
        const x = X(end ? b1 : b0), l = lineOf(end ? b1 : b0); return H('div', { class: `crep ${end ? 'z' : 'a'}`, 'data-i': a, style: `${place(l)}left:${x}px` }, g); };
      inside.push(sign(false), sign(true)); });
    // a passage with a strum of its own: a line under its chords, and hanging from its end a tab that opens its strum (F276): below, clear of the marker, the bars' numbers
    // and the chord's own arrow. Not where it would cover the only bass note there: the chord's menu opens the same
    slots.forEach((s, i) => { if (!s.strum || isSilent(s.strum) || slots[i - 1]?.strum === s.strum) return;
      let k = i; while (slots[k + 1]?.strum === s.strum) k++; const a = startOf(slots, i), z = startOf(slots, k) + slots[k].beats;
      for (let b = a; b < z;) { const l = lineOf(b), e = Math.min(z, lineEnd(l)); inside.push(H('i', { class: 'cown', style: `left:${X(b) + 3}px;top:${l * ROW + TOP + TALL + 1}px;width:${X(e - 1e-9) - X(b) - 5}px` })); b = e; }
      const l0 = lineOf(z - 1e-9), x1 = X(z - 1e-9) - 2; if (x1 - Math.max(X(a), barX[barL.indexOf(l0)]) < 52) return;
      const said = `${k > i ? 'These chords have a strum of their own' : 'This chord has a strum of its own'}: ${nameOf(patternOf(s.strum), s.meter ?? meter)}. Click to see or change it`, g = H('button', { type: 'button', class: 'cownb', title: said, 'aria-label': said, style: `left:${x1 - 26}px;top:${l0 * ROW + TOP + TALL + 1}px` }, icon('strum'));
      g.addEventListener('pointerdown', e => e.stopPropagation()); g.addEventListener('click', e => { e.stopPropagation(); halt(); song = { ...song, at: i }; far = k > i ? k : null; draw(); openStrum([i, k]); }); inside.push(g); });
    // the keys, under the bass, in a song that has more than one (F286): each over its own passage, its name in sight as the timeline runs on
    // (found in its chords and not set: in outline, in the same place)
    const heardIn = found(), keyMenu = (r: Stretch): Item[] => [does('Choose its chords', () => { song = { ...song, at: r.from }; far = r.to > r.from ? r.to : null; draw(); tell(); }), does('One key for the whole song', () => { leaveOut(true); if (keyed()) edit(unkeyed, false); else draw(); })];
    (heardIn ?? (keyed() ? keyRuns(slots) : [])).forEach(r => { const a = startOf(slots, r.from), z = startOf(slots, r.to) + slots[r.to].beats, name = keyName(r.key);
      for (let b = a; b < z;) { const l = lineOf(b), e = Math.min(z, lineEnd(l)), k = H('button', { type: 'button', class: `ckey ${r.key.endsWith('m') ? 'minor' : 'major'}${b === a ? ' new' : ''}${heardIn ? ' found' : ''}`, title: heardIn ? `${name}, as its chords are heard. Press it to set the keys or leave them out` : `The key here: ${name}. Press it to choose or change`, style: `left:${X(b) + 3}px;top:${(l + 1) * ROW - 18}px;width:${X(e - 1e-9) - X(b) - 5}px` }, H('span', {}, name)); b = e;
        k.addEventListener('pointerdown', ev => ev.stopPropagation()); k.addEventListener('click', ev => { ev.stopPropagation(); halt(); openMenu(name, [...(heardIn ? [does('Set these keys', () => setKeys(heardIn))] : []), ...keyMenu(r)], ev); }); inside.push(k); } });
    if (!slots.length) inside.push(emptyLine());
    inside.push(joins, H('div', { class: 'cghost', hidden: '' }), H('div', { class: 'chead', ...(slots.length ? {} : { hidden: '' }) }));
    track.replaceChildren(...inside); paint(); head(paused ?? (slots.length ? startOf(slots, Math.max(0, at)) : 0));
    host.changed();
  }
  const emptyLine = () => { const b = H('button', { type: 'button' }, 'open a Guitar Pro or MusicXML file'); const typeB = H('button', { type: 'button' }, 'Type chords'); typeB.addEventListener('click', () => typing()); const tryB = H('button', { type: 'button' }, 'try a song'); tryB.addEventListener('click', () => void tryOne()); b.addEventListener('click', () => pickFile.click()); return H('p', { class: 'cempty' }, typeB, ', press + on a chord on the map, on the neck or in the panel, ', b, ...(host.read().blues ? [] : [', or ', tryB]), '.'); };
  const stand = (h: HTMLElement, beat: number) => { h.style.left = `${X(beat)}px`; h.style.top = `${lineOf(beat) * rowH()}px`; h.style.height = `${rowH()}px`; };
  let moreAt = [0, 0, 0];
  /** the arrow on the chord chosen stands in its middle, or beside the marker where that is in its way: neither covers the other */
  function clearOf(x: number, line: number) {
    const m = track.querySelector<HTMLElement>('.cmore'); if (!m) return; const [a, w, l] = moreAt, mid = a + w / 2;
    m.style.left = `${l === line && Math.abs(mid - x) < 22 ? x + (x > mid ? -22 : 22) : mid}px`; // the side nearer the middle has the more room
  }
  const head = (beat: number, heard = heardAt(song.slots, beat)) => { headAt = beat; float(); const h = track.querySelector<HTMLElement>('.chead'); if (h) { stand(h, beat); clearOf(X(beat), lineOf(beat)); } const t = bar.querySelector('.ctime b'), s = clock(heard); if (t && t.textContent !== s) t.textContent = s; };
  /** each chord in its color on the map: the color code or the key changed, or the timeline was drawn */
  function paint() {
    track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { const n = song.slots[Number(b.dataset.i)]?.name, c = n ? chordOf(n) : null, f = c && host.fill(c);
      b.classList.toggle('filled', !!f); b.style.setProperty('--fill', f ? f[0] : ''); b.style.setProperty('--fill-ink', f ? f[1] : ''); });
    markTo();
  }
  /** the chord of the timeline put in "to" (F303), in the color it has everywhere, for as long as it is there */
  let toSlot: Slot | null = null;
  /** the slot at hand is the chord chosen only while that is the chord on show; else it is the place in the song, marked quietly. Read off the chord
   *  on show each time, never kept, so the timeline cannot say another chord is chosen than the map does (UXC-9) */
  function markAt() { const n = here()?.name, c = n ? chordOf(n) : null, aside = !!c && !stop && !host.shows(c); track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { const me = aside && Number(b.dataset.i) === song.at; b.classList.toggle('aside', me); if (me) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); }); track.querySelector('.cmore')?.classList.toggle('aside', aside); }
  function markTo() { markAt(); const c = toSlot?.name ? chordOf(toSlot.name) : null, on = !!c && host.goes(c); track.querySelectorAll<HTMLElement>('.cslot').forEach(b => b.classList.toggle('to', on && song.slots[Number(b.dataset.i)] === toSlot)); }
  /** ⌘ and a click, or the menu: the chord to go to, from the one chosen; none chosen, it is chosen itself */
  function goThere(i: number, both = false) {
    const s = song.slots[i], c = s?.name ? chordOf(s.name) : null; if (!c) return; if (stop) rest();
    if (!host.any()) { choose(i); return; }
    if (host.change(c, gripOf(s), both)) { toSlot = s; markTo(); }
  }
  /** the slot at hand marked and in sight, without drawing the rest again */
  function mark(i: number, on = false) {
    track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { const me = Number(b.dataset.i) === i; b.classList.toggle('sel', me); if (far === null && !lap) b.classList.remove('among'); if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', String(me)); b.classList.toggle('sounding', me && on); });
    if (on) track.querySelector('.cmore')?.remove();
  }
  const down = (l: number) => { const h = rowH(), t = l * h; if (t < scroll.scrollTop || t + h > scroll.scrollTop + scroll.clientHeight + 1) scroll.scrollTop = t + h > scroll.scrollTop + scroll.clientHeight && t > scroll.scrollTop ? t + h - scroll.clientHeight : t; };
  /** while it plays the view goes with the marker, until the user scrolls it out of sight; in sight again, or by its button, it goes with it once more (F302).
   *  `left`: where the view was put last, so that a scroll that is not this is the user's */
  let follows = true, left = [0, 0], headAt = 0;
  const goWith = (b: number) => { const x = X(b); if (barL[barL.length - 1]) down(lineOf(b)); else if (x > scroll.scrollLeft + scroll.clientWidth - 90 || x < scroll.scrollLeft) scroll.scrollLeft = Math.max(0, x - 60); left = [scroll.scrollLeft, scroll.scrollTop]; };
  /** where the marker is from what is in sight: before it, after it, or 0; `well`: with room for the view to go with it */
  const beside = (b: number, well = false) => { if (barL[barL.length - 1]) { const h = rowH(), t = lineOf(b) * h - scroll.scrollTop, out = well ? 1 : h / 2; return t < -out ? -1 : t + h > scroll.clientHeight + out && t > 0 ? 1 : 0; } const x = X(b) - scroll.scrollLeft; return x < 0 ? -1 : x > scroll.clientWidth - (well ? 90 : 0) ? 1 : 0; };
  const float = () => { const at = song.slots.length ? beside(headAt) : 0; buoy.hidden = !at; if (at) buoy.dataset.side = barL[barL.length - 1] ? (at < 0 ? 'up' : 'down') : at < 0 ? 'left' : 'right'; };
  scroll.addEventListener('scroll', () => { if (stop && Math.abs(scroll.scrollLeft - left[0]) + Math.abs(scroll.scrollTop - left[1]) > 1) { follows = !beside(headAt, true); left = [scroll.scrollLeft, scroll.scrollTop]; } float(); }, { passive: true });
  buoy.addEventListener('click', () => { follows = true; goWith(headAt); float(); el.focus({ preventScroll: true }); });
  const reveal = () => { const s = here(); if (!s) return; if (barL[barL.length - 1]) { down(lineOf(startOf(song.slots, song.at))); return; } const a = X(startOf(song.slots, song.at)), z = a + Math.min(scroll.clientWidth - 40, X(startOf(song.slots, song.at) + s.beats - 1e-9) - a);
    if (a < scroll.scrollLeft) scroll.scrollLeft = Math.max(0, a - 20); else if (z > scroll.scrollLeft + scroll.clientWidth) scroll.scrollLeft = z - scroll.clientWidth + 20; };

  // ---- edited
  /** the chord chosen here is chosen everywhere (F136) */
  const tell = () => { const s = here(), c = s?.name ? chordOf(s.name) : null; follow(); if (c) host.show(c, gripOf(s!)); };
  /** home goes where the song goes: to the key the chord is in, its own or, where the strip has them, the one it is heard in (F286, F367) */
  function follow(i = song.at) { const t = song.slots[i]?.key ?? found()?.find(r => i >= r.from && i <= r.to)?.key, k = t ? keyIn(t) : null; if (k && !host.read().blues && !host.isHome(k)) host.home(k); }
  const keyName = (t: string) => { const k = keyIn(t)!; return `${k.tonic} ${k.kind ? 'minor' : 'major'}`; };
  const endOf = (s: Song) => (s.slots[s.at] ? startOf(s.slots, s.at) + s.slots[s.at].beats : 0);
  /** `mark`: where the marker goes; else it stays at the end of the slot chosen if it stood there, or goes to its start */
  /** `other`: the other end of a passage that stays chosen */
  function edit(f: (s: Song) => Song, say = true, mark?: (to: Song) => number, other: number | null = null, strumming = false) {
    halt(); kept = null; const made = f(song), to = strumming ? made : { ...made, slots: cutLoose(made.slots) }, end = paused !== null && paused === endOf(song); menu = null;
    if (to.slots === song.slots || JSON.stringify(to) === JSON.stringify(song)) { drawBar(); return; }
    past.push(song); if (past.length > 100) past.shift(); next = []; song = to; far = other; paused = !to.slots.length ? null : mark ? mark(to) : end ? endOf(to) : null; keep(); draw(); reveal(); tellOut(); if (say) tell();
  }
  function step(a: Song[], b: Song[]) { const to = a.pop(); if (!to) return; halt();
    const home = homes.get(to), now = host.read().key.tonic; if (home) homes.set(song, now);      // (moved to another key: undone, the key goes back too)
    // (a file's song undone: its count goes with it; a capo put on with a change of key goes with that)
    const f = feels.get(to); if (f) { const now = feel(); feels.set(song, f.meter ? now : { capo: now.capo }); feels.delete(to); ({ meter, bpm, shuffle, strum, title, id } = { ...now, ...f }); setCapo(f.capo); host.capoed(); file.hidden = true; }
    const from = cameFrom.get(to); if (from) cameFrom.set(song, host.where());
    b.push(song); song = to; far = paused = kept = null; keep(); if (home && home !== now) host.move(home); draw(); reveal(); tellOut(); tell(); if (from) host.goTo(from); }
  // in at the marker, which then stands after what was added, so the next one follows it (F159)
  const add = (slots: Slot[], say: boolean, after = false) => { const b = at(); edit(s => (after ? put(s, slots) : putAt(s, slots, b)), say, endOf); };
  // a rest is left with the marker on it, to be filled; a gap closed, with the marker where it closed
  // (a passage as one chord: cleared, taken out, moved in one piece and still chosen then)
  const wipe = () => { const [a, z] = span(); edit(far === null ? clear : x => clearSpan(x, a, z), true, s => startOf(s.slots, s.at)); };
  const carry = (gap: number) => { const [a, z] = span(), n = moveSpan(song, a, z, gap); edit(() => n, true, undefined, far === null ? null : far + n.at - song.at); }, shift = (by: -1 | 1) => { if (song.at < 0) return; const [a, z] = span(); if (by < 0 ? a > 0 : z < song.slots.length - 1) carry(by < 0 ? a - 1 : z + 2); };
  /** copied, put in at the marker; with a passage chosen, after it: never into its middle */
  const paste = () => { if (!clip) return; const [, z] = span(), what = clip, b = far === null ? at() : startOf(song.slots, z) + song.slots[z].beats; edit(s => putPassage(s, what, b), true, endOf); };
  const copy = () => { clip = passage(); };
  /** ⇧ and a click: from the chord chosen, or with none chosen the one at the marker, to this one */
  function reach(i: number) { if (song.at < 0) { const b = at(); kept = paused = null; song = { ...song, at: slotAt(song.slots, b) }; } halt(); far = i === song.at ? null : i; menu = null; const x = scroll.scrollLeft, y = scroll.scrollTop; draw(); scroll.scrollLeft = x; scroll.scrollTop = y; tellOut(); }
  const cut = () => { if (far !== null) { const [a, z] = span(), b = startOf(song.slots, a); edit(x => removeSpan(x, a, z), true, () => b); return; } const b = song.slots.length ? startOf(song.slots, song.at) : 0; if (here()?.name) edit(remove, true, () => b); else edit(x => removeRest(x, meter)); };
  function choose(i: number) { halt(); far = paused = kept = null; song = { ...song, at: Math.max(0, Math.min(song.slots.length - 1, i)) }; draw(); reveal(); tellOut(); tell(); }
  /** a press on a chord without a drag: it is chosen; the one chosen, and on show, is let go, here and in every view (F267), the marker
   *  where it was. The second press of a double click takes nothing back. `own`: it was the one chosen, and nothing was playing */
  let pressed = 0;
  function press(i: number, own: boolean) {
    const c = song.slots[i].name ? chordOf(song.slots[i].name!) : null, twice = performance.now() - pressed < 400; pressed = performance.now();
    if (own && twice) { draw(); return; }
    if (!own || c && !host.shows(c)) { choose(i); return; }
    const b = at(); kept = -1; told = false; paused = from = b; song = { ...song, at: -1 }; draw(); tellOut(); host.letGo();
  }
  const isOwn = (i: number) => i === song.at && far === null && !stop;
  /** the marker put on a beat: where to play from and where the next chord goes. It chooses nothing: the chord chosen, the map and the
   *  panel stay (F266) */
  function place(b: number) { if (far !== null) { far = null; draw(); tellOut(); } kept = song.at; told = false; paused = from = b; drawBar(); head(b); }
  /** the marker after the last chord, where the next one goes (F187) */
  function toEnd() { choose(song.slots.length - 1); from = paused = lengthOf(song.slots); drawBar(); head(paused); }
  // a chord dragged: between two others, or onto a rest; its edges: where it starts and ends (F214). A press without a drag chooses it
  /** ⌥ or Alt held: an edge goes by half beats (F269) */
  let halfway = false;
  function drag(e: PointerEvent, moved: (x: number, far: boolean, y: number) => void, done: (far: boolean) => void) {
    if (e.button || isMacRight(e)) return;
    e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true });
    const x0 = e.clientX, y0 = e.clientY; let far = false, at = x0, atY = y0, turn = 0;
    const tell = () => { const r = track.getBoundingClientRect(); moved(at - r.left, far, atY - r.top); };
    const mv = (v: PointerEvent) => { halfway = v.altKey; at = v.clientX; atY = v.clientY; far ||= Math.abs(at - x0) > 5 || rows && Math.abs(atY - y0) > 5; tell(); };
    // held at either end of the window, the timeline runs on under it (F154)
    const run = () => { turn = requestAnimationFrame(run); if (!far) return; const r = scroll.getBoundingClientRect(), by = Math.min(0, at - r.left - 45) + Math.max(0, at - r.right + 45), was = scroll.scrollLeft, up = Math.min(0, atY - r.top - 14) + Math.max(0, atY - r.bottom + 14), wasY = scroll.scrollTop;
      if (up && rows) scroll.scrollTop += Math.sign(up) * Math.min(10, 1 + Math.abs(up) / 5);
      if (by) scroll.scrollLeft += Math.sign(by) * Math.min(14, 2 + Math.abs(by) / 4); if (scroll.scrollLeft !== was || scroll.scrollTop !== wasY) tell(); };
    turn = requestAnimationFrame(run);
    const end = (v: Event) => { cancelAnimationFrame(turn); removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); done(far && v.type === 'pointerup'); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  function stretch(e: PointerEvent, i: number, start: boolean) {
    if (e.button || e.shiftKey || withCmd(e)) return;
    const own = isOwn(i); halt(); far = null; const was: Song = { ...song, at: i }, a = startOf(song.slots, i), z = a + song.slots[i].beats; let to = was;
    // (the edge goes as far as the hand does, wherever in it it was taken hold of: at half a beat, 11 px, the difference is felt)
    const hold = e.clientX - track.getBoundingClientRect().left - (start ? X(a) : X(z - 1e-9));
    drag(e, (x, far, y) => { if (!far) return; const b = beatAt(x - hold, y), fine = halfway, to0 = fine ? Math.round(b * 2) / 2 : Math.round(b), n0 = start ? z - to0 : to0 - a, n1 = Math.max(n0, fine ? HALF : (start ? z : a) % 1 ? HALF : 1), n = start ? setStart(was, n1) : setLength(was, n1); if (n.slots[n.at].beats === to.slots[to.at].beats) return; to = n; song = n; draw(); },
      ok => { song = was; if (ok) edit(() => to); else press(i, own); });
  }
  /** a repeat's sign dragged: to the nearest edge between two chords, a barline before any other */
  function bracket(e: PointerEvent, rep: Repeat, end: boolean) {
    if (e.button) return;
    halt(); far = null; const was = song, [a, z] = repeatAt(was.slots, rep), edges = [...was.slots.keys(), was.slots.length].map(i => startOf(was.slots, i)); let to = was;
    drag(e, (x, far, y) => { if (!far) return; const b = beatAt(x, y), off = (i: number) => Math.abs(edges[i] - b) + (!onBar(bs, edges[i]) && i < edges.length - 1 ? 0.75 : 0), k = edges.reduce((m, _, i) => (off(i) < off(m) ? i : m), 0);
      const n = repeatSpan(was, rep, end ? a : Math.min(k, z), end ? Math.max(k - 1, a) : z); if (writeSong(n.slots, meter) === writeSong(song.slots, meter)) return; to = n; song = n; draw(); },
      ok => { song = was; if (ok) edit(() => to, false); else { choose(a); repeatMenu(e); } });
  }
  function grab(e: PointerEvent, i: number) {
    if (e.button || isMacRight(e)) return;      // (⌃ and a click is the Mac's right click)
    if (e.shiftKey) { e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); reach(i); return; }
    if (withCmd(e)) { e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); goThere(i); return; }
    const [first, end] = far !== null && i >= span()[0] && i <= span()[1] ? span() : [i, i], group = end > first;      // (one of a passage dragged: all of it)
    const own = isOwn(i), playing = !!stop; let gap: number | null = null, rest: number | null = null, held: HTMLElement | null = null;
    // what is held, lifted off the timeline, goes with the pointer; its place stays as an outline (F154)
    const box = e.currentTarget as HTMLElement, hold = e.clientX - box.getBoundingClientRect().left, holdY = e.clientY - box.getBoundingClientRect().top;
    const wipe = () => track.querySelectorAll('.cdrop, .into').forEach(m => { if (m.classList.contains('cdrop')) m.remove(); else m.classList.remove('into'); });
    drag(e, (x, far, y) => {
      if (!far) return; halt();      // (dragged, it is an edit: the playing stops; only clicked, it goes on from there)
      if (!held) { held = box.cloneNode(true) as HTMLElement; held.classList.add('cheld'); held.removeAttribute('data-i'); if (group) held.replaceChildren(H('b', {}, `${end - first + 1} chosen`)), held.style.minWidth = '76px'; track.append(held); el.classList.add('dragging'); }
      held.style.left = `${x - hold}px`; if (rows) held.style.top = `${y - holdY}px`;
      wipe(); gap = rest = null; track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { if (b !== held && b.dataset.i && +b.dataset.i >= first && +b.dataset.i <= end) b.classList.add('moving'); });
      const { slots } = song, b = beatAt(x, y), k = b >= lengthOf(slots) ? slots.length : slotAt(slots, b), s = slots[k];
      if (!group && s && k !== i && !s.name && slots[i].name) { rest = k; track.querySelectorAll(`.cslot[data-i="${k}"]`).forEach(m => m.classList.add('into')); return; }
      const g = s && b - startOf(slots, k) > s.beats / 2 ? k + 1 : k;
      if (g >= first && g <= end + 1) return;
      gap = g; track.append(H('div', { class: 'cdrop', style: `top:${lineOf(Math.min(startOf(slots, g), lengthOf(slots) - 1e-9)) * rowH() + TOP - 6}px;left:${X(Math.min(startOf(slots, g), lengthOf(slots) - 1e-9)) - 1}px;height:${TALL + 8}px` }));
    }, ok => { wipe(); held?.remove(); el.classList.remove('dragging'); if (!ok) { if (playing && stop) playOn(i); else press(i, own); return; } track.querySelectorAll('.moving').forEach(b => b.classList.remove('moving')); const s = { ...song, at: i }; if (rest !== null) edit(() => moveInto(s, rest!)); else if (gap !== null) { if (group) carry(gap); else edit(() => moveSpan(s, i, i, gap!)); } else if (group) draw(); else choose(i); });
  }
  const repeats = () => { const [a, z] = span(); if (!here()?.rep) edit(x => (far === null ? repeatBar(x, meter) : repeatPassage(x, a, z)), false); };
  /** how many times the repeat the chord chosen is in is played, and the way to take it away */
  const repeatRows = (): (Item | Steps)[] => [{ name: 'Played', icons: ['minus', 'plus'], labels: ['One time fewer', 'One time more'], read: () => { const n = here()?.rep?.n ?? 1; return { text: `${n} times`, less: n > 2, more: n > 1 && n < TIMES }; }, step: by => { const r = here()?.rep; if (r) edit(x => repeatTimes(x, r, r.n + by), false); } },
    does('Take the repeat away', () => { const r = here()?.rep; if (r) edit(x => repeatTimes(x, r, 1), false); })];
  const repeatMenu = (e: At) => openMenu('Repeat', repeatRows(), e);
  const does = (name: string, go: () => void, keys?: string): Item => ({ name, keys, go: () => { go(); el.focus({ preventScroll: true }); } });
  // ---- what is done with the chord chosen, or the passage (F233, F240): one menu, by the arrow on it, a right click, a long press or Enter
  function slotMenu(i: number, e: At, button = '') {
    const s = song.slots[i], c = s.name ? chordOf(s.name) : null, own = gripOf(s), neck = c && host.drawn(c), to = neck && own && neck.join() !== own.join() && plays(neck, c!) ? neck : null, held = clip, copied = !held ? '' : held.length > 1 ? `the ${held.length} copied` : held[0].name ? called(held[0].name) : 'the rest';   // (the neck's shape, before the choice turns the neck to this one)
    const offer = host.offers()[0]; halt();
    const { key: hk, blues } = host.read(), hs = hk.tonic + hk.kind, inKey = (a: number, z: number, name: string): Item[] => { if (blues) return []; const kinds = (kind: '' | 'm'): Item => ({ name: kind ? 'Minor' : 'Major', more: true, go: () => openMenu(name, keysFrom(0, kind).map(x => { const k = x.tonic + kind; return does(keyName(k), () => { edit(q => keySpan(q, a, z, k, hs), false, undefined, far); tell(); }); }), e) }); return [{ name: `${name} …`, more: true, go: () => openMenu(name, [kinds(''), kinds('m')], e) }]; };
    // (to the end of the stretch counted as it is now)
    const inBars: Item = { name: 'The meter from here …', more: true, go: () => openMenu('The meter from here', METERS.map(n => does(`${n}/4`, () => edit(q => meterSpan(q, i, meterRun(q.slots, i)[1], n, meter), false))), e) };
    const many = far !== null && i >= span()[0] && i <= span()[1], move: Steps = { name: 'Move', icons: ['left', 'right'], labels: [`Earlier (${keys('shift', '←')})`, `Later (${keys('shift', '→')})`], read: () => { const [a, z] = span(); return { text: '', less: a > 0, more: z < song.slots.length - 1 }; }, step: shift };
    if (many) { const all = passage(), said = all.some(x => x.name), lone = !all.some(x => x.rep);
      openMenu(`${all.length} chosen`, [...(said ? [does('Play them', () => { loop = false; play(); }), does('Play them round and round', () => { loop = true; play(); })] : []), null, move, ...(lone ? [does('Repeat them', repeats)] : []), ...(said ? [does('Strum them another way', () => openStrum(span())), ...inKey(...span(), 'Their key')] : []),
        null, does('Copy', copy, keys('cmd', 'C')), ...(held ? [does(`Paste ${copied} after them`, paste, keys('cmd', 'V'))] : []), null, ...(said ? [does('Clear: leave rests', wipe, keys('del'))] : []), does('Delete', cut, keys('shift', 'del'))], e, button); return; }
    if (i !== song.at || far !== null || c && !host.shows(c)) choose(i);
    const put = (...xs: Slot[]) => edit(q => putPassage(q, xs, startOf(q.slots, i)), true, endOf), other = c && offer && offer.c.name !== c.name ? offer.c : null, two = s.beats >= 1, early = canPush({ ...song, at: i }), fits = c ? host.fits(c, ...around(i)) : [];
    const length: Steps = { name: 'Length', icons: ['minus', 'plus'], labels: ['Shorter by a beat', 'Longer by a beat, taken from what follows (or type its beats, 1 to 9)'], read: () => { const n = here()?.beats ?? 0; return { text: beatsSaid(n), less: n > HALF, more: n < LONGEST }; }, step: by => edit(x => { const n = here()!.beats; return setLength(x, by > 0 ? (n < 1 ? 1 : n + 1) : n <= 1 ? HALF : n - 1); }) };
    let after = i + 1; while (song.slots[after] && !song.slots[after].name) after++; const next = c ? around(i)[1] : null, change1: Item[] = c && next && next.name !== c.name ? [does(`Show the change to ${called(next.name)}`, () => goThere(after, true))] : [];
    openMenu(c ? called(c.name) : 'Rest', c ? [does('Hear it', () => { playShape(heardAs(s)!, () => {}); }), ...change1, ...(to ? [does(`Use the guitar’s shape: ${gripText(to)}`, () => edit(q => change(q, { name: c.name, grip: to })))] : []),
      ...(other ? [does(`Put ${called(other.name)} in its place`, () => { const { name, grip } = slotOf(other); edit(q => change(q, { name, grip })); })] : []),
      ...(fits.length ? [{ name: 'What else fits here', more: true, go: () => fitMenu(i, fits, e) }] : []),
      null, length, ...(early ? [does(early === 'early' ? 'Push: come in half a beat early' : 'Come in on the beat', () => edit(q => push(q)))] : []), move, ...(two ? [does('Split in two', () => edit(q => split(q, meter), false))] : []), ...(s.rep ? repeatRows() : [does('Repeat this bar', repeats)]), does('Strum it another way', () => openStrum(span())), ...inKey(i, keyRuns(song.slots).find(r => i >= r.from && i <= r.to)?.to ?? song.slots.length - 1, 'The key from here'), inBars,
      null, does('Copy', copy, keys('cmd', 'C')), ...(held ? [does(`Paste ${copied} before it`, () => put(...held))] : []), null, does('Clear: leave a rest', wipe, keys('del')), does('Delete', cut, keys('shift', 'del'))]
      : [...(offer ? [does(`Put ${called(offer.c.name)} here`, () => put(slotOf(offer.c)))] : []), ...(held?.some(x => x.name) ? [does(`Paste ${copied} here`, () => put(...held))] : []), null, length, move, null, does('Delete the rest', cut, keys('del'))], e, button, c ? () => host.about() : undefined);
  }
  /** what else fits here (F246): the chord on either side, rests passed over, and what connects them; a press puts one in, its play
   *  button plays it between the two first */
  function around(i: number): [TypedChord | null, TypedChord | null, TypedChord | null] {
    const near = (k: number, by: 1 | -1): number => { let j = k + by; while (song.slots[j] && !song.slots[j].name) j += by; return j; }, c = (k: number) => (song.slots[k]?.name ? chordOf(song.slots[k].name!) : null), n = near(i, 1);
    return [c(near(i, -1)), c(n), c(near(n, 1))];
  }
  function fitMenu(i: number, fits: Fit[], e: At) {
    const [before, after] = around(i), nm = (c: TypedChord | null) => c && called(c.name), sounds = (c: TypedChord) => { const g = (c === before || c === after) && shapeNear(c, i); return g ? pitches(g) : heardAs({ name: c.name, beats: 4 }); };
    const hear = (c: TypedChord) => { const row = [before, c, after].filter((x): x is TypedChord => !!x); playSong(row.map(x => ({ notes: sounds(x), beats: 2 })), { bpm, meter: 4, from: 0, click: () => false, again: () => false, tick: () => false, done: () => {} }); };
    openMenu(before && after ? `Between ${nm(before)} and ${nm(after)}` : before ? `After ${nm(before)}` : `Before ${nm(after)}`, fits.map(f => ({ ...does(called(f.chord.name), () => { const { name, grip } = slotOf(f.chord); edit(q => change({ ...q, at: i }, { name, grip })); }), note: fitSaid(f, nm(before), nm(after)),
      aside: { label: `Hear ${[nm(before), called(f.chord.name), nm(after)].filter(Boolean).join(' → ')}`, icon: () => playIcon(false), go: () => hear(f.chord) } })), e);
  }
  onMenu(track, e => { const t = e.target as Element, i = Number(t.closest<HTMLElement>('.cslot')?.dataset.i); if (t.closest('.cmore')) { menuHere(); return; } if (!song.slots[i]) return false; slotMenu(i, e); });
  /** the arrow on the chord chosen: a tab over its box (`clearOf` says where), so it covers no name however short the chord is, no bar's number and no repeat's sign */
  function moreOf(name: string, left: number, w: number, line: number, top: number) { moreAt = [left, w, line];
    const g = S('svg', { viewBox: '0 0 12 8', width: 12, height: 8, 'aria-hidden': 'true' }); g.append(S('path', { d: 'M2 1.700 6 6l4-4.300', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    const what = far !== null || lap ? 'the chords chosen' : name, b = H('button', { type: 'button', class: 'cmore', tabindex: '-1', 'aria-haspopup': 'menu', 'aria-label': `What to do with ${what}`, title: `What to do with ${what} (Enter, or a right click)`, style: `left:${left + w / 2}px;top:${top}px` }, g);
    b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); menuHere(); }); return b;
  }
  /** the same menu, under the chord chosen */
  function menuHere() { const b = track.querySelector(`.cslot[data-i="${song.at}"]`); if (!b) return; reveal(); const r = b.getBoundingClientRect(); slotMenu(song.at, { clientX: r.left - 2, clientY: r.bottom + 2, above: r.top - 16, target: b }, 'slot'); }
  // a press anywhere but on a chord: the marker goes to the nearest beat, and follows a drag; under the pointer, a faint one
  // shows where it would land (F152)
  const nearest = (e: PointerEvent) => { const r = track.getBoundingClientRect(); return Math.min(Math.round(beatAt(e.clientX - r.left, e.clientY - r.top)), lengthOf(song.slots)); };
  const ghost = (b: number | null) => { const g = track.querySelector<HTMLElement>('.cghost'); if (!g) return; g.hidden = b === null; if (b !== null) stand(g, b); };
  const free = (e: Event) => song.slots.length > 0 && !(e.target as Element).closest('.cslot, .crepg, .cownb, .ckey');
  track.addEventListener('pointermove', e => ghost(!e.buttons && e.pointerType !== 'touch' && free(e) ? nearest(e) : null));
  track.addEventListener('pointerleave', () => ghost(null));
  track.addEventListener('pointerdown', e => {
    if (!free(e) || e.button) return;
    halt(); ghost(null); let b = nearest(e); head(b);
    drag(e, (x, _, y) => { b = Math.min(Math.round(beatAt(x, y)), lengthOf(song.slots)); head(b); },
      () => place(b));
  });

  // ---- played
  /** a chord clicked, or stepped to, while it plays: it plays on from there (V2C18). Inside the passage that goes round, the passage stays */
  function playOn(i: number) { i = Math.max(0, Math.min(song.slots.length - 1, i)); const was = lap; halt(); if (!was || i < was.a || i > was.z) { far = kept = null; song = { ...song, at: i }; draw(); } play(i); }
  /** `go`: from this chord; else from where it stands */
  function play(go = -1) {
    if (!song.slots.length) return;
    if (far !== null) { const [a, z] = span(); lap = { a, z, at: song.at, far, before: heardAt(song.slots, startOf(song.slots, a)) }; far = null; }
    const end = !lap && paused !== null && paused >= lengthOf(song.slots), b0 = go >= 0 ? startOf(song.slots, go) : end ? 0 : lap ? startOf(song.slots, lap.a) : at(); const on = resume && !end; if (!on) from = b0; resume = false;   // (at the very end: from the top)
    // (a chord that comes in off the beat stands where the shuffle puts it)
    let was = -1, round = 0; follows = true; const on0 = slotAt(song.slots, b0), slots = laidOut(song.slots, { meter, strum, shuffle }), order = lap ? passesOf(slots, lap.a, lap.z) : passes(slots), before = lap?.before ?? 0, p0 = on ? played : lap ? go >= 0 ? order.find(p => p.i === go)!.at : 0 : heardAt(slots, on0 >= 0 && startOf(song.slots, on0) === b0 ? startOf(slots, on0) : b0), plan = timed(song.slots, order, { meter, strum, shuffle }), hows = song.slots.map(how);
    const bars = ruler();
    stop = playSong(plan, { bpm, meter: bars, from: p0, click: () => click, again: () => loop,
      tick: (t, soon) => { const p = passAt(order, t), b = p.start + t - p.at, q = passAt(order, soon), i = q.i; played = t; paused = b; { const s = slots[p.i], own = s.strum ?? strum; light(own, bars.at(b + 1e-6).len, !s.name ? -1 : strokeAt(hows[p.i].strum, bars, p.start, b, !!s.slid && !!plan[order.indexOf(p)].slid)); } follows ||= !beside(b, true); if (follows) goWith(b); head(b, t + before);
        if (i === was && q.round === round) return false; if (i !== was || q.round !== round) turns(i, q.round); round = q.round; if (i === was) return false; was = i; song = { ...song, at: i }; follow(); mark(i, true); const s = song.slots[i], c = s.name ? chordOf(s.name) : null; if (c) host.sound(c, gripOf(s)); return true; },
      done: ended => { stop = null; if (ended) back(); else { unlap(); paused = null; draw(); } } });
    if (!stop) unlap(); drawBar();
  }
  /** in a repeat, which time round it is: 2 of 4 */
  function turns(i: number, round: number) { const r = song.slots[i].rep, a = r ? repeatAt(song.slots, r)[0] : -1;
    track.querySelectorAll<HTMLElement>('.crep.z').forEach(x => { const b = x.querySelector('b')!; b.textContent = Number(x.dataset.i) === a ? `${round} of ${b.dataset.n}` : `×${b.dataset.n}`; }); }
  /** paused where it was, to go on from: Stop then goes back to where it was started, not to the pause */
  let resume = false;
  function halt() { resume = false; unlap(); if (!stop) return; stop(); stop = null; host.sound(null); }
  function pause() { const b = paused; halt(); paused = b; resume = true; draw(); }
  /** paused, and the chord it stands on is shown: while it plays the panel holds still, since no one reads that fast (F289) */
  function rest() { if (stop) { pause(); told = true; tell(); } }
  function toggle() { if (stop) rest(); else play(); }
  function back() { const was = stop; halt(); paused = null; if (song.slots.length && far === null) song = { ...song, at: kept ?? slotAt(song.slots, from) }; if (!was) host.sound(null);
    if (kept === null) { draw(); reveal(); tell(); return; }
    // (started from the marker: back to it, and nothing chosen but what was, F266)
    paused = from; draw(); const x = X(from); if (barL[barL.length - 1]) down(lineOf(from)); else if (x < scroll.scrollLeft || x > scroll.scrollLeft + scroll.clientWidth) scroll.scrollLeft = Math.max(0, x - 60);
    if (told) { if (song.at < 0) host.letGo(); else tell(); } told = false; }

  el.addEventListener('keydown', e => {
    if ((e.target as Element).matches('input, select') || menu) return;
    const k = e.key.toLowerCase(), cmd = withCmd(e), s = here(), onButton = (e.target as Element).closest('button') && k === 'enter';
    if (onButton || e.altKey) return;
    if (cmd && k === 'z') { if (e.shiftKey) step(next, past); else step(past, next); }
    else if (cmd && k === 'y') step(next, past);
    else if (cmd && k === 'c' && s) copy(); else if (cmd && k === 'x' && s) { copy(); cut(); } else if (cmd && k === 'v' && clip) paste();
    else if (cmd || e.metaKey || e.ctrlKey) return;
    // (a letter begins a chord, a number is the beats of the one chosen: F313)
    else if (/^[a-g]$/.test(k)) typing(k.toUpperCase());
    else if (/^[1-9]$/.test(k) && s && far === null) edit(x => setLength(x, Number(k)));
    else if (e.shiftKey && k === 'arrowleft') shift(-1); else if (e.shiftKey && k === 'arrowright') shift(1);
    else if (k === 'escape' && far !== null) choose(song.at);
    else if ((k === 'enter' || k === 'contextmenu' || e.shiftKey && k === 'f10') && s) menuHere();
    else if (song.at < 0 && song.slots.length && (k === 'arrowleft' || k === 'arrowright')) choose(slotAt(song.slots, at()));      // (nothing chosen: the one at the marker)
    else if (k === 'arrowleft' || k === 'arrowright') { const i = song.at + (k === 'arrowleft' ? -1 : 1); if (stop) playOn(i); else choose(i); } else if (k === 'home') choose(0); else if (k === 'end') toEnd();
    else if ((k === 'backspace' || k === 'delete') && s) { if (e.shiftKey || !passage().some(x => x.name)) cut(); else wipe(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  // (in rows, or where one row no longer holds it: laid out again when the window's width, or the room over the neck, changes)
  new ResizeObserver(() => { const w = scroll.clientWidth; if (!stop && w && w !== wide && (rows || over !== tooLong())) requestAnimationFrame(draw); }).observe(scroll);
  return { el, tryOne, rest, capoMenu,
    /** the page opens with this chord chosen: the one in the song that is it, and the shape it has there; one chord is chosen, the same everywhere (DO-15) */
    held: (own: (c: TypedChord) => boolean) => { const is = (s?: Slot) => { const c = s?.name ? chordOf(s.name) : null; return !!c && own(c); }, i = is(here()) ? song.at : song.slots.findIndex(is); if (i >= 0 && i !== song.at) { song = { ...song, at: i }; draw(); } if (i < 0) return null; const s = here(), c = s?.name ? chordOf(s.name) : null; return c && { c, grip: gripOf(s!) }; },
    // (for the tour, F290: a song to finish, going round; a chord changed and heard in its place; the chord sounding; three menus)
    begin(slots: Slot[], as: { bpm: number; strum: string }) { aside(); edit(() => ({ slots, at: slots.length - 1 }), false, endOf); time(4, as.bpm); hand(as.strum, true); headed('', 0); host.capoed(); loop = true; drawBar(); },
    swap(i: number, c: TypedChord) { edit(s => ({ slots: s.slots.map((x, k) => (k === i ? { ...slotOf(c), beats: x.beats } : x)), at: i - 1 }), false, to => startOf(to.slots, i - 1)); play(); },
    now: () => (stop ? song.at : -1), more: () => { menu = 'more'; drawBar(); }, strumming: () => openStrum(null), openFile: () => pickFile.click(), pickAt: choose, at: () => song.at, names: () => song.slots.map(s => s.name ?? ''), gripAt: (i: number) => (song.slots[i] ? gripOf(song.slots[i]) : null), offer(i: number) { choose(i); menuHere(); },
    inRows: () => rows && host.read().open, /** the window's height changed */ fit() { if (rows && host.read().open) scroll.style.height = `${host.height(barL[barL.length - 1] + 1, rowH())}px`; }, linked: linked !== null && song.slots.length > 0, draw, paint, markTo, keep: () => keep(false), /** the address that opens this page with its song */ link: () => address(true), /** stopped, as by the Stop button, and shown so */ hush() { if (stop) back(); }, /** played, or paused where it is: Space, from anywhere (F187) */ toggle, count: () => song.slots.filter(s => s.name).length,
    /** chords put in from anywhere else in the app: where they begin on the very chord chosen here, it is not put in twice (F124) */
    take(cs: TypedChord[]) { const s = here(), on = s?.name ? chordOf(s.name) : null, all = on && cs.length > 1 && sameChord(cs[0], on) ? cs.slice(1) : cs; add(cs.length === 1 ? [slotOf(cs[0])] : all.map(c => ({ name: c.name, beats: meterHere() })), false, all !== cs); },
    /** a form put in, each chord for its part of a bar (F213): in 3/4 a bar of two chords is 2 beats and 1 */
    takeBars(xs: { c: TypedChord; part: number }[]) { let left = 0; add(xs.map(({ c, part }) => { const beats = part === 1 ? meter : left ? left : Math.ceil(meter * part); left = part === 1 || left ? 0 : meter - beats; return { name: c.name, beats }; }), false); },
    /** the chord on the neck, in the shape drawn there */
    addShape(c: TypedChord, grip: Frets | null) { add([{ name: c.name, beats: room(), ...(grip ? { grip } : {}) }], false); },
    /** the timeline's chord, when the neck shows that chord (over whatever bass) in another shape: what the neck's shape can replace */
    canTake(c: TypedChord, grip: Frets): string | null { const s = here(), on = s?.name ? chordOf(s.name) : null, g = s && gripOf(s);
      return on && pcOf(on.root) === pcOf(c.root) && on.name.split('/')[0] === c.name.split('/')[0] && g && g.join() !== grip.join() ? called(on.name) : null; },
    /** the shape the song has for a chord beside the one chosen in it: where it stands nearest, what follows first (F298); null: `main` is not that chord, or the song has it nowhere */
    shapeOf(c: TypedChord, main: TypedChord): Frets | null { const s = here(); return isIn(s, main) || isIn(s, c) ? shapeNear(c, song.at) : null; },
    reshape(c: TypedChord, grip: Frets) { edit(s => change(s, { name: c.name, grip }), false); } };
}
export type Composer = ReturnType<typeof makeComposer>;
