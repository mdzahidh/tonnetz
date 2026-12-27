// What is new (F140, DO-22): the release log (RELEASES.md, the same file a visitor to the repository reads) and the small
// card that shows its newest entry once to someone who has used an earlier version in this browser. The card opens again
// from the version beside the app's name. Nothing is asked of a server: the version last seen is kept in the browser.
import LOG from '../../RELEASES.md?raw';
import { popup } from './popup';
import { closeButton, H } from './svg';

export interface Release { version: string; date: string; lines: [bold: string, rest: string][] }
/** the log's entries as written, newest first; a line is what it names, then what it is */
export function readLog(text: string): Release[] {
  return text.split(/^## /m).slice(1).map(b => {
    const [head, ...rest] = b.split('\n'), [version, date] = head.split(' · ').map(x => x.trim());
    return { version, date, lines: rest.filter(l => l.startsWith('- ')).map((l): [string, string] => { const m = /^- (?:\*\*(.+?)\*\*)?(.*)$/.exec(l)!; return [m[1] ?? '', m[2]]; }) };
  });
}
export const RELEASES = readLog(LOG);
const num = (v: string) => { const [a = 0, b = 0] = v.split('.').map(Number); return a * 1000 + b; };
/** what a user has not seen: every version after the one last seen. `seen` null: the app was used before it kept the mark
 *  (0.1), or never */
export const unseen = (log: Release[], seen: string | null, usedBefore: boolean): Release[] => (seen === null && !usedBefore ? [] : log.filter(r => num(r.version) > num(seen ?? '0.1')));

const SEEN = 'tonnetz-seen';
/** the version, a button beside the app's name, and its card. `usedBefore`: something of the app's is kept in this browser;
 *  `quiet`: opened by a link that shows something, so the card waits for the next visit */
export function whatsNew(usedBefore: boolean, quiet: boolean): HTMLElement {
  let open = false, all = false, fresh: Release[] = [];
  try { fresh = unseen(RELEASES, localStorage.getItem(SEEN), usedBefore); } catch { /* no storage: never by itself */ }
  const see = () => { try { localStorage.setItem(SEEN, RELEASES[0].version); } catch { /* no storage */ } };
  const btn = H('button', { type: 'button', class: 'ver', title: 'What is new in this version', 'aria-haspopup': 'dialog' }, `v${RELEASES[0].version}`), el = H('span', { class: 'ver-host' }, btn);
  const entry = (r: Release) => H('section', {}, H('h3', {}, `Version ${r.version}`), H('ul', {}, ...r.lines.map(([b, t]) => H('li', {}, ...(b ? [H('b', {}, b)] : []), t))));
  function draw() {
    btn.setAttribute('aria-expanded', String(open)); el.querySelector('.ver-card')?.remove(); if (!open) return;
    const x = closeButton('Close what is new'), more = H('button', { type: 'button', class: 'linklike' }, 'Earlier versions');
    x.addEventListener('click', () => set(false)); more.addEventListener('click', () => { all = true; draw(); });
    el.append(H('div', { class: 'ver-card', role: 'dialog', 'aria-label': 'What is new' }, H('div', { class: 'ver-head' }, H('h2', {}, 'What is new'), x), ...(all ? RELEASES : RELEASES.slice(0, 1)).map(entry), ...(!all && RELEASES.length > 1 ? [more] : [])));
  }
  function set(to: boolean) { open = to; all = false; draw(); }
  btn.addEventListener('click', () => { set(!open); });
  popup({ el: () => el, open: () => open, close: () => set(false), back: () => btn });
  if (!fresh.length) see(); else if (!quiet) { open = true; see(); draw(); }
  return el;
}
