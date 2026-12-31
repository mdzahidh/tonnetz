// A file from another program opened in the Composer (F272, COMP-10): read in the browser, sent nowhere. Loaded when the user opens one.
import { chordCount, songFrom, type Sheet, type Taken } from './sheet';
import { keysOf, type Stretch } from './songKeys';
import { sheetOfXml, textOf, unpack } from './sheetXml';

export interface Opened { name: string; key: Sheet['key']; /** the parts that give chords, the one with most first */ parts: { name: string; chords: number; take: () => Taken & { /** the keys it is in, read from its chords; null: none stands out (F286) */ keys: Stretch[] | null; /** the note on it, for the reader. `read`: its key is the app's reading, `many`: of more than one; `had`: a song stood there before */ said: (read: boolean, many: boolean, had: boolean) => string } }[] }
const CANNOT = 'It opens Guitar Pro files (3 to 8) and MusicXML.';
/** what is wrong, for the user */
export class Unread extends Error { name = 'Unread'; }
const noteOn = (t: Taken, read: boolean, many: boolean, had: boolean) =>
  `The chords, their lengths and repeats, ${t.strum ? 'the shapes where it has them, and its strumming; not its melody' : 'and the shapes where it has them; not its melody. It has no strumming to take, so yours plays it'}.${read ? ` Its key${many ? 's are' : ' is'} read from its chords, which can be heard another way.` : ''}${t.told.length ? ` Not as in the file: ${t.told.join('; ')}.` : ''}${had ? ' Your earlier song is kept: Undo brings it back, or the More menu on a later visit.' : ''}`;
export async function openFile(file: { name: string; size?: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<Opened> {
  if (file.size! > 6e7) throw new Unread(`${file.name} is too large to be a song.`);
  const b = new Uint8Array(await file.arrayBuffer()), ext = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase() ?? ''; let sheet: Sheet;
  try {
    if (/^(gp|gp3|gp4|gp5|gpx)$/.test(ext)) sheet = (await import('./sheetGp')).sheetOfGp(b);
    else if (/^(musicxml|xml|mxl)$/.test(ext)) { const packed = b[0] === 0x50 && b[1] === 0x4b, xml = packed ? await unpack(b) : textOf(b); sheet = sheetOfXml(xml ?? ''); }
    else throw new Unread(`${file.name} is not a file the Composer reads. ${CANNOT}`);
  } catch (e) { throw e instanceof Unread ? e : new Unread(`${file.name} could not be read. ${CANNOT}`); }
  const parts = sheet.parts.map((p, i) => ({ name: p.name, chords: chordCount(sheet, i), take: () => { const t = songFrom(sheet, i); return { ...t, keys: keysOf(t.slots), said: (read: boolean, many: boolean, had: boolean) => noteOn(t, read, many, had) }; } })).filter(p => p.chords).sort((x, y) => y.chords - x.chords);
  if (!parts.length) throw new Unread(`No chords in ${file.name}: it names none, and strums none.`);
  return { name: sheet.title || file.name.replace(/\.[^.]+$/, ''), key: sheet.key, parts };
}
