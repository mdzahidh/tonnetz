// The song as a page to print, or to read from the screen (F315, DO-39): a chord chart (chart.ts) on white paper over the app, with its title to
// type and the shapes to leave out. What is printed is this page and nothing else of the app. Loaded when it is asked for.
import { mod } from '../core/cd';
import { chordOf } from '../models/chordText';
import { chartOf, type ChartBar, type Mark } from './chart';
import { diagram } from './chordChart';
import type { Frets } from '../models/grips';
import type { Slot } from './song';
import { pitches } from '../models/pitch';
import { H, S } from './svg';
import { pcOf } from '../models/note';
import type { Feel } from './timed';
import { fingersFor } from '../models/voicings';
import './chartPage.css';

export interface Page { slots: Slot[]; feel: Feel; bpm: number; title: string; /** the title typed on the page is the song's */ named(title: string): void; /** the home it is in, as the app calls it */ key: string; /** where the capo is and what the song sounds in; '': none */ capo: string; called(name: string): string; keyName(key: string): string;
  /** a bar of a strum, drawn, and what it is called */ strokes(id: string, meter: number): Node; strumName(id: string, meter: number): string }

const path = (d: string, o: Record<string, string | number> = {}) => S('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
/** a quarter rest, as print has it */
const rest = () => { const g = S('svg', { class: 'cp-rest', viewBox: '0 0 12 22', width: 12, height: 22, role: 'img', 'aria-label': 'rest' }); g.append(path('M3.500 2l5 6c-3 2-3 4 0 8c-4-1.500-6 .8-3 4.300', { 'stroke-width': 2.400 })); return g; };
/** ‖: and :‖ */
const sign = (end: boolean) => { const g = S('svg', { class: `cp-rep ${end ? 'z' : 'a'}`, viewBox: '0 0 14 40', width: 14, height: 40, role: 'img', 'aria-label': end ? 'back to the start of the repeat' : 'the repeat starts here' }), x = (n: number) => (end ? 14 - n : n);
  g.append(path(`M${x(2)} 0v40`, { 'stroke-width': 4, 'stroke-linecap': 'butt' }), path(`M${x(7)} 0v40`, { 'stroke-width': 1.300, 'stroke-linecap': 'butt' }), ...[14, 26].map(cy => S('circle', { cx: x(11.500), cy, r: 2, fill: 'currentColor' }))); return g; };

/** a shape as the app draws one, its dots with the fingers that hold them */
function shape(name: string, grip: Frets, o: Page, triad: boolean): HTMLElement {
  const c = chordOf(name)!, ms = pitches(grip), by = fingersFor(grip), on = grip.flatMap((f, s) => (f === null ? [] : [{ f, n: by?.[s] ?? null }])), first = on.filter(x => x.n === 1), barre = first.length > 1 && first.every(x => x.f === first[0].f) && on[on.length - 1].n === 1 ? first[0].f : null;      // (laid to the last string sounded; two notes a finger takes inside a shape are seen by their 1s)
  const finger = (m: number) => { const k = ms.indexOf(m), n = on[k]?.n; return n ? String(n) : ''; }, fretted = on.map(x => x.f).filter(Boolean);
  return H('figure', { class: 'cp-shape' }, H('figcaption', {}, o.called(name), ...(triad ? [H('small', {}, ' triad')] : [])), diagram({ frets: grip, midi: ms, pos: Math.min(...fretted, 0), fingers: 0, barre }, finger, mod(pcOf(c.root), 12)));
}
function mark(m: Mark, o: Page): HTMLElement {
  const it = m.kind === 'chord' ? H('b', {}, o.called(m.name!)) : m.kind === 'rest' ? rest() : H('i', { 'aria-label': 'one beat more' }, '/');
  return H('span', { class: `cp-m ${m.kind}`, style: `flex-grow:${m.len}` }, ...(m.count ? [H('small', { class: 'cp-count' }, m.count)] : []), it);
}
function barOf(b: ChartBar, first: boolean, last: boolean, o: Page): HTMLElement {
  const above = [...(b.key ? [H('span', { class: 'cp-key' }, o.keyName(b.key))] : []), ...(b.strum === null ? [] : [H('span', { class: 'cp-strum' }, o.strokes(b.strum || o.feel.strum, b.meter ?? o.feel.meter))])];
  return H('div', { class: `cp-bar${b.open ? ' open' : ''}${b.times > 1 ? ' turns' : ''}${last ? ' last' : ''}`, 'data-n': b.n ?? '' },
    H('div', { class: 'cp-above' }, ...(first && b.n ? [H('span', { class: 'cp-n' }, String(b.n))] : []), ...above, ...(b.times > 1 ? [H('span', { class: 'cp-times' }, `×${b.times}`)] : [])),
    H('div', { class: 'cp-line' }, ...(b.open ? [sign(false)] : []), ...(b.meter ? [H('span', { class: 'cp-meter', 'aria-label': `${b.meter}/4` }, H('b', {}, String(b.meter)), H('b', {}, '4'))] : []), H('span', { class: 'cp-marks' }, ...b.marks.map(m => mark(m, o))), ...(b.times > 1 ? [sign(true)] : [])));
}

const SHAPES = 'tonnetz-chart-shapes';
/** opened over the app; `back`: where the focus goes when it closes */
export function openChart(o: Page, back: () => void) {
  const c = chartOf(o.slots, o.feel); let withShapes = true; try { withShapes = localStorage.getItem(SHAPES) !== 'no'; } catch { /* no storage */ }
  const title = H('input', { class: 'cp-title', 'aria-label': 'The song’s title', placeholder: 'Type a title', value: o.title, spellcheck: 'false', autocomplete: 'off' }), shapes = H('section', { class: 'cp-shapes', 'aria-label': 'The shapes' }, ...c.shapes.map(x => shape(x.name, x.grip, o, x.triad)));
  const facts = [o.key, `${o.feel.meter}/4`, `${o.bpm} bpm`, ...(o.feel.shuffle ? ['Shuffle'] : [])].join(' · '), n = c.rows.flat().length;
  const paper = H('article', { class: 'cp-paper', 'aria-label': 'The chart' }, H('div', { class: 'cp-head' }, title, H('p', { class: 'cp-facts' }, facts, ...(o.capo ? [' · ', H('b', {}, o.capo)] : [])),
    H('p', { class: 'cp-play' }, H('span', {}, 'Strum'), o.strokes(o.feel.strum, o.feel.meter), H('span', {}, o.strumName(o.feel.strum, o.feel.meter)))), shapes,
    H('section', { class: 'cp-rows', 'aria-label': `${n} bar${n === 1 ? '' : 's'}` }, ...c.rows.map((r, k) => H('div', { class: 'cp-row', style: `--per:${c.per}` }, ...r.map((b, i) => barOf(b, !i, k === c.rows.length - 1 && i === r.length - 1, o))))));
  const box = H('input', { type: 'checkbox', ...(withShapes ? { checked: '' } : {}) }) as HTMLInputElement, printB = H('button', { type: 'button', class: 'cp-print' }, 'Print, or save as PDF'), x = H('button', { type: 'button', class: 'cp-close', 'aria-label': 'Close', title: 'Close (Esc)' }, (() => { const g = S('svg', { viewBox: '0 0 17 17', width: 18, height: 18, 'aria-hidden': 'true' }); g.append(path('M4 4l9 9M13 4l-9 9')); return g; })());
  const el = H('div', { class: 'chart-page', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The song as a page' }, H('div', { class: 'cp-bar-top' }, printB, H('label', {}, box, ' Chord shapes'), H('span', { class: 'cp-gap' }), x), H('div', { class: 'cp-scroll', tabindex: '-1' }, paper));
  const show = () => { shapes.hidden = !box.checked; }; show(); box.addEventListener('change', () => { show(); try { localStorage.setItem(SHAPES, box.checked ? 'yes' : 'no'); } catch { /* no storage */ } });
  title.addEventListener('input', () => o.named(title.value.trim())); title.addEventListener('keydown', e => { if (e.key === 'Enter') title.blur(); });
  // (a browser prints the page's title over it, and offers it as the file's name)
  const was = document.title, on = () => { document.title = title.value.trim() || 'Chord chart'; }, off = () => { document.title = was; }, rest0 = [...document.body.children].filter((e): e is HTMLElement => e instanceof HTMLElement && !e.inert);
  const close = () => { off(); removeEventListener('beforeprint', on); removeEventListener('afterprint', off); document.removeEventListener('keydown', key, true); rest0.forEach(e => { e.inert = false; }); document.documentElement.classList.remove('charting'); el.remove(); back(); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.key === ' ' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement)) e.stopImmediatePropagation(); };
  addEventListener('beforeprint', on); addEventListener('afterprint', off); document.addEventListener('keydown', key, true); x.addEventListener('click', close); printB.addEventListener('click', () => { title.blur(); print(); });
  rest0.forEach(e => { e.inert = true; }); document.documentElement.classList.add('charting'); document.body.append(el); printB.focus({ preventScroll: true });
}
