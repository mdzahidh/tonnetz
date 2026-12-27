// ⓘ: a term's quick look-up. A popup with its one-line summary and a fact drawn from what is on screen (the home key
// or the chord selected; infoFacts.ts), and a link to its full article in the knowledge base (kb.ts, src/kb/<term>.md).
import { article, open as openKB, setFacts } from './kbLink';
import type { InfoContext } from './infoFacts';
import { H, S, closeButton } from './svg';
export type { InfoContext } from './infoFacts';

// ---------------------------------------------------------------- the ⓘ button and its popup
let ctx: () => InfoContext;
/** the terms' facts, long and read one at a time: fetched once the page has been drawn (or at the first ⓘ, if that is sooner), so
 *  that the first load stays in its budget */
let INFO: typeof import('./infoFacts').INFO = {}, facts: Promise<void> | null = null, ready = false;
export const loadFacts = () => (facts ??= import('./infoFacts').then(m => { INFO = m.INFO; ready = true; }));
if (document.readyState === 'complete') void loadFacts(); else addEventListener('load', () => void loadFacts(), { once: true });
export const setInfoContext = (f: () => InfoContext) => { ctx = f; };

const pop = H('div', { class: 'info-pop', role: 'dialog', hidden: '' });
document.body.append(pop);
let anchor: HTMLElement | null = null;
const close = () => { pop.hidden = true; anchor?.setAttribute('aria-expanded', 'false'); anchor = null; };
export const infoOpen = () => !pop.hidden;
export const closeInfo = close;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { e.stopImmediatePropagation(); close(); } }, true);
document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target as Node) && e.target !== anchor && !anchor?.contains(e.target as Node)) close(); });
window.addEventListener('resize', close);

function icon() {
  const s = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  s.append(S('circle', { cx: 8, cy: 8, r: 6.6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5 }),
    S('circle', { cx: 8, cy: 4.9, r: 1.05, fill: 'currentColor' }),
    S('path', { d: 'M8 7.2v4.6', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' }));
  return s;
}

/** an ⓘ with no article: its title and one-line answer, and no "More" (where no article fits what it sits beside) */
export interface InlineInfo { title: string; summary: string }

/** an ⓘ button for a term: its summary on hover, the popup on click */
export function info(key: string | InlineInfo) {
  const a = typeof key === 'string' ? article(key) : key;
  if (!a) throw new Error(`no knowledge-base article for ${key}`);
  const b = H('button', { type: 'button', class: 'info', 'aria-label': `About: ${a.title}`, 'aria-expanded': 'false', title: a.summary,
    ...(typeof key === 'string' ? { 'data-kb': key } : {}) });
  b.append(icon());
  // (the hover says what the popup's first line will: read when the pointer arrives, since the level can change)
  if (typeof key === 'string') b.addEventListener('pointerenter', () => { b.title = leadOf(key, a.summary); });
  b.addEventListener('click', ev => {
    ev.stopPropagation(); ev.preventDefault();
    if (anchor === b) { close(); return; }
    show(key, b);
  });
  return b;
}

/** the level's own wording for a term, where it has one (Beginner: infoFacts' `plain`) */
const plainOf = (key: string) => { try { return (ctx as unknown) && ctx().level === 'beginner' ? INFO[key]?.plain : undefined; } catch { return undefined; } };
/** a term's one-line answer at the present level */
const leadOf = (key: string, summary: string) => plainOf(key)?.lead ?? summary;
/** a term's fact about what is on screen now ('' when it has none, or no context yet) */
const factOf = (key: string) => { try { const p = plainOf(key); return p?.fact ? p.fact(ctx()) : (ctx as unknown) && INFO[key] ? INFO[key].fact(ctx()) : ''; } catch { return ''; } };
setFacts(factOf);

function show(key: string | InlineInfo, b: HTMLElement) {
  if (!ready && typeof key === 'string') { void loadFacts().then(() => { if (b.isConnected) show(key, b); }); return; }
  const kb = typeof key === 'string' ? key : null, a = kb ? article(kb)! : key as InlineInfo, fact = kb ? factOf(kb) : '';
  const x = closeButton('Close');
  x.addEventListener('click', close);
  const more = H('button', { type: 'button', class: 'info-more' }, 'More in the book', arrow());
  more.addEventListener('click', () => { close(); if (kb) openKB(kb); });
  pop.replaceChildren(
    H('div', { class: 'info-head' }, H('h3', {}, a.title), x),
    H('p', { class: 'info-lead' }, kb ? leadOf(kb, a.summary) : a.summary),
    ...(fact ? [H('div', { class: 'info-fact' }, H('b', {}, 'Here: '), fact)] : []),
    ...(kb ? [more] : []));
  pop.hidden = false;
  anchor?.setAttribute('aria-expanded', 'false');
  anchor = b; b.setAttribute('aria-expanded', 'true');
  // below the icon, kept inside the window
  const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  let left = r.left + r.width / 2 - w / 2 + scrollX, top = r.bottom + 8 + scrollY;
  left = Math.max(scrollX + 8, Math.min(left, scrollX + innerWidth - w - 8));
  if (r.bottom + 8 + h > innerHeight && r.top - 8 - h > 0) top = r.top - 8 - h + scrollY;
  pop.style.left = `${left}px`; pop.style.top = `${top}px`;
}
function arrow() {
  const s = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M3 8h9M8.5 4.5 12 8l-3.5 3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
}
