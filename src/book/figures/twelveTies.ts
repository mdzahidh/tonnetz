// Figure 5a, the twelve ties: the twelve frets above C as a ring, each with its degree. Beside it, the tie of the one
// picked, as harmonic rows (two-notes' drawing): C's row, the note's row and, where it has a near one, the parent's
// row under both, with the two harmonics that make the tie lit. The reader picks a degree (the tie is drawn and the
// notes sound), flips pure / on the frets, adds the parent, shows one kind of tie at a time, tries harmonic 7 against
// the ♭7's fret, reads a degree's other pure reading, and can hold C as a drone under it all.
import { mod } from '../../core/cd';
import { FLATS } from '../../models/note';
import { H, S } from '../../view/svg';
import { C4, H7, TIES, ct, parentOf, pureMinusFret, ratioText, centsWords, val, type Tie, type TieKind } from '../tuning';
import { tone } from '../listen';
import type { Held } from '../sound';
import { ICON, bar, button, choice, frame, icon, pressable, readout, svgBox, whenHidden } from './kit';
import { drawRows, type Compare, type Row } from './pitchRows';
import type { BookState } from './state';

const W = 640, HT = 300, CX = 116, CY = 140, R = 96, X0 = 300, X1 = 624, F0 = 40, F1 = 4400;
const ROOT: Tie = { fret: 0, degree: '1', note: 'C', ratio: [1, 1], kinds: [], tie: 'home' };
/** the rows a tie draws: the note, C, and the parent where it has one; compared only at the tie's own harmonics */
export function tieRows(t: Tie, pure: boolean, parent: boolean, ratio = t.ratio): { rows: Row[]; cmp: Compare[]; voices: number[] } {
  const f = pure ? C4 * val(ratio) : C4 * 2 ** (t.fret / 12), [p, q] = ratio, par = parent ? parentOf(ratio) : null;
  const rows: Row[] = [{ f, n: 16, name: t.note, y: 70 }, { f: C4, n: 16, name: 'C', y: 160 }];
  const cmp: Compare[] = p <= 16 && q <= 16 && t.fret ? [{ a: 1, b: 0, only: [p, q] }] : [];
  const voices = [C4, f];
  if (par) {
    const pf = C4 / par;
    rows.push({ f: pf, n: Math.max(p, par) + 1, name: par > 1 && par < 6 ? FLATS[mod(-Math.round(12 * Math.log2(par)), 12)] : '', y: 238, cls: 'parent' });
    cmp.push({ a: 2, b: 1, only: [par, 1] }, { a: 2, b: 0, only: [p, 1] });
    voices.unshift(pf);
  }
  return { rows, cmp, voices };
}

export function twelveTies(st: BookState): HTMLElement {
  let pick: Tie = TIES[6], pure = true, parent = false, filter: TieKind | 'all' = 'all', other = false, drone: Held | null = null;
  const svg = svgBox(W, HT, 'The twelve frets above C as a ring of degrees, and the tie of the one picked as rows of harmonics', 'book-ties');
  const ring = S('g'), rowsG = S('g'); svg.append(ring, rowsG);
  const out = readout();
  const all = [ROOT, ...TIES];
  const spots = all.map(t => {
    const a = (-90 + 30 * t.fret) * Math.PI / 180, x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
    const gg = S('g', { class: 'book-deg', 'data-fret': t.fret });
    gg.append(S('circle', { cx: x, cy: y, r: 18 }), S('text', { x, y: y + 5, 'text-anchor': 'middle' }, t.degree));
    if (t.fret) pressable(gg, `${t.degree}, ${t.note}: its tie`, () => { pick = t; other = false; sound(); draw(); });
    else gg.classList.add('home');
    ring.append(gg);
    return { t, gg };
  });
  ring.append(S('text', { x: CX, y: CY - 4, 'text-anchor': 'middle', class: 'book-small' }, 'frets'), S('text', { x: CX, y: CY + 12, 'text-anchor': 'middle', class: 'book-small' }, 'above C'));
  const ratioNow = () => (other && pick.alt ? pick.alt : pick.ratio);
  function sound() {
    const { voices } = tieRows(pick, pure, parent, ratioNow());
    st.voice([{ amps: [], dur: 2.8, voices: voices.map(f => tone(f)) }], drone ? 0.65 : 1);
  }
  const mode = choice('Tuning', [['pure', 'Pure'], ['frets', 'On the frets']], 'pure', v => { pure = v === 'pure'; draw(); });
  const par = choice('Parent', [['off', 'No parent'], ['on', 'Parent']], 'off', v => { parent = v === 'on'; draw(); });
  const kinds = choice('Kind of tie', [['all', 'All'], ['child', 'Children'], ['two steps', 'Two steps'], ['upside down', 'Upside down'], ['siblings', 'Siblings'], ['remote', 'Remote']], 'all',
    v => { filter = v; draw(); }, true);
  const h7 = button('Harmonic 7', null, () => { pick = H7; other = false; sound(); draw(); });
  const alt = button('Other reading', null, () => { other = !other; sound(); draw(); });
  const dr = button('Drone C', ICON.drone, () => {
    if (drone) { drone.stop(); drone = null; syncDrone(); return; }
    drone = st.drone([tone(C4)], 0.35); syncDrone();
    const t = window.setTimeout(() => { drone = null; syncDrone(); }, 30000); st.onDispose(() => clearTimeout(t));
  });
  const syncDrone = () => { dr.setAttribute('aria-pressed', String(!!drone)); dr.querySelector('svg')!.replaceWith(icon(drone ? ICON.stop : ICON.drone)); dr.lastElementChild!.textContent = drone ? 'Stop the drone' : 'Drone C'; };
  st.onDispose(whenHidden(svg, () => { if (drone) { drone.stop(); drone = null; syncDrone(); } }));
  syncDrone();

  function draw() {
    for (const { t, gg } of spots) {
      gg.classList.toggle('on', t === pick || (pick === H7 && t.fret === 10));
      gg.classList.toggle('dim', filter !== 'all' && !!t.fret && !t.kinds.includes(filter));
    }
    const r = ratioNow(), { rows, cmp } = tieRows(pick, pure, parent, r);
    drawRows(rowsG, rows, cmp, { x0: X0, x1: X1, f0: F0, f1: F1, numbers: 'paired', axisY: 272, axisHz: [65, 131, 262, 523, 1047, 2093] });
    alt.hidden = !pick.alt;
    alt.setAttribute('aria-pressed', String(other));
    par.el.querySelector<HTMLButtonElement>('[data-v=on]')!.disabled = !parentOf(r);
    const c = ct(val(r)), pm = pureMinusFret(r, pick.fret);
    const tie = other && pick.alt ? `read as ${ratioText(pick.alt)}` : `${pick.kinds.join(', ')}: ${pick.tie}`;
    out.textContent = pick === H7 ? `Harmonic 7: 7/4, ${c.toFixed(1)}¢, ${Math.abs(pm).toFixed(1)}¢ under the ♭7’s fret.`
      : `${pick.degree} (${pick.note}): ${ratioText(r)}, ${c.toFixed(1)}¢; the pure interval is ${centsWords(pm)} its fret. ${tie[0].toUpperCase()}${tie.slice(1)}.`;
  }
  draw();
  return frame('book-fig-ties', svg, bar(mode.el, par.el, h7, alt, dr), H('div', { class: 'book-figbar' }, kinds.el), out);
}
