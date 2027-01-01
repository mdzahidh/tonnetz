// two-rulers (Breakout B; docs/BOOK_FIGURES-III-V.md): one change from the home chord measured twice, under the heading
// "Two rulers". Left, VL's pairing and its total (vl, src/core/cd.ts); right, TD₁₂'s pairing (td12), each
// move with its interval and its price, the total and its band. Above both, a piece of the map with the two chords,
// the second colored by the ruler last touched (the map's own color code). The reader picks the second chord (the
// chapter's ten first); a click on either diagram sounds the change voiced by that pairing.
import { H } from '../../view/svg';
import { chord as corePts, etdFret, mod, td12, tri, vl, type Kind } from '../../core/cd';
import { DEFAULT_ENCODING, band, colourOf } from '../../core/colour';
import type { LineMove } from '../../view/lineDiagram';
import { pcOf } from '../../models/note';
import type { Level } from '../book';
import { choice, frame, readout } from './kit';
import { keyTriangles, lattice } from './lattice';
import { pcOfKey } from './mapPiece';
import { chordOf } from './chords35';
import { movePanel } from './moveDiagram';
import type { BookState } from './state';

const STEP = ['held', 'a half step', 'a whole step', 'a minor 3rd', 'a major 3rd', 'a 4th', 'a tritone'];
/** the chapter's ten, then the rest of the major and minor chords */
export const TEN = ['Am', 'Cm', 'Em', 'E', 'A♭', 'F', 'G', 'Dm', 'Fm', 'B♭'];
export interface Ruled { vl: number; vlMove: LineMove & { total: number }; td12: number; tdMove: LineMove & { total: number }; prices: { from: string; to: string; frets: number; price: number }[]; pure: number; band: string }
/** a change from home to `to`, by both rulers: the pairings, the totals and the band */
export function rulers(home: string, to: string): Ruled {
  const a = chordOf(home), b = chordOf(to);
  const pts = (c: ReturnType<typeof chordOf>) => corePts(pcOf(c.root), (c.kind === 'm' ? 'm' : '') as Kind);
  const X = pts(a), Y = pts(b), spell = (pc: number, c: ReturnType<typeof chordOf>) => c.notes.find(n => pcOf(n) === mod(pc, 12))!;
  const signed = (f0: number, f1: number) => mod(f1 - f0 + 6, 12) - 6;
  const v = vl(X, Y), t = td12(X, Y);
  const line = (pairs: [number, number][]): LineMove & { total: number } => {
    const held = pairs.filter(([x, y]) => x === y).map(([x]) => spell(x, a));
    const moves = pairs.filter(([x, y]) => x !== y).map(([x, y]) => ({ from: spell(x, a), to: spell(y, b), frets: signed(x, y) }));
    return { src: { name: home, root: a.root }, dst: { name: to, root: b.root }, held, moves, total: moves.reduce((s, m) => s + Math.abs(m.frets), 0) };
  };
  const tdPairs: [number, number][] = X.map(p => { const pc = mod(7 * p[0] + 4 * p[1], 12), m = t.moves.find(x => x.fromF === pc); return [pc, m ? m.toF : pc]; });
  const prices = t.moves.map(m => ({ from: spell(m.fromF, a), to: spell(m.toF, b), frets: signed(m.fromF, m.toF), price: m.cost12 }));
  return { vl: v.total, vlMove: line(v.pairs), td12: t.total, tdMove: line(tdPairs), prices, pure: t.pure, band: band(t.total) };
}
const priceOf = (k: number) => etdFret[mod(k, 12)];

export function twoRulers(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', r0 = mod(pcOfKey(key), 12), home = key, own = keyTriangles(r0);
  const rest = [...own.keys()].filter(c => c !== home && !TEN.includes(c));
  let to = 'G', ruler: 'vl' | 'td' = 'td';
  const lat = lattice('The two chords on the map', r0, tri(...own.get(home)!.place)[0], level);
  const left = H('div', { class: 'book-ruler-col', 'data-ruler': 'vl' }), right = H('div', { class: 'book-ruler-col', 'data-ruler': 'td' }), out = readout();
  const draw = () => {
    const r = rulers(home, to), tris = [own.get(home)!, own.get(to)!], pts = [...new Map(tris.flatMap(t => tri(...t.place)).map(q => [q.join(), q])).values()];
    lat.draw(pts, { tris, color: 'off' });
    lat.fit(pts, 0.45, 7);
    const enc = { ...DEFAULT_ENCODING, colour_by: ruler };
    const g = lat.svg.querySelectorAll('g.tris > g.tri')[1]?.querySelector('polygon');
    if (g) (g as SVGElement).style.fill = colourOf(r.vl, r.td12, enc);
    const lp = movePanel(st, r.vlMove), rp = movePanel(st, r.tdMove);
    left.replaceChildren(H('h4', {}, `VL ${r.vl}`), lp.el);
    right.replaceChildren(H('h4', {}, `TD₁₂ ${r.td12.toFixed(2)} · ${r.band}`), rp.el,
      H('ul', { class: 'book-prices' }, ...(r.prices.length ? r.prices.map(m => H('li', {}, `${m.from} → ${m.to}: ${m.frets > 0 ? 'up' : 'down'} ${STEP[Math.abs(m.frets)].replace(/^a /, 'a ')}, ${priceOf(m.frets).toFixed(2)}`)) : [H('li', {}, 'nothing moves')])));
    for (const [el, which] of [[left, 'vl'], [right, 'td']] as const) el.classList.toggle('on', ruler === which);
    out.textContent = `${home} to ${to}: VL ${r.vl}, TD₁₂ ${r.td12.toFixed(2)}, ${r.band}. The map's ${to} is colored by ${ruler === 'vl' ? 'VL' : 'TD₁₂'}, the ruler you touched last.`;
  };
  // (touching a ruler: its diagram played, the map colored by it)
  for (const [el, which] of [[left, 'vl'], [right, 'td']] as const) el.addEventListener('click', () => { if (ruler !== which) { ruler = which; draw(); } });
  const pickTen = choice('The chapter’s ten', TEN.map(c => [c, c] as [string, string]), to, v => { to = v; pickRest.set(''); draw(); });
  const pickRest = choice('Any other', rest.map(c => [c, c] as [string, string]), '', v => { to = v; pickTen.set(''); draw(); });
  draw();
  return frame('book-fig-rulers', H('p', { class: 'book-figtitle' }, 'Two rulers'), lat.svg,
    H('div', { class: 'book-figbar' }, pickTen.el), H('div', { class: 'book-figbar' }, pickRest.el),
    H('div', { class: 'book-rulers' }, left, right), out);
}
