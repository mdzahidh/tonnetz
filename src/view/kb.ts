// The knowledge base is the book (decision 39, F38). It opens as a drawer over the app, so a look-up never loses
// what is on screen: search on top; on the left the book's explorer (its parts and chapters, the open chapter's
// sections, and at the end the lookup: "Reading the symbols", "The intervals at a glance", the A–Z of terms); on the
// right the page. Every link in the app names an article (an ⓘ's "More", a help card's link, a term in a panel,
// [[kb:id]]) and lands in the book: at the section of the chapter that absorbs it (`absorbs: [article@section]`),
// opening a folded level section if that is where it is; an article no chapter absorbs opens as its entry in the
// lookup. Addresses, in the drawer's history and in ?kb=: book:ch01, book:ch01#many-ways, book:symbols#cent,
// book:terms#harmonics (the A–Z, at a term's card), entry:<article> (an article's own page), or an article's id.
import { H, S, closeButton } from './svg';
import { popupOpen } from './popup';
import { bookIcon, svgIcon } from './kbLink';
import { intervalWidget } from '../book/figures/intervalTable';

import { ARTICLES, GROUPS, type Article } from './kbData';
import { ALL_CHAPTERS, chapter, chapterNo, entry, headingId, marksOf, readLink, type Chapter, type Link, type Mark } from '../book/book';
import { CONTENTS, START_HERE, TOUR, type Entry } from '../book/contents';
import { renderChapter, tag, type ChapterHooks, type Level } from '../book/render';
import { closeCard, termButton, type CardNav } from '../book/card';
import { ROW_ID, SYMBOLS, cells } from '../book/lookup';
import { hiddenAt, landAt, readAddress, sectionsOf, shownAt, storyAt } from '../book/sections';
import { isMuted, onMute, setMuted, stopAll } from '../book/sound';
export { ARTICLES, GROUPS, article, type Article } from './kbData';

// ---------------------------------------------------------------- Markdown, the small part we use
// blocks: ## headings (an id may end one: `## Heading {#id}`), paragraphs, "- " and "1. " lists, | tables | (a first
// cell may end `{#id}`: the row is a term's entry); inline: **bold**, *italic*, `code`, and links, each with an
// optional |text: [[id]] or [[kb:id]] to an article (it lands in the book), [[ch05]] to a chapter, [[term:id]] to a
// term's card (the book's lookup)
function inline(s: string, go: (id: string) => void): Node[] {
  const out: Node[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[\[([\w:-]+)(?:\|(.+?))?\]\]|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let at = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > at) out.push(document.createTextNode(s.slice(at, m.index)));
    if (m[1] != null) out.push(H('b', {}, ...inline(m[1], go)));
    else if (m[2] != null) out.push(H('i', {}, ...inline(m[2], go)));
    else if (m[3] != null) out.push(H('code', {}, m[3]));
    else if (m[6] != null) out.push(webLink(m[6], m[7]));
    else out.push(link(readLink(m[4]), m[5], go));
    at = re.lastIndex;
  }
  if (at < s.length) out.push(document.createTextNode(s.slice(at)));
  return out;
}
/** a link to a video or page elsewhere ([text](https://…), F41): a new tab, marked by a drawn play mark in the text
 *  color, so it reads as leaving the book */
function webLink(text: string, url: string): Node {
  const mark = S('svg', { viewBox: '0 0 16 16', width: 14, height: 14, class: 'kb-ext-mark', 'aria-hidden': 'true' });
  mark.append(S('circle', { cx: 8, cy: 8, r: 6.6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 }), S('path', { d: 'M6.6 5.4 10.8 8 6.6 10.6Z', fill: 'currentColor' }));
  return H('a', { href: url, class: 'kb-link kb-ext', target: '_blank', rel: 'noopener noreferrer', title: `Opens in a new tab: ${new URL(url).hostname.replace(/^www\./, '')}` }, mark, text);
}
/** a link: a chapter not yet written, or an article not there, is its text alone */
function link(l: Link, text: string | undefined, go: (id: string) => void): Node {
  if (l.to === 'term') return termButton(l.id, text, cardNav);
  if (l.to === 'chapter') {
    const c = chapter(l.id), name = text ?? `${chapterNo({ id: l.id })}, ${c?.title ?? entry(l.id)?.title ?? l.id}`;
    if (!c) return document.createTextNode(name);
    const a = H('a', { href: `?kb=${BOOK}${c.id}`, class: 'kb-link', title: c.question }, name);
    a.addEventListener('click', e => { e.preventDefault(); open(BOOK + c.id); });
    return a;
  }
  const a = ARTICLES.get(l.id);
  if (!a) return document.createTextNode(text ?? l.id);
  const el = H('a', { href: `?kb=${encodeURIComponent(resolve(l.id))}`, class: 'kb-link', title: a.summary }, text ?? a.title);
  el.addEventListener('click', e => { e.preventDefault(); go(l.id); });
  return el;
}
const cardNav: CardNav = { markdown: t => markdown(t), chapter: id => open(BOOK + id), article: id => open(id), here: () => chapterAt(current)?.id ?? '' };
// a block {{name}}: a live piece of the app, drawn for what is on screen (the Key basics for the home key)
const widgets = new Map<string, (el: HTMLElement) => void>();
export const setWidget = (name: string, draw: (el: HTMLElement) => void) => { widgets.set(name, draw); };
// (the table of intervals is the book's own widget: it comes with the book, not with the main screen)
widgets.set('intervalTable', intervalWidget);

export function markdown(text: string, go: (id: string) => void = open): Node[] {
  const out: Node[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split('\n').filter(l => l.trim());
    if (!lines.length) continue;
    const w = lines.length === 1 && lines[0].trim().match(/^\{\{(\w+)\}\}$/);
    if (w) { const el = H('div', { class: 'kb-widget' }); widgets.get(w[1])?.(el); out.push(el); continue; }
    const h = lines[0].match(/^(#{2,3})\s+(.*)$/);
    if (h && lines.length === 1) {
      const { title, id } = headingId(h[2]);
      out.push(H(h[1].length === 2 ? 'h3' : 'h4', h[1].length === 2 ? { 'data-sec': id } : {}, ...inline(title, go))); continue;
    }
    if (lines.every(l => l.startsWith('- '))) { out.push(H('ul', {}, ...lines.map(l => H('li', {}, ...inline(l.slice(2), go))))); continue; }
    if (lines.every(l => /^\d+\.\s/.test(l))) { out.push(H('ol', {}, ...lines.map(l => H('li', {}, ...inline(l.replace(/^\d+\.\s+/, ''), go))))); continue; }
    if (lines.every(l => l.trim().startsWith('|'))) {
      const rows = lines.filter(l => !/^\|?\s*:?-{2,}/.test(l.trim().replace(/^\|/, '')));
      const [head, ...rest] = rows;
      const row = (r: string) => {
        const c = cells(r), id = c[0]?.match(ROW_ID);
        if (id) c[0] = id[1];
        return H('tr', id ? { 'data-term': id[2] } : {}, ...c.map(x => H('td', {}, ...inline(x, go))));
      };
      out.push(H('div', { class: 'kb-table' }, H('table', {},
        H('thead', {}, H('tr', {}, ...cells(head).map(c => H('th', {}, ...inline(c, go))))),
        H('tbody', {}, ...rest.map(row)))));
      continue;
    }
    out.push(H('p', {}, ...inline(lines.join(' '), go)));
  }
  return out;
}

// ---------------------------------------------------------------- where a link lands
const BOOK = 'book:', ENTRY = 'entry:', START = '';
/** the chapters the reader can open (drafts while developing, decision 13) */
const readable = () => ALL_CHAPTERS.filter(c => chapter(c.id));
/** a link's address in the book (decision 39). An article's id: the section of the chapter that absorbs it (that
 *  chapter's top if the section is not found), else its own entry in the lookup; a symbol's id: its row in "Reading
 *  the symbols"; an address already: itself; anything else: the start page */
export function resolve(id: string | undefined): string {
  if (!id) return START;
  if (id.startsWith(BOOK) || id.startsWith(ENTRY)) return id;
  if (ARTICLES.has(id)) {
    const at = storyAt(id, readable());
    if (!at) return ENTRY + id;
    const known = at.section && sectionsOf(at.chapter).some(s => s.id === at.section);
    return BOOK + at.chapter.id + (known ? '#' + at.section : '');
  }
  if (SYMBOLS?.groups.some(g => g.entries.some(e => e.id === id))) return BOOK + 'symbols#' + id;
  return START;
}

// ---------------------------------------------------------------- the drawer
// (the book's icon, its other icons and a linked term live in kbLink.ts, the part the main screen loads)
export { bookIcon, term } from './kbLink';

/** live context for an article: a sentence about what is on screen (the home key, the chord selected) */
let factFor: (id: string) => string = () => '';
export const setFacts = (f: (id: string) => string) => { factFor = f; };

const search = H('input', { type: 'search', class: 'kb-search', placeholder: 'Search the book', 'aria-label': 'Search the book' }) as HTMLInputElement;
const backBtn = H('button', { type: 'button', class: 'kb-icon', 'aria-label': 'Back', title: 'Back' }, svgIcon('M10 3 L5 8 L10 13'));
const closeBtn = closeButton('Close the knowledge base', 'Close (Esc)');
/** a speaker, drawn; muted, crossed out */
const speaker = (muted: boolean) => svgIcon('M2.5 6H5l3.5-3v10L5 10H2.5z' + (muted ? 'M11 6l4 4M15 6l-4 4' : 'M11 5.5c1.2 1.4 1.2 3.6 0 5M13 3.8c2.1 2.4 2.1 6 0 8.4'), 20);
/** the book's one mute, in the same place on every chapter page */
const muteBtn = H('button', { type: 'button', class: 'kb-icon kb-mute', hidden: '' });
const syncMute = (m: boolean) => { muteBtn.replaceChildren(speaker(m)); muteBtn.setAttribute('aria-pressed', String(m));
  muteBtn.setAttribute('aria-label', m ? 'Sound off: turn the book’s sound on' : 'Sound on: mute the book'); muteBtn.title = m ? 'Sound off (click to turn on)' : 'Sound on (click to mute)'; };
syncMute(isMuted()); onMute(syncMute);
muteBtn.addEventListener('click', () => setMuted(!isMuted()));
const list = H('nav', { class: 'kb-list', 'aria-label': 'The book' });
const page = H('article', { class: 'kb-page' });
// floating (F62): on a wide screen the book opens as a reading window over the map's left side, not modal; its
// contents and its page are two tabs there
const tabRead = H('button', { type: 'button', class: 'kb-tab', 'aria-pressed': 'true' }, 'Reading');
const tabList = H('button', { type: 'button', class: 'kb-tab', 'aria-pressed': 'false' }, 'Contents');
const tabs = H('div', { class: 'kb-tabs' }, tabList, tabRead);
// pinned (F62): the book keeps a column at the screen's left and the app makes room beside it; remembered
const PIN = 'tonnetz-book-pinned';
let pinned = (() => { try { return localStorage.getItem(PIN) === '1'; } catch { return false; } })();
const pinBtn = H('button', { type: 'button', class: 'kb-icon kb-pin' });
// (the mark says what a click does: a pin to pin the floating book, the pin struck through to unpin it)
const syncPin = () => { pinBtn.replaceChildren(svgIcon(pinned ? 'M6 2h4M8 2v4l3 3H5l3-3M8 9v5M2 14L14 2' : 'M6 2h4M8 2v4l3 3H5l3-3M8 9v5', 18));
  pinBtn.setAttribute('aria-pressed', String(pinned)); pinBtn.setAttribute('aria-label', pinned ? 'Unpin the book' : 'Pin the book as a tab of the side panel');
  pinBtn.title = pinned ? 'Unpin: the book floats again, and closes on a Show me' : 'Pin: keep the book open, as a tab of the side panel'; };
syncPin();
pinBtn.addEventListener('click', () => { pinned = !pinned; try { localStorage.setItem(PIN, pinned ? '1' : '0'); } catch { /* no storage */ } syncPin(); placeFloat(); });
const drawer = H('aside', { class: 'kb', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Knowledge base', hidden: '' },
  H('div', { class: 'kb-head' }, backBtn, H('span', { class: 'kb-brand' }, bookIcon(20), 'Knowledge base'), search, muteBtn, pinBtn, closeBtn),
  tabs, H('div', { class: 'kb-main' }, list, page));
/** a slim scrollbar at a pane's left (F62): a pill on a thin track, so the book's right edge is free to drag; the
 *  pane's own bar is hidden. The pill drags, a click on the track pages, the wheel and the keys scroll as ever */
function slimBar(el: HTMLElement) {
  const thumb = H('div', { class: 'kb-thumb' }), bar = H('div', { class: 'kb-bar', 'aria-hidden': 'true' }, thumb);
  el.classList.add('kb-slim'); el.after(bar);
  const sync = () => {
    const shown = !!el.offsetParent && el.scrollHeight > el.clientHeight + 1;
    bar.hidden = !shown; if (!shown) return;
    // at the pane's left, clear of the edge that drags; a tab of the panel (no edge of its own), at its right as the
    // panel's own bar is (F62)
    const tabbed = document.documentElement.classList.contains('kb-tabbed');
    bar.style.top = `${el.offsetTop + 6}px`; bar.style.left = `${el.offsetLeft + (tabbed ? el.offsetWidth - 14 : 4)}px`; bar.style.height = `${el.clientHeight - 12}px`;
    const track = el.clientHeight - 12, h = Math.max(32, track * el.clientHeight / el.scrollHeight);
    thumb.style.height = `${h}px`; thumb.style.transform = `translateY(${(track - h) * el.scrollTop / (el.scrollHeight - el.clientHeight)}px)`;
  };
  el.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(el);
  new MutationObserver(() => requestAnimationFrame(sync)).observe(el, { childList: true, subtree: true });
  new MutationObserver(() => requestAnimationFrame(sync)).observe(drawer, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  thumb.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); thumb.setPointerCapture(e.pointerId); bar.classList.add('on');
    const y0 = e.clientY, s0 = el.scrollTop, track = el.clientHeight - 12, h = thumb.offsetHeight;
    const move = (m: PointerEvent) => { el.scrollTop = s0 + (m.clientY - y0) * (el.scrollHeight - el.clientHeight) / Math.max(1, track - h); };
    const up = () => { thumb.removeEventListener('pointermove', move); bar.classList.remove('on'); };
    thumb.addEventListener('pointermove', move);
    thumb.addEventListener('pointerup', up, { once: true }); thumb.addEventListener('pointercancel', up, { once: true });
  });
  bar.addEventListener('pointerdown', e => {
    if (e.target !== bar) return;
    const t = thumb.getBoundingClientRect();
    el.scrollBy({ top: (e.clientY < t.top ? -1 : 1) * el.clientHeight * 0.9, behavior: 'smooth' });
  });
}
slimBar(list); slimBar(page);
const showTab = (contents: boolean) => { drawer.classList.toggle('kb-show-list', contents); tabRead.setAttribute('aria-pressed', String(!contents)); tabList.setAttribute('aria-pressed', String(contents));
  if (contents) list.querySelector('.kb-sec[aria-current="true"], .kb-ch[aria-current="true"]')?.scrollIntoView?.({ block: 'center' }); };
tabRead.addEventListener('click', () => showTab(false));
tabList.addEventListener('click', () => showTab(true));
/** where the floating book sits: the app gives the map's box (null: the full drawer, on a narrow screen) */
let floatBox: () => DOMRect | null = () => null;
export const setFloat = (f: () => DOMRect | null) => { floatBox = f; };
/** floating is asked for by every way into the book (F78): the full drawer only where the screen is too narrow */
let wantFloat = false;
export function openFloating(id?: string) { if (drawer.hidden) wantFloat = true; open(id); }
/** the book's width, floating: the reading measure and its margins at first (F62), then as dragged (remembered);
 *  never narrower than the measure needs. (Pinned, it is a tab of the right panel, as wide as the panel) */
export const PIN_W = 544;   // (31em of 16px text, 22px either side, the border)
const BOOK_MIN = 460, BW = 'tonnetz-book-width';
let bookW = (() => { try { const v = Number(localStorage.getItem(BW)); return v >= BOOK_MIN ? v : PIN_W; } catch { return PIN_W; } })();
const pinnedNow = () => document.documentElement.classList.contains('kb-tabbed');
const ICON_ROOM = 60;   // the map's book icon (40px at 10px from the map's edge) and a gap
/** pinned, the book is a tab of the right panel, in its box, on every screen (F62: one way, the column at the
 *  screen's left that big screens had is gone) */
let panelBox: () => DOMRect | null = () => null, inTab = false;
export const setPanelBox = (f: () => DOMRect | null) => { panelBox = f; };
function placeFloat() {
  const r = drawer.hidden || !(wantFloat || pinned) ? null : floatBox(), on = !!r, tab = on && pinned;
  pinBtn.hidden = false;
  document.documentElement.classList.toggle('kb-float', on);
  document.documentElement.classList.toggle('kb-tabbed', tab);
  if (tab !== inTab) { inTab = tab; dispatchEvent(new CustomEvent('kb-tab', { detail: tab })); }   // the app shows its tabs, or takes them away
  const p = tab ? panelBox() : null;
  document.documentElement.classList.toggle('kb-folded', tab && !p);   // (the panel folded: its tab with it, F105)
  if (tab && !p) return;
  if (p) {
    drawer.setAttribute('aria-modal', 'false');
    Object.assign(drawer.style, { left: `${Math.round(p.left)}px`, top: `${Math.round(p.top)}px`, width: `${Math.round(p.width)}px`, height: `${Math.round(p.height)}px` });
    return;
  }
  drawer.setAttribute('aria-modal', String(!on));
  if (!r) { drawer.style.left = drawer.style.top = drawer.style.height = drawer.style.width = ''; return; }
  // (right of the map's book icon, which stays in view to close it: F62)
  drawer.style.left = `${Math.round(r.left + ICON_ROOM)}px`; drawer.style.top = `${Math.round(r.top + 8)}px`;
  drawer.style.height = `${Math.round(Math.min(r.height, innerHeight - r.top) - 16)}px`;
  drawer.style.width = `${Math.round(Math.max(Math.min(BOOK_MIN, r.width - ICON_ROOM - 8), Math.min(bookW, r.width - ICON_ROOM - 8)))}px`;
}
addEventListener('resize', placeFloat);
addEventListener('kb-relayout', () => { if (!drawer.hidden) placeFloat(); });   // (the app moved the panel's box)
// the app's layout moves under it (unpinned, the app takes the window back; the panel folds or opens): the floating
// book follows the map's box again, so it is never left where the map was
new ResizeObserver(() => { if (!drawer.hidden) requestAnimationFrame(placeFloat); }).observe(document.body);
// its right edge drags for its width, as the panel's left edge does; a double-click, or Enter, gives the usual width
const bookEdge = H('div', { class: 'kb-edge', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'The book’s width', tabindex: '0',
  title: 'Drag to change the width; double-click for the usual width' });
drawer.append(bookEdge);
{
  const setW = (w: number) => { bookW = Math.round(Math.max(BOOK_MIN, Math.min(w, innerWidth - 120))); placeFloat(); bookW = Math.max(BOOK_MIN, Math.round(drawer.getBoundingClientRect().width)); };
  const keep = () => { try { localStorage.setItem(BW, String(bookW)); } catch { /* no storage */ } };
  bookEdge.addEventListener('pointerdown', e => {
    e.preventDefault(); bookEdge.setPointerCapture(e.pointerId); document.documentElement.classList.add('sizing-w');
    const x0 = e.clientX, w0 = drawer.getBoundingClientRect().width;
    const move = (m: PointerEvent) => setW(w0 + m.clientX - x0);
    const up = () => { bookEdge.removeEventListener('pointermove', move); document.documentElement.classList.remove('sizing-w'); keep(); };
    bookEdge.addEventListener('pointermove', move);
    bookEdge.addEventListener('pointerup', up, { once: true }); bookEdge.addEventListener('pointercancel', up, { once: true });
  });
  bookEdge.addEventListener('dblclick', () => { setW(PIN_W); keep(); });
  bookEdge.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 24 : e.key === 'ArrowLeft' ? -24 : 0;
    if (d) { e.preventDefault(); setW(drawer.getBoundingClientRect().width + d); keep(); }
    else if (e.key === 'Enter') { e.preventDefault(); setW(PIN_W); keep(); }
  });
}
const scrim = H('div', { class: 'kb-scrim', hidden: '' });
document.body.append(scrim, drawer);

/** the history holds addresses; `current` follows the reader's scrolling, so Back returns to the section left */
let history: string[] = [], current = START, opener: Element | null = null;
export const kbOpen = () => !drawer.hidden;
// the level switched (F65): the open page is drawn again at once for the new level, at the section being read
addEventListener('level-change', () => { if (drawer.hidden) return; const at = current; open(at, false, true); });
// the app's book icon follows the book (F62): open or closed, by whatever opened or closed it
new MutationObserver(() => dispatchEvent(new CustomEvent('kb-open', { detail: !drawer.hidden }))).observe(drawer, { attributes: true, attributeFilter: ['hidden'] });
/** the address on the page now (for the checks) */
export const kbAt = () => current;

/** what the book needs from the app: the level, and a way to close the book on the app in a given state */
let bookHooks: { level: () => Level; show: ChapterHooks['show'] } = { level: () => 'intermediate', show: () => {} };
export const setBook = (h: typeof bookHooks) => { bookHooks = h; };
const chapterAt = (a?: string) => { const r = a ? readAddress(a) : null; return r ? chapter(r.page) : undefined; };
const SYMBOLS_AT = BOOK + 'symbols', TERMS_AT = BOOK + 'terms', TABLE = 'intervalTable';
/** the page part of an address: "book:ch01#x" → "book:ch01" */
const pageOf = (a: string) => a.replace(/#.*$/, '');
const sectionOf = (a: string) => a.match(/#([\w-]+)$/)?.[1] ?? '';
/** the chapter on the page stops its sound and motion when the page changes */
let leave = () => {};

/** where the reader left the book (F61): the address, how far down the page, and the level it was drawn at. The
 *  book opens there again, this session or the next (the address is remembered as the mute is) */
let left: { at: string; scroll: number; level: Level } | null = null;
const PLACE = 'tonnetz-book-place';
const savedPlace = () => { try { return localStorage.getItem(PLACE); } catch { return null; } };

/** open the book at an address or an article (none: where the reader left it, or its start page with the contents) */
export function open(id?: string, push = true, redraw = false) {
  const fresh = drawer.hidden;
  // every way in opens the book as its icon does: floating beside the map where the screen is wide, the drawer where
  // it is narrow (F78; one way, G9)
  if (fresh) wantFloat = true;
  let back = false;   // the book reopens where it was left, at the same scroll if the level is the same
  if (fresh) {
    opener = document.activeElement; current = left?.at ?? savedPlace() ?? START;
    if (id === undefined) { id = current; back = true; }
  }
  let next = resolve(id);
  const pg = pageOf(next), c = chapterAt(pg);
  const a = pg.startsWith(ENTRY) ? ARTICLES.get(pg.slice(ENTRY.length)) ?? null : null;
  const known = c || a || (pg === SYMBOLS_AT && SYMBOLS) || pg === TERMS_AT;
  if (!known) next = START;
  // an address into a section the level hides lands on the nearest section before it that the level shows (F65)
  if (c && sectionOf(next)) { const l = landAt(c, sectionOf(next), bookHooks.level()); if (l !== sectionOf(next)) next = BOOK + c.id + (l ? '#' + l : ''); }
  // (opened from the app at another place, Back returns to where the reader left the book)
  if (push && current !== next && !(fresh && pageOf(current) === START)) history.push(current);
  if (history.length > 50) history.splice(0, history.length - 50);
  const samePage = !redraw && !fresh && pageOf(current) === pageOf(next) && next !== START;
  current = next;
  drawer.hidden = false; placeFloat();
  // pinned, the book is a tab of the right panel: an article opened from anywhere brings that tab to the front (F84);
  // a redraw (the level changed) leaves the panel as it is
  if (inTab && !redraw) dispatchEvent(new Event('kb-front'));
  const floating = document.documentElement.classList.contains('kb-float');
  scrim.hidden = floating;
  document.documentElement.classList.toggle('kb-on', !floating);
  showTab(false);
  closeCard();
  if (!samePage) {
    leave(); leave = () => {};
    if (!known) drawStart(); else if (c) drawChapter(c); else if (a) drawPage(a); else if (pageOf(next) === SYMBOLS_AT) drawSymbols(); else drawTerms();
    page.scrollTop = 0;
  }
  muteBtn.hidden = !c;
  backBtn.hidden = !history.length;
  drawList();
  const sec = sectionOf(next);
  if (back && known && left && left.at === next && left.level === bookHooks.level()) {
    page.scrollTop = left.scroll; spyHold = performance.now() + 500;
    (page.querySelector('h2') as HTMLElement | null)?.focus({ preventScroll: true });
  } else if (sec) reveal(sec, !back && !redraw); else { if (samePage) page.scrollTop = 0; (page.querySelector('h2') as HTMLElement | null)?.focus({ preventScroll: true }); }
}
export function close() {
  if (!drawer.hidden) { left = { at: current, scroll: page.scrollTop, level: bookHooks.level() }; try { localStorage.setItem(PLACE, current); } catch { /* no storage */ } }
  leave(); leave = () => {}; stopAll(); closeCard();
  drawer.hidden = true; scrim.hidden = true; wantFloat = false;
  document.documentElement.classList.remove('kb-on', 'kb-float', 'kb-tabbed', 'kb-folded');
  if (inTab) { inTab = false; dispatchEvent(new CustomEvent('kb-tab', { detail: false })); }
  (opener as HTMLElement | null)?.focus?.();
}
backBtn.addEventListener('click', () => { const id = history.pop(); if (id !== undefined) open(id, false); });
closeBtn.addEventListener('click', close);
scrim.addEventListener('click', close);
// (Esc closes an open card first, a popup's or a term's, then the book while it floats; pinned, the book is part of the
// layout, not a floating window, and stays: its icon or the pin closes it, F66)
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !kbOpen() || popupOpen() || document.documentElement.classList.contains('kb-away')) return;
  if (closeCard()) { e.stopImmediatePropagation(); return; }
  if (pinnedNow()) return;
  e.stopImmediatePropagation(); close();
}, true);
search.addEventListener('input', () => { if (document.documentElement.classList.contains('kb-float')) showTab(true); drawList(); });   // (floating: the hits are in the Contents tab)
search.addEventListener('keydown', e => {   // Enter opens the first match
  if (e.key !== 'Enter') return;
  (list.querySelector('button') as HTMLButtonElement | null)?.click();
});

/** the element a section id names on the page (a heading, a marked section, a symbol's or a term's row) */
const target = (sec: string) => page.querySelector(`[data-sec="${CSS.escape(sec)}"], [data-term="${CSS.escape(sec)}"]`) as HTMLElement | null;
/** scroll the page to a section, opening the folded sections it is in, and light it briefly */
function reveal(sec: string, flash = true) {
  const el = target(sec);
  if (!el) return;
  for (let d: Element | null = el; d && d !== page; d = d.parentElement) if (d instanceof HTMLDetailsElement) d.open = true;
  const top = el.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - 12;
  page.scrollTop = Math.max(0, top);
  if (flash) { el.classList.remove('kb-flash'); void el.offsetWidth; el.classList.add('kb-flash'); window.setTimeout(() => el.classList.remove('kb-flash'), 1800); }
  // (the scroll this makes does not move the reader's place: a section near the page's end cannot reach its top)
  spyHold = performance.now() + 500;
  const c = chapterAt(current);
  if (c) { current = `${BOOK}${c.id}#${sec}`; for (const b of list.querySelectorAll<HTMLElement>('.kb-sec')) b.setAttribute('aria-current', String(b.dataset.sec === sec)); }
}
let spyHold = 0;
/** the section being read: the last heading at or above the top of the page; its explorer row is lit, and Back
 *  returns to it */
function spy() {
  const c = chapterAt(current);
  if (!c || performance.now() < spyHold) return;
  const top = page.getBoundingClientRect().top + 48;
  let at = '';
  for (const el of page.querySelectorAll<HTMLElement>('[data-sec]')) { if (!el.getClientRects().length) continue; if (el.getBoundingClientRect().top <= top) at = el.dataset.sec!; else break; }
  current = BOOK + c.id + (at ? '#' + at : '');
  for (const b of list.querySelectorAll<HTMLElement>('.kb-sec')) b.setAttribute('aria-current', String(b.dataset.sec === at));
}
let spyFrame = 0;
page.addEventListener('scroll', () => { if (!spyFrame) spyFrame = requestAnimationFrame(() => { spyFrame = 0; spy(); }); }, { passive: true });

// ---------------------------------------------------------------- the explorer
/** a chevron, drawn in the text color (8 px, 2 px stroke); it turns when its row is open */
const chev = () => { const s = S('svg', { viewBox: '0 0 10 10', width: 10, height: 10, class: 'kb-chev', 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M3.5 1.5 7 5 3.5 8.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return s; };
const btn = (cls: string, attrs: Record<string, string>, go: string, ...kids: (Node | string)[]) => {
  const b = H('button', { type: 'button', class: cls, ...attrs }, ...kids);
  b.addEventListener('click', () => open(go));
  return b;
};
/** the open chapter's sections: its story's headings, its marked sections with their tags, the worked example, Try it */
function sectionRows(c: Chapter) {
  const at = sectionOf(current);
  const hid = hiddenAt(c, bookHooks.level());   // (what the level hides is not listed, F65)
  return H('ol', { class: 'kb-secs' }, ...sectionsOf(c).filter(s => (!s.inside || s.kind === 'section') && !hid.has(s.id)).map(s => H('li', {},
    btn('kb-sec' + (s.inside ? ' inner' : ''), { 'data-sec': s.id, 'aria-current': String(s.id === at) }, `${BOOK}${c.id}#${s.id}`,
      H('span', {}, s.title), ...(s.mark ? [tag(s.mark)] : [])))));
}
/** chapters whose sections the reader folded away in the explorer */
const folded = new Set<string>();
/** other chapters whose sections the reader unfolded by their chevron, to browse them */
const unfolded = new Set<string>();
function chapterRow(e: Entry) {
  const c = chapter(e.id), here = pageOf(current) === BOOK + e.id;
  const no = H('span', { class: 'kb-ch-no' }, e.no);
  if (!c) return H('li', {}, H('span', { class: 'kb-ch unwritten', 'data-chapter': e.id, title: 'Still to be written' }, no, H('span', {}, e.title)));
  // the open chapter's sections show under it; its chevron (a target of its own) folds and unfolds them without
  // leaving the page, and a click on a folded chapter's row unfolds it again (Zahid, 2026-12-15)
  // (F62: the chevron unfolds any chapter's sections in place, so the Contents tab stays open to browse them)
  const open_ = here ? !folded.has(e.id) : unfolded.has(e.id);
  const fold = H('span', { class: 'kb-fold', 'data-fold': e.id, title: open_ ? 'Fold the sections' : 'Show the sections' }, chev());
  const b = H('button', { type: 'button', class: 'kb-ch', 'data-chapter': e.id, 'aria-current': String(here), 'aria-expanded': String(open_) },
    fold, no, H('span', {}, c.title), ...(c.draft ? [H('span', { class: 'book-tag', 'data-mark': 'draft' }, 'Draft')] : []));
  b.addEventListener('click', ev => {
    const onFold = (ev.target as Element).closest('.kb-fold');
    if (here && (onFold || folded.has(e.id))) { folded.has(e.id) ? folded.delete(e.id) : folded.add(e.id); drawList(true); return; }
    if (onFold) { unfolded.has(e.id) ? unfolded.delete(e.id) : unfolded.add(e.id); drawList(true); return; }
    open(BOOK + e.id);
  });
  return H('li', {}, b, ...(open_ ? [sectionRows(c)] : []));
}
/** the A–Z: the reference articles' titles, in order */
const bare = (t: string) => t.replace(/^(The|A|An)\s+/i, '');
const terms = () => [...ARTICLES.values()].sort((a, b) => bare(a.title).localeCompare(bare(b.title)));
function lookupRows() {
  const pg = pageOf(current), table = ARTICLES.get(TABLE);
  const row = (go: string, label: string, kids: Node[] = []) => H('li', {}, btn('kb-ch', { 'data-look': go, 'aria-current': String(pg === go) }, go, H('span', {}, label)), ...kids);
  const az = pg === TERMS_AT || (pg.startsWith(ENTRY) && pg !== ENTRY + TABLE);
  const at = pg === TERMS_AT ? sectionOf(current) : pg.startsWith(ENTRY) ? pg.slice(ENTRY.length) : '';
  return H('section', { class: 'kb-part' }, H('h4', {}, 'The lookup'), H('ol', { class: 'kb-chs' },
    ...(SYMBOLS ? [row(SYMBOLS_AT, SYMBOLS.title)] : []),
    ...(table ? [row(ENTRY + TABLE, table.title)] : []),
    row(TERMS_AT, 'The A–Z of terms', az ? [H('ol', { class: 'kb-secs' }, ...terms().map(a => H('li', {},
      btn('kb-sec kb-item', { 'data-term': a.id, 'aria-current': String(a.id === at) }, `${TERMS_AT}#${a.id}`, H('span', {}, a.title)))))] : [])));
}
/** `stay`: a fold or unfold redraws in place, the list not scrolled at all (F62) */
function drawList(stay = false) {
  const q = search.value.trim(), top = list.scrollTop;
  if (q) { drawFound(q); return; }
  list.replaceChildren(
    btn('kb-ch kb-home', { 'aria-current': String(current === START) }, START, bookIcon(16), H('span', {}, 'The book')),
    ...(chapter(TOUR.id) ? [H('section', { class: 'kb-part' }, H('h4', {}, START_HERE), H('ol', { class: 'kb-chs' }, chapterRow(TOUR)))] : []),
    ...CONTENTS.map(p => H('section', { class: 'kb-part' }, H('h4', {}, `Part ${p.no} · ${p.title}`), H('ol', { class: 'kb-chs' }, ...p.chapters.map(chapterRow)))),
    lookupRows());
  if (stay) { list.scrollTop = top; return; }
  list.querySelector('.kb-sec[aria-current="true"], .kb-ch[aria-current="true"]')?.scrollIntoView?.({ block: 'nearest' });
}

// ---------------------------------------------------------------- the search: the book's text, its sections, the terms
interface Hit { go: string; title: string; where: string; score: number }
/** every word must be found; a title counts most */
function score(words: string[], title: string, text: string) {
  const t = title.toLowerCase(), b = text.toLowerCase();
  let n = 0;
  for (const w of words) { const k = t.includes(w) ? 3 : b.includes(w) ? 1 : 0; if (!k) return 0; n += k; }
  return n;
}
/** what the search finds, best first: sections (with their chapter), chapters, terms, symbols */
export function find(q: string): Hit[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), hits: Hit[] = [];
  for (const c of readable()) {
    const n = score(words, c.title, `${c.question} ${c.summary}`);
    if (n) hits.push({ go: BOOK + c.id, title: c.title, where: chapterNo(c), score: n + 1 });
    const hid = hiddenAt(c, bookHooks.level());   // (what the level hides is not found, F65)
    for (const s of sectionsOf(c)) { if (hid.has(s.id)) continue; const k = score(words, s.title, s.text); if (k) hits.push({ go: `${BOOK}${c.id}#${s.id}`, title: s.title, where: `${chapterNo(c)}, ${c.title}`, score: k }); }
  }
  for (const a of ARTICLES.values()) { const n = score(words, a.title, a.summary); if (n) hits.push({ go: `${TERMS_AT}#${a.id}`, title: a.title, where: 'Term', score: n }); }
  for (const g of SYMBOLS?.groups ?? []) for (const e of g.entries) { const n = score(words, e.symbol + ' ' + e.id.replace(/-/g, ' '), e.body); if (n) hits.push({ go: `${SYMBOLS_AT}#${e.id}`, title: e.symbol, where: 'Symbol', score: n }); }
  return hits.sort((x, y) => y.score - x.score);
}
function drawFound(q: string) {
  const hits = find(q).slice(0, 60);
  list.replaceChildren(...(hits.length ? hits.map(h => btn('kb-hit kb-item', { 'data-go': h.go }, h.go, H('b', {}, h.title), H('span', {}, h.where)))
    : [H('p', { class: 'kb-none' }, 'Nothing found.')]));
}

// ---------------------------------------------------------------- the pages
/** the start page: the book's own opening, its contents, and places to begin */
const BEGIN: [string, string][] = [[TOUR.id, 'Start here: the tour'], ['ch01', 'From the start: one string'], ['ch08', 'Reading the map'], ['ch09', 'What a key is'], ['ch17', 'The key on the neck'], ['ch20', 'The blues']];
function drawStart() {
  const rows = BEGIN.flatMap(([id, why]) => { const c = chapter(id); if (!c) return [];
    const b = H('button', { type: 'button', class: 'kb-start-item', 'data-chapter': id }, H('b', {}, why), H('span', {}, `${chapterNo(c)}, ${c.title}`));
    b.addEventListener('click', () => open(BOOK + id)); return [b]; });
  if (SYMBOLS) { const b = H('button', { type: 'button', class: 'kb-start-item', 'data-symbols': '' }, H('b', {}, SYMBOLS.title), H('span', {}, 'The marks on the page, found by how they look'));
    b.addEventListener('click', () => open(SYMBOLS_AT)); rows.push(b); }
  page.replaceChildren(
    H('h2', { tabindex: '-1' }, 'The book'),
    H('p', { class: 'kb-summary' }, 'Why the map looks as it does, from one vibrating string to the blues. Read it in order, or open it where you need it: every ⓘ in the app leads to its page here.'),
    contents(),
    H('h3', {}, 'Places to begin'),
    H('div', { class: 'kb-start' }, ...rows));
}
/** the book's contents (decision 35): its parts and every chapter planned, each with its question; a chapter written
 *  opens, one still to come is listed quietly; the marks say which levels' sections a chapter holds */
function contents() {
  const row = (e: Entry) => {
    const c = chapter(e.id), marks = c ? [...marksOf(c)].filter((m): m is Exclude<Mark, 'math'> => m !== 'math') : [];
    const no = e.no, q = c?.question ?? e.question;
    const kids = [H('span', { class: 'book-toc-no' }, no), H('span', { class: 'book-toc-main' },
      H('span', { class: 'book-toc-title' }, H('b', {}, c?.title ?? e.title), ...(['intermediate', 'advanced'] as const).filter(m => marks.includes(m) && shownAt(m, bookHooks.level())).map(tag)),
      ...(q ? [H('span', { class: 'book-toc-q' }, q)] : []))];
    if (!c) return H('li', { class: 'book-toc-row unwritten', 'data-chapter': e.id, title: 'Still to be written' }, ...kids);
    if (c.draft) kids[1].firstElementChild!.append(H('span', { class: 'book-tag', 'data-mark': 'draft' }, 'Draft'));   // (development only)
    const b = H('button', { type: 'button', class: 'book-toc-row', 'data-chapter': e.id }, ...kids);
    b.addEventListener('click', () => open(BOOK + e.id));
    return H('li', {}, b);
  };
  return H('div', { class: 'book-toc' }, ...(chapter(TOUR.id) ? [H('section', { class: 'book-toc-part' }, H('h4', {}, START_HERE), H('ol', {}, row(TOUR)))] : []),
    ...CONTENTS.map(p => H('section', { class: 'book-toc-part' },
    H('h4', {}, `Part ${p.no} · ${p.title}`), H('ol', {}, ...p.chapters.map(row)))));
}
/** "Reading the symbols" (decision 34): src/book/symbols.md, its tables as written */
function drawSymbols() {
  const s = SYMBOLS!;
  page.replaceChildren(
    H('p', { class: 'kb-group-name' }, 'The lookup'),
    H('h2', { tabindex: '-1' }, s.title),
    ...markdown(s.intro),
    ...s.groups.flatMap(g => [H('h3', {}, g.title), ...markdown(g.body)]));
  page.classList.add('kb-symbols');
  leave = () => page.classList.remove('kb-symbols');
}
/** a term's card in the A–Z: its title and summary, and the way to where the book tells it */
function card(a: Article) {
  const at = storyAt(a.id, readable()), go = resolve(a.id);
  const label = at ? `Read it in the book: ${chapterNo(at.chapter)}, ${at.chapter.title}` : 'The full entry';
  const l = H('a', { href: `?kb=${encodeURIComponent(go)}`, class: 'kb-link' }, label, ' →');
  l.addEventListener('click', e => { e.preventDefault(); open(go); });
  return H('div', { class: 'kb-card', 'data-term': a.id }, H('b', {}, a.title), H('p', {}, a.summary), H('p', { class: 'kb-card-go' }, l));
}
/** the A–Z of terms: every reference article as its card, by letter */
function drawTerms() {
  page.replaceChildren(
    H('p', { class: 'kb-group-name' }, 'The lookup'),
    H('h2', { tabindex: '-1' }, 'The A–Z of terms'),
    H('p', { class: 'kb-summary' }, 'Each term in a line, and the way to the page of the book that tells it.'),
    ...terms().map(card));
}
function drawChapter(c: Chapter) {
  leave = renderChapter(page, c, { markdown: t => markdown(t, id => open(id)), level: bookHooks.level(), go: id => open(BOOK + id),
    show: (view, key, chord, opts) => { if (!pinnedNow()) close(); bookHooks.show(view, key, chord, opts); } });
}
/** an entry whose story a chapter tells ends with one line that leads to it */
function story(a: Article): Node[] {
  const at = storyAt(a.id, readable());
  if (!at) return [];
  const go = resolve(a.id), l = H('a', { href: `?kb=${encodeURIComponent(go)}`, class: 'kb-link' }, `${chapterNo(at.chapter)}, ${at.chapter.title}`);
  l.addEventListener('click', e => { e.preventDefault(); open(go); });
  return [H('p', { class: 'kb-story' }, H('b', {}, 'The story: '), l)];
}
/** an article's own page (an entry of the lookup) */
function drawPage(a: Article) {
  const fact = factFor(a.id);
  const see = a.see.map(id => ARTICLES.get(id)).filter((x): x is Article => !!x);
  const seeBtn = (s: Article) => { const b = H('button', { type: 'button', class: 'kb-chip', title: s.summary }, s.title); b.addEventListener('click', () => open(s.id)); return b; };
  page.replaceChildren(
    H('p', { class: 'kb-group-name' }, 'The lookup'),
    H('h2', { tabindex: '-1' }, a.title),
    H('p', { class: 'kb-summary' }, a.summary),
    ...(fact ? [H('div', { class: 'kb-fact' }, H('b', {}, 'Here: '), fact)] : []),
    ...markdown(a.body, id => open(id)),
    ...story(a),
    ...(see.length ? [H('div', { class: 'kb-see' }, H('h4', {}, 'See also'), H('div', {}, ...see.map(seeBtn)))] : []));
}
