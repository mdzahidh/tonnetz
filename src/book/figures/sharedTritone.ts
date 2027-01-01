// shared-tritone (15b; docs/BOOK_FIGURES-III-V.md): G7 above and D♭7 below on one line of half steps, C between them;
// the two frets the dominants share, B (C♭) and F, lit in both rows and joined. "Resolve" moves either chord's notes to
// C (arrows with their frets, VL's pairing) and sounds it. A switch shows the tritone's size: 600¢ on the frets;
// pure, B to F is 7/5 (582.5¢) read in G7 as 4 : 5 : 6 : 7, and 10/7 (617.5¢) read in D♭7, where F is harmonic 5 and
// C♭ harmonic 7: 7/5 × 10/7 = 2, so the two are 17.5¢ either side of 600¢.
import { midiHz } from '../../models/pitch';
import { S } from '../../view/svg';
import { ct } from '../tuning';
import { voiceMoves } from '../../view/transitions';
import { pcOf, spellUp, plainName } from '../../models/note';
import type { Level } from '../book';
import { tone, type Step } from '../listen';
import { above } from './chords35';
import { button, choice, frame, readout, svgBox, bar } from './kit';
import type { BookState } from './state';

/** a dominant 7th's notes voiced on the figure's line: B and F where G7 has them (G3 B3 D4 F4), each other note in the
 *  octave from G3 up */
const voiced = (notes: string[]) => notes.map(n => above(pcOf(n), 55));
export function tritoneSides(key: string) {
  const V = spellUp(key, 4, 7), sub = plainName(spellUp(key, 1, 1));
  const v7 = [V, spellUp(V, 2, 4), spellUp(V, 4, 7), spellUp(V, 6, 10)];
  // the substitute spelled from its root, its 3 and ♭7 the dominant's ♭7 and 3: D♭ F A♭ C♭
  const s7 = [sub, spellUp(sub, 2, 4), spellUp(sub, 4, 7), spellUp(sub, 6, 10)];
  const home = [key, spellUp(key, 2, 4), spellUp(key, 4, 7)];
  return { V: V + '7', sub: sub + '7', v7, s7, home, pure: { fromV: ct(7 / 5), fromSub: ct(10 / 7) } };
}
/** a dominant's notes moved to home: the app's pairing, each voice the short way round */
export const resolveOf = (dom: string[], home: string[]) => voiceMoves(dom, home);

export function sharedTritone(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  void level;
  const key = p.key ?? 'C', t = tritoneSides(key);
  const lo = 54, hi = 66, X = (m: number) => 70 + (m - lo) * 46, W = 70 + (hi - lo) * 46 + 30;
  const svg = svgBox(W, 250, `${t.V} and ${t.sub} on one line of half steps, ${key} between them`);
  const Y = { v: 50, home: 125, sub: 200 };
  let resolved: 'V' | 'sub' | null = null, pure = false;
  const out = readout();
  const rows: [keyof typeof Y, string, string[]][] = [['v', t.V, t.v7], ['home', key, t.home], ['sub', t.sub, t.s7]];
  const midiOf = (row: keyof typeof Y, n: string) => (row === 'home' ? ({ [pcOf(key)]: 60, [pcOf(t.home[1])]: 64, [pcOf(t.home[2])]: 55 } as Record<number, number>)[pcOf(n)] : voiced([n])[0]);
  const draw = () => {
    svg.replaceChildren();
    for (const [row, name, ns] of rows) {
      const y = Y[row];
      svg.append(S('line', { x1: X(lo) - 10, y1: y, x2: X(hi) + 10, y2: y, class: 'book-rowline' }));
      for (let m = lo; m <= hi; m++) svg.append(S('line', { x1: X(m), y1: y - 4, x2: X(m), y2: y + 4, class: 'book-rowline' }));
      svg.append(S('text', { x: 8, y: y + 5, class: 'book-note' }, name));
      for (const n of ns) {
        const m = midiOf(row, n), shared = row !== 'home' && [pcOf(t.v7[1]), pcOf(t.v7[3])].includes(pcOf(n));
        svg.append(S('circle', { cx: X(m), cy: y, r: 9, class: 'book-tt-dot' + (shared ? ' lit' : '') + (row === 'home' ? ' home' : '') }),
          S('text', { x: X(m), y: row === 'sub' ? y + 27 : y - 15, 'text-anchor': 'middle', class: 'book-small' + (shared ? ' book-lit' : '') }, n));
      }
    }
    // the shared pair, joined across the three rows
    for (const n of [t.v7[1], t.v7[3]]) { const x = X(voiced([n])[0]); svg.insertBefore(S('line', { x1: x, y1: Y.v + 10, x2: x, y2: Y.sub - 10, class: 'book-tt-join' }), svg.firstChild); }
    const bx = X(voiced([t.v7[1]])[0]), fx = X(voiced([t.v7[3]])[0]);
    const size = (v: number) => `${v.toFixed(1)}¢`;
    svg.append(S('text', { x: (bx + fx) / 2, y: Y.v - 32, 'text-anchor': 'middle', class: 'book-small book-ratio' }, pure ? `${t.v7[1]} to ${t.v7[3]}: 7/5, ${size(t.pure.fromV)}` : `${t.v7[1]} to ${t.v7[3]}: 600¢`),
      S('text', { x: (bx + fx) / 2, y: Y.sub + 46, 'text-anchor': 'middle', class: 'book-small book-ratio' }, pure ? `${t.s7[3]} to ${t.s7[1]}: 10/7, ${size(t.pure.fromSub)}` : `${t.s7[3]} to ${t.s7[1]}: 600¢`));
    if (resolved) {
      const [row, ns] = resolved === 'V' ? ['v', t.v7] as const : ['sub', t.s7] as const, r = resolveOf(ns, t.home), y0 = Y[row], y1 = Y.home + (row === 'v' ? -11 : 11);
      for (const n of ns) {
        const mv = r.moves.find(v => v.from === n), m0 = midiOf(row, n), m1 = m0 + (mv?.frets ?? 0), x0 = X(m0), x1 = X(m1);
        const ya = y0 + (row === 'v' ? 11 : -11);
        svg.append(S('path', { d: `M${x0} ${ya}L${x1} ${y1}`, class: mv ? 'book-tt-arrow' : 'book-tt-held' }));
        if (mv) svg.append(S('text', { x: (x0 + x1) / 2 + (x1 >= x0 ? 12 : -12), y: (ya + y1) / 2 + 4, 'text-anchor': x1 >= x0 ? 'start' : 'end', class: 'book-arrowtext' }, `${mv.frets > 0 ? '+' : '−'}${Math.abs(mv.frets)}`));
      }
    }
  };
  const play = (which: 'V' | 'sub') => {
    resolved = which; draw();
    const ns = which === 'V' ? t.v7 : t.s7, row = which === 'V' ? 'v' : 'sub', r = resolveOf(ns, t.home);
    const m0 = ns.map(n => midiOf(row, n)), m1 = ns.map((n, i) => m0[i] + (r.moves.find(v => v.from === n)?.frets ?? 0));
    const step: Step = { amps: [], dur: 3, voices: m0.flatMap((a, i) => (a === m1[i] ? [tone(midiHz(a))] : [{ ...tone(midiHz(a)), until: 1.5 }, { ...tone(midiHz(m1[i])), at: 1.5 }])) };
    st.voice([step]);
    const words = ns.map(n => { const mv = r.moves.find(v => v.from === n); return mv ? `${n} → ${mv.to} ${mv.frets > 0 ? '+' : '−'}${Math.abs(mv.frets)}` : `${n} held`; });
    out.textContent = `${which === 'V' ? t.V : t.sub} to ${key}: ${words.join(', ')}.`;
  };
  const rv = button(`Resolve ${t.V}`, null, () => play('V'), { cls: 'book-btn-main' });
  const rs = button(`Resolve ${t.sub}`, null, () => play('sub'), { cls: 'book-btn-main' });
  const mode = choice('Tuning', [['frets', 'On the frets'], ['pure', 'Pure']], 'frets', v => { pure = v === 'pure'; draw(); });
  draw();
  out.textContent = `${t.V} and ${t.sub} share two frets: ${t.v7[1]} (${t.s7[3]}) and ${t.v7[3]}.`;
  return frame('book-fig-tt', svg, bar(rv, rs, mode.el), out);
}
