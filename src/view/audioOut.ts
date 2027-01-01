// The way out to the speakers, for the app (play.ts) and the book (sound.ts), made on the first click that asks for sound
// (DO-8). The system can take it away: a call, a computer that slept, headphones changed. Safari then calls it
// "interrupted", or says it runs while its clock stands still, and a page that keeps it is silent until it is loaded
// again (F275). So each click wakes it, and one whose clock fell behind the time gone by since the last, or ran ahead of it, or that lay unused for a
// minute, is replaced.
const IDLE = 60000, BEHIND = 1000, AHEAD = 120;
/** how far a sound's clock has run ahead of the time gone by, in seconds. Sound leaves the speakers in its own time, so what the clock has counted beyond that is made and not
 *  yet heard: a delay the browser does not report (Safari on a Mac: heard a beat, and more than a bar, late while it reported some milliseconds; F281, F353). A clock that stood
 *  still for a while only starts again from there. Under a twentieth of a second it is the clock's own steps */
export function runAhead(): (clock: number, now: number) => number { let low = Infinity; return (clock, now) => { const d = clock - now; low = Math.min(low, d); return d - low > 0.05 ? d - low : 0; }; }
/** `build` connects what each new one needs. Call what comes back inside the click handler: Safari starts sound only there */
export function audioOut(build: (c: AudioContext) => void): () => AudioContext | null {
  let c: AudioContext | null = null, was = 0, at = 0;
  return () => {
    const now = Date.now(), since = now - at;
    // (closed a moment later: what is being stopped fades out first)
    if (c && (since > IDLE || since - (c.currentTime - was) * 1000 > BEHIND || (c.currentTime - was) * 1000 - since > AHEAD)) { const old = c; c = null; setTimeout(() => void old.close(), 300); }
    if (!c) {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }, A = w.AudioContext ?? w.webkitAudioContext;
      if (!A) return null;
      // (an iPhone's or iPad's silent switch mutes a page's sound unless it says that it plays, as a music app does)
      const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s && navigator.maxTouchPoints > 1) s.type = 'playback';
      try { c = new A(); } catch { return null; }
      build(c);
    }
    if (c.state !== 'running') void c.resume();
    was = c.currentTime; at = now;
    return c;
  };
}
