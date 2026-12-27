// The second way in (F228): a right click, or a long press where there is no right button, does what a control in sight
// does too. Never the only way to anything: nothing on the screen says it is there.
const HOLD = 500;
export function onMenu(el: Element, go: (e: { clientX: number; clientY: number; target: EventTarget | null }) => void) {
  let done = 0;
  const run = (e: PointerEvent | MouseEvent) => { done = performance.now(); go(e); };
  // (Android sends its own contextmenu after a long press, Safari on an iPad none: one of the two is enough)
  el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (performance.now() - done > 700) run(e as MouseEvent); });
  el.addEventListener('pointerdown', ev => { const e = ev as PointerEvent; if (e.pointerType !== 'touch') return;
    const t = window.setTimeout(() => run(e), HOLD), off = (m: Event) => { if (m.type === 'pointermove' && Math.hypot((m as PointerEvent).clientX - e.clientX, (m as PointerEvent).clientY - e.clientY) < 8) return; clearTimeout(t); for (const k of ['pointerup', 'pointercancel', 'pointermove']) removeEventListener(k, off, true); };
    for (const k of ['pointerup', 'pointercancel', 'pointermove']) addEventListener(k, off, true); });
}
