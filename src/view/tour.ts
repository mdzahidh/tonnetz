// The way in for someone who has never seen such a map (F290, USER-4): a minute in which they build a progression they may know, on the map
// itself, one click a chord, hear it, and change it to their own. The app does all of it as it always does; this only says what to press,
// lights it, and stays out of the way. Fetched after the page. No term of theory or of the map is needed to follow it.
import './tour.css';
import { chordOf, type TypedChord } from '../models/chordText';
import type { Composer } from './composer';
import { soonPlayed } from './guitars';
import type { Frets } from '../models/grips';
import { playShape } from './play';
import { pitches } from '../models/pitch';
import { readGrip, usualGrip } from '../models/instrument';
import { closeButton, H, S } from './svg';

export interface TourHost { wrap: HTMLElement; svg: SVGElement; /** the corners of a chord's triangle by home, as the map draws it now */ corners(name: string): string | null;
  /** G is home, nothing is chosen, the Composer is open and the panel out of the way; and, over, as it was */ begin(): void; end(): void; /** the map slid just enough for this part of it to be in sight, clear of the card */ look(box: [number, number, number, number], over: DOMRect): void;
  shape(c: TypedChord, grip: Frets | null): void; composer: Composer; song(): void; book(): void }

const SEEN = 'tonnetz-tour';
/** what is played, in the shapes players use for it: B, C and Cm are one shape, moved a fret or a finger */
export const STEPS: { name: string; grip: string; say: string; act: string }[] = [
  { name: 'G', grip: '320003', say: 'Each triangle is a chord.', act: 'Click G.' },
  { name: 'B', grip: 'x24442', say: 'That’s home.', act: 'Click B.' },
  { name: 'C', grip: 'x35553', say: 'Outside the key, yet it touches home.', act: 'Click C.' },
  { name: 'Cm', grip: 'x35543', say: 'Same shape, one fret up.', act: 'Click Cm.' },
];
export const PLAY = { say: 'One note, one fret down.', act: 'Press play.' };
export const YOURS = { say: 'Sound familiar? Creep, by Radiohead.', act: 'Swap the last chord: click any triangle.' };
/** three to try in its place, near C and near home: in the key, in the key, and outside it */
export const TRY = ['Am', 'D', 'E♭'];
export const ON = 'Wander, listen, keep what you like.';

export function makeTour(host: TourHost) {
  const card = H('div', { class: 'tour', role: 'region', 'aria-label': 'A tour in a minute', 'aria-live': 'polite', hidden: '' }), glow = S('g', { class: 'tour-glow' }); host.wrap.append(card);
  let at = -1, round = false, clock = 0, until = 0, last = 'Cm';      // (`at`: a chord of STEPS, then PLAY, YOURS and the end)
  const seen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* no storage */ } };
  const bar = () => document.querySelector<HTMLElement>('.dock-comp .cicon.play');
  const button = (text: string, go: () => void, cls = 'btn') => { const b = H('button', { type: 'button', class: cls }, text); b.addEventListener('click', go); return b; };
  function tell(...kids: (Node | string)[]) { const x = closeButton('Close the tour'); x.addEventListener('click', close); card.replaceChildren(x, ...kids); card.hidden = false; }
  const dots = () => H('div', { class: 'tour-dots', 'aria-hidden': 'true' }, ...Array.from({ length: STEPS.length + 2 }, (_, i) => H('i', i <= at ? { class: 'on' } : {})));
  function look(ps: string[]) {
    const xy = ps.flatMap(p => p.trim().split(/\s+/).map(q => q.split(',').map(Number))), xs = xy.map(v => v[0]), ys = xy.map(v => v[1]), pad = 0.12, x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    host.look([x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y], card.getBoundingClientRect());
  }
  /** what to press, lit where it is now: the map may have been drawn again, turned or moved since */
  function mark() {
    const want = at < 0 ? [] : at < STEPS.length ? [STEPS[at].name] : at === STEPS.length + 1 ? TRY.filter(n => n !== last) : [], ps = want.map(host.corners).filter((p): p is string => !!p);
    if (glow.dataset.at !== ps.join('|') || !glow.isConnected) { glow.dataset.at = ps.join('|'); glow.replaceChildren(...ps.map(points => S('polygon', { points }))); host.svg.append(glow); until = performance.now() + 1500; }
    // (kept in sight while the map settles after a pick, then the map is the user's to move)
    if (ps.length && performance.now() < until) look(ps);
    glow.classList.toggle('soft', at > STEPS.length); bar()?.classList.toggle('tour-lit', at === STEPS.length && host.composer.now() < 0);
    // (once round: its first chord again, or its end)
    if (at === STEPS.length) { const n = host.composer.now(); if (n === STEPS.length - 1) round = true; else if (round && n <= 0) step(at + 1); }
  }
  function step(to: number, before = '') {
    at = to; const s = STEPS[at] ?? (at === STEPS.length ? PLAY : at === STEPS.length + 1 ? YOURS : null);
    if (s) tell(H('p', {}, before || s.say), H('p', { class: 'tour-act' }, s.act), dots()); else over();
    mark();
  }
  /** the end of it: what else there is, each a press that does it */
  function over() {
    const c = host.composer, more = (name: string, go: () => void) => button(name, () => { c.halt(); go(); });
    tell(H('p', {}, ON), H('div', { class: 'tour-on' }, more('What else fits?', () => { c.offer(STEPS.length - 1); [...document.querySelectorAll<HTMLElement>('.ctx-menu button')].find(b => b.textContent?.startsWith('What else fits'))?.click(); }), more('Hear a song', host.song), more('Save it', c.more), more('Why it works', host.book)), button('Done', close, 'btn tour-go'));
  }
  function start() { seen(); soonPlayed(); host.wrap.classList.add('touring'); host.begin(); host.composer.begin(); round = false; last = 'Cm'; clearInterval(clock); clock = window.setInterval(mark, 120); step(0); }
  function close() { const ran = at >= 0; at = -1; seen(); clearInterval(clock); mark(); glow.remove(); host.wrap.classList.remove('touring'); card.hidden = true; if (ran) host.end(); }
  /** a chord picked on the map: the one asked for goes in, any other is heard, and asked again */
  function picked(name: string) {
    const c = chordOf(name), s = STEPS[at]; if (!c) return;
    if (s) {
      const right = name === s.name, grip = right ? readGrip(s.grip)! : usualGrip(c); if (grip) playShape(pitches(grip), () => {});
      if (!right) { until = performance.now() + 1500; tell(H('p', {}, `That’s ${name}.`), H('p', { class: 'tour-act' }, s.act), dots()); return; }
      host.composer.addShape(c, grip); host.shape(c, grip); step(at + 1);
    } else if (at === STEPS.length + 1 && host.composer.count() >= STEPS.length) {
      last = name; host.composer.swap(STEPS.length - 1, c);
      tell(H('p', {}, `${STEPS.slice(0, 3).map(x => x.name).join(' ')} ${name}. This one’s yours.`), H('p', { class: 'tour-act' }, 'Try another, or keep it.'), H('div', { class: 'tour-row' }, dots(), button('Keep it', () => step(at + 1), 'btn tour-go'))); mark();
    }
  }
  /** on a first visit, asked once: closed or taken, it does not come back by itself */
  function invite() { if (at >= 0) return; tell(H('p', {}, H('b', {}, 'New here?'), ' Build a progression in a minute.'), button('Show me', start, 'btn tour-go')); }
  return { start, close, picked, invite, running: () => at >= 0 };
}
export type Tour = ReturnType<typeof makeTour>;
