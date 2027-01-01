// Ask the models (ARCH D9, F337): what is so of a chord, a note, a move or a key, in a key, before anything is written about it: an article, a chapter, a tip, a
// line in the app. It prints what the app itself goes by, and says nothing of its own.
//   bin/ask Fm6 in C · bin/ask G7 C in Am · bin/ask F# in Bb · bin/ask key D Dorian · bin/ask x32010 in G
import { chordScale } from '../src/models/chordScale';
import { chordOf, type TypedChord } from '../src/models/chordText';
import { foreign, functionIn, isHome, sourcesOf, within } from '../src/models/facts';
import { readGrip, usualGrip, gripText } from '../src/models/instrument';
import { endsOf, holds } from '../src/models/moves';
import { nameIn, noteIn } from '../src/models/naming';
import { INTERVALS, degreeOver, halfStepsUp, pcOf, pretty, rootIn, standardDegree } from '../src/models/note';
import { numeralFor, shownNumeral } from '../src/models/numerals';
import { pitchName, pitches } from '../src/models/pitch';
import { keyNotes, tonicName, type Key, type ModeName } from '../src/models/scales';
import { keyChords, readIn, type ChordCtx } from '../src/view/chordRead';
import { nameGrip } from '../src/view/gripRead';
import { voiceMoves } from '../src/view/transitions';

const sign = (s: string) => s.replace(/(?<=^|\/|[\s(])([A-Ga-g])(#|b)(?!\w*[a-z]{3})/g, (_, l: string, a: string) => l.toUpperCase() + (a === '#' ? '♯' : '♭'));
/** "C", "Am", "Bb minor", "D Dorian" */
export function keyFrom(text: string): Key | null {
  const m = sign(text.trim()).match(/^([A-G][♯♭]?)\s*(m|min|minor|maj|major|dorian|phrygian|lydian|mixolydian)?$/i); if (!m) return null;
  const w = (m[2] ?? '').toLowerCase(), mode = /^(dorian|phrygian|lydian|mixolydian)$/.test(w) ? w as ModeName : undefined, kind = m[2] === 'm' || /^min/.test(w) || mode === 'dorian' || mode === 'phrygian' ? 'm' : '';
  return { tonic: tonicName(pcOf(m[1]), kind, mode), kind, ...(mode ? { mode } : {}) };
}
const called = (k: Key) => `${k.tonic} ${k.mode ?? (k.kind ? 'minor' : 'major')}`, line = (a: string, b: string) => `  ${a.padEnd(14)}${b}`;
/** a note's degree in the key; by sound where its letter gives none players use (D♭7's C♭ in C is the 7) */
const degree = (k: Key, n: string) => { const d = degreeOver(k.tonic, n); return standardDegree(d) ? d : INTERVALS[halfStepsUp(k.tonic, n)]; };
const numeral = (k: Key, c: TypedChord) => shownNumeral(numeralFor(k, c), k);
const shape = (c: TypedChord) => { const g = usualGrip(c); return g ? `${gripText(g)}: ${pitches(g).map(p => pitchName(p, c.notes)).join(' ')}` : 'no shape for one hand'; };
export function aboutChord(given: TypedChord, k: Key): string[] {
  const c = nameIn(given, k), out = foreign(k, c.notes), ctx: ChordCtx = { key: k, keyName: called(k), homeName: k.tonic + k.kind, triad: null, row: null }, r = readIn(c, ctx, 'advanced'), row = (m: { num?: string; term: string; other: { name: string } }) => `${m.other.name} (${m.term})`;
  return [`${c.name} in ${called(k)}`, line('notes', c.notes.map((n, i) => (i < c.formula.length ? `${n} (${c.formula[i]})` : n)).join(' ')), line('in the key', c.notes.map(n => `${n} ${degree(k, n)}`).join(' ')),
    line('numeral', numeral(k, c) || 'none'), line('place', isHome(k, c) ? 'home' : within(k, c.notes) ? `in the key${functionIn(k, c) ? `, ${functionIn(k, c)}` : ''}` : `outside: ${out.join(' ')} not the key’s`),
    ...sourcesOf(k, c).map(s => line('why', 'to' in s ? `${s.is}, toward ${noteIn((pcOf(k.tonic) + s.to) % 12, k)}${s.q}` : s.is)), line('scale', `${chordScale(c, k).name}: ${chordScale(c, k).how}`), line('usual shape', shape(c)),
    line('goes to', r.goes.slice(0, 8).map(row).join(', ') || 'nothing said'), line('led to by', r.leads.slice(0, 8).map(row).join(', ') || 'nothing said')];
}
export function aboutMove(a: TypedChord, b: TypedChord, k: Key): string[] {
  const x = nameIn(a, k), y = nameIn(b, k), v = voiceMoves(x.notes, y.notes), r = readIn(x, { key: k, keyName: called(k), homeName: k.tonic + k.kind, triad: null, row: null }, 'advanced').goes.find(m => m.other.name === y.name), up = halfStepsUp(x.root, y.root);
  return [`${x.name} → ${y.name} in ${called(k)}`, line('numerals', `${numeral(k, x) || '–'} → ${numeral(k, y) || '–'}`), line('root', up === 0 ? 'stays' : up <= 6 ? `up ${up} half step${up > 1 ? 's' : ''}` : `down ${12 - up} half step${12 - up > 1 ? 's' : ''}`),
    line('keeps', v.held.join(' ') || 'no note'), line('moves', v.moves.map(m => `${m.from} → ${m.to} (${m.frets > 0 ? '+' : '−'}${Math.abs(m.frets)})`).join(', ') || 'nothing'), line('called', r && holds(r.term, endsOf(k, x, y)) ? r.term : 'no name: say only what it does')];
}
export function aboutKey(k: Key): string[] { return [called(k), line('notes', keyNotes(k).map(n => `${n} ${degree(k, n)}`).join(' ')), line('chords', keyChords(k).map(c => chordOf(pretty(c.root) + c.q)!).map(c => `${c.name} ${numeral(k, c)}`).join(', '))]; }
export function aboutNote(n: string, k: Key): string[] { const x = noteIn(pcOf(n), k); return [`${x} in ${called(k)}`, line('degree', degree(k, x)), line('place', keyNotes(k).includes(x) ? 'the key’s own' : 'outside'), ...(x !== n ? [line('written', `${n} is called ${x} by itself here; in a chord a note keeps the chord’s letter`)] : [])]; }
/** the question as typed: words, with "in" and a key at its end (C major where none is said) */
export function ask(text: string): string[] {
  const [what, where] = text.split(/\s+in\s+/), k = keyFrom(where ?? 'C'); if (!k) return [`not a key: ${where}`];
  if (/^key\s/.test(what)) { const own = keyFrom(what.slice(4)); return own ? aboutKey(own) : [`not a key: ${what.slice(4)}`]; }
  const ws = what.trim().split(/\s+/), g = ws.length === 1 && ws[0].length > 4 ? readGrip(ws[0]) : null; if (g) { const c = nameGrip(g, k).chord; return c ? [line('the shape', `${ws[0]} plays ${c.name}`), ...aboutChord(c, k)] : ['it plays no chord the app names']; }
  const cs = ws.map(w => chordOf(w)); if (cs.some(c => !c)) return [`not a chord: ${ws[cs.indexOf(null)]}`];
  const note = ws.length === 1 && rootIn(sign(ws[0])) === sign(ws[0]);
  return cs.length === 2 ? aboutMove(cs[0]!, cs[1]!, k) : cs.length === 1 ? [...(note ? [...aboutNote(sign(ws[0]), k), ''] : []), ...aboutChord(cs[0]!, k)] : ['one chord, two chords, a note, a shape, or "key …"'];
}
if (process.argv[1]?.endsWith('ask.ts')) console.log(ask(process.argv.slice(2).join(' ')).join('\n'));
