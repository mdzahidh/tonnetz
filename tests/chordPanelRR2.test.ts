// @vitest-environment happy-dom
// The chord panel, second fresh read (RR6.18: audits/review-rr7r2-c.md, -d.md, RR2A2). Each finding's statement is
// swept over all 24 keys and the three levels, the way the panel reads a chord: typed or clicked, respelled where the
// key writes it on another letter (keySpelling), then read in the key (readIn). The chords: the panel sweep's, and
// every common type on every root, as typed.
import { describe, expect, it } from 'vitest';
import { readChord, type TypedChord } from '../src/models/chordText';
import { LEVELS, keySpelling, onLetter, readIn, type ChordCtx, type Level, type MoveData } from '../src/view/chordRead';
import { renderChordPanel } from '../src/view/chordPanel';
import { chordScale } from '../src/models/chordScale';
import { homeMap } from '../src/view/homeMap';
import { tonicName } from '../src/models/scales';
import { plainJob, plainMove } from '../src/view/plainWords';
import { resolutions } from '../src/view/resolutions';
import { keysOf, triadAt, triadName } from '../src/view/theory';
import { pcOf, pretty, spellUp } from '../src/models/note';
import { numeralOf } from '../src/models/numerals';
import { sweptChords } from '../tools/process/sweepList.mjs';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const KEYS: ChordCtx[] = [];
for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
  const tonic = tonicName(r, k);
  KEYS.push({ key: { tonic, kind: k }, keyName: `${tonic} ${k ? 'minor' : 'major'}`, homeName: tonic + k, triad: null, row: null });
}
const ROOTS = ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B'];
const TYPES = ['', 'm', '7', 'maj7', 'm7', '°', '°7', '+', 'ø7', '6', 'm6', 'add9', 'sus4', '9', '13', '7♭9', 'mMaj7', '7sus4'];

const MAPS: Record<string, ReturnType<typeof homeMap>> = {};
/** a chord as the panel reads it in a key: respelled where the key writes it, with its triangle on the map for a triad */
function asPanel(k: ChordCtx, typed: TypedChord, lv: Level = 'advanced'): { c: TypedChord; ctx: ChordCtx } {
  let c = keySpelling(typed, k.key, lv) ?? typed, triad = null, row = null;
  const f = c.formula.join(' ');
  if ((f === '1 3 5' || f === '1 ♭3 5') && !c.bass) {
    const model = (MAPS[k.homeName] ??= homeMap(pcOf(k.key.tonic), k.key.kind)), kind = f === '1 3 5' ? '' : 'm';
    const [, ha, hb] = model.triangles.find(t => t.home)?.place ?? ['up', 0, 0];
    const ok = (t: (typeof model.triangles)[number]) => t.row.root === pcOf(c.root) && t.row.kind === kind && triadAt(...t.place).names[0] === pretty(c.root);
    const t = model.triangles.filter(ok).sort((u, w) => Math.hypot(u.place[1] - ha, u.place[2] - hb) - Math.hypot(w.place[1] - ha, w.place[2] - hb))[0];
    if (t) { triad = triadAt(...t.place); row = t.row; const rc = readChord(triadName(triad)); if (rc.ok) c = rc.chord; }
  }
  return { c, ctx: { ...k, triad, row } };
}
type Read = { k: ChordCtx; lv: Level; c: TypedChord; r: ReturnType<typeof readIn>; rows: MoveData[] };
const READS: Read[] = [];
for (const k of KEYS) {
  // (the panel sweep's chords at every level; every type on every root, as typed, at Advanced, whose rows hold the
  // others', and whose job line is read the same at every level)
  const swept = new Set(sweptChords(k.key.tonic, k.key.kind === 'm').map(x => x.chord));
  const typed = [...ROOTS.filter(r => r.length === 1 || ['C♯', 'E♭', 'F♯', 'A♭', 'B♭'].includes(r)).flatMap(r => TYPES.map(t => r + t)),
    ...['D♭', 'D♯', 'G♭', 'G♯', 'A♯'].flatMap(r => ['', 'm', '7'].map(t => r + t))];
  for (const n of new Set([...swept, ...typed])) {
    const x = readChord(n);
    if (!x.ok) continue;
    for (const lv of swept.has(n) ? LEVELS : (['advanced'] as Level[])) {
      const { c, ctx } = asPanel(k, x.chord, lv), r = readIn(c, ctx, lv);
      READS.push({ k, lv, c, r, rows: [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs] });
    }
  }
}
const at = (x: Read, m?: MoveData) => `${x.c.name} in ${x.k.keyName} (${x.lv})${m ? ` → ${m.other.name}: ${m.term}` : ''}`;
const ends = (x: Read, m: MoveData) => m.dir === 'out' ? { from: x.c, to: m.other } : { from: m.other, to: x.c };
const pcs = (ns: string[]) => new Set(ns.map(pcOf));

describe('RR6.18: the chord panel, second fresh read, all 24 keys at the three levels', () => {
  it('the sweep is the size it should be', () => expect(READS.length).toBeGreaterThan(24 * 280));

  it('RR2C1, RR2C4, RR2C5: every note on a row is spelled as the chord it belongs to is spelled there', () => {
    const bad: string[] = [];
    for (const x of READS) for (const m of x.rows) {
      const { from, to } = ends(x, m);
      for (const v of m.moves) if (!from.notes.includes(v.from) || !to.notes.includes(v.to)) bad.push(`${at(x, m)}: ${v.from} → ${v.to}`);
      if (!m.noKeeps) for (const h of m.held) if (!from.notes.includes(h) || !to.notes.includes(h)) bad.push(`${at(x, m)}: keeps ${h}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });
  it('RR2C4: a dominant leading into a chord is named from that chord’s side: D♯7 into G♯ (F𝄪 → G♯), not E♭7', () => {
    const k = KEYS.find(k => k.keyName === 'F♯ minor')!, x = READS.find(x => x.k === k && x.lv === 'beginner' && x.c.name === 'G♯')!;
    const pull = x.r.leads.find(m => /^Secondary dominant/.test(m.term))!;
    expect(pull.other.name).toBe('D♯7');
    expect(pull.moves.map(v => `${v.from} → ${v.to}`)).toContain('F𝄪 → G♯');
    // every pull chord's root is a 5th above the chord it leads into, by letter
    const bad = READS.flatMap(x => x.r.leads.filter(m => /^Secondary dominant/.test(m.term) && pcOf(m.other.root) === (pcOf(x.c.root) + 7) % 12
      && !/^(E♯|B♯|F♭|C♭)$/.test(spellUp(x.c.root, 4, 7)) && !/[𝄪𝄫]/.test(spellUp(x.c.root, 4, 7)) && m.other.root !== spellUp(x.c.root, 4, 7)).map(m => at(x, m)));
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2C2: "outside the key" is never followed by "borrows no notes"; Fm in A minor borrows A♭', () => {
    const bad = READS.filter(x => x.lv !== 'intermediate' && x.r.job && !x.r.job.inside && !x.r.job.isHome && /borrows no notes/.test(plainJob(x.r.job, x.c, x.k.key))).map(x => at(x));
    expect(bad.slice(0, 10)).toEqual([]);
    const fm = READS.find(x => x.k.keyName === 'A minor' && x.c.name === 'Fm')!;
    expect(plainJob(fm.r.job!, fm.c, fm.k.key)).toBe('It borrows a note from outside the key.');
  });

  it('RR2C3: a stand-in for home counts the notes it shares with home; home over another bass is home', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.lv !== 'intermediate' && x.r.job)) {
      const line = plainJob(x.r.job!, x.c, x.k.key), n = line.match(/shares (\w+) notes with home/);
      if (!n) continue;
      const t = x.k.key.tonic, home = pcs([t, spellUp(t, 2, x.k.key.kind ? 3 : 4), spellUp(t, 4, 7)]);
      const shared = [...pcs(x.c.notes)].filter(p => home.has(p)).length;
      if (['no', 'one', 'two', 'three', 'four'].indexOf(n[1]) !== shared) bad.push(`${at(x)}: ${line}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
    const C = KEYS[0], ce = asPanel(C, read('C/E'), 'beginner'), am7 = asPanel(C, read('Am7'), 'beginner');
    expect(plainJob(readIn(ce.c, ce.ctx, 'beginner').job!, ce.c, C.key)).toBe('The home chord, with E in the bass.');
    expect(plainJob(readIn(am7.c, am7.ctx, 'beginner').job!, am7.c, C.key)).toBe('Restful: it shares three notes with home and can stand in for it.');
  });

  it('RR2C6, RR2C8, RR2C9: Beginner’s words hold of their rows', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.lv === 'beginner')) {
      for (const m of x.rows) {
        const { from, to } = ends(x, m);
        const p = plainMove(m.term, !!(m.landsHome ?? m.home), { dir: m.dir, from: from.name, to: to.name, fromNotes: from.notes, toNotes: to.notes, tonic: x.k.key.tonic });
        // the tension chord is the major chord on the 5th
        if (/Up a 5th, to the tension chord/.test(p) && !pcs(to.notes).has((pcOf(to.root) + 4) % 12)) bad.push(`C6 ${at(x, m)}: ${p}`);
        // the strongest ending: V or V7 in root position, onto home
        if (/strongest ending/.test(p) && (from.name.includes('/') || /^(6|add9|sus)/.test(from.name.slice(from.root.length)))) bad.push(`C8 ${at(x, m)}: ${p}`);
      }
      // "borrowed from C minor" only of a chord C minor holds
      if (x.r.job) {
        const line = plainJob(x.r.job, x.c, x.k.key), nm = [0, 2, 3, 5, 7, 8, 10].map(s => (pcOf(x.k.key.tonic) + s) % 12);
        if (/^Borrowed from \S+ minor/.test(line) && !x.c.notes.every(n => nm.includes(pcOf(n)))) bad.push(`C9 ${at(x)}: ${line}`);
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2C7: a diminished triad goes only where it leads: up a half step, or as a ii° onto a V that points into the key', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.c.formula.join(' ') === '1 ♭3 ♭5')) for (const m of x.r.goes) {
      const up = (pcOf(m.other.root) - pcOf(x.c.root) + 12) % 12;
      if (up === 1 || up === 0) continue;
      // ii° → V: the chord a 5th below V, a whole step below the ii°, is a major or minor chord of the key
      const own = [0, 2, 3, 4, 5, 7, 8, 9, 10].map(s => (pcOf(x.k.key.tonic) + s) % 12);
      if (up !== 5 || !own.includes((pcOf(x.c.root) + 10) % 12)) bad.push(at(x, m));
    }
    expect(bad.slice(0, 10)).toEqual([]);
    const c = READS.find(x => x.k.keyName === 'C major' && x.c.name === 'C°')!;
    expect(c.r.goes.map(m => m.other.name)).not.toContain('F');
  });

  it('RR2C10: sus4 says where its 4th goes in either mode; a chord with no card of its own is not called "chord"', () => {
    const box = document.createElement('aside'), ev = { preview() {}, close() {} };
    const sub = (s: string, k = KEYS[0]) => { const { c, ctx } = asPanel(k, read(s), 'beginner'); renderChordPanel(box, c, ctx, 'beginner', ev); return box.querySelector('.sub')?.textContent; };
    expect(sub('G7sus4')).toBe('dominant 7th sus4');
    expect(sub('AmMaj7')).toBe('minor-major 7th');
    expect(sub('C5')).toBe('power chord: root and 5th');
    renderChordPanel(box, read('Csus4'), KEYS.find(k => k.keyName === 'C minor')!, 'beginner', ev);
    expect(box.textContent).toContain('Its 4th usually falls back to the 3rd.');
  });

  it('RR2D1: a dominant on V with tensions keeps V7’s cadences: onto home it is the authentic cadence', () => {
    const bad: string[] = [];
    for (const k of KEYS) for (const sym of ['7♭9', '7♯9', '9', '13', '7♭13', '13♭9']) {
      const v = spellUp(k.key.tonic, 4, 7), r = readIn(read(v + sym), k, 'intermediate');
      for (const m of r.goes.filter(m => pcOf(m.other.root) === pcOf(k.key.tonic))) if (/Secondary dominant|sounds like home/.test(`${m.term} ${m.why}`)) bad.push(`${v}${sym} in ${k.keyName}: ${m.term}`);
      if (!r.goes.some(m => m.home && /^Authentic cadence/.test(m.term))) bad.push(`${v}${sym} in ${k.keyName}: no authentic cadence home`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2D2: "it leaves the key" only of a move out of the key, by pitch', () => {
    const bad: string[] = [];
    for (const x of READS) for (const m of x.r.chroma) {
      const key = x.k.key, own = [...(key.kind ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11])].map(s => (pcOf(key.tonic) + s) % 12);
      const inK = (ns: string[]) => ns.every(n => own.includes(pcOf(n)));
      if (/leaves the key/.test(m.why ?? '') && (inK(m.other.notes) || !inK(x.c.notes))) bad.push(at(x, m));
      if (/lands back in the key/.test(m.why ?? '') && !inK(m.other.notes)) bad.push(at(x, m));
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2D3: a degree of the key is named only by the letter the key gives it; B in E♭ is read as C♭', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.lv !== 'beginner')) for (const m of x.rows) {
      const t = (m.why ?? '').match(/share one note, (\S+), the tonic/);
      if (t && t[1] !== x.k.key.tonic) bad.push(`${at(x, m)}: ${t[0]}`);
      const two = (m.why ?? '').match(/its ♭2 \((\S+)\)/);
      if (two && two[1][0] !== spellUp(x.k.key.tonic, 1, 1)[0]) bad.push(`${at(x, m)}: ${two[0]}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
    const b = READS.find(x => x.k.keyName === 'E♭ major' && x.lv === 'intermediate' && x.c.name === 'C♭')!;
    expect(b.r.goes.find(m => m.home)?.why).toMatch(/share one note, E♭, the tonic\. C♭ falls to B♭/);
  });

  it('RR2D4: a borrowed ♭VI, ♭III or ♭II takes one scale by its pitches in every major key: Lydian', () => {
    const bad: string[] = [];
    for (const k of KEYS.filter(k => !k.key.kind)) for (const [s, f] of [[5, 8], [2, 3], [1, 1]]) {
      const n = spellUp(k.key.tonic, s, f), typed = read(/𝄫|𝄪|^(F♭|C♭)$/.test(n) ? ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'][pcOf(n)] : n);
      const c = keySpelling(typed, k.key) ?? typed, sc = chordScale(c, k.key);
      if (!/Lydian$/.test(sc.name)) bad.push(`${typed.name} in ${k.keyName}: ${sc.name} (${sc.how})`);
    }
    expect(bad).toEqual([]);
  });
  it('RR2D5: a secondary dominant in an inversion takes its root position’s scale; RR2D20: F♭ in C is no V of anything', () => {
    const C = KEYS[0].key;
    expect(chordScale(read('A/C#'), C).name).toBe(chordScale(read('A'), C).name);
    expect(chordScale(read('B/D#'), C).name).toBe(chordScale(read('B'), C).name);
    expect(chordScale(read('Fb'), C).how).not.toMatch(/dominant 7th/);
  });

  it('RR2D6: a row says the leading tone rises only where its voice line shows it, and draws the tritone only then', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.lv !== 'beginner')) for (const m of x.rows) {
      const { to } = ends(x, m), rises = m.moves.some(v => v.frets === 1 && [pcOf(to.root), pcOf(x.k.key.tonic)].includes(pcOf(v.to)));
      if (/leading tone[ ,)]*(\([^)]*\) )?rises|its 3rd rises a half step/i.test(`${m.why ?? ''} ${m.story ?? ''}`) && !rises) bad.push(at(x, m));
      if (m.tritone && !m.moves.some(v => pcOf(v.from) === pcOf(m.tritone!.lt) && v.frets === 1)) bad.push(`tritone: ${at(x, m)}`);
      if (/closing inward/.test(m.why ?? '') && to.notes.length !== 3) bad.push(`inward: ${at(x, m)}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2D7: one count in a sentence: a major key’s deceptive cadence to ♭VI never says "VI"', () => {
    const bad = READS.filter(x => !x.k.key.kind).flatMap(x => x.rows.filter(m => /\(V7? → VI\)/.test(m.why ?? '')).map(m => at(x, m)));
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('RR2D8, RR2D9: a numeral only where the name is on its degree’s letter; ♭iii and ♭vi at Advanced only', () => {
    const bad: string[] = [];
    for (const x of READS.filter(x => x.lv !== 'beginner')) {
      if (x.r.job?.num && !onLetter(x.r.job.num, x.c, x.k.key)) bad.push(`${at(x)}: ${x.r.job.num}`);
      for (const m of x.rows) {
        if (!m.nums || m.badge === '↑' || m.badge === '↓' || /^Leading-tone diminished/.test(m.term)) continue;
        const parts = m.nums.split(' → '), i = parts.length === 1 ? 0 : m.dir === 'out' ? 1 : 0;
        if (!onLetter(parts[i], m.other, x.k.key)) bad.push(`${at(x, m)}: ${m.nums}`);
        if (x.lv === 'intermediate' && /(^|→ )♭(iii|vi)(?!i)/.test(m.nums) && !x.k.key.kind) bad.push(`${at(x, m)}: ${m.nums}`);
      }
      if (x.lv === 'intermediate' && /^♭(iii|vi)(?!i)/.test(x.r.job?.num ?? '') && !x.k.key.kind) bad.push(`${at(x)}: ${x.r.job!.num}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
    const em = READS.find(x => x.k.keyName === 'C major' && x.lv === 'advanced' && x.c.name === 'Em')!;
    expect(em.r.chroma.find(m => m.other.name === 'G♯m')?.nums).toBeUndefined();
  });

  it('RR2D10: a minor-major 7th resolves nowhere of its own: no "ii–V", no "vi → ii"', () => {
    const box = document.createElement('aside'), ev = { preview() {}, close() {} };
    for (const r of ROOTS) {
      renderChordPanel(box, read(r + 'mMaj7'), KEYS[0], 'advanced', ev);
      expect(box.textContent, r).not.toMatch(/Where it (pulls|can resolve)/);
    }
    expect(resolutions(read('Am7')).map(x => x.numerals)).toContain('ii → V7');
  });
  it('RR2D11: a chord over a bass from outside it gets no list of where it pulls', () => {
    const box = document.createElement('aside'), ev = { preview() {}, close() {} };
    for (const s of ['G/C', 'G7/C#', 'Am/C#']) {
      renderChordPanel(box, read(s), KEYS[0], 'advanced', ev);
      expect(box.textContent, s).not.toMatch(/Where it (pulls|can resolve)/);
    }
    // (F/G, C/D and B♭/C are read as the sus chord on the bass, which is no foreign bass: the sus chord's own list,
    // decision 32)
    for (const s of ['F/G', 'C/D', 'Bb/C']) {
      renderChordPanel(box, read(s), KEYS[0], 'advanced', ev);
      expect(box.textContent, s).toMatch(/9sus4 on its own, in any key/);
    }
    renderChordPanel(box, read('G7'), KEYS[0], 'advanced', ev);
    expect(box.textContent).toMatch(/on its own, in any key/);
  });
  it('RR2D14: a fully diminished 7th is numbered only as a leading-tone 7th', () => {
    for (const k of KEYS) for (let s = 0; s < 12; s++) {
      const n = numeralOf(k.key, spellUp(k.key.tonic, 0, s), '°7');
      expect(n === '' || /^(♯|vii°7)/.test(n), `${k.keyName} +${s}: ${n}`).toBe(true);
    }
  });
  it('RR2D15: lines written for two triads are not said into a 7th chord', () => {
    const bad: string[] = [];
    for (const x of READS) if (x.c.notes.length > 3) for (const m of x.r.leads) if (/^Leading-tone exchange/.test(m.term)) bad.push(at(x, m));
    const a7 = READS.find(x => x.k.keyName === 'C major' && x.lv === 'advanced' && x.c.name === 'A♭7')!;
    for (const m of a7.r.leads) if (/^(Borrowed|relative step)/.test(m.term)) bad.push(at(a7, m));
    expect(bad.slice(0, 10)).toEqual([]);
  });
  it('RR2D16: no note is written with two signs where one is the note’s (F♯♯ is F𝄪)', () => {
    const bad = READS.flatMap(x => x.rows.filter(m => /♯♯|♭♭/.test(`${m.why ?? ''} ${m.nums ?? ''} ${m.other.name}`)).map(m => at(x, m)));
    expect(bad.slice(0, 10)).toEqual([]);
  });
  it('RR2D17: a key written under its other name says how the chord is written there', () => {
    const t = triadAt('up', 0, 0), ab = keysOf({ ...t, names: ['A♭', 'C', 'E♭'] });
    expect(ab.minor.find(x => x.key === 'C♯')).toEqual({ key: 'C♯', numeral: 'V', written: 'G♯' });
    expect(ab.major.find(x => x.key === 'A♭')?.written).toBeUndefined();
  });
});

describe('decision 32 (RR2D11): F/G and Dm7/G in C read as V9sus4, the sus dominant', () => {
  const ev = { preview() {}, close() {} };
  const panel = (s: string, k: (typeof KEYS)[number], lv: 'beginner' | 'intermediate' | 'advanced') => {
    const box = document.createElement('aside'); renderChordPanel(box, read(s), k, lv, ev); return box.textContent!.replace(/\s+/g, ' ');
  };
  it('in C at Intermediate and Advanced: headed as typed, V9sus4, the softer pull home, and the suspension resolving to G9', () => {
    for (const lv of ['intermediate', 'advanced'] as const) {
      const f = panel('F/G', KEYS[0], lv), d = panel('Dm7/G', KEYS[0], lv);
      expect(f, lv).toContain('G9sus4, dominant 9th sus4, no 5th');
      for (const t of [f, d]) {
        expect(t, lv).toContain('V9sus4 in C major');
        expect(t, lv).toContain('The dominant without its leading tone: a softer pull home, to C directly or with its 3rd first (G9sus4 → G9 → C).');
        expect(t, lv).toContain('V9sus4 → V9');
        expect(t, lv).toContain('V9sus4 → I');
      }
      expect(f, lv).toContain('keeps G–F–A · C → B (−1)');
    }
  });
  it('a sus chord on a root other than the key’s 5th claims no dominant job: B♭/C in C', () => {
    const t = panel('Bb/C', KEYS[0], 'advanced');
    // (its key-free list, read from its own root, still names the sus resolutions: "on its own, in any key")
    expect(t).not.toMatch(/softer pull home|V9sus4 in C major/);
    expect(t).toContain('Outside C major');
  });
  // (in a minor key the 9 over V is ♭9 in the key, so F/G in C minor is outside it and no job is read: the line is the
  // major key's)
  it('in every major key, the 5th degree’s sus chord read from a slash chord is V9sus4 with the line', () => {
    for (const k of KEYS.filter(x => !x.key.kind)) {
      const five = spellUp(k.key.tonic, 4, 7), flat7 = spellUp(five, 6, 10), home = k.key.tonic + k.key.kind;
      const t = panel(`${flat7}/${five}`, k, 'intermediate');
      expect(t, k.keyName).toContain(`(${five}9sus4 → ${five}9 → ${home})`);
    }
  });
});
