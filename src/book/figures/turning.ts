// A drawing in space that the reader turns (torus-3d, tape-on-neck): a drag turns it and it runs on a little; the arrow keys turn it; a click is not a drag.
// (Up and down on a touch screen scrolls the page: the figures' CSS says so.)
import { still } from './kit';

export interface Turning { yaw: number; pitch: number; /** go on for dt seconds after a throw */ run(dt: number): void; moving(): boolean; held(): boolean; settle(): void; home(): void }
/** limit: the lowest and highest pitch now; kick: something has moved, draw; click: a click that was no drag */
export function turnable(el: HTMLElement | SVGElement, o: { limit(): [number, number]; kick(): void; click(e: PointerEvent): void }): Turning {
  let vy = 0, vp = 0, from: { x: number; y: number; yaw: number; pitch: number; moved: boolean; at: number } | null = null; const mix = (a: number, b: number) => (a + b) / 2;
  const me: Turning = { yaw: 0, pitch: 0, moving: () => !!(vy || vp), held: () => !!from, settle() { const [a, b] = o.limit(); me.pitch = Math.max(a, Math.min(b, me.pitch)); }, home() { me.yaw = me.pitch = vy = vp = 0; },
    run(dt) { if (from || !(vy || vp)) return; me.yaw += vy * dt; me.pitch += vp * dt; const k = Math.exp(-dt * 4); vy *= k; vp *= k; if (Math.hypot(vy, vp) < 0.02) vy = vp = 0; me.settle(); } };
  el.addEventListener('pointerdown', ev => { const e = ev as PointerEvent; from = { x: e.clientX, y: e.clientY, yaw: me.yaw, pitch: me.pitch, moved: false, at: e.timeStamp }; vy = vp = 0; try { el.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } });
  el.addEventListener('pointermove', ev => { const e = ev as PointerEvent; if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) > 4) from.moved = true; if (!from.moved) return;
    const s = Math.max(0.008, (e.timeStamp - from.at) / 1000), y0 = me.yaw, p0 = me.pitch; from.at = e.timeStamp; me.yaw = from.yaw + dx * 0.009; me.pitch = from.pitch + dy * 0.009; me.settle(); vy = mix(vy, (me.yaw - y0) / s); vp = mix(vp, (me.pitch - p0) / s); el.classList.add('turning'); o.kick(); });
  const end = (e: PointerEvent, take: boolean) => { const f = from; from = null; el.classList.remove('turning'); if (!f) return; if (still() || e.timeStamp - f.at > 80) vy = vp = 0; if (take && !f.moved) o.click(e); o.kick(); };
  el.addEventListener('pointerup', e => end(e as PointerEvent, true)); el.addEventListener('pointercancel', e => end(e as PointerEvent, false));
  el.addEventListener('keydown', ev => { const e = ev as KeyboardEvent, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); me.yaw += d[0] * 0.15; me.pitch += d[1] * 0.15; me.settle(); o.kick(); });
  return me;
}
