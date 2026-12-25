// two-shapes (14d; F203): two chords' shapes on one small neck, in the app's own orientation and colors (NECK-14): the first in orange,
// the second in blue, a note that stays in its place in both rings; a line for each voice, paired low to high (voicesOf), with its half
// steps. One neck for each pair of shapes, one under the other, so the same change can be compared as it is played in several places.
import { H, S } from '../../view/svg';
import { mod } from '../../core/cd';
import { pcOf, pretty } from '../../view/theory';
import { TUNING } from '../../view/voicings';
import { voicesOf } from '../../view/shapeMoves';
import type { Frets } from '../../view/grips';
import { tone } from '../listen';
import { midiHz } from '../listen35';
import { frame, readout } from './kit';
import { bookNeck } from './neckKit';
import { chordOf } from './chords35';
import type { BookState } from './state';

/** "x32010" or, past the 9th fret, "x-x-10-9-8-8": low E first */
export const readGrip = (t: string): Frets => (t.includes('-') ? t.split('-') : [...t]).map(f => (f === 'x' ? null : Number(f)));
export interface Pair { a: Frets; b: Frets; total: number; /** how many notes come in */ added: number; voices: { from: [number, number]; to: [number, number]; by: number }[] }
/** `shapes=x32010>x02210,…`: each pair, its voices as [string, fret] places, and the half steps they move in all */
export function pairsOf(shapes: string): Pair[] {
  return shapes.split(',').map(p => { const [a, b] = p.split('>').map(x => readGrip(x.trim())), at = (g: Frets, m: number): [number, number] => { const s = g.findIndex((f, i) => f !== null && TUNING[i] + f === m); return [s, g[s]!]; };
    const vs = voicesOf(a, b), voices = vs.pairs.map(([x, y]) => ({ from: at(a, x), to: at(b, y), by: y - x })); return { a, b, voices, total: vs.total, added: vs.added.length }; });
}

export function twoShapes(st: BookState, p: Record<string, string>): HTMLElement {
  const [ca, cb] = (p.chords ?? 'C,Am').split(',').map(x => x.trim()), A = chordOf(ca), B = chordOf(cb), out = readout();
  // (one stretch of the neck for them all, so that they can be compared by eye)
  const pairs = pairsOf(p.shapes ?? 'x32010>x02210'), all = pairs.flatMap(q => [...q.a, ...q.b]).filter((f): f is number => f !== null), low = Math.min(...all) > 4 ? Math.min(...all) : 0, hi = Math.max(low + 4, ...all) + (low ? 0 : 1);
  const cards = pairs.map(q => {
    const n = bookNeck(`${ca} and ${cb} on the neck`, low, hi, { fw: hi - low > 5 ? 44 : 50, sp: 26, top: 20 }); n.svg.style.width = `${n.svg.viewBox.baseVal?.width || Number(n.svg.getAttribute('viewBox')!.split(' ')[2])}px`; n.svg.style.maxWidth = '100%';
    const name = (c: typeof A, s: number, f: number) => pretty(c.notes.find(x => pcOf(x) === mod(TUNING[s] + f, 12)) ?? '');
    const dot = (s: number, f: number, cls: string, t: string) => { const g = S('g', { class: `book-ndot two ${cls}` }); g.append(S('circle', { cx: n.x(f), cy: n.y(s), r: 11 }), ...(cls === 'held' ? [S('circle', { cx: n.x(f), cy: n.y(s), r: 8.6, class: 'in' })] : []), S('text', { x: n.x(f), y: n.y(s) + 4.2, 'text-anchor': 'middle' }, t)); n.dots.append(g); };
    q.a.forEach((f, s) => { if (f !== null) dot(s, f, q.b[s] === f ? 'held' : 'from', name(A, s, f)); }); q.b.forEach((f, s) => { if (f !== null && q.a[s] !== f) dot(s, f, 'to', name(B, s, f)); });
    for (const v of q.voices) { const [x1, y1, x2, y2] = [n.x(v.from[1]), n.y(v.from[0]), n.x(v.to[1]), n.y(v.to[0])], len = Math.hypot(x2 - x1, y2 - y1); if (!len) continue;
      const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len], [ex, ey] = [x2 - ux * 14, y2 - uy * 14], hd = (k: number) => `${(ex - 6 * ux + k * 4 * uy).toFixed(1)} ${(ey - 6 * uy - k * 4 * ux).toFixed(1)}`, m = v.from[0] === v.to[0] ? 0.5 : 0.7;
      n.under.append(S('path', { d: `M${(x1 + ux * 13).toFixed(1)} ${(y1 + uy * 13).toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}M${hd(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}L${hd(-1)}`, class: 'book-two-line' }));
      n.over.append(S('text', { x: x1 + (x2 - x1) * m, y: y1 + (y2 - y1) * m + 4, 'text-anchor': 'middle', class: 'book-two-n' }, v.by ? `${v.by > 0 ? '+' : '−'}${Math.abs(v.by)}` : '0')); }
    // (its name over its lowest note, where that is not the root: Am/C)
    const low1 = (c: typeof A, nm: string, g: Frets) => { const s = g.findIndex(f => f !== null), b = name(c, s, g[s]!); return b === pretty(c.root) ? nm : `${nm}/${b}`; }, na = low1(A, ca, q.a), nb = low1(B, cb, q.b);
    const code = (g: Frets) => g.map(f => f ?? 'x').join(g.some(f => (f ?? 0) > 9) ? ' ' : ''), say = `${na} ${code(q.a)} to ${nb} ${code(q.b)}: ${q.total} half steps in all`;
    const card = H('button', { type: 'button', class: 'book-two', 'aria-label': `${say}. Play it` }, H('span', { class: 'book-two-h' }, H('b', {}, H('span', { class: 'from' }, na), ' → ', H('span', { class: 'to' }, nb)), H('span', {}, `${q.total} half steps in all`)), n.svg);
    const strum = (g: Frets) => ({ amps: [], dur: 1.8, voices: g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])).map((k, i) => ({ ...tone(midiHz(k)), at: i * 0.045 })) });
    card.addEventListener('click', () => { st.voice([strum(q.a), strum(q.b)]); out.textContent = `${say}.`; }); return card; });
  out.textContent = 'Click one to hear it.';
  return frame('book-fig-two', H('div', { class: 'book-twos' }, ...cards), out);
}
