// Figure 3a, the platform: a low note's harmonic series as a row of planks, and the chord's notes standing on it,
// each lighting its first six harmonics, green on a plank, amber between two. The reader moves a note by a fret, adds
// or removes one, and presses "Find the platform": the planks are redrawn for the series that holds every note (found
// on exact ratios, tuning.ts platform) and its bottom note sounds, in the octave nearest 110 Hz. Pure or on the frets.
import { intervalNote } from '../../models/note';
import { A4 } from '../../models/pitch';
import { H, S } from '../../view/svg';
import { PRESETS, ct, fretHz, nearA2, platform, pureOfFrets, val } from '../tuning';
import { tone } from '../listen';
import { button, choice, frame, lanes, logX, playButton, readout, svgBox, textW, bar, ICON } from './kit';
import type { BookState } from './state';

const W = 640, X0 = 64, X1 = 624, SIX = 6;
/** a pitch's name as its interval over the open A spells it: C♯ and G♯, the 3rd and 7th, and E♭, the ♭5 */
export const pcName = (f: number) => intervalNote('A', Math.round(12 * Math.log2(f / A4)));

/** the notes of a chord, as frets above a low note (half steps from A4): their pitches, pure (each note's exact ratio
 *  to the lowest) or on the frets */
export function notesHz(low: number, frets: number[], pure: boolean) {
  const lo = Math.min(...frets), f0 = fretHz(low + lo);
  return frets.map(k => (pure ? f0 * val(pureOfFrets(k - lo)) : fretHz(low + k)));
}
/** the platform of a chord: its planks and its bottom note in hertz */
export function platformOf(low: number, frets: number[]) {
  const lo = Math.min(...frets), p = platform(frets.map(k => pureOfFrets(k - lo)));
  return { planks: p.planks, base: fretHz(low + lo) / Math.min(...p.planks) };
}
/** where a pitch stands on a platform: its plank number (not whole when it falls between two) */
export const plankOf = (f: number, base: number) => f / base;
/** on a plank: within 1¢ of a whole number */
export const onPlank = (x: number) => Math.abs(ct(x / Math.round(x))) < 1;

export function platformFigure(st: BookState, params: Record<string, string>): HTMLElement {
  const pset = PRESETS[params.preset ?? 'major'] ?? PRESETS.major;
  // (a preset with its platform given, Parts III to V: its notes stand on the planks given, and with forms the reader
  // steps from one chord to the next on the same platform)
  let form = pset.forms ? Math.max(0, pset.forms.findIndex(f => f.low === pset.low)) : 0;
  const given = (): typeof pset => (pset.forms ? { ...pset, ...pset.forms[form] } : pset);
  let pre = given();
  const fixed = pset.base !== undefined;
  const platOf = (low: number, fr: number[]) => (fixed ? { planks: pre.planks!, base: pset.base! } : platformOf(low, fr));
  const hzOf = (low: number, fr: number[], pu: boolean) => (fixed && pu ? pre.planks!.map(k => k * pset.base!) : notesHz(low, fr, pu));
  let frets = [...pre.frets], pure = true, plat = platOf(pre.low, frets);
  const noFund = !!pre.noFundamental;
  const svg = svgBox(W, 250, 'A chord’s notes on the harmonic series of one low note: the planks', 'book-plat');
  const g = S('g'); svg.append(g);
  const chips = H('div', { class: 'book-chips' }), out = readout();
  let playingChord = false;
  const pb = playButton('Play the chord', () => {
    if (playingChord) { st.quiet(); playingChord = false; pb.sync(); return; }
    const fs = hzOf(pre.low, frets, pure);
    st.voice([{ amps: [], dur: 3, voices: fs.map(f => (noFund ? { ...tone(f), amps: tone(f).amps.map((a, i) => (i ? a : 0)) } : tone(f))) }]);
    playingChord = true; pb.sync(); const t = window.setTimeout(() => { playingChord = false; pb.sync(); }, 3000); st.onDispose(() => clearTimeout(t));
  }, () => playingChord);
  const find = button('Find the platform', null, () => {
    plat = platOf(pre.low, frets);
    // its bottom note, in the octave nearest 110 Hz: pure, or the fret nearest it
    const b = nearA2(plat.base), f = pure ? b : fretHz(Math.round(12 * Math.log2(b / A4)));
    st.voice([{ amps: [], dur: 2.5, voices: [tone(f)] }]);
    draw(`The bottom note: ${pcName(f)}, ${plat.base.toFixed(2)} Hz, played ${f.toFixed(2)} Hz.`);
  }, { cls: 'book-btn-main' });
  const mode = choice('Tuning', [['pure', 'Pure'], ['frets', 'On the frets']], 'pure', v => { pure = v === 'pure'; draw(); });
  const forms = choice('The form', (pset.forms ?? []).map((f, i) => [String(i), f.name] as [string, string]), String(form), v => {
    form = +v; pre = given(); frets = [...pre.frets]; plat = platOf(pre.low, frets); st.quiet(); playingChord = false; draw();
  }, true);

  function draw(say = '') {
    g.replaceChildren();
    const fs = hzOf(pre.low, frets, pure), pos = fs.map(f => plankOf(f, plat.base));
    const top = Math.min(64, Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(...pos) * 2 + 0.01))));
    const X = logX(0.85, top * 1.04, X0, X1), AY = 34 + fs.length * 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${AY + 30}`);
    // the planks: one tick each, numbered where there is room; lit when a note's harmonic stands on it
    const lit = new Set<number>();
    pos.forEach(p => { for (let m = noFund ? 2 : 1; m <= SIX; m++) { const x = p * m; if (onPlank(x)) lit.add(Math.round(x)); } });
    g.append(S('line', { x1: X0 - 6, y1: AY, x2: X1, y2: AY, class: 'book-axis' }));
    const nums = Array.from({ length: top }, (_, i) => i + 1).map(n => ({ n, x: X(n), w: textW(String(n), 11.5) }));
    const ln = lanes(nums, 1, 3);
    nums.forEach((u, i) => {
      g.append(S('rect', { x: u.x - 3, y: AY - 4, width: 6, height: 8, rx: 1.5, class: 'book-plank' + (lit.has(u.n) ? ' lit' : ''), 'data-plank': u.n }));
      if (ln[i] >= 0) g.append(S('text', { x: u.x, y: AY + 20, 'text-anchor': 'middle', class: 'book-small' + (lit.has(u.n) ? ' book-lit' : '') }, String(u.n)));
    });
    g.append(S('text', { x: X0 - 12, y: AY + 4, 'text-anchor': 'end', class: 'book-small' }, 'planks'));
    // the notes, lowest at the bottom: each a row of its first six harmonics
    const order = fs.map((_, i) => i).sort((a, b) => fs[a] - fs[b]), dy = 30;
    order.forEach((i, r) => {
      const y = AY - 30 - r * dy, p = pos[i], name = pcName(fretHz(pre.low + frets[i]));
      const off = pure ? 0 : ct(fs[i] / hzOf(pre.low, frets, true)[i]);
      g.append(S('text', { x: X0 - 12, y: y + 4, 'text-anchor': 'end', class: 'book-note' }, name));
      g.append(S('line', { x1: X(p), y1: y, x2: X(Math.min(p * SIX, top)), y2: y, class: 'book-rowline' }));
      for (let m = 1; m <= SIX; m++) {
        const x = p * m; if (x > top * 1.03) break;
        const missing = noFund && m === 1, on = onPlank(x);
        g.append(S('circle', { cx: X(x), cy: y, r: m === 1 ? 6 : 4.5, class: 'book-hdot ' + (missing ? 'gone' : on ? 'on' : 'off'), 'data-note': i, 'data-m': m }));
      }
      if (!pure && Math.abs(off) > 0.05) g.append(S('text', { x: X(p) + 10, y: y - 9, class: 'book-small' },
        `the fret is ${Math.abs(off).toFixed(1)}¢ ${off > 0 ? 'sharp' : 'flat'}`));
    });
    // the chips: each note, a fret up or down, or taken away; a note added above the top one
    if (fixed) chips.replaceChildren(...(pset.forms ? [forms.el] : []));
    else chips.replaceChildren(...order.map(i => {
      const nm = pcName(fretHz(pre.low + frets[i]));
      const dn = button('', ICON.minus, () => { frets[i]--; draw(); }, { label: `${nm} down a fret` });
      const upb = button('', ICON.plus, () => { frets[i]++; draw(); }, { label: `${nm} up a fret` });
      const rm = button('', ICON.x, () => { frets.splice(i, 1); draw(); }, { label: `Take ${nm} away`, cls: 'book-x' });
      if (frets.length < 2) rm.disabled = true;
      return H('span', { class: 'book-chip' }, dn, H('b', {}, nm), upb, rm);
    }), ...(frets.length < 6 && !noFund ? [button('Add a note', null, () => { frets.push(Math.max(...frets) + 3); draw(); }, { cls: 'book-add' })] : []));
    const holes = Array.from({ length: 11 }, (_, i) => i + 1).filter(n => !lit.has(n));
    const planks = order.map(i => pos[i]).map(p => (onPlank(p) ? String(Math.round(p)) : p.toFixed(2)));
    out.textContent = say || (noFund ? `Harmonics 2 to 6 of A2: ${[2, 3, 4, 5, 6].map(m => (m * 110).toFixed(0)).join(', ')} Hz. The spacing, and the platform, is still 110 Hz.`
      : `On planks ${planks.join(', ')} of ${plat.base.toFixed(2)} Hz` + (holes.length ? `; holes below 12: ${holes.join(', ')}.` : '.'));
    pb.sync();
  }
  draw();
  return frame('book-fig-platform', svg, chips, bar(find, pb.el, mode.el), out);
}
