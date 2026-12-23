// What the play buttons of Parts III to V and the breakouts sound (docs/BOOK_FIGURES-III-V.md, "The sounds"): chords
// on the frets as guitarists grip them (each string's note from the grip, standard tuning, A4 = 440 Hz), a few pure
// ones, each step labeled for the strip drawn under its button. Pure: listen.ts plays these and the strip draws them.
// (No runtime import from listen.ts, which spreads these programs into its own: the string tone is made here too.)
import type { Step, Voice } from './listen';
import type { Listen35 } from './ids35';
import { BRIDGE, N, pluck } from './modes';
import { fretHz } from './tuning';
import { STRUM, chordOf, noteName } from './keyTheory';
import { sixthsOf, walkPair } from './figures/sixths';

/** a fretted pitch by its MIDI number (A4 = 69 = 440 Hz) */
export const midiHz = (m: number) => fretHz(m - 69);
/** the open strings, low E first (MIDI): E2 A2 D3 G3 B3 E4 */
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
/** a grip as a chart writes it ("x32010", "8-10-10-9-8-8") read into frets, low E first; null: not played */
export function gripFrets(g: string): (number | null)[] {
  const xs = g.includes('-') ? g.split('-') : [...g];
  if (xs.length !== 6) throw new Error(`a grip has six strings: ${g}`);
  return xs.map(x => (x === 'x' ? null : +x));
}
/** a grip's notes, low to high, as MIDI numbers */
export const gripMidi = (g: string) => gripFrets(g).flatMap((f, s) => (f === null ? [] : [OPEN_MIDI[s] + f]));
/** a grip's notes in hertz, low to high */
export const gripHz = (g: string) => gripMidi(g).map(midiHz);

const string = (f: number): Voice => ({ f, amps: pluck(BRIDGE, N) });
const plainTone = (f: number, a = 1): Voice => ({ f, amps: [a] });
const step = (dur: number, voices: Voice[], label: string, beat?: number): Step => ({ amps: Array(N).fill(0), dur, voices, label, ...(beat ? { beat } : {}) });
const hz = (f: number) => f.toFixed(2);
const notes = (fs: number[]) => fs.map(hz).join(' + ') + ' Hz';
/** a grip as one step: its strings sounding together */
/** a grip as the book prints it: frets past the 9th are written apart ("x x 10 9 12 12") */
const shown = (g: string) => g.split('-').join(' ');
const grip = (name: string, g: string, dur: number) => step(dur, gripHz(g).map(string), `${name} (${shown(g)}): ${notes(gripHz(g))}`);
/** a grip strummed low to high over STRUM seconds (Part II's strum), its lowest note named */
const strummed = (name: string, g: string, dur: number) => {
  const fs = gripHz(g), low = noteName(gripMidi(g)[0], chordOf(name).notes);
  return step(dur, fs.map((f, i) => ({ ...string(f), at: fs.length > 1 ? (i * STRUM) / (fs.length - 1) : 0 })), `${name} (${g}), ${low} lowest: ${notes(fs)}`);
};
/** a grip as one step, its lowest note named */
const gripLow = (name: string, g: string, dur: number) => ({ ...grip(name, g, dur), label: `${name} (${g}), ${noteName(gripMidi(g)[0], chordOf(name).notes)} lowest: ${notes(gripHz(g))}` });
const pause = (dur = 0.6): Step => ({ amps: Array(N).fill(0), dur, voices: [], label: '' });
/** MIDI by name, octave included: "C4" = 60, "G♯3" = 56 */
export function midiOf(n: string): number {
  const m = n.match(/^([A-G])([♯♭]?)(-?\d)$/);
  if (!m) throw new Error(`a note with its octave: ${n}`);
  return 12 * (+m[3] + 1) + [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(m[1])] + (m[2] === '♯' ? 1 : m[2] === '♭' ? -1 : 0);
}
const hzOf = (n: string) => midiHz(midiOf(n));

/** one pair of chords, 1.5 s each, as one step: the two held notes ring through, unstruck; one note moves */
function flipPair(held: string[], from: string, to: string, label: string): Step {
  return step(3, [...held.map(n => string(hzOf(n))), { ...string(hzOf(from)), until: 1.5 }, { ...string(hzOf(to)), at: 1.5 }],
    `${label}: ${from} ${hz(hzOf(from))} → ${to} ${hz(hzOf(to))} Hz; ${held.join(' and ')} held`);
}

/** the twelve 5ths on the frets from C4, each brought into the octave C4 to B4 */
export const CIRCLE = Array.from({ length: 13 }, (_, k) => 60 + ((7 * k) % 12));

export const PROGRAMS_35: Record<Listen35, () => Step[]> = {
  // (Breakout A's around-the-circle is Part II's, listenTwo.ts: drawn as the ring its spec asks for)
  // ---- Chapter 14: C as G3 C4 E4; to Cm the top note moves, to Am the bottom, to Em the middle
  'one-note-moves': () => {
    const P = flipPair(['G3', 'C4'], 'E4', 'E♭4', 'P, C to Cm'), R = flipPair(['C4', 'E4'], 'G3', 'A3', 'R, C to Am'), L = flipPair(['G3', 'E4'], 'C4', 'B3', 'L, C to Em');
    return [P, P, R, R, L, L];
  },
  // ---- Chapter 15
  'with-its-dominant': () => [grip('C', 'x32010', 1.5), grip('Dm', 'xx0231', 1.5), pause(), grip('C', 'x32010', 1.5), grip('A7', 'x02020', 1.5), grip('Dm', 'xx0231', 1.5)],
  'tritone-swap': () => [grip('Dm', 'xx0231', 1.5), grip('G7', '320001', 1.5), grip('C', 'x32010', 1.5), pause(),
    grip('Dm', 'xx0231', 1.5), grip('D♭7', 'x4342x', 1.5), grip('C', 'x32010', 1.5)],
  'key-change': () => [...[['C', 'x32010'], ['Am', 'x02210'], ['D7', 'xx0212'], ['G', '320003']].map(([n, g]) => grip(n, g, 1.4)), pause(),
    ...[['G', '320003'], ['Am', 'x02210'], ['G7', '320001'], ['C', 'x32010']].map(([n, g]) => grip(n, g, 1.4))],
  // ---- The tritone (ch24): B and F close onto C and E, or open onto B♭ and G♭; one °7, four chords
  'two-ways-out': () => { const pair = (a: string, b: string) => step(1.3, [string(hzOf(a)), string(hzOf(b))], `${a} ${hz(hzOf(a))} + ${b} ${hz(hzOf(b))} Hz`);
    return [pair('B3', 'F4'), pair('C4', 'E4'), pause(), pair('B3', 'F4'), pair('B♭3', 'G♭4')]; },
  'four-doors': () => [['C', 'x32010'], ['E♭', 'x68886'], ['G♭', '244322'], ['A', 'x02220']].flatMap(([n, g], i) => [...(i ? [pause(0.4)] : []), grip('B°7', 'x2313x', 1.2), grip(n, g, 1.4)]),
  // ---- Chapter 16
  'borrowed-loop': () => {
    const once = [grip('C', '8-10-10-9-8-8', 1.5), grip('A♭', '466544', 1.5), grip('B♭', '688766', 1.5), grip('C', '8-10-10-9-8-8', 1.5)];
    return [...once, ...once];
  },
  'borrowed-ending': () => [grip('F', '133211', 2), grip('C', 'x32010', 2), pause(), grip('Fm', '133111', 2), grip('C', 'x32010', 2)],
  // ---- Chapter 17: single notes in the C box, 0.4 s each, the last 1.2 s
  'phrase-home': () => {
    const run = (ns: string[]) => ns.map((n, i) => step(i === ns.length - 1 ? 1.2 : 0.4, [string(hzOf(n))], `${n.replace(/\d/, '')}, ${hz(hzOf(n))} Hz`));
    return [...run(['E4', 'F4', 'G4', 'G4', 'E4', 'D4', 'C4']), pause(0.8), ...run(['E4', 'F4', 'G4', 'G4', 'E4', 'C4', 'D4'])];
  },
  // ---- Chapter 18
  'three-forms': () => {
    const forms: [string, string[]][] = [['0 1 0', ['G3', 'C4', 'E4']], ['5 5 3', ['C4', 'E4', 'G4']], ['9 8 8', ['E4', 'G4', 'C5']]];
    const one = (bass: boolean) => forms.map(([f, ns]) => step(1.5, [...(bass ? ['C3'] : []), ...ns].map(n => string(hzOf(n))),
      `${f}: ${ns.join(' ').replace(/\d/g, '')}${bass ? ', over C3' : ''}, ${notes([...(bass ? ['C3'] : []), ...ns].map(hzOf))}`));
    return [...one(false), pause(), ...one(true)];
  },
  // the open C with each of its notes lowest: only the bass changes
  'bass-takes-turns': () => [strummed('C', 'x32010', 2.5), strummed('C/E', '032010', 2.5), strummed('C/G', '332010', 2.5)],
  'inversion-endings': () => (['x32010', '032010', '332010'] as const).flatMap((g, i) => [...(i ? [pause(0.8)] : []),
    strummed('G7', '320001', 1.5), strummed(['C', 'C/E', 'C/G'][i], g, 2.5)]),
  // the key of C in 6ths on strings 3 and 1, up and back down: 0.6 s a pair, the last 1.2 s
  'sixths-walk': () => {
    const ps = sixthsOf('C'), n = ps.length;
    return Array.from({ length: 2 * n - 1 }, (_, i) => { const q = ps[walkPair(i, n)];
      return step(i === 2 * n - 2 ? 1.2 : 0.6, q.midi.map(m => string(midiHz(m))), `${q.frets.join(' ')}: ${q.names.join(' ')}, ${notes(q.midi.map(midiHz))}`); });
  },
  // the bass stepping down C B A under C, G/B, Am; then jumping, with G's root lowest
  'bass-walks-down': () => [gripLow('C', 'x32010', 1.5), gripLow('G/B', 'x20003', 1.5), gripLow('Am', 'x02210', 1.5), pause(),
    gripLow('C', 'x32010', 1.5), gripLow('G', '320003', 1.5), gripLow('Am', 'x02210', 1.5)],
  // E minor, then C over E: both B's go up a fret to C; then the same on the top three strings (9 8 7, 9 8 8)
  'em-then-c-over-e': () => {
    const top = (f: string, name: string, ns: string[]) => step(2, ns.map(n => string(hzOf(n))), `${name}, ${f}: ${ns.join(' ').replace(/\d/g, '')}, ${notes(ns.map(hzOf))}`);
    return [strummed('Em', '022000', 2.5), strummed('C/E', '032010', 2.5), pause(), top('9 8 7', 'Em', ['E4', 'G4', 'B4']), top('9 8 8', 'C/E', ['E4', 'G4', 'C5'])];
  },
  'sus-dominant': () => [grip('F/G', '3x321x', 2), grip('C', 'x32010', 2), pause(), grip('F/G', '3x321x', 2), grip('G7', '3x343x', 2), grip('C', 'x32010', 2)],
  // ---- Chapter 19
  // (on the top four strings, around the 10th fret: only the top string's note changes, E5, D5, F5)
  'clear-or-rub': () => [grip('Cmaj7', 'x-x-10-9-12-12', 2.5), grip('Cmaj7 with D', 'x-x-10-9-12-10', 2.5), grip('Cmaj7 with F', 'x-x-10-9-12-13', 2.5)],
  // ---- Chapter 20: A7 as harmonics 4, 5, 6, 7 of 55 Hz, then at its frets
  'seventh-pure-fret': () => {
    const pure = [4, 5, 6, 7].map(k => 55 * k), fret = ['A3', 'C♯4', 'E4', 'G4'].map(hzOf);
    return [step(4, pure.map(string), `pure, harmonics 4, 5, 6, 7 of 55 Hz: ${notes(pure)}`), step(4, fret.map(string), `on the frets: ${notes(fret)}`)];
  },
  'seven-and-its-fret': () => {
    const h7 = 7 * 110, g5 = hzOf('G5');
    return [step(2, [plainTone(h7)], `harmonic 7 of the A string: ${hz(h7)} Hz`), step(2, [string(g5)], `the fretted G: ${hz(g5)} Hz`),
      step(3, [plainTone(h7), string(g5)], `both: ${hz(g5 - h7)} beats a second`, g5 - h7)];
  },
  // ---- Chapter 21: C over A7, at its fret, then curled up a quarter tone (50¢, half way to C♯) and held
  curl: () => {
    const c5 = hzOf('C5'), up = c5 * 2 ** (50 / 1200);
    return [step(6, [...gripHz('x02020').map(string), { ...string(c5), to: up, bend: { at: 2.5, dur: 1 } }],
      `A7 (x02020) held; over it C5 at its fret, ${hz(c5)} Hz, then curled up 50¢, about half way to C♯: ${hz(up)} Hz`)];
  },
  // ---- Chapter 22: the form in guide tones alone, the root a quiet plain tone under them
  'guide-tones-alone': () => {
    const bar: Record<string, [string, string, string]> = { A7: ['G3', 'C♯4', 'A2'], D7: ['F♯3', 'C4', 'D3'], E7: ['G♯3', 'D4', 'E2'] };
    const form = ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7', 'A7'];
    return form.map((c, i) => { const [a, b, r] = bar[c];
      return step(1.2, [string(hzOf(a)), string(hzOf(b)), plainTone(hzOf(r), 0.6)], `${i < 12 ? `bar ${i + 1}` : 'and home'}, ${c}: ${a.replace(/\d/, '')} + ${b.replace(/\d/, '')}, ${notes([hzOf(a), hzOf(b)])} over ${r.replace(/\d/, '')}`); });
  },
  'same-shape-two-basses': () => {
    const two = ['G♯3', 'D4'], a7 = ['A2', 'G3', 'C♯4'];
    const over = (b: string, name: string) => step(2, [b, ...two].map(n => string(hzOf(n))), `${name}: G♯ + D over ${b.replace(/\d/, '')}, ${notes([b, ...two].map(hzOf))}`);
    const home = () => step(2, a7.map(n => string(hzOf(n))), `A7: ${notes(a7.map(hzOf))}`);
    return [over('E2', 'E7'), home(), pause(), over('B♭2', 'B♭7'), home()];
  },
};
