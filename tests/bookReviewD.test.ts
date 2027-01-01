// Review RR7.1 round 3, pass D (audits/review-rr7r3-d.md): what Chapters 12 to 14 and Breakout B say, held to the code
// that computes it. Breakout B's numbers come from src/core/cd.ts (vl, td, td12, etdFret); the grips from the tuning.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { chord, etdFret, fret, kees, mod, td, td12, vl, type Kind, type Pt } from '../src/core/cd';
import { GRIPS, gripOf, holdable, parseGrip } from '../src/book/keyTheory';
import { TUNING } from '../src/models/pitch';
import { gridsOf } from '../src/book/figures/chordGrids';

const read = (f: string) => readFileSync(`src/book/${f}`, 'utf8');
const brB = read('brB-two-rulers.md'), measures = readFileSync('src/kb/measures.md', 'utf8'), ch12 = read('ch12-the-fourth-note.md'), ch13 = read('ch13-the-key-with-two-movable-notes.md'), ch14 = read('ch14-the-smallest-moves.md');
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pts = (name: string): Pt[] => {
  const m = /^([A-G])([♭♯]?)(m|°)?$/.exec(name)!;
  return chord(mod(PC[m[1]] + (m[2] === '♭' ? -1 : m[2] === '♯' ? 1 : 0), 12), (m[3] ?? '') as Kind);
};
const C = pts('C'), f2 = (x: number) => x.toFixed(2);

describe('Breakout B: the two rulers, as the core computes them (RR3D1, RR3D2, RR3D3, RR3D17)', () => {
  it('RR3D1: a standard account does put E nearer than G (voice leading), and shared notes do not put G first', () => {
    expect(brB).not.toMatch(/None does/);
    expect(brB).not.toMatch(/By all of those/);
    expect(vl(C, pts('E')).total).toBe(2); expect(vl(C, pts('G')).total).toBe(3);
    expect(brB).toContain('E major is 2 frets from C and G is 3');
    const shared = (n: string) => pts(n).map(fret).filter(x => C.map(fret).includes(x)).length;
    expect([shared('G'), shared('E'), shared('Am'), shared('Em')]).toEqual([1, 1, 2, 2]);
    // the keys: G's scale shares six of C's seven notes, E's three; on the circle G is one 5th off, E four
    const scale = (r: number) => [0, 2, 4, 5, 7, 9, 11].map(s => mod(r + s, 12)), common = (r: number) => scale(r).filter(x => scale(0).includes(x)).length;
    expect([common(7), common(4)]).toEqual([6, 3]);
    const fifths = (r: number) => Math.min(mod(r * 7, 12), 12 - mod(r * 7, 12));
    expect([fifths(7), fifths(4)]).toEqual([1, 4]);
    expect(brB).toContain('shares six of C\'s seven notes, and the key of E shares three');
    expect(brB).toContain('G is one step from C and E is four');
    // C, E and A♭: each two flips (VL 2) from the next
    expect([vl(C, pts('A♭')).total, vl(pts('E'), pts('A♭')).total]).toEqual([2, 2]);
    expect(f2(td12(C, pts('E')).total)).toBe('4.74'); expect(f2(td12(C, pts('G')).total)).toBe('4.77');
  });
  it('every row of the table, and the price list, are the core’s numbers', () => {
    const table = (t: string) => [...t.matchAll(/^\| ([A-G][♭♯]?m?) \| (\d) \| (\d+\.\d\d) \|/gm)];
    expect(table(brB).map(r => r[1])).toEqual(['E', 'G', 'Dm', 'Fm']);   // the page keeps four; the reference page has all ten
    expect(table(measures).map(r => r[1])).toEqual(['Am', 'Cm', 'Em', 'E', 'A♭', 'F', 'G', 'Dm', 'Fm', 'B♭']);
    for (const [, name, v, t] of [...table(brB), ...table(measures)]) {
      expect(String(vl(C, pts(name)).total), name).toBe(v);
      expect(f2(td12(C, pts(name)).total), name).toBe(t);
    }
    const prices = [...brB.matchAll(/^\| (?:nothing[^|]*|a [^|]+) \| (\d(?:\.\d\d)?) \|$/gm)].map(m => m[1]);
    expect(prices).toEqual(['0', ...[5, 4, 3, 2, 1, 6].map(k => f2(etdFret[k]))]);
    for (const k of [1, 2, 3, 4, 5]) expect(etdFret[k]).toBeCloseTo(etdFret[12 - k], 9);
  });
  it('TD₁₂ (redefined 2026-12-16): shared notes held, the rest linked at the least fret price; the page says so, and its math holds', () => {
    expect(brB).toContain('A note the two chords share stays where it is, free.');
    expect(brB).toContain('Of all the ways to link them, the app keeps the cheapest.');
    expect(brB).toContain('on the guitar both are one fret, and TD₁₂ counts it once');
    expect(brB).not.toContain('The list prices the moves; it does not choose them.');
    expect(brB).not.toContain('TD₁₂ keeps TD\'s pairing and reprices its moves');
    const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r])));
    // the page's rule, computed apart: hold the shared notes, the least sum over the rest
    const byRule = (name: string) => Math.min(...perms(pts(name).map(fret)).filter(P => C.map(fret).every((x, i) => !P.includes(x) || P[i] === x))
      .map(P => C.map(fret).reduce((s, x, i) => s + (x === P[i] ? 0 : etdFret[mod(P[i] - x, 12)]), 0)));
    for (const n of ['Am', 'Cm', 'Em', 'E', 'A♭', 'F', 'G', 'Dm', 'Fm', 'B♭', 'B°']) expect(td12(C, pts(n)).total, n).toBeCloseTo(byRule(n), 9);
    // C to D minor, as the math section tells it. Pure: F and A pure 4ths over C and E put D at 10/9, (a, b) = (-2, 1);
    // G = (1, 0); G to that D is 3^-3 · 5, odd limit 27; it ties with the whole steps at 7.92. On the frets: 4.81.
    const L3 = Math.log2(3), fourths = kees(-1, 0) * 2 + kees(-3, 1), pure = td(C, pts('Dm'));
    expect(kees(-3, 1)).toBeCloseTo(3 * L3, 9);
    expect(f2(fourths)).toBe('7.92'); expect(f2(pure.total)).toBe('7.92'); expect(fourths).toBeCloseTo(pure.total, 9);
    expect(f2(kees(-1, 0) + 2 * kees(2, 0))).toBe('7.92');
    const dm = td12(C, pts('Dm'));
    expect(f2(dm.total)).toBe('4.81'); expect(f2(3 * etdFret[5])).toBe('4.81');
    expect(dm.moves.map(m => `${m.from}→${m.to}`).sort()).toEqual(['C→F', 'E→A', 'G→D']);
    expect(f2(etdFret[5] + 2 * etdFret[2])).toBe('7.95');
    for (const s of ['three links at 1.60, 4.81 in all', '1.58 + 1.58 + 4.75 = 7.92', '1.58 + 3.17 + 3.17 = 7.92', 'The whole steps cost 7.95, so TD₁₂ is 4.81', '40/27', 'odd limit 27, t = 4.75'])
      expect(measures, s).toContain(s);
    // C to F minor: pure 7.81 (E to A♭ against a pure F minor is 32/25, odd limit 25); on the frets C held, E→A♭ 4 frets
    // (2.37) and G→F 10 frets (3.17): 5.54
    const fm = td(C, pts('Fm')), fm12 = td12(C, pts('Fm'));
    expect(f2(fm.total)).toBe('7.81'); expect([kees(0, -2)].map(f2)).toEqual(['4.64']);
    expect(f2(fm12.total)).toBe('5.54'); expect(fm12.held).toEqual(['C']);
    expect(fm12.moves.map(m => `${m.from}→${m.to}`)).toEqual(['E→A♭', 'G→F']);
    for (const s of ['32/25 (odd limit 25, t = 4.64)', 'the cheapest pairing is 7.81', 'with C held and G to F (3.17), 5.54'])
      expect(measures, s).toContain(s);
    // holding is a rule: free, C to E minor would let the shared E go (C→E, E→B: 2.37 + 1.60 < 4.04)
    expect(etdFret[4] + etdFret[7]).toBeLessThan(etdFret[11]);
    expect(measures).toContain('up 4 frets and then 7 (2.37 + 1.60 = 3.97) costs less than one fret down (4.04)');
  });
  it('every chord of the key is near by TD₁₂: D minor and B° at 4.81, by 4ths and 5ths alone', () => {
    const own = ['Dm', 'Em', 'F', 'G', 'Am', 'B°'];
    expect(own.filter(n => td12(C, pts(n)).total >= 5.5)).toEqual([]);
    for (const n of ['Dm', 'B°']) {
      expect(f2(td12(C, pts(n)).total), n).toBe('4.81');
      expect(pts(n).map(fret).filter(x => C.map(fret).includes(x)), n).toEqual([]);
      expect(td12(C, pts(n)).moves.every(m => [5, 7].includes(mod(m.toF - m.fromF, 12))), n).toBe(true);
    }
    expect(brB).toContain('In C, by TD₁₂, every chord of the key is near');
    expect(brB).toContain('(D minor and B°, both 4.81: each links to C by 4ths and 5ths alone.)');
    expect(brB).not.toContain('remote at 7.95');
  });
});

describe('Chapters 12 to 14 (RR3D4, RR3D5, RR3D6, and the Lows)', () => {
  const midi = (g: string) => parseGrip(g).flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
  it('RR3D4: in the exercise’s three shells, one of the 3 and the 7 stays and the other falls one fret', () => {
    const line = /Play Dm7, G7, Cmaj7 as three-note grips: (\S+) \(D F C\), (\S+) \(G F B\) and (\S+) \(C E B\)/.exec(ch12)!;
    const grips = line.slice(1, 4);
    expect(grips).toEqual(['x535xx', '3x34xx', 'x324xx']);
    for (const g of grips) expect(holdable(parseGrip(g)), g).toBe(true);
    const [dm7, g7, c7] = grips.map(midi);
    expect(dm7.map(m => m % 12)).toEqual([2, 5, 0]); expect(g7.map(m => m % 12)).toEqual([7, 5, 11]); expect(c7.map(m => m % 12)).toEqual([0, 4, 11]);
    // the upper two notes (the 3 and the 7), on strings 4 and 3: F3 C4 → F3 B3 → E3 B3
    expect([dm7, g7, c7].map(x => x.slice(1))).toEqual([[53, 60], [53, 59], [52, 59]]);
    for (const g of grips) expect(parseGrip(g).slice(2, 4).every(f => f !== null), g).toBe(true);
    expect(ch12).not.toContain('x5x56x');
  });
  it('RR3D5: the C6 that "sus-and-six" strums has all four of its notes, the same four as Am7', () => {
    const pcs = (n: string) => [...new Set(gripOf(n).midi.map(m => m % 12))].sort((a, b) => a - b);
    expect(pcs('C6')).toEqual([0, 4, 7, 9]); expect(pcs('Am7')).toEqual(pcs('C6'));
    expect(gripOf('C6').names.join(' ')).toBe('C3 G3 C4 E4 A4'); expect(gripOf('C6').midi[0] % 12).toBe(0); expect(gripOf('Am7').midi[0] % 12).toBe(9);
    expect(holdable(gripOf('C6').frets)).toBe(true);
    expect(GRIPS.C6).toBe('x35555');
    expect(ch12).toContain('Then C6, and the same four notes with A in the bass: Am7.');
  });
  it('RR3D6, RR3D11: the minor settings’ chord table counts the 6 and the 7 the one way, and marks every chord a switch changes', () => {
    expect(ch13).toContain('| Setting | On the 1 | 2 | ♭3 | 4 | 5 | ♭6 or 6 | ♭7 or 7 |');
    expect(ch13).not.toContain('| 5 | 6 | 7 |');
    const row = (n: string) => new RegExp(`^\\| ${n} \\| (Am, i \\|.*)\\|$`, 'm').exec(ch13)![1].split('|').map(s => s.trim());
    const nat = row('natural'), bold = (n: string) => row(n).map((c, i) => (c.startsWith('**') ? i : -1)).filter(i => i >= 0);
    const differs = (n: string) => row(n).map((c, i) => (c.replace(/\*\*/g, '') !== nat[i] ? i : -1)).filter(i => i >= 0);
    for (const n of ['harmonic', 'melodic', 'Dorian']) expect(bold(n), n).toEqual(differs(n));
    expect(differs('harmonic')).toEqual([2, 4, 6]); expect(differs('Dorian')).toEqual([1, 3, 5]);
  });
  it('RR3D9, RR3D12: a chord-grids row can show names without numerals', () => {
    expect(gridsOf(['C', 'C7'], [], 'C').map(r => r.numeral)).toEqual(['I', 'I7']);
    expect(gridsOf(['C', 'C7'], [], 'C', false).map(r => r.numeral)).toEqual(['', '']);
    expect(ch12).toContain('::figure chord-grids chords=C,Cmaj7,C7,Am,Am7 marks=C>B>B♭>A>G numerals=off');
    expect(ch13).toContain('::figure chord-grids chords=Am,AmMaj7,Am7,Am6,Fmaj7 marks=A>G♯>G>F♯>F numerals=off');
  });
  it('RR3D7, RR3D15: the folded series with the key’s own F; a smooth change holds at least one note', () => {
    const fold = (r: number[]) => r.map(n => { while (n % 2 === 0) n /= 2; return n; }).join(' : ');
    expect(fold([36, 45, 54, 64])).toBe('9 : 45 : 27 : 1'); expect(fold([45, 54, 64, 80])).toBe('45 : 27 : 1 : 5');
    expect(ch12).toContain('9 : 45 : 27 : 1 and 45 : 27 : 1 : 5');
    // VL ≤ 2 between three-note chords: at most two notes move, so at least one is held
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as Kind[]) {
      const v = vl(C, chord(r, k));
      if (v.total <= 2) expect(v.pairs.filter(([a, b]) => a === b).length, `${r}${k}`).toBeGreaterThanOrEqual(1);
    }
    expect(vl(C, pts('E')).pairs.filter(([a, b]) => a === b).length).toBe(1);
    expect(ch14).not.toContain('most of the chord is held');
  });
  it('the reference page says where the fret prices come from, and its worked prices hold (F49, F60)', () => {
    expect(measures).toContain('## Where the prices come from');
    expect(brB).toContain('[[kb:measures|The two rulers, VL and TD₁₂]]');   // (F81)
    for (const s of ['log₂ 3 = 1.58', 'log₂ 5 = 2.32', 'log₂ 9 = 3.17', 'log₂ 15 = 3.91', 'p(k) = Σ wᵢ·tᵢ / Σ wᵢ', 'σ = 15¢', 'TD₁₂(X, Y) = the least Σ p('])
      expect(measures, s).toContain(s);
    // the price, recomputed apart from cd.ts: every 3^a·5^b, |a| ≤ 6, |b| ≤ 3, weighted by a 15¢ bell curve and 2^(−2t)
    const cands: { r: string; t: number; c: number }[] = [];
    for (let a = -6; a <= 6; a++) for (let b = -3; b <= 3; b++) {
      const n = (a > 0 ? 3 ** a : 1) * (b > 0 ? 5 ** b : 1), d = (a < 0 ? 3 ** -a : 1) * (b < 0 ? 5 ** -b : 1);
      cands.push({ r: `${n}/${d}`, t: Math.log2(Math.max(n, d)), c: mod(1200 * Math.log2(n / d), 1200) });
    }
    const share = (k: number) => {
      const w = cands.map(x => { const d = Math.min(Math.abs(x.c - 100 * k), 1200 - Math.abs(x.c - 100 * k)); return Math.exp(-d * d / 450) * 2 ** (-2 * x.t); });
      const W = w.reduce((p, x) => p + x, 0);
      return { p: cands.reduce((s, x, i) => s + w[i] * x.t, 0) / W, pct: (r: string) => 100 * w[cands.findIndex(x => x.r === r)] / W };
    };
    for (const k of [2, 5, 6]) expect(share(k).p).toBeCloseTo(etdFret[k], 3);
    expect(measures).toContain(`p(5) = ${f2(etdFret[5])}`); expect(measures).toContain(`p(2) = ${f2(etdFret[2])}`); expect(measures).toContain(`p(6) = ${f2(etdFret[6])}`);
    expect(share(5).pct('1/3').toFixed(1)).toBe('99.5');   // 4/3, folded
    expect(Math.round(share(2).pct('9/1'))).toBe(66); expect(Math.round(share(2).pct('5/9'))).toBe(34);
    expect(Math.round(share(6).pct('1/45'))).toBe(34); expect(Math.round(share(6).pct('9/25'))).toBe(16);
    for (const s of ['takes 99.5 % of the weight', 'share it, 66 % to 34 %', 'take 34 % each', '16 % each']) expect(measures, s).toContain(s);
  });
  it('the reference page: the five groups of interval and their numbers (F57, F60)', () => {
    // inversion keeps the odd limit: fret f and 12 − f share a price; the groups hold whole inversion pairs
    for (let f = 1; f <= 11; f++) expect(etdFret[f]).toBeCloseTo(etdFret[12 - f], 9);
    for (const [p, q] of [[3, 2], [5, 4], [6, 5], [9, 8], [16, 15], [45, 32]]) {
      const odd = (n: number) => { while (n % 2 === 0) n /= 2; return n; }, ol = (a: number, b: number) => Math.max(odd(a), odd(b));
      expect(ol(2 * q, p)).toBe(ol(p, q));
    }
    const rows = [...measures.matchAll(/^\| (3|5|9|15|25 or 45) \| ([^|]+) \| ([\d., ]+) \| ([^|]+) \|$/gm)].map(m => [m[1], m[3].trim()]);
    // the textbooks' categories, one per row (the order beyond them, the tritone last, is the model's own: said under the table)
    expect([...measures.matchAll(/^\| (?:3|5|9|15|25 or 45) \| [^|]+ \| [\d., ]+ \| ([^|]+) \|$/gm)].map(m => m[1].trim())).toEqual(['perfect consonance', 'imperfect consonance', 'mild dissonance', 'sharp dissonance', 'set apart']);
    expect(rows).toEqual([['3', f2(etdFret[5])], ['5', `${f2(etdFret[4])}, ${f2(etdFret[3])}`], ['9', f2(etdFret[2])], ['15', f2(etdFret[1])], ['25 or 45', f2(etdFret[6])]]);
    // the antilogs, the change's product and mean
    const ex = (x: number, d: number) => (2 ** x).toFixed(d);
    expect(measures).toContain(`3.04 for 5 frets, 5.17 for 4, 5.48 for 3, 9.01 for 2, 16.4 for 1 (odd limit 15), and 37.7 for 6`);
    expect([ex(etdFret[5], 2), ex(etdFret[4], 2), ex(etdFret[3], 2), ex(etdFret[2], 2), ex(etdFret[1], 1), ex(etdFret[6], 1)]).toEqual(['3.04', '5.17', '5.48', '9.01', '16.4', '37.7']);
    const G = td12(C, pts('G')).total;
    expect(measures).toContain('2^4.77 = 27.4 = 1 × 3.04 × 9.01'); expect(f2(G)).toBe('4.77'); expect((2 ** G).toFixed(1)).toBe('27.4'); expect((2 ** (G / 3)).toFixed(1)).toBe('3.0');
    expect(measures).toContain('4.81 ÷ 3 = 1.60'); expect((td12(C, pts('Dm')).total / 3).toFixed(2)).toBe('1.60');
    expect(measures).toContain('4.04 ÷ 3 = 1.35'); expect((td12(C, pts('Em')).total / 3).toFixed(2)).toBe('1.35');
    // no ranking claim the textbooks do not make; the word "class" left to set theory's interval classes
    for (const t of [brB, measures]) expect(t).not.toMatch(/from the perfect consonances to the tritone|average class|the fair measure/);
    expect(measures).toContain('Putting it last is this model\'s doing');
  });
  it('the reference page: chords of different sizes, by the covering rule and the sum (decision 41), and V7 to I', () => {
    // the covering rule, computed apart: each note of the larger chord gets one partner in the smaller; a shared note is
    // its own; every note of the smaller is used; the least sum. Equal sizes: TD₁₂ itself
    const cover = (A: number[], B: number[]) => {
      const [X, Y] = A.length >= B.length ? [A, B] : [B, A]; let best = Infinity;
      const rec = (i: number, acc: number, used: number[]) => {
        if (acc >= best) return;
        if (i === X.length) { if (Y.every(y => used.includes(y))) best = acc; return; }
        for (const y of Y.includes(X[i]) ? [X[i]] : Y) rec(i + 1, acc + (X[i] === y ? 0 : etdFret[mod(y - X[i], 12)]), [...used, y]);
      };
      rec(0, 0, []); return best;
    };
    const pc = (n: string) => pts(n).map(fret), with7 = (n: string, z: number) => [...pc(n), z];
    for (const a of ['C', 'Dm', 'Em', 'G', 'C♯m', 'B♭']) for (const b of ['C', 'Am', 'F', 'Fm']) expect(cover(pc(a), pc(b))).toBeCloseTo(td12(pts(a), pts(b)).total, 9);
    const C7 = with7('C', 10), G7 = with7('G', 5);
    expect(f2(cover(pc('C'), C7))).toBe('2.46'); expect(cover(C7, pc('C'))).toBeCloseTo(cover(pc('C'), C7), 12);
    expect(f2(cover(pc('G'), pc('C')))).toBe('4.77'); expect(f2(cover(G7, pc('C')))).toBe('4.81');
    expect(f2(cover(C7, pc('Cm')))).toBe('3.97'); expect(f2(cover(pc('C'), pc('Cm')))).toBe('4.04');
    for (const s of ['C to C7: C, E and G held, G to B♭, 2.46', 'G to C: 4.77', 'G7 to C: G held, B to E, D to G, F to C, 4.81', '3.97 against 4.04 for C to C minor', 'by at most 0.41 (C minor 7th to B, 7.20 against 7.61)', 'one pair in eighteen', 'A mean per move falls in two pairs out of three', 'in most of them (384 of the 648) the total did not fall at all', '2.37 + 1.60 = 3.97', 'C to Gmaj7 is 7.95, but C to G to Gmaj7 is 6.38'])
      expect(measures, s).toContain(s);
    // the counts: dominant, major and minor 7th chords against major and minor triads lacking the 7th
    let n = 0, sum = 0, mean = 0, most = 0;
    for (let r = 0; r < 12; r++) for (const [k, z] of [['', 10], ['', 11], ['m', 10]] as const) for (let t = 0; t < 12; t++) for (const tk of ['', 'm'] as const) {
      const X = chord(r, k).map(fret), Y = chord(t, tk).map(fret), w = mod(r + z, 12);
      if (Y.includes(w)) continue;
      n++; const a = cover(X, Y), b = cover([...X, w], Y);
      if (b < a - 1e-9) sum++; if (b / 4 < a / 3 - 1e-9) mean++; most = Math.max(most, a - b);
    }
    let thin = 0;   // the mean falls while the sum does not: the same cost spread over more moves
    for (let r = 0; r < 12; r++) for (const [k, z] of [['', 10], ['', 11], ['m', 10]] as const) for (let t = 0; t < 12; t++) for (const tk of ['', 'm'] as const) {
      const X = chord(r, k).map(fret), Y = chord(t, tk).map(fret), w = mod(r + z, 12);
      if (Y.includes(w)) continue;
      const a = cover(X, Y), b = cover([...X, w], Y); if (b / 4 < a / 3 - 1e-9 && b >= a - 1e-9) thin++;
    }
    expect(thin).toBe(384);
    expect([n, sum, mean]).toEqual([648, 36, 420]); expect(36 * 18).toBe(648); expect(mean / n).toBeGreaterThan(0.6); expect(most.toFixed(2)).toBe('0.41');
    expect(f2(cover(with7('Cm', 10), pc('B')))).toBe('7.20'); expect(f2(cover(pc('Cm'), pc('B')))).toBe('7.61');
    // the triangle rule: fails across sizes, holds between major and minor triads
    const Gmaj7 = with7('G', 6);
    expect(f2(cover(pc('C'), Gmaj7))).toBe('7.95'); expect(f2(cover(pc('C'), pc('G')) + cover(pc('G'), Gmaj7))).toBe('6.38');
    const tri = Array.from({ length: 24 }, (_, i) => chord(i >> 1, i & 1 ? 'm' : '').map(fret)), D = tri.map(a => tri.map(b => cover(a, b)));
    let bad = 0; for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) for (let k = 0; k < 24; k++) if (D[i][j] > D[i][k] + D[k][j] + 1e-9) bad++;
    expect(bad).toBe(0);
    // the mean would call G7 to C nearer than G to C
    expect(cover(G7, pc('C')) / 4).toBeLessThan(cover(pc('G'), pc('C')) / 3);
    // V7 to I: what the ruler does not measure, said; G7 tuned is C's harmonics 12 : 15 : 18 : 21
    expect(brB).toContain('What makes V7 to I the stronger cadence is something this ruler does not measure');
    expect(measures).toContain('G7 is harmonics 12 : 15 : 18 : 21 of C');
    expect([4, 5, 6, 7].map(h => 3 * h)).toEqual([12, 15, 18, 21]);
    expect(Math.abs(1200 * Math.log2(7 / 4) - 1000)).toBeCloseTo(31.2, 1);
    for (const t of [brB, measures]) expect(t).not.toMatch(/never lowers it/);
  });
});
