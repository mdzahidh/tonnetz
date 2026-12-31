// DO-31: the way out to the speakers comes back after the system has taken it away (F275).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { audioOut } from '../src/view/audioOut';

class Ctx { currentTime = 0; state = 'running'; woken = 0; closed = false;
  constructor() { made.push(this); }
  resume() { this.woken++; this.state = 'running'; return Promise.resolve(); }
  close() { this.closed = true; return Promise.resolve(); } }
let made: Ctx[] = [], session: { type: string };
/** time goes by, and the sound's clock with it, or not */
const pass = (ms: number, runs = true) => { vi.advanceTimersByTime(ms); if (runs) made.at(-1)!.currentTime += ms / 1000; };
beforeEach(() => { vi.useFakeTimers(); made = []; session = { type: 'auto' }; vi.stubGlobal('window', { AudioContext: Ctx }); vi.stubGlobal('navigator', { audioSession: session, maxTouchPoints: 5 }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('the way out to the speakers (F275)', () => {
  it('is made at the first call, not before, and kept while its clock runs', () => {
    const build = vi.fn(), out = audioOut(build); expect(made.length).toBe(0); expect(session.type).toBe('auto');
    const a = out(); pass(5000); expect(out()).toBe(a); pass(100, false); expect(out()).toBe(a);      // (two quick clicks)
    expect(build).toHaveBeenCalledTimes(1);
  });
  it('is woken when suspended, and when Safari says interrupted', () => {
    const out = audioOut(() => {}); out();
    for (const s of ['suspended', 'interrupted']) { pass(1000); made[0].state = s; out(); expect(made[0].state).toBe('running'); }
    expect(made.length).toBe(1); expect(made[0].woken).toBe(2);
  });
  it('is replaced, and what hangs on it built again, when its clock stopped some time after the last click, or it lay unused for a minute', () => {
    const build = vi.fn(), out = audioOut(build), a = out(); pass(5000); pass(20000, false); const b = out(); expect(b).not.toBe(a);
    expect(made[0].closed).toBe(false); pass(400); expect(made[0].closed).toBe(true);
    pass(61000); expect(out()).not.toBe(b); expect(build).toHaveBeenCalledTimes(3);
  });
  it('says that it plays, so that a silent switch does not mute it; no sound in the browser: null', () => {
    vi.stubGlobal('navigator', { audioSession: session, maxTouchPoints: 0 }); audioOut(() => {})(); expect(session.type, 'on a Mac').toBe('auto');
    vi.stubGlobal('navigator', { audioSession: session, maxTouchPoints: 5 }); audioOut(() => {})(); expect(session.type).toBe('playback');
    vi.stubGlobal('window', { AudioContext: class { constructor() { throw new Error('too many'); } } }); expect(audioOut(() => {})()).toBeNull();
    vi.stubGlobal('window', {}); expect(audioOut(() => {})()).toBeNull();
  });
});
