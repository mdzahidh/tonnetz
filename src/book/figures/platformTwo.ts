// The platform's presets for Part II (docs/BOOK_FIGURES.md, "New presets of platform": Chapters 10, 12, 13). As in
// Chapter 3's figure (platform.ts) a chord's notes stand on the harmonic series of one low note, each lighting its
// first six harmonics; here every note is given as an exact ratio (never found from fretted pitches), and a switch
// picks among the chord's tunings: harmonic 7 or the key's F, the four kinds of 7th chord, the floor or the leading
// tone added. "Pure / on the frets" shows each fretted note against its plank, its distance said in words.
import { A4 } from '../../models/pitch';
import { S } from '../../view/svg';
import { ct, fretHz, nearA2, oddPart, platform, reduce, val, type Ratio, centsWords } from '../tuning';
import { tone } from '../listen';
import { button, choice, frame, lanes, logX, playButton, readout, svgBox, textW, bar } from './kit';
import type { BookState } from './state';

/** one note: its name, its fret (half steps from A4) and its pure pitch as a ratio to the preset's reference */
export interface RNote { name: string; n: number; r: Ratio; /** sounded on its fret in either tuning (the fret's F) */ fretted?: true }
/** a tuning of the chord: its notes; marks: a plank named ("the root's octave"), a pair marked as a rub, a tritone */
export interface Variant { id: string; label: string; notes: RNote[];
  /** drawn on another tuning's platform, not its own: that tuning's id, and what its notes off a plank are called ("The key’s") */
  on?: { variant: string; say: string };
  mark?: { plank?: [number, string]; rub?: [number, number]; tritone?: [string, string] } }
export interface RPreset { id: string; name: string; ref: number; variants: Variant[] }
const nt = (name: string, n: number, p: number, q = 1): RNote => ({ name, n, r: reduce([p, q]) });
/** half steps from A4 */
const G2 = -26, C3 = -21, A3 = -12;
export const RATIO_PRESETS: Record<string, RPreset> = {
  // Chapter 10: B D F on G2, harmonics 5, 6, 7; or with the key's F (16/9 above G, 45 : 54 : 64)
  diminished: { id: 'diminished', name: 'B° on a low G', ref: fretHz(G2), variants: [
    { id: 'h7', label: 'F as harmonic 7', notes: [nt('B', 2, 5), nt('D', 5, 6), nt('F', 8, 7)] },
    { id: 'key', label: 'The key’s F', notes: [nt('B', 2, 5), nt('D', 5, 6), nt('F', 8, 64, 9)], on: { variant: 'h7', say: 'The key’s' } },
    { id: 'fret', label: 'The fret’s F', notes: [nt('B', 2, 5), nt('D', 5, 6), { ...nt('F', 8, 7), fretted: true }] },
  ] },
  // Chapter 12: the four kinds of 7th chord
  'major-7th': { id: 'major-7th', name: 'The four kinds of 7th chord', ref: fretHz(C3), variants: [
    { id: 'maj7', label: 'Major 7th', notes: [nt('C', -21, 1), nt('E', -17, 5, 4), nt('G', -14, 3, 2), nt('B', -10, 15, 8)], mark: { plank: [16, 'the root’s octave'], rub: [15, 16] } },
    { id: 'm7', label: 'Minor 7th', notes: [nt('A', A3, 5, 3), nt('C', A3 + 3, 2), nt('E', A3 + 7, 5, 2), nt('G', A3 + 10, 3)] },
    { id: 'dom7', label: 'Dominant 7th', notes: [nt('G', -14, 3, 2), nt('B', -10, 15, 8), nt('D', -7, 9, 4), nt('F', -4, 21, 8)], mark: { tritone: ['B', 'F'] } },
    { id: 'dom7key', label: 'Dominant 7th, the key’s F', notes: [nt('G', -14, 3, 2), nt('B', -10, 15, 8), nt('D', -7, 9, 4), nt('F', -4, 8, 3)], mark: { tritone: ['B', 'F'] } },
    { id: 'hdim', label: 'Half-diminished', notes: [nt('B', -10, 15, 8), nt('D', -7, 9, 4), nt('F', -4, 21, 8), nt('A', 0, 27, 8)] },
    { id: 'hdimkey', label: 'Half-diminished, in the key', notes: [nt('B', -10, 15, 8), nt('D', -7, 9, 4), nt('F', -4, 8, 3), nt('A', 0, 10, 3)] },
  ] },
  // Chapter 13: A minor on F, the floor added, the leading tone added
  'minor-with-floor': { id: 'minor-with-floor', name: 'A minor and its floor', ref: fretHz(A3), variants: [
    { id: 'am', label: 'A C E', notes: [nt('A', A3, 1), nt('C', A3 + 3, 6, 5), nt('E', A3 + 7, 3, 2)] },
    { id: 'floor', label: 'Add the floor', notes: [nt('F', A3 - 4, 4, 5), nt('A', A3, 1), nt('C', A3 + 3, 6, 5), nt('E', A3 + 7, 3, 2)] },
    { id: 'gsharp', label: 'Add G♯', notes: [nt('A', A3, 1), nt('C', A3 + 3, 6, 5), nt('E', A3 + 7, 3, 2), nt('G♯', A3 + 11, 15, 8)] },
  ] },
};
/** a tuning's platform: its notes' planks (whole numbers in lowest terms), its bottom note in hertz, the odd parts */
export function ratioPlatform(pre: RPreset, v: Variant) {
  const p = platform(v.notes.map(x => x.r)), lowest = Math.min(...v.notes.map(x => val(x.r)));
  return { planks: p.planks, base: (pre.ref * lowest) / Math.min(...p.planks), odd: p.planks.map(k => oddPart(k).odd) };
}
/** the platform a tuning is drawn on: its own, or the one it is measured against (the key's F against G's planks 5 : 6 : 7) */
export function shownPlatform(pre: RPreset, v: Variant) {
  return ratioPlatform(pre, (v.on && pre.variants.find(x => x.id === v.on!.variant)) || v);
}
/** the notes of a tuning that stand off the planks it is drawn on, each with its distance in cents from the nearest:
 *  the fret's F (31.2¢ above plank 7) and the key's F (27.3¢ above it) */
export function offPlanks(pre: RPreset, v: Variant) {
  const pl = shownPlatform(pre, v);
  return v.notes.map(x => { const p = pitchOf(pre, x, true) / pl.base, k = Math.round(p); return { name: x.name, who: x.fretted ? 'The fret’s' : v.on?.say ?? '', plank: k, cents: ct(p / k) }; })
    .filter(x => x.who && Math.abs(x.cents) >= 1);
}
/** a note's pitch: pure (its ratio to the reference), or its fret */
export const pitchOf = (pre: RPreset, x: RNote, pure: boolean) => (pure && !x.fretted ? pre.ref * val(x.r) : fretHz(x.n));
export { centsWords };

const W = 640, X0 = 64, X1 = 624, SIX = 6;
export function platformTwo(st: BookState, params: Record<string, string>): HTMLElement | null {
  const pre = RATIO_PRESETS[params.preset ?? ''];
  if (!pre) return null;
  let v = pre.variants[0], pure = true;
  const svg = svgBox(W, 250, `${pre.name}: the chord’s notes on the harmonic series of one low note`, 'book-plat');
  const g = S('g'); svg.append(g);
  const out = readout();
  let playing = false;
  const pb = playButton('Play the chord', () => {
    if (playing) { st.quiet(); playing = false; pb.sync(); return; }
    st.voice([{ amps: [], dur: 3, voices: v.notes.map(x => tone(pitchOf(pre, x, pure))) }]);
    playing = true; pb.sync(); const t = window.setTimeout(() => { playing = false; pb.sync(); }, 3000); st.onDispose(() => clearTimeout(t));
  }, () => playing);
  const find = button('Find the platform', null, () => {
    const pl = ratioPlatform(pre, v), b = nearA2(pl.base), f = pure ? b : fretHz(Math.round(12 * Math.log2(b / A4)));
    st.voice([{ amps: [], dur: 2.5, voices: [tone(f)] }]);
    draw(`The bottom note: ${pl.base.toFixed(2)} Hz (plank 1), played ${f.toFixed(2)} Hz. The notes stand on planks ${pl.planks.join(' : ')}.`, true);
  }, { cls: 'book-btn-main' });
  const pick = choice('Tuning', pre.variants.map(x => [x.id, x.label] as [string, string]), v.id, id => { v = pre.variants.find(x => x.id === id)!; draw(); });
  const mode = choice('Pitch', [['pure', 'Pure'], ['frets', 'On the frets']], 'pure', m => { pure = m === 'pure'; draw(); });

  /** `self`: on the tuning's own platform (what "Find the platform" found), where it is otherwise drawn on another's */
  function draw(say = '', self = false) {
    g.replaceChildren();
    const pl = self ? ratioPlatform(pre, v) : shownPlatform(pre, v), fs = v.notes.map(x => pitchOf(pre, x, pure)), pos = fs.map(f => f / pl.base);
    const extra = v.mark?.plank?.[0] ?? 0;
    const top = Math.min(128, Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(...pos, extra) * 1.02))));
    const X = logX(0.85, top * 1.04, X0, X1), AY = 40 + fs.length * 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${AY + 34}`);
    const lit = new Set<number>();
    pos.forEach(p => { for (let m = 1; m <= SIX; m++) { const x = p * m; if (Math.abs(ct(x / Math.round(x))) < 1) lit.add(Math.round(x)); } });
    g.append(S('line', { x1: X0 - 6, y1: AY, x2: X1, y2: AY, class: 'book-axis' }));
    // the planks: numbered where there is room, the chord's own first
    const own = new Set(pl.planks), nums = Array.from({ length: top }, (_, i) => i + 1).sort((a, b) => +own.has(b) - +own.has(a) || +lit.has(b) - +lit.has(a) || a - b)
      .map(n => ({ n, x: X(n), w: textW(String(n), 11.5) }));
    const ln = lanes(nums, 1, 3);
    nums.forEach((u, i) => {
      g.append(S('rect', { x: u.x - 3, y: AY - 4, width: 6, height: 8, rx: 1.5, class: 'book-plank' + (lit.has(u.n) ? ' lit' : ''), 'data-plank': u.n }));
      if (ln[i] >= 0) g.append(S('text', { x: u.x, y: AY + 20, 'text-anchor': 'middle', class: 'book-small' + (lit.has(u.n) ? ' book-lit' : '') }, String(u.n)));
    });
    g.append(S('text', { x: X0 - 12, y: AY + 4, 'text-anchor': 'end', class: 'book-small' }, 'planks'));
    const order = fs.map((_, i) => i).sort((a, b) => fs[a] - fs[b]);
    order.forEach((i, r) => {
      const y = AY - 30 - r * 30, p = pos[i];
      g.append(S('text', { x: X0 - 12, y: y + 4, 'text-anchor': 'end', class: 'book-note' }, v.notes[i].name));
      g.append(S('line', { x1: X(p), y1: y, x2: X(Math.min(p * SIX, top)), y2: y, class: 'book-rowline' }));
      for (let m = 1; m <= SIX; m++) {
        const x = p * m; if (x > top * 1.03) break;
        g.append(S('circle', { cx: X(x), cy: y, r: m === 1 ? 6 : 4.5, class: 'book-hdot ' + (Math.abs(ct(x / Math.round(x))) < 1 ? 'on' : 'off') }));
      }
    });
    // the marks: a plank named, a rub, a tritone
    const mk = v.mark;
    if (mk?.plank) { const x = X(mk.plank[0]); g.append(S('line', { x1: x, y1: 18, x2: x, y2: AY - 6, class: 'book-guide' }), S('text', { x: x - 4, y: 14, 'text-anchor': 'end', class: 'book-small' }, mk.plank[1])); }
    if (mk?.rub) { const [a, b] = mk.rub.map(X); g.append(S('path', { d: `M${a} ${AY + 26}v4H${b}v-4`, class: 'book-rub' })); }
    const notesSaid = order.map(i => `${v.notes[i].name} ${Math.abs(ct(pos[i] / Math.round(pos[i]))) < 1 ? `on plank ${Math.round(pos[i])}` : `${centsWords(ct(pos[i] / Math.round(pos[i])))} plank ${Math.round(pos[i])}`}`);
    let tt = '';
    if (mk?.tritone) {
      const [a, b] = mk.tritone.map(n => v.notes.findIndex(x => x.name === n)), c = ct(fs[b] / fs[a] / (fs[b] / fs[a] > 2 ? 2 : 1));
      const ratio = pure ? (() => { const r = reduce([v.notes[b].r[0] * v.notes[a].r[1], v.notes[b].r[1] * v.notes[a].r[0]]); return `${r[0]}/${r[1]}, `; })() : '';
      tt = ` The tritone ${mk.tritone.join('–')}: ${ratio}${c.toFixed(1)}¢.`;
    }
    const folded = pl.odd.join(' : ');
    const off = offPlanks(pre, v).map(x => ` ${x.who} ${x.name} is ${centsWords(x.cents)} plank ${x.plank}.`).join('');
    out.textContent = say || (pure ? `Planks ${pl.planks.join(' : ')} of ${pl.base.toFixed(2)} Hz (folded ${folded}).${off}${tt}` + (mk?.rub ? ` Planks ${mk.rub.join(' and ')} are a half step apart: a rub.` : '')
      : `On the frets: ${notesSaid.join(', ')}.${tt}`);
    pb.sync();
  }
  draw();
  return frame('book-fig-platform', svg, bar(pick.el), bar(find, pb.el, mode.el), out);
}
