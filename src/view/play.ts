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
/** play the chords, `sec` seconds each; `step(i)` as each begins, `step(null)` once at the end or when stopped; `again`,
 *  asked at the end, plays them round (the row's loop). Call it inside the click handler: Safari starts sound only there */
export function playChords(chords: Sounding[], step: (i: number | null) => void, sec = 1.15, again: () => boolean = () => false): boolean {
  stopPlaying();
  if (!ctx) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) return false;
    ctx = new A();
    // a plucked string's harmonics, falling off
    const amps = [0, 1, 0.5, 0.33, 0.18, 0.12, 0.06, 0.04]; wave = ctx.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12;
    out = ctx.createGain(); out.gain.value = 0.16; out.connect(lim); lim.connect(ctx.destination);
  }
  const c = ctx, live = new Set<OscillatorNode>(), timers: number[] = [], bus = c.createGain(), vs = voicing(chords);
  bus.connect(out!); if (c.state === 'suspended') void c.resume();
  let over = false;
  const end = () => { if (over) return; over = true; stopNow = null; timers.forEach(clearTimeout); const t = c.currentTime;
    bus.gain.setValueAtTime(1, t); bus.gain.linearRampToValueAtTime(0, t + 0.06); live.forEach(o => { try { o.stop(t + 0.08); } catch { /* done */ } }); step(null); };
  stopNow = end;
  const chord = (i: number) => {
    if (over) return;
    step(i);
    const t0 = c.currentTime + 0.02, dur = sec * (i === vs.length - 1 && !again() ? 1.8 : 1);
    vs[i].forEach((m, k) => {
      const o = c.createOscillator(), g = c.createGain(), t = t0 + k * 0.014;      // a light strum, the bass first
      o.setPeriodicWave(wave!); o.frequency.value = 440 * 2 ** ((m - 69) / 12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.6 : 0.9, t + 0.012); g.gain.exponentialRampToValueAtTime(0.2, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.1); live.add(o); o.onended = () => live.delete(o);
    });
    timers.push(window.setTimeout(() => { if (i + 1 < vs.length) chord(i + 1); else if (again()) chord(0); else end(); }, dur * 1000));
  };
  chord(0);
  return true;
}
