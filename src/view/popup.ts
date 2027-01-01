/** The app's small cards that open from a button (the help marks' cards, the scale's card, the two legends): one
 *  rule for all (F66). Closed at first; the button opens and closes its card; a click outside it, or Esc, closes it.
 *  Esc closes an open card before anything else (the book, a picked chord) */
type Popup = {
  /** the button and its card, together: a click inside them is the card's own */
  el: () => Element | null;
  /** its button, where that stands elsewhere: a click on it is the button's to act on */
  button?: () => Element | null;
  open: () => boolean;
  close: () => void;
  /** where the focus goes when Esc closes it (its button) */
  back?: () => HTMLElement | null;
};
const all: Popup[] = [];
export const popup = (p: Popup) => { all.push(p); };
export const popupOpen = () => all.some(p => p.open());
document.addEventListener('pointerdown', e => {
  // (a card that tells the user what to do in the page is no press elsewhere: what it speaks of stays open, F362)
  if ((e.target as Element).closest?.('[data-aside]')) return;
  for (const p of all) if (p.open() && !p.el()?.contains(e.target as Node) && !p.button?.()?.contains(e.target as Node)) p.close();
}, true);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = all.filter(p => p.open());
  if (!open.length) return;
  e.stopImmediatePropagation();
  for (const p of open) p.close();
  open[0].back?.()?.focus();
}, true);
