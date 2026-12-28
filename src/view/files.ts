// A song of the Composer saved as a file for other software (F122, COMP-9). Loaded when the menu that offers it opens.
import { guitarProOf } from './guitarpro';
import { midiOf } from './midi';
import { musicXmlOf } from './musicxml';
import { ascii, type Song4 } from './score';

export type FileKind = 'gp' | 'musicxml' | 'mid';
const MAKE: Record<FileKind, [type: string, make: (s: Song4) => string | Uint8Array]> = { gp: ['application/x-guitar-pro', guitarProOf], musicxml: ['application/vnd.recordare.musicxml+xml', musicXmlOf], mid: ['audio/midi', midiOf] };
/** the file handed to the browser, which saves it where downloads go */
export function save(kind: FileKind, song: Song4) {
  const [type, make] = MAKE[kind], url = URL.createObjectURL(new Blob([make(song) as BlobPart], { type })), a = document.createElement('a');
  a.href = url; a.download = `${ascii(song.title)}.${kind}`; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);      // (Safari reads it after the click)
}
