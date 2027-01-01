// Chords in a row, heard (COMP-2, DO-5): synthesized in the browser or on a recorded guitar (guitars.ts, F132), started only by a click (DO-8). What
// is heard is what is said: from chord to chord each voice moves as the app's voice line says (voiceMoves), over the
// chord's bass. `voicing` is pure; the rest is Web Audio, one source a note.
import { midiHz } from '../models/pitch';
import { audioOut } from './audioOut';
import { arriving, guitar, nearest } from './guitars';
import { capo } from './capo';
import { onBar, ruled, type Count } from './bars';
import { strummed, swung, type Strum } from './strum';
import { pcOf } from '../models/note';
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

let wave: PeriodicWave | null = null, out: GainNode | null = null;
let stopNow: (() => void) | null = null;
export const isPlaying = () => !!stopNow;
export function stopPlaying() { stopNow?.(); }
const output = audioOut(c => {
  // a plucked string's harmonics, falling off
  const amps = [0, 1, 0.5, 0.33, 0.18, 0.12, 0.06, 0.04]; wave = c.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12;
  out = c.createGain(); out.gain.value = 0.16; out.connect(lim); lim.connect(c.destination);
});
/** the sound, and a way in for what is about to play, which its end fades out */
function audio(): { c: AudioContext; bus: GainNode } | null {
  const c = output(); if (!c) return null;
  const bus = c.createGain(); bus.connect(out!);
  return { c, bus };
}
type Live = Set<AudioScheduledSourceNode>;
/** a string slid along the neck, on arriving there as the new chord comes in: `bends`, when in seconds, and how many half steps from where it began */
const SLIDE = 0.08;
function glide(p: AudioParam, from: number, t: number, bends: [number, number][]) { let now = from; for (const [at, to] of bends) { p.setValueAtTime(now, Math.max(t, at - SLIDE)); now = from * 2 ** (to / 12); p.exponentialRampToValueAtTime(now, Math.max(t + 0.01, at)); } }
/** one note on the guitar chosen, let ring for its time and then stopped by the hand; false: there is none, the synth plays it */
function pluck(c: AudioContext, bus: AudioNode, live: Live, midi: number, t: number, dur: number, loud: number, bends: [number, number][] = []): boolean {
  const gt = guitar(); if (!gt) return false;
  const n = nearest(gt.notes, midi), rate = 2 ** ((midi - n.key) / 12), x = c.createBufferSource(), g = c.createGain(), end = Math.min(t + dur, t + (n.end - n.at) / (rate * 2 ** (Math.max(0, ...bends.map(b => b[1])) / 12)));
  x.buffer = gt.buffer; x.playbackRate.value = rate; glide(x.playbackRate, rate, t, bends); g.gain.setValueAtTime(loud, t); g.gain.setValueAtTime(loud, Math.max(t, end - 0.03)); g.gain.linearRampToValueAtTime(0, end + 0.07);
  x.connect(g); g.connect(bus); x.start(t, n.at); x.stop(end + 0.1); live.add(x); x.onended = () => { live.delete(x); g.disconnect(); };
  return true;
}
/** how long a guitar on its way is waited for: then the synth plays, and the guitar takes over when it has come */
const PATIENCE = 3000;
/** a muted stroke, the hand lying on the strings: a short scrape, brighter upward, with a trace of the notes under it. */
let scrape: AudioBuffer | null = null;
function chuck(c: AudioContext, bus: AudioNode, live: Live, ms: number[], t: number, up: boolean, loud: number) {
  if (!scrape || scrape.sampleRate !== c.sampleRate) { scrape = c.createBuffer(1, Math.round(c.sampleRate * 0.09), c.sampleRate); const d = scrape.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate / 0.014); }
  const x = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); x.buffer = scrape; f.type = 'bandpass'; f.frequency.value = up ? 2400 : 1700; f.Q.value = 0.8; g.gain.value = 1.5 * loud;
  x.connect(f); f.connect(g); g.connect(bus); x.start(t); live.add(x); x.onended = () => { live.delete(x); g.disconnect(); };
  ms.forEach((m, k) => pluck(c, bus, live, m, t + (up ? ms.length - 1 - k : k) * 0.005, 0.02, 0.3 * loud));
}
/** begun at once, or when the guitar chosen has come; the way to stop it, before or after */
function whenReady(begin: () => (() => void) | null, stopped: () => void): () => void {
  const w = arriving(); if (!w) return begin() ?? (() => {});
  let off = false, stop: (() => void) | null = null;
  stopNow = () => { off = true; stopNow = null; stopped(); };
  void Promise.race([w, new Promise(ok => setTimeout(ok, PATIENCE))]).then(() => { if (!off) { stopNow = null; stop = begin(); } });
  return () => { if (stop) stop(); else { off = true; stopNow = null; } };
}
/** play the chords, `sec` seconds each, or each its own; `step(i)` as each begins, `step(null)` once at the end or when stopped. Call it inside the click handler: Safari starts sound only there */
export function playChords(chords: Sounding[], step: (i: number | null) => void, sec: number | number[] = 1.15): boolean {
  stopPlaying();
  const a = audio(); if (!a) return false;
  const { c, bus } = a, live: Live = new Set(), timers: number[] = [], vs = voicing(chords).map(v => v.map(over => over + capo()));
  let over = false;
  const end = () => { if (over) return; over = true; stopNow = null; timers.forEach(clearTimeout); const t = c.currentTime;
    bus.gain.setValueAtTime(1, t); bus.gain.linearRampToValueAtTime(0, t + 0.06); live.forEach(o => { try { o.stop(t + 0.08); } catch { /* done */ } }); step(null); };
  const chord = (i: number) => {
    if (over) return;
    step(i);
    const t0 = c.currentTime + 0.02, dur = (typeof sec === 'number' ? sec : sec[i] ?? 1.15) * (i === vs.length - 1 ? 1.8 : 1);
    vs[i].forEach((m, k) => {
      const t = t0 + k * 0.014;      // a light strum, the bass first
      if (pluck(c, bus, live, m, t, dur, k ? 1 : 1.2)) return;
      const o = c.createOscillator(), g = c.createGain();
      o.setPeriodicWave(wave!); o.frequency.value = midiHz(m);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k ? 0.6 : 0.9, t + 0.012); g.gain.exponentialRampToValueAtTime(0.2, t + dur * 0.9); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.1); live.add(o); o.onended = () => live.delete(o);
    });
    // (by the sound's own clock, which starts late on a new way out; one that has not moved is dead: over)
    const next = () => { const left = t0 + dur - c.currentTime; if (left > dur * 0.9) end(); else if (left > 0.05) timers.push(window.setTimeout(next, left * 1000)); else if (i + 1 < vs.length) chord(i + 1); else end(); };
    timers.push(window.setTimeout(next, dur * 1000));
  };
  whenReady(() => { stopNow = end; chord(0); return end; }, () => step(null));
  return true;
}

// ---------------------------------------------------------------- in time (the Composer)
/** `start`: the beat it stands at on the timeline, where a repeat plays it at another (the metronome counts the bars as written) */
export interface Timed { notes: number[] | null; beats: number; start?: number; /** a note at a time, not together (a triad, F211) */ broken?: boolean; /** the strokes of a bar it is strummed with; none: struck once (F212) */ strum?: Strum | null; /** only as that pattern has it (one's own, F276) */ exact?: boolean; /** slid into from the one before, its strings still ringing, not struck (F295) */ slid?: boolean; /** held on from the one before, not struck (F296); where the playing starts in it, it is */ held?: true; /** its eighths long and short (F213) */ shuffle?: boolean; /** its length as written, where a shuffle moves an end of it (F269) */ written?: number }
/** what sounds together: from the lowest note, or on an upstroke from the highest; `rings`: how long each, where they differ */
export interface Sound { at: number; beats: number; ms: number[]; rings?: number[]; up?: boolean; loud?: number; /** the strings muted (a chuck): no pitch to speak of */ dead?: true; /** where each string slides to another pitch: when, in beats from the stroke, and to how many half steps from its own (F295) */ bends?: [at: number, to: number][][] }
/** three notes one at a time, up and back (low, middle, high, middle) in eighth notes, begun afresh with each chord; quicker in a chord too short for all
 *  three. Each rings until its string is struck again. In a shuffle one that comes in off the beat (`off`) is on it with its second
 *  note; `written`: its length on the page, where the shuffle moved an end of it */
export function broken(ms: number[], beats: number, shuffle = false, off = false, written = beats): { at: number; beats: number; m: number }[] {
  const eighths = written >= 1.5, step = eighths ? 0.5 : beats / 3, n = eighths ? Math.floor(written / step + 1e-6) : 3, of = (k: number) => [0, 1, 2, 1][k % 4], ks = [...Array(n).keys()], time = (k: number) => (shuffle && eighths && off ? (k ? 1 / 3 + swung(k - 1, step, true) : 0) : swung(k, step, shuffle && eighths));
  return ks.map(k => { const next = ks.find(j => j > k && of(j) === of(k)); return { at: time(k), beats: (next === undefined ? beats : time(next)) - time(k), m: ms[of(k)] }; });
}
/** a string rings till it is struck again, over the barline too, while the chord stays the one it is: where its next bar begins with a rest, or
 *  with a stroke that leaves the bass out, the last stroke before is still heard (F294); and into a chord slid to, at its new pitch (F295). `end`: where each slot ends; `slid`: which are slid into */
function ringOver(slots: Timed[], hits: Sound[][], end: number[], slid: boolean[]) {
  hits.forEach((own, i) => { for (const h of own) { if (h.dead) continue; const bends: [number, number][][] = h.ms.map(() => []), rings = h.ms.map((m, k) => { let r = h.rings?.[k] ?? h.beats, now = m;
    for (let j = i + 1; slots[j]?.notes && Math.abs(h.at + r - end[j - 1]) < 1e-6; j++) {
      if (slid[j]) { const to = slots[j].notes![slots[j - 1].notes!.indexOf(now)]; if (to !== now) bends[k].push([end[j - 1] - h.at, to - m]); now = to; } else if (String(slots[j].notes) !== String(slots[j - 1].notes)) break;
      const n = hits[j].find(x => x.dead || x.ms.includes(now)); r = (n?.at ?? end[j]) - h.at; if (n) break; } return r; });
    if (rings.some((r, k) => r > (h.rings?.[k] ?? h.beats) + 1e-6)) { h.beats = Math.max(...rings); if (h.ms.length > 1) h.rings = rings; } if (bends.some(b => b.length)) h.bends = bends; } });
}
/** what sounds when, in beats from `from`: each slot's notes (the rest of one it starts inside), and the metronome's
 *  clicks, the first of each bar marked. Pure */
export function schedule(slots: Timed[], from: number, meter: Count): { notes: Sound[]; clicks: { at: number; first: boolean }[]; end: number } {
  const bs = ruled(meter); let t = 0, last: Sound[] = []; const ends: number[] = [], slid: boolean[] = [];
  /** a slot's strokes; `on`: slid into, the strings of the one before still ringing */
  const struck = (s: Timed, on: boolean): Sound[] => { const a = t; t += s.beats; ends.push(t - from); const b = Math.max(a, from); if (s.notes?.length === 3 && s.broken) return broken(s.notes, s.beats, s.shuffle, (s.start ?? a) % 1 > 1e-6, s.written).filter(x => a + x.at >= from - 1e-6).map(x => ({ at: a + x.at - from, beats: x.beats, ms: [x.m] })); if (on && !s.strum) return []; if (s.notes && s.strum && t > b && !(s.held && from >= a)) return strummed(s.notes, s.start ?? a, s.beats, s.strum, bs, b - a, s.exact && (on || !s.slid), on).map(h => ({ ...h, at: a + h.at - from })); return s.notes && t > b ? [{ at: b - from, beats: t - b, ms: s.notes }] : []; };
  const hits = slots.map(s => { const on = !!s.slid && !!last.length && !last[last.length - 1].dead; slid.push(on); return (last = struck(s, on)); });
  ringOver(slots, hits, ends, slid); const notes = hits.flat();
  const clicks: { at: number; first: boolean }[] = []; let u = 0;
  for (const s of slots) { const w = s.start ?? u, off = Math.ceil(w - 1e-6) - w; for (let k = off; k < s.beats - 1e-6; k++) if (u + k >= from - 1e-6) clicks.push({ at: u + k - from, first: onBar(bs, Math.round(w + k)) }); u += s.beats; }
  return { notes, clicks, end: Math.max(0, t - from) };
}
export interface TimedPlay { bpm: number; meter: Count; from: number; click(): boolean; again(): boolean;
  /** on every frame, the beat heard, and the beat whose chord to draw now: a little on, by the time a new chord takes to
   *  be drawn, so that it is seen as it is heard. True when a new one was drawn (it is timed) */
  tick(beat: number, draw: number): boolean;
  /** over without being stopped by its own button: at its end, or (false) because something else started to play */
  done(ended: boolean): void }
/** the moment of the audio clock being heard now: what the clock says has been worked out reaches the ear only after the
 *  browser's and the device's delay (some 10 to 40 ms from a computer's own speakers, 200 and more over Bluetooth) */
export function heard(c: Pick<AudioContext, 'currentTime' | 'baseLatency'> & Partial<Pick<AudioContext, 'outputLatency' | 'getOutputTimestamp'>>, now = performance.now()): number {
  const said = c.currentTime - (c.baseLatency || 0) - (c.outputLatency || 0), s = c.getOutputTimestamp?.();
  const out = s?.contextTime && s.performanceTime ? s.contextTime + (now - s.performanceTime) / 1000 : said;
  return out > c.currentTime - 1 ? Math.min(said, out) : said;      // (a device that has just woken may report nonsense)
}
/** how far ahead the sound is laid out: past what a page in the background may sleep */
const AHEAD = 2.5;
/** play a timeline from a beat; the way to stop it comes back, null where the browser has no sound. Each time round has its
 *  place on the audio clock before the last one ends, and its notes are laid out there a little ahead, so their time is
 *  exact however busy the page is and a long song costs no more than a short one; and what is shown follows what is heard, not what the clock has got to */
export function playSong(slots: Timed[], o: TimedPlay): (() => void) | null {
  stopPlaying();
  // (all that is played on the guitar sounds over its capo: F314)
  const up = capo(), over = up ? slots.map(s => ({ ...s, notes: s.notes && s.notes.map(m => m + up) })) : slots, a = audio(); return a && whenReady(() => runSong(a, over, o), () => o.done(false));
}
/** one shape on the guitar as it is held, struck once and let ring: its notes from the lowest string up (F230); `done` when it is over */
export const playShape = (ms: number[], done: () => void) => playSong([{ notes: ms, beats: 3 }], { bpm: 60, meter: 3, from: 0, click: () => false, again: () => false, tick: () => false, done });
function runSong(a: { c: AudioContext; bus: GainNode }, slots: Timed[], o: TimedPlay): () => void {
  interface Round { t0: number; from: number; plan: ReturnType<typeof schedule>; live: Live; note: number; tick: number }
  const { c, bus } = a, beat = 60 / o.bpm;
  let over = false, raf = 0, lag: number | null = null, cost = 0.03;
  // (after the next paint: how long the chord took from the frame that drew it)
  const paint = new MessageChannel(); let drawnAt = 0;
  paint.port1.onmessage = () => { cost += (Math.min(0.15, (performance.now() - drawnAt) / 1000) - cost) * 0.4; };
  const lay = (t0: number, from: number): Round => { const r = { t0, from, plan: schedule(slots, from, o.meter), live: new Set() as Live, note: 0, tick: 0 }; feed(r); return r; };
  /** its notes and clicks up to a little ahead of the clock */
  const feed = (r: Round) => {
    const { t0, plan, live } = r, far = c.currentTime + AHEAD;
    const osc = (hz: number, t: number, to: number, shape: (g: AudioParam) => void, w?: PeriodicWave, bends: [number, number][] = []) => {
      const x = c.createOscillator(), g = c.createGain(); if (w) x.setPeriodicWave(w); x.frequency.value = hz; glide(x.frequency, hz, t, bends); shape(g.gain);
      x.connect(g); g.connect(bus); x.start(t); x.stop(to); live.add(x); x.onended = () => { live.delete(x); g.disconnect(); };
    };
    for (let n = plan.notes[r.note]; n && t0 + n.at * beat < far; n = plan.notes[++r.note]) { const { ms, at, beats, rings, up, loud = 1, dead } = n; if (dead) { if (t0 + at * beat > c.currentTime - 0.05) chuck(c, bus, live, ms, t0 + at * beat, !!up, loud); } else if (t0 + (at + beats) * beat > c.currentTime) ms.forEach((m, k) => { const t = t0 + at * beat + (up ? ms.length - 1 - k : k) * 0.012, dur = (rings?.[k] ?? beats) * beat, l = loud * (k || up ? 1 : 1.2), bends = (n.bends?.[k] ?? []).map(([b, to]): [number, number] => [t0 + (at + b) * beat, to]); if (pluck(c, bus, live, m, t, dur, l, bends)) return;
      osc(midiHz(m), t, t + dur + 0.1, g => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(loud * (k || up ? 0.6 : 0.95), t + 0.01); g.exponentialRampToValueAtTime(Math.max(0.02, loud * 0.6 * 0.5 ** dur), t + Math.max(0.02, dur * 0.94)); g.linearRampToValueAtTime(0, t + dur + 0.04); }, wave!, bends); }); }
    for (let q = plan.clicks[r.tick]; q && t0 + q.at * beat < far; q = plan.clicks[++r.tick]) { const t = t0 + q.at * beat; if (!o.click() || t < c.currentTime - 0.05) continue; osc(q.first ? 1760 : 1175, t, t + 0.06, g => { g.setValueAtTime(q.first ? 0.8 : 0.5, t); g.exponentialRampToValueAtTime(0.001, t + 0.05); }); }
  };
  /** the time round being heard, and those laid after it */
  const rounds: Round[] = [lay(c.currentTime + 0.05, o.from)], endOf = (r: Round) => r.t0 + r.plan.end * beat;
  const drop = (r: Round, t: number) => r.live.forEach(x => { try { x.stop(t); } catch { /* done */ } });
  let stood = 0, was = -1;
  const ahead = () => {
    if (over) return;
    while (rounds[1] && rounds[1].t0 < c.currentTime - AHEAD) rounds.shift();      // (a page in the background draws no frames)
    if (!o.again()) { rounds.slice(0, rounds[1] && rounds[1].t0 <= c.currentTime ? 2 : 1).forEach(feed); while (rounds.length > 1 && rounds[1].t0 > c.currentTime) drop(rounds.pop()!, 0); return; }      // (the loop let go: what was laid for it is taken back)
    for (let r = rounds[rounds.length - 1]; slots.length && endOf(r) < c.currentTime + AHEAD; r = rounds[rounds.length - 1]) rounds.push(lay(Math.max(endOf(r), c.currentTime + 0.02), 0));
    rounds.forEach(feed);
  };
  // (the clock standing still, the sound taken away by the system: over, not playing in silence)
  const timer = window.setInterval(() => { stood = c.currentTime === was ? stood + 1 : 0; was = c.currentTime; if (stood > 15) stopNow?.(); else ahead(); }, 200);
  const halt = () => { if (over) return; over = true; stopNow = null; cancelAnimationFrame(raf); clearInterval(timer); paint.port1.close(); const t = c.currentTime;
    bus.gain.setValueAtTime(1, t); bus.gain.linearRampToValueAtTime(0, t + 0.05); rounds.forEach(r => drop(r, t + 0.06)); };
  const frame = () => {
    if (over) return;
    ahead();
    // (until sound comes out, Chrome reports no delay at all: the first chord would be lit before it is heard)
    if (lag === null && c.outputLatency === 0 && c.currentTime < rounds[0].t0 + 0.2) { raf = requestAnimationFrame(frame); return; }
    // (the delay read smoothly: a device reports it in steps, and the marker would shake)
    const d = c.currentTime - heard(c); lag = lag === null || Math.abs(d - lag) > 0.08 ? d : lag + (d - lag) * 0.1;
    const now = c.currentTime - lag + 1 / 60;      // (drawn now, seen a frame later)
    while (rounds[1] && now >= rounds[1].t0) rounds.shift();
    const r = rounds[0], at = (now - r.t0) / beat;
    if (at >= r.plan.end && !rounds[1]) { halt(); o.done(true); return; }
    // (nothing is lit before its sound: from the first chord on, a frame is a sixtieth of a second, half of it on average already gone)
    const soon = now - 1 / 60 + cost + 1 / 120, s = rounds[1] && soon >= rounds[1].t0 ? rounds[1] : r, clip = (x: Round, t: number) => x.from + Math.max(0, Math.min((t - x.t0) / beat, x.plan.end - 1e-6));
    if (soon >= r.t0) { const from = performance.now(); if (o.tick(clip(r, now), clip(s, soon)) && !over) requestAnimationFrame(() => { drawnAt = from; paint.port2.postMessage(0); }); }
    raf = requestAnimationFrame(frame);
  };
  stopNow = () => { halt(); o.done(false); }; raf = requestAnimationFrame(frame);
  return halt;
}
