// What the chord panel claims about a chord in the home key (src/view/chordRead.ts): swept over every chord,
// key and level, so a statement is checked wherever it can be shown.
import { describe, expect, it } from 'vitest';
import { readChord, type TypedChord } from '../src/models/chordText';
import { LEVELS, degreeName, jobIn, keySpelling, readIn, saysLess, type ChordCtx } from '../src/view/chordRead';
import { pcOf, plainName, spellUp } from '../src/models/note';
import { triadAt } from '../src/view/theory';
import { inKey } from '../src/view/transitions';
import { homeMap } from '../src/view/homeMap';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const ctx = (tonic: string, kind: '' | 'm'): ChordCtx => ({ key: { tonic, kind }, keyName: `${tonic} ${kind ? 'minor' : 'major'}`, homeName: tonic + kind, triad: null, row: null });
const KEYS = [ctx('C', ''), ctx('A', 'm')];
const claims = (c: TypedChord, k: ChordCtx, lv: (typeof LEVELS)[number]) => {
  const r = readIn(c, k, lv);
  return [r.job ? `numeral ${r.job.num}` : '', ...[...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs].map(m => m.term),
    ...r.colors.map(x => x.name)].filter(Boolean);
};

describe('SAY-1: notes that spell no named chord get their notes and intervals only (K38)', () => {
  // every 3- and 4-note set on C, from the twelve pitch classes
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const sets: string[][] = [];
  for (let a = 1; a < 12; a++) for (let b = a + 1; b < 12; b++) {
    sets.push(['C', NAMES[a], NAMES[b]]);
    for (let d = b + 1; d < 12; d++) sets.push(['C', NAMES[a], NAMES[b], NAMES[d]]);
  }

  it('every 3- and 4-note set on C with no name, in any inversion, claims no numeral, role or move', () => {
    let unnamed = 0;
    const bad: string[] = [];
    for (const s of sets) {
      const c = read(s.join(' '));
      if (!c.unnamed) continue;      // (named by a standard symbol the panel has no type for, C E F G as Cadd11: held to SAY-3)
      unnamed++;
      expect(saysLess(c), s.join(' ')).toBe(true);
      for (const k of KEYS) for (const lv of LEVELS) { const x = claims(c, k, lv); if (x.length) bad.push(`${s.join(' ')} in ${k.keyName} (${lv}): ${x.slice(0, 3).join('; ')}`); }
    }
    expect(bad.slice(0, 5)).toEqual([]);
    // 55 three-note and 165 four-note sets on C; the named ones (C E G, C E♭ G, C F G, A C E as Am …) are read in full
    expect(unnamed).toBeGreaterThan(150);
  });

  it('the audit’s examples: C D♭ D, the open strings, C F♯ B F', () => {
    for (const s of ['C Db D', 'E A D G B', 'C F# B F']) {
      const c = read(s);
      expect(c.type, s).toBeUndefined();
      for (const k of KEYS) for (const lv of LEVELS) expect(claims(c, k, lv), `${s} in ${k.keyName} (${lv})`).toEqual([]);
    }
  });

  it('notes that do spell a named chord, in any inversion, are read in full', () => {
    for (const s of ['C E G', 'E G C', 'G B D F', 'B D F A', 'A C E G']) {
      const c = read(s);
      expect(saysLess(c), s).toBe(false);
      expect(readIn(c, KEYS[0], 'intermediate').job?.num, s).toBeTruthy();
    }
  });
});

describe('SAY-3: a role is shown only where its premises hold (K40, K42)', () => {
  // every kind of symbol the Chord box reads: the panel's types, their common alterations and extensions, chords the
  // panel has no type for, and slash chords over a chord tone and over a note outside the chord
  const SYMS = ['', 'm', '7', 'maj7', 'm7', 'sus4', 'sus2', '6', 'm6', 'add9', '°', 'ø7', '°7', '+', '9', 'maj9', 'm9', '7♭9', '13',
    '5', '7sus4', 'mMaj7', '69', 'm11', 'maj13', '7♯9', '7♭5', '7♯5', '+7', 'maj7♯5', 'maj7♯11', '9♯11', '13♭9', '7♯9♯5',
    'maj7♯5♭9♯11', 'maj7♯5/3', 'add4', 'add11', 'madd11', 'add9add11', 'madd9add11', 'm7♭5', '7no3', 'sus4add9', '7/3', '/5', 'm7/♭7', '7/♯4', '/2', 'm/♯4', 'maj7/♭2'];
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  // a slash part written as a degree above the root ('7/3' is C7/E), so the sweep moves with the root
  const STEP: Record<string, [number, number]> = { '3': [2, 4], '5': [4, 7], '♭7': [6, 10], '♯4': [3, 6], '2': [1, 2], '♭2': [1, 1] };
  const sym = (root: string, s: string) => { const [q, b] = s.split('/'); return root + q + (b ? '/' + spellUp(root, ...STEP[b]) : ''); };
  const has = (c: TypedChord, d: string) => c.formula.includes(d);
  /** what each role needs the chord to have */
  const needs = (head: string): ((c: TypedChord) => boolean) => {
    if (/^V of /.test(head)) return c => has(c, '3') && !has(c, '7');                         // a dominant: a major 3rd, no major 7th
    if (/^(Parallel minor|Minor iv|Mixolydian v)/.test(head)) return c => has(c, '♭3') && has(c, '5');   // a minor triad
    if (/^(Borrowed|Neapolitan|Picardy|Dorian IV|The minor key’s dominant)/.test(head)) return c => has(c, '3') && has(c, '5');  // a major triad
    return () => true;
  };
  const chords: TypedChord[] = [];
  for (const r of ROOTS) for (const s of SYMS) { const x = readChord(sym(r, s)); if (!x.ok) throw new Error(`${sym(r, s)}: ${x.error}`); chords.push(x.chord); }
  /** a bass note that is not one of the chord's own notes: read the chord without its slash and look */
  const foreignBass = (c: TypedChord) => !!c.bass && !read(c.name.replace(/\/[^/]+$/, '')).notes.some(n => pcOf(n) === pcOf(c.bass!));

  it('no role line names a quality the chord lacks, in C major and A minor, at every level', () => {
    const bad: string[] = [];
    for (const c of chords) for (const k of KEYS) for (const lv of LEVELS) {
      const j = jobIn(c, k, lv);
      for (const w of j?.why ?? []) if (!needs(w.head)(c)) bad.push(`${c.name} in ${k.keyName} (${lv}): "${w.head}"`);
    }
    expect([...new Set(bad)].slice(0, 8)).toEqual([]);
  });

  it('a chord the panel has no type for gets no role from its root’s triad (Cmaj7♯5♭9♯11 is no secondary dominant)', () => {
    const bad: string[] = [];
    for (const c of chords) {
      if (c.type || c.bass) continue;
      const dominant = has(c, '3') && has(c, '♭7'), minor7 = has(c, '♭3') && has(c, '5') && has(c, '♭7');
      if (dominant || minor7) continue;    // a 7th chord with tensions is read as its family: C7♯9 is a dominant 7th
      for (const k of KEYS) { const j = jobIn(c, k, 'advanced'); if (j?.why.length || j?.role) bad.push(`${c.name} in ${k.keyName}: ${j.why.map(w => w.head).join(', ') || j.role?.role}`); }
    }
    expect(bad.slice(0, 8)).toEqual([]);
    expect(readIn(read('Cmaj7♯5♭9♯11'), KEYS[0], 'advanced').job?.why).toEqual([]);
  });

  it('a bass note outside the chord removes the role and the moves written for the plain chord (G7/C♯ is not V7 → I)', () => {
    const g = read('G7/C♯');
    for (const lv of LEVELS) {
      const r = readIn(g, KEYS[0], lv);
      expect(r.job?.why, lv).toEqual([]);
      expect(r.job?.role, lv).toBeUndefined();
      expect(r.job?.num, lv).toBe('');
      expect([...r.goes, ...r.leads].map(m => m.term), lv).toEqual([]);
    }
    const bad: string[] = [];
    let n = 0;
    for (const c of chords) if (foreignBass(c) && ++n)
      for (const k of KEYS) { const r = readIn(c, k, 'advanced'); if (r.job?.why.length || r.job?.num || r.goes.length || r.leads.length) bad.push(`${c.name} in ${k.keyName}`); }
    expect(bad.slice(0, 8)).toEqual([]);
    // (a major triad over the note a whole step above its root, C/D, is read as the sus chord on its bass, D9sus4 without
    // its 5th, and is no foreign bass: decision 32)
    expect(n).toBe(3 * 12);
    expect(chords.filter(c => c.written && /\/[A-G][♯♭]?$/.test(c.written) && /9sus4$/.test(c.name)).length).toBe(12);
    // a bass that is a chord tone keeps them: G7/B is V7 in first inversion
    expect(readIn(read('G7/B'), KEYS[0], 'intermediate').goes.length).toBeGreaterThan(0);
  });

  it('absence is shown as absence: the panel never says "no standard role"', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/view/chordPanel.ts', 'src/view/chordRead.ts', 'src/view/transitions.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/no standard role|leads here naturally/i);
  });
});

describe('K39: a diminished 7th is read by where its notes lead', () => {
  // A diminished 7th is four notes a minor 3rd apart, so each can be a leading tone: it is vii°7 of the chords whose
  // roots lie a half step above its notes. There are three such chords, each with four names (C♯°7 = E°7 = G°7 = B♭°7,
  // leading to D, F, A♭ and B). Its targets are the key's major and minor triads (a minor key's V too) on those roots.
  const TONICS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MINOR = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const ALL = [...TONICS.map(t => ctx(t, '')), ...MINOR.map(t => ctx(t, 'm'))];
  const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  // (its own reading; a progression in use can add a change of its own, F♯°7 → C in I7–IV7–♯iv°7–I, tested in progressions.test.ts)
  const own = (name: string, k: ChordCtx, lv: 'intermediate' | 'advanced' = 'advanced') => readIn(read(name), k, lv).goes.filter(g => g.term === 'Leading-tone diminished 7th');
  const targets = (name: string, k: ChordCtx) => own(name, k).map(g => g.other.name);

  it('the four names of one chord list the same targets, in every key', () => {
    const bad: string[] = [];
    for (const k of ALL) for (let cls = 0; cls < 3; cls++) {
      const names = ROOTS.filter((_, i) => i % 3 === cls).map(r => r + '°7');
      const sets = names.map(n => targets(n, k).slice().sort().join(' '));
      if (new Set(sets).size > 1) bad.push(`${k.keyName}: ${names.map((n, i) => `${n} → ${sets[i] || '–'}`).join('; ')}`);
    }
    expect(bad.slice(0, 4)).toEqual([]);
  });

  it('every target is a major or minor triad of the key a half step above one of its notes, spelled from its leading tone', () => {
    const bad: string[] = [];
    for (const k of ALL) for (const r of ROOTS) {
      const c = read(r + '°7');
      for (const g of own(c.name, k)) {
        const lt = c.notes.find(n => (pcOf(n) + 1) % 12 === pcOf(g.other.root));
        const q = g.other.name.slice(g.other.root.length);
        if (!lt || !(q === '' || q === 'm')) bad.push(`${k.keyName}: ${c.name} → ${g.other.name}`);
        if (!/^vii°7/.test(g.nums ?? '')) bad.push(`${k.keyName}: ${c.name} → ${g.other.name} reads "${g.nums}"`);
      }
    }
    expect(bad.slice(0, 6)).toEqual([]);
  });

  it('in C major, C♯°7 and G°7 lead to Dm (as C♯°7) and F (as E°7); B°7 is the key’s vii°7, first', () => {
    for (const n of ['C♯°7', 'G°7']) {
      const g = readIn(read(n), KEYS[0], 'intermediate').goes;
      expect(g.map(x => [x.other.name, x.nums]), n).toEqual([['Dm', 'vii°7/ii → ii'], ['F', 'vii°7/IV → IV']]);
      expect(g.map(x => x.why)).toEqual([expect.stringMatching(/^As C♯°7 \(C♯ E G B♭\)/), expect.stringMatching(/^As E°7 \(E G B♭ D♭\)/)]);
    }
    const b = readIn(read('B°7'), KEYS[0], 'intermediate').goes;
    expect(b.map(x => [x.other.name, x.nums])).toEqual([['C', 'vii°7 → I'], ['Am', 'vii°7/vi → vi']]);
    expect(b[0].home).toBe(true);
    // the typed root's own target comes first: E°7 leads to F before Dm
    expect(targets('E°7', KEYS[0])).toEqual(['F', 'Dm']);
  });

  it('in A minor, G♯°7 is the key’s own leading-tone 7th: vii°7 → i', () => {
    const g = readIn(read('G♯°7'), KEYS[1], 'intermediate').goes;
    expect(g[0].other.name).toBe('Am');
    expect(g[0].nums).toBe('vii°7 → i');
  });

  it('every one reaches a chord of the key, in every key, and none is read as "Mixolydian v"', () => {
    // in C major the three are C♯°7 (→ Dm, F), C°7 (→ Em, G) and B°7 (→ C, Am); in A minor C♯°7 (→ Dm, F), C°7 (→ E,
    // Em, G) and B°7 (→ Am, C); every other key is one of these moved, so each has at least one target
    for (const k of ALL) for (const r of ROOTS) {
      const c = read(r + '°7'), rd = readIn(c, k, 'advanced');
      expect(rd.goes.length, `${c.name} in ${k.keyName}`).toBeGreaterThan(0);
      expect(rd.job?.why.map(w => w.head) ?? [], `${c.name} in ${k.keyName}`).not.toContain('Mixolydian v');
    }
  });
});

describe('K37, K34: a minor key’s dominants, treated one way (decision 4), in all 12 minor keys', () => {
  const MINOR = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const up = (t: string, s: number, f: number) => spellUp(t, s, f);
  it('V uses the raised 7th, the leading tone; v and VII have none, and VII is also V of III', () => {
    for (const t of MINOR) {
      const k = ctx(t, 'm'), lt = up(t, 6, 11);
      for (const s of ['', '7']) {
        const V = jobIn(read(up(t, 4, 7) + s), k, 'intermediate')!;
        expect(V.num, `${t} minor`).toBe('V' + s);
        expect(V.fn).toBe('dominant');
        expect(V.note, `${t} minor V${s}`).toBe(`Uses the raised 7th, ${lt}: the leading tone, a half step under ${t}.`);
      }
      const v = jobIn(read(up(t, 4, 7) + 'm'), k, 'intermediate')!, VII = jobIn(read(up(t, 6, 10)), k, 'intermediate')!;
      expect(v.note, `${t} minor v`).toMatch(/^No leading tone: a weak, modal pull home/);
      expect(VII.note, `${t} minor VII`).toBe(`No leading tone: a weak, modal pull home. It is also V of ♭III (${up(t, 6, 10)} → ${up(t, 2, 3)}).`);
    }
  });
  it('VI stands in for i (two notes shared), which is why V → VI is the deceptive cadence', () => {
    for (const t of MINOR) {
      const k = ctx(t, 'm');
      const i = readIn(read(t + 'm'), k, 'intermediate').subs.map(s => s.other.name);
      const VI = readIn(read(up(t, 5, 8)), k, 'intermediate').subs.map(s => s.other.name);
      expect(i, `${t} minor: i`).toContain(up(t, 5, 8));
      expect(VI, `${t} minor: VI`).toContain(t + 'm');
    }
  });
});

describe('SPELL-2: one spelling rule in every section (K29, K30)', () => {
  // all 24 keys; the key's triads and 7ths, then chords from outside it, typed as players write them
  const TONICS: [string, '' | 'm'][] = [...['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].map((t): [string, '' | 'm'] => [t, '']),
    ...['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'].map((t): [string, '' | 'm'] => [t, 'm'])];
  const MAJ: [number, number, string][] = [[0, 0, ''], [1, 2, 'm'], [2, 4, 'm'], [3, 5, ''], [4, 7, '7'], [5, 9, 'm'], [6, 11, 'ø7'], [5, 8, ''], [6, 10, ''], [1, 1, ''], [2, 4, '7'], [5, 9, '7']];
  const MIN: [number, number, string][] = [[0, 0, 'm'], [1, 2, 'ø7'], [2, 3, ''], [3, 5, 'm'], [4, 7, '7'], [5, 8, ''], [6, 10, ''], [1, 1, ''], [0, 0, '']];
  const rows = (r: ReturnType<typeof readIn>) => Object.entries({ goes: r.goes, leads: r.leads, smooth: r.smooth, steps: r.steps, rare: r.rare, chroma: r.chroma, subs: r.subs });

  it('no section lists one chord twice, and no row names a root players do not write', () => {
    const dup: string[] = [], odd: string[] = [];
    for (const [t, k] of TONICS) {
      const key = ctx(t, k);
      for (const [st, fr, sym] of k ? MIN : MAJ) {
        const root = spellUp(t, st, fr), c = read((inKey(key.key, [root]) ? root : plainName(root)) + sym);
        for (const lv of LEVELS) for (const [sec, l] of rows(readIn(c, key, lv))) {
          const seen = new Set<string>();
          for (const m of l) {
            const id = `${pcOf(m.other.root)}|${m.other.name.slice(m.other.root.length)}`;
            if (seen.has(id)) dup.push(`${c.name} in ${key.keyName} (${lv}), ${sec}: ${m.other.name}`); seen.add(id);
            const r = m.other.root;
            // (or the key's own letter for the degree it numbers, C♭ for ♭VII of D♭: RR2D3)
            if (plainName(r) !== r && !inKey(key.key, [r]) && degreeName(m.other, key.key) !== r) odd.push(`${c.name} in ${key.keyName} (${lv}), ${sec}: ${m.other.name}`);
            for (const v of m.moves) expect(m.other.notes, `${m.other.name}`).toContain(m.dir === 'out' ? v.to : v.from);
          }
        }
      }
    }
    expect(dup.slice(0, 5)).toEqual([]);
    expect(odd.slice(0, 5)).toEqual([]);
  }, 240000);

  it('the audit’s cases: the tritone substitute of E♭7 in A♭ major is A7, of B♭7 in E♭ major E7', () => {
    const sub = (s: string, t: string) => readIn(read(s), ctx(t, ''), 'advanced').subs.find(m => m.term === 'Tritone substitute');
    expect(sub('Eb7', 'A♭')?.other.name).toBe('A7');
    expect(sub('Eb7', 'A♭')?.nums).toBe('♭II7');
    expect(sub('Bb7', 'E♭')?.other.name).toBe('E7');
    expect(sub('G7', 'C')?.other.name).toBe('D♭7');
  });
});

describe('THEORY-3: borrowed ♭VI and ♭II say where they go (K32)', () => {
  const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const named = (r: string, k: ChordCtx) => (inKey(k.key, [r]) ? r : plainName(r));
  // (read as the panel reads a typed chord: in the key's spelling where the key writes it on another letter, RR2D3)
  const asKey = (s: string, k: ChordCtx) => keySpelling(read(s), k.key) ?? read(s);
  const goes = (s: string, k: ChordCtx, lv: (typeof LEVELS)[number]) => readIn(asKey(s, k), k, lv).goes.map(g => `${g.nums} ${pcOf(g.other.root)}${g.other.name.slice(g.other.root.length)}`);

  it('in every major key, from Intermediate: ♭VI → V, ♭VI → ♭VII, ♭VI → I and ♭II → V, to the right chords', () => {
    for (const t of MAJORS) {
      const k = ctx(t, ''), V = pcOf(spellUp(t, 4, 7)), bVII = pcOf(spellUp(t, 6, 10)), I = pcOf(t);
      const bVI = named(spellUp(t, 5, 8), k), bII = named(spellUp(t, 1, 1), k);
      for (const lv of ['intermediate', 'advanced'] as const) {
        const g6 = goes(bVI, k, lv), g2 = goes(bII, k, lv);
        expect(g6, `${bVI} in ${t} (${lv})`).toEqual(expect.arrayContaining([`♭VI → V ${V}`, `♭VI → ♭VII ${bVII}`, `♭VI → I ${I}`]));
        expect(g2, `${bII} in ${t} (${lv})`).toContain(`♭II → V ${V}`);
      }
      expect(goes(bVI, k, 'beginner').filter(x => x.startsWith('♭VI → V ')), `${bVI} in ${t} (beginner)`).toEqual([]);
    }
  });

  it('a borrowed chord typed as players write it is numbered by its degree, and its rows use the key’s letters', () => {
    const k = ctx('D♭', ''), num = (s: string) => readIn(asKey(s, k), k, 'intermediate').job?.num;
    // A for B𝄫 (♭VI), D for E𝄫 (♭II), B for C♭ (♭VII), E for F♭ (♭III); a tritone above the tonic has no numeral
    // (decision 23: no analyst writes ♯IV or ♭V for it)
    expect(['A', 'D', 'B', 'E', 'G'].map(num)).toEqual(['♭VI', '♭II', '♭VII', '♭III', '']);
    expect(readIn(read('F#'), ctx('C', ''), 'intermediate').job?.num).toBe('');
    // B up a whole step in D♭ lands on D♭m, i of the parallel minor, not C♯m
    // (B is read as the key writes it, C♭; A, whose letter B𝄫 no player writes, keeps its name and its pitch's numeral)
    expect(readIn(asKey('B', k), k, 'intermediate').goes.map(g => `${g.nums} ${g.other.name}`)).toContain('♭VII → i D♭m');
    expect(readIn(asKey('A', k), k, 'intermediate').goes.map(g => `${g.nums} ${g.other.name}`)).toEqual(
      expect.arrayContaining(['♭VI → V A♭', '♭VI → ♭VII C♭', '♭VI → I D♭']));
  });

  it('the voice leading the rows say: A♭ → G every voice down a half step; A♭ → C holds C, A♭ → G, E♭ → E', () => {
    const r = readIn(read('Ab'), ctx('C', ''), 'intermediate').goes;
    const toV = r.find(g => g.nums === '♭VI → V')!, home = r.find(g => g.nums === '♭VI → I')!;
    expect(toV.moves.map(v => `${v.from}${v.to}${v.frets}`).sort()).toEqual(['A♭G-1', 'CB-1', 'E♭D-1']);
    expect([home.held, home.moves.map(v => `${v.from}${v.to}${v.frets}`).sort()]).toEqual([['C'], ['A♭G-1', 'E♭E1']]);
  });
});

describe('THEORY-4: an augmented 2nd in a voice is said, from Intermediate (K16, decision 1)', () => {
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const LETTERS = 'CDEFGAB';
  const isAug2 = (v: { from: string; to: string; frets: number }) => Math.abs(v.frets) === 3 && [1, 6].includes((LETTERS.indexOf(v.to[0]) - LETTERS.indexOf(v.from[0]) + 7) % 7);
  const all = (r: ReturnType<typeof readIn>) => [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs];

  it('in every minor key, ii° → V says it, in the ii° panel and in V’s "What leads here"', () => {
    for (const t of MINORS) {
      const k = ctx(t, 'm'), ii = spellUp(t, 1, 2) + '°', V = spellUp(t, 4, 7), b6 = spellUp(t, 5, 8), lt = spellUp(t, 6, 11);
      const line = `${b6} → ${lt} is an augmented 2nd. In part-writing ${b6} falls to ${V} and the leading tone is reached from above.`;
      for (const lv of ['intermediate', 'advanced'] as const) {
        const out = readIn(read(ii), k, lv).goes.find(g => g.nums === 'ii° → V');
        expect(out?.why, `${ii} in ${t} minor (${lv})`).toContain(line);
        const into = readIn(read(V), k, lv).leads.find(g => g.nums === 'ii° → V');
        expect(into?.why, `${V} in ${t} minor (${lv})`).toContain(line);
      }
      expect(readIn(read(ii), k, 'beginner').goes.find(g => g.nums === 'ii° → V')?.why ?? '', `${ii} in ${t} minor (beginner)`).not.toContain('augmented 2nd');
    }
  });

  it('no row without an augmented 2nd says it, and every row with one does (24 keys, the key’s chords)', () => {
    const wrong: string[] = [];
    for (const [t, kind] of [...['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].map(x => [x, ''] as const), ...MINORS.map(x => [x, 'm'] as const)]) {
      const k = ctx(t, kind);
      const chords = kind ? [['', 'm', 0, 0], ['°', '', 1, 2], ['', '', 2, 3], ['m', '', 3, 5], ['', '', 4, 7], ['7', '', 4, 7], ['', '', 5, 8], ['', '', 6, 10]] as const
        : [['', '', 0, 0], ['m', '', 1, 2], ['m', '', 2, 4], ['', '', 3, 5], ['7', '', 4, 7], ['m', '', 5, 9], ['°', '', 6, 11]] as const;
      for (const [sym, , st, fr] of chords) {
        const c = read(spellUp(t, st, fr) + sym);
        for (const m of all(readIn(c, k, 'intermediate'))) {
          const has = m.moves.some(isAug2), says = (m.why ?? '').includes('augmented 2nd');
          if (has !== says) wrong.push(`${c.name} in ${t}${kind}: ${m.nums ?? ''} ${m.other.name} (${has ? 'has one, unsaid' : 'says one, has none'})`);
        }
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });
});

describe('THEORY-3: the German 6th only on ♭6, spelled from it (the fresh read of RR2, RA1)', () => {
  const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const ger = (s: string, k: ChordCtx) => readIn(read(s), k, 'advanced').goes.find(g => g.nums === 'Ger+6 → V');
  it('VI7 of a major key (A7 in C, V7/ii: A–F♯ is a major 6th) has no German 6th row', () => {
    for (const t of MAJORS) { const s = spellUp(t, 5, 9) + '7'; expect(ger(s, ctx(t, '')), `${s} in ${t}`).toBeUndefined(); }
  });
  it('♭VI7 of every major key and VI7 of every minor key has it, its augmented 6th spelled ♭6–♯4', () => {
    for (const [t, k] of [...MAJORS.map(x => [x, ''] as const), ...MINORS.map(x => [x, 'm'] as const)]) {
      const key = ctx(t, k), b6 = spellUp(t, 5, 8), s = (inKey(key.key, [b6]) ? b6 : plainName(b6)) + '7';
      const g = ger(s, key), aug = `${b6}–${spellUp(t, 3, 6)}`.replace(/♭♭/g, '𝄫').replace(/♯♯/g, '𝄪');
      expect(g?.why, `${s} in ${t}${k}`).toContain(`the augmented 6th ${aug}`);
    }
    // D♭ major: typed A7, spelled B𝄫 D♭ F♭ G
    expect(ger('A7', ctx('D♭', ''))?.why).toContain('Heard as A7, but spelled B𝄫 D♭ F♭ G: the augmented 6th B𝄫–G');
  });
});

describe('THEORY-3: no cadence closes on a diminished chord (the fresh read of RR2, RA2)', () => {
  const T: [string, '' | 'm'][] = [...['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].map((t): [string, '' | 'm'] => [t, '']),
    ...['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'].map((t): [string, '' | 'm'] => [t, 'm'])];
  it('a °, °7 or ø7 on the tonic’s root: no cadence and no dominant leads to it, at any level, in any key', () => {
    const bad: string[] = [];
    for (const [t, k] of T) for (const sym of ['°', '°7', 'ø7']) for (const lv of LEVELS) {
      const c = read(t + sym);
      for (const m of readIn(c, ctx(t, k), lv).leads) if (/cadence|Tritone substitute/i.test(m.term) || /^(V|subV|♭II)7? →/.test(m.nums ?? ''))
        bad.push(`${c.name} in ${t}${k} (${lv}): ${m.nums} ${m.term}`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('the tonic itself keeps them: V7 → I in C, V7 → i in A minor', () => {
    expect(readIn(read('C'), ctx('C', ''), 'intermediate').leads.map(m => m.nums)).toContain('V7 → I');
    expect(readIn(read('Am'), ctx('A', 'm'), 'intermediate').leads.map(m => m.nums)).toContain('V7 → i');
  });
});

describe('SPELL-2: a minor key’s raised 7th names only its leading-tone chords (the fresh read of RR2, RA3)', () => {
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  it('in every minor key subV7/VII, leading into VII, sits a letter above it (A♭7 → G in A minor), as players write it', () => {
    for (const t of MINORS) {
      const k = ctx(t, 'm'), VII = spellUp(t, 6, 10), want = plainName(spellUp(VII, 1, 1));
      const sub = readIn(read(VII), k, 'advanced').leads.find(m => m.nums?.startsWith('subV7/'));
      expect(sub?.other.root, `subV7/VII in ${t} minor`).toBe(want);
    }
  });
  it('F in A minor: its chromatic mediant a major 3rd down is D♭, up is A♭, never G♯', () => {
    const r = readIn(read('F'), ctx('A', 'm'), 'advanced').chroma.map(m => m.other.name);
    expect(r.some(n => n.startsWith('G♯'))).toBe(false);
  });
  it('the leading-tone chords keep the raised 7th’s letter: G♯°7 in A minor goes to Am', () => {
    expect(readIn(read('G#°7'), ctx('A', 'm'), 'intermediate').goes.map(g => g.other.name)).toContain('Am');
  });
});

describe('THEORY-2: a diminished 7th the key does not hold is not its triad’s job (the fresh read of RR2, RA6)', () => {
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  it('in every minor key, ii°7 (with ♭♭7, the key’s vii°7 respelled) is never led into as a predominant', () => {
    for (const t of MINORS) {
      const k = ctx(t, 'm'), s = plainName(spellUp(t, 1, 2)) + '°7';
      for (const lv of LEVELS) expect(readIn(read(s), k, lv).leads.map(m => m.term).join(' '), `${s} in ${t} minor (${lv})`).not.toMatch(/predominant/i);
    }
  });
  it('the key’s own vii°7 keeps what leads to it (G♯°7 in A minor)', () => {
    expect(readIn(read('G#°7'), ctx('A', 'm'), 'intermediate').goes.map(g => g.nums)).toContain('vii°7 → i');
  });
});

describe('SAY-3: lines written for a triad only where the chord is that triad (the fresh read of RR2, RR2.21)', () => {
  const C = ctx('C', ''), Am = ctx('A', 'm');
  const heads = (s: string, k: ChordCtx) => jobIn(read(s), k, 'intermediate')?.why.map(w => w.head) ?? [];
  it('RA8: no Neapolitan, Picardy, borrowed ♭III/♭VI or minor-key dominant reading on a 7th chord that is not one', () => {
    expect(heads('Db7', C)).not.toContain('Neapolitan');
    expect(heads('Db', C)).toContain('Neapolitan');
    expect(heads('A7', Am)).not.toContain('Picardy third');
    expect(heads('A', Am)).toContain('Picardy third');
    expect(heads('Emaj7', Am).join()).not.toMatch(/dominant/);
    for (const s of ['Ab7', 'Eb7']) expect(heads(s, C).join(), s).not.toMatch(/^Borrowed|,Borrowed/);
    expect(heads('Ab', C)).toContain('Borrowed ♭VI');
    expect(heads('Bb7', C)).toContain('Borrowed ♭VII');        // ♭VII7 → I, the backdoor, holds with the 7th
  });
  it('RA9: a sus, augmented or dominant 7th on the tonic is not home; a suspension’s first row is its resolution', () => {
    for (const s of ['Csus4', 'Csus2', 'C+', 'C7']) expect(jobIn(read(s), C, 'beginner')?.isHome, s).toBe(false);
    expect(jobIn(read('C'), C, 'beginner')?.isHome).toBe(true);
    expect(jobIn(read('Cmaj7'), C, 'beginner')?.isHome).toBe(true);
    for (const s of ['Csus4', 'Csus2']) expect(readIn(read(s), C, 'beginner').goes[0]?.term, s).toBe('Suspension');
    expect(readIn(read('C7'), C, 'advanced').leads.map(m => m.term).join()).not.toMatch(/cadence/i);
    expect(readIn(read('C+'), C, 'advanced').goes.map(m => m.term).join()).not.toMatch(/Departure|Passing chord/);
  });
  it('RA10: the borrowed ♭VI rows only on the ♭VI triad', () => {
    for (const s of ['Ab+', 'Absus4', 'Abmaj7']) expect(readIn(read(s), C, 'intermediate').goes.map(g => g.term).join(), s).not.toMatch(/Borrowed ♭VI|Aeolian cadence/);
    expect(readIn(read('Ab'), C, 'intermediate').goes.map(g => g.nums)).toContain('♭VI → V');
  });
  it('RA13: a maj7♯5 is no secondary dominant', () => {
    expect(readIn(read('Cmaj7#5'), C, 'advanced').goes.map(g => g.term).join()).not.toMatch(/Secondary dominant/);
  });
  it('RA19: the P, R, L lines are said of the triad, not of its 7th chord', () => {
    const tri = { ...Am, triad: triadAt('dn', -1, 0) };
    expect(readIn(read('Am'), tri, 'intermediate').smooth.every(m => !!m.why)).toBe(true);
    // (what is said of the 7th chord is its root's motion, true of it too; and swapping one note is a triad's: Am7 → F moves two, F376)
    for (const m of readIn(read('Am7'), tri, 'intermediate').smooth) { expect(m.why ?? '').toMatch(/^$|^The root (falls|rises) a (major|minor) 3rd\.$/); expect(m.term).not.toBe('Leading-tone exchange'); }
  });
});

describe('THEORY-3: where it goes, the backdoor and the home first (the fresh read of RR2, RR2.22)', () => {
  const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  it('RA11: ♭VII7 in every major key goes first to I, the backdoor cadence, its ♭6 falling to 5', () => {
    for (const t of MAJORS) {
      const k = ctx(t, ''), b7 = spellUp(t, 6, 10), s = (inKey(k.key, [b7]) ? b7 : plainName(b7)) + '7';
      const g = readIn(read(s), k, 'beginner').goes[0];
      expect([g?.nums, g?.term, pcOf(g?.other.root ?? 'C') === pcOf(t)], `${s} in ${t}`).toEqual(['♭VII7 → I', 'Backdoor cadence', true]);
      expect(g?.moves.some(v => v.frets === -1 && pcOf(v.from) === (pcOf(t) + 8) % 12), `${s} in ${t}: ♭6 falls a half step`).toBe(true);
    }
  });
  it('RA18: in every minor key vii° goes to i before I', () => {
    for (const t of MINORS) {
      const s = plainName(spellUp(t, 6, 11)) + '°', g = readIn(read(s), ctx(t, 'm'), 'intermediate').goes;
      expect(g[0]?.other.name, `${s} in ${t} minor`).toBe(`${t}m`);
    }
  });
  it('RA23: the Dorian IV in a minor key goes back to i, the tonic held', () => {
    for (const t of MINORS) {
      const s = spellUp(t, 3, 5), g = readIn(read(s), ctx(t, 'm'), 'intermediate').goes.find(x => x.nums === 'IV → i');
      expect(g?.held.map(pcOf), `${s} in ${t} minor`).toContain(pcOf(t));
    }
  });
});

describe('THEORY-1, THEORY-4: numerals, voice lines and words after a respelling (the fresh read of RR2, RR2.23)', () => {
  const sub = (s: string, k: ChordCtx) => readIn(read(s), k, 'advanced').subs.find(m => m.term === 'Tritone substitute')?.nums;
  it('RA12: a tritone substitute is numbered by its target: subV7/III for VII7’s in a minor key, ♭II7 onto the tonic', () => {
    for (const t of ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D']) {
      const VII = spellUp(t, 6, 10), k = ctx(t, 'm');
      expect(sub((inKey(k.key, [VII]) ? VII : plainName(VII)) + '7', k), `VII7 in ${t} minor`).toBe('subV7/♭III');   // (one count: decision 26)
    }
    expect(sub('G7', ctx('C', ''))).toBe('♭II7');
    expect(sub('E7', ctx('A', 'm'))).toBe('♭II7');
  });
  it('RA14: no augmented 2nd is named where the app respelled the chord (the Neapolitan in every major key)', () => {
    for (const t of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) {
      const k = ctx(t, ''), N = spellUp(t, 1, 1), s = inKey(k.key, [N]) || plainName(N) === N ? N : plainName(N), r = readIn(read(s), k, 'advanced');
      expect([...r.goes, ...r.leads, ...r.subs].map(m => m.why ?? '').join(' '), `${s} in ${t}`).not.toContain('augmented 2nd');
    }
  });
  it('RA17: the leading-tone chord’s line claims no voice motion its voice line does not show', () => {
    const r = readIn(read('B°'), ctx('C', ''), 'advanced');
    expect([...r.goes, ...r.leads].map(m => m.why ?? '').join(' ')).not.toMatch(/closes (in )?onto/);
  });
  it('RA20: the ♭VI rows name the chord’s notes as its voice line does, and "the parallel minor"', () => {
    const g = readIn(read('A'), ctx('D♭', ''), 'intermediate').goes.find(m => m.nums === '♭VI → V');
    expect(g?.why).toContain('C♯ to C (the leading tone)');
    expect(g?.why).toContain('borrowed from the parallel minor');
    expect(g?.moves.map(v => v.from)).toContain('C♯');
  });
});

describe('THEORY-2: a respelled leading-tone 7th says whose notes it holds (the fresh read of RR2, RA15)', () => {
  it('in every minor key, the °7 on 2, 4 and ♭6 is the key’s vii°7 respelled: said, and its first row is home', () => {
    for (const t of ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D']) {
      const k = ctx(t, 'm'), lt = spellUp(t, 6, 11).replace(/♯♯/g, '𝄪');
      for (const [st, fr] of [[1, 2], [3, 5], [5, 8]]) {
        const r = spellUp(t, st, fr), s = (plainName(r) === r ? r : plainName(r)) + '°7', c = read(s);
        expect(jobIn(c, k, 'intermediate')?.note, `${s} in ${t} minor`).toContain(`the key’s leading-tone 7th, ${lt}°7`);
        expect(readIn(c, k, 'intermediate').goes[0]?.other.name, `${s} in ${t} minor`).toBe(`${t}m`);
      }
    }
  });
});

// RR6.7 (decision 23): a numeral only where standard analysis writes one, by pitch, never by a root's spelling; a row's
// numerals stand as a whole pair; no ♭ or ♯ on i or I; no double accidentals
describe('numerals as analysis writes them (RR6.7)', () => {
  it('in all 24 keys, every numeral the panel shows is one of the standard set', () => {
    const STD = /^(?:[♭♯]?(?:VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i))(?:°|ø)?/;
    const bad: string[] = [];
    const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
    for (const t of NAMES) for (const k of ['', 'm'] as const) for (const r of NAMES) for (const q of ['', 'm', '7', 'm7', 'maj7', '°7', '6']) {
      const c = readChord(r + q); if (!c.ok) continue;
      const rd = readIn(c.chord, ctx(t, k), 'advanced');
      for (const n of [rd.job?.num ?? '', ...[...rd.goes, ...rd.leads].flatMap(m => (m.nums ?? '').split(/ → |\//))])
        if (n && (/^[♭♯][Ii](?![IViv°])/.test(n) || /[♭♯]{2}|𝄪|𝄫/.test(n) || (!STD.test(n) && !/^(Ger\+6|subV7|V7|vii°7)$/.test(n)))) bad.push(`${r}${q} in ${t}${k}: ${n}`);
      if ([...rd.goes, ...rd.leads].some(m => m.nums !== undefined && m.nums.split(' → ').some(x => !x.trim()))) bad.push(`${r}${q} in ${t}${k}: a half pair`);
    }
    expect([...new Set(bad)].slice(0, 10)).toEqual([]);
  }, 240000);

});

describe('one spelling on a row (R7C10, R7D12, R7D4)', () => {
  const rows = (r: ReturnType<typeof readIn>) => [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs];
  it('B in C major, Beginner: its L is D♯m, keeping D♯–F♯ while B falls to A♯ (not E♭m and B → B♭)', () => {
    const t = homeMap(0, '').triangles.find(x => !x.faded && x.row.root === 11 && x.row.kind === '')!;
    const l = readIn(read('B'), { ...ctx('C', ''), triad: triadAt(...t.place), row: t.row }, 'beginner').smooth.find(m => pcOf(m.other.root) === 3)!;
    expect(l.other.name).toBe('D♯m');
    expect(l.moves.map(v => `${v.from} → ${v.to}`)).toEqual(['B → A♯']);
  });
  it('R7D4: a chord typed under the other name of the key’s notes is the key’s chord (C♯ in D♭ is I, Fdim in F♯ vii°)', () => {
    expect(keySpelling(read('C#'), { tonic: 'D♭', kind: '' })?.name).toBe('D♭');
    expect(keySpelling(read('Gb'), { tonic: 'F♯', kind: '' })?.name).toBe('F♯');
    expect(keySpelling(read('Fdim'), { tonic: 'F♯', kind: '' })?.name).toBe('E♯dim');
    expect(keySpelling(read('Db'), { tonic: 'D♭', kind: '' })).toBeNull();      // spelled as the key spells it
    expect(keySpelling(read('F#'), { tonic: 'C', kind: '' })).toBeNull();       // not the key's notes, and no numeral
    // RR2D3, RR2D8: a chord the key numbers on another letter is read as the key writes it, where that takes no double
    // flat or sharp: C♯ in C is ♭II, D♭; B in E♭ is ♭VI, C♭; E in E♭ is ♭II, F♭. A in A♭ (♭II, B𝄫) keeps its name
    expect(keySpelling(read('C#'), { tonic: 'C', kind: '' })?.name).toBe('D♭');
    expect(keySpelling(read('B'), { tonic: 'E♭', kind: '' })?.notes).toEqual(['C♭', 'E♭', 'G♭']);
    expect(keySpelling(read('E'), { tonic: 'E♭', kind: '' })?.name).toBe('F♭');
    expect(keySpelling(read('A'), { tonic: 'A♭', kind: '' })).toBeNull();
    expect(jobIn(keySpelling(read('C#'), { tonic: 'D♭', kind: '' })!, ctx('D♭', ''), 'intermediate')?.isHome).toBe(true);
  });
  it('a chord on the root keeps its name, at every level: D♭7 → D♭7sus4, A♭ → A♭m', () => {
    for (const lv of LEVELS) {
      expect(rows(readIn(read('Db7'), ctx('C', ''), lv)).map(m => m.other.name)).not.toContain('C♯7sus4');
      expect(rows(readIn(read('Ab'), ctx('C', ''), lv)).some(m => /^G♯m/.test(m.other.name))).toBe(false);
    }
  });
  it('in all 24 keys a half-step row’s label is spelled as its voice line is (D♭7 → D♭7sus4: F → G♭)', () => {
    const bad: string[] = [];
    for (const t of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) for (const k of ['', 'm'] as const)
      for (const name of [t + '7', t + 'm7', t + 'maj7', t, t + 'm', t + 'sus4']) {
        const c = readChord(name); if (!c.ok) continue;
        for (const m of readIn(c.chord, ctx(t, k), 'intermediate').steps) if (m.nums && m.moves.length === 1 && m.nums !== `${m.moves[0].from} → ${m.moves[0].to}`) bad.push(`${name} in ${t}${k}: ${m.other.name} ${m.nums} / ${m.moves[0].from} → ${m.moves[0].to}`);
      }
    expect(bad.slice(0, 5)).toEqual([]);
  }, 240000);
});

import { sourcesOf } from '../src/models/facts';
import { plainJob } from '../src/view/plainWords';
describe('borrowed, outside and home, said only where true (RR6.10)', () => {
  it('R7C6: a reading holds only where its scale holds the chord: B♭maj7 in C is no C minor chord, D7 in A minor no A major one', () => {
    const C = { tonic: 'C', kind: '' as const }, Am = { tonic: 'A', kind: 'm' as const };
    const is = (k: typeof C | typeof Am, n: string) => sourcesOf(k, read(n)).map(s => s.is).join(' ');
    expect(is(C, 'Abmaj7')).toBe('borrowed'); expect(is(C, 'FmMaj7')).toBe('');      // E: not in C minor
    expect(is(C, 'Bbmaj7')).toBe('borrowed'); expect(is(Am, 'D7')).toBe('borrowed dominant');      // C Mixolydian; A Dorian's IV7, and V7 of ♭VII
    expect(plainJob(jobIn(read('D7'), ctx('A', 'm'), 'beginner')!, read('D7'), Am)).not.toMatch(/A major/);
  });
  it('R7C5: the home chord with a color note from outside is still home (Am6 in A minor)', () => {
    const j = jobIn(read('Am6'), ctx('A', 'm'), 'intermediate')!;
    expect(j.isHome && !j.inside).toBe(true);
  });
  it('R7C7: the Neapolitan goes to V first, at every level (B♭ in A minor → E)', () => {
    for (const lv of LEVELS) expect(readIn(read('Bb'), ctx('A', 'm'), lv).goes[0]?.other.name, lv).toBe('E');
  });
  it('R7C8, R7C13: Beginner lines carry no numeral, and count borrowed notes by pitch', () => {
    const j = jobIn(read('Em'), ctx('A', 'm'), 'beginner')!;
    expect(plainJob(j, read('Em'), { tonic: 'A', kind: 'm' })).not.toMatch(/\b[IV]+\b/);
    const cs = jobIn(read('C#'), ctx('C', ''), 'beginner')!;
    expect(plainJob(cs, read('C#'), { tonic: 'C', kind: '' })).toMatch(/two notes/);
    const d7 = jobIn(read('D°7'), ctx('C', 'm'), 'beginner')!;
    expect(plainJob(d7, read('D°7'), { tonic: 'C', kind: 'm' })).toMatch(/diminished 7th chord: it leads home/);
  });
  it('R7D15: an outside chord with a color its family lacks takes none of the family’s key moves (DmMaj7 → G is no ii–V)', () => {
    expect(readIn(read('DmMaj7'), ctx('C', ''), 'intermediate').goes.some(m => /ii–V/.test(m.term))).toBe(false);
  });
});
