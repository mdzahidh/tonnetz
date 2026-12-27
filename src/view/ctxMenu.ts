// The small menu a right click opens on the map and in the Composer (F233): headed by what it is about, worked by pointer or keys.
import type { At } from './menu';
import { popup } from './popup';
import { H } from './svg';

export interface Item { name: string; go: () => void; /** the keys that do the same */ keys?: string }
const el = H('div', { class: 'ctx-menu', role: 'menu', tabindex: '-1' });
let from: Element | null = null;
const shut = () => { el.remove(); };
popup({ el: () => el, open: () => el.isConnected, close: shut, back: () => from as HTMLElement | null });
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('keydown', e => {
  const bs = [...el.querySelectorAll('button')], i = bs.indexOf(document.activeElement as HTMLButtonElement), to = { ArrowDown: i + 1, ArrowUp: i < 0 ? bs.length - 1 : i - 1, Home: 0, End: bs.length - 1 }[e.key];
  if (e.key === 'Tab') { shut(); return; }
  e.stopPropagation(); if (to === undefined) return;
  e.preventDefault(); bs[(to + bs.length) % bs.length].focus();
});
addEventListener('resize', shut); addEventListener('blur', shut);
addEventListener('wheel', e => { if (el.isConnected && !el.contains(e.target as Node)) shut(); }, { capture: true, passive: true });
/** a menu where the pointer is, headed by what it is about */
export function openMenu(about: string, items: Item[], at: At) {
  from = document.activeElement; el.setAttribute('aria-label', about);
  el.replaceChildren(H('b', {}, about), ...items.map(it => { const b = H('button', { type: 'button', role: 'menuitem' }, H('span', {}, it.name), ...(it.keys ? [H('kbd', {}, it.keys)] : [])); b.addEventListener('click', () => { shut(); it.go(); }); return b; }));
  document.body.append(el); const r = el.getBoundingClientRect();
  el.style.left = `${Math.round(Math.max(8, Math.min(at.clientX + 2, innerWidth - r.width - 8)))}px`;
  el.style.top = `${Math.round(Math.max(8, at.clientY + 2 + r.height > innerHeight - 8 ? at.clientY - r.height - 2 : at.clientY + 2))}px`;
  el.focus({ preventScroll: true });
}
