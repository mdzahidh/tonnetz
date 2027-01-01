// A song of the Composer saved as a file for other software (F122, COMP-9). Loaded when the menu that offers it opens.
import { download } from './download';
import { guitarProOf } from './guitarpro';
import { midiOf } from './midi';
import { musicXmlOf } from './musicxml';
import { ascii, type Song4 } from './score';

export type FileKind = 'gp' | 'musicxml' | 'mid';
const MAKE: Record<FileKind, [type: string, make: (s: Song4) => string | Uint8Array]> = { gp: ['application/x-guitar-pro', guitarProOf], musicxml: ['application/vnd.recordare.musicxml+xml', musicXmlOf], mid: ['audio/midi', midiOf] };
export function save(kind: FileKind, song: Song4) { const [type, make] = MAKE[kind]; download(`${ascii(song.title)}.${kind}`, type, make(song)); }
