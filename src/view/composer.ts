// The Composer (DO-6, DO-14, COMP-4; F123, F125): the user's own progression in time, over the neck in both views.
// Chords and rests stand on a timeline in beats and bars, each chord with the shape it is played in and, under them, the
// bass line those shapes make. It says what is there and nothing about what it means: a chord's job in the key is a reading,
// and the panel gives it to whoever asks (G12). The chord chosen here is the chord chosen everywhere (F136): the map, the
// neck and the panel follow. Kept in the address, so a link holds it, and in the browser.
import { mod } from '../core/cd';
import { beginnerChordName, chordOf, type Level } from './chordRead';
import type { TypedChord } from './chordText';
import { GRIP_H, gripSvg, gripWidth } from './gripDraw';
import type { Frets } from './grips';
import { tonicName } from './homeMap';
import { playSong } from './play';
import { popup } from './popup';
import { addIcon, sameChord } from './progRow';
import { BPM, change, clear, gripOf, lengthOf, LONGEST, moveInto, moveSong, moveTo, pitches, put, putAt, readSong, remove, setLength, slotAt, startOf, writeSong, type Slot, type Song } from './song';
import { H, S } from './svg';
import { pcOf, pretty } from './theory';
import type { Key } from './transitions';

export interface Offer { c: TypedChord; what: string }
interface Host {
  read(): { key: Key; lv: Level; open: boolean };
  /** what the add button offers: the chord on display, the quick look, the chord in "to" */
  offers(): Offer[];
  /** a chord chosen on the timeline: chosen in every view, in its shape */
  show(c: TypedChord, grip: Frets | null): void;
  /** the chord sounding, on the map and the neck; null when it stops */
  sound(c: TypedChord | null, grip?: Frets | null): void;
  /** the color the chord has on the map in the color code picked, and the ink a name takes over it; null: none (F164) */
  fill(c: TypedChord): [string, string] | null;
  move(tonic: string): void;
  /** what that home is called: E minor, E Dorian, Blues in E */
  called(tonic: string): string;
  /** is there height for the chords' shapes, with the map still readable */
  roomy(): boolean;
  /** its height, or how many chords it holds, changed */
  changed(): void;
}
const STORE = 'tonnetz-row', TEMPO = 92;
const ICON: Record<string, string> = {
  start: 'M4 4v9 #M13 4v9L6.5 8.5z', play: '#M5 3.5l9 5-9 5z', pause: '#M4.6 4h2.6v9H4.6z #M9.8 4h2.6v9H9.8z', stop: '#M4.5 4.5h8v8h-8z',
  loop: 'M3 8V7a3 3 0 0 1 3-3h7M11 1.8 13.4 4 11 6.2M14 9v1a3 3 0 0 1-3 3H4M6 10.8 3.6 13 6 15.2', click: 'M6 3h5l2.5 11h-10zM8.5 10.5 13 4',
  undo: 'M6 3 3 6l3 3M3 6h7a3.5 3.5 0 0 1 0 7H7', redo: 'M11 3l3 3-3 3M14 6H7a3.5 3.5 0 0 0 0 7h3', minus: 'M4 8.5h9', plus: 'M4 8.5h9M8.5 4v9',
  rest: 'M5 2.5l3.6 4-2 2 2.8 3.3c-2.6-1-4 .5-2 2.7 M13.6 6v5 M11.100 8.5h5', clear: 'M6.2 13.5 2.6 9.9a1 1 0 0 1 0-1.4L8 3.100a1 1 0 0 1 1.4 0l4 4a1 1 0 0 1 0 1.4l-5 5z M5.4 5.700l5.3 5.300 M8 13.5h6.5',
  left: 'M10 4h4.200v9H10z M7.200 8.5H2.400 M4.900 6 2.400 8.500 4.900 11', right: 'M7 4H2.800v9H7z M9.800 8.5h4.800 M12.100 6l2.500 2.500-2.500 2.500',
  del: 'M3 4.7h11 M6.5 4.5V3h4v1.5 M4.3 4.7l.7 9.3h7l.7-9.3 M7 7.3v4 M10 7.3v4', shapes: 'M3 4h11 M3 8.5h11 M3 13h11 M6 4v9 M11 4v9',
  more: '#M8.5 2.6a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z #M8.5 7a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z #M8.5 11.4a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z',
};
/** a drawing in the text's color; a path that starts with # is filled */
const icon = (k: string) => { const g = S('svg', { viewBox: '0 0 17 17', width: 18, height: 18, 'aria-hidden': 'true' });
  g.append(...ICON[k].split(/ (?=[M#])/).map(d => S('path', d[0] === '#' ? { d: d.slice(1), fill: 'currentColor' } : { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))); return g; };
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), CMD = MAC ? '⌘' : 'Ctrl+';

export function makeComposer(host: Host) {
  let song: Song = { slots: [], at: -1 }, meter = 4, bpm = TEMPO, loop = false, click = false;
  /** with the chords' shapes or without, as the user chose; null: as there is height for them */
  let wants: boolean | null = null, shapes = true;
  let past: Song[] = [], next: Song[] = [], clip: Slot | null = null, menu: 'add' | 'more' | null = null;
  /** where it was paused, in beats, and the slot it was started from; `stop` while it plays */
  let paused: number | null = null, from = 0, stop: (() => void) | null = null;
  // ---- kept
  const q = new URLSearchParams(location.search), asked = q.get('row'), linked = asked && readSong(asked, 4).length ? asked : null;
  /** a progression that came by a link takes the place of the user's own in the browser only when it is worked on; theirs is kept to go back to */
  let mine = linked === null;
  const time = (m: unknown, b: unknown) => { if (Number(m) === 3) meter = 3; const t = Math.round(Number(b)); if (t) bpm = Math.max(BPM[0], Math.min(BPM[1], t)); };
  const take = (text: string) => { song = { slots: readSong(text, meter), at: 0 }; if (!song.slots.length) song.at = -1; };
  try { const s = JSON.parse(localStorage.getItem(STORE) || '{}'); wants = typeof s.shapes === 'boolean' ? s.shapes : null; if (linked === null) { time(s.meter, s.bpm); take(String(s.row ?? '')); } } catch { /* no storage */ }
  if (linked !== null) { time(q.get('meter'), q.get('bpm')); take(linked); }
  function keep(worked = true) {
    const row = writeSong(song.slots, meter), on = host.read().open && song.slots.length > 0;
    try {
      if (worked && !mine) { mine = true; const old = localStorage.getItem(STORE), r = old && JSON.parse(old).row; if (r && r !== linked) localStorage.setItem(`${STORE}-before`, old); }
      if (mine) localStorage.setItem(STORE, JSON.stringify({ row, meter, bpm, shapes: wants }));
    } catch { /* no storage */ }
    const u = new URL(location.href), set = (k: string, v: string) => { if (on && v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
    set('row', row); set('meter', meter === 4 ? '' : String(meter)); set('bpm', bpm === TEMPO ? '' : String(bpm));
    if (u.href !== location.href) try { history.replaceState(history.state, '', u); } catch { /* the browser limits how often */ }
  }

  // ---- drawn
  const bar = H('div', { class: 'cbar', role: 'toolbar', 'aria-label': 'Composer' }), track = H('div', { class: 'ctrack', role: 'listbox', 'aria-label': 'The progression' }), scroll = H('div', { class: 'cscroll' }, track);
  const lanes = H('div', { class: 'clanes' }), el = H('section', { class: 'composer', 'aria-label': 'Composer', tabindex: '0' }, bar, H('div', { class: 'cwrap' }, lanes, scroll));
  /** what is chosen, said to a screen reader; kept in place while the rest is drawn afresh */
  const live = H('p', { class: 'sr-only', 'aria-live': 'polite' }); el.append(live);
  popup({ el: () => bar.querySelector('.cmenu-host.open'), open: () => !!menu && el.isConnected, close: () => { menu = null; drawBar(); }, back: () => el });
  const here = (): Slot | undefined => song.slots[song.at];
  const called = (n: string) => { const { key, lv } = host.read(); return lv === 'beginner' ? beginnerChordName(n, key) : n; };
  // where each beat stands: a bar is as wide as its shortest chord needs, so every shape can be read
  const EDGE = 10;   // room at the left for the marker on the first beat
  let perBeat: number[] = [], barX: number[] = [EDGE];
  function measure() {
    const bars = Math.max(1, Math.ceil(lengthOf(song.slots) / meter));
    perBeat = Array(bars).fill(shapes ? 46 : 36);
    song.slots.forEach((s, i) => { if (!s.name) return;
      const a = startOf(song.slots, i), k = Math.floor(a / meter), seg = Math.min(s.beats, (k + 1) * meter - a), g = shapes ? gripOf(s) : null;
      perBeat[k] = Math.max(perBeat[k], Math.ceil(Math.max(g ? gripWidth(g) + 9 : 0, called(s.name).length * 9.5 + 16) / seg)); });
    barX = [EDGE]; perBeat.forEach((w, i) => barX.push(barX[i] + w * meter));
  }
  const X = (b: number) => { const k = Math.min(perBeat.length - 1, Math.floor(b / meter)); return barX[k] + (b - k * meter) * perBeat[k]; };
  const beatAt = (x: number) => { let k = barX.findIndex((_, i) => x < barX[i + 1]); if (k < 0) k = perBeat.length - 1; return Math.max(0, k * meter + (x - barX[k]) / perBeat[k]); };

  const btn = (k: string, label: string, go: () => void, o: { cls?: string; on?: boolean; off?: boolean } = {}) => {
    const b = H('button', { type: 'button', class: 'cicon ' + (o.cls ?? ''), title: label, 'aria-label': label.replace(/ \([^)]*\)$/, ''), ...(o.on === undefined ? {} : { 'aria-pressed': String(o.on) }) }, k === 'add' ? addIcon(18) : icon(k));
    b.disabled = !!o.off; 
    // (by the keyboard, the focus stays on the button, drawn afresh; by the pointer, the timeline takes it, with its keys)
    b.addEventListener('click', e => { go(); const again = e.detail ? null : bar.querySelector<HTMLButtonElement>(o.cls === 'play' ? '.cicon.play' : `[aria-label="${b.getAttribute('aria-label')}"]`); (again && !again.disabled ? again : el).focus({ preventScroll: true }); }); return b; };
  function menuOf(kind: 'add' | 'more', b: HTMLElement, items: () => (Node)[]) {
    b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', String(menu === kind));
    return H('span', { class: 'cmenu-host' + (menu === kind ? ' open' : '') }, b, ...(menu === kind ? [H('div', { class: 'cmenu', role: 'menu' }, ...items())] : []));
  }
  const line = (go: () => void, ...kids: (Node | string)[]) => { const b = H('button', { type: 'button', role: 'menuitem' }, ...kids); b.addEventListener('click', go); return b; };
  function drawBar() {
    const s = here(), lone = !s, { key } = host.read();
    const tempo = H('input', { type: 'text', inputmode: 'numeric', class: 'cbpm', 'aria-label': 'Beats a minute', title: 'Tempo: type a number', value: String(bpm) });
    tempo.addEventListener('focus', () => tempo.select());
    tempo.addEventListener('change', () => { const v = Math.round(Number(tempo.value)); if (v) bpm = Math.max(BPM[0], Math.min(BPM[1], v)); tempo.value = String(bpm); keep(); if (stop) { pause(); play(); } else drawBar(); });
    tempo.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { tempo.blur(); el.focus({ preventScroll: true }); } });
    const m = H('select', { class: 'cmeter', 'aria-label': 'Meter', title: 'Meter: beats in a bar' }, ...[3, 4].map(k => H('option', { value: k, ...(k === meter ? { selected: '' } : {}) }, `${k}/4`))) as HTMLSelectElement;
    m.addEventListener('change', () => { halt(); meter = Number(m.value); keep(); draw(); });
    const move = H('select', { class: 'cmove', 'aria-label': 'Move it to another key' }, H('option', { value: '' }, 'Move to another key …'),
      ...[...Array(11).keys()].map(i => tonicName(mod(pcOf(key.tonic) + i + 1, 12), key.kind, key.mode)).map(t => H('option', { value: t }, host.called(t)))) as HTMLSelectElement;
    move.addEventListener('change', () => { const t = move.value; if (!t) return; menu = null; homes.set(song, key.tonic); edit(x => ({ slots: moveSong(x.slots, key.tonic, t), at: x.at }), false); host.move(t); tell(); });
    const link = line(() => { const p = navigator.clipboard?.writeText(location.href), say = (t: string) => { link.textContent = t; }; if (p) p.then(() => say('Link copied'), () => say('Copy it from the address bar')); else say('Copy it from the address bar'); }, 'Copy a link to it');
    // in groups by what they act on (F158): playing, the count, putting in, the chord chosen, history; the view at the right
    const group = (name: string, cls: string, ...kids: Node[]) => H('div', { class: `cgrp ${cls}`, role: 'group', 'aria-label': name }, ...kids);
    bar.replaceChildren(
      group('Play', 'cg-play', btn('start', 'To the start', () => { halt(); choose(0); }, { off: lone }), btn(stop ? 'pause' : 'play', stop ? 'Pause (Space)' : 'Play from here (Space)', toggle, { cls: 'play', off: lone }),
        btn('stop', 'Stop, and back to where it started', back, { off: !stop && paused === null }), btn('loop', 'Loop: play it round and round', () => { loop = !loop; drawBar(); }, { on: loop }),
        H('span', { class: 'ctime', title: 'Time at the marker, and of the whole' }, H('b', {}, clock(at())), ` / ${clock(lengthOf(song.slots))}`)),
      group('Tempo and meter', 'cg-count', H('label', { class: 'ctempo' }, tempo, H('span', { class: 'ck' }, 'bpm')), m, btn('click', 'Metronome', () => { click = !click; drawBar(); if (stop) { pause(); play(); } }, { on: click })),
      group('Add at the marker', 'cg-add', menuOf('add', btn('add', 'Add a chord', () => { menu = menu === 'add' ? null : 'add'; drawBar(); }), () => { const os = host.offers();
        return os.length ? os.map(o => line(() => { menu = null; add([{ name: o.c.name, beats: meter }], true); }, H('b', {}, called(o.c.name)), H('span', {}, o.what))) : [H('p', {}, 'Pick a chord on the map, or type one in the Chord box.')]; }),
        btn('rest', 'Insert a rest', () => add([{ name: null, beats: meter }], true))),
      group('The chord chosen', 'cg-chord' + (lone ? '' : ' on'), btn('left', 'Move it earlier, before the one at its left (⇧←)', () => edit(x => moveTo(x, x.at - 1)), { off: lone || song.at < 1 }), btn('right', 'Move it later, after the one at its right (⇧→)', () => edit(x => moveTo(x, x.at + 2)), { off: lone || song.at >= song.slots.length - 1 }),
        btn('minus', 'Shorter by a beat', () => edit(x => setLength(x, s!.beats - 1)), { off: lone || s.beats < 2 }), H('span', { class: 'cbeats' }, H('b', {}, s ? String(s.beats) : '–'), s?.beats === 1 ? 'beat' : 'beats'),
        btn('plus', 'Longer by a beat, taken from what follows', () => edit(x => setLength(x, s!.beats + 1)), { off: lone || s.beats >= LONGEST }),
        btn('clear', 'Clear: leave a rest, so what follows keeps its beat (⌫)', () => wipe(), { off: !s?.name }), btn('del', 'Delete: take it out and close the gap (⇧⌫)', () => cut(), { off: lone })),
      group('History', 'cg-past', btn('undo', `Undo (${CMD}Z)`, () => step(past, next), { off: !past.length }), btn('redo', `Redo (${MAC ? '⇧⌘Z' : 'Ctrl+Shift+Z'})`, () => step(next, past), { off: !next.length })),
      H('span', { class: 'cgap' }), group('View and more', 'cg-view', btn('shapes', shapes ? 'Hide the chords’ shapes: names only' : 'Show the chords’ shapes', () => { wants = !shapes; keep(false); draw(); }, { on: shapes }),
        menuOf('more', btn('more', 'More: another key, a link, start again', () => { menu = menu === 'more' ? null : 'more'; drawBar(); }), () => [...(lone ? [] : [move, link]), ...(before() ? [line(() => { const b = before()!; menu = null; time(b.meter, b.bpm); edit(() => ({ slots: readSong(b.row, meter), at: 0 })); try { localStorage.removeItem(`${STORE}-before`); } catch { /* no storage */ } drawBar(); }, 'Your own, from before the link')] : []), line(() => { menu = null; edit(() => ({ slots: [], at: -1 })); }, 'Take everything out')])));
  }
  const before = (): { row: string; meter?: number; bpm?: number } | null => { try { const b = JSON.parse(localStorage.getItem(`${STORE}-before`) ?? 'null'); return b?.row ? b : null; } catch { return null; } };
  /** the home a progression was in before it was moved to another, for undo */
  const homes = new WeakMap<Song, string>();
  const tellOut = () => { const s = here(); live.textContent = !s ? 'Empty' : `${s.name ? called(s.name) : 'A rest'}, ${s.beats} beat${s.beats > 1 ? 's' : ''}, bar ${Math.floor(startOf(song.slots, song.at) / meter) + 1}`; };
  /** beats as time at the tempo, as a player's transport shows it (F155): 0:05 */
  const clock = (beats: number) => { const s = Math.floor(beats * 60 / bpm + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const at = () => paused ?? (song.slots.length ? startOf(song.slots, song.at) : 0);
  const TOP = 20, BASS = 40;
  function draw() {
    if (!host.read().open) { host.changed(); return; }
    shapes = wants ?? host.roomy(); drawBar(); measure();
    const { slots, at } = song, tall = shapes ? GRIP_H + 21 : 30, by = TOP + tall + 7, bars = perBeat.length, inside: (Node)[] = [];
    el.classList.toggle('names', !shapes);
    lanes.replaceChildren(H('span', { style: `top:${by + 12}px`, title: 'The lowest note of each shape, higher where it is higher in pitch' }, 'Bass'));
    track.style.width = `${barX[bars] + 40}px`; track.style.height = `${by + BASS + 6}px`;
    for (let i = 0; i <= bars; i++) {
      inside.push(H('div', { class: 'cline' + (i === bars ? ' end' : ''), style: `left:${barX[i]}px` }, ...(i < bars ? [String(i + 1)] : [])));
      if (i < bars) for (let k = 1; k < meter; k++) inside.push(H('i', { class: 'ctick', style: `left:${X(i * meter + k)}px` }));
    }
    const low = slots.map(s => { const g = gripOf(s); return g ? pitches(g)[0] : null; }), known = low.filter((x): x is number => x !== null), lo = Math.min(...known), hi = Math.max(...known);
    const y = (m: number) => by + 4 + (hi === lo ? 10 : (hi - m) / (hi - lo) * (BASS - 22));
    const joins = S('svg', { class: 'cjoins', width: barX[bars], height: by + BASS, 'aria-hidden': 'true' }); let last: [number, number] | null = null;
    slots.forEach((s, i) => {
      const a = startOf(slots, i), z = a + s.beats, c = s.name ? chordOf(s.name) : null, g = gripOf(s), name = s.name ? called(s.name) : '';
      for (let b = a; b < z;) {      // (a chord held over a barline: a box in each bar)
        const e = Math.min(z, (Math.floor(b / meter) + 1) * meter), w = X(e - 1e-9) - X(b) - 5, first = b === a, side = shapes && g && w > gripWidth(g) + name.length * 13 + 34;
        const box = H('div', { class: `cslot${i === at ? ' sel' : ''}${first ? '' : ' held'}${e < z ? ' on-over' : ''}${side ? ' side' : ''}${s.name ? '' : ' rest'}`, 'data-i': i, ...(first ? { role: 'option', 'aria-selected': String(i === at), 'aria-label': `${s.name ? name : 'A rest'}, ${s.beats} beat${s.beats > 1 ? 's' : ''}` } : { 'aria-hidden': 'true' }), style: `left:${X(b) + 3}px;top:${TOP}px;width:${w}px;height:${tall}px`,
          title: `${s.name ? name : 'A rest'}, ${s.beats} beat${s.beats > 1 ? 's' : ''}${s.name ? '. Drag it to another place' : ''}` },
          ...(!first ? s.name ? [H('em', {}, 'held')] : [] : s.name ? [H('b', {}, name), ...(shapes ? [g && c ? gripSvg(g, c) : H('em', {}, 'no shape')] : [])] : [H('em', {}, 'rest')]));
        box.addEventListener('pointerdown', ev => grab(ev, i));
        if (e === z) { const h = H('span', { class: 'clen', title: 'Drag to change its length' }); h.addEventListener('pointerdown', ev => stretch(ev, i)); box.append(h); }
        inside.push(box); b = e;
      }
      if (low[i] === null || !c) { last = null; return; }
      const x0 = X(a) + 3, w = X(z - 1e-9) - X(a) - 5, top = y(low[i]!), n = c.notes.find(m => pcOf(m) === mod(low[i]!, 12));
      if (last) joins.append(S('line', { x1: last[0], y1: last[1], x2: x0, y2: top + 8 }));
      last = [x0 + w, top + 8];
      inside.push(H('div', { class: 'cbassn', style: `left:${x0}px;top:${top}px;width:${w}px`, title: 'The lowest note of this shape' }, n ? pretty(n) : ''));
    });
    if (!slots.length) inside.push(H('p', { class: 'cempty' }, 'Add a chord here, or press + on a chord on the map, on the neck or in the panel.'));
    inside.push(joins, H('div', { class: 'cghost', hidden: '' }), H('div', { class: 'chead', ...(slots.length ? {} : { hidden: '' }) }));
    track.replaceChildren(...inside); paint(); head(paused ?? (slots.length ? startOf(slots, at) : 0));
    host.changed();
  }
  const head = (beat: number) => { const h = track.querySelector<HTMLElement>('.chead'); if (h) h.style.left = `${X(beat)}px`; const t = bar.querySelector('.ctime b'), s = clock(beat); if (t && t.textContent !== s) t.textContent = s; };
  /** each chord in its color on the map: the color code or the key changed, or the timeline was drawn */
  function paint() {
    track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { const n = song.slots[Number(b.dataset.i)]?.name, c = n ? chordOf(n) : null, f = c && host.fill(c);
      b.classList.toggle('filled', !!f); b.style.setProperty('--fill', f ? f[0] : ''); b.style.setProperty('--fill-ink', f ? f[1] : ''); });
  }
  /** the slot at hand marked and in sight, without drawing the rest again */
  function mark(i: number, on = false) {
    track.querySelectorAll<HTMLElement>('.cslot').forEach(b => { const me = Number(b.dataset.i) === i; b.classList.toggle('sel', me); if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', String(me)); b.classList.toggle('sounding', me && on); });
  }
  const reveal = () => { const s = here(); if (!s) return; const a = X(startOf(song.slots, song.at)), z = a + Math.min(scroll.clientWidth - 40, X(startOf(song.slots, song.at) + s.beats - 1e-9) - a);
    if (a < scroll.scrollLeft) scroll.scrollLeft = Math.max(0, a - 20); else if (z > scroll.scrollLeft + scroll.clientWidth) scroll.scrollLeft = z - scroll.clientWidth + 20; };

  // ---- edited
  /** the chord chosen here is chosen everywhere (F136) */
  const tell = () => { const s = here(), c = s?.name ? chordOf(s.name) : null; if (c) host.show(c, gripOf(s!)); };
  const endOf = (s: Song) => (s.slots.length ? startOf(s.slots, s.at) + s.slots[s.at].beats : 0);
  /** `mark`: where the marker goes; else it stays at the end of the slot chosen if it stood there, or goes to its start */
  function edit(f: (s: Song) => Song, say = true, mark?: (to: Song) => number) {
    halt(); const to = f(song), end = paused !== null && paused === endOf(song); menu = null;
    if (to.slots === song.slots || JSON.stringify(to) === JSON.stringify(song)) { drawBar(); return; }
    past.push(song); if (past.length > 100) past.shift(); next = []; song = to; paused = !to.slots.length ? null : mark ? mark(to) : end ? endOf(to) : null; keep(); draw(); reveal(); tellOut(); if (say) tell();
  }
  function step(a: Song[], b: Song[]) { const to = a.pop(); if (!to) return; halt();
    const home = homes.get(to), now = host.read().key.tonic; if (home) homes.set(song, now);      // (moved to another key: undone, the key goes back too)
    b.push(song); song = to; paused = null; keep(); if (home && home !== now) host.move(home); draw(); reveal(); tellOut(); tell(); }
  // in at the marker, which then stands after what was added, so the next one follows it (F159)
  const add = (slots: Slot[], say: boolean, after = false) => { const b = at(); edit(s => (after ? put(s, slots) : putAt(s, slots, b)), say, endOf); };
  // a rest is left with the marker on it, to be filled; a gap closed, with the marker where it closed
  const wipe = () => edit(clear, true, s => startOf(s.slots, s.at)), cut = () => { const b = song.slots.length ? startOf(song.slots, song.at) : 0; edit(remove, true, () => b); };
  function choose(i: number) { halt(); paused = null; song = { ...song, at: Math.max(0, Math.min(song.slots.length - 1, i)) }; draw(); reveal(); tellOut(); tell(); }
  // a chord dragged: between two others, or onto a rest; its right edge: its length. A press without a drag chooses it
  function drag(e: PointerEvent, moved: (x: number, far: boolean) => void, done: (far: boolean) => void) {
    if (e.button) return;
    e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true });
    const x0 = e.clientX; let far = false, at = x0, turn = 0;
    const tell = () => moved(at - track.getBoundingClientRect().left, far);
    const mv = (v: PointerEvent) => { at = v.clientX; far ||= Math.abs(at - x0) > 5; tell(); };
    // held at either end of the window, the timeline runs on under it (F154)
    const run = () => { turn = requestAnimationFrame(run); if (!far) return; const r = scroll.getBoundingClientRect(), by = Math.min(0, at - r.left - 45) + Math.max(0, at - r.right + 45), was = scroll.scrollLeft;
      if (by) scroll.scrollLeft += Math.sign(by) * Math.min(14, 2 + Math.abs(by) / 4); if (scroll.scrollLeft !== was) tell(); };
    turn = requestAnimationFrame(run);
    const end = (v: Event) => { cancelAnimationFrame(turn); removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); done(far && v.type === 'pointerup'); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  function stretch(e: PointerEvent, i: number) {
    if (e.button) return;
    halt(); const was: Song = { ...song, at: i }, a = startOf(song.slots, i); let to = was;
    drag(e, (x, far) => { if (!far) return; const n = setLength(was, beatAt(x) - a); if (n.slots[i]?.beats === to.slots[i]?.beats) return; to = n; song = n; draw(); },
      ok => { song = was; if (ok) edit(() => to); else choose(i); });
  }
  function grab(e: PointerEvent, i: number) {
    if (e.button) return;
    halt(); let gap: number | null = null, rest: number | null = null, held: HTMLElement | null = null;
    // what is held, lifted off the timeline, goes with the pointer; its place stays as an outline (F154)
    const box = e.currentTarget as HTMLElement, hold = e.clientX - box.getBoundingClientRect().left;
    const wipe = () => track.querySelectorAll('.cdrop, .into').forEach(m => { if (m.classList.contains('cdrop')) m.remove(); else m.classList.remove('into'); });
    drag(e, (x, far) => {
      if (!far) return;
      if (!held) { held = box.cloneNode(true) as HTMLElement; held.classList.add('cheld'); held.removeAttribute('data-i'); track.append(held); el.classList.add('dragging'); }
      held.style.left = `${x - hold}px`;
      wipe(); gap = rest = null; track.querySelectorAll<HTMLElement>(`.cslot[data-i="${i}"]`).forEach(b => b.classList.add('moving'));
      const { slots } = song, b = beatAt(x), k = b >= lengthOf(slots) ? slots.length : slotAt(slots, b), s = slots[k];
      if (s && k !== i && !s.name && slots[i].name) { rest = k; track.querySelectorAll(`.cslot[data-i="${k}"]`).forEach(m => m.classList.add('into')); return; }
      const g = s && b - startOf(slots, k) > s.beats / 2 ? k + 1 : k;
      if (g === i || g === i + 1) return;
      gap = g; track.append(H('div', { class: 'cdrop', style: `left:${X(Math.min(startOf(slots, g), lengthOf(slots) - 1e-9)) - 1}px;height:${(shapes ? GRIP_H + 21 : 30) + 8}px` }));
    }, ok => { wipe(); held?.remove(); el.classList.remove('dragging'); if (!ok) { choose(i); return; } track.querySelectorAll('.moving').forEach(b => b.classList.remove('moving')); const s = { ...song, at: i }; if (rest !== null) edit(() => moveInto(s, rest!)); else if (gap !== null) edit(() => moveTo(s, gap!)); else choose(i); });
  }
  // a press anywhere but on a chord: the marker goes to the nearest beat, and follows a drag; under the pointer, a faint one
  // shows where it would land (F152)
  const nearest = (clientX: number) => Math.min(Math.round(beatAt(clientX - track.getBoundingClientRect().left)), lengthOf(song.slots));
  const ghost = (b: number | null) => { const g = track.querySelector<HTMLElement>('.cghost'); if (!g) return; g.hidden = b === null; if (b !== null) g.style.left = `${X(b)}px`; };
  const free = (e: Event) => song.slots.length > 0 && !(e.target as Element).closest('.cslot');
  track.addEventListener('pointermove', e => ghost(!e.buttons && e.pointerType !== 'touch' && free(e) ? nearest(e.clientX) : null));
  track.addEventListener('pointerleave', () => ghost(null));
  track.addEventListener('pointerdown', e => {
    if (!free(e) || e.button) return;
    halt(); ghost(null); let b = nearest(e.clientX); head(b);
    drag(e, x => { b = Math.min(Math.round(beatAt(x)), lengthOf(song.slots)); head(b); },
      () => { choose(slotAt(song.slots, b)); paused = b; from = b; drawBar(); head(b); });
  });

  // ---- played
  function play() {
    if (!song.slots.length) return;
    const end = paused !== null && paused >= lengthOf(song.slots), b0 = end ? 0 : at(); if (end || !resume) from = b0; resume = false;   // (at the very end: from the top)
    let was = -1;
    stop = playSong(song.slots.map(s => { const g = gripOf(s); return { notes: g && pitches(g), beats: s.beats }; }), { bpm, meter, from: b0, click: () => click, again: () => loop,
      tick: (b, soon) => { paused = b; head(b); const i = slotAt(song.slots, soon), x = X(b) - scroll.scrollLeft; if (x > scroll.clientWidth - 90 || x < 0) scroll.scrollLeft = Math.max(0, X(b) - 60);
        if (i === was) return false; was = i; song = { ...song, at: i }; mark(i, true); const s = song.slots[i], c = s.name ? chordOf(s.name) : null; if (c) host.sound(c, gripOf(s)); return true; },
      done: ended => { stop = null; if (ended) back(); else { paused = null; draw(); } } });
    drawBar();
  }
  /** paused where it was, to go on from: Stop then goes back to where it was started, not to the pause */
  let resume = false;
  function halt() { resume = false; if (!stop) return; stop(); stop = null; host.sound(null); }
  function pause() { const b = paused; halt(); paused = b; resume = true; draw(); }
  function toggle() { if (stop) { pause(); tell(); } else play(); }
  function back() { const was = stop; halt(); paused = null; if (song.slots.length) song = { ...song, at: slotAt(song.slots, from) }; if (!was) host.sound(null); draw(); reveal(); tell(); }

  el.addEventListener('keydown', e => {
    if ((e.target as Element).matches('input, select') || menu) return;
    const k = e.key.toLowerCase(), cmd = MAC ? e.metaKey : e.ctrlKey, s = here(), onButton = (e.target as Element).closest('button') && (k === ' ' || k === 'enter');
    if (onButton || e.altKey) return;
    if (cmd && k === 'z') { if (e.shiftKey) step(next, past); else step(past, next); }
    else if (cmd && k === 'y') step(next, past);
    else if (cmd && k === 'c' && s) clip = s; else if (cmd && k === 'x' && s) { clip = s; cut(); } else if (cmd && k === 'v' && clip) add([clip], true);
    else if (cmd || e.metaKey || e.ctrlKey) return;
    else if (e.shiftKey && k === 'arrowleft') { if (song.at > 0) edit(x => moveTo(x, x.at - 1)); } else if (e.shiftKey && k === 'arrowright') { if (s && song.at < song.slots.length - 1) edit(x => moveTo(x, x.at + 2)); }
    else if (k === ' ') toggle(); else if (k === 'arrowleft') choose(song.at - 1); else if (k === 'arrowright') choose(song.at + 1); else if (k === 'home') choose(0); else if (k === 'end') choose(song.slots.length - 1);
    else if ((k === 'backspace' || k === 'delete') && s) { if (e.shiftKey || !s.name) cut(); else wipe(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  return { el, /** the window's height changed: with or without the shapes */ fit() { if (host.read().open && !stop && shapes !== (wants ?? host.roomy())) draw(); }, linked: linked !== null && song.slots.length > 0, draw, paint, keep: () => keep(false), halt, count: () => song.slots.filter(s => s.name).length,
    /** chords put in from anywhere else in the app: where they begin on the very chord chosen here, it is not put in twice (F124) */
    take(cs: TypedChord[]) { const s = here(), on = s?.name ? chordOf(s.name) : null, all = on && cs.length > 1 && sameChord(cs[0], on) ? cs.slice(1) : cs; add(all.map(c => ({ name: c.name, beats: meter })), false, all !== cs); },
    /** the chord on the neck, in the shape drawn there */
    addShape(c: TypedChord, grip: Frets | null) { add([{ name: c.name, beats: meter, ...(grip ? { grip } : {}) }], false); },
    /** the timeline's chord, when the neck shows that chord (over whatever bass) in another shape: what the neck's shape can replace */
    canTake(c: TypedChord, grip: Frets): string | null { const s = here(), on = s?.name ? chordOf(s.name) : null, g = s && gripOf(s);
      return on && pcOf(on.root) === pcOf(c.root) && on.name.split('/')[0] === c.name.split('/')[0] && g && g.join() !== grip.join() ? called(on.name) : null; },
    reshape(c: TypedChord, grip: Frets) { edit(s => change(s, { name: c.name, grip }), false); } };
}
export type Composer = ReturnType<typeof makeComposer>;
