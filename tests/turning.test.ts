// Drawings in space, gone near to (figures/turning.ts, F401, KB-25): what is under the pointer stays there, and the picture is never lost.
import { describe, expect, it } from 'vitest';
import { AFAR, lapse, nearer, turnable, type Near } from '../src/book/figures/turning';
import { HT, W, seen, toScene } from '../src/book/figures/neckPaint';
import { camera, project } from '../src/book/figures/sheet3d';

describe('a drawing in space', () => {
  it('the point gone near to stays where it is; out again, it is as it began; it never goes past its limits, nor leaves the picture empty', () => {
    const at = (n: Near, x: number) => (x - n.x) / n.k;      // (what of the picture is at x)
    for (const [x, y] of [[0, 0], [0.5, -0.3], [-0.8, 0.8]]) { const n = nearer(AFAR, 2, x, y); expect(n.k).toBe(2); expect(at(n, x)).toBeCloseTo(x, 6); expect((y - n.y) / n.k).toBeCloseTo(y, 6); const m = nearer(n, 0.5, x, y); expect(m.k).toBe(1); expect(Math.abs(m.x) + Math.abs(m.y)).toBe(0); }
    let n = AFAR; for (let i = 0; i < 30; i++) { n = nearer(n, 1.4, 0.9, 0.9); expect(Math.max(Math.abs(n.x), Math.abs(n.y))).toBeLessThanOrEqual(n.k - 1 + 1e-9); } expect(n.k).toBe(6); for (let i = 0; i < 40; i++) n = nearer(n, 0.7); expect(n).toEqual({ k: 0.6, x: 0, y: 0 });
  });
  it('both drawings find what is clicked where it is then drawn', () => {
    const near = nearer(AFAR, 2.5, 0.4, -0.2), p = toScene([60, 5, 3]), a = seen(p, { yaw: 0.3, pitch: 0.1 }), b = seen(p, { yaw: 0.3, pitch: 0.1, near }); expect(b.x / W * 2 - 1).toBeCloseTo((a.x / W * 2 - 1) * near.k + near.x, 6); expect(1 - b.y / HT * 2).toBeCloseTo((1 - a.y / HT * 2) * near.k + near.y, 6); expect(b.mm).toBeCloseTo(a.mm * near.k, 6);
    const v = { roll: 0, join: 0, yaw: 0.2, pitch: 0.1, lit: 0, way: 'all' as const }, s = { mid: [0, 0, 0] as [number, number, number], dist: 20 }, c = project(camera(v, s), [1, 2, 0], 2), d = project(camera({ ...v, near }, s), [1, 2, 0], 2); expect(d[0]).toBeCloseTo(c[0] * near.k + near.x, 6); expect(d[1]).toBeCloseTo(c[1] * near.k + near.y, 6);
  });
  it('Reset view and a throw take as long, and end in the same place, however slowly the frames come (30 to 4 a second)', () => {
    const made = () => { const on: Record<string, (e: unknown) => void> = {}, el = { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, setPointerCapture() {}, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 400 }) }; return { on, hand: turnable(el as unknown as HTMLElement, { limit: () => [-1.5, 1.5], kick() {}, click() {} }) }; };
    const time = (hand: ReturnType<typeof turnable>, fps: number) => { let t = 0; while (hand.moving() && t < 20) { hand.run(lapse(1000 / fps)); t += 1 / fps; } return t; };
    const back = [60, 30, 12, 4].map(fps => { const { hand } = made(); hand.yaw = 0.8; hand.pitch = 0.3; hand.near = { k: 2, x: 0.3, y: 0 }; hand.reset(); const t = time(hand, fps); expect([hand.yaw, hand.pitch, hand.away()]).toEqual([0, 0, false]); return t; }); for (const t of back) expect(t).toBeLessThan(1.05);
    const thrown = [60, 12, 4].map(fps => { const { on, hand } = made(), e = (x: number, t: number) => ({ pointerId: 1, clientX: x, clientY: 0, timeStamp: t, shiftKey: false }); on.pointerdown(e(0, 0)); for (let i = 1; i <= 5; i++) on.pointermove(e(12 * i, 16 * i)); on.pointerup(e(60, 90)); expect(hand.moving()).toBe(true); time(hand, fps); return hand.yaw; }); for (const y of thrown) expect(y).toBeCloseTo(thrown[0], 1); expect(lapse(5000)).toBe(0.25);
  });
});
