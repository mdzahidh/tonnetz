// What is new (F140, DO-22): the release log (RELEASES.md, the same file a visitor to the repository reads) and the small card that shows it. Fetched
// after the page: version.ts, the button beside the app's name, opens it.
import LOG from '../../RELEASES.md?raw';
import { closeButton, H } from './svg';

export interface Release { version: string; /** a version still being tried out */ beta: boolean; date: string; lines: [bold: string, rest: string][]; /** what is being worked on after it, said under the newest alone */ next: string; /** the screen it is made for (F384), in the README's words */ screen: string; /** what does not work yet, and what to do about it: the newest's alone, and the README says the same (F380) */ issues: [bold: string, rest: string][] }
const linesOf = (text: string) => text.split('\n').filter(l => l.startsWith('- ')).map((l): [string, string] => { const m = /^- (?:\*\*(.+?)\*\*)?(.*)$/.exec(l)!; return [m[1] ?? '', m[2]]; });
/** the log's entries as written, newest first; a line is what it names, then what it is. What stands under "In detail" is for the reader of the log, not the card */
export function readLog(text: string): Release[] {
  return text.split(/^## /m).slice(1).map(all => { const [b, ...more] = all.split(/^### /m);
    const [head] = b.split('\n'), [name, date] = head.split(' · ').map(x => x.trim()), beta = / \(beta\)$/.test(name), version = name.replace(/ \(beta\)$/, '');
    return { version, beta, date, lines: linesOf(b), issues: linesOf(more.find(s => s.startsWith('Known issues\n')) ?? ''), next: /^\*\*Coming next:\*\* (.+)$/m.exec(b)?.[1] ?? '', screen: /^\*\*Screen size:\*\* (.+)$/m.exec(b)?.[1] ?? '' };
  });
}
export const RELEASES = readLog(LOG);
const num = (v: string) => { const [a = 0, b = 0] = v.split('.').map(Number); return a * 1000 + b; };
/** what a user has not seen: every version after the one last seen. `seen` null: the app was used before it kept the mark
 *  (0.1), or never */
export const unseen = (log: Release[], seen: string | null, usedBefore: boolean): Release[] => (seen === null && !usedBefore ? [] : log.filter(r => num(r.version) > num(seen ?? '0.1')));

/** where the app runs and the one thing it sends (PLAT-5, PLAT-6, F381), in the README's words */
export const PRIVACY = { where: 'Tonnetz has no server: it runs fully locally, in your browser.', rest: 'Your songs and settings are stored there too. The only thing it sends is an anonymous usage count (Umami, no cookies), never your music.' };
/** the card: the newest entry, or `all`; `close` and `more`: its ✕ and "Earlier versions" */
export function releaseCard(all: boolean, close: () => void, more: () => void): HTMLElement {
  const x = closeButton('Close what is new'), b = H('button', { type: 'button', class: 'linklike' }, 'Earlier versions'); x.addEventListener('click', close); b.addEventListener('click', more);
  const list = (title: string, cls: string, lines: Release['lines']) => H('section', { class: cls }, H('h3', {}, title), H('ul', {}, ...lines.map(([b, t]) => H('li', {}, ...(b ? [H('b', {}, b)] : []), t)))), entry = (r: Release) => list(`Version ${r.version}${r.beta ? ' (beta)' : ''}`, 'ver-new', r.lines);
  return H('div', { class: 'ver-card', role: 'dialog', 'aria-label': 'What is new' }, H('div', { class: 'ver-head' }, H('h2', {}, 'What is new'), x), ...(all ? RELEASES : RELEASES.slice(0, 1)).flatMap((r, i) => [entry(r), ...(!i && r.issues.length ? [list('Known issues', 'ver-issues', r.issues)] : []), ...(!i && r.screen ? [H('section', { class: 'ver-screen' }, H('h3', {}, 'Screen size'), H('p', {}, r.screen))] : []), ...(!i && r.next ? [H('p', { class: 'ver-next' }, H('b', {}, 'Coming next'), ' ', r.next[0].toUpperCase() + r.next.slice(1))] : [])]), H('section', { class: 'ver-privacy' }, H('h3', {}, 'Your privacy'), H('p', {}, H('b', {}, PRIVACY.where), ' ', PRIVACY.rest)), ...(!all && RELEASES.length > 1 ? [b] : []));
}
