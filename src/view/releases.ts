// What is new (F140, DO-22): the release log (RELEASES.md, the same file a visitor to the repository reads) and the small card that shows it. Fetched
// after the page: version.ts, the button beside the app's name, opens it.
import LOG from '../../RELEASES.md?raw';
import { closeButton, H } from './svg';

export interface Release { version: string; /** a version still being tried out */ beta: boolean; date: string; lines: [bold: string, rest: string][]; /** what is being worked on after it, said under the newest alone */ next: string }
/** the log's entries as written, newest first; a line is what it names, then what it is. What stands under "In detail" is for the reader of the log, not the card */
export function readLog(text: string): Release[] {
  return text.split(/^## /m).slice(1).map(all => { const b = all.split(/^### /m)[0];
    const [head, ...rest] = b.split('\n'), [name, date] = head.split(' · ').map(x => x.trim()), beta = / \(beta\)$/.test(name), version = name.replace(/ \(beta\)$/, '');
    return { version, beta, date, lines: rest.filter(l => l.startsWith('- ')).map((l): [string, string] => { const m = /^- (?:\*\*(.+?)\*\*)?(.*)$/.exec(l)!; return [m[1] ?? '', m[2]]; }), next: /^\*\*Coming next:\*\* (.+)$/m.exec(b)?.[1] ?? '' };
  });
}
export const RELEASES = readLog(LOG);
const num = (v: string) => { const [a = 0, b = 0] = v.split('.').map(Number); return a * 1000 + b; };
/** what a user has not seen: every version after the one last seen. `seen` null: the app was used before it kept the mark
 *  (0.1), or never */
export const unseen = (log: Release[], seen: string | null, usedBefore: boolean): Release[] => (seen === null && !usedBefore ? [] : log.filter(r => num(r.version) > num(seen ?? '0.1')));

/** the card: the newest entry, or `all`; `close` and `more`: its ✕ and "Earlier versions" */
export function releaseCard(all: boolean, close: () => void, more: () => void): HTMLElement {
  const x = closeButton('Close what is new'), b = H('button', { type: 'button', class: 'linklike' }, 'Earlier versions'); x.addEventListener('click', close); b.addEventListener('click', more);
  const entry = (r: Release) => H('section', {}, H('h3', {}, `Version ${r.version}${r.beta ? ' (beta)' : ''}`), H('ul', {}, ...r.lines.map(([b, t]) => H('li', {}, ...(b ? [H('b', {}, b)] : []), t))));
  return H('div', { class: 'ver-card', role: 'dialog', 'aria-label': 'What is new' }, H('div', { class: 'ver-head' }, H('h2', {}, 'What is new'), x), ...(all ? RELEASES : RELEASES.slice(0, 1)).flatMap((r, i) => [entry(r), ...(!i && r.next ? [H('p', { class: 'ver-next' }, H('b', {}, 'Coming next'), ' ', r.next[0].toUpperCase() + r.next.slice(1))] : [])]), ...(!all && RELEASES.length > 1 ? [b] : []));
}
