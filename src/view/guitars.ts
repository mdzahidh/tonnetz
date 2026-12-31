// The instrument's sound (F132): made in the browser, or one of three recorded guitars, which come with the app and are
// the nylon-string first (F181).
// One is loaded when it is wanted, never with the page: when the Composer opens, when it is chosen, or at the first Play
// (one chosen on an earlier visit, a moment after the page). Each is one file, its notes one after another
// (sounds.json: the MIDI number, where its slot begins, how long it is); the notes between are the nearest one, played a
// little faster or slower, three frets at most. How they were made: scripts/make_sounds.py.
import index from '../assets/sound/sounds.json';
import clean from '../assets/sound/clean.mp3';
import jazz from '../assets/sound/jazz.mp3';
import nylon from '../assets/sound/nylon.mp3';
import { H } from './svg';

export type Sound = 'synth' | 'nylon' | 'clean' | 'jazz';
export const SOUNDS: [Sound, string][] = [['nylon', 'Nylon guitar'], ['clean', 'Clean electric'], ['jazz', 'Jazz electric'], ['synth', 'Synth']];
const FILE = { nylon, clean, jazz }, STORE = 'tonnetz-sound', RATE = 44100;
/** a recorded note: its MIDI number, and where in the file it is struck and ends (s) */
export interface Struck { key: number; at: number; end: number }
export interface Guitar { buffer: AudioBuffer; notes: Struck[] }

let chosen: Sound = 'nylon', kept = false;
try { const s = localStorage.getItem(STORE); if (SOUNDS.some(([k]) => k === s)) { chosen = s as Sound; kept = true; } } catch { /* no storage */ }
const got = new Map<Sound, Guitar>(), coming = new Map<Sound, Promise<void>>(), failed = new Set<Sound>();

/** where each note is struck: the files' decoders put it up to a twentieth of a second late, each its own, so it is looked for */
export function struck(data: Float32Array, slots: number[][], rate = RATE): Struck[] {
  return slots.map(([key, at, long]) => {
    const a = Math.floor(at * rate), z = Math.min(data.length, a + Math.floor(Math.min(long, 0.4) * rate)); let top = 0, i = a;
    for (let k = a; k < z; k++) top = Math.max(top, Math.abs(data[k]));
    // (from the pluck itself, a moment before it is a quarter as loud as it gets: not from the finger on the string)
    while (i < z && Math.abs(data[i]) <= top * 0.25) i++;
    return { key, at: Math.max(0, i / rate - 0.004), end: at + long };
  });
}
export const nearest = (notes: Struck[], midi: number) => notes.reduce((a, n) => (Math.abs(n.key - midi) < Math.abs(a.key - midi) ? n : a));
/** what reads the files: a context that plays nothing (no sound is opened before the user starts one, DO-8), held on to while it reads */
let reader: OfflineAudioContext | null = null;
let tell = () => {};   // the picker on the page: says that one is on its way
function load(s: Sound): Promise<void> {
  if (s === 'synth' || got.has(s)) return Promise.resolve();
  if (!coming.has(s)) {
    failed.delete(s);
    coming.set(s, fetch(FILE[s]).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then(b => (reader ??= new OfflineAudioContext(1, 1, RATE)).decodeAudioData(b)).then(buffer => { got.set(s, { buffer, notes: struck(buffer.getChannelData(0), index[s], buffer.sampleRate) }); })
      .catch(() => { failed.add(s); }).finally(() => { coming.delete(s); }));
  }
  tell(); return coming.get(s)!;
}
/** the guitar to play on; null: the synth (chosen, or in place of one that could not be loaded) */
/** the sound chosen */
export const soundNow = () => chosen;
export const guitar = () => got.get(chosen) ?? null;
/** what to wait for before the first note; null when there is nothing to wait for */
export const arriving = (): Promise<void> | null => (chosen === 'synth' || got.has(chosen) || failed.has(chosen) ? null : load(chosen));

/** something is about to be played (the Composer is open): the sound chosen is fetched, so the first Play does not wait */
export const soonPlayed = () => { void arriving(); };
/** the same on a page that opens with something to play: once it is drawn, so the sound never holds the page up */
export const playedLater = () => addEventListener('load', () => setTimeout(soonPlayed, 1500));

/** the choice of sound, beside the neck: a ring turns while one is on its way */
export function soundPicker(): HTMLElement {
  const pick = H('select', { 'aria-label': 'Instrument sound' }, ...SOUNDS.map(([k, name]) => H('option', { value: k, ...(k === chosen ? { selected: '' } : {}) }, name))) as HTMLSelectElement;
  const state = H('span', { class: 'snd-state', role: 'status' }), el = H('label', { class: 'dsound', title: 'What the Composer and the progressions are played on' }, pick, state);
  const show = () => { const busy = coming.has(chosen); state.replaceChildren(...(busy ? [H('span', { class: 'spin' }), 'Loading'] : failed.has(chosen) ? ['Not loaded: the synth plays'] : [])); };
  const wait = () => { const p = coming.get(chosen); show(); if (p) void p.then(() => { if (el.isConnected) show(); }); };
  pick.addEventListener('change', () => { chosen = pick.value as Sound; failed.delete(chosen); try { localStorage.setItem(STORE, chosen); } catch { /* no storage */ } void load(chosen); wait(); });
  tell = wait; wait(); return el;
}
if (kept) playedLater();   // (chosen on an earlier visit)
