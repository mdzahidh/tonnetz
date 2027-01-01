// The small menu of what is under the pointer (F233), on the map, in the panel and in the Composer (F240): headed by what it is
// about, worked by pointer or keys. A right click opens it, and where there is one, an arrow on the thing itself.
import type { At } from './menu';
import { popup } from './popup';
import { H, S } from './svg';

export interface Item { name: string; go: () => void; /** the keys that do the same */ keys?: string; /** a line under it: why */ note?: string; /** a word at its right on the color it has elsewhere (a mode's Major, Minor, Diminished) */ tag?: { text: string; cls: string }; /** what stands already: in the list, not to press */ off?: boolean; /** it opens another menu in this one's place */ more?: boolean;
  /** a second thing done with it, at its right: the menu stays (to hear one after another) */ aside?: { label: string; icon: () => Node; go: () => void } }
/** a row with a button at either side of what it counts, pressed as often as one likes: the menu stays */
export interface Steps { name: string; icons: [string, string]; labels: [string, string]; keys?: string; read: () => { text: string; less: boolean; more: boolean }; step: (by: -1 | 1) => void }
const DRAW: Record<string, string> = { minus: 'M3.500 8h9', plus: 'M3.500 8h9M8 3.500v9', left: 'M13 8H3.500M7.500 4l-4 4 4 4', right: 'M3 8h9.500M8.500 4l4 4-4 4' };
const icon = (k: string) => { const g = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' }); g.append(S('path', { d: DRAW[k], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
const chevron = () => { const g = S('svg', { viewBox: '0 0 10 16', width: 10, height: 16, 'aria-hidden': 'true' }); g.append(S('path', { d: 'M2 3l5 5-5 5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
const el = H('div', { class: 'ctx-menu', role: 'menu', tabindex: '-1' });
let from: Element | null = null, by = '', closed = '';
const shut = () => el.remove();
popup({ el: () => el, open: () => el.isConnected, close: () => { closed = by; shut(); }, back: () => from as HTMLElement | null });
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('keydown', e => {
  const bs = [...el.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], i = bs.indexOf(document.activeElement as HTMLButtonElement), to = { ArrowDown: i + 1, ArrowUp: i < 0 ? bs.length - 1 : i - 1, Home: 0, End: bs.length - 1 }[e.key];
  if (e.key === 'Tab') { shut(); return; }
  e.stopPropagation(); if (to === undefined) return;
  e.preventDefault(); bs[(to + bs.length) % bs.length].focus();
});
// (the press that closed it, on the button that opened it, is not to open it again; any later press is a new one)
addEventListener('pointerdown', () => { closed = ''; }, true); addEventListener('keydown', () => { closed = ''; }, true);
addEventListener('resize', shut); addEventListener('blur', shut);
addEventListener('wheel', e => { if (el.isConnected && !el.contains(e.target as Node)) shut(); }, { capture: true, passive: true });
function stepsRow(s: Steps): HTMLElement {
  const b = H('b', {}), side = (k: 0 | 1) => { const x = H('button', { type: 'button', class: 'ctx-step', role: 'menuitem', title: s.labels[k], 'aria-label': s.labels[k] }, icon(s.icons[k])) as HTMLButtonElement; x.addEventListener('click', () => { s.step(k ? 1 : -1); fresh(); if (x.disabled) el.focus({ preventScroll: true }); }); return x; };
  const less = side(0), more = side(1), fresh = () => { const r = s.read(); b.textContent = r.text; less.disabled = !r.less; more.disabled = !r.more; };
  fresh(); const row = H('div', { class: 'ctx-steps', role: 'group', 'aria-label': s.name }, H('span', {}, s.name), less, b, more); row.addEventListener('ctx-fresh', fresh); return row;
}
const itemRow = (it: Item) => {
  const b = H('button', { type: 'button', role: 'menuitem', ...(it.off ? { disabled: '' } : {}) }, H('span', {}, it.name, ...(it.tag ? [H('i', { class: `ctx-tag ${it.tag.cls}` }, it.tag.text)] : []), ...(it.note ? [H('small', {}, it.note)] : [])), ...(it.more ? [chevron()] : []), ...(it.keys ? [H('kbd', {}, it.keys)] : [])); b.addEventListener('click', () => { shut(); it.go(); });
  if (!it.aside) return b;
  const a = H('button', { type: 'button', class: 'ctx-aside', role: 'menuitem', title: it.aside.label, 'aria-label': it.aside.label }, it.aside.icon()); a.addEventListener('click', it.aside.go); return H('div', { class: 'ctx-two' }, b, a);
};
/** the head of a menu that can tell more: its name is a button that opens the right panel on it (F255) */
const panelIcon = () => { const g = S('svg', { viewBox: '0 0 18 16', width: 18, height: 16, 'aria-hidden': 'true' }); g.append(S('rect', { x: 1.500, y: 2, width: 15, height: 12, rx: 2, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.600 }), S('path', { d: 'M10.500 2.500v11h4.500a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1z', fill: 'currentColor' })); return g; };
const headRow = (about: string, tell?: () => void) => {
  if (!tell) return H('b', { class: 'ctx-of' }, about);
  const say = `About ${about}: open it in the right panel`, b = H('button', { type: 'button', class: 'ctx-of', role: 'menuitem', title: say, 'aria-label': say }, H('b', {}, about), panelIcon()); b.addEventListener('click', () => { shut(); tell(); }); return b;
};
/** a menu where the pointer is, headed by what it is about; `tell` opens the right panel on that. `button`: the name of the button it was opened with, which closes it too */
export function openMenu(about: string, items: (Item | Steps | null)[], at: At, button = '', tell?: () => void) {
  if (button && closed === button) { closed = ''; return; }
  from = document.activeElement; by = button; el.setAttribute('aria-label', about);
  // (null: a line between two groups, never at an end or twice)
  const rows = items.filter((x, i) => x || (items.slice(0, i).some(Boolean) && items[i + 1]));
  el.replaceChildren(headRow(about, tell), ...rows.map(it => (!it ? H('hr', {}) : 'step' in it ? stepsRow(it) : itemRow(it))));
  // (one step changes what the others can do: each row reads again)
  el.querySelectorAll('.ctx-step').forEach(x => x.addEventListener('click', () => el.querySelectorAll('.ctx-steps').forEach(r => r.dispatchEvent(new Event('ctx-fresh')))));
  document.body.append(el); const r = el.getBoundingClientRect();
  el.style.left = `${Math.round(Math.max(8, Math.min(at.clientX + 2, innerWidth - r.width - 8)))}px`;
  el.style.top = `${Math.round(Math.max(8, at.clientY + 2 + r.height > innerHeight - 8 ? Math.max(8, Math.min((at.above ?? at.clientY) - 2, innerHeight - 8) - r.height) : at.clientY + 2))}px`;
  // (too long for the room under what it is about and over it: beside it, so that it covers neither that nor the button that closes it)
  const b = at.above !== undefined && at.target instanceof Element ? at.target.getBoundingClientRect() : null;
  if (b && at.clientY + 2 + r.height > innerHeight - 8 && at.above! - 2 - r.height < 8) {
    const x = b.right + 6 + r.width <= innerWidth - 8 ? b.right + 6 : b.left - 6 - r.width >= 8 ? b.left - 6 - r.width : null;
    if (x !== null) { el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(Math.max(8, Math.min(at.above!, innerHeight - 8 - r.height)))}px`; }
  }
  el.focus({ preventScroll: true });
}
