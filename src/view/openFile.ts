// A file from another program opened in the Composer (F272, COMP-10): read in the browser, sent nowhere. Loaded when the user opens one.
import { mod } from '../core/cd';
import { tonicName } from '../models/scales';
import { chordCount, songFrom, type Sheet, type Taken } from './sheet';
import { keysOf, type Stretch } from './songKeys';
import { pcOf } from '../models/note';
import { sheetOfXml, textOf, unpack } from './sheetXml';

export interface Opened { name: string; key: Sheet['key']; /** the parts that give chords, the one with most first */ parts: { name: string; chords: number; take: () => Taken & { /** the key the file says, by the shapes: over a capo a song that sounds in A is played in G (F314) */ key: Sheet['key']; /** the keys it is in, as the file writes them (`stated`) or else read from its chords; null: none stands out (F286) */ keys: Stretch[] | null; stated: boolean; /** the note on it, for the reader; `had`: a song stood there before */ said: (had: boolean) => string } }[] }
const CANNOT = 'It opens Guitar Pro files (3 to 8) and MusicXML.';
/** what is wrong, for the user */
export class Unread extends Error { name = 'Unread'; }
const noteOn = (t: Taken, had: boolean) => [t.strum ? 'Its chords and strumming are here, not its melody' : 'Its chords are here, not its melody; it has no strumming, so yours plays it', ...t.told, ...(had ? ['Undo brings your earlier song back'] : [])].map(x => `${x[0].toUpperCase()}${x.slice(1)}.`).join(' ');
/** (not every program writes what sounds: where the chords themselves rest on the key as it is written, it is that one) */
function byShapes(k: Sheet['key'], up: number, keys: Stretch[] | null): Sheet['key'] { if (!k || !up || keys?.length === 1 && keys[0].key === k.tonic + k.kind) return k; return { tonic: tonicName(mod(pcOf(k.tonic) - up, 12), k.kind), kind: k.kind }; }
/** the keys a file's signatures go through, by the shapes too; a signature that stands for a major key and its relative minor alike is the minor where the chords rest there */
function statedKeys(t: Taken): Stretch[] | null {
  if (!t.written) return null; const own = t.written.map(r => { const k = keysOf(t.slots.slice(r.from, r.to + 1)); return k?.length === 1 ? k[0].key : ''; }), up = t.written.every((r, i) => r.key === own[i]) ? 0 : t.keyUp;
  return t.written.map((r, i) => { const minor = r.key.endsWith('m'), pc = mod(pcOf(r.key.replace(/m$/, '')) - up, 12), rel = !minor && own[i].endsWith('m') && pcOf(own[i].slice(0, -1)) === mod(pc - 3, 12); return { ...r, key: rel ? own[i] : up ? tonicName(pc, minor ? 'm' : '') + (minor ? 'm' : '') : r.key }; });
}
export async function openFile(file: { name: string; size?: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<Opened> {
  if (file.size! > 6e7) throw new Unread(`${file.name} is too large to be a song.`);
  const b = new Uint8Array(await file.arrayBuffer()), ext = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase() ?? ''; let sheet: Sheet;
  try {
    if (/^(gp|gp3|gp4|gp5|gpx)$/.test(ext)) sheet = (await import('./sheetGp')).sheetOfGp(b);
    else if (/^(musicxml|xml|mxl)$/.test(ext)) { const packed = b[0] === 0x50 && b[1] === 0x4b, xml = packed ? await unpack(b) : textOf(b); sheet = sheetOfXml(xml ?? ''); }
    else throw new Unread(`${file.name} is not a file the Composer reads. ${CANNOT}`);
  } catch (e) { throw e instanceof Unread ? e : new Unread(`${file.name} could not be read. ${CANNOT}`); }
  // (one part at a time, the one with most chords first, F299)
  const parts = sheet.parts.map((p, i) => ({ name: p.name, chords: chordCount(sheet, i), take: () => { const t = songFrom(sheet, i), stated = statedKeys(t), keys = stated ?? keysOf(t.slots); return { ...t, keys, stated: !!stated, key: byShapes(sheet.key, t.keyUp, keys), said: (had: boolean) => noteOn(t, had) }; } })).filter(p => p.chords).sort((x, y) => y.chords - x.chords);
  if (!parts.length) throw new Unread(`No chords in ${file.name}: it names none, and strums none.`);
  return { name: sheet.title || file.name.replace(/\.[^.]+$/, ''), key: sheet.key, parts };
}
