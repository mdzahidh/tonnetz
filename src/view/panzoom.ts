// Zoom and pan by rewriting the SVG viewBox: ⌘ + scroll (Ctrl + scroll off the Mac) or a pinch zooms about
// the pointer; a drag or a plain scroll pans. A scroll over the map never scrolls the page.
// A drag longer than a few pixels swallows the click that follows, so panning never moves home.
export interface PanZoom {
  /** show `focus` (else the box) whole; zooming out still reaches the whole box */
  fit(box: [number, number, number, number], focus?: [number, number, number, number], limit?: Limit): void;
  /** the map's space changed (a panel opened, the neck folded): fit again, unless the user has zoomed or panned
   *  since the last fit, whose view is then kept (U1) */
  refit(): void;
  /** f > 0: zoom by f, as the +/- buttons do (eased, about focus, in map units, which glides to the middle of the
   *  map's visible part; with none, about that middle); 0: fit again, eased */
  zoom(f: number, focus?: [number, number] | null): void;
  /** a camera move of the app's own (the way to the circle of fifths, F23): held, no refit moves the view; tween runs
   *  from the view as it is to `box`'s fit, t 0 … 1, and land() ends it there as a fit */
  hold(on: boolean): void;
  /** whether the user has zoomed or panned since the last fit */
  moved(): boolean;
  /** whether a camera move of the app's own is under way (hold) */
  busy(): boolean;
  /** ⤢: glide to show `focus` (else the box) whole, clear of what lies over the map; it becomes the last fit.
   *  `limit` (fit and reset): the most map units a pixel may hold, so names stay readable, asked at each fit; past it the fit keeps the
   *  center and lets the edges go */
  reset(box: [number, number, number, number], focus?: [number, number, number, number], limit?: Limit): void;
  /** move the view by (dx, dy) map units, at the same zoom: the last fit moves with it */
  shift(dx: number, dy: number): void;
  tween(box: [number, number, number, number], t: number, focus?: [number, number, number, number]): void;
  /** the map point at the middle of the part in view, clear of what lies over the map */
  middle(): [number, number];
  /** shift(), eased across the plane (F34): a new key slides the window to its home, the zoom kept; done() at the end
   *  (or when a gesture stops it); step(e) on each frame, with the eased progress 0 … 1 the view has made, for what
   *  moves with it (the key's window, F39). At once where the system asks for less motion */
  slide(dx: number, dy: number, done?: () => void, step?: (e: number) => void): void;
  /** slide just far enough that `box` is whole in the free part of the map, the zoom kept; nothing moves if it already
   *  is, or cannot be. `clear`: boxes to bring out sideways from under a card at the view's left or right, where there is room */
  show(box: [number, number, number, number], clear?: { over: DOMRect; boxes: DOMRect[] }): void;
  /** whether a slide is under way */
  sliding(): boolean;
}

/** the glide of a map let go (F110): how far a speed of 1 px/ms carries, and how far of it after t ms: it slows evenly to rest */
export const GLIDE = 260;
export const glideAt = (t: number) => GLIDE * (1 - Math.exp(-t / GLIDE));
/** the speed at release, in px/ms, from the drag's last moves [t, x, y]; null where the hand had stopped, or barely moved */
export function glideFrom(trail: [number, number, number][], now: number): [number, number] | null {
  const a = trail[0], b = trail[trail.length - 1], dt = b[0] - a[0];
  if (now - b[0] > 60 || dt < 8) return null;
  const v: [number, number] = [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt], speed = Math.hypot(...v), k = Math.min(1, 4 / speed);
  return speed < 0.15 ? null : [v[0] * k, v[1] * k];
}
/** a slide's length (F34, F39), from its distance as a share of the view's width: quick, longer for a longer way,
 *  0.45 … 0.8 s */
export const slideMs = (d: number) => Math.round(Math.min(800, 450 + 350 * Math.max(0, d)));

/** inset(): the screen pixels at the map's left and bottom that something lies over (the legend, the dock): a fit
 *  keeps the map clear of them */
/** a fit's limit: the most map units a pixel may hold (so names stay readable), and what must stay in view when it
 *  bites */
export type Limit = { most: () => number; keep?: () => [number, number, number, number] };   // (keep wins over most)

export function panZoom(svg: SVGSVGElement, inset: () => { left: number; right?: number; top?: number; bottom: number } = () => ({ left: 0, bottom: 0 })): PanZoom {
  let vb = [0, 0, 1, 1], home = [0, 0, 1, 1], last: [number, number, number, number] = [0, 0, 1, 1];
  let wholeW = 1, touched = false, cap: Limit | null = null;     // touched: the user zoomed or panned since the last fit
  let calm = false;      // after such a move the view stays where it came to rest: a line's worth of free space more or less does not refit it
  let held = false, from: number[] | null = null;   // a camera move of the app's own: refits wait; where it set out
  // --upx: map units per screen pixel, so CSS can draw lines a fixed number of screen pixels wide
  // and each hairline (line.hair) 1.3 screen px wide, set as its attribute: WebKit does not repaint a line whose
  // width comes from a calc() on --upx when only the variable changes (edges went missing in Safari after a zoom)
  const scale = () => {
    const upx = toUser(0, 0)[2];
    svg.style.setProperty('--upx', String(upx));
    const w = String(1.3 * upx);
    // (the lattice's lines, and the halo's paths beyond them: F32)
    const hs = svg.querySelectorAll('line.hair, path.hair'), gs = new Set<Node>();
    hs.forEach(l => { l.setAttribute('stroke-width', w); if (l.parentNode) gs.add(l.parentNode); });
    // and WebKit keeps a line's old paint area after the zoom, drawing it cut short or not at all: each group taken
    // out and put back, its lines are laid out afresh
    for (const g of gs) if (g.parentNode) g.parentNode.insertBefore(g, g.nextSibling);
  };
  const set = () => { svg.setAttribute('viewBox', vb.join(' ')); scale(); };
  // a pan keeps the zoom, so no line's width changes: the viewBox alone, once a frame however many events come (F110)
  let panRaf = 0;
  const pan = () => { panRaf ||= requestAnimationFrame(() => { panRaf = 0; svg.setAttribute('viewBox', vb.join(' ')); }); };
  // the view (w × h) that puts map point (ux, uy) at screen point (sx, sy), as the SVG's "meet" places it
  const viewFor = (w: number, h: number, ux: number, uy: number, sx: number, sy: number) => {
    const r = svg.getBoundingClientRect(), s = Math.max(w / r.width, h / r.height);
    const ox = (r.width * s - w) / 2, oy = (r.height * s - h) / 2;
    return [ux + ox - (sx - r.left) * s, uy + oy - (sy - r.top) * s, w, h];
  };
  // the middle of the map's visible part: clear of what lies over it (the legend at the left, the dock at the bottom)
  const middle = () => {
    const r = svg.getBoundingClientRect(), i = inset(), L = Math.min(i.left, r.width * 0.65), R = Math.min(i.right ?? 0, r.width / 3), B = Math.min(i.bottom, r.height * 0.75), T = i.top ?? 0;
    return [r.left + L + (r.width - L - R) / 2, r.top + T + (r.height - T - B) / 2];
  };
  // an eased glide over ~280ms (at once where the system asks for less motion); a gesture or a drag stops it
  let raf = 0;
  // a slide (F34) stopped by a gesture ends where the gesture leaves the view, and says it is done
  let slideTo: number[] | null = null, slideDone: (() => void) | null = null;
  const stop = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (slideTo) { slideTo = null; svg.classList.remove('sliding'); const f = slideDone; slideDone = null; f?.(); }
  };
  const glide = (frame: (e: number) => void) => {
    stop();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { frame(1); return; }
    const t0 = performance.now(), T = 280;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - p, 3);      // ease out
      frame(e);
      raf = p < 1 ? requestAnimationFrame(step) : 0;
    };
    raf = requestAnimationFrame(step);
  };
  const toUser = (cx: number, cy: number) => {
    const r = svg.getBoundingClientRect(), s = Math.max(vb[2] / r.width, vb[3] / r.height);   // meet
    const ox = (r.width * s - vb[2]) / 2, oy = (r.height * s - vb[3]) / 2;
    return [vb[0] - ox + (cx - r.left) * s, vb[1] - oy + (cy - r.top) * s, s];
  };
  // the width a zoom may reach: from a sixth of the fitted view to half again as wide; the gestures and the buttons alike
  // (with a focus, zooming out reaches the whole box: wholeW is its fitted width)
  const clampW = (w: number) => Math.min(Math.max(home[2] * 1.5, wholeW * 1.1), Math.max(home[2] / 6, w));
  const zoomAt = (f: number, cx?: number, cy?: number) => {
    stop();
    const r = svg.getBoundingClientRect();
    const [ux, uy] = toUser(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2);
    const w = clampW(vb[2] / f), k = w / vb[2];
    vb = [ux - (ux - vb[0]) * k, uy - (uy - vb[1]) * k, vb[2] * k, vb[3] * k];
    set();
  };
  // a wider or narrower box: fitted again while the user has not moved the map, else the same view
  new ResizeObserver(() => { if (!touched && !raf) { vb = fitted(last, cap); home = [...vb]; set(); } else scale(); }).observe(svg);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  // a scroll over the map moves the map, never the page: a plain scroll (two fingers on a trackpad, the wheel, or
  // shift + wheel across) pans it, ⌘ + scroll (Ctrl + scroll off the Mac) or a pinch zooms about the pointer
  svg.addEventListener('wheel', e => {
    e.preventDefault(); touched = true;
    const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;              // lines and pages to pixels
    const dx = e.deltaX * px, dy = e.deltaY * px;
    // a trackpad pinch arrives as a wheel event with ctrlKey set, on every platform
    if (mac ? e.metaKey || e.ctrlKey : e.ctrlKey) {
      // a pinch sends small steps; a mouse wheel ~100 px a notch
      zoomAt(Math.exp(-dy * (e.ctrlKey && Math.abs(dy) < 50 ? 0.01 : 0.0015)), e.clientX, e.clientY);
      return;
    }
    stop();
    const s = toUser(0, 0)[2];
    vb[0] += dx * s; vb[1] += dy * s; pan();
  }, { passive: false });

  // a press on the map starts no text selection: `user-select: none` is not enough in Safari, which then selects the
  // whole drawing as one object of its parent and washes it blue (F104)
  svg.addEventListener('selectstart', e => e.preventDefault());

  const ptrs = new Map<number, [number, number]>();
  let moved = 0, pinch0 = 0;
  const trail: [number, number, number][] = [];   // the drag's last 90 ms, for the glide on release
  svg.addEventListener('pointerdown', e => {
    stop();
    ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; trail.length = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  });
  svg.addEventListener('pointermove', e => {
    const last = ptrs.get(e.pointerId);
    if (!last) return;
    // a mouse moving with no button down is not dragging: its release was missed (it fell outside the map, or on
    // something over it, before the drag took the pointer), and the map must not follow it about (F71)
    if (e.pointerType === 'mouse' && e.buttons === 0) { up(e); return; }
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6) {
        if (!svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId);
        touched = true;
        const s = toUser(0, 0)[2];
        vb[0] -= dx * s; vb[1] -= dy * s; pan(); svg.classList.add('panning');
        const now = performance.now(); trail.push([now, e.clientX, e.clientY]); while (now - trail[0][0] > 90) trail.shift();
      }
    } else if (ptrs.size === 2) {
      moved = 99; touched = true;
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch0) zoomAt(d / pinch0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pinch0 = d;
    }
  });
  function up(e: PointerEvent) { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; svg.classList.remove('panning'); }
  // (a release anywhere ends it: one off the map, or on a card over it, never reaches the map's own listener)
  // the map let go while moving glides on and comes to rest, as a page does under a finger (F110); a press stops it
  const release = (e: PointerEvent) => {
    const one = ptrs.size === 1 && ptrs.has(e.pointerId) && moved > 6; up(e);
    if (!one || trail.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const v = glideFrom(trail, performance.now()); trail.length = 0;
    if (!v) return;
    const from = [...vb], s = toUser(0, 0)[2], t0 = performance.now();
    const step = (t: number) => {
      const d = glideAt(Math.max(0, t - t0));
      vb = [from[0] - v[0] * d * s, from[1] - v[1] * d * s, vb[2], vb[3]]; svg.setAttribute('viewBox', vb.join(' '));
      raf = Math.hypot(...v) * (GLIDE - d) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    stop(); raf = requestAnimationFrame(step);
  };
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', up, true);
  svg.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);

  // the box whole and centered in the part of the map not under the insets, the view widened to match
  // (at most `most` map units a pixel: then the box's middle stays in the middle and its edges go)
  const fitted = (box: [number, number, number, number], limit: Limit | null = null) => {
    const most = limit?.most() ?? Infinity, r = svg.getBoundingClientRect(), i = inset(), L = Math.min(i.left, r.width * 0.65), R = Math.min(i.right ?? 0, r.width / 3), B = Math.min(i.bottom, r.height * 0.75), T = i.top ?? 0;
    if ((!L && !R && !T && !B && most === Infinity) || !r.width || !r.height) return [...box];
    const w = r.width - L - R, h = r.height - T - B, need = Math.max(box[2] / w, box[3] / h), k = limit?.keep?.();
    // never so far in that `keep` does not fit: it holds what the view is for (the key's own chords)
    const s = Math.min(need, Math.max(most, k ? Math.max(k[2] / w, k[3] / h) : 0));
    const v = [box[0] - L * s - (w * s - box[2]) / 2, box[1] - T * s - (h * s - box[3]) / 2, r.width * s, r.height * s];
    // cut by the limit: slide (no more than needed) so that `keep` is in the free space
    if (k && s < need) for (const [a, lo, len] of [[0, L * s, w * s], [1, T * s, h * s]] as const) {
      const f0 = v[a] + lo, over = k[a] + k[a + 2] - (f0 + len), under = f0 - k[a];
      if (k[a + 2] <= len) v[a] += over > 0 ? over : under > 0 ? -under : 0;
    }
    return v;
  };
  return {
    refit() { if (touched || raf || held) return; const to = fitted(last, cap); if (calm && Math.abs(to[2] / vb[2] - 1) < 0.05) return; calm = false; vb = to; home = [...vb]; set(); },
    hold(on) { held = on; from = null; },
    moved: () => touched,
    middle() { const [x, y] = middle(); return toUser(x, y).slice(0, 2) as [number, number]; },
    busy: () => held,
    reset(box, focus, limit) { calm = false; last = focus ?? box; cap = limit ?? null; wholeW = fitted(box)[2]; this.zoom(0); },
    shift(dx, dy) {
      stop(); slideTo = null; vb = [vb[0] + dx, vb[1] + dy, vb[2], vb[3]]; home = [home[0] + dx, home[1] + dy, home[2], home[3]];
      last = [last[0] + dx, last[1] + dy, last[2], last[3]]; set();
    },
    slide(dx, dy, done, frame) {
      // the end is shift()'s exactly; on the way, the view glides across the plane (F34). A slide under way is
      // retargeted from where the view is: its end moves on by (dx, dy), so a run of keys ends where shifts would
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.shift(dx, dy); done?.(); return; }
      const to = slideTo && raf ? [slideTo[0] + dx, slideTo[1] + dy, slideTo[2], slideTo[3]] : [vb[0] + dx, vb[1] + dy, vb[2], vb[3]];
      slideTo = null; slideDone = null; stop();
      home = [home[0] + dx, home[1] + dy, home[2], home[3]]; last = [last[0] + dx, last[1] + dy, last[2], last[3]];
      const from = [...vb], d = Math.hypot(to[0] - from[0], to[1] - from[1]) / vb[2];
      const T = slideMs(d), t0 = performance.now();
      slideTo = to; slideDone = done ?? null; svg.classList.add('sliding');
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / T), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // ease in and out
        // (the zoom is the same all the way: only the viewBox changes, no hairline to widen, F39)
        vb = p < 1 ? from.map((v, k) => v + (to[k] - v) * e) : [...to];
        if (p < 1) svg.setAttribute('viewBox', vb.join(' ')); else set();
        frame?.(e);
        if (p < 1) raf = requestAnimationFrame(step);
        else { raf = 0; slideTo = null; svg.classList.remove('sliding'); const f = slideDone; slideDone = null; f?.(); }
      };
      raf = requestAnimationFrame(step);
    },
    show(box, clear) {
      const r = svg.getBoundingClientRect(), i = inset(), [x, y, s] = toUser(r.left + i.left, r.top + (i.top ?? 0)), at = [x, y];
      const len = [(r.width - i.left - (i.right ?? 0)) * s, (r.height - (i.top ?? 0) - i.bottom) * s];
      let [dx, dy] = [0, 1].map(k => box[k + 2] > len[k] ? 0 : Math.min(0, box[k] - at[k]) || Math.max(0, box[k] + box[k + 2] - at[k] - len[k]));
      if (clear) {
        const [l, top] = toUser(clear.over.left, clear.over.top), [cr, foot] = toUser(clear.over.right, clear.over.bottom), gap = 8 * s;
        const under = clear.boxes.filter(b => b.y + b.height - dy > top && b.y - dy < foot && b.x + b.width - dx > l - gap && b.x - dx < cr + gap);
        const right = l + cr > 2 * x + len[0];   // a card at the right sends them left, one at the left sends them right
        const more = !under.length ? 0 : right ? Math.max(...under.map(b => b.x + b.width - dx)) - (l - gap) : cr + gap - Math.min(...under.map(b => b.x - dx));
        if (more > 0 && (right ? Math.min(...clear.boxes.map(b => b.x)) - dx - more >= x : Math.max(...clear.boxes.map(b => b.x + b.width)) - dx + more <= x + len[0])) dx += right ? more : -more;
      }
      if (Math.hypot(dx, dy) > s) this.slide(dx, dy);
    },
    sliding: () => !!slideTo && !!raf,
    tween(box, t, focus) {
      stop(); from ??= [...vb];
      const to = fitted(focus ?? box);
      if (t >= 1) { last = focus ?? box; cap = null; touched = false; calm = true; wholeW = fitted(box)[2]; vb = to; home = [...vb]; set(); from = null; return; }
      vb = from.map((v, k) => k < 2 ? v + (to[k] - v) * t : v * Math.pow(to[k] / v, t)); set();
    },
    fit(box, focus, limit) { calm = false; last = focus ?? box; cap = limit ?? null; touched = false; stop(); wholeW = fitted(box)[2]; vb = fitted(last, cap); home = [...vb]; set(); },
    zoom(f, focus) {
      touched = f !== 0;
      if (f === 0) {                                  // fit again, clear of what lies over the map now, eased
        // (the fit taken again each frame: what lies over the map may settle on the way, the dock finding its height
        // or the panel opening, and a refit waits for the glide; it ends on the fit as things are then, F33)
        const from = [...vb];
        glide(e => { const to = fitted(last, cap); home = [...to]; vb = from.map((v, k) => k < 2 ? v + (to[k] - v) * e : v * Math.pow(to[k] / v, e)); set(); });
        return;
      }
      // the buttons: the scale eases by f (evenly, ratio by ratio), and the focus point glides on screen from
      // where it is to the visible middle; with no focus, the visible middle stays put
      const [mx, my] = middle(), F = focus ?? (toUser(mx, my).slice(0, 2) as [number, number]);
      const r = svg.getBoundingClientRect(), s0 = toUser(0, 0)[2];
      const fx0 = r.left + (F[0] - toUser(r.left, r.top)[0]) / s0, fy0 = r.top + (F[1] - toUser(r.left, r.top)[1]) / s0;
      const w0 = vb[2], h0 = vb[3], k = clampW(w0 / f) / w0;
      glide(e => {
        const q = Math.pow(k, e);
        vb = viewFor(w0 * q, h0 * q, F[0], F[1], fx0 + (mx - fx0) * e, fy0 + (my - fy0) * e);
        set();
      });
    },
  };
}
