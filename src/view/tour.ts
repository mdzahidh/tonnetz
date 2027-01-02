// The way in for someone who has never seen such a map (F290, F357, USER-4): three chords of a song they know are in, one is missing; they find it on the map, hear it, and are
// left with a question the map answers. Then the app itself is the answer, a press at a time: the panel, the move, the neck, another shape. The app does all of it as it always
// does. Then what it was all about: the map, that it has no end, and that the fretboard is that map, each in a short film (F413, book/films.ts); and ways on. This only says what to press, lights it, and stays out of the way: a card over everything, moved where the user wants it (F354). Fetched after the page.
import './tour.css';
import { chordOf, type TypedChord } from '../models/chordText';
import type { Composer } from './composer';
import { soonPlayed } from './guitars';
import { addIcon, drawn, SWAP_IN } from './progRow';
import type { Frets } from '../models/grips';
import { playShape } from './play';
import { pitches } from '../models/pitch';
import { chordsOf, PROGRESSIONS } from './progressions';
import { readGrip, usualGrip } from '../models/instrument';
import { closeButton, H, S } from './svg';
import type { FilmName } from '../book/films';

export interface TourHost { wrap: HTMLElement; svg: SVGElement; /** the corners of a chord's triangle by home, as the map draws it now */ corners(name: string): string | null;
  /** A minor is home, nothing is chosen, the Composer and the neck are open and the panel out of the way; and, over, as it was */ begin(): void; end(): void; /** the panel folded, without its being the user's choice */ fold(): void; /** the chord on show */ shown(): string; /** the map slid just enough for this part of it to be in sight, clear of the card */ look(box: [number, number, number, number], over: DOMRect): void;
  shape(c: TypedChord, grip: Frets | null): void; composer: Composer; /** the songs a player knows, in the panel */ songs(): void; /** the Chord box, empty, to write in */ type(): void; /** the book, at the map or at a place of its own */ book(at?: string): void; /** what the app keeps and sends, on the version's card (F385) */ privacy(): void }

const SEEN = 'tonnetz-tour';
/** the song: four chords, two beats each, round and round; the last is the one to find. The chords are the library's and the models', and so are their shapes (SAY-12) */
export const SONG = chordsOf(PROGRESSIONS.find(p => p.name === 'Andalusian cadence')!, 'A').map(c => c.name);
export const FIND = 'E', WITHOUT = 'Em', BACK = 'E7', HOME = 'Am';
/** at the song's own pace, with its swing */
export const TIME = { bpm: 172, strum: 'D-DUD-DU' };
/** what each card says, and asks */
export const SAY = {
  find: ['Three chords of a famous song. One is missing.', 'Click E.'],
  add: ['That’s the one.', 'Now add it: press'],
  play: ['Now hear it go round.', 'Press the play button or hit the Space bar.'],
  tease: ['Sounds familiar? Hit the Road Jack!', 'Did you notice? E has a G♯, outside the A minor scale. Yet it leads home so smoothly.', 'Hear it without: click Em.'],
  without: ['G♯ fell to G, back in the scale, and most of the pull home went with it.', 'Bring it back, stronger.'],
  why: ['There it is. Why does E7 pull home like that? The map knows.', 'Open the panel: click Chord/Note.'],
  goes: ['Where E7 likes to go, home first.', 'Click Am.'],
  move: ['E stays. G♯ and B rise one fret, D falls two. Nothing jumps: that’s why it’s so smooth.', 'See it on the guitar: press Transition.'],
  hand: ['The same move, finger by finger.', 'Now open E7: beside its name, press'],
  shape: ['One chord, many shapes, all over the neck.', 'Pick another and hear it.'],
  thin: ['That one has no low E, and the song’s bass walks down to it.', 'Try another shape.'],
  away: [`Looking around? Good. This part is about ${BACK} going home to ${HOME}.`, 'Come back when you like.'],
  put: ['Nice. How would the song sound with that one?', 'Put it in: press'],
  again: ['Your E7 is in the song.', 'Play it again. Press play, or hit the Space bar.'],
  heard: ['Did you hear the difference? The same E7, with its D an octave higher.', 'Listen as long as you like.'],
  world: ['Every chord you just played is on one map. Chords that touch share notes.', 'To explore is to step from one to the next, and listen.'],
  round: ['Walk off any edge, and you come back at the other side.', 'The map has no end. Drag it to turn it.'],
  neck: ['Your fretboard is this same map, taped on a fret at a time. Then strings 1 and 2 are tuned, as yours are.', 'One picture, two ways to see it.'],
  end: ['Now it’s yours. It opens Guitar Pro and MusicXML files too.', 'Where to first?'],
  local: ['It all runs in your browser: your files and songs stay on your computer.'],
};

const one = (q: string, has = (_: HTMLElement) => true) => [...document.querySelectorAll<HTMLElement>(q)].find(e => e.getBoundingClientRect().width > 0 && has(e)) ?? null;
const said = (e: HTMLElement) => (e.textContent ?? '').trim();
/** something a step starts from: is it so, and what makes it so */
type Need = [is: () => boolean, make: () => void];
/** a step: its words; how things stand as it begins, put so whichever way it is come to, forward or back (F361); what stands in the light; what to press, aglow, on the page or a
 *  chord on the map; and how it is known to be done */
interface Step { say: string[]; from: Need[]; /** what its words are about: while it is not so, the card does not say them (F370) */ about?: Need[]; lit: () => (Element | null)[]; press?: () => HTMLElement | null; chord?: string; done?(): boolean; /** done once the song has gone round */ round?: true; /** the sign to press, as it looks there, after the words */ sign?: () => Node; button?: [string, () => void]; /** chords to show on the map, not to press (F413) */ all?: string[]; /** a short film on the card, and where the book has it at length (F413) */ film?: [FilmName, string] }

export function makeTour(host: TourHost) {
  const c = host.composer, LAST = SONG.length - 1;
  const card = H('div', { class: 'tour', role: 'region', 'aria-label': 'A tour in a minute', hidden: '' }), body = H('div', { class: 'tour-body', 'aria-live': 'polite' }), glow = S('g', { class: 'tour-glow' });
  // (the screen over the app: dark but for what the step is about, the light fading into it, and nothing to a click, F355)
  const holes = S('g', { filter: 'url(#tour-soft)' }), mask = S('mask', { id: 'tour-holes', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: '100%', height: '100%' }), soft = S('filter', { id: 'tour-soft', filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: '100%', height: '100%' }), dim = S('svg', { class: 'tour-dim', 'aria-hidden': 'true' });
  soft.append(S('feGaussianBlur', { stdDeviation: 11 })); mask.append(S('rect', { width: '100%', height: '100%', fill: '#fff' }), holes); dim.append(soft, mask, S('rect', { class: 'dark', width: '100%', height: '100%', mask: 'url(#tour-holes)' })); document.body.append(dim);
  const point = S('svg', { class: 'tour-point', 'aria-hidden': 'true' }); document.body.append(point); let ringed = '';
  const shut = closeButton('Close the tour'), grip = H('button', { type: 'button', class: 'tour-grip', title: 'Move this card: drag it, or use the arrow keys', 'aria-label': 'Move this card: drag it, or use the arrow keys' }); shut.addEventListener('click', close); card.append(shut, grip, body); document.body.append(card);
  let at = -1, round = false, clock = 0, until = 0, /** the chord picked and not yet added, and how many the song had */ held: { c: TypedChord; grip: Frets | null; had: number } | null = null, /** the shape E7 had on the neck */ was = '', /** the user is elsewhere than the step: since when, and whether the card says so */ strayed = 0, astray = false, /** the step stands as it begins; how often that was tried */ set = false, tries = 0, /** as far as the user has been: the arrow goes on no further, what is new is theirs to do */ top = 0, /** the circle round what to press, when asked for (F362) */ pointing = false, /** where the user put the card; null: the map's corner */ put: [number, number] | null = null, /** out of the way of what is shown, for this step only */ aside: [number, number] | null = null;
  const seen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* no storage */ } };
  const button = (text: string, go: () => void, cls = 'btn') => { const b = H('button', { type: 'button', class: cls }, text); b.addEventListener('click', go); return b; };
  /** the film on the card, while it is there */
  let showing: { stop(): void } | null = null; const dark = () => { showing?.stop(); showing = null; };
  function tell(...kids: (Node | string)[]) { dark(); body.replaceChildren(...kids); card.hidden = false; place(); }
  // ---- the card, over every pane, where the user puts it, always whole in the window (F354)
  function place() {
    if (card.hidden) return; const w = host.wrap.getBoundingClientRect(), r = card.getBoundingClientRect(), [x, y] = aside ?? (steps[at]?.film ? [(innerWidth - r.width) / 2, (innerHeight - r.height) / 2] : put) ?? [w.left + 14, w.top + 58], to = (v: number, max: number) => `${Math.round(Math.max(4, Math.min(v, max - 4)))}px`;
    card.style.left = to(x, innerWidth - r.width); card.style.top = to(y, innerHeight - r.height);
  }
  /** (a film stands in the middle; moved from there, it is moved for that card alone) */
  const putAt = (x: number, y: number) => { if (steps[at]?.film) aside = [x, y]; else { put = [x, y]; aside = null; } };
  function move(dx: number, dy: number) { const r = card.getBoundingClientRect(); putAt(r.left + dx, r.top + dy); place(); }
  card.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target as Element).closest('button:not(.tour-grip), .tour-film')) return;
    e.preventDefault(); card.setPointerCapture(e.pointerId); card.classList.add('dragging'); const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const go = (v: PointerEvent) => { putAt(v.clientX - x, v.clientY - y); place(); }, up = () => { card.classList.remove('dragging'); card.removeEventListener('pointermove', go); const at = card.getBoundingClientRect(); if (put || aside) putAt(at.left, at.top); };
    card.addEventListener('pointermove', go); card.addEventListener('lostpointercapture', up, { once: true });
  });
  grip.addEventListener('keydown', e => { const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (!by) return; e.preventDefault(); e.stopPropagation(); move(by[0] * 20, by[1] * 20); });
  addEventListener('resize', place);
  const row = () => document.querySelector('.dock-comp'), neck = () => document.querySelector('.dock-neck'), play = () => one('.dock-comp .cicon.play'), tab = () => one('.rightcol [data-tab=pick]'), first = () => one('.panel .mrow'), trans = () => one('.dock-neck button', e => said(e) === 'Transition');
  const opener = () => one('.dock-neck .pc-open', e => e.getAttribute('aria-label')!.startsWith(`${BACK}:`)), grips = () => one('.dock-neck [data-grip]', e => said(e).startsWith(BACK))?.dataset.grip ?? '';
  /** another of the shapes on E7's card, on the same low string: the song's bass walks down to it (F369) */
  const low = (g: Frets | null) => (g ? Math.min(...pitches(g)) : 0), other = () => one('.chord-card button', e => { const g = /^\d$/.test(said(e)) && e.getAttribute('aria-pressed') === 'false' ? readGrip(/: ([\dx-]+)/.exec(e.title)?.[1] ?? '') : null; return !!g && !like(g, usual) && low(g) === low(usual); });
  // ---- how things stand as a step begins
  const names = (last: string | null) => [...SONG.slice(0, LAST), ...(last ? [last] : [])], shapeOf = (n: string) => usualGrip(chordOf(n)!);
  const song = (last: string | null): Need => [() => c.names().join() === names(last).join(), () => c.begin(names(last).map(n => { const g = shapeOf(n); return { name: n, beats: 2, ...(g ? { grip: g } : {}) }; }), TIME)];
  // (E7 in the shape it came in, in the song and on the neck; or in the one the user picked)
  const like = (a: Frets | null, b: Frets | null) => String(a) === String(b), usual = shapeOf(BACK), came: Need = [() => like(c.gripAt(LAST), usual), () => song(BACK)[1]()], onNeck = (own: boolean): Need => [() => { const g = readGrip(grips()); return !g || (own ? like(g, usual) : !like(g, usual) && low(g) === low(usual)); }, () => (own ? one('.chord-card button', e => said(e) === '1') : other())?.click()];
  /** from the top, so that the whole of it is heard */
  const fromTop: Need = [() => c.at() === 0, () => c.pickAt(0)];
  const changed: Need = [() => !like(c.gripAt(LAST), usual), () => swapIn()?.click()], swapIn = () => one('.dock-neck .swapin');
  /** whole chords on the neck, not their triads */
  const how = (name: string) => one('.ds-both button', e => said(e) === name), whole: Need = [() => how('Triads')?.getAttribute('aria-pressed') !== 'true', () => how('Full')?.click()];
  const quiet: Need = [() => c.now() < 0, () => c.hush()], sounds: Need = [() => c.now() >= 0, () => c.toggle()], folded: Need = [() => !!document.querySelector('.rightcol.folded'), host.fold], open: Need = [() => !document.querySelector('.rightcol.folded'), () => tab()?.click()];
  const chosen: Need = [() => c.at() === LAST && host.shown() === BACK, () => c.pickAt(LAST)], moved: Need = [() => !!one('.line-card .lc-head b', e => said(e).replace(/\s+/g, ' ') === `${BACK} → ${HOME}`), () => first()?.click()], noMove: Need = [() => !one('.line-card'), () => one('.line-card .x-close')?.click()];
  const both = (on: boolean): Need => [() => !trans() && !on || trans()?.getAttribute('aria-pressed') === String(on), () => trans()?.click()], card2 = (on: boolean): Need => [() => !!one('.chord-card') === on, () => opener()?.click()], away = [noMove, card2(false)];
  const steps: Step[] = [
    { say: SAY.find, from: [quiet, ...away, folded, song(null)], lit: () => [], chord: FIND },
    { say: SAY.play, round: true, from: [quiet, ...away, folded, song(FIND)], lit: () => [play(), document.querySelector('.composer .cscroll')], press: play },
    { say: SAY.tease, from: [...away, folded, song(FIND), sounds], lit: () => [host.svg, row()], chord: WITHOUT },
    { say: SAY.without, from: [...away, folded, song(WITHOUT), sounds], lit: () => [host.svg, row()], button: [`Make it ${BACK}`, () => swap(BACK)] },
    { say: SAY.why, from: [...away, folded, song(BACK), sounds], lit: () => [host.svg, row(), tab()], press: tab, done: open[0] },
    { say: SAY.goes, about: [chosen], from: [quiet, song(BACK), chosen, open, whole, card2(false), noMove], lit: () => [document.querySelector('.rightcol')], press: first, done: moved[0] },
    { say: SAY.move, about: [chosen, moved], from: [quiet, song(BACK), chosen, open, whole, card2(false), moved, both(false)], lit: () => [one('.line-card'), host.svg, trans()], press: trans, done: both(true)[0] },
    { say: SAY.hand, about: [chosen, moved], from: [quiet, song(BACK), chosen, open, whole, card2(false), moved, both(true)], lit: () => [neck()], press: opener, sign: () => H('span', { class: 'tour-sign opens' }, drawn('M3.5 6l4.5 4.5L12.500 6')), done: card2(true)[0] },
    { say: SAY.shape, about: [chosen], from: [quiet, song(BACK), came, chosen, open, whole, moved, both(true), card2(true), onNeck(true)], lit: () => [neck(), one('.chord-card')], press: other, done: () => { const g = grips(), f = readGrip(g); if (!f || g === was) return false; was = g; playShape(pitches(f), () => {}); /* (the card says what is true of the shape on the neck now: back at the first one, its first words) */ if (like(f, usual)) { card1(); return false; } if (low(f) === low(usual)) return true; card1(SAY.thin); return false; } },
    { say: SAY.put, about: [chosen], from: [quiet, song(BACK), came, chosen, open, whole, moved, both(true), card2(true), onNeck(false)], lit: () => [neck(), one('.chord-card')], press: swapIn, sign: () => H('span', { class: 'tour-sign plain' }, drawn(SWAP_IN, 18)), done: changed[0] },
    { say: SAY.again, round: true, from: [quiet, song(BACK), card2(false), changed, fromTop], lit: () => [play(), document.querySelector('.composer .cscroll')], press: play },
    { say: SAY.heard, from: [song(BACK), card2(false), changed, sounds], lit: () => [row(), host.svg], button: ['What is this map?', () => step(at + 1)] },
    { say: SAY.world, from: [quiet, ...away, song(BACK)], lit: () => [host.svg], all: SONG, button: ['How far does it go?', () => step(at + 1)] },
    { say: SAY.round, from: [quiet], lit: () => [], film: ['round', 'book:ch08#fold'], button: ['And my guitar?', () => step(at + 1)] },
    { say: SAY.neck, from: [quiet], lit: () => [], film: ['neck', 'book:ch08#tape'], button: ['What now?', () => step(at + 1)] },
  ];
  const dots = () => H('div', { class: 'tour-dots', 'aria-hidden': 'true' }, ...steps.map((_, i) => H('i', i <= at ? { class: 'on' } : {})));
  const lines = (xs: string[], ...more: (Node | string)[]) => xs.map((x, i) => H('p', i === xs.length - 1 ? { class: 'tour-act' } : {}, x, ...(i === xs.length - 1 ? more : [])));
  /** the step before, or the one after, as far as the user has been (F361, F362) */
  // (in words: an arrow here would be one more among the arrows the cards speak of)
  const turn = (by: 1 | -1) => { const name = by < 0 ? 'Back' : 'Next', cls = name.toLowerCase(), b = H('button', { type: 'button', class: `tour-turn ${cls}`, ...(at + by < 0 || at + by > top ? { disabled: '' } : {}) }, name);
    b.addEventListener('click', e => { step(at + by); if (!e.detail) body.querySelector<HTMLElement>(`.tour-turn.${cls}:not([disabled])`)?.focus(); }); return b; };
  /** what to press now, where it stands: the add mark of the chord picked, a chord's triangle, a control; null: nothing, it is heard or done on the card */
  const target = (): Element | null => { const s = steps[at]; return held ? document.querySelector('svg.map .addb.tour-lit') : s?.chord ? glow.querySelector('polygon') : s?.round && c.now() >= 0 ? null : s?.press?.() ?? null; };
  /** where to press, in a circle, brought into sight and out from under the card; the press is the user's own (F362) */
  function showMe() {
    const t = target(); if (!t) return; if (t instanceof HTMLElement) t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); else until = performance.now() + 1500;
    // (a chord on the map is brought clear of the card by the map; for a control the card steps aside)
    const r = t.getBoundingClientRect(), k = card.getBoundingClientRect(); if (t instanceof HTMLElement && r.left < k.right + 20 && r.right > k.left - 20 && r.top < k.bottom + 20 && r.bottom > k.top - 20) { aside = [r.left + r.width / 2 < innerWidth / 2 ? innerWidth : 0, k.top]; place(); }
    pointing = true; ringed = ''; point.replaceChildren();
  }
  function circle() {
    const r = pointing ? target()?.getBoundingClientRect() : null; if (!r || !r.width) { if (ringed) { ringed = ''; point.replaceChildren(); } return; }
    // (a circle round a button or a triangle, a rounded frame round what is wide; whole in the window)
    const pad = 12, x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), wide = r.width > 200, side = wide || r.width > 2 * r.height ? 0 : Math.max(0, r.height - r.width) / 2, x0 = Math.max(4, x - side), w = Math.min(innerWidth - 4, r.right + pad + side) - x0, h = Math.min(innerHeight - 4, r.bottom + pad) - y, key = [x0, y, w, h].map(Math.round).join(); if (key === ringed) return;
    const box = { x: x0.toFixed(1), y: y.toFixed(1), width: w.toFixed(1), height: h.toFixed(1), rx: wide ? 22 : (Math.min(w, h) / 2).toFixed(1), pathLength: 1 };
    if (ringed) point.querySelectorAll('rect').forEach(e => { for (const [n, v] of Object.entries(box)) e.setAttribute(n, String(v)); }); else point.replaceChildren(S('rect', { ...box, class: 'halo' }), S('rect', { ...box, class: 'line' }));
    ringed = key;
  }
  /** the step's card */
  function card1(say = steps[at].say, ...more: Node[]) { const s = steps[at]; if (!more.length && s.sign) more = [document.createTextNode(' '), s.sign()]; const { film } = s, screen = film ? H('div', { class: `tour-film ${film[0]}` }, H('p', { class: 'tour-wait' }, H('i', { class: 'spin', 'aria-hidden': 'true' }), 'One moment')) : null;
    tell(...lines(say, ...more), ...(screen ? [screen] : []), H('div', { class: 'tour-do' }, s.button ? button(...s.button, 'btn tour-go') : button('Show me', showMe, 'btn tour-show'), ...(film ? [button('More in the book', () => { const to = film[1]; close(); host.book(to); }, 'linklike')] : [])), H('div', { class: 'tour-row' }, turn(-1), dots(), turn(1))); if (film && screen) void roll(film[0], screen); }
  /** the film of this step, once it is here; the way on does not wait for it */
  async function roll(name: FilmName, on: HTMLElement) { try { const f = (await import('../book/films')).film(name); if (!on.isConnected) { f.stop(); return; } showing = f; on.replaceChildren(f.el); place(); } catch { if (on.isConnected) on.replaceChildren(H('p', { class: 'tour-wait' }, 'The film could not be fetched. Check the connection.')); } }
  function swap(name: string) { const x = chordOf(name); if (!x) return; c.swap(LAST, x); step(at + 1); }
  function look(ps: string[]) {
    const xy = ps.flatMap(p => p.trim().split(/\s+/).map(q => q.split(',').map(Number))), xs = xy.map(v => v[0]), ys = xy.map(v => v[1]), pad = 0.12, x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    host.look([x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y], card.getBoundingClientRect());
  }
  /** round a chord's triangle, its name, its notes and its add mark; round a box of the page, rounded */
  function ring(points: string): SVGElement | null {
    const m = (host.svg as SVGSVGElement).getScreenCTM(); if (!m) return null; const v = points.trim().split(/\s+/).map(q => q.split(',').map(Number)).map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]), x = (v[0][0] + v[1][0] + v[2][0]) / 3, y = (v[0][1] + v[1][1] + v[2][1]) / 3, r = Math.max(...v.map(p => Math.hypot(p[0] - x, p[1] - y))) * 1.5;
    return S('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1) });
  }
  /** round a part of the page: well clear of a button, which is small, and just past a pane's edge (the map goes on under the dock, and all of them under the right panel; the light does not) */
  function hole(el: Element | null): SVGElement | null { if (!el) return null; const r = el.getBoundingClientRect(), foot = el === host.svg ? document.querySelector('.dock')?.getBoundingClientRect().top ?? r.bottom : r.bottom, side = el.closest('.rightcol') ? r.right : Math.min(r.right, document.querySelector('.rightcol')?.getBoundingClientRect().left ?? r.right), b = { left: r.left, top: r.top, width: side - r.left, height: Math.min(r.bottom, foot) - r.top }, pad = b.width < 200 ? 26 : 12; return b.width && b.height > 0 ? S('rect', { x: (b.left - pad).toFixed(1), y: (b.top - pad).toFixed(1), width: (b.width + 2 * pad).toFixed(1), height: (b.height + 2 * pad).toFixed(1), rx: 22 }) : null; }
  let lit = '';
  /** the light on what the step is about, looked up each frame: the map slides, the page is drawn again. At the end nothing is dark */
  function darken() {
    const s = steps[at]; dim.classList.toggle('on', !!s); if (!s) pointing = false; circle(); if (!s) return; requestAnimationFrame(darken);
    const p = s.chord && !s.lit().length ? host.corners(s.chord) : null, now = [p ? ring(p) : null, ...s.lit().map(hole)].filter((x): x is SVGElement => !!x), key = now.map(x => x.outerHTML).join(''); if (key !== lit) { lit = key; holes.replaceChildren(...now); }
  }
  /** what to press, aglow where it is now: the map may have been drawn again, turned or moved since */
  function mark() {
    place(); const s = steps[at];
    // (one thing after another: the page is drawn between them. What cannot be had is let be)
    if (s && !set) { for (const [is, make] of s.from) if (!is()) { make(); if (!is() && tries++ < 25) return; } set = true; was = grips(); round = false; if (s.chord) until = performance.now() + 1500; }
    // (the user has gone to something else: the card offers the way back, and says nothing of what is no longer there. Not for a moment's redrawing)
    if (s?.about && set && !s.about.every(([is]) => is())) { strayed ||= performance.now(); if (!astray && performance.now() - strayed > 500) { astray = true; pointing = false; document.querySelectorAll('.tour-lit').forEach(e => e.classList.remove('tour-lit')); tell(...lines(SAY.away), H('div', { class: 'tour-do' }, button(`Return to ${BACK}`, () => step(at), 'btn tour-go')), H('div', { class: 'tour-row' }, turn(-1), dots(), turn(1))); } return; }
    strayed = 0; if (astray) { astray = false; card1(); }
    // (picked: what to press is the add mark on the chord; added, by that mark or any other: the next one. Let go of before that: picked again)
    const adds = [...document.querySelectorAll<SVGElement>('svg.map .addb')];
    if (held && c.count() > held.had) { held = null; step(at + 1); return; }
    if (held && !adds.length && performance.now() > until) { held = null; step(at); return; }
    adds.forEach(a => a.classList.toggle('tour-lit', !!held));
    const ps = (s?.chord && !held ? [s.chord] : s?.all ?? []).map(n => host.corners(n)).filter((p): p is string => !!p); glow.classList.toggle('all', !!s?.all);
    if (glow.dataset.at !== ps.join('|') || !glow.isConnected) { glow.dataset.at = ps.join('|'); glow.replaceChildren(...ps.map(points => S('polygon', { points }))); host.svg.append(glow); until = performance.now() + 1500; }
    // (kept in sight while the map settles after a pick, then the map is the user's to move)
    if (ps.length && performance.now() < until) look(ps);
    const aim = target(), on = aim instanceof HTMLElement ? aim : null, show = body.querySelector<HTMLElement>('.tour-show'); if (show) show.hidden = !aim; document.querySelectorAll('.tour-lit:not(.addb)').forEach(e => { if (e !== on) e.classList.remove('tour-lit'); }); on?.classList.add('tour-lit');
    // (once round: its first chord again, or its end)
    if (s?.round) { const n = c.now(); if (n === LAST) round = true; else if (round && n <= 0) step(at + 1); }
    else if (s?.done?.()) step(at + 1);
  }
  function step(to: number) {
    at = Math.min(to, steps.length); card.classList.toggle('films', !!steps[at]?.film); top = Math.max(top, at); pointing = false; aside = null; astray = false; strayed = 0; held = null; set = false; tries = 0; const s = steps[at]; if (!s) { card.removeAttribute('data-aside'); over(); mark(); return; }
    host.wrap.classList.toggle('touring', at < 4); card.toggleAttribute('data-aside', true); card1(); mark();
  }
  /** the end of it: what else there is, each a press that does it */
  function over() {
    const more = (name: string, go: () => void) => button(name, () => { c.hush(); go(); });
    const [first, act] = lines(SAY.end); tell(first, H('p', { class: 'tour-local' }, `${SAY.local[0]} `, button('Your privacy', host.privacy, 'linklike')), act, H('div', { class: 'tour-on' }, more('Play a song you know', host.songs), more('Try two chords of your own', host.type), more('Open a file', c.openFile), more('Read why it works', () => host.book()), button('Done', close, 'btn tour-go')), H('div', { class: 'tour-row' }, turn(-1), dots(), H('span', { class: 'tour-turn none' })));
  }
  function start() { seen(); soonPlayed(); const dim_ = !!steps[at]; host.begin(); clearInterval(clock); clock = window.setInterval(mark, 120); step(0); if (!dim_) darken(); }
  function close() { const ran = at >= 0; dark(); at = -1; card.classList.remove('films'); card.removeAttribute('data-aside'); held = null; seen(); clearInterval(clock); mark(); glow.remove(); host.wrap.classList.remove('touring'); card.hidden = true; if (ran) host.end(); }
  /** a chord picked on the map: the one asked for is heard, and waits to be added, or takes the last one's place; any other is heard, and the step asks again */
  function picked(name: string) {
    const x = chordOf(name), s = steps[at]; if (!x || !s?.chord) return; pointing = false;
    if (at) { c.swap(LAST, x); if (name === s.chord) step(at + 1); else card1([`${name} in its place. Another color!`, s.say.at(-1)!]); return; }
    const right = name === s.chord, grip = usualGrip(x); held = null; if (grip) playShape(pitches(grip), () => {});
    if (!right) { until = performance.now() + 1500; card1([`That’s ${name}.`, s.say.at(-1)!]); mark(); return; }
    host.shape(x, grip); held = { c: x, grip, had: c.count() }; until = performance.now() + 1500; card1(SAY.add, document.createTextNode(' '), H('span', { class: 'tour-sign' }, addIcon(18))); mark();
  }
  /** the chord added on the map: in the shape the tour plays it in; false: none is waited for */
  function add(x: TypedChord) { if (!held || x.name !== held.c.name) return false; const { grip } = held; c.addShape(x, grip); step(at + 1); return true; }
  /** on a first visit, asked once: closed or taken, it does not come back by itself */
  function invite() { if (at >= 0) return; tell(H('p', {}, H('b', {}, 'New here?'), ' Three chords of a famous song. Can you find the one that’s missing?'), button('Try it', start, 'btn tour-go')); }
  return { start, close, picked, add, invite, running: () => at >= 0 };
}
export type Tour = ReturnType<typeof makeTour>;
