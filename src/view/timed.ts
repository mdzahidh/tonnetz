// What the Composer plays: a song's slots in the order they sound, each with its notes, its time and the way it is struck. Pure.
// The Composer plays it (play.ts) and a MIDI file holds it (midi.ts), so a file sounds as the app does.
import type { Timed } from './play';
import { gripOf, isTriad, pitches, swungSlots, type Pass, type Slot } from './song';
import { patternOf, strokes, swings } from './strum';

/** how a song is played: its meter, its strum, triads strummed (`flat`) or a note at a time, straight or a shuffle */
export interface Feel { meter: number; strum: string; flat: boolean; shuffle: boolean }
/** how one chord of it is struck */
export const soundOf = (s: Slot, f: Feel) => { const p = patternOf(f.strum); return { broken: isTriad(s) && !f.flat, strum: strokes(p, f.meter, f.shuffle), shuffle: f.shuffle && swings(p, f.meter) === 'eighths' }; };
/** where a feel puts the slots in time: where its shuffle moves the eighths, those that come in on the "and" with them */
export const laidOut = (slots: Slot[], f: Feel) => (f.shuffle && swings(patternOf(f.strum), f.meter) === 'eighths' ? swungSlots(slots) : slots);
/** `order`: the passes to play, of these slots laid out */
export function timed(slots: Slot[], order: Pass[], f: Feel): Timed[] {
  const how = slots.map(s => soundOf(s, f)), late = laidOut(slots, f), sounds = slots.map(s => { const g = gripOf(s); return g && pitches(g); });
  return order.map(p => ({ notes: sounds[p.i], beats: late[p.i].beats, start: p.start, written: slots[p.i].beats, ...how[p.i] }));
}
