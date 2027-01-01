// The fingers a shape is held with: the user's own for that shape, where they set them (F229), else a usual fingering
// (voicings.ts). Kept in the browser, by the shape: the same shape has them wherever it is met. 5 is the thumb. No DOM.
import type { Frets } from '../models/grips';
import { fingersFor } from '../models/voicings';

export type Fingers = (number | null)[];
export const THUMB = 5, fingerName = (k: number) => (k === THUMB ? 'T' : String(k));
const KEY = 'tonnetz-fingers', own = new Map<string, Fingers>();
/** can a hand span it: a usual fingering, or at most six frets apart (a stretch only up the neck, and the player's to judge) */
export const inReach = (g: Frets) => { const f = g.filter((x): x is number => !!x); return !f.length || Math.max(...f) - Math.min(...f) <= 5 || !!fingersFor(g); };
/** as good as a fingering gets without judging the player: a finger on every fretted string and on nothing else, each finger at one
 *  fret, no open string under one laid across, the thumb only on the 6th string */
export function holds(g: Frets, f: Fingers): boolean {
  if (f.length !== 6 || !g.every((x, s) => (x ? !!f[s] : !f[s]))) return false;
  return f.every((k, s) => !k || (k !== THUMB || s === 0) && f.every((j, t) => j !== k || g[t] === g[s] && g.slice(Math.min(s, t), Math.max(s, t) + 1).every(x => x !== 0)));
}
try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Fingers>)) if (Array.isArray(v)) own.set(k, v); } catch { /* none kept */ }
export const ownFingers = (g: Frets): Fingers | null => { const f = own.get(g.join()); return f && holds(g, f) ? f : null; };
export const heldBy = (g: Frets): Fingers | null => ownFingers(g) ?? fingersFor(g);
export function keepFingers(g: Frets, f: Fingers | null) {
  if (f && holds(g, f) && f.join() !== fingersFor(g)?.join()) own.set(g.join(), [...f]); else own.delete(g.join());
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...own].slice(-300)))); } catch { /* no storage */ }
}
/** finger k put on string s: laid across, if it is on the same fret already with no open string between; else it leaves where it was, and
 *  what was there takes the finger this string had, unless that one is still busy elsewhere: then it has none yet */
export function putFinger(g: Frets, f: Fingers, s: number, k: number): Fingers {
  const out = [...f], was = f[s]; out[s] = k;
  f.forEach((j, t) => { if (j === k && t !== s && (g[t] !== g[s] || g.slice(Math.min(s, t), Math.max(s, t) + 1).some(x => x === 0) || k === THUMB)) out[t] = was !== k && !(was === THUMB && t) && !f.some((i, u) => i === was && u !== s) ? was : null; });
  return out;
}
