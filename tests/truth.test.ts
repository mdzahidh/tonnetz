// The truth sweep (F332, SAY-7): what the app says of a chord, worked out a second time. Every chord type the app knows, over its root and over its
// other notes, on all twelve roots, in every key and every mode; each name of a move, each scale and each spelling is held against plain
// arithmetic on the notes, written here and nowhere else, so that the app's rules are not checked by themselves. The faults it was made for had
// stood for weeks in chords no test had looked at: a dominant with altered notes, an inversion, a mode as home.
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import { chordOf, SYMBOLS, type TypedChord } from '../src/models/chordText';
import { readIn, type MoveData } from '../src/view/chordRead';
import { chordScale } from '../src/models/chordScale';
import { nameGrip } from '../src/view/gripRead';
import { pitches } from '../src/models/pitch';
import { usualGrip } from '../src/models/instrument';
import { musicXmlOf } from '../src/view/musicxml';
import { nameIn } from '../src/models/naming';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { tonicName, type Key } from '../src/models/scales';
import { sheetOfXml, symbolOf } from '../src/view/sheetXml';
import { readSong } from '../src/view/song';
import { keysOf } from '../src/view/songKeys';

if (typeof DOMParser === 'undefined') (globalThis as { DOMParser?: unknown }).DOMParser = new Window().DOMParser;

// ---- the arithmetic, its own: letters, half steps, scales
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ACC: Record<string, number> = { '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 };
const mod = (n: number) => ((n % 12) + 12) % 12, pc = (n: string) => mod(PC[n[0]] + [...n.slice(1)].reduce((s, c) => s + (ACC[c] ?? 0), 0));
const SCALES: Record<string, number[][]> = { '': [[0, 2, 4, 5, 7, 9, 11]], m: [[0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 9, 11]],
  dorian: [[0, 2, 3, 5, 7, 9, 10]], phrygian: [[0, 1, 3, 5, 7, 8, 10]], lydian: [[0, 2, 4, 6, 7, 9, 11]], mixolydian: [[0, 2, 4, 5, 7, 9, 10]] };
const FITS: Record<string, number[]> = { 'whole–half': [0, 2, 3, 5, 6, 8, 9, 11], 'half–whole': [0, 1, 3, 4, 6, 7, 9, 10], 'whole-tone': [0, 2, 4, 6, 8, 10], altered: [0, 1, 3, 4, 6, 8, 10], 'Lydian augmented': [0, 2, 4, 6, 8, 9, 11] };
const KEYS: Key[] = Array.from({ length: 12 }, (_, p) => (['', 'm'] as const).map((kind): Key => ({ tonic: tonicName(p, kind), kind }))).flat();
const MODES: Key[] = Array.from({ length: 12 }, (_, p) => ([['dorian', 'm'], ['phrygian', 'm'], ['lydian', ''], ['mixolydian', '']] as const).map(([mode, kind]): Key => ({ tonic: tonicName(p, kind, mode), kind, mode }))).flat();
/** run whole at night and before a release (TRUTH=full): every key, every mode on every root, every inversion, two levels. Else every key at the top level,
 *  which has every row, and the inversions and the modes in a few */
const ALL = process.env.TRUTH === 'full', SOME = (ks: Key[], ts: string[]) => (ALL ? ks : ks.filter(k => ts.includes(k.tonic)));
const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], SYMS = [...new Set([...CHORD_TYPES.map(t => t.sym), ...SYMBOLS])];
const said = (k: Key) => `${k.tonic}${k.mode ? ` ${k.mode}` : k.kind}`, few = (xs: string[]) => [...new Set(xs)].slice(0, 12).join('\n') + (xs.length > 12 ? `\n… ${xs.length}` : '');
const has = (c: TypedChord, ...fs: string[]) => fs.every(f => c.formula.includes(f));
/** every chord in a key, by its name there; `over`: the inversions of the dominants, the triads and the 7ths too */
function* chords(key: Key, over = false): Generator<TypedChord> {
  for (const r of ROOTS) for (const s of SYMS) { const c0 = chordOf(r + s); if (!c0) continue; const c = nameIn(c0, key); yield c;
    if (over && (/^(|m|7|maj7|m7|7♭9|9)$/.test(s))) for (const n of c.notes.slice(1)) { const v = chordOf(`${c.name}/${n}`); if (v) yield v; } }
}
// ---- what the name of a move says, in numbers
const WAY: [RegExp, number][] = [[/^Down a 5th/, 5], [/^Up a 5th/, 7], [/^Up a whole step/, 2], [/^Up a half step/, 1], [/^Down a whole step/, 10], [/^Down a half step/, 11]];
function wrong(m: MoveData, c: TypedChord, key: Key): string[] {
  const o = chordOf(m.other.name); if (!o) return [`no such chord ${m.other.name}`];
  const [a, b] = m.dir === 'out' ? [c, o] : [o, c], t = pc(key.tonic), up = mod(pc(b.root) - pc(a.root)), toHome = pc(b.root) === t, onV = mod(pc(a.root) - t) === 7, text = `${m.why ?? ''} ${m.story ?? ''}`, low = !!(a.bass || b.bass), bad: string[] = [];
  const is = (re: RegExp, ok: boolean, what: string) => { if (re.test(m.term) && !ok) bad.push(what); };
  is(/^Authentic cadence/, toHome && onV && (has(a, '3') || has(a, '♯5')), 'authentic, and not V to home');
  is(/^Authentic cadence(?!, imperfect)/, !low, 'a full close over another bass');
  is(/^Secondary dominant/, !toHome && up === 5, 'a secondary dominant of home, or not down a 5th');
  is(/^Sus dominant/, toHome && up === 5 && !has(a, '3') && !has(a, '♭3'), 'sus dominant');
  is(/^(Minor p|P)lagal cadence/, toHome && mod(pc(a.root) - t) === 5, 'plagal, and not IV to home');
  is(/^Deceptive cadence/, onV && !toHome, 'deceptive, and not V to another');
  is(/^Backdoor/, toHome && up === 2, 'backdoor'); is(/^Mixolydian cadence/, toHome && up === 2, 'mixolydian cadence');
  for (const [re, n] of WAY) is(re, up === n, `the root goes ${up} up, not ${n}`);
  if (/strongest (close|pull)/i.test(text) && (low || !onV || !toHome)) bad.push('called the strongest close');
  is(/^(Cadential six-four|Home over its 5th)/, [a, b].some(x => !!x.bass && mod(pc(x.bass) - t) === 7 && pc(x.root) === t), 'no six-four of home');
  if (!/imperfect|six-four|over its 5th/.test(m.term) && low && /\bbass\b/.test(text)) bad.push('a line on the bass, which is another note');
  const to = m.nums?.split(' → ')[1]; if (to && /^[iI](?![iIvV])/.test(to) && !toHome) bad.push(`${m.nums}, and it is not home`);
  return bad.map(x => `${a.name} → ${b.name} in ${said(key)}: “${m.term}”: ${x}`);
}
describe('the truth sweep (F332, SAY-7): what is said of a chord, worked out a second time', { timeout: 1_800_000 }, () => {
  it('a move is called what its notes and its key make it, for every chord, and inverted, in every key and mode', async () => {
    const bad: string[] = [];
    for (const key of [...KEYS, ...SOME(MODES, ['D', 'E♭'])]) for (const c of chords(key, ALL || ['C', 'F♯', 'E♭'].includes(key.tonic))) for (const lv of ALL ? ['beginner', 'intermediate', 'advanced'] as const : ['advanced'] as const) { const r = readIn(c, { key, keyName: '', homeName: '', triad: null, row: null }, lv); for (const m of [...r.goes, ...r.leads]) bad.push(...wrong(m, c, key)); }
    expect(few(bad)).toBe('');
  });
  it('a dominant on the key’s 5th, in any dress, is told its way home, to the key’s own home chord', async () => {
    const bad: string[] = [];
    for (const key of SOME(KEYS, ['C', 'A', 'F♯', 'E♭'])) for (const c of chords(key, true)) { if (mod(pc(c.root) - pc(key.tonic)) !== 7 || !(has(c, '♭7') && (has(c, '3') || has(c, '4')))) continue;
      for (const lv of ['beginner', 'intermediate', 'advanced'] as const) if (!readIn(c, { key, keyName: '', homeName: '', triad: null, row: null }, lv).goes.some(m => m.other.name === key.tonic + key.kind)) bad.push(`${c.name} in ${said(key)} (${lv})`); }
    expect(few(bad)).toBe('');
  });
  it('a scale over a chord holds the chord, is the scale it is called, and none is denied that is there', async () => {
    const bad: string[] = [];
    for (const key of [...KEYS, ...MODES]) { const t = pc(key.tonic), sets = SCALES[key.mode ?? key.kind].map(s => s.map(x => mod(x + t)));
      for (const c of chords(key)) { const s = chordScale(c, key), mine = [...new Set(c.notes.map(pc))], its = s.notes.map(n => pc(n.name)), at = `${c.name} in ${said(key)}: ${s.name}, ${s.how}`;
        if (!mine.every(p => its.includes(p))) bad.push(`${at}: a chord note is missing`);
        if (new Set(s.notes.map(n => n.name[0])).size < s.notes.length && !/share a letter/.test(s.how)) bad.push(`${at}: two notes on a letter`);
        if (/^no scale of/.test(s.how)) { if (sets.some(x => mine.every(p => x.includes(p)))) bad.push(`${at}: one of the key's does fit`); }
        const fit = Object.entries(FITS).find(([k]) => new RegExp(`\\(the [^)]*${k}[^)]* does\\)`).test(s.how)); if (/ does\)/.test(s.how) && (!fit || !mine.every(p => fit[1].includes(mod(p - pc(c.root)))))) bad.push(`${at}: it does not`);
        // (said to be the key's own scale: then its notes are that scale's)
        if (/^the (\S+ (major|minor|Dorian|Phrygian|Lydian|Mixolydian)) scale( from \S+)?$/.test(s.how) && ![...its].sort().every(p => sets[0].includes(p))) bad.push(`${at}: not that scale`);
        if (mine.every(p => sets[0].includes(p)) && s.notes.length === 7 && !its.every(p => sets[0].includes(p))) bad.push(`${at}: a chord of the key, and another scale`); } }
    expect(few(bad)).toBe('');
  });
  it('a chord has one letter in a key, whatever is added to it, and its name there is its name', async () => {
    const bad: string[] = [], fam = (c: TypedChord) => (has(c, '♭3') && !has(c, '3') ? (has(c, '♭5') && !has(c, '5') ? '°' : 'm') : '');
    for (const key of [...KEYS, ...MODES]) { const letter = new Map<string, string>(); for (const c of chords(key)) { const k = `${pc(c.root)}${fam(c)}`, was = letter.get(k) ?? c.root; letter.set(k, was); if (was !== c.root) bad.push(`${c.name} beside ${was} in ${said(key)}`); if (nameIn(c, key).name !== c.name) bad.push(`${c.name} in ${said(key)} is called ${nameIn(c, key).name} the second time`); if (/𝄪|𝄫/.test(c.root)) bad.push(`${c.name} in ${said(key)}`); } }
    expect(few(bad)).toBe('');
  });
  it('a chord’s symbol in a file is the chord it was, on every root, and where the file changes a note of a plain triad (H2)', () => {
    const bad: string[] = [], song = (name: string) => ({ slots: [{ name, beats: 4 }], feel: { meter: 4, strum: 'downs', flat: false, shuffle: false }, bpm: 92, title: 'A song', key: { tonic: 'C', kind: '' as const }, sound: 'nylon' });
    for (const r of ROOTS) for (const s of [...SYMS, '(♭5)', '(♯11)', '(♭9)', '(add♭13)', '7(♭9)']) { const c = chordOf(r + s); if (!c) continue; const back = sheetOfXml(musicXmlOf(song(c.name))).parts[0].bars[0].find(h => h.symbol)?.symbol, b = back ? chordOf(back) : null, set = (x: TypedChord) => [...new Set(x.notes.map(pc))].sort((u, v) => u - v).join();
      if (!b || pc(b.root) !== pc(c.root) || set(b) !== set(c)) bad.push(`${c.name}: in the file ${back}, read as ${b?.name}`); }
    expect(few(bad)).toBe('');
    const sym = (kind: string, d: string, text = '') => symbolOf(new DOMParser().parseFromString(`<harmony><root><root-step>C</root-step></root><kind${text}>${kind}</kind><degree>${d}</degree></harmony>`, 'application/xml').documentElement), deg = (v: number, a: number, t: string) => `<degree-value>${v}</degree-value><degree-alter>${a}</degree-alter><degree-type>${t}</degree-type>`;
    for (const [d, notes] of [[deg(5, -1, 'alter'), 'C E G♭'], [deg(5, 1, 'alter'), 'C E G♯'], [deg(9, -1, 'add'), 'C E G D♭'], [deg(11, 1, 'add'), 'C E G F♯'], [deg(13, -1, 'add'), 'C E G A♭']]) expect(chordOf(sym('major', d))?.notes.join(' '), sym('major', d)).toBe(notes);
  });
  it('a shape is called what its player calls it, and a minor 6th’s usual shape is a minor 6th (M3, M4)', () => {
    const C: Key = { tonic: 'C', kind: '' }, called = (g: string) => nameGrip([...g].map(x => (x === 'x' ? null : Number(x))), C).chord?.name;
    expect(['x3333x', '3x3211', '000232', 'x35363'].map(called)).toEqual(['C9sus4', 'G9sus4', 'E9sus4', 'C7sus4']);
    const bad: string[] = []; for (const r of ROOTS) for (const s of SYMS) { const c = chordOf(r + s), g = c && usualGrip(c); if (!c || !g) continue; const n = nameGrip(g, C), pcs = [...new Set(pitches(g).map(mod))]; if (!pcs.every(p => c.notes.map(pc).includes(p)) || mod(pitches(g)[0]) !== pc(c.root)) bad.push(`${c.name}: ${g}`); if (s === 'm6' && pcs.length < 4) bad.push(`${c.name}: no 5th, ${n.chord?.name}`); }
    expect(few(bad)).toBe('');
  });
  it('a song’s key is where its ii–V–I lands, not its ii (M2)', () => {
    const keys = (row: string) => keysOf(readSong(row, 4))?.map(x => x.key).join(' ');
    for (const r of ROOTS) { const at = (n: number) => ROOTS[mod(ROOTS.indexOf(r) + n)]; expect(keys(`${at(2)}m7_${at(7)}7_${r}maj7`), r).toBe(tonicName(ROOTS.indexOf(r), '')); }
    expect(keys('Gm7_C7_Fmaj7_Fmaj7_Fm7_Bb7_Ebmaj7_Ebmaj7_Ebm7_Ab7_Dbmaj7_Dbmaj7')).toBe('F E♭ D♭'); expect(keys('Dm7_G7_Dm7_G7_Dm7_G7_Dm7_G7')).toBe('Dm');
  });
});
