// The browser's own right-click menu stays away (F261): the app has menus of its own, and two kinds, one here and
// another a hair beside it, would confuse. It is left where it does what the app cannot: in a box one types in
// (paste, spelling), on text the reader has selected (copy), on a link out of the app. A finger's long press is left
// alone: on text it is how a touch screen selects.
const TYPED = 'textarea, [contenteditable], input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=color])', OUT = 'a[target=_blank]';
/** is the browser's menu of use on this element? `selected`: it is on text the reader had selected */
export const browserMenuHelps = (on: Element | null, selected: boolean) => selected || !!on?.closest(`${TYPED}, ${OUT}`);
/** is the point on the text selected now? */
const onSelection = (x: number, y: number) => { const s = getSelection(); if (!s || s.isCollapsed) return false;
  for (let i = 0; i < s.rangeCount; i++) if ([...s.getRangeAt(i).getClientRects()].some(r => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2)) return true; return false; };
export function noSystemMenu() {
  // (on a Mac a right click selects the word under it before it asks for the menu: what was selected is what was so at the press)
  let press: { selected: boolean; had: boolean; touch: boolean } | null = null;
  addEventListener('pointerdown', e => { press = { selected: onSelection(e.clientX, e.clientY), had: !(getSelection()?.isCollapsed ?? true), touch: e.pointerType === 'touch' }; }, true);
  addEventListener('keydown', () => { press = null; }, true);
  addEventListener('contextmenu', e => {
    const by = press; if (e.defaultPrevented || by?.touch || browserMenuHelps(e.target instanceof Element ? e.target : null, by ? by.selected : onSelection(e.clientX, e.clientY))) return;
    e.preventDefault(); if (by && !by.had) getSelection()?.removeAllRanges();
  });
}
