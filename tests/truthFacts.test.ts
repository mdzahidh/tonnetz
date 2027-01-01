// The truth sweep, second part (F335, SAY-7): the chord's place in the key. Its job, its numeral, whether it is home, why it is there from outside, each
// worked out again here from the notes; the same said of a chord in every key; and every sentence read by a second reader (claims.ts).
import { describe, expect, it } from 'vitest';
import { bluesMoves } from '../src/models/bluesMoves';
import { chordOf, SYMBOLS, type TypedChord } from '../src/models/chordText';
import { jobIn, outsideWord, readIn, type ChordReading, type MoveData } from '../src/view/chordRead';
import { nameIn } from '../src/models/naming';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { CADENCES, PROGRESSIONS, chordsOf, titleOf } from '../src/view/progressions';
import { tonicName, type Key } from '../src/models/scales';
import { claims, mod, pc } from './claims';

const ALL = process.env.TRUTH === 'full', HOMES = [['', undefined], ['m', undefined], ['m', 'dorian'], ['m', 'phrygian'], ['', 'lydian'], ['', 'mixolydian']] as const;
const keyAt = (p: number, kind: '' | 'm', mode?: 'dorian' | 'phrygian' | 'lydian' | 'mixolydian') => ({ tonic: tonicName(p, kind, mode), kind, ...(mode ? { mode } : {}) }) as Key;
const SCALE: Record<string, number[]> = { '': [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10] };
const SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], SYMS = [...new Set([...CHORD_TYPES.map(t => t.sym), ...SYMBOLS])], FEW = ['', 'm', '°', '+', 'sus4', '7', 'maj7', 'm7', 'ø7', '°7', '7♯5', '6', 'add9', 'mMaj7'];
const rootOf = (n: string) => n.match(/^[A-G](?:𝄪|𝄫|♯♯|♭♭|[♯♭])?/u)![0], few = (xs: string[]) => [...new Set(xs)].slice(0, 12).join('\n') + (xs.length > 12 ? `\n… ${xs.length}` : ''), said = (k: Key) => `${k.tonic}${k.mode ? ` ${k.mode}` : k.kind}`;
const has = (c: TypedChord, ...fs: string[]) => fs.every(f => c.formula.includes(f)), read = (c: TypedChord, key: Key, lv: 'beginner' | 'intermediate' | 'advanced') => readIn(c, { key, keyName: '', homeName: key.tonic + key.kind, triad: null, row: null }, lv);
const job = (c: TypedChord, key: Key) => jobIn(c, { key, keyName: '', homeName: '', triad: null, row: null }, 'advanced')!;
const rows = (r: ChordReading) => [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs];

describe('the truth sweep: a chord’s place in its key (F335, SAY-7)', { timeout: 1_800_000 }, () => {
  it('what is said of a chord is the same in every key, but for the names', () => {
    const bad: string[] = [];
    for (const [kind, mode] of HOMES) { const first = new Map<string, [string, string]>();
      for (let p = 0; p < 12; p++) { if (!ALL && ![0, kind ? 3 : 1, 8].includes(p)) continue; const key = keyAt(p, kind, mode);
        // (a chord with more than one root in it, + and °7, and the pairs that are one sound, ø7 and m6, sus4 and sus2, may be named from either)
        const name = (x: string) => { const r = rootOf(x), q = x.slice(r.length), d = mod(pc(r) - p); return q === '+' ? `${d % 4}+` : q === '°7' ? `${d % 3}°7` : q === 'ø7' ? `${mod(d + 3)}m6` : q === '7♭5' ? `${d % 6}7♭5` : q === 'sus4' ? `${mod(d + 5)}sus2` : q === '6' ? `${mod(d + 9)}m7` : `${d}${q}`; };
        const row = (m: MoveData) => `${name(m.other.name)}:${m.term.replace(/ ?\(.*?→.*?\)/, '').replace(/^(on the way to )(.*)$/, (_, a, b) => a + name(b))}`;
        for (let at = 0; at < 12; at++) for (const s of ALL ? SYMS : FEW) { const c = nameIn(chordOf(SH[mod(p + at)] + s)!, key), r = read(c, key, 'advanced'), j = r.job!;
          const place = `in ${j.inside} home ${j.isHome} ${j.fn} ${outsideWord(c, j, key).replace(/(?<=(of|to) )\S+$/, name)} ${j.why.map(w => w.head)}`;
          for (const [what, v] of Object.entries({ place, goes: r.goes.map(row).join('; '), leads: r.leads.map(row).join('; '), near: [...r.smooth, ...r.steps, ...r.rare, ...r.chroma].map(row).sort().join('; '), subs: r.subs.map(row).join('; ') })) {
            const k = `${at}${s} ${what}`, was = first.get(k); if (!was) first.set(k, [v, said(key)]); else if (was[0] !== v) bad.push(`${c.name}, ${what}: in ${said(key)} “${v}”, in ${was[1]} “${was[0]}”`); } } } }
    expect(few(bad)).toBe('');
  });
  it('its numeral stands on its degree, and its job is that degree’s, by the one table: T I iii vi, S ii IV, D V vii°; in minor T i ♭III, S ii° iv ♭VI, D v V ♭VII vii°', () => {
    const bad: string[] = [], MAJ = SCALE[''], ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], FN = { '': ['tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'tonic', 'dominant'], m: ['tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'subdominant', 'dominant'] };
    for (const [kind, mode] of HOMES) for (let p = 0; p < 12; p++) { const key = keyAt(p, kind, mode), set = SCALE[mode ?? kind];
      for (const r0 of SH) for (const s of SYMS) { const c = nameIn(chordOf(r0 + s)!, key), j = job(c, key), at = mod(pc(c.root) - p), ns = [...new Set(c.notes.map(n => mod(pc(n) - p)))], where = `${c.name} in ${said(key)}`;
        const m = j.num.match(/^([♭♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(?![IViv])/); if (j.num && !m) bad.push(`${where}: ${j.num}?`);
        if (m) { if (mod(MAJ[ROM.indexOf(m[2].toUpperCase())] + (m[1] === '♭' ? -1 : m[1] ? 1 : 0)) !== at) bad.push(`${where}: numbered ${j.num}`); if ((m[2] === m[2].toLowerCase()) !== (has(c, '♭3') && !has(c, '3'))) bad.push(`${where}: ${j.num}, by its 3rd`); }
        // in the key: its notes are the key's; not in it: one of them is not, or is a minor key's 7th degree raised where it is another degree
        const own = ns.every(x => set.includes(x)), raised = ns.every(x => set.includes(x) || x === 11 && kind === 'm' && !mode);
        if (own && !j.inside || j.inside && !raised) bad.push(`${where}: said to be ${j.inside ? 'in' : 'outside'}`);
        if (j.isHome && (at !== 0 || !has(c, kind ? '♭3' : '3', '5') || (mode ? !own : has(c, '3', '♭7')))) bad.push(`${where}: called home`);
        if (!j.isHome && at === 0 && own && has(c, kind ? '♭3' : '3', '5')) bad.push(`${where}: home, and not said`);
        const triad = has(c, '3', '5') || has(c, '♭3', '5') || has(c, '♭3', '♭5'), seven = has(c, '♭3', '♭5') && c.notes.length === 4 && ns.every(x => [11, 2, 5, 8].includes(x)) && kind && !mode;
        const fn = mode || !triad ? '' : seven ? 'dominant' : !j.inside ? '' : at === 11 ? 'dominant' : FN[kind][set.indexOf(at)]; if (j.fn !== fn) bad.push(`${where}: “${j.fn}”, not “${fn}”`); } }
    expect(few(bad)).toBe('');
  });
  it('why it is there from outside is so: a dominant a 5th over a chord of the key, a substitute a half step over, a borrowed chord in a scale on the same home', () => {
    const bad: string[] = [], PAR: Record<string, number[][]> = { '': [SCALE.m, [0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 9, 11], SCALE.dorian, SCALE.phrygian, SCALE.mixolydian], m: [SCALE[''], SCALE.dorian, [0, 2, 3, 5, 7, 9, 11], SCALE.phrygian, SCALE.mixolydian] };
    for (const [kind, mode] of HOMES) for (let p = 0; p < 12; p++) { const key = keyAt(p, kind, mode), set = SCALE[mode ?? kind], own = (x: number, q: string) => (q ? [0, 3, 7] : [0, 4, 7]).every(t => set.includes(mod(x + t)) || kind === 'm' && !mode && x === 7);
      for (const r0 of SH) for (const s of SYMS) { const c = nameIn(chordOf(r0 + s)!, key), j = job(c, key), w = outsideWord(c, j, key), at = mod(pc(c.root) - p), dom = has(c, '3', '♭7'), where = `${c.name} in ${said(key)}: ${w}`, ns = c.notes.map(n => mod(pc(n) - p));
        if (w && (j.inside || j.isHome)) bad.push(`${where}, and it is in the key`);
        const m = w.match(/^(dominant of|tritone substitute, to|leading-tone chord of|ii of) (\S+)$/); if (m) { const r = rootOf(m[2]), to = mod(pc(r) - p), q = m[2].slice(r.length), by = { 'dominant of': 7, 'tritone substitute, to': 1, 'leading-tone chord of': 11, 'ii of': 2 }[m[1]]!;
          if (mod(at - to) !== by || !own(to, q)) bad.push(where); if (/^dom/.test(w) && (!has(c, '3') || has(c, '7')) || /^tri/.test(w) && !dom || /^lead|^ii/.test(w) && !has(c, '♭3', '♭5')) bad.push(where); }
        if (w === 'borrowed' && !PAR[kind].some(x => ns.every(n => x.includes(n))) && !(at === 10 && dom)) bad.push(where);      // (♭VII7 with its 9, ♯11 and 13 is the backdoor's)
        if (w === 'outside' && dom && !mode && [5, 7, 10].map(x => mod(at + x - 5)).length && own(mod(at + 5), '') && mod(at + 5) !== 0) bad.push(`${where}, and it is a dominant`); } }
    expect(few(bad)).toBe('');
  });
  it('every sentence on a chord’s panel that arithmetic can settle is so', () => {
    const bad: string[] = []; let read0 = 0;
    for (const [kind, mode] of HOMES) for (const p of ALL ? [...Array(12).keys()] : mode ? [2] : [9]) { const key = keyAt(p, kind, mode);
      for (const r0 of SH) for (const s of SYMS) for (const lv of ALL ? ['beginner', 'intermediate', 'advanced'] as const : ['advanced'] as const) { const c = nameIn(chordOf(r0 + s)!, key), r = read(c, key, lv), j = r.job!;
        for (const t of [j.note ?? '', j.role?.line ?? '', ...j.why.map(w => w.why), ...rows(r).flatMap(m => [m.why ?? '', m.story ?? ''])]) { const x = claims(t); read0 += x.read; for (const w of x.wrong) bad.push(`${c.name} in ${said(key)} (${lv}): “${w}”`); }
        // the strongest close is V7 to home, and nothing else is called so
        for (const m of rows(r)) if (/strongest (close|pull)/i.test(m.why ?? '')) { const o = chordOf(m.other.name)!, [a, b] = m.dir === 'out' ? [c, o] : [o, c]; if (mod(pc(a.root) - p) !== 7 || pc(b.root) !== p || !has(a, '3', '♭7')) bad.push(`${a.name} → ${b.name} in ${said(key)}: the strongest`); } } }
    expect(few(bad)).toBe(''); expect(read0).toBeGreaterThan(ALL ? 9000 : 500);
  });
  it('a chord is said to be in a progression in use only where the progression has room for it: no note of it a half step over one the progression has in its place (V2T33)', () => {
    const bad: string[] = [], by = new Map(PROGRESSIONS.map(p => [`${p.mode} ${titleOf(p)}`, p])); let n = 0;
    for (const [kind, mode] of HOMES) for (let p = 0; p < 12; p++) { const key = keyAt(p, kind, mode); for (const r0 of SH) for (const q of ['', 'm', '7', 'maj7', 'm7', 'mMaj7', 'ø7', 'maj9', 'm9', '6', 'add9', '6/9']) { const c = nameIn(chordOf(r0 + q)!, key), r = read(c, key, 'advanced');
      for (const m of [...r.goes, ...r.leads]) for (const pr of m.used ?? []) { n++; const cs = chordsOf(pr, key.tonic), ns = cs.flatMap(x => x.notes), exact = cs.some(x => x.name.slice(x.root.length) === q && pc(x.root) === pc(c.root)); if (exact || c.notes.length < 4) continue;
        if (q === 'mMaj7') bad.push(`${c.name} in ${said(key)}, ${m.other.name}: in ${titleOf(pr)}`);
        for (const x of c.notes.slice(3)) if (!ns.some(y => pc(y) === pc(x)) && [2, 4, 6, 9, 11].includes(mod(pc(x) - p)) && ns.some(y => mod(pc(x) - pc(y)) === 1)) bad.push(`${c.name} in ${said(key)}, ${m.other.name}: in ${titleOf(pr)}, which has no ${x}`); } } }
    expect(by.size).toBeGreaterThan(50); expect(n).toBeGreaterThan(5000); expect(few(bad)).toBe('');
  });
  it('the progressions, the cadences and the blues say of their chords what the chords do', () => {
    const t = [...PROGRESSIONS.map(p => p.about), ...CADENCES.map(c => c.about), ...SH.flatMap(r => { const b = bluesMoves(nameIn(chordOf(r)!, { tonic: 'C', kind: '' }).root); return [...b.moves.flatMap(m => [m.why, m.plain.why, ...m.voices.map(v => `${v.from} → ${v.to} (${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)})`)]), ...b.subs.map(s => s.why)]; })].map(claims);
    expect(t.flatMap(x => x.wrong)).toEqual([]); expect(t.reduce((s, x) => s + x.read, 0)).toBeGreaterThan(100);
    // the shape of a row of chords, where its line says it: "every root falls a 5th", "two falls of a 5th", "climb by whole steps"
    const at = (n: string) => { const m = n.match(/^([♭♯]?)([IViv]+)/)!; return mod(SCALE[''][['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(m[2].toUpperCase())] + (m[1] === '♭' ? -1 : m[1] ? 1 : 0)); }, bad: string[] = [];
    for (const p of PROGRESSIONS) { const ns = p.nums.split(' ').map(at), up = ns.slice(1).map((x, i) => mod(x - ns[i])); if (/^Every root falls a 5th/.test(p.about) && !up.every(u => u === 5 || u === 6)) bad.push(p.nums); if (/^Every root falls a 4th/.test(p.about) && !up.every(u => u === 7)) bad.push(p.nums); if (/^Two falls of a 5th/.test(p.about) && up.filter(u => u === 5).length !== 2) bad.push(p.nums); if (/^Two falls of a 4th/.test(p.about) && up.filter(u => u === 7).length < 2) bad.push(p.nums); }
    expect(bad).toEqual([]);
  });
});
describe('home with its raised 7th, i(maj7) (V2T33)', () => {
  it('V7 leads to it with the leading tone held, and no loop or cadence of natural minor is claimed for it', () => {
    for (let p = 0; p < 12; p++) { const key = keyAt(p, 'm'), c = nameIn(chordOf(SH[p] + 'mMaj7')!, key);
      for (const lv of ['beginner', 'intermediate', 'advanced'] as const) { const r = read(c, key, lv), v = r.leads.find(m => pc(m.other.root) === mod(p + 7) && m.other.name.endsWith('7'))!; expect(v.term, c.name).toBe('Authentic cadence'); expect(v.held.map(pc)).toContain(mod(p + 11));
        for (const m of [...r.goes, ...r.leads]) for (const pr of m.used ?? []) expect(pr.nums, `${c.name}: ${m.other.name}`).toMatch(/i\(maj7\)/); } }
  });
});
