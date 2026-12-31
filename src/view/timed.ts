// What the Composer plays: a song's slots in the order they sound, each with its notes, its time and the way it is struck. Pure.
// The Composer plays it (play.ts) and a MIDI file holds it (midi.ts), so a file sounds as the app does.
import type { Timed } from './play';
import { heardAs, holdsOn, isTriad, slidBy, swungSlots, type Pass, type Slot } from './song';
import { patternOf, strumOf, swings } from './strum';

/** how a song is played: its meter (a passage may have its own, F296), its strum (a passage may have its own), triads strummed (`flat`) or a note at a time, straight or a shuffle */
export interface Feel { meter: number; strum: string; flat: boolean; shuffle: boolean }
/** a triad a note at a time: not where it was given a strum itself */
export const oneByOne = (s: Slot, f: Feel) => isTriad(s) && !f.flat && !s.strum;
/** how one chord of it is struck */
export const soundOf = (s: Slot, f: Feel) => { const p = patternOf(s.strum ?? f.strum); return { broken: oneByOne(s, f), strum: strumOf(p, f.shuffle), exact: !!p.own, shuffle: f.shuffle && swings(p) === 'eighths' }; };
/** where a feel puts the slots in time: where its shuffle moves the eighths, those that come in on the "and" with them */
export const laidOut = (slots: Slot[], f: Feel) => (f.shuffle ? swungSlots(slots, f.strum) : slots);
/** `order`: the passes to play, of these slots laid out */
export function timed(slots: Slot[], order: Pass[], f: Feel): Timed[] {
  const how = slots.map(s => soundOf(s, f)), late = laidOut(slots, f), sounds = slots.map(heardAs);
  // (slid into only from the chord it stands after: the second time round a repeat it is struck; so where its shape is no longer one to slide to)
  return order.map((p, k) => { const s = slots[p.i], slid = !!s.slid && order[k - 1]?.i === p.i - 1 && !!slidBy(slots, p.i) && !how[p.i].broken && !how[p.i - 1].broken; return { notes: sounds[p.i], beats: late[p.i].beats, start: p.start, written: s.beats, ...how[p.i], ...(holdsOn(slots, p.i) ? order[k - 1]?.i === p.i - 1 ? { held: true } : { strum: null } : {}), ...(s.slid ? { slid, exact: how[p.i].exact && slid } : {}) }; });
}
