// The way out to the speakers, for the app (play.ts) and the book (sound.ts), made on the first click that asks for sound
// (DO-8). The system can take it away: a call, a computer that slept, headphones changed. Safari then calls it
// "interrupted", or says it runs while its clock stands still, and a page that keeps it is silent until it is loaded
// again (F275). So each click wakes it, and one that stood still, or lay unused for a minute, is replaced.
const IDLE = 60000, SOON = 500;
/** `build` connects what each new one needs. Call what comes back inside the click handler: Safari starts sound only there */
export function audioOut(build: (c: AudioContext) => void): () => AudioContext | null {
  let c: AudioContext | null = null, was = 0, at = 0;
  return () => {
    const now = Date.now(), since = now - at;
    // (closed a moment later: what is being stopped fades out first)
    if (c && (since > IDLE || (since > SOON && c.currentTime === was))) { const old = c; c = null; setTimeout(() => void old.close(), 300); }
    if (!c) {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }, A = w.AudioContext ?? w.webkitAudioContext;
      if (!A) return null;
      // (an iPhone's or iPad's silent switch mutes a page's sound unless it says that it plays, as a music app does)
      const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback';
      build(c = new A());
    }
    if (c.state !== 'running') void c.resume();
    was = c.currentTime; at = now;
    return c;
  };
}
