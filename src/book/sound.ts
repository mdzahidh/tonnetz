// The book's one sound source (F30): additive synthesis on the browser's own Web Audio, nothing loaded. Every sound
// is started by the reader's click (Safari allows sound only then), is quiet (peak −18 dBFS: each note's harmonics
// are scaled to sum to at most 1, then the master gain), and ends by itself. One mute for the whole book, remembered.
import { audioOut } from '../view/audioOut';
import { F1, TAU } from './modes';
import { envelope, tauOf, voicesOf, type Step, type Voice } from './listen';

const MUTE = 'tonnetz-book-mute', PEAK = 10 ** (-18 / 20);
let master: GainNode | null = null;
let muted = (() => { try { return localStorage.getItem(MUTE) === '1'; } catch { return false; } })();
const watchers = new Set<(m: boolean) => void>();

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(MUTE, m ? '1' : '0'); } catch { /* no storage */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : PEAK, master.context.currentTime, 0.02);
  watchers.forEach(f => f(m));
}
export const onMute = (f: (m: boolean) => void) => { watchers.add(f); return () => watchers.delete(f); };

/** the audio context, made on the first click that asks for sound (call it inside the click handler) */
const audio = audioOut(c => {
  master = c.createGain(); master.gain.value = muted ? 0 : PEAK;
  // a limiter after the gain, for safety: the scaling below already keeps the peak at −18 dBFS
  const lim = c.createDynamicsCompressor();
  lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
  master.connect(lim); lim.connect(c.destination);
});

export interface Playing { stop(): void; sounding: boolean;
  /** a pluck's harmonics switched off (false) or back on while it rings */
  mask(on: boolean[]): void }
const playing = new Set<{ oscs: OscillatorNode[]; gains: GainNode[] }>();

/** how loud each voice of a step is: all the step's partials, every voice's, sum to at most `gain` (≤ 1), so several
 *  notes at once stay under the same peak */
export function shares(voices: Voice[], gain = 1): number[][] {
  const sum = voices.reduce((x, v) => x + v.amps.reduce((y, a) => y + Math.abs(a), 0), 0);
  return voices.map(v => v.amps.map(a => (sum > 0 ? (a / sum) * gain : 0)));
}

/** play notes in turn over the open A (or f1), or steps of several voices each (a glide among them). Muted: nothing
 *  is made, and the figures still show it. gain (≤ 1): the share of the peak these notes take (under a drone) */
export function play(steps: Step[], f1 = F1, gain = 1): Playing {
  const c = muted ? null : audio();
  if (!c || !master) return { stop() {}, mask() {}, sounding: false };
  const voice = { oscs: [] as OscillatorNode[], gains: [] as GainNode[] }, first: [GainNode, number][] = [];
  let t0 = c.currentTime + 0.03;
  for (const s of steps) {
    const vs = voicesOf(s, f1), share = shares(vs, gain), tau = tauOf(s, TAU);
    vs.forEach((v, k) => {
      if (!share[k].some(Boolean)) return;
      const at = t0 + (v.at ?? 0), dur = (v.until ?? s.dur) - (v.at ?? 0);
      // the note's loudness curve, sampled (setValueCurveAtTime: in Safari too)
      const pts = Math.max(32, Math.round(dur * 200)), curve = new Float32Array(pts);
      for (let i = 0; i < pts; i++) curve[i] = envelope((i / (pts - 1)) * dur, dur, tau);
      curve[0] = 0; curve[pts - 1] = 0;
      const env = c.createGain(); env.gain.value = 0; env.gain.setValueCurveAtTime(curve, at, dur); env.connect(master!);
      voice.gains.push(env);
      share[k].forEach((a, i) => {
        const top = (i + 1) * Math.max(v.f, v.to ?? 0);
        if (!a || top > c.sampleRate / 2) return;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = (i + 1) * v.f;
        // a glide: the frequency moves evenly from f to `to` over the step (no jump, so no click)
        if (v.to !== undefined) { const b0 = at + (v.bend?.at ?? 0), b1 = v.bend ? b0 + v.bend.dur : at + dur;
          o.frequency.setValueAtTime((i + 1) * v.f, b0); o.frequency.linearRampToValueAtTime((i + 1) * v.to, b1); }
        g.gain.value = a;
        o.connect(g); g.connect(env); o.start(at); o.stop(at + dur + 0.02);
        if (s === steps[0] && !s.voices) first[i] = [g, g.gain.value];
        voice.oscs.push(o); voice.gains.push(g);
      });
    });
    t0 += s.dur;
  }
  return handle(c, voice, first);
}

function handle(c: AudioContext, voice: { oscs: OscillatorNode[]; gains: GainNode[] }, first: [GainNode, number][] = []): Playing {
  playing.add(voice);
  const end = () => { playing.delete(voice); };
  voice.oscs.at(-1)?.addEventListener('ended', end);
  return {
    sounding: true,
    mask(on) { const now = c.currentTime; first.forEach(([g, v], i) => { if (g) g.gain.setTargetAtTime(on[i] ? v : 0, now, 0.015); }); },
    stop() {
      if (!playing.has(voice)) return;
      const now = c.currentTime;
      // a quick fade, not a cut (no click)
      for (const g of voice.gains) { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + 0.04); }
      for (const o of voice.oscs) { try { o.stop(now + 0.05); } catch { /* already stopped */ } }
      end();
    },
  };
}

/** a held tone (a drone): voices sounding until stop(), and never longer than `max` seconds; tune(f) moves its
 *  fundamental smoothly (the ruler's sliding finger). gain: its share of the peak */
export interface Held extends Playing { tune(f: number): void; ends: number }
export const HOLD_MAX = 30;
export function hold(voices: Voice[], gain = 1, max = HOLD_MAX): Held {
  const c = muted ? null : audio();
  if (!c || !master) return { stop() {}, mask() {}, tune() {}, sounding: false, ends: 0 };
  const voice = { oscs: [] as OscillatorNode[], gains: [] as GainNode[] }, share = shares(voices, gain), oscs: [OscillatorNode, number][] = [];
  const t0 = c.currentTime + 0.02, env = c.createGain();
  env.gain.value = 0; env.gain.setValueAtTime(0, t0); env.gain.linearRampToValueAtTime(1, t0 + 0.08);
  // (it ends by itself: a fade from max − 0.3 s)
  env.gain.setValueAtTime(1, t0 + max - 0.3); env.gain.linearRampToValueAtTime(0, t0 + max);
  env.connect(master); voice.gains.push(env);
  voices.forEach((v, k) => share[k].forEach((a, i) => {
    if (!a || (i + 1) * v.f > c.sampleRate / 2) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = (i + 1) * v.f; g.gain.value = a;
    o.connect(g); g.connect(env); o.start(t0); o.stop(t0 + max + 0.02);
    voice.oscs.push(o); voice.gains.push(g); oscs.push([o, i + 1]);
  }));
  const h = handle(c, voice);
  return { ...h, ends: performance.now() + max * 1000,
    tune(f) { const now = c.currentTime; for (const [o, n] of oscs) o.frequency.setTargetAtTime(n * f, now, 0.012); } };
}

/** a soft tick (a fret passed under the sliding finger): 25 ms of a plain 2 kHz tone, a tenth of the peak */
export function tick() {
  const c = muted ? null : audio();
  if (!c || !master) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + 0.005;
  o.frequency.value = 2000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.003); g.gain.linearRampToValueAtTime(0, t + 0.025);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.03);
}
/** stop everything the book is playing */
export function stopAll() { for (const v of [...playing]) { for (const o of v.oscs) { try { o.stop(); } catch { /* done */ } } playing.delete(v); } }
