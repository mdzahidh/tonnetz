// Chords in a row, heard (COMP-2, DO-5): synthesized in the browser, nothing loaded, started only by a click (DO-8). What
// is heard is what is said: from chord to chord each voice moves as the app's voice line says (voiceMoves), over the
// chord's bass. `voicing` is pure; the rest is Web Audio, one oscillator a note.
import { pcOf } from './theory';
import { voiceMoves } from './transitions';

export interface Sounding { notes: string[]; root: string; bass?: string | null }
/** the notes to play, as MIDI numbers, bass first: the first chord close together around the middle of the neck, every
 *  next one reached by its voice line; a note the line leaves out joins next to the others */
export function voicing(chords: Sounding[]): number[][] {
  const near = (pc: number, to: number) => { const d = ((pc - to) % 12 + 18) % 12 - 6; return to + d; };
  const bass = (c: Sounding) => 40 + ((pcOf(c.bass || c.root) - 40) % 12 + 12) % 12;
  let up: { n: string; m: number }[] = [];
  return chords.map((c, i) => {
    if (!i) { let last = 54; up = c.notes.map(n => { let m = last + ((pcOf(n) - last) % 12 + 12) % 12; if (m === last && last !== 54) m += 12; last = m; return { n, m }; }); }
    else {
      const from = [...new Set(up.map(v => v.n))], vm = voiceMoves(from, c.notes), go = [...vm.moves];
      const next = up.map(v => { const k = go.findIndex(x => x.from === v.n);
        // (a note doubled an octave apart moves together)
        if (k < 0 && !c.notes.some(x => pcOf(x) === pcOf(v.n))) { const x = vm.moves.find(y => pcOf(y.from) === pcOf(v.n)); if (x) return { n: x.to, m: v.m + x.frets }; }
        if (k < 0) return { n: c.notes.find(x => pcOf(x) === pcOf(v.n)) ?? v.n, m: v.m };
        const [x] = go.splice(k, 1); return { n: x.to, m: v.m + x.frets }; });
      const mid = next.reduce((s, v) => s + v.m, 0) / next.length;
      for (const n of c.notes) if (!next.some(v => pcOf(v.n) === pcOf(n))) next.push({ n, m: near(pcOf(n), Math.round(mid)) });
      up = next.filter((v, j) => next.findIndex(w => w.m === v.m) === j);
      const avg = up.reduce((s, v) => s + v.m, 0) / up.length, shift = avg > 74 ? -12 : avg < 52 ? 12 : 0;   // (never off the neck)
      up = up.map(v => ({ ...v, m: v.m + shift }));
    }
    return [bass(c), ...up.map(v => v.m).sort((a, b) => a - b)];
  });
}

let ctx: AudioContext | null = null, wave: PeriodicWave | null = null, out: GainNode | null = null;
let stopNow: (() => void) | null = null;
export const isPlaying = () => !!stopNow;
export function stopPlaying() { stopNow?.(); }
/** the sound, made on the first click, and a way in for what is about to play, which its end fades out */
function audio(): { c: AudioContext; bus: GainNode } | null {
  if (!ctx) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) return null;
    ctx = new A();
    // a plucked string's harmonics, falling off
    const amps = [0, 1, 0.5, 0.33, 0.18, 0.12, 0.06, 0.04]; wave = ctx.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12;
    out = ctx.createGain(); out.gain.value = 0.16; out.connect(lim); lim.connect(ctx.destination);
  }
  const bus = ctx.createGain(); bus.connect(out!); if (ctx.state === 'suspended') void ctx.resume();
  return { c: ctx, bus };
}
/** play the chords, `sec` seconds each; `step(i)` as each begins, `step(null)` once at the end or when stopped. Call it inside the click handler: Safari starts sound only there */
export function playChords(chords: Sounding[], step: (i: number | null) => void, sec = 1.15): boolean {
  stopPlaying();
  const a = audio(); if (!a) return false;
  const { c, bus } = a, live = new Set<OscillatorNode>(), timers: number[] = [], vs = voicing(chords);
  let over = false;
  const end = () => { if (over) return; over = true; stopNow = null; timers.forEach(clearTimeout); const t = c.currentTime;
    bus.gain.setValueAtTime(1, t); bus.gain.linearRampToValueAtTime(0, t + 0.06); live.forEach(o => { try { o.stop(t + 0.08); } catch { /* done */ } }); step(null); };
  stopNow = end;
  const chord = (i: number) => {
    if (over) return;
    step(i);
    const t0 = c.currentTime + 0.02, dur = sec * (i === vs.length - 1 ? 1.8 : 1);
    vs[i].forEach((m, k) => {
      const o = c.createOscillator(), g = c.createGain(), t = t0 + k * 0.014;      // a light strum, the bass first
      o.setPeriodicWave(wave!); o.frequency.value = 440 * 2 ** ((m - 69) / 12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.6 : 0.9, t + 0.012); g.gain.exponentialRampToValueAtTime(0.2, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.1); live.add(o); o.onended = () => live.delete(o);
    });
    timers.push(window.setTimeout(() => { if (i + 1 < vs.length) chord(i + 1); else end(); }, dur * 1000));
  };
  chord(0);
  return true;
}

// ---------------------------------------------------------------- in time (the Composer)
export interface Timed { notes: number[] | null; beats: number }
/** what sounds when, in beats from `from`: each slot's notes (the rest of one it starts inside), and the metronome's
 *  clicks, the first of each bar marked. Pure */
export function schedule(slots: Timed[], from: number, meter: number): { notes: { at: number; beats: number; ms: number[] }[]; clicks: { at: number; first: boolean }[]; end: number } {
  let t = 0;
  const notes = slots.flatMap(s => { const a = t; t += s.beats; const b = Math.max(a, from); return s.notes && t > b ? [{ at: b - from, beats: t - b, ms: s.notes }] : []; });
  const clicks = [...Array(Math.max(0, t - Math.ceil(from))).keys()].map(i => { const q = Math.ceil(from) + i; return { at: q - from, first: q % meter === 0 }; });
  return { notes, clicks, end: Math.max(0, t - from) };
}
export interface TimedPlay { bpm: number; meter: number; from: number; click(): boolean; again(): boolean;
  /** the beat sounding, on every frame */
  tick(beat: number): void;
  /** over without being stopped by its own button: at its end, or (false) because something else started to play */
  done(ended: boolean): void }
/** play a timeline from a beat; the way to stop it comes back, null where the browser has no sound. Each time round is laid
 *  out whole on the audio clock, so its time is exact however busy the page is */
export function playSong(slots: Timed[], o: TimedPlay): (() => void) | null {
  stopPlaying();
  const a = audio(); if (!a) return null;
  const { c, bus } = a, beat = 60 / o.bpm, live = new Set<OscillatorNode>();
  let over = false, raf = 0, t0 = c.currentTime + 0.08, from = o.from, plan = schedule(slots, from, o.meter);
  const osc = (hz: number, t: number, to: number, shape: (g: AudioParam) => void, w?: PeriodicWave) => {
    const x = c.createOscillator(), g = c.createGain(); if (w) x.setPeriodicWave(w); x.frequency.value = hz; shape(g.gain);
    x.connect(g); g.connect(bus); x.start(t); x.stop(to); live.add(x); x.onended = () => { live.delete(x); g.disconnect(); };
  };
  const lay = () => {
    for (const n of plan.notes) n.ms.forEach((m, k) => { const t = t0 + n.at * beat + k * 0.012, dur = n.beats * beat;
      osc(440 * 2 ** ((m - 69) / 12), t, t + dur + 0.1, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(k ? 0.6 : 0.95, t + 0.01); g.exponentialRampToValueAtTime(Math.max(0.02, 0.6 * 0.5 ** dur), t + dur * 0.94); g.linearRampToValueAtTime(0, t + dur + 0.04); }, wave!); });
    if (o.click()) for (const q of plan.clicks) { const t = t0 + q.at * beat; osc(q.first ? 1760 : 1175, t, t + 0.06, g => { g.setValueAtTime(q.first ? 0.8 : 0.5, t); g.exponentialRampToValueAtTime(0.001, t + 0.05); }); }
  };
  const halt = () => { if (over) return; over = true; stopNow = null; cancelAnimationFrame(raf); const t = c.currentTime;
    bus.gain.setValueAtTime(1, t); bus.gain.linearRampToValueAtTime(0, t + 0.05); live.forEach(x => { try { x.stop(t + 0.06); } catch { /* done */ } }); };
  const frame = () => {
    if (over) return;
    const at = Math.max(0, (c.currentTime - t0) / beat);
    if (at >= plan.end) {
      if (!o.again()) { halt(); o.done(true); return; }
      t0 += plan.end * beat; from = 0; plan = schedule(slots, 0, o.meter); if (t0 < c.currentTime) t0 = c.currentTime + 0.02;   // (a hidden page's frames wait)
      lay(); o.tick(0);
    } else o.tick(from + at);
    raf = requestAnimationFrame(frame);
  };
  lay(); stopNow = () => { halt(); o.done(false); }; raf = requestAnimationFrame(frame);
  return halt;
}
