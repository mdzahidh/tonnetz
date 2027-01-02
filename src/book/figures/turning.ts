// A drawing in space that the reader turns and goes near to (torus-3d, tape-on-neck; F250, F401): a drag turns it and it runs on a little; a pinch, or the
// wheel with Ctrl or ⌘ held, goes nearer to what is under it, and a drag with Shift, or with two fingers, moves it along; the arrow keys turn it, + and − go
// nearer and farther, 0 goes back to the view it began with. A click is not a drag. The wheel alone, and one finger up and down a touch screen, scroll the page.
import { H } from '../../view/svg';
import { ICON, button, still } from './kit';

/** how near: k times as large as at rest, and moved by x and y (in half widths and half heights of the picture) */
export interface Near { k: number; x: number; y: number }
export const AFAR: Near = { k: 1, x: 0, y: 0 };
const LEAST = 0.6, MOST = 6, KEY = 1.3;
/** the same, held within its limits: what is drawn never leaves the picture */
const kept = ({ k, x, y }: Near): Near => { const c = Math.max(LEAST, Math.min(MOST, k)), m = Math.max(0, c - 1); return { k: c, x: Math.max(-m, Math.min(m, x)), y: Math.max(-m, Math.min(m, y)) }; };
/** `by` times as near, the point (x, y) of the picture staying where it is */
export const nearer = (n: Near, by: number, x = 0, y = 0): Near => { const k = Math.max(LEAST, Math.min(MOST, n.k * by)), q = k / n.k; return kept({ k, x: x - (x - n.x) * q, y: y - (y - n.y) * q }); };

export interface Turning { yaw: number; pitch: number; near: Near; /** go on for dt seconds, however long a frame was (`lapse`), after a throw, or on the way to where it was asked to go */ run(dt: number): void; moving(): boolean; held(): boolean; settle(): void;
  /** `by` times as near, smoothly */ zoom(by: number): void; /** back to the view it began with, smoothly */ reset(): void; /** it is not as it began */ away(): boolean }
/** the seconds since the last frame, for the view: as long as it took, so that a slow machine comes back to rest as soon as a fast one; a pause is no frame */
export const lapse = (ms: number) => Math.min(0.25, Math.max(0, ms / 1000));
/** limit: the lowest and highest pitch now; kick: something has moved, draw; click: a click that was no drag */
export function turnable(el: HTMLElement | SVGElement, o: { limit(): [number, number]; kick(): void; click(e: PointerEvent): void }): Turning {
  let vy = 0, vp = 0, from: { x: number; y: number; yaw: number; pitch: number; near: Near; moved: boolean; at: number } | null = null, aim: Near | null = null, back = false; const mix = (a: number, b: number) => (a + b) / 2;
  const downs = new Map<number, { x: number; y: number }>(); let two: { far: number; x: number; y: number; near: Near } | null = null;
  const stop = () => { vy = vp = 0; aim = null; back = false; }, at = (x: number, y: number): [number, number] => { const r = el.getBoundingClientRect(); return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2]; };
  const me: Turning = { yaw: 0, pitch: 0, near: AFAR, moving: () => !!(vy || vp || aim || back), held: () => !!from, settle() { const [a, b] = o.limit(); me.pitch = Math.max(a, Math.min(b, me.pitch)); },
    away: () => Math.hypot(Math.sin(me.yaw / 2) * 2, me.pitch) > 0.02 || Math.abs(me.near.k - 1) > 0.005 || Math.hypot(me.near.x, me.near.y) > 0.005,
    zoom(by) { aim = nearer(aim ?? me.near, by); if (still()) { me.near = aim; aim = null; } o.kick(); },
    reset() { stop(); if (still()) { me.yaw = me.pitch = 0; me.near = AFAR; } else { me.yaw = Math.atan2(Math.sin(me.yaw), Math.cos(me.yaw)); back = true; aim = AFAR; } o.kick(); },
    run(dt) { const k = Math.exp(-dt * 7); if (aim) { const n = me.near, to = aim; me.near = { k: to.k + (n.k - to.k) * k, x: to.x + (n.x - to.x) * k, y: to.y + (n.y - to.y) * k }; if (Math.hypot(me.near.k - to.k, me.near.x - to.x, me.near.y - to.y) < 0.004) { me.near = to; aim = null; } }
      if (back) { me.yaw *= k; me.pitch *= k; if (Math.hypot(me.yaw, me.pitch) < 0.01) { me.yaw = me.pitch = 0; back = false; } return; }
      if (from || !(vy || vp)) return; const s = Math.exp(-dt * 4), on = (1 - s) / 4; /* (what it turns in that time, slowing all the while) */ me.yaw += vy * on; me.pitch += vp * on; vy *= s; vp *= s; if (Math.hypot(vy, vp) < 0.02) vy = vp = 0; me.settle(); } };
  const spread = () => { const [a, b] = [...downs.values()]; return { far: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  el.addEventListener('pointerdown', ev => { const e = ev as PointerEvent; stop(); downs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
    if (downs.size === 2) { two = { ...spread(), near: me.near }; from = null; return; } if (downs.size > 2) return; from = { x: e.clientX, y: e.clientY, yaw: me.yaw, pitch: me.pitch, near: me.near, moved: false, at: e.timeStamp }; });
  el.addEventListener('pointermove', ev => { const e = ev as PointerEvent; if (downs.has(e.pointerId)) downs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && downs.size === 2) { const s = spread(), [x0, y0] = at(two.x, two.y), [x, y] = at(s.x, s.y), n = nearer(two.near, s.far / two.far, x0, y0); me.near = kept({ k: n.k, x: n.x + x - x0, y: n.y + y - y0 }); o.kick(); return; }
    if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 4) from.moved = true; if (!from.moved) return; el.classList.add('turning');
    if (e.shiftKey) { const r = el.getBoundingClientRect(); me.near = kept({ k: me.near.k, x: from.near.x + (2 * dx) / r.width, y: from.near.y - (2 * dy) / r.height }); vy = vp = 0; o.kick(); return; }
    const s = Math.max(0.008, (e.timeStamp - from.at) / 1000), y0 = me.yaw, p0 = me.pitch, slow = 0.009 / Math.max(1, me.near.k ** 0.7); from.at = e.timeStamp; me.yaw = from.yaw + dx * slow; me.pitch = from.pitch + dy * slow; me.settle(); vy = mix(vy, (me.yaw - y0) / s); vp = mix(vp, (me.pitch - p0) / s); o.kick(); });
  const end = (e: PointerEvent, take: boolean) => { downs.delete(e.pointerId); if (two) { if (!downs.size) two = null; return; } const f = from; from = null; el.classList.remove('turning'); if (!f) return; if (still() || e.timeStamp - f.at > 80) vy = vp = 0; if (take && !f.moved) o.click(e); o.kick(); };
  el.addEventListener('pointerup', e => end(e as PointerEvent, true)); el.addEventListener('pointercancel', e => end(e as PointerEvent, false));
  // (a pinch on a trackpad comes as the wheel with Ctrl held; in Safari on a Mac, as a gesture of its own)
  el.addEventListener('wheel', ev => { const e = ev as WheelEvent; if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); stop(); me.near = nearer(me.near, Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * 0.01), ...at(e.clientX, e.clientY)); o.kick(); }, { passive: false });
  let pinch: Near | null = null; type Gesture = Event & { scale: number; clientX: number; clientY: number };
  el.addEventListener('gesturestart', e => { e.preventDefault(); if (downs.size) return; stop(); pinch = me.near; }); el.addEventListener('gesturechange', ev => { const e = ev as Gesture; e.preventDefault(); if (!pinch) return; me.near = nearer(pinch, e.scale, ...at(e.clientX, e.clientY)); o.kick(); }); el.addEventListener('gestureend', e => { e.preventDefault(); pinch = null; });
  el.addEventListener('keydown', ev => { const e = ev as KeyboardEvent; if (e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], z = { '+': KEY, '=': KEY, '-': 1 / KEY, _: 1 / KEY }[e.key]; if (!d && !z && e.key !== '0') return; e.preventDefault(); e.stopPropagation();
    if (z) me.zoom(z); else if (!d) me.reset(); else { back = false; me.yaw += d[0] * 0.15; me.pitch += d[1] * 0.15; me.settle(); o.kick(); } });
  return me;
}

/** the drawing with its own controls in its corner: back to the view it began with (only when it is not in it), farther, nearer */
export function inSpace(el: HTMLElement | SVGElement, hand: Turning): { el: HTMLElement; sync(): void } {
  const reset = button('Reset view', ICON.reset, () => hand.reset(), { cls: 'book-space-reset' }), less = button('', ICON.minus, () => hand.zoom(1 / 1.4), { label: 'Zoom out' }) as HTMLButtonElement, more = button('', ICON.plus, () => hand.zoom(1.4), { label: 'Zoom in' }) as HTMLButtonElement;
  const box = H('div', { class: 'book-space' }, el as HTMLElement, H('div', { class: 'book-space-ctl', role: 'group', 'aria-label': 'The view' }, reset, less, more));
  const sync = () => { reset.hidden = !hand.away(); less.disabled = hand.near.k <= LEAST + 0.005; more.disabled = hand.near.k >= MOST - 0.005; }; sync(); return { el: box, sync };
}
