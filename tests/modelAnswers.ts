// What the models answer, a line to each chord, key and blues: the record the book's sentences were written from (snapshots/models.txt, SAY-12). When a model changes,
// the lines that differ say which chords and keys it now answers otherwise about, and so which sentences to read again.
import { createHash } from 'node:crypto';
import { blues, bluesRoot, BLUES_SCALE } from '../src/models/blues';
import { bluesMoves } from '../src/models/bluesMoves';
import { chordScale } from '../src/models/chordScale';
import { chordOf, SYMBOLS } from '../src/models/chordText';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { functionIn, sourcesOf, within } from '../src/models/facts';
import { usualGrip } from '../src/models/instrument';
import { keyChords, keySevenths } from '../src/models/keyChords';
import { nameIn } from '../src/models/naming';
import { numeralFor } from '../src/models/numerals';
import { keyNotes, MAJOR_TONICS, MINOR_TONICS, MODE_NAMES, type Key } from '../src/models/scales';

const KEYS: Key[] = [...MAJOR_TONICS.map(tonic => ({ tonic, kind: '' as const })), ...MINOR_TONICS.map(tonic => ({ tonic, kind: 'm' as const })), ...MODE_NAMES.map(mode => ({ tonic: 'D', kind: /dorian|phrygian/.test(mode) ? 'm' as const : '' as const, mode }))];
const ROOTS = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'B♭', 'B', 'C♭'], short = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 10);
export function answers(): string[] {
  const chords = ROOTS.flatMap(r => [...CHORD_TYPES.map(t => t.sym), ...SYMBOLS].map(s => chordOf(r + s)!)).map(c => `${c.name} = ${c.notes.join(' ')} (${c.formula.join(' ')}), usual shape ${usualGrip(c)?.map(f => f ?? 'x').join('-') ?? 'none'}, in the keys ${short(KEYS.map(k => [nameIn(c, k).name, numeralFor(k, c), functionIn(k, c), within(k, c.notes), sourcesOf(k, c), chordScale(c, k).name]))}`);
  const keys = KEYS.map(k => `${k.tonic} ${k.mode ?? (k.kind ? 'minor' : 'major')} = ${keyNotes(k).join(' ')}; ${keyChords(k).map(c => c.root + c.q).join(' ')}; ${keySevenths(k).map(c => c.root + c.q).join(' ')}`);
  const bl = [...Array(12).keys()].map(bluesRoot).map(r => { const b = blues(r), m = bluesMoves(r); return `${r} blues = ${b.form.map(c => c.name).join(' ')}; ${BLUES_SCALE.map(d => b.note(d).name).join(' ')}; ${short(m)}`; });
  return [...chords, ...keys, ...bl];
}
