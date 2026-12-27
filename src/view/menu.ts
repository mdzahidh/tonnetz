// The second way in (F228, F233): a right click, or a long press where there is no right button, does what a control in sight
// does too. Never the only way to anything: nothing on the screen says it is there.
const HOLD = 500;
export type At = { clientX: number; clientY: number; target: EventTarget | null; /** where it ends if it must open upwards: over the thing it is about */ above?: number };
/** `go` returns false where there is nothing to offer: the browser's own menu then comes */
export function onMenu(el: Element, go: (e: At) => void | false) {
  let done = -Infinity;
  // (Android sends its own contextmenu after a long press, Safari on an iPad none: one of the two is enough)
  el.addEventListener('contextmenu', e => { if (performance.now() - done < 700 || go(e as MouseEvent) !== false) { e.preventDefault(); e.stopPropagation(); } });
  el.addEventListener('pointerdown', ev => { const e = ev as PointerEvent; if (e.pointerType !== 'touch') return;
    const kinds = ['pointerup', 'pointercancel', 'pointermove', 'pointerdown'];
    const t = window.setTimeout(() => { off(); if (go(e) === false) return; done = performance.now();
      // (the finger lifted is not a click on what is under it)
      const eat = (c: Event) => { c.preventDefault(); c.stopPropagation(); }, free = () => window.setTimeout(() => removeEventListener('click', eat, true), 60);
      addEventListener('click', eat, true); addEventListener('pointerup', free, { once: true, capture: true }); addEventListener('pointercancel', free, { once: true, capture: true }); }, HOLD);
    const off = () => { clearTimeout(t); for (const k of kinds) removeEventListener(k, moved, true); };
    const moved = (m: Event) => { if (m.type !== 'pointermove' || Math.hypot((m as PointerEvent).clientX - e.clientX, (m as PointerEvent).clientY - e.clientY) >= 8) off(); };
    for (const k of kinds) addEventListener(k, moved, true); });
}
