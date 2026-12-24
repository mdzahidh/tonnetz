// What a key's, a mode's or a scale's button says when it is pointed at (F156): its name and its notes, each over its
// interval from home. The notes are in the Key panel for whoever wants them to stay; here they are a glance, for any key,
// without leaving the one at hand. Shown on hover and on keyboard focus, never in the way of a click.
import { H } from './svg';

export interface ScaleSaid { name: string; notes: [string, string][]; more?: string }
const card = H('div', { class: 'scale-tip', role: 'tooltip', id: 'scale-tip', hidden: '' });
let timer = 0, on: HTMLElement | null = null;
const hide = () => { clearTimeout(timer); on = null; card.hidden = true; };
/** `say`: read as it opens, so it follows the level and the key; no numbers where the level shows none */
export function scaleTip(b: HTMLElement, say: () => ScaleSaid) {
  const open = (wait: number) => { clearTimeout(timer); on = b; timer = window.setTimeout(() => {
    if (on !== b || !b.isConnected) return;
    const s = say(); if (!card.isConnected) document.body.append(card);
    card.replaceChildren(H('p', { class: 'st-name' }, s.name), H('div', { class: 'st-notes' }, ...s.notes.map(([n, i], k) => H('span', { class: k ? '' : 'home' }, H('b', {}, n), ...(i ? [H('i', {}, i)] : [])))), ...(s.more ? [H('p', { class: 'st-more' }, s.more)] : []));
    card.hidden = false;
    const r = b.getBoundingClientRect(), w = card.offsetWidth;
    card.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)))}px`; card.style.top = `${Math.round(r.bottom + 7)}px`;
  }, wait); };
  // (moving from one button to the next, the card follows at once)
  b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') open(card.hidden ? 250 : 0); });
  b.addEventListener('pointerleave', () => { on = null; timer = window.setTimeout(() => { if (!on) hide(); }, 60); });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) open(0); });
  b.addEventListener('blur', hide); b.addEventListener('click', hide);
}
