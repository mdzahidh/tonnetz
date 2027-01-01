// The version beside the app's name (F140, DO-22): a button that opens the card of what is new (releases.ts, fetched after the page), and
// opens it once by itself for someone who has used an earlier version in this browser. Nothing is asked of a server: the version last seen is
// kept in the browser.
import { BUILD } from './feedback';
import { popup } from './popup';
import { H } from './svg';

/** the version, "0.2", and as it is shown: a beta says so (package.json: 0.2.0-beta) */
const [, VERSION, BETA] = /^(.*?)(?:\.0)?(-beta)?$/.exec(BUILD.split('+')[0])!, SHOWN = `v${VERSION}${BETA ? ' (beta)' : ''}`, SEEN = 'tonnetz-seen';
let privacy = () => {};
/** the card opened at what it says of the user's privacy (F385) */
export const showPrivacy = () => privacy();
/** `usedBefore`: something of the app's is kept in this browser; `quiet`: opened by a link that shows something, so the card waits for the next visit */
export function whatsNew(usedBefore: boolean, quiet: boolean): HTMLElement {
  let open = false, all = false, late: typeof import('./releases') | null = null, seen: string | null = VERSION;
  try { seen = localStorage.getItem(SEEN); } catch { /* no storage: never by itself */ }
  const see = () => { try { localStorage.setItem(SEEN, VERSION); } catch { /* no storage */ } }, get = () => import('./releases').then(m => { late = m; });
  const btn = H('button', { type: 'button', class: 'ver', title: 'What is new, known issues and your privacy', 'aria-haspopup': 'dialog' }, SHOWN), el = H('span', { class: 'ver-host' }, btn);
  function draw() {
    btn.setAttribute('aria-expanded', String(open)); el.querySelector('.ver-card')?.remove(); if (!open) return;
    if (late) el.append(late.releaseCard(all, () => set(false), () => { all = true; draw(); })); else void get().then(draw);
  }
  function set(to: boolean) { open = to; all = false; draw(); }
  btn.addEventListener('click', () => { set(!open); }); btn.addEventListener('pointerenter', () => { void get(); }, { once: true });
  popup({ el: () => el, open: () => open, close: () => set(false), back: () => btn });
  addEventListener('load', () => void get().then(() => { if (!late!.unseen(late!.RELEASES, seen, usedBefore).length) see(); else if (!quiet) { see(); if (!open) set(true); } }), { once: true });
  privacy = () => void get().then(() => { set(true); el.querySelector('.ver-privacy')?.scrollIntoView({ block: 'nearest' }); });
  return el;
}
