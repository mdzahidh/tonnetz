// The small-screen notice (F86): this version is made for a laptop or a desktop (F21: the phone is not in it). On a
// screen or a window clearly too small for it, a plain notice covers the app at once and says, in one breath, what it
// needs: on a tablet held upright that has the room sideways, to be turned (F274); on a phone or a small tablet, a bigger
// screen; on a big screen in a narrow window, a bigger window (the notice goes as soon as there is room). "Continue anyway" lets a curious visitor in, for the rest of the visit.
import { H, S } from './svg';

/** clearly too small: the app is checked down to 1280 × 690 and 1366 × 650 (a browser's bars take some height), so a
 *  laptop's window never sees the notice */
export const TOO_NARROW = 1100, TOO_SHORT = 560;
const KEY = 'tonnetz-small-screen-ok';
/** the height a tablet's browser takes for its bars, at the most */
const BARS = 110;

/** What is missing, if anything: 'turn' only where turning is enough. A touch screen held upright, the page as wide as the screen
 *  (not one of two apps side by side), and room on it sideways: an iPad mini, Air or Pro; not a 10.2-inch iPad (1080 px), nor a phone.
 *  (An iPad gives its screen's size as held upright, whichever way it is held; others turn the numbers with it.) */
export function lacks(w: number, h: number, screenW: number, screenH: number, touch: boolean, outerW = w, outerH = h): null | 'turn' | 'window' | 'screen' {
  if (w >= TOO_NARROW && h >= TOO_SHORT) return null;
  // (the window is large enough and the page in it is zoomed: the user wants it larger, and gets it in one column, F322. The window's own
  // size does not change with the zoom, the page's does)
  if (outerW >= w * 1.05 && outerW >= TOO_NARROW && outerH - BARS >= TOO_SHORT) return null;
  const long = Math.max(screenW, screenH), short = Math.min(screenW, screenH);
  if (touch && h > w && w >= short - 2 && long >= TOO_NARROW && short - BARS >= TOO_SHORT) return 'turn';
  return screenW >= 1280 && screenH >= 720 ? 'window' : 'screen';
}
export const SAYS = {
  turn: ['Turn your screen sideways', 'Tonnetz fits this screen in landscape, and opens as soon as you turn it.'],
  window: ['Make this window bigger', 'Tonnetz needs at least 1280 × 720.'],
  screen: ['Tonnetz needs a bigger screen', 'Open it on a laptop or desktop: at least 1280 × 720, best at 1920 × 1080.'],
} as const;

/** a laptop, drawn in the text's color */
const laptop = () => {
  const s = S('svg', { viewBox: '0 0 48 36', width: 56, height: 42, 'aria-hidden': 'true' });
  s.append(S('rect', { x: 8, y: 4, width: 32, height: 22, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4 }),
    S('path', { d: 'M3 30h42l-3 3H6z', fill: 'currentColor' }));
  return s;
};

/** a tablet upright, and the way it turns to lie on its side */
const turning = () => {
  const s = S('svg', { viewBox: '0 0 64 48', width: 80, height: 60, 'aria-hidden': 'true' }), line = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  s.append(S('rect', { x: 4, y: 12, width: 23, height: 33, rx: 3, ...line, 'stroke-dasharray': '4 4.2' }), S('rect', { x: 27, y: 22, width: 33, height: 23, rx: 3, ...line, fill: 'var(--bg)' }),
    S('path', { d: 'M20 5C32 1 43 5 47 15M47.500 7.500L47 15.500L39.800 12.500', ...line }));
  return s;
};

export function smallScreenNotice() {
  const art = H('div', { class: 'ss-art' }), title = H('h2', { id: 'ss-title' }), text = H('p', {});
  const go = H('button', { type: 'button', class: 'ss-go' }, 'Continue anyway');
  const el = H('div', { class: 'small-screen', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'ss-title', hidden: '' },
    H('div', { class: 'ss-card' }, art, title, text, go));
  const ok = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
  const sync = () => {
    const what = lacks(innerWidth, innerHeight, screen.width, screen.height, navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches, outerWidth, outerHeight);
    el.hidden = !what || ok();
    document.documentElement.classList.toggle('ss-on', !el.hidden);
    if (what) { [title.textContent, text.textContent] = SAYS[what]; art.replaceChildren(what === 'turn' ? turning() : laptop()); }
  };
  go.addEventListener('click', () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* no storage */ } sync(); });
  addEventListener('resize', sync);
  document.body.append(el);
  sync();
}
