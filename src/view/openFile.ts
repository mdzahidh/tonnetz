// A file from another program opened in the Composer (F272, COMP-10): read in the browser, sent nowhere. Loaded when the user opens one.
import { chordCount, filled, songFrom, type Sheet, type Taken } from './sheet';
import { keysOf, type Stretch } from './songKeys';
import { sheetOfXml, textOf, unpack } from './sheetXml';

export interface Opened { name: string; key: Sheet['key']; /** the parts that give chords, the one with most first */ parts: { name: string; chords: number; take: () => Taken & { /** the keys it is in, read from its chords; null: none stands out (F286) */ keys: Stretch[] | null; /** the note on it, for the reader. `read`: its key is the app's reading, `many`: of more than one; `had`: a song stood there before */ said: (read: boolean, many: boolean, had: boolean) => string } }[] }
const CANNOT = 'It opens Guitar Pro files (3 to 8) and MusicXML.';
/** what is wrong, for the user */
export class Unread extends Error { name = 'Unread'; }
/** bars as they are said: 85 to 97, 101 */
const barsSaid = (ks: number[]) => { const runs: [number, number][] = []; for (const k of ks) { const l = runs[runs.length - 1]; if (l && l[1] === k - 1) l[1] = k; else runs.push([k, k]); } return runs.length > 4 ? `in ${ks.length} bars` : `in bar${ks.length > 1 ? 's' : ''} ${runs.map(([a, z]) => (a === z ? `${a + 1}` : z === a + 1 ? `${a + 1} and ${z + 1}` : `${a + 1} to ${z + 1}`)).join(', ')}`; };
const noteOn = (t: Taken, read: boolean, many: boolean, had: boolean, from = '') =>
  `The chords, their lengths and repeats, ${t.strum ? 'the shapes where it has them, and its strumming; not its melody' : 'and the shapes where it has them; not its melody. It has no strumming to take, so yours plays it'}.${from}${read ? ` Its key${many ? 's are' : ' is'} read from its chords, which can be heard another way.` : ''}${t.told.length ? ` Not as in the file: ${t.told.join('; ')}.` : ''}${had ? ' Your earlier song is kept: Undo brings it back, or the More menu on a later visit.' : ''}`;
export async function openFile(file: { name: string; size?: number; arrayBuffer(): Promise<ArrayBuffer> }): Promise<Opened> {
  if (file.size! > 6e7) throw new Unread(`${file.name} is too large to be a song.`);
  const b = new Uint8Array(await file.arrayBuffer()), ext = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase() ?? ''; let sheet: Sheet;
  try {
    if (/^(gp|gp3|gp4|gp5|gpx)$/.test(ext)) sheet = (await import('./sheetGp')).sheetOfGp(b);
    else if (/^(musicxml|xml|mxl)$/.test(ext)) { const packed = b[0] === 0x50 && b[1] === 0x4b, xml = packed ? await unpack(b) : textOf(b); sheet = sheetOfXml(xml ?? ''); }
    else throw new Unread(`${file.name} is not a file the Composer reads. ${CANNOT}`);
  } catch (e) { throw e instanceof Unread ? e : new Unread(`${file.name} could not be read. ${CANNOT}`); }
  // (where the part with most chords rests and another plays them, both together come first)
  const by = sheet.parts.map((_, i) => ({ i, n: chordCount(sheet, i) })).filter(x => x.n).sort((x, y) => y.n - x.n), fill = by.slice(1).flatMap(x => { const f = filled(sheet, by[0].i, x.i); return f ? [{ ...f, i: x.i }] : []; }).sort((x, y) => y.bars.length - x.bars.length)[0];
  const from = fill ? ` Where ${sheet.parts[by[0].i].name} rests, the chords are those of ${sheet.parts[fill.i].name}: ${barsSaid(fill.bars)}.` : ''; if (fill) sheet = { ...sheet, parts: [...sheet.parts, fill.part] };
  const parts = sheet.parts.map((p, i) => ({ name: p.name, chords: chordCount(sheet, i), take: () => { const t = songFrom(sheet, i); return { ...t, keys: keysOf(t.slots), said: (read: boolean, many: boolean, had: boolean) => noteOn(t, read, many, had, fill && i === sheet.parts.length - 1 ? from : '') }; } })).filter(p => p.chords).sort((x, y) => y.chords - x.chords);
  if (!parts.length) throw new Unread(`No chords in ${file.name}: it names none, and strums none.`);
  return { name: sheet.title || file.name.replace(/\.[^.]+$/, ''), key: sheet.key, parts };
}
