// Help cards: a help mark that opens a card of articles and a tip, one thing worth trying with its article in
// the knowledge base. A new tip each visit, and another every 45 seconds while the card is not in use. The map
// has one (floating by its top-left corner) and the neck has one (in its bar): each about itself only.
import { briefBrowser } from './feedback';
import { ARTICLES, bookIcon, open as openKB, term } from './kbLink';
import { popup } from './popup';
import { H, S } from './svg';
import type { Lv, Tip } from './tips';

const EVERY = 45_000;

/** what a help card holds: its name, its articles (in order, for one view each), its tips */
interface Spec { name: string; label: string; store: string; links: [string, Tip['view'], Lv?][]; /** a place in the book of its own, and what it is called there */ place?: [at: string, name: string, says: string]; tips: 'MAP_TIPS' | 'NECK_TIPS' }
const RANK: Record<Lv, number> = { beginner: 0, intermediate: 1, advanced: 2 };
/** the tips' words, a moment after the page: no first view shows them */
const words = new Promise<typeof import('./tips')>(ok => { const get = () => void import('./tips').then(ok); if (document.readyState === 'complete') get(); else addEventListener('load', get, { once: true }); });
// ---- the learner's level: Beginner sees the first articles and only how-to tips, without the distances
let level: Lv = 'intermediate';
const guides: (() => void)[] = [];
/** set the level for every help card (the links and tips each shows) */
export function setGuideLevel(lv: Lv) { level = lv; guides.forEach(f => f()); }
const MAP: Spec = {
  name: 'The map', label: 'Help with the map', store: 'harmonica-tip',
  // (the drafts, harmonicsChords, kingdoms, bluesLeads and bluesGreats, return here once written; decision 13)
  links: [['readingMap', 'key'],
    ['moves', 'key'],
    ['vl', 'key', 'intermediate'], ['td', 'key', 'intermediate'],
    ['bluesBasics', 'blues'], ['bends', 'blues'],
    ['bluesMoves', 'blues', 'intermediate']],
  tips: 'MAP_TIPS',
};
const NECK: Spec = {
  name: 'On guitar', label: 'Help with the neck', store: 'harmonica-tip-neck',
  // (the draft scaleBuilt returns here once written)
  links: [['boxes', 'key'], ['closeTriads', 'key', 'intermediate'],
    ['modes', 'key', 'intermediate'],
    ['pentatonic', 'blues'], ['bluesScale', 'blues', 'intermediate'], ['majorPentatonic', 'blues', 'intermediate'],
    ['blue3', 'blues']],
  place: ['book:ch08#tape', 'The map on your fretboard, in 3D', 'a strip of the map peels off and is taped across the strings, fret by fret'],
  tips: 'NECK_TIPS',
};
/** every article the help cards link to (the book's tests check each lands in the book, decision 39) */
export const GUIDE_LINKS = [...MAP.links, ...NECK.links].map(([id]) => id);
/** and the places in it they open */
export const GUIDE_PLACES = [MAP.place, NECK.place].filter(p => !!p);
export const mapHelp = () => help(MAP);
export const neckHelp = () => help(NECK, true);

const helpIcon = () => {
  const s = S('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true' });
  s.append(S('circle', { cx: 10, cy: 10, r: 8.2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 }),
    S('path', { d: 'M7.6 7.7a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.7v.4', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    S('circle', { cx: 10, cy: 14.6, r: 1.1, fill: 'currentColor' }));
  return s;
};
const nextIcon = () => {
  const s = S('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M3 8 H12 M8.5 4.5 L12 8 L8.5 11.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};

export interface Guide { el: HTMLElement; setMode(blues: boolean): void }

/** a help mark that opens a card (closed at first; a click outside or Esc closes it). inBar: a smaller mark set in
 *  a panel (the neck), its card opening up where there is no room below */
function help(spec: Spec, inBar = false): Guide {
  let TIPS: Tip[] = [], said: typeof import('./tips'); const TIP_STORE = spec.store;
  let blues = false, open = false;
  // the head: a help mark (a ? in a ring, in the text's color); open, the card drops over the legend
  const head = H('button', { type: 'button', class: 'gd-head', 'aria-expanded': String(open), 'aria-label': spec.label, title: `${spec.label}: articles, and a tip` }, helpIcon());
  // only finished articles: a draft is not on a learner's path (decision 13)
  // (each link reads as its article's own title: the card and the drawer name it alike, U7)
  const linkEls = spec.links.filter(([id]) => ARTICLES.has(id)).map(([id, v, min]) => [term(id), v, min ?? 'beginner'] as const);
  const place = spec.place && H('button', { type: 'button', class: 'kb-term', title: `${spec.place[1]}: ${spec.place[2]}` }, spec.place[1]); place?.addEventListener('click', () => openKB(spec.place![0]));
  const links = H('div', { class: 'gd-links' }, ...(place ? [place] : []), ...linkEls.map(([b]) => b));
  const text = H('p', { class: 'gd-text' });
  const more = H('button', { type: 'button', class: 'gd-more' }, 'More');
  const next = H('button', { type: 'button', class: 'gd-next', title: 'Another tip', 'aria-label': 'Another tip' }, nextIcon());
  const label = H('span', { class: 'gd-label' });
  const tip = H('div', { class: 'gd-tip', 'aria-live': 'polite' }, H('div', { class: 'gd-tip-head' }, label, next), text, more);
  // a click outside folds it, as a menu would
  const fold = () => { open = false; sync(); };
  popup({ el: () => el, open: () => open, close: fold, back: () => head });
  // (a link or More, followed, opens the book: the card is done)
  links.addEventListener('click', () => requestAnimationFrame(fold), true); more.addEventListener('click', () => requestAnimationFrame(fold), true);
  head.addEventListener('pointerdown', e => e.stopPropagation());     // in a bar: the bar's own click (fold) is not this
  addEventListener('resize', () => { if (open) fold(); });
  const body = H('div', { class: 'gd-body', role: 'dialog', 'aria-label': spec.label }, H('p', { class: 'gd-title' }, bookIcon(16), spec.name), links, tip,
    // (F373: a Safari that has lost its sound gets it back only when it is started again, and no page can tell: F275)
    ...(!inBar && briefBrowser(navigator.userAgent).startsWith('Safari') ? [H('p', { class: 'gd-sound' }, 'No sound in Safari? Quit Safari and open it again.')] : []));
  const el = H('div', { class: 'guide' + (inBar ? ' in-bar' : '') }, head, body);

  // the tips for this view: the two kinds in turn (how to use the app, then a fact), each kind in its order,
  // starting from a random one that is not last visit's first
  const pool = () => TIPS.map((t, i) => [t, i] as const).filter(([t]) => t.view === (blues ? 'blues' : 'key') && said.tipFits(t, level));
  let at = -1;
  const show = (i: number) => {
    at = i; const t = TIPS[i];
    text.textContent = said.tipText(t, level);
    label.textContent = t.kind === 'app' ? 'Tip' : 'Did you know?';
    label.classList.toggle('lore', t.kind === 'lore');
    more.title = `Read more in the book`; more.hidden = !t.kb || !ARTICLES.has(t.kb);
    try { localStorage.setItem(TIP_STORE, String(i)); } catch { /* private mode */ }
  };
  const lastOf: Record<Tip['kind'], number> = { app: -1, lore: -1 };
  const step = () => {
    const p = pool(); if (!p.length) return; const cur = TIPS[at]?.kind ?? 'lore', other = cur === 'app' ? 'lore' : 'app';
    const kind = p.some(([t]) => t.kind === other) ? other : p.some(([t]) => t.kind === cur) ? cur : p[0][0].kind, list = p.filter(([t]) => t.kind === kind);
    const k = list.findIndex(([, i]) => i === lastOf[kind]);
    const i = list[(k + 1) % list.length][1];
    lastOf[kind] = i; show(i);
  };
  more.addEventListener('click', () => { const kb = TIPS[at].kb; if (kb) openKB(kb); });
  next.addEventListener('click', step);
  void words.then(m => { said = m; TIPS = m[spec.tips];
    const p = pool(), last = Number(localStorage.getItem(TIP_STORE));
    const choices = p.filter(([, i]) => i !== last);
    const i = choices[Math.floor(Math.random() * choices.length)][1];
    lastOf[TIPS[i].kind] = i; show(i); if (open) sync();
  });
  // another every so often, but never under the reader's pointer or focus, nor while the tab is hidden
  let busy = false;
  el.addEventListener('pointerenter', () => { busy = true; });
  el.addEventListener('pointerleave', () => { busy = false; });
  setInterval(() => {
    if (busy || el.contains(document.activeElement) || document.hidden) return;
    text.classList.add('fade');
    setTimeout(() => { step(); text.classList.remove('fade'); }, 200);
  }, EVERY);

  const sync = () => {
    body.hidden = !open; head.setAttribute('aria-expanded', String(open));
    // the card floats over the page, so nothing clips or covers it (the neck's scrolling, the dock over the map): under
    // the mark, or over it where there is more room above; it scrolls if even that is too short
    if (open) {
      Object.assign(body.style, { position: '', top: '', bottom: '', left: '', maxHeight: '' });
      const r = head.getBoundingClientRect(), h = body.offsetHeight, below = innerHeight - r.bottom - 18, above = r.top - 18;
      const up = h > below && above > below;
      Object.assign(body.style, { position: 'fixed', left: `${Math.round(Math.min(r.left, innerWidth - body.offsetWidth - 12))}px`,
        top: up ? 'auto' : `${Math.round(r.bottom + 6)}px`, bottom: up ? `${Math.round(innerHeight - r.top + 6)}px` : 'auto',
        maxHeight: `${Math.round(up ? above : below)}px` });
    }
    el.classList.toggle('folded', !open);
  };
  head.addEventListener('click', e => { e.stopPropagation(); open = !open; sync(); });
  sync();
  // the links and the tip for this view and level
  const refresh = () => {
    for (const [l, v, min] of linkEls) l.hidden = (!!v && v !== (blues ? 'blues' : 'key')) || RANK[min] > RANK[level];
    if (TIPS[at] && !pool().some(([, i]) => i === at)) step(); else if (TIPS[at]) show(at);   // (the same tip may read differently at this level)
  };
  guides.push(refresh);
  return {
    el,
    setMode(b) { blues = b; refresh(); },
  };
}
