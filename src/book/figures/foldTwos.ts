// Figure F36, fold out the 2s: a chord's notes as columns, lowest first, and three steps that turn their ratios into
// harmonics. 1, clear the fractions: the multiplier and the whole numbers, lit on a strip of planks whose plank 1 is the
// greatest common divisor of the notes' frequencies; 2, fold out the 2s: each even number halves until it is odd, its
// marker dropping an octave along the strip at each halving; 3, find the 1: the note that holds it, or the hidden note
// that does, and which note is which note's harmonic; the note that holds the 1 sounds. Worked on exact ratios
// (tuning.ts, foldTwos), never on fretted frequencies. The reader runs the steps, picks a preset or the notes, flips a degree's pure reading, hears a note,
// and hears the hidden note under the chord.
import { stepsOf } from '../../models/chordText';
import { H, S } from '../../view/svg';
import { latticeName } from '../../view/notes';
import { foldTwos as fold, nearA2, reduce, val, type Ratio } from '../tuning';
import { tone } from '../listen';
import { ICON, bar, button, choice, frame, lanes, logX, readout, still, svgBox, textW } from './kit';
import { pcName } from './platform';
import type { BookState } from './state';

const ROOT = 220, ROOT_NAME = 'A';
/** each fret's pure readings over the root, with its lattice point (3ᵃ·5ᵇ) and its degree; the first is Chapter 5's
 *  table's (the interval table's rows: the tritone as 45/32, F37) */
export const READINGS: { r: Ratio; p: [number, number] | null; deg: string }[][] = [
  [{ r: [1, 1], p: [0, 0], deg: '1' }], [{ r: [16, 15], p: [-1, -1], deg: '♭2' }], [{ r: [9, 8], p: [2, 0], deg: '2' }, { r: [10, 9], p: [-2, 1], deg: '2' }],
  [{ r: [6, 5], p: [1, -1], deg: '♭3' }], [{ r: [5, 4], p: [0, 1], deg: '3' }], [{ r: [4, 3], p: [-1, 0], deg: '4' }],
  [{ r: [45, 32], p: [2, 1], deg: '♯4' }, { r: [64, 45], p: [-2, -1], deg: '♭5' }, { r: [7, 5], p: null, deg: '♭5' }],
  [{ r: [3, 2], p: [1, 0], deg: '5' }], [{ r: [8, 5], p: [0, -1], deg: '♭6' }], [{ r: [5, 3], p: [-1, 1], deg: '6' }],
  [{ r: [16, 9], p: [-2, 0], deg: '♭7' }, { r: [9, 5], p: [2, -1], deg: '♭7' }], [{ r: [15, 8], p: [1, 1], deg: '7' }],
];
export const FOLD: Record<string, number[]> = { major: stepsOf(''), minor: stepsOf('m'), fifth: [0, 7], inverted: [4, 7, 12], major7: [-4, 0, 3, 7], 'root-5-7': stepsOf('maj7').filter(f => f !== 4) };
export interface FoldNote { d: number; alt: number }
/** a note's reading: its exact ratio to the root (octaves included), its name and degree */
export function reading(n: FoldNote) {
  const k = ((n.d % 12) + 12) % 12, o = Math.floor(n.d / 12), R = READINGS[k][n.alt % READINGS[k].length];
  const r = reduce(o >= 0 ? [R.r[0] * 2 ** o, R.r[1]] : [R.r[0], R.r[1] * 2 ** -o]);
  return { r, name: R.p ? latticeName(ROOT_NAME, R.p[0], R.p[1]) : pcName(ROOT * val(r)), deg: R.deg, p: R.p, hz: ROOT * val(r) };
}
/** the whole working for a set of notes: sorted lowest first, the three steps, the gcd in hertz, and the hidden note */
export function working(notes: FoldNote[]) {
  const rs = notes.map(reading).sort((a, b) => a.hz - b.hz), lo = rs[0];
  const rel = rs.map(x => reduce([x.r[0] * lo.r[1], x.r[1] * lo.r[0]]) as Ratio), f = fold(rel);
  const gcdHz = lo.hz / f.mult;
  // the hidden note: the lowest note's point less the multiplier's odd part (3ᵃ·5ᵇ), or named by its pitch
  let m = f.mult; while (m % 2 === 0) m /= 2;
  let a = 0, b = 0; while (m % 3 === 0) { m /= 3; a++; } while (m % 5 === 0) { m /= 5; b++; }
  const hiddenName = f.one === null ? (m === 1 && lo.p ? latticeName(ROOT_NAME, lo.p[0] - a, lo.p[1] - b) : pcName(gcdHz)) : null;
  return { notes: rs, rel, ...f, gcdHz, hiddenName };
}

const W = 640, HT = 330, AY = 290;

export function foldTwos(st: BookState, params: Record<string, string>): HTMLElement {
  let notes: FoldNote[] = (FOLD[params.preset ?? 'major'] ?? FOLD.major).map(d => ({ d, alt: 0 })), step = 0, timers: number[] = [];
  const clear = () => { timers.forEach(t => clearTimeout(t)); timers = []; };
  st.onDispose(clear);
  const svg = svgBox(W, HT, 'A chord’s notes as columns, and the three steps that turn their ratios into harmonics', 'book-fold');
  const g = S('g'); svg.append(g);
  const chips = H('div', { class: 'book-chips' }), out = readout(), lines = H('ul', { class: 'book-divides' });
  const X = (w: ReturnType<typeof working>) => logX(0.8, Math.max(16, ...w.whole) * 1.1, 70, 620);

  function draw(halved: number[] | null = null) {
    const w = working(notes), cols = w.notes.length + (step >= 3 && w.one === null ? 1 : 0), cw = Math.min(124, 560 / cols), x0 = 70 + (560 - cw * cols) / 2;
    g.replaceChildren();
    // the step names at the left
    ([[64, 'ratio'], [98, step >= 1 ? `× ${w.mult}` : ''], [132, step >= 2 ? 'odd part' : ''], [166, '']] as const).forEach(([y, t]) => g.append(S('text', { x: 10, y, class: 'step-k' }, t)));
    const colX = (i: number) => x0 + cw * (i + (cols > w.notes.length ? 1 : 0)) + cw / 2;
    if (cols > w.notes.length) {
      const x = x0 + cw / 2, c = S('g', { class: 'col-hidden' });
      c.append(S('rect', { x: x - cw / 2 + 5, y: 14, width: cw - 10, height: 168, rx: 8 }), S('text', { x, y: 40, 'text-anchor': 'middle', class: 'book-note' }, w.hiddenName ?? ''),
        S('text', { x, y: 132, 'text-anchor': 'middle', class: 'n' }, '1'), S('text', { x, y: 166, 'text-anchor': 'middle', class: 'book-small' }, 'not in the chord'));
      g.append(c);
    }
    w.notes.forEach((n, i) => {
      const x = colX(i), c = S('g', { class: 'col' + (step >= 3 && w.one === i ? ' one' : ''), 'data-col': i });
      const chain = [w.whole[i]]; for (let k = 0; k < w.halvings[i]; k++) chain.push(chain[k] / 2);
      const shownChain = halved ? chain.slice(0, Math.min(chain.length, halved[i] + 1)) : chain;
      c.append(S('rect', { x: x - cw / 2 + 5, y: 14, width: cw - 10, height: 168, rx: 8 }),
        S('text', { x, y: 40, 'text-anchor': 'middle', class: 'book-note' }, `${n.name} (${n.deg})`),
        S('text', { x, y: 68, 'text-anchor': 'middle', class: 'n' }, i ? `${w.rel[i][0]}/${w.rel[i][1]}` : '1'));
      if (step >= 1) c.append(S('text', { x, y: 100, 'text-anchor': 'middle', class: 'n' }, String(w.whole[i])));
      if (step >= 2) c.append(S('text', { x, y: 134, 'text-anchor': 'middle', class: 'n' + (shownChain.length > 2 ? ' small' : '') }, shownChain.join(' → ')));
      if (step >= 3) c.append(S('text', { x, y: 166, 'text-anchor': 'middle', class: 'book-small' + (w.one === i ? ' book-lit' : '') },
        w.one === i ? 'holds the 1' : `${w.one === null ? w.hiddenName : w.notes[w.one].name}’s harmonic ${w.odds[i]}`));
      c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button'); c.setAttribute('aria-label', `${n.name}, ${n.hz.toFixed(2)} Hz: play it`); c.classList.add('book-press');
      const play = () => st.voice([{ amps: [], dur: 1.6, voices: [tone(n.hz)] }]);
      c.addEventListener('click', play); c.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); play(); } });
      g.append(c);
    });
    // the strip of planks: plank 1 is the gcd; after step 1 each note's marker on its plank, falling an octave a halving
    const Xs = X(w), top = Math.max(16, ...w.whole);
    g.append(S('line', { x1: 64, y1: AY, x2: 624, y2: AY, class: 'book-axis' }), S('text', { x: 10, y: AY + 4, class: 'step-k' }, step >= 1 ? `1 = ${w.gcdHz.toFixed(w.gcdHz % 1 ? 1 : 0)} Hz` : 'planks'));
    const nums = Array.from({ length: top }, (_, i) => ({ n: i + 1, x: Xs(i + 1), w: textW(String(i + 1), 11) })), ln = lanes(nums, 1, 3);
    nums.forEach((u, i) => { g.append(S('rect', { x: u.x - 2.5, y: AY - 3, width: 5, height: 6, rx: 1, class: 'book-plank' })); if (ln[i] >= 0) g.append(S('text', { x: u.x, y: AY + 18, 'text-anchor': 'middle', class: 'book-small' }, String(u.n))); });
    if (step >= 1) {
      const at = w.notes.map((_, i) => (halved ? w.whole[i] / 2 ** Math.min(halved[i], w.halvings[i]) : step >= 2 ? w.odds[i] : w.whole[i]));
      const ml = lanes(at.map((v, i) => ({ x: Xs(v), w: textW(w.notes[i].name, 12) })), 2, 2);
      at.forEach((v, i) => {
        const m = S('g', { class: 'book-markerg', 'data-note': i, 'data-plank': v });
        m.append(S('circle', { cx: Xs(v), cy: AY - 14, r: 6, class: 'book-marker' }), S('text', { x: Xs(v), y: AY - (ml[i] === 1 ? 40 : 26), 'text-anchor': 'middle', class: 'book-small book-ratio' }, w.notes[i].name));
        g.append(m);
      });
    }
    // the divisibility lines (step 3)
    lines.replaceChildren(...(step >= 3 ? divides(w) : []).map(t => H('li', {}, t)));
    hid.hidden = !(step >= 3 && w.one === null);
    out.textContent = step === 0 ? `Ratios to the lowest note: ${w.rel.map(r => (r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`)).join(', ')}.`
      : step === 1 ? `Clear the fractions: × ${w.mult} gives ${w.whole.join(' : ')}; ${w.notes.map(n => n.hz.toFixed(n.hz % 1 ? 2 : 0)).join(', ')} Hz are ${w.whole.join(', ')} times ${w.gcdHz.toFixed(w.gcdHz % 1 ? 2 : 0)} Hz, their greatest common divisor.`
      : step === 2 ? `Fold out the 2s: ${w.whole.join(' : ')} → ${w.odds.join(' : ')}.`
      : w.one === null ? `No note holds the 1: it belongs to a hidden note, ${w.hiddenName}, ${w.gcdHz.toFixed(w.gcdHz % 1 ? 2 : 0)} Hz.` : `${w.notes[w.one].name} holds the 1.`;
    stepBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(step >= i + 1)));
    drawChips(w);
  }
  /** which note is which note's harmonic: odd parts that divide (the 1 left out), and the root's that do not */
  function divides(w: ReturnType<typeof working>): string[] {
    const outL: string[] = [], root = w.notes.findIndex(n => n.deg === '1');
    for (const t of w.ties) {
      const oi = w.odds[t.i], oj = w.odds[t.j];
      if (oj === 1 || oi === oj) continue;
      if (t.harmonic !== null) outL.push(`${oi} ÷ ${oj} = ${t.harmonic}: ${w.notes[t.i].name} is ${w.notes[t.j].name}’s harmonic ${t.harmonic}`);
      else if (t.j === root) outL.push(`${oi} does not divide by ${oj}: ${w.notes[t.i].name} is not among ${w.notes[t.j].name}’s harmonics`);
    }
    return outL;
  }
  function drawChips(w: ReturnType<typeof working>) {
    chips.replaceChildren(...notes.map((n, i) => {
      const r = reading(n), k = ((n.d % 12) + 12) % 12;
      const set = (f: () => void) => () => { f(); clear(); step = 0; draw(); };
      const kids: Node[] = [button('', ICON.minus, set(() => { n.d--; n.alt = 0; }), { label: `${r.name} down a fret` }), H('b', {}, r.name),
        button('', ICON.plus, set(() => { n.d++; n.alt = 0; }), { label: `${r.name} up a fret` }),
        button('8va', null, set(() => { n.d += 12; }), { label: `${r.name} up an octave` }), button('8vb', null, set(() => { n.d -= 12; }), { label: `${r.name} down an octave` })];
      if (READINGS[k].length > 1) kids.push(button(`${r.r[0]}/${r.r[1]}`, null, set(() => { n.alt = (n.alt + 1) % READINGS[k].length; }), { label: `${r.name}: the other pure reading` }));
      const rm = button('', ICON.x, set(() => { notes.splice(i, 1); }), { label: `Take ${r.name} away`, cls: 'book-x' }); rm.disabled = notes.length <= 2; kids.push(rm);
      return H('span', { class: 'book-chip' }, ...kids);
    }), ...(notes.length < 4 ? [button('Add a note', null, () => { notes.push({ d: Math.max(...notes.map(n => n.d)) + 3, alt: 0 }); clear(); step = 0; draw(); }, { cls: 'book-add' })] : []));
    void w;
  }
  /** step 2, a halving at a time: each marker drops an octave, and sounds */
  function halve() {
    const w = working(notes), most = Math.max(...w.halvings);
    st.voice(Array.from({ length: most + 1 }, (_, k) => ({ amps: [], dur: 0.5, voices: w.notes.map((n, i) => tone(n.hz / 2 ** Math.min(k, w.halvings[i]))) })));
    if (still() || !most) { draw(); return; }
    for (let k = 0; k <= most; k++) timers.push(window.setTimeout(() => draw(w.notes.map(() => k)), k * 500));
  }
  /** step 3: the note that holds the 1 is named, and sounds (a hidden note has its own button) */
  function findOne() {
    const w = working(notes);
    if (w.one !== null) st.voice([{ amps: [], dur: 1.6, voices: [tone(w.notes[w.one].hz)] }]);
    draw();
  }
  const go = (s: number) => { clear(); step = s; if (s === 2) halve(); else if (s === 3) findOne(); else draw(); };
  const stepBtns = [button('1 · Clear the fractions', null, () => go(1)), button('2 · Fold out the 2s', null, () => go(Math.max(2, step >= 1 ? 2 : 1))),
    button('3 · Find the 1', null, () => go(step >= 2 ? 3 : step + 1))];
  const all = button('All', ICON.play, () => { clear(); step = 1; draw(); timers.push(window.setTimeout(() => { step = 2; halve(); }, 900), window.setTimeout(() => { step = 3; findOne(); }, 900 + 600 * 4)); });
  const reset = button('Again', ICON.reset, () => { clear(); step = 0; draw(); });
  const hid = button('Hidden note', ICON.play, () => {
    const w = working(notes), f = nearA2(w.gcdHz);
    st.voice([{ amps: [], dur: 3, voices: [tone(f), ...w.notes.map(n => tone(n.hz))] }]);
    out.textContent = `The hidden note, ${w.hiddenName}, ${f.toFixed(2)} Hz, under the chord.`;
  });
  const pre = choice('Chord', [['major', 'A C♯ E'], ['minor', 'A C E'], ['fifth', 'A E'], ['inverted', 'C♯ E A'], ['major7', 'F A C E'], ['root-5-7', 'A E G♯']],
    (params.preset in FOLD ? params.preset : 'major') as 'major', v => { notes = FOLD[v].map(d => ({ d, alt: 0 })); clear(); step = 0; draw(); }, true);
  draw();
  return frame('book-fig-fold', svg, bar(...stepBtns, all, reset, hid), lines, chips, H('div', { class: 'book-figbar' }, pre.el), out);
}
