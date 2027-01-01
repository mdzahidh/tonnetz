// Figure F37, the intervals at a glance (F51, F53, F54): a quick lookup for players. The frets 0 to 12 above a root,
// one row each: the fret, the interval with its degree, the pure 5-limit ratio the fret stands for, that ratio's odd
// limit, and the harmonic marks. A row's ratio is the lattice point on its fret with the fewest steps of 3 and 5, which
// is also the ratio that weighs most in the fret's TD₁₂ price (tests/bookFigures.test.ts); the tritone has two that
// share its price equally, 45/32 and 64/45. The marks are read from the ratio, with harmonics up to 9 (the fit rule,
// Chapter 21): odd parts 1 and n, the note's n a green disc (the note is the root's harmonic n), the root's n a gold
// square, yellow (the root is the note's harmonic n: the note is its parent), one mark per row, the root's own harmonic
// first. One more, which no 5-limit ratio holds: harmonic 7 on the ♭7's fret, a lime disc, near and not on (31.2¢).
// Beside the mark, Chapter 5's family word where it says more: parent, or sibling under which parent (F56). The footnotes (1 to 5) are the figure's own, each with its link into the book.
// Every cell from the core and the lattice, never retyped. It plays nothing: Chapter 5's other figures sound them.
import { H } from '../../view/svg';
import { STEPS, fret, type Pt } from '../../core/cd';
import { stepInterval, stepRatio } from '../../view/theory';
import { open } from '../../view/kbLink';
import { ct, oddPart, type Ratio } from '../tuning';
import './figures.css';
import type { BookState } from './state';

const DEGREE = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7', '8'];
/** a parent named by its interval over the root (the 4 and the ♭6 are the two a sibling can have, odd parts ≤ 9) */
const NAME: Record<number, string> = { 5: 'perfect\u00a04th', 8: 'minor\u00a06th' };   // (a name never breaks across lines)
/** the fret against the pure note, in words: d = pure − fret; the pure note below the fret means the fret is sharp
 *  (the map's hover says the same d as "the pure note is … below it": againstFret) */
export const fretWords = (d: number) => (Math.abs(d) < 0.05 ? 'exact' : `${Math.abs(d).toFixed(1)}¢ ${d < 0 ? 'sharp' : 'flat'}`);
/** a ratio's odd limit: the larger of its two odd parts, once the 2s are struck out */
export const oddLimit = ([n, d]: Ratio) => Math.max(oddPart(n).odd, oddPart(d).odd);
/** the highest harmonic players count as a root's own (the fit rule, Chapter 21: 1, 3, 5, 7, 9) */
export const HIGHEST = 9;
export interface Reading { ratio: Ratio; cents: number; odd: number; dev: number; fret: string }
/** up: the note is the root's harmonic n; down: the root is the note's harmonic n; near: the fret is near the root's
 *  harmonic n, off by `off` (harmonic 7, which no 5-limit ratio holds) */
export interface Mark { kind: 'up' | 'down' | 'near'; n: number; off?: string }
export interface IntervalRow { f: number; degree: string; name: string; readings: Reading[]; scale: '' | 'major' | 'minor' | 'both'; marks: Mark[]; family?: string; note?: 4 | 5 }

/** the nearest lattice point on fret f (fewest steps |a| + |b|; the tritone's tie goes to (2, 1)) */
export function nearest(f: number): Pt {
  let best: Pt = [0, 0], d = Infinity;
  for (let b = -3; b <= 3; b++) for (let a = -6; a <= 6; a++) {
    if (fret([a, b]) !== f % 12) continue;
    const s = Math.abs(a) + Math.abs(b);
    if (s < d || (s === d && a > best[0])) { d = s; best = [a, b]; }
  }
  return best;
}
/** one pure reading of fret f: its ratio, cents, odd limit and how the fret misses it */
export function reading(f: number, ratio: Ratio): Reading {
  const cents = ct(ratio[0] / ratio[1]), dev = cents - 100 * f;
  return { ratio, cents, odd: oddLimit(ratio), dev, fret: fretWords(dev) };
}
/** the harmonic mark of fret f, one per row, as players read it: the note as the root's harmonic first (from the
 *  ratio, note/root with odd parts n and 1, n ≤ 9; the octave is harmonic 2), then harmonic 7 near its fret (12-TET:
 *  round(1200·log₂7) mod 12 = 10; no 5-limit ratio holds it), then the root as the note's harmonic (odd parts 1 and n).
 *  So the ♭7 reads as near harmonic 7, where a dominant 7th fits one series, not as "the root is its harmonic 9" (16/9),
 *  which is true but no player says (F55). */
export function marksOf(f: number, [n, d]: Ratio): Mark[] {
  if (f === 12) return [{ kind: 'up', n: 2 }];
  const note = oddPart(n).odd, root = oddPart(d).odd, h7 = ct(7) % 1200;
  if (root === 1 && note <= HIGHEST) return [{ kind: 'up', n: note }];
  if (((Math.round(h7 / 100) % 12) + 12) % 12 === f) return [{ kind: 'near', n: 7, off: `fret ${fretWords(h7 - 100 * f)}` }];
  if (note === 1 && root <= HIGHEST) return [{ kind: 'down', n: root }];
  return [];
}
/** the family word, in Chapter 5's terms, where it says more than the mark: the root's parent (the root is the note's
 *  harmonic: the 4 and the ♭6), or the root's sibling, both harmonics of a third note, its parent (odd parts p and q,
 *  both > 1, up to 9: the 6, 5/3, under the 4; the ♭3, 6/5, under the ♭6). The parent lies q harmonics below the root. */
export function familyOf([n, d]: Ratio): string | undefined {
  const note = oddPart(n).odd, root = oddPart(d).odd;
  if (note === 1 && root > 1 && root <= HIGHEST) return 'parent';
  if (note > 1 && root > 1 && Math.max(note, root) <= HIGHEST) return `sibling, parent: ${NAME[((-Math.round(ct(root) / 100)) % 12 + 12) % 12]}`;
  return undefined;
}
/** the marks, and the family word where it belongs: "parent" only beside a parent's mark (the ♭7, whose mark is harmonic
 *  7, is not called the root's grandparent: true by 16/9, but not how players read it, F55) */
const withFamily = (marks: Mark[], family?: string) => ({ marks, ...(family && (family !== 'parent' || marks[0]?.kind === 'down') ? { family } : {}) });
/** the thirteen rows over C */
export function intervalRows(): IntervalRow[] {
  return Array.from({ length: 13 }, (_, f) => {
    const p = nearest(f), k = f % 12;
    const ratios: Ratio[] = f === 12 ? [[2, 1]] : f === 6 ? [stepRatio([2, 1]), stepRatio([-2, -1])] : [stepRatio(p)];
    const maj = STEPS[''].includes(k), min = STEPS.m.includes(k);
    const name = f === 0 ? 'unison' : f === 12 ? 'octave' : f === 6 ? 'tritone' : stepInterval([0, 0], p).name ?? '';
    return { f, degree: DEGREE[f], name, readings: ratios.map(r => reading(f, r)), scale: maj && min ? 'both' : maj ? 'major' : min ? 'minor' : '',
      ...withFamily(marksOf(f, ratios[0]), familyOf(ratios[0])), ...(f === 10 ? { note: 4 as const } : f === 6 ? { note: 5 as const } : {}) };
  });
}
export const markWords = (m: Mark) => (m.kind === 'up' ? `the root’s harmonic ${m.n}` : m.kind === 'down' ? `the root is this note’s harmonic ${m.n}` : `near the root’s harmonic ${m.n}, ${m.off}`);
/** the notes under the table: [text before, link text, the article it opens, text after] */
export const NOTES: [string, string, string, string][] = [
  ['From 3s and 5s alone, as on the map: the ', '5-limit lattice', 'fiveLimit', '. The simplest such ratio near the fret.'],
  ['The larger odd number left once the 2s are struck out (6/5 → 5). Smaller is simpler. ', 'TD₁₂', 'td', ' prices by it.'],
  ['Harmonics 1 to 9, as in the ', 'fit rule', 'fit', '. A parent: a note the root is a harmonic of (over C: F and A♭). Siblings share a parent: C and A under F, C and E♭ under A♭.'],
  ['Two pure notes lie near this fret: 16/9 (3.9¢ below) and harmonic 7, 7/4 (31.2¢ below). The ', 'blues', 'harmonic7', '’ 7th is no one pitch; barbershop singers tune theirs to harmonic 7.'],
  ['No harmonic tie to the root. In a dominant 7th it ', 'pulls', 'tritone', '.'],
];

const mark = (m: Mark) => H('span', { class: `book-ivt-m ${m.kind}`, title: markWords(m) }, H('span', { class: 'book-ivt-mn' }, String(m.n)),
  ...(m.off ? [H('span', { class: 'book-ivt-off' }, m.off)] : []));

/** the table, as a figure or as the lookup's block */
export function intervalTable(): HTMLElement {
  const rows = intervalRows();
  const sup = (n: number) => H('sup', { class: 'book-ivt-fn' }, String(n));
  const head: [string, string, number][] = [['Fret', 'num', 0], ['Interval (degree)', '', 0], ['Pure ratio', 'mid', 1], ['Odd limit', 'mid', 2], ['Harmonic', '', 3]];
  const table = H('table', { class: 'book-ivt' });
  table.append(H('thead', {}, H('tr', {}, ...head.map(([h, c, n]) => H('th', { scope: 'col', ...(c ? { class: c } : {}) }, h, ...(n ? [sup(n)] : []))))));
  const body = H('tbody');
  const join = (r: IntervalRow, f: (x: Reading) => string) => [...new Set(r.readings.map(f))].join(' · ');
  for (const r of rows)
    body.append(H('tr', { class: 'book-ivt-row', 'data-f': r.f },
      H('th', { scope: 'row', class: 'num' }, String(r.f)),
      H('td', { class: 'name' }, r.name, ' ', H('span', { class: 'deg' }, `(${r.degree})`), ...(r.note ? [sup(r.note)] : [])),
      H('td', { class: `mid ratio${r.f === 6 ? ' muted' : ''}` }, join(r, x => `${x.ratio[0]}/${x.ratio[1]}`)),
      H('td', { class: `mid${r.f === 6 ? ' muted' : ''}` }, join(r, x => String(x.odd))),
      H('td', { class: 'harm', 'aria-label': [...r.marks.map(markWords), ...(r.family ? [r.family] : [])].join('; ') || 'none' },
        ...(r.marks.length ? r.marks.map(mark) : [H('span', { class: 'book-ivt-none', 'aria-hidden': 'true' }, '–')]),
        ...(r.family ? [H('span', { class: 'book-ivt-fam' }, `(${r.family})`)] : []))));
  table.append(body);
  const key = H('p', { class: 'book-ivt-legend' },
    ...([['up', 'the root’s harmonic'], ['down', 'parent: the root is this note’s harmonic'], ['near', 'near the root’s harmonic']] as const)
      .map(([k, w]) => H('span', { class: 'book-ivt-key' }, H('span', { class: `book-ivt-m ${k}` }, H('span', { class: 'book-ivt-mn' }, 'n')), w)));
  const notes = H('ol', { class: 'book-ivt-notes' }, ...NOTES.map(([a, t, id, b]) => {
    const l = H('a', { href: `?kb=${id}`, class: 'kb-link' }, t);
    l.addEventListener('click', e => { e.preventDefault(); open(id); });
    return H('li', {}, a, l, b);
  }));
  return H('div', { class: 'book-ivt-box' }, H('div', { class: 'book-ivt-scroll' }, table), key, notes);
}
/** as a figure in a chapter */
export const intervalFigure = (_st: BookState): HTMLElement => intervalTable();
/** as the lookup's block {{intervalTable}} (the knowledge base's widget) */
export const intervalWidget = (el: HTMLElement) => { el.append(intervalTable()); };
