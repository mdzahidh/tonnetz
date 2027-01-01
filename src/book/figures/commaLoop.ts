// Figure 6a, the comma loop: C → Am → Dm → G → C on Chapter 5's grid (the map's own drawing), and a needle for where
// home is against a fixed mark for where it began. Play sounds one lap, each chord lit as it plays. Pure, every chord
// is tuned pure and each shared note held, and after each lap home has sunk 21.5¢ (81/80); on the frets the needle
// does not move. A lap counter, a button that sounds the new home against the first, a reset; it stops after five laps.
import type { Pt } from '../../core/cd';
import { S } from '../../view/svg';
import { C4, LAPS, LOOP, LOOP_FRETS, centsWords, homeAfter, lapHz, needle, signed } from '../tuning';
import { tone } from '../listen';
import { ICON, bar, button, choice, frame, playButton, readout, svgBox } from './kit';
import { at, lattice } from './lattice';
import type { BookState } from './state';
import type { Level } from '../book';

const CHORD = 1.1, NW = 640, NH = 64, NX0 = 40, NX1 = 600, LO = -120, HI = 10;
/** a lap's chords as frequencies: pure (lap n, from home C4) or on the frets */
export const loopChords = (lap: number, pure: boolean) => (pure ? lapHz(lap) : LOOP_FRETS.map(c => c.map(k => C4 * 2 ** (k / 12))));

export function commaLoop(st: BookState, level: Level): HTMLElement {
  const pts: Pt[] = [...new Map(LOOP.flatMap(c => c.points).map(p => [p.join(), p])).values()];
  const lat = lattice('The loop C, A minor, D minor, G, C on the grid of pure 5ths and major 3rds', 0, [0, 0], level);
  lat.draw(pts); lat.fit(pts, 0.75);
  const shapes = LOOP.map((c, i) => S('polygon', { points: c.points.map(p => at(p).join(',')).join(' '), class: 'book-chordline', 'data-i': i, 'pointer-events': 'none' }));
  lat.under().append(...shapes);
  // the needle
  const gauge = svgBox(NW, NH, 'Where home is now, against where it began, in cents', 'book-gauge');
  const NX = (c: number) => NX0 + ((c - LO) / (HI - LO)) * (NX1 - NX0);
  gauge.append(S('line', { x1: NX0, y1: 34, x2: NX1, y2: 34, class: 'book-axis' }));
  for (let c = -120; c <= 0; c += 20) gauge.append(S('line', { x1: NX(c), y1: 34, x2: NX(c), y2: 39, class: 'book-axis' }),
    S('text', { x: NX(c), y: 54, 'text-anchor': 'middle', class: 'book-small' }, c ? `${signed(c, 0)}¢` : '0'));
  gauge.append(S('path', { d: `M${NX(0)} 12l-6-8h12z`, fill: 'var(--ink)' }), S('text', { x: NX(0) - 10, y: 12, 'text-anchor': 'end', class: 'book-small' }, 'where home began'));
  const ndl = S('line', { x1: 0, y1: 18, x2: 0, y2: 40, class: 'book-needle' });
  gauge.append(ndl);
  const out = readout();
  let lap = 0, pure = true, running = false, timers: number[] = [];
  const clear = () => { timers.forEach(t => clearTimeout(t)); timers = []; };
  st.onDispose(clear);
  const light = (i: number) => shapes.forEach((s, k) => s.classList.toggle('now', k === i));
  const sink = () => pure ? needle(lap) : 0;
  function sync() {
    ndl.style.transform = `translateX(${NX(sink()).toFixed(1)}px)`;
    ndl.setAttribute('data-c', sink().toFixed(1));
    pb.el.disabled = lap >= LAPS && pure;
    cmp.disabled = !pure || lap === 0;
    out.textContent = `Lap ${lap} of ${LAPS}. ` + (pure ? (lap ? `Home is ${homeAfter(lap).toFixed(2)} Hz, ${centsWords(needle(lap), 2)} where it began.` : `Home is ${C4.toFixed(2)} Hz.`) : `On the frets, home stays at ${C4.toFixed(2)} Hz.`);
    pb.sync();
  }
  const pb = playButton('Play a lap', () => {
    clear();
    if (running) { st.quiet(); running = false; light(-1); sync(); return; }
    const chords = loopChords(lap + 1, pure);
    st.voice(chords.map(c => ({ amps: [], dur: CHORD, voices: c.map(f => tone(f)) })));
    running = true; sync();
    chords.forEach((_, i) => timers.push(window.setTimeout(() => light(i), 30 + i * CHORD * 1000)));
    timers.push(window.setTimeout(() => { running = false; light(-1); if (pure) lap++; else lap = Math.min(LAPS, lap + 1); sync(); }, 30 + chords.length * CHORD * 1000));
  }, () => running);
  const cmp = button('New home against the first', null, () => {
    const h = homeAfter(lap);
    st.voice([{ amps: [], dur: 1.6, voices: [tone(C4)] }, { amps: [], dur: 1.6, voices: [tone(h)] }, { amps: [], dur: 2.5, voices: [tone(C4), tone(h)] }]);
  });
  const reset = button('Reset', ICON.reset, () => { clear(); st.quiet(); running = false; lap = 0; light(-1); sync(); });
  const mode = choice('Tuning', [['pure', 'Pure'], ['frets', 'On the frets']], 'pure', v => { clear(); st.quiet(); running = false; pure = v === 'pure'; lap = 0; light(-1); sync(); });
  sync();
  return frame('book-fig-loop', lat.svg, gauge, bar(pb.el, cmp, reset, mode.el), out);
}
