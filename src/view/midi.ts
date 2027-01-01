// A song of the Composer as a standard MIDI file (F122): as it sounds, repeats played out, each note as long as its string rings, a
// shuffle long and short; with the tempo, the meter, the key and each chord's name where it comes in. Pure: gives the bytes.
import { schedule } from './play';
import { ascii, keysIn, overCapo, scoreOf, signature, UNIT, type Song4 } from './score';
import { barsOf, passes } from './song';
import { laidOut, timed } from './timed';

const PPQ = 480;
/** the General MIDI guitar nearest the sound chosen */
export const PROGRAM: Record<string, number> = { nylon: 24, clean: 27, jazz: 26, synth: 24 };
const vlq = (n: number): number[] => { const out = [n & 127]; while (n >>= 7) out.unshift(n & 127 | 128); return out; };
const text = (kind: number, s: string) => { const b = [...ascii(s)].map(c => c.charCodeAt(0)); return [0xff, kind, ...vlq(b.length), ...b]; };
type Event = [tick: number, order: number, bytes: number[]];
function track(events: Event[]): number[] {
  let t = 0; const body = events.map((e, i) => [e, i] as const).sort(([a, i], [b, j]) => a[0] - b[0] || a[1] - b[1] || i - j).flatMap(([[at, , bytes]]) => { const d = at - t; t = at; return [...vlq(d), ...bytes]; });
  return [0x4d, 0x54, 0x72, 0x6b, ...[24, 16, 8, 0].map(s => body.length >> s & 255), ...body];
}
export function midiOf(song: Song4): Uint8Array {
  const { slots, feel, bpm, title, sound } = song, { up, key, name } = overCapo(song), order = passes(laidOut(slots, feel)), plan = timed(slots, order, feel), { notes, end } = schedule(plan, 0, barsOf(slots, feel.meter)), tick = (b: number) => Math.round(b * PPQ), us = Math.round(6e7 / bpm), sign = (k: typeof key) => [0xff, 0x59, 2, signature(k) & 255, k.kind && !k.mode ? 1 : 0];
  const lead: Event[] = [[0, 0, text(3, title)], [0, 0, [0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255]]];
  // (the bars as they are played: a repeat's again each time round, and the count written wherever it changes)
  const bars = scoreOf(song), keys = keysIn(song, bars), played: typeof bars = []; for (let i = 0, a = 0; i < bars.length; i++) { if (bars[i].open) a = i; played.push(bars[i]); for (let n = 1; n < bars[i].times; n++) played.push(...bars.slice(a, i + 1)); }
  // (and the key wherever it changes, as it sounds over the capo)
  let t = 0, time = '', signed = ''; for (const b of played) { const k = overCapo({ ...song, key: keys[bars.indexOf(b)] }).key, now = `${k.tonic}${k.kind}${k.mode ?? ''}`; if (now !== signed) { lead.push([tick(t), 0, sign(k)]); signed = now; } if (String(b.time) !== time) { lead.push([tick(t), 0, [0xff, 0x58, 4, b.time[0], b.time[1] === 8 ? 3 : 2, 24, 8]]); time = String(b.time); } t += b.len / UNIT; }
  let at = 0; plan.forEach((p, i) => { const n = slots[order[i].i].name; if (n) lead.push([tick(at), 1, text(6, name(n))]); at += p.beats; });
  const guitar: Event[] = [[0, 0, text(3, 'Guitar')], [0, 0, [0xc0, PROGRAM[sound] ?? 24]]];
  // a pitch struck on two strings at once is one note here, and one struck again is let go first
  const by = new Map<number, [number, number, number][]>(); // (a string slid to another fret: a softer note there, begun as the first ends)
  const each = notes.flatMap(x => x.ms.flatMap((m, k) => { const z = x.dead ? 1 / 16 : x.rings?.[k] ?? x.beats, at = [[0, 0], ...(x.bends?.[k] ?? [])].filter(b => b[0] < z); return at.map(([a, to], j) => ({ m: m + to + up, a: tick(x.at + a), z: tick(x.at + (at[j + 1]?.[0] ?? z)), v: Math.round((40 + 60 * (x.loud ?? 1)) * (x.dead ? 0.5 : j ? 0.7 : 1)) })); })).sort((p, q) => p.a - q.a);
  for (const { m, a, z, v } of each) { const l = by.get(m) ?? []; by.set(m, l); const was = l[l.length - 1]; if (was && was[0] === a) was[1] = Math.max(was[1], z); else { if (was && was[1] > a) was[1] = a; l.push([a, z, v]); } }
  for (const [m, l] of by) for (const [a, z, v] of l) guitar.push([a, 2, [0x90, m, v]], [z, 1, [0x80, m, 0]]);
  for (const x of [lead, guitar]) x.push([tick(end), 3, [0xff, 0x2f, 0]]);
  return Uint8Array.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 2, PPQ >> 8, PPQ & 255, ...track(lead), ...track(guitar)]);
}
