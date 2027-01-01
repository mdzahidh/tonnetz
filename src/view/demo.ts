// A song to try (F288): the chords of one that guitarists know, put in the Composer by a button. Fetched when it is pressed.
// The chords, the bass and the plan (a verse of 16 bars, a bridge of 8, twice) are as Alan Pollack's notes and Ethan Hein's
// analysis both have them (read 2026-12-30); the shapes are the usual ones, and the strumming is the app's own. No melody, no words.
import type { Opened } from './openFile';
import { readSong } from './song';

const VERSE = 'k.Am_Am.4.x02210_Am/G.4.3x2210_Am/F#.4.2x2210_F.4.133211_Am.4.x02210_G.4.320003_D.4.xx0232_E.4.022100_Am.4.x02210_Am/G.4.3x2210_Am/F#.4.2x2210_F.4.133211_Am.4.x02210_G.4.320003_C.4.x32010_E.4.022100';
const BRIDGE = 'k.A_s.D-dU-UdU_x2_A.4.x02220_C#m.4.x46654_F#m.4.244222_C#m.4.x46654_Bm.8.x24432_E.8.022100_end';
export const DEMO = `${VERSE}_${BRIDGE}`;
const NOTE = 'Press play. In the verse A and C stay on top while the bass walks down, A, G, F♯, F: follow it in the row under the chords. At bar 17 the bridge turns from A minor to A major, the same home with a brighter 3rd, and the map turns with it. The strumming is ours, not the record’s.';
export const demo: Opened = { name: 'While My Guitar Gently Weeps', key: null, parts: [{ name: 'by George Harrison, for the Beatles: verse and bridge', chords: 0,
  take: () => ({ slots: readSong(DEMO, 4), meter: 4, bpm: 115, shuffle: false, strum: 'usual', told: [], capo: 0, keyUp: 0, key: null, keys: null, stated: false, written: null, said: had => NOTE + (had ? ' Undo brings your earlier song back.' : '') }) }] };
