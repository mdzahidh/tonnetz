// A muted stroke (a chuck): the hand lies on the strings and the pick rakes across them (F340). It has to be the same guitar as the chords beside it, so it is made of the same
// recorded strings: each of the chord's, one after another, with the whole of its attack, choked by the hand before its note is heard, the highs first. What makes it a strum
// and not a tap on a drum is that the strings are heard to follow each other; what keeps it from a thud is that nothing low is left in it.
import { guitar, nearest, soundNow, type Sound } from './guitars';
import { midiHz } from '../models/pitch';

/** one string of it: when (s after the stroke), how loud (the thick strings more, which lose more under the hand), and how fast the hand takes its sound (s, to a third) */
export interface Choked { m: number; at: number; level: number; fade: number }
const RAKE = 0.008, FADE = 0.014;
/** what the hand leaves of each guitar's recorded string (Hz; dB): nothing low; the edge of the attack raised on the nylon one, which was played with the fingertip, and lowered on
 *  the electrics, which are bright; and nothing over the top. So that low, middle and high are each heard, measured on the recordings */
const LEFT: Record<Sound, { over: number; edge: number; lift: number; top: number; level: number }> = {
  nylon: { over: 500, edge: 800, lift: 14, top: 4500, level: 1 }, clean: { over: 200, edge: 1500, lift: -6, top: 5000, level: 0.39 }, jazz: { over: 200, edge: 1500, lift: -6, top: 4000, level: 0.54 }, synth: { over: 300, edge: 1500, lift: 0, top: 4000, level: 0.4 } };
/** the strings in the order the pick meets them, no two strokes quite alike */
export function choked(ms: number[], up: boolean, chance: () => number = Math.random): Choked[] {
  const low = Math.min(...ms), wide = Math.max(1, Math.max(...ms) - low); let at = 0;
  return [...ms].sort((a, b) => (up ? b - a : a - b)).map(m => { const s = { m, at, level: (1 + 1.6 * (1 - (m - low) / wide)) * (0.85 + 0.3 * chance()), fade: FADE * (1.15 - 0.35 * (m - low) / wide) * (0.85 + 0.3 * chance()) }; at += RAKE * (0.75 + 0.5 * chance()); return s; });
}
export function chuck(c: BaseAudioContext, bus: AudioNode, live: Set<AudioScheduledSourceNode>, ms: number[], t: number, up: boolean, loud: number) {
  const gt = guitar(), left = LEFT[gt ? soundNow() : 'synth'];
  for (const s of choked(ms, up)) {
    const at = Math.max(t + s.at, c.currentTime), end = at + s.fade * 8, body = c.createBiquadFilter(), edge = c.createBiquadFilter(), hand = c.createBiquadFilter(), g = c.createGain(); let x: AudioScheduledSourceNode;
    body.type = 'highpass'; body.frequency.value = left.over; edge.type = 'highshelf'; edge.frequency.value = left.edge; edge.gain.value = left.lift;
    hand.type = 'lowpass'; hand.frequency.setValueAtTime(left.top, at); hand.frequency.exponentialRampToValueAtTime(1200, at + s.fade * 4);
    g.gain.setValueAtTime(left.level * loud * s.level, at); g.gain.setTargetAtTime(0, at + 0.005, s.fade);
    if (gt) { const n = nearest(gt.notes, s.m), b = c.createBufferSource(); b.buffer = gt.buffer; b.playbackRate.value = 2 ** ((s.m - n.key) / 12); b.start(at, n.at); x = b; }
    else { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midiHz(s.m); o.start(at); x = o; }
    x.connect(body); body.connect(edge); edge.connect(hand); hand.connect(g); g.connect(bus); x.stop(end); live.add(x); x.onended = () => { live.delete(x); g.disconnect(); };
  }
}
