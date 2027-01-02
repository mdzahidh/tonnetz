// What a chapter's figures share: the string's pluck point, its switches and the light touch, and what is sounding
// now (a pluck, or a play button's notes). One state per chapter page; the figures draw from it, and one animation
// loop runs them only while something moves and only for figures on screen.
import { DUR, N, TAU, pluck, sounding, survives } from '../modes';
import { envelope, length, program, stepAt, tauOf, type Step, type Voice } from '../listen';
import { hold, play, type Held, type Playing } from '../sound';
import type { ListenId } from '../book';

export interface Event { at: number; steps: Step[]; pull: number; listen: ListenId | null; handle: Playing }
export interface Figure { el: Element; draw(now: number): void; visible?: boolean }

export class BookState {
  /** where the string was last pulled (a fraction of its length from the nut), and how far (−1 … 1) */
  p = 1 - 25.4 / 648; pull = 0.7;
  on: boolean[] = Array(N).fill(true);
  /** a line of the book's text with its links live, for a figure that sends the reader to another section (F409); the page sets it */
  inline: (text: string) => Node[] = () => [];
  touch: number | null = null;
  /** the pull being dragged, drawn as the triangle it makes */
  drag: { p: number; pull: number } | null = null;
  event: Event | null = null;
  private figs = new Set<Figure>();
  private subs = new Set<() => void>();
  private raf = 0;
  private timer = 0;
  /** a figure's own sound (Chapters 2 to 8): one at a time on the page, with the play buttons' */
  private fig: Playing | null = null;
  private drones = new Set<Held>();
  private own = new Set<() => void>();
  private io: IntersectionObserver | null = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(es => { for (const e of es) for (const f of this.figs) if (f.el === e.target) f.visible = e.isIntersecting; this.kick(); }) : null;

  /** the strengths that sound for a pluck now: the pull's point, less what is switched off or touched */
  amps() { return sounding(this.p, this.on, this.touch); }
  /** the unmasked pluck's harmonic 1: the bars' scale */
  scale() { return Math.abs(pluck(this.p)[0]); }

  add(f: Figure) { f.visible = !this.io; this.figs.add(f); this.io?.observe(f.el); f.draw(performance.now()); }
  /** something changed that the still pictures show */
  changed() { const now = performance.now(); for (const f of this.figs) f.draw(now); this.subs.forEach(s => s()); this.kick(); }
  watch(f: () => void) { this.subs.add(f); }

  /** what is sounding at `now`: the step, its time into it and its strengths (with the switches applied to a pluck) */
  now(now: number) {
    const e = this.event;
    if (!e) return null;
    const t = (now - e.at) / 1000, s = stepAt(e.steps, Math.max(0, t));
    if (!s) return null;
    const amps = e.listen ? s.step.amps : s.step.amps.map((a, i) => (this.on[i] && survives(i + 1, this.touch) ? a : 0));
    return { e, t, local: t - s.t0, step: s.step, i: s.i, amps, env: envelope(Math.max(t - s.t0, 0.02), s.step.dur, tauOf(s.step, TAU)) };
  }
  /** the highest strength in what is sounding, so a play button's bars are drawn to one scale */
  eventScale(e: Event) { return Math.max(...e.steps.flatMap(s => s.amps.map(Math.abs))) || 1; }

  /** pluck the string where it was pulled */
  pluck() {
    this.stopEvent();
    const steps = [{ amps: this.amps(), dur: DUR }];
    this.event = { at: performance.now(), steps, pull: this.pull, listen: null, handle: play(steps) };
    this.ends(); this.changed();
  }
  /** a play button: its notes, drawn as they sound */
  listen(id: ListenId) {
    const was = this.event?.listen;
    this.stopEvent(); this.quiet();
    if (was === id) { this.changed(); return; }
    const steps = program(id);
    this.event = { at: performance.now() + 30, steps, pull: 0.55, listen: id, handle: play(steps) };
    this.ends(); this.changed();
  }
  stopEvent() { this.event?.handle.stop(); this.event = null; clearTimeout(this.timer); }
  /** the event's end: a timer, so a play button far from the figures still returns to rest when its sound ends */
  private ends() { const e = this.event!; clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { if (this.event === e) { this.event = null; this.changed(); } }, e.at - performance.now() + length(e.steps) * 1000 + 30); }
  /** the switches changed while a pluck rings: the sound follows */
  remask() { const e = this.event; if (e && !e.listen) e.handle.mask(this.on.map((o, i) => o && survives(i + 1, this.touch))); }

  private active(now: number) { const e = this.event; return !!e && (now - e.at) / 1000 < length(e.steps); }
  /** run the loop while something moves and a figure that shows it is on screen; then stop (no idle frames) */
  kick() {
    if (this.raf) return;
    const tick = () => {
      this.raf = 0;
      const now = performance.now();
      if (!this.active(now)) { for (const f of this.figs) if (f.visible) f.draw(now); return; }
      for (const f of this.figs) if (f.visible) f.draw(now);
      if ([...this.figs].some(f => f.visible)) this.raf = requestAnimationFrame(tick);
    };
    if (this.active(performance.now()) && [...this.figs].some(f => f.visible)) this.raf = requestAnimationFrame(tick);
  }
  /** a figure plays its own notes (several voices, a glide): whatever else the page was playing stops first */
  voice(steps: Step[], gain = 1): Playing {
    if (this.event) { this.stopEvent(); this.changed(); }
    this.quiet(); this.fig = play(steps, undefined, gain); return this.fig;
  }
  /** stop the figure's own notes */
  quiet() { this.fig?.stop(); this.fig = null; }
  /** a held tone (a drone), stopped by its handle, when its figure leaves the screen, at the latest after 30 s, and
   *  when the page closes */
  drone(v: Voice[], gain: number): Held { const h = hold(v, gain); this.drones.add(h); const stop = h.stop; h.stop = () => { stop(); this.drones.delete(h); }; return h; }
  /** something a figure runs (a timer, a frame loop, an observer), ended when the page closes */
  onDispose(f: () => void) { this.own.add(f); }
  dispose() { this.quiet(); for (const d of [...this.drones]) d.stop(); for (const f of this.own) f(); this.own.clear(); this.stopEvent(); if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.io?.disconnect(); this.figs.clear(); this.subs.clear(); }
}
