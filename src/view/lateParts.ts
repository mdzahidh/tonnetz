// The parts of the app that come after the first view (the book, the Blues panel, saving a file, …) and did not arrive: the
// connection dropped, or a new version was published while the page stood open. Said once, with the way out, whichever part it was (PLAT-10).
import { H } from './svg';
export function tellLateParts() {
  let el: HTMLElement | null = null;
  addEventListener('vite:preloadError', () => {
    if (el?.isConnected) return;
    const b = H('button', { type: 'button' }, 'Load again'); b.addEventListener('click', () => location.reload());
    document.body.append(el = H('div', { class: 'late-part', role: 'alert' }, 'Part of the app did not load. Check the connection, then load the page again.', b));
  });
}
