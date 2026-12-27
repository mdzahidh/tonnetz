// The app's way into the book (F47). The main screen needs only this: a term linked to its article, the book's icon,
// and "open the book here". The book itself (its chapters, figures, sound and reader: kb.ts and src/book/) is a
// chunk of its own. It starts loading in the background once the map is drawn, so it never holds up the first view;
// a click that comes before it has arrived shows a spinner until it has. What the app registers for the book (its
// live widgets, the facts about the screen, the level and "show me") is kept here and handed over when it arrives.
import { H, S } from './svg';
import { ARTICLES } from './kbData';
import type { ChapterHooks, Level } from '../book/render';

export { ARTICLES, GROUPS, article, type Article } from './kbData';

type Book = typeof import('./kb');
let book: Book | null = null, loading: Promise<Book> | null = null;
const widgets: [string, (el: HTMLElement) => void][] = [];
let facts: ((id: string) => string) | null = null;
let hooks: { level: () => Level; show: ChapterHooks['show'] } | null = null;
let panelBox: (() => DOMRect | null) | null = null;

/** load the book once (the background preload and a first click share one load) */
export function loadBook(): Promise<Book> {
  loading ??= import('./kb').then(m => {
    for (const [n, d] of widgets) m.setWidget(n, d);
    if (facts) m.setFacts(facts);
    if (hooks) m.setBook(hooks);
    if (panelBox) m.setPanelBox(panelBox);
    book = m;
    return m;
  });
  return loading;
}
/** start loading the book when the browser is idle (after the first view is drawn) */
export function preloadBook() {
  const go = () => { loadBook().catch(() => { loading = null; }); };
  const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (idle) idle(go, { timeout: 2000 }); else setTimeout(go, 300);
}

export const setWidget = (name: string, draw: (el: HTMLElement) => void) => { widgets.push([name, draw]); book?.setWidget(name, draw); };
export const setFacts = (f: (id: string) => string) => { facts = f; book?.setFacts(f); };
export const setBook = (h: { level: () => Level; show: ChapterHooks['show'] }) => { hooks = h; book?.setBook(h); };
/** the book's place on a wide screen: the right panel's box, under its tabs (null: folded) */
export const setPanelBox = (f: () => DOMRect | null) => { panelBox = f; book?.setPanelBox(f); };

// the spinner while the book arrives (one spinning ring with a short label: the app's busy sign)
let wait: HTMLElement | null = null;
function busy(on: boolean) {
  if (on && !wait) {
    wait = H('div', { class: 'busy busy-over', role: 'status', 'aria-live': 'polite' }, H('span', { class: 'spin', 'aria-hidden': 'true' }), 'Opening the book…');
    document.body.append(wait);
  } else if (!on && wait) { wait.remove(); wait = null; }
}
/** open the book at an address or an article; before the book has arrived, a spinner shows until it has */
export function open(id?: string) {
  if (book) { book.open(id); return; }
  busy(true);
  loadBook().then(m => { busy(false); m.open(id); }, () => {
    busy(false); loading = null;
    wait = H('div', { class: 'busy busy-over', role: 'alert' }, 'The book could not be loaded. Check the connection and try again.');
    document.body.append(wait); setTimeout(() => busy(false), 4000);
  });
}

export const svgIcon = (d: string, size = 18) => {
  const s = S('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': 'true' });
  s.append(S('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};
/** the narrow screen's book button (F70, in the style Zahid chose: a solid silhouette, its details cut out in the
 *  button's own background, --bk-cut): a closed book on a slant, its spine with its bands, its page edges, its label */
const art = (inner: string, size: number, cls: string) => {
  const s = S('svg', { viewBox: '0 0 32 32', width: size, height: size, 'aria-hidden': 'true', class: 'bk-art ' + cls });
  s.innerHTML = inner;
  return s;
};
export const closedBookIcon = (size = 30) => art(`<g transform="rotate(-30 16 16)">
  <path d="M9.5 4.2h13.2a1 1 0 0 1 1 1v21.6a1 1 0 0 1-1 1H9.5z" class="f"/>
  <path d="M8 4.8c0-1 .8-1.6 1.8-1.6h12.4l-1.6 1.4H9.8c-.4 0-.7.2-.8.5z" class="f"/>
  <path d="M9.6 5.6h11.4" class="c" stroke-width=".7"/><path d="M9.6 4.6h11" class="c" stroke-width=".5"/>
  <path d="M5.6 6.4a2.6 2.6 0 0 1 2.6-2.6h1.6v24.4H8.2a2.6 2.6 0 0 1-2.6-2.6z" class="f"/>
  <path d="M6.6 8.4h3.2M6.6 10h3.2M6.6 22.4h3.2M6.6 24h3.2" class="c" stroke-width=".9"/>
  <path d="M9.9 4v24" class="c" stroke-width=".8"/>
  <rect x="13.4" y="8" width="7.4" height="5" rx=".6" class="k"/></g>`, size, 'bk-closed');
/** an open book, its two pages with lines of text on them, in the text color */
export const bookIcon = (size = 18) => {
  const s = svgIcon('M8 4.2C6.6 3 4.4 2.6 1.8 2.8v9.6c2.6-.2 4.8.2 6.2 1.4 1.4-1.2 3.6-1.6 6.2-1.4V2.8C11.6 2.6 9.4 3 8 4.2zM8 4.2v9.6', size);
  s.append(S('path', { d: 'M3.6 5.5c1.1-.05 2 .15 2.7.55M3.6 8c1.1-.05 2 .15 2.7.55M9.7 6.05c.7-.4 1.6-.6 2.7-.55M9.7 8.55c.7-.4 1.6-.6 2.7-.55', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.1, 'stroke-linecap': 'round' }));
  return s;
};

/** a term in the app's text, linked to its article: a click opens the book where it is told */
export function term(id: string, text?: string) {
  const a = ARTICLES.get(id);
  const b = H('button', { type: 'button', class: 'kb-term', 'data-kb': id, title: a ? `${a.title}: ${a.summary}` : '' }, text ?? a?.title ?? id);
  b.addEventListener('click', e => { e.stopPropagation(); open(id); });
  return b;
}
