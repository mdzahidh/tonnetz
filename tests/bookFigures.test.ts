// @vitest-environment happy-dom
// Part I's figures and sounds (Chapters 2 to 8, docs/BOOK_FIGURES.md): every number a figure shows or a sound plays,
// against its derivation and the spec's tables; each figure drawn in a page, its main control answering, and what it
// plays the numbers it draws.
import { midiHz, pitchName } from '../src/models/pitch';
import { describe, expect, it } from 'vitest';
import * as T from '../src/book/tuning';
import { PROGRAMS, folded, program, voicesOf, type Step } from '../src/book/listen';
import { shares } from '../src/book/sound';
import { LOW, settle, twoVoices, upperAt } from '../src/book/figures/twoNotes';
import { dips } from '../src/book/figures/roughness';
import { notesHz, onPlank, platformOf, plankOf } from '../src/book/figures/platform';
import { triad } from '../src/book/figures/triadFamily';
import { FOLD, reading, working } from '../src/book/figures/foldTwos';
import { at as rulerAt, settleMm, wires } from '../src/book/figures/ruler';
import { tieRows } from '../src/book/figures/twelveTies';
import { STEPS } from '../src/book/figures/tieSteps';
import { loopChords } from '../src/book/figures/commaLoop';
import { arrival, walkHz } from '../src/book/figures/walk';
import { piece } from '../src/book/figures/mapPiece';
import { twins, windowOf } from '../src/book/figures/window';
import { rowPairs } from '../src/book/figures/pitchRows';
import { gridFret } from '../src/book/tuning';

const near = (a: number, b: number, d = 0.01) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(d);
const fs = (s: Step) => voicesOf(s).map(v => +v.f.toFixed(2));

describe('Chapter 2: two notes', () => {
  it('the stops, pure: ratio and cents', () => {
    const want: Record<string, number> = { unison: 0, 'half-step': 111.7, M2: 203.9, m3: 315.6, M3: 386.3, '4th': 498.0, tritone: 590.2, '5th': 702.0, m6: 813.7, M6: 884.4, m7: 996.1, M7: 1088.3, octave: 1200 };
    for (const s of T.STOPS) near(T.ct(T.val(s.ratio)), want[s.id], 0.05);
    // the slider settles on a stop within 12¢: pure, or on its fret
    expect(settle(705, true)?.id).toBe('5th'); expect(settle(705, false)?.id).toBe('5th'); expect(settle(650, true)).toBeNull();
  });
  it('a ratio p/q: the upper note’s harmonic q is the lower note’s p; at the 5th 1320, 2640 and 3960 Hz are lit', () => {
    const up = upperAt(T.STOPS[7], true), ps = T.pairs(LOW, 9, up, 8);
    expect(ps.filter(p => p.lit).map(p => Math.round(p.f1))).toEqual([1320, 2640, 3960]);
    expect(ps.filter(p => p.lit).map(p => [p.i, p.j])).toEqual([[3, 2], [6, 4], [9, 6]]);
  });
  it('on the frets, the table of beats over A4', () => {
    const rows: [string, number, number, number, number][] = [['m3', 523.25, 6, 5, 23.7], ['M3', 554.37, 5, 4, 17.5], ['4th', 587.33, 4, 3, 2.0], ['5th', 659.26, 3, 2, 1.5], ['m6', 698.46, 8, 5, 27.7], ['M6', 739.99, 5, 3, 20.0]];
    for (const [id, hz, i, j, beat] of rows) {
      const up = upperAt(T.STOPS.find(s => s.id === id)!, false); near(up, hz, 0.005);
      const p = T.pairs(LOW, 9, up, 8).find(x => x.i === i && x.j === j)!;
      expect(p.lit).toBe(false); near(p.beat, beat, 0.05);
    }
  });
  it('the half step, pure: no harmonic within 60¢ of another below the figure’s top; one harmonic each: plain tones', () => {
    expect(T.pairs(LOW, 9, upperAt(T.STOPS[1], true), 8)).toEqual([]);
    expect(15 * LOW * 16 / 15).toBeCloseTo(16 * LOW, 9); expect(16 * LOW).toBe(7040);
    expect(twoVoices(165, true).map(v => v.amps)).toEqual([[1], [1]]);
    expect(twoVoices(165, false).map(v => v.amps.length)).toEqual([9, 8]);
  });
  it('the roughness curve: the spec’s table at C4 with six harmonics, its peak, dips and last rise', () => {
    const want: Record<string, number> = { 'half-step': 0.413, M2: 0.319, m3: 0.211, M3: 0.176, '4th': 0.120, tritone: 0.159, '5th': 0.049, m6: 0.137, M6: 0.079, m7: 0.122, M7: 0.159, octave: 0.004 };
    for (const s of T.STOPS) if (want[s.id] !== undefined) near(T.roughness(T.C4, T.val(s.ratio), 6), want[s.id], 0.0006);
    const c = T.roughnessCurve(T.C4, 6), top = c.indexOf(Math.max(...c));
    expect(top).toBe(90); near(c[top], 0.42, 0.005);
    expect(dips(c)).toEqual([316, 386, 498, 702, 884]);
    const last = c.slice(1000).indexOf(Math.max(...c.slice(1000))) + 1000; expect(last).toBe(1123); near(c[last], 0.17, 0.005);
    // on the frets; and what the text may claim: the tritone is less rough than the half step, at C4 and at A2
    const fret = (k: number, f = T.C4, n = 6) => T.roughness(f, 2 ** (k / 12), n);
    near(fret(4), 0.189, 0.001); near(fret(7), 0.056, 0.001); near(fret(6), 0.158, 0.001); near(fret(1), 0.420, 0.001); near(fret(11), 0.164, 0.001);
    for (const f of [T.C4, 110]) for (const n of [6, 8]) expect(fret(6, f, n)).toBeLessThan(fret(1, f, n));
    // (F45) "the half step is the roughest of the twelve": over the two-notes figure's A (440 Hz) at every number of
    // harmonics, plain tones included; "on the lowest strings a whole step rubs as much": at the open A it leads
    expect(LOW).toBe(440);
    for (const n of [1, 2, 4, 6, 8]) for (let k = 2; k <= 11; k++) expect(fret(k, LOW, n), `${k} frets, ${n} harmonics`).toBeLessThan(fret(1, LOW, n));
    near(fret(1, LOW), 0.394, 0.001); near(fret(2, LOW), 0.224, 0.001); near(fret(1, 110), 0.443, 0.001); near(fret(2, 110), 0.490, 0.001);
    // sharp and mild (Chapter 2, Advanced): on middle C each sharp dissonance is rougher than its mild partner, and
    // the whole step about twice as rough as the major 7th
    expect(fret(1)).toBeGreaterThan(fret(2)); expect(fret(11)).toBeGreaterThan(fret(10)); near(fret(2), 0.323, 0.001); near(fret(10), 0.123, 0.001); near(fret(2) / fret(11), 1.97, 0.01);
  });
});

describe('Chapter 3: the platform, the triad’s family, the 2s folded out', () => {
  it('the bottom note is found on exact ratios: the presets', () => {
    const p = (id: string) => platformOf(T.PRESETS[id].low, T.PRESETS[id].frets);
    expect(p('major').planks).toEqual([4, 5, 6]); near(p('major').base, 55);
    expect(p('open-e').planks).toEqual([2, 3, 4, 5, 6, 8]); near(p('open-e').base, 41.2, 0.01);
    expect(p('open-em').planks).toEqual([10, 15, 20, 24, 30, 40]); near(p('open-em').base, 8.24, 0.005);
    expect(p('minor').planks).toEqual([10, 12, 15]); near(p('minor').base, 22);
    expect(p('no-fundamental').planks).toEqual([1]); near(p('no-fundamental').base, 110);
    // the inversions of the major chord: the same bottom note
    expect(T.platform([[1, 1], [6, 5], [8, 5]]).planks).toEqual([5, 6, 8]); expect(T.platform([[1, 1], [4, 3], [5, 3]]).planks).toEqual([3, 4, 5]);
    // the bottom note's octave nearest 110 Hz
    near(T.nearA2(41.2034), 82.41, 0.01); near(T.nearA2(22), 88); near(T.nearA2(8.2407), 131.85, 0.01);
  });
  it('open E on its platform: each string’s plank and pure minus fret; the G of E minor at plank 4.8', () => {
    const pre = T.PRESETS['open-e'], fret = notesHz(pre.low, pre.frets, false), { base } = platformOf(pre.low, pre.frets);
    const want: [number, number][] = [[2, 0], [3, 2.0], [4, 0], [5, -13.7], [6, 2.0], [8, 0]];
    fret.forEach((f, i) => { near(plankOf(f, base), want[i][0], 0.05); near(T.ct(want[i][0] * base / f), want[i][1], 0.05); });
    const em = notesHz(pre.low, [0, 7, 12, 15, 19, 24], true);
    near(plankOf(em[3], base), 4.8, 1e-9); expect(onPlank(4.8 * 5)).toBe(true); expect(onPlank(4.8 * 4)).toBe(false);
    // major: planks filled 4, 5, 6, 8, 10, 12, 15, 16 … (six harmonics each); the holes below 12
    const lit = new Set([4, 5, 6].flatMap(n => [1, 2, 3, 4, 5, 6].map(m => n * m)));
    expect([...Array(11)].map((_, i) => i + 1).filter(n => !lit.has(n))).toEqual([1, 2, 3, 7, 9, 11]);
  });
  it('the triad: pure 220, 275, 330 Hz; on the frets its meeting places beat 8.7, 0.7 and 15.0 a second', () => {
    expect(triad(true)).toEqual([220, 275, 330]);
    const [r, t, f] = triad(false), rows = [{ f, n: 6, name: 'E', y: 0 }, { f: t, n: 6, name: 'C♯', y: 0 }, { f: r, n: 6, name: 'A', y: 0 }];
    const ps = rowPairs(rows, [{ a: 2, b: 1 }, { a: 2, b: 0 }, { a: 1, b: 0 }]);
    const beat = (a: number, i: number, b: number, j: number) => ps.find(p => p.a === a && p.i === i && p.b === b && p.j === j)!.beat;
    near(beat(2, 5, 1, 4), 8.7, 0.05); near(beat(2, 3, 0, 2), 0.7, 0.05); near(beat(1, 6, 0, 5), 15.0, 0.05);
    expect(rowPairs(rows.map((x, i) => ({ ...x, f: [330, 275, 220][i] })), [{ a: 2, b: 1 }, { a: 2, b: 0 }, { a: 1, b: 0 }]).every(p => p.lit)).toBe(true);
  });
  it('fold out the 2s: every preset as the table gives it, the gcd in hertz', () => {
    const want: Record<string, [number, number[], number[], number | null, number[], number]> = {
      major: [4, [4, 5, 6], [1, 5, 3], 0, [220, 275, 330], 55], minor: [10, [10, 12, 15], [5, 3, 15], null, [220, 264, 330], 22],
      fifth: [2, [2, 3], [1, 3], 0, [220, 330], 110], inverted: [5, [5, 6, 8], [5, 3, 1], 2, [275, 330, 440], 55],
      major7: [8, [8, 10, 12, 15], [1, 5, 3, 15], 0, [176, 220, 264, 330], 22], 'root-5-7': [8, [8, 12, 15], [1, 3, 15], 0, [220, 330, 412.5], 27.5],
    };
    for (const [id, [mult, whole, odds, one, hz, gcd]] of Object.entries(want)) {
      const w = working(FOLD[id].map(d => ({ d, alt: 0 })));
      expect([w.mult, w.whole, w.odds, w.one], id).toEqual([mult, whole, odds, one]);
      w.notes.forEach((n, i) => near(n.hz, hz[i], 1e-9)); near(w.gcdHz, gcd, 1e-9); near(T.hzGcd(hz), gcd, 1e-9);
    }
    expect(working(FOLD.minor.map(d => ({ d, alt: 0 }))).hiddenName).toBe('F');
    expect(working(FOLD.major.map(d => ({ d, alt: 0 }))).notes.map(n => n.name)).toEqual(['A', 'C♯', 'E']);
    // the chapters' other foldings
    const f = (rs: T.Ratio[]) => T.foldTwos(rs).odds;
    expect(f([[1, 1], [4, 3], [5, 3]])).toEqual([3, 1, 5]); expect(f([[1, 1], [6, 5], [64, 45]])).toEqual([45, 27, 1]); expect(f([[1, 1], [5, 4], [25, 16]])).toEqual([1, 5, 25]);
    // the divisibility: minor 15 ÷ 5 = 3; 3 does not divide by 5; 15 ÷ 3 = 5
    const m = working(FOLD.minor.map(d => ({ d, alt: 0 }))), tie = (i: number, j: number) => m.ties.find(t => t.i === i && t.j === j)!.harmonic;
    expect([tie(2, 0), tie(1, 0), tie(2, 1)]).toEqual([3, null, 5]);
    // a degree's two readings: the 2 as 9/8 (1 : 9) or 10/9 (9 : 5), 21.5¢ apart; the ♭7 as 16/9 or 9/5
    expect(working([{ d: 0, alt: 0 }, { d: 2, alt: 0 }]).odds).toEqual([1, 9]); expect(working([{ d: 0, alt: 0 }, { d: 2, alt: 1 }]).odds).toEqual([9, 5]);
    near(T.ct((9 / 8) / (10 / 9)), 21.5, 0.01);
    expect(working([{ d: 0, alt: 0 }, { d: 10, alt: 0 }]).odds).toEqual([9, 1]); expect(working([{ d: 0, alt: 0 }, { d: 10, alt: 1 }]).odds).toEqual([5, 9]);
    expect(reading({ d: 6, alt: 0 }).r).toEqual([45, 32]); expect(reading({ d: 6, alt: 1 }).r).toEqual([64, 45]);
  });
});

describe('Chapter 4: the ruler, the open strings', () => {
  it('the frets, the still points and the equal wires', () => {
    const mm: [number, number][] = [[1, 36.4], [2, 70.7], [3, 103.1], [4, 133.7], [5, 162.5], [7, 215.5], [9, 262.7], [12, 324.0], [16, 390.8], [19, 431.8], [24, 486.0]];
    for (const [k, x] of mm) near(T.fretX(k), x, 0.05);
    near(T.fretX(1), 36.4, 0.05); near(T.fretX(13) - T.fretX(12), 18.2, 0.05); near(2 ** (1 / 12), 1.05946, 1e-5); near(2 ** (-1 / 12), 0.94387, 1e-5); near(1 / (1 - 2 ** (-1 / 12)), 17.817, 1e-3);
    const still: [number, number, number, number][] = [[1, 2, 12.00, 0], [1, 3, 7.02, 2.0], [1, 4, 4.98, -2.0], [1, 5, 3.86, -13.7], [1, 6, 3.16, 15.6]];
    for (const [p, q, fr, c] of still) { const a = rulerAt(T.L_MM * p / q); near(a.frets, fr, 0.005); near(a.cents, c, 0.05); }
    for (const [p, q, fr] of [[2, 3, 19.02], [2, 5, 8.84], [3, 5, 15.86]]) near(rulerAt(T.L_MM * p / q).frets, fr, 0.005);
    near(T.L_MM / 3, 216.0, 0.05); near(T.L_MM / 4, 162.0, 0.05); near(T.L_MM / 5 - T.fretX(4), -4.1, 0.05);
    // the finger settles on a fret, or a still point, within 2.5 mm
    near(settleMm(214, false), T.fretX(7), 1e-9); near(settleMm(130.5, false), 129.6, 1e-9);
    // equal lengths: wire k at k·36.37 mm; the totals in cents; the octave at k = 8.9
    near(T.WIRE, 36.37, 0.005); expect(wires(true).length).toBe(17);
    [100.0, 206.1, 319.2, 440.2, 570.2, 710.9, 863.9, 1031.9, 1217.9].forEach((c, i) => near(T.wireCents(i + 1), c, 0.05));
    [100, 106, 113, 121, 130, 141, 153, 168, 186].forEach((c, i) => near(T.wireCents(i + 1) - T.wireCents(i), c, 0.6));
    near(324 / T.WIRE, 8.9, 0.01);
  });
  it('the open strings: E2 to E4 and 5 + 5 + 5 + 4 + 5 = 24 frets, two octaves', () => {
    expect(T.OPEN.map(s => +s.hz.toFixed(2))).toEqual([82.41, 110, 146.83, 196, 246.94, 329.63]);
    expect(T.OPEN_GAPS).toEqual([5, 5, 5, 4, 5]); near(T.OPEN[0].hz * 4, T.OPEN[5].hz, 1e-9);
  });
});

describe('Chapter 5: the twelve ties and their steps', () => {
  it('each fret’s pure ratio, cents and pure minus fret', () => {
    const want = [[111.7, 11.7], [203.9, 3.9], [315.6, 15.6], [386.3, -13.7], [498.0, -2.0], [609.8, 9.8], [702.0, 2.0], [813.7, 13.7], [884.4, -15.6], [996.1, -3.9], [1088.3, -11.7]];
    T.TIES.forEach((t, i) => { near(T.ct(T.val(t.ratio)), want[i][0], 0.05); near(T.pureMinusFret(t.ratio, t.fret), want[i][1], 0.05); });
    near(T.pureMinusFret([45, 32], 6), -9.8, 0.05); near(T.ct(7 / 4), 968.8, 0.05); near(T.pureMinusFret(T.H7.ratio, 10), -31.2, 0.05);
    near(T.pureMinusFret([10, 9], 2), -17.6, 0.05); near(T.pureMinusFret([9, 5], 10), 17.6, 0.05); near(T.pureMinusFret([7, 5], 6), -17.5, 0.05);
  });
  it('a tie’s rows: the two harmonics lit, and the parent where there is one', () => {
    const fifth = T.TIES[6], { rows, cmp } = tieRows(fifth, true, true), ps = rowPairs(rows, cmp);
    expect(ps.every(p => p.lit)).toBe(true); expect(ps.map(p => [p.i, p.j])).toEqual([[3, 2], [2, 1], [3, 1]]);
    near(rows[2].f, T.C4 / 2);
    const parents = Object.fromEntries(T.TIES.filter(t => T.parentOf(t.ratio)).map(t => [t.degree, T.parentOf(t.ratio)]));
    expect(parents).toEqual({ '♭3': 5, '3': 4, '4': 3, '5': 2, '♭6': 5, '6': 3 });
    // on the frets the 3rd's tie opens into a beat: C's harmonic 5 against E's 4
    const p3 = rowPairs(...Object.values(tieRows(T.TIES[3], false, false)).slice(0, 2) as [never, never])[0];
    expect(p3.lit).toBe(false); near(p3.beat, Math.abs(5 * T.C4 - 4 * T.C4 * 2 ** (4 / 12)), 1e-9);
  });
  it('the steps: (a, b) is 3ᵃ·5ᵇ, octaves folded, and lands on the degree’s fret', () => {
    const frets: Record<string, number> = { '1': 0, '5': 7, '3': 4, '2': 2, '7': 11, '4': 5, '♭6': 8, '♭7': 10, '6': 9, '♭3': 3, '♭2': 1, '♭5': 6 };
    for (const s of STEPS) { expect(gridFret(...s.p), s.degree).toBe(frets[s.degree]); if (s.also) expect(gridFret(...s.also)).toBe(frets[s.degree]); }
    expect(T.gridRatio(-1, -1)).toEqual([16, 15]); expect(T.gridRatio(2, 1)).toEqual([45, 32]); expect(T.gridRatio(-2, 1)).toEqual([10, 9]); expect(T.gridRatio(1, -1)).toEqual([6, 5]);
  });
});

describe('Chapter 6: the comma loop, the price list', () => {
  it('lap 1’s frequencies, home after n laps and the needle', () => {
    const l1 = loopChords(1, true).map(c => c.map(f => +f.toFixed(2)));
    expect(l1[0]).toEqual([261.63, 327.03, 392.44]); expect(l1[1]).toEqual([218.02, 261.63, 327.03]);
    expect(l1[2]).toEqual([218.02, 290.7, 348.83]); expect(l1[3]).toEqual([290.7, 387.59, 484.49]); expect(l1[4][0]).toBe(258.4);
    // each chord holds a note of the one before
    for (let i = 1; i < 5; i++) expect(l1[i].some(f => l1[i - 1].includes(f)), `chord ${i}`).toBe(true);
    [258.40, 255.21, 252.05, 248.94, 245.87].forEach((h, n) => near(T.homeAfter(n + 1), h, 0.005));
    [-21.5, -43.0, -64.5, -86.0, -107.5].forEach((c, n) => near(T.needle(n + 1), c, 0.05));
    near(loopChords(2, true)[0][0], T.homeAfter(1), 1e-9);
    expect(loopChords(3, false)[4].map(f => +f.toFixed(2))).toEqual([261.63, 329.63, 392]);
  });
  it('the price list, and the two sums', () => {
    const want = [[1200, 0], [702.0, 2.0], [498.0, -2.0], [386.3, -13.7], [315.6, 15.6], [884.4, -15.6], [813.7, 13.7], [968.8, -31.2]];
    T.PRICES.forEach((p, i) => { near(T.ct(T.val(p.ratio)), want[i][0], 0.05); near(T.pureMinusFret(p.ratio, p.frets), want[i][1], 0.05); });
    near(T.PYTH, 23.460, 5e-4); near(T.PYTH / 12, 1.955, 5e-4); near(T.SYNT, 21.506, 5e-4); near(T.SYNT - 4 * T.PYTH / 12, 13.686, 5e-4);
    near(400 - T.ct(5 / 4), 13.686, 5e-4);
  });
});

describe('Chapter 7 and 8: the walk, the window, a piece of the map', () => {
  it('the dial at the named commas, and the points within 25¢ of home', () => {
    near(T.dial(12, 0), 23.46, 0.005); near(T.dial(0, 3), -41.06, 0.005); near(T.dial(4, -1), 21.51, 0.005); near(T.dial(4, -4), 62.57, 0.005); near(T.dial(8, 1), 1.95, 0.005);
    expect(T.gridRatio(12, 0)).toEqual([531441, 524288]); expect(T.gridRatio(0, 3)).toEqual([125, 64]);   // (125/128 against the octave above: the lesser diesis)
    expect(T.gridRatio(4, -1)).toEqual([81, 80]); expect(T.gridRatio(4, -4)).toEqual([648, 625]); expect(T.gridRatio(8, 1)).toEqual([32805, 32768]);
    const close = T.closeToHome(25).map(p => `${p.a},${p.b}`).sort();
    expect(close).toEqual(['-12,-3', '-12,0', '-4,-2', '-4,1', '-8,-1', '12,0', '12,3', '4,-1', '4,2', '8,1'].sort());
    for (const [a, b, d] of [[4, 2, -19.55], [12, 3, -17.60], [-8, -1, -1.95]] as const) near(T.dial(a, b), d, 0.005);
    expect(T.closeToHome(1e-6)).toEqual([]);
  });
  it('heard from A3: twelve 5ths and three 3rds, folded, and where they arrive', () => {
    const twelve = Array.from({ length: 12 }, (_, k) => walkHz(220, k + 1, 0));
    expect(twelve.map(f => +f.toFixed(1))).toEqual([330.0, 247.5, 371.3, 278.4, 417.7, 313.2, 234.9, 352.4, 264.3, 396.4, 297.3, 223.0]);
    const a = arrival(220, [12, 0]); near(a.f, 223.0, 0.05); near(a.beats, 3.0, 0.05); near(a.against, 220);
    const t = arrival(220, [0, 3]); near(t.f, 429.69, 0.005); near(t.against, 440); near(t.beats, 10.3, 0.05);
    expect(arrival(220, [12, 0], false).f).toBeCloseTo(220, 9);
    // two Ds over C4
    near(walkHz(T.C4, 2, 0), 294.33, 0.005); near(walkHz(T.C4, -2, 1), 290.70, 0.005); near(T.ct(walkHz(T.C4, 2, 0) / walkHz(T.C4, -2, 1)), 21.5, 0.01);
  });
  it('the window: folds, drift and twins', () => {
    expect(7 * 4 + 4 * -1).toBe(24); expect(7 * 0 + 4 * 3).toBe(12); expect(Math.abs(4 * 3 - -1 * 0)).toBe(12);
    near(T.drift(4, -1), 21.51, 0.005); near(T.drift(0, 3), -41.06, 0.005); near(T.drift(12, 0), 23.46, 0.005);
    near(Math.acos(Math.log2(3) / (2 * Math.log2(5))) * 180 / Math.PI, 70.04, 0.005);
    const { pts } = windowOf(); expect(pts.length).toBeGreaterThan(12);
    // C's two Ds in the window are twins: the same fret, 21.5¢ apart
    expect(twins([2, 0], pts).some(q => q[0] === -2 && q[1] === 1)).toBe(true);
  });
  it('a piece of the map: the notes and triangles asked for, at the locked places', () => {
    const n = piece('C', ['C', 'G', 'E'], []); expect(n.pts.map(p => p.join())).toEqual(['0,0', '1,0', '0,1']);
    const c = piece('C', [], ['F', 'C', 'G']); expect(c.tris.map(t => t.chord)).toEqual(['F', 'C', 'G']);
    expect(c.pts.map(p => p.join()).sort()).toEqual(['-1,0', '-1,1', '0,0', '0,1', '1,0', '1,1', '2,0'].sort());
    const am = piece('C', [], ['C', 'Am']); expect(am.pts.length).toBe(4);
  });
});

describe('the sounds: their frequencies, and the peak', () => {
  it('every sound’s frequencies, as the spec lists them', () => {
    const f = (id: keyof typeof PROGRAMS) => program(id).map(fs);
    expect(f('beat-slow')).toEqual([[330, 331], [330, 332], [330, 330]]);
    expect(f('third-pure-fret')).toEqual([[261.63, 327.03], [261.63, 329.63]]); near(program('third-pure-fret')[1].beat!, 10.4, 0.05);
    expect(program('draw-apart')[0].voices!.map(v => [v.f, v.to])).toEqual([[440, undefined], [440, 580]]); expect(program('draw-apart')[0].dur).toBe(20);
    expect(program('missing-fundamental').map(s => s.voices![0].amps.map((a, i) => (a ? i + 1 : 0)).filter(Boolean))).toEqual([[1, 2, 3, 4, 5, 6, 7, 8], [2, 3, 4, 5, 6, 7, 8], [3, 4, 5, 6, 7, 8]]);
    const sc = program('series-to-chord'), partials = (s: Step) => voicesOf(s).flatMap(v => v.amps.flatMap((a, i) => (a ? [+(v.f * (i + 1)).toFixed(2)] : []))).sort((a, b) => a - b);
    expect(partials(sc[0])).toEqual([220, 275, 330, 440, 550, 660]); expect(partials(sc[1])).toEqual(partials(sc[0]));
    expect(f('chord-with-root')).toEqual([[164.81, 206.02, 247.22], [82.41, 164.81, 206.02, 247.22], [164.81, 197.78, 247.22], [131.85, 164.81, 197.78, 247.22]]);
    expect(f('octaves')).toEqual([[110], [220], [440]]);
    expect(program('equal-length-scale').map(s => +s.voices![0].f.toFixed(1))).toEqual([110.0, 116.5, 123.9, 132.3, 141.8, 152.9, 165.9, 181.2, 199.6, 222.3, 110.0, 116.5, 123.5, 130.8, 138.6, 146.8, 155.6, 164.8, 174.6, 185.0]);
    expect(f('with-parent')).toEqual([[261.63, 436.04], [174.42, 261.63, 436.04]]); near(T.C4 * 2 / 3 / 2, 87.21, 0.005);
    expect(f('two-tensions')).toEqual([[261.63, 277.18], [261.63, 369.99]]);
    expect(f('home-after-five')).toEqual([[261.63], [245.87], [261.63, 245.87]]);
    expect(f('sour-fifth')).toEqual([[146.83, 220.25], [146.83, 217.53]]); near(program('sour-fifth')[1].beat!, 5.4, 0.05);
    const tf = f('twelve-fifths'); expect(tf.slice(0, 12).flat().map(x => +x.toFixed(1))).toEqual([330.0, 247.5, 371.3, 278.4, 417.7, 313.2, 234.9, 352.4, 264.3, 396.4, 297.3, 223.0]);
    expect(tf[12]).toEqual([223, 220]); near(program('twelve-fifths')[12].beat!, 3.0, 0.05);
    expect(f('three-thirds')).toEqual([[220], [275], [343.75], [429.69], [429.69, 440]]); near(program('three-thirds')[4].beat!, 10.3, 0.05);
    expect(f('twins')).toEqual([[294.33], [290.7], [294.33, 290.7], [293.66]]); near(program('twins')[2].beat!, 3.6, 0.05);
    near(folded(220, 1.5, 12), 223.0, 0.005);
  });
  it('several voices share the peak: all their partials sum to at most the gain', () => {
    for (const id of Object.keys(PROGRAMS) as (keyof typeof PROGRAMS)[]) for (const s of program(id)) {
      const sum = shares(voicesOf(s), 1).flat().reduce((x, a) => x + Math.abs(a), 0);
      expect(sum, id).toBeLessThanOrEqual(1 + 1e-12);
      const under = shares(voicesOf(s), 0.65).flat().reduce((x, a) => x + Math.abs(a), 0); expect(under).toBeLessThanOrEqual(0.65 + 1e-12);
    }
  });
});

describe('the figures in a page: drawn, answering, playing what they draw', () => {
  const hooks = { markdown: (t: string) => { const p = document.createElement('p'); p.textContent = t; return [p]; }, level: 'beginner' as const, show() {}, go() {} };
  it('Chapters 2 to 8 are finished: every figure drawn, no placeholder; the page’s stop ends everything', async () => {
    const { renderChapter } = await import('../src/book/render');
    const { CHAPTERS, DRAFT_CHAPTERS } = await import('../src/book/book');
    for (const id of ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08']) {
      expect(DRAFT_CHAPTERS.map(c => c.id), id).not.toContain(id);
      const c = CHAPTERS.find(x => x.id === id)!, page = document.createElement('article'); document.body.append(page);
      const stop = renderChapter(page, c, hooks);
      expect(page.querySelector('.book-missing'), id).toBeNull();
      for (const f of page.querySelectorAll('figure.book-fig')) expect(f.children.length, `${id} ${f.getAttribute('data-fig')}`).toBeGreaterThan(0);
      stop(); page.remove();
    }
  });
  it('fold-twos: the three steps, the 1 found or hidden, the divisibility lines', async () => {
    const { BookState } = await import('../src/book/figures/state');
    const { foldTwos } = await import('../src/book/figures/foldTwos');
    const run = (preset: string) => { const st = new BookState(), el = foldTwos(st, { preset }); document.body.append(el);
      const bs = [...el.querySelectorAll<HTMLButtonElement>('.book-figbar .book-btn')]; bs[0].click(); bs[1].click(); bs[2].click(); return { el, st }; };
    const maj = run('major');
    expect(maj.el.querySelector('.book-readout')!.textContent).toBe('A holds the 1.');
    expect([...maj.el.querySelectorAll('.col .book-small')].map(t => t.textContent)).toEqual(['holds the 1', 'A’s harmonic 5', 'A’s harmonic 3']);
    const min = run('minor');
    expect(min.el.querySelector('.book-readout')!.textContent).toBe('No note holds the 1: it belongs to a hidden note, F, 22 Hz.');
    expect([...min.el.querySelectorAll('.book-divides li')].map(l => l.textContent)).toEqual(expect.arrayContaining([
      '15 ÷ 5 = 3: E is A’s harmonic 3', '3 does not divide by 5: C is not among A’s harmonics', '15 ÷ 3 = 5: E is C’s harmonic 5']));
    maj.st.dispose(); min.st.dispose();
  });
  it('what a figure plays is what it draws: the twelve ties, the price list, the comma loop', async () => {
    const { BookState } = await import('../src/book/figures/state');
    const { twelveTies } = await import('../src/book/figures/twelveTies');
    const { priceList } = await import('../src/book/figures/priceList');
    const { commaLoop } = await import('../src/book/figures/commaLoop');
    const heard: Step[][] = [], st = new BookState();
    st.voice = (steps: Step[]) => { heard.push(steps); return { stop() {}, mask() {}, sounding: false }; };
    const ties = twelveTies(st); document.body.append(ties);
    ties.querySelector<SVGElement>('.book-deg[data-fret="4"]')!.dispatchEvent(new MouseEvent('click'));
    expect(heard.at(-1)![0].voices!.map(v => +v.f.toFixed(2))).toEqual([261.63, 327.03]);
    expect(ties.querySelector('.book-readout')!.textContent).toContain('5/4, 386.3¢; the pure interval is 13.7¢ below its fret');
    const prices = priceList(st); document.body.append(prices);
    prices.querySelectorAll<SVGElement>('.book-price')[1].dispatchEvent(new MouseEvent('click'));
    expect(heard.at(-1)!.map(s => s.voices!.map(v => +v.f.toFixed(2)))).toEqual([[261.63, 392.44], [261.63, 392]]);
    const loop = commaLoop(st, 'beginner'); document.body.append(loop);
    loop.querySelector<HTMLButtonElement>('.book-btn-play')!.click();
    expect(heard.at(-1)!.map(s => s.voices!.map(v => +v.f.toFixed(2)))).toEqual(loopChords(1, true).map(c => c.map(f => +f.toFixed(2))));
    st.dispose();
  });
  it('a figure’s sentence says cents in words, never signed (signed cents only on axes and in tables)', async () => {
    expect([T.centsWords(-13.69), T.centsWords(2.0), T.centsWords(0.01), T.centsWords(-21.506, 2)]).toEqual(['13.7¢ below', '2.0¢ above', 'exactly on', '21.51¢ below']);
    const { BookState } = await import('../src/book/figures/state');
    const { twelveTies } = await import('../src/book/figures/twelveTies');
    const { commaLoop } = await import('../src/book/figures/commaLoop');
    const st = new BookState();
    st.voice = () => ({ stop() {}, mask() {}, sounding: false });
    const signedCents = /[+−-]\d+(\.\d+)?¢/;
    const ties = twelveTies(st); document.body.append(ties);
    for (const d of ties.querySelectorAll<SVGElement>('.book-deg')) {
      d.dispatchEvent(new MouseEvent('click'));
      expect(ties.querySelector('.book-readout')!.textContent).not.toMatch(signedCents);
    }
    const loop = commaLoop(st, 'intermediate'); document.body.append(loop);
    loop.querySelector<HTMLButtonElement>('.book-btn-play')!.click();
    expect(loop.querySelector('.book-readout')?.textContent ?? '').not.toMatch(signedCents);
    st.dispose();
  });
});

describe('Chapter 5: the intervals at a glance (F37)', () => {
  it('every row, from the lattice: interval, degree, the pure 5-limit ratio, its odd limit, the fret in words, the scales', async () => {
    const { intervalRows, nearest, fretWords, oddLimit } = await import('../src/book/figures/intervalTable');
    const { STEPS: S } = await import('../src/core/cd');
    const { againstFret } = await import('../src/view/notes');
    const rows = intervalRows();
    const want: [string, string, string, string, string, string][] = [
      ['unison', '1', '1/1', '1', 'exact', 'both'],
      ['minor 2nd', '♭2', '16/15', '15', '11.7¢ flat', ''],
      ['major 2nd', '2', '9/8', '9', '3.9¢ flat', 'both'],
      ['minor 3rd', '♭3', '6/5', '5', '15.6¢ flat', 'minor'],
      ['major 3rd', '3', '5/4', '5', '13.7¢ sharp', 'major'],
      ['perfect 4th', '4', '4/3', '3', '2.0¢ sharp', 'both'],
      ['tritone', '♭5', '45/32 · 64/45', '45', '9.8¢ sharp · 9.8¢ flat', ''],
      ['perfect 5th', '5', '3/2', '3', '2.0¢ flat', 'both'],
      ['minor 6th', '♭6', '8/5', '5', '13.7¢ flat', 'minor'],
      ['major 6th', '6', '5/3', '5', '15.6¢ sharp', 'major'],
      ['minor 7th', '♭7', '16/9', '9', '3.9¢ sharp', 'minor'],
      ['major 7th', '7', '15/8', '15', '11.7¢ sharp', 'major'],
      ['octave', '8', '2/1', '1', 'exact', 'both'],
    ];
    rows.forEach((r, f) => {
      const j = (g: (x: typeof r.readings[0]) => string) => [...new Set(r.readings.map(g))].join(' · ');
      expect([r.name, r.degree, j(x => x.ratio.join('/')), j(x => String(x.odd)), r.readings.map(x => x.fret).join(' · '), r.scale], `fret ${f}`).toEqual(want[f]);
      expect(r.scale === 'both' || r.scale === 'major').toBe(S[''].includes(f % 12));
      expect(r.scale === 'both' || r.scale === 'minor').toBe(S.m.includes(f % 12));
      for (const x of r.readings) expect(x.fret.endsWith('sharp')).toBe(againstFret(x.dev).includes('below'));
    });
    // the harmonic marks, read from the ratio (odd parts 1 and n ≤ 9): green (up) the note's n, gold (down) the root's;
    // and harmonic 7, near the ♭7's fret (a dashed ring)
    const { markWords, NOTES } = await import('../src/book/figures/intervalTable');
    const show = (m: { kind: string; n: number; off?: string }) => `${m.kind === 'up' ? 'g' : m.kind === 'down' ? 'y' : '~'}${m.n}${m.off ? ` ${m.off}` : ''}`;
    expect(rows.map(r => r.marks.map(show).join(' ') || '–'))
      .toEqual(['g1', '–', 'g9', '–', 'g5', 'y3', '–', 'g3', 'y5', '–', '~7 fret 31.2¢ sharp', '–', 'g2']);
    // one mark per row; the ♭7 reads as near harmonic 7, not as "the root is its harmonic 9" (F55)
    for (const r of rows) expect(r.marks.length).toBeLessThanOrEqual(1);
    expect(markWords(rows[5].marks[0])).toBe('the root is this note’s harmonic 3');
    // Chapter 5's family words beside the mark: the 4 and the ♭6 are the root's parents; the 6 and the ♭3 its siblings,
    // under the 4 (C and A are F's harmonics 3 and 5) and under the ♭6 (C and E♭ are A♭'s harmonics 5 and 3) (F56)
    expect(rows.map(r => (r.family ?? '').replace(/\u00a0/g, ' '))).toEqual(['', '', '', 'sibling, parent: minor 6th', '', 'parent', '', '', 'parent', 'sibling, parent: perfect 4th', '', '', '']);
    const fr = (r: number) => ((Math.round(1200 * Math.log2(r) / 100) % 12) + 12) % 12;
    expect([fr(4 / 3 / 1), fr(4 / 3 * 3 / 2) % 12, fr(4 / 3 * 5 / 4)]).toEqual([5, 0, 9]);   // F; F's 3 = C; F's 5 = A
    expect([fr(8 / 5), fr(8 / 5 * 5 / 4) % 12, fr(8 / 5 * 3 / 2)]).toEqual([8, 0, 3]);        // A♭; its 5 = C; its 3 = E♭
    expect(markWords(rows[10].marks[0])).toBe('near the root’s harmonic 7, fret 31.2¢ sharp');
    // the fit rule's harmonics, by the fret: 3 on 7, 5 on 4, 7 on 10, 9 on 2, each within 32¢ of its fret
    for (const [n, f] of [[3, 7], [5, 4], [7, 10], [9, 2]]) { const c = 1200 * Math.log2(n) % 1200; expect(Math.round(c / 100) % 12).toBe(f); expect(Math.abs(c - 100 * f)).toBeLessThan(32); }
    // the notes: 4 on the ♭7, 5 on the tritone; five, each one line with its link
    expect(rows.filter(r => r.note).map(r => [r.f, r.note])).toEqual([[6, 5], [10, 4]]);
    expect(NOTES.map(n => n[2])).toEqual(['fiveLimit', 'td', 'fit', 'harmonic7', 'tritone']);
    for (const [a, t, , b] of NOTES) expect((a + t + b).length, a + t + b).toBeLessThan(170);   // (each a footnote's line or two, not a paragraph)
    expect(NOTES[4].join('')).not.toMatch(/matters little/);
    expect(oddLimit([6, 5])).toBe(5); expect(oddLimit([45, 32])).toBe(45); expect(oddLimit([16, 15])).toBe(15);
    // each row's ratio is the one that weighs most in its fret's TD₁₂ price (SPEC §4: 3^a·5^b, |a| ≤ 6, |b| ≤ 3, a 15¢
    // bell curve and 2^(−2t)), computed apart from the core; at the tritone 45/32 and 64/45 weigh the same
    const cands: { r: string; w: (k: number) => number }[] = [];
    for (let a = -6; a <= 6; a++) for (let b = -3; b <= 3; b++) {
      let n = (a > 0 ? 3 ** a : 1) * (b > 0 ? 5 ** b : 1), d = (a < 0 ? 3 ** -a : 1) * (b < 0 ? 5 ** -b : 1);
      const t = Math.log2(Math.max(n, d)); while (n >= 2 * d) d *= 2; while (n < d) n *= 2;
      const c = 1200 * Math.log2(n / d);
      cands.push({ r: `${n}/${d}`, w: k => { const x = Math.min(Math.abs(c - 100 * k), 1200 - Math.abs(c - 100 * k)); return Math.exp(-x * x / 450) * 2 ** (-2 * t); } });
    }
    for (let k = 0; k < 12; k++) {
      const ws = cands.map(x => x.w(k)), top = Math.max(...ws), best = cands.filter((_, i) => ws[i] > top * (1 - 1e-9)).map(x => x.r).sort();
      expect(best, `fret ${k}`).toEqual(rows[k].readings.map(x => x.ratio.join('/')).sort());
    }
    expect(nearest(6)).toEqual([2, 1]); expect(nearest(2)).toEqual([2, 0]); expect(nearest(10)).toEqual([-2, 0]);
    for (let f = 1; f <= 11; f++) { if (f === 6) continue; const a = rows[f].readings[0], b = rows[12 - f].readings[0]; near(a.ratio[0] / a.ratio[1] * b.ratio[0] / b.ratio[1], 2, 1e-12); near(a.dev, -b.dev, 1e-9); expect(a.odd).toBe(b.odd); }
    expect(fretWords(0.01)).toBe('exact');
  });

});

// ---------------------------------------------------------------------------------------------------- Part II
// Chapters 9 to 13 and Breakout A (docs/BOOK_FIGURES.md, Part II): every name, numeral, place, grip, ratio and pitch the
// figures show or the sounds play, against the spec's tables and their derivation.
describe('Part II: grips, keys, moves, sevenths, the two switches', async () => {
  const K = await import('../src/book/keyTheory');
  const M = await import('../src/book/figures/keyMaps');
  const { pcOf } = await import('../src/models/note');
  const { names } = await import('../src/core/cd');
  const nm = (p: [number, number]) => names(p)[0];
  const { tri, degreeOf } = await import('../src/core/cd');
  const { moveWords } = await import('../src/book/figures/moveFigure');
  const { scaleRun } = await import('../src/book/figures/twoSwitches');
  const { scaleOnString } = await import('../src/book/figures/scaleString');
  const { gridsOf, parseMarks } = await import('../src/book/figures/chordGrids');
  it('every grip spells its chord, can be held, and sounds the spec’s notes', () => {
    const want: Record<string, string> = { C: 'C3 E3 G3 C4 E4', F: 'F3 A3 C4 F4', G: 'G2 B2 D3 G3 B3 G4', G7: 'G2 B2 D3 G3 B3 F4', Am: 'A2 E3 A3 C4 E4',
      Dm: 'D3 A3 D4 F4', Em: 'E2 B2 E3 G3 B3 E4', E: 'E2 B2 E3 G♯3 B3 E4', E7: 'E2 B2 D3 G♯3 B3 E4', 'B°': 'B3 D4 F4', Cmaj7: 'C3 E3 G3 B3 E4',
      C7: 'C3 E3 B♭3 C4 E4', Am7: 'A2 E3 G3 C4 E4', AmMaj7: 'A2 E3 G♯3 C4 E4', Am6: 'A2 F♯3 A3 C4 E4', Fmaj7: 'F3 A3 C4 E4',
      Csus4: 'C3 F3 G3 C4 F4', C6: 'C3 G3 C4 E4 A4', 'B♭': 'B♭2 F3 B♭3 D4 F4' };
    for (const [n, s] of Object.entries(want)) expect(K.gripOf(n).names.join(' '), n).toBe(s);
    for (const n of Object.keys(K.GRIPS)) {
      // every note the chord's; every note of it there, but the 5th, which a four-note grip may leave out (C7 x32310)
      const g = K.gripOf(n), pcs = new Set(g.midi.map(m => m % 12)), all = g.chord.notes.map(pcOf), five = g.chord.formula.indexOf('5');
      expect([...pcs].every(x => all.includes(x)), n).toBe(true);
      expect(all.filter((x, i) => !pcs.has(x) && !(i === five && all.length > 3)), n).toEqual([]); expect(K.holdable(g.frets), n).toBe(true);
    }
    // the checks the text depends on: G7 then C on the top two strings; one finger changes in each pair
    expect(K.gripOf('G7').names.slice(-2)).toEqual(['B3', 'F4']); expect(K.gripOf('C').names.slice(-2)).toEqual(['C4', 'E4']);
    const diff = (a: string, b: string) => K.gripOf(a).frets.flatMap((f, s) => (f !== K.gripOf(b).frets[s] ? [s] : []));
    expect(diff('C', 'Cmaj7')).toEqual([4]); expect(diff('C', 'C7')).toEqual([3]); expect(diff('Am', 'Am7')).toEqual([3]);
    expect(K.gripOf('Am7').names.slice(-3)).toEqual(['G3', 'C4', 'E4']);
    expect(['Am', 'AmMaj7', 'Am7', 'Am6', 'Fmaj7'].map(n => { const g = K.gripOf(n), s = g.frets.findIndex((f, i) => f !== null && g.names[g.frets.slice(0, i + 1).filter(x => x !== null).length - 1] === ['A3', 'G♯3', 'G3', 'F♯3', 'F3'][['Am', 'AmMaj7', 'Am7', 'Am6', 'Fmaj7'].indexOf(n)]); return [s, g.frets[s]]; }))
      .toEqual([[3, 2], [3, 1], [3, 0], [2, 4], [2, 3]]);
  });
  it('key-build: F C G on the key’s row, their chords, seven notes, C and G in two chords each', () => {
    const b = M.buildSteps('C');
    expect(b.majors.map(c => [c.name, c.numeral])).toEqual([['F', 'IV'], ['C', 'I'], ['G', 'V']]);
    expect(b.roots).toEqual([[-1, 0], [0, 0], [1, 0]]);
    const at = Object.fromEntries(b.pts.map(p => [b.nameOf(p), p]));
    expect(at).toEqual({ F: [-1, 0], A: [-1, 1], C: [0, 0], E: [0, 1], G: [1, 0], B: [1, 1], D: [2, 0] });
    expect(b.shared.map(b.nameOf).sort()).toEqual(['C', 'G']);
    expect(b.pts.map(p => `${b.nameOf(p)}:${b.holds(p).map(c => c.numeral).join('+')}`).sort()).toEqual(['A:IV', 'B:V', 'C:IV+I', 'D:V', 'E:I', 'F:IV', 'G:I+V']);
  });
  it('key-chords: the minors between, their shared edges, the diminished chain and its comma', () => {
    const s = M.chordSteps('C');
    expect(s.minors.map(c => [c.name, c.numeral])).toEqual([['Dm', 'ii'], ['Em', 'iii'], ['Am', 'vi']]);
    const e = (c: string) => s.shared.filter(x => x.chord === c).map(x => x.e.map(nm).sort().join('–')).sort();
    expect([e('Am'), e('Em'), e('Dm')]).toEqual([['A–C', 'C–E'], ['B–G', 'E–G'], ['A–F']]);
    expect(tri0(s, 'Dm')).toEqual([[-2, 1], [-1, 0], [-1, 1]]);
    expect(s.p.chain).toEqual([[1, 1], [2, 0], [3, -1]]); expect(s.p.chain.map(nm)).toEqual(['B', 'D', 'F']);
    expect([T.gridRatio(-2, 1), T.gridRatio(2, 0), T.gridRatio(3, -1), T.gridRatio(-1, 0)]).toEqual([[10, 9], [9, 8], [27, 20], [4, 3]]);
    near(T.ct((9 / 8) / (10 / 9)), 21.5, 0.05); near(T.ct((27 / 20) / (4 / 3)), 21.5, 0.05);
    // B° with the key's own notes, B (15/8), D (9/8), F (4/3): 45 : 54 : 64; B–D 6/5, D–F 32/27, B–F 64/45
    expect(T.platform([[15, 8], [9, 4], [8, 3]]).planks).toEqual([45, 54, 64]);
    expect([T.reduce([54, 45]), T.reduce([64, 54]), T.reduce([64, 45])]).toEqual([[6, 5], [32, 27], [64, 45]]);
  });
  const tri0 = (s: ReturnType<typeof M.chordSteps>, n: string) => tri(...s.seven.find(c => c.name === n)!.tri!.place);
  it('two-homes: one count from C and from A; I–IV–V–I for each home', () => {
    const h = M.homesOf('C');
    expect(h.seven.C.map(c => `${c.name} ${c.numeral}`)).toEqual(['C I', 'Dm ii', 'Em iii', 'F IV', 'G V', 'Am vi', 'B° vii°']);
    expect(h.seven.Am.map(c => `${c.name} ${c.numeral}`)).toEqual(['Am i', 'B° ii°', 'C ♭III', 'Dm iv', 'Em v', 'F ♭VI', 'G ♭VII']);
    // the same chords on the same notes: the minor patch is the major one moved by (4, −1), a comma, drawn the same
    expect(h.min.corners.length).toBe(h.maj.corners.length);
    // degrees against A's major scale: C ♭3, F ♭6, G ♭7
    expect(['C', 'F', 'G'].map(n => degreeOf(n, pcOf(n), 9, '').replace(/\u0302/g, ''))).toEqual(['♭3', '♭6', '♭7']);
  });
  it('functions: tonic C Am Em, subdominant Dm F, dominant G B°; the notes neighbors share', () => {
    expect(M.functionsOf('C').groups.map(g => [g.f, g.chords.map(c => c.name)])).toEqual([['tonic', ['C', 'Em', 'Am']], ['subdominant', ['Dm', 'F']], ['dominant', ['G', 'B°']]]);
    expect([['Am', 'C'], ['Em', 'C'], ['Dm', 'F'], ['B°', 'G'], ['Am', 'F'], ['Em', 'G']].map(([a, b]) => M.sharedNotes(a, b).join(' ')))
      .toEqual(['C E', 'E G', 'F A', 'B D', 'A C', 'G B']);
  });
  it('add-seventh: each chord, its 7th, the triad the 7th completes, the shared edge, the name and numeral', () => {
    const rows = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°'].map(n => { const s = M.seventhOf('C', n); return [s.name, s.numeral, s.upper.name, s.sharedPts.map(nm).join('–')]; });
    expect(rows).toEqual([['Cmaj7', 'Imaj7', 'Em', 'E–G'], ['Dm7', 'ii7', 'F', 'F–A'], ['Em7', 'iii7', 'G', 'G–B'], ['Fmaj7', 'IVmaj7', 'Am', 'A–C'],
      ['G7', 'V7', 'B°', 'B–D'], ['Am7', 'vi7', 'C', 'C–E'], ['Bø7', 'viiø7', 'Dm', 'D–F']]);
    // the 7th's place: Cmaj7's B is (1, 1), the key's; G7's F the chain's (3, −1); Bø7's Dm the copy on the chain's D–F edge
    expect(M.seventhOf('C', 'C').sevPt).toEqual([1, 1]); expect(M.seventhOf('C', 'G').sevPt).toEqual([3, -1]);
    expect(M.seventhOf('C', 'B°').upperTri!.place).toEqual(['dn', 2, -1]); expect(M.seventhOf('C', 'C').upperTri!.place).toEqual(['dn', 0, 0]);
    expect(M.seventhOf('C', 'C').threes).toEqual(['Em7', 'Am7']);
  });
  it('move: what stays, what moves and by how many frets; the two notes’ pitches', () => {
    expect(moveWords('G7', 'C')).toBe('G stays. B rises 1 fret to C. D moves 2 frets, to C or E. F falls 1 fret to E.');
    expect(moveWords('F', 'C')).toBe('C stays. F falls 1 fret to E. A falls 2 frets to G.');
    expect(moveWords('G7', 'Am')).toBe('G rises 2 frets to A. B rises 1 fret to C. D moves 2 frets, to C or E. F falls 1 fret to E.');
    expect(moveWords('Em', 'Am')).toBe('E stays. G rises 2 frets to A. B rises 1 fret to C.');
    expect(moveWords('E', 'Am')).toBe('E stays. G♯ rises 1 fret to A. B rises 1 fret to C.');
    expect(moveWords('E7', 'Am')).toBe('E stays. G♯ rises 1 fret to A. B rises 1 fret to C. D falls 2 frets to C.');
    const hz = (ms: number[]) => ms.map(m => +midiHz(m).toFixed(2));
    const g = K.featured('G7', 'C'), e = K.featured('E7', 'Am');
    expect([hz(g.from), hz(g.to)]).toEqual([[246.94, 349.23], [261.63, 329.63]]);
    expect([hz(e.from), hz(e.to)]).toEqual([[207.65, 293.66], [220, 261.63]]);
    // pure, in the key: B → C and F → E 16/15 (111.7¢); the tritone 64/45 (609.8¢) onto 5/4; G♯ → A 16/15, D → C and G → A 10/9
    near(T.ct(16 / 15), 111.7, 0.05); near(T.ct(64 / 45), 609.8, 0.05); near(T.ct(10 / 9), 182.4, 0.05);
    near((5 / 3) / (25 / 16), 16 / 15, 1e-12); near((3 / 2) / (5 / 4) * (64 / 45) / (64 / 45), 6 / 5, 1e-12);
  });
  it('two-switches: the four settings, their steps, chords and numerals; what each switch changes', () => {
    const rows = [[false, false], [false, true], [true, true], [true, false]].map(([a, b]) => K.minorSetting('A', a, b));
    expect(rows.map(r => [r.name, r.notes.join(' '), r.steps.join(' '), r.chords.map(c => c.name).join(' '), r.chords.map(c => c.numeral).join(' ')])).toEqual([
      ['natural minor', 'A B C D E F G', '2 1 2 2 1 2 2', 'Am B° C Dm Em F G', 'i ii° ♭III iv v ♭VI ♭VII'],
      ['harmonic minor', 'A B C D E F G♯', '2 1 2 2 1 3 1', 'Am B° C+ Dm E F G♯°', 'i ii° ♭III+ iv V ♭VI vii°'],
      ['melodic minor (the jazz form)', 'A B C D E F♯ G♯', '2 1 2 2 2 2 1', 'Am Bm C+ D E F♯° G♯°', 'i ii ♭III+ IV V vi° vii°'],
      ['Dorian', 'A B C D E F♯ G', '2 1 2 2 2 1 2', 'Am Bm C D Em F♯° G', 'i ii ♭III IV v vi° ♭VII']]);
    // the one count agrees with the app's numerals wherever the app names the chord in A minor
    for (const r of rows) for (const c of r.chords) { const a = K.numeralIn('Am', c.name); if (a) expect(a, c.name).toBe(c.numeral); }
    // raising the 7 changes the chords on ♭3, 5 and 7; raising the 6, those on 2, 4 and 6
    const changed = (x: typeof rows[0], y: typeof rows[0]) => x.chords.flatMap((c, i) => (c.name !== y.chords[i].name ? [i + 1] : []));
    expect(changed(rows[0], rows[1])).toEqual([3, 5, 7]); expect(changed(rows[0], rows[3])).toEqual([2, 4, 6]);
    expect(scaleRun(rows[2]).map((m: number) => pitchName(m, rows[2].notes)).join(' ')).toBe('A3 B3 C4 D4 E4 F♯4 G♯4 A4 G♯4 F♯4 E4 D4 C4 B3 A3');
  });
  it('scale-string: C on the B string, its frets and steps, its pitches', () => {
    const s = scaleOnString('C', 'B');
    expect(s.notes.map((n: { name: string; fret: number }) => `${n.name.replace(/\d/, '')} ${n.fret}`)).toEqual(['C 1', 'D 3', 'E 5', 'F 6', 'G 8', 'A 10', 'B 12', 'C 13']);
    expect(s.steps).toEqual([2, 2, 1, 2, 2, 2, 1]);
    expect(s.notes.map((n: { midi: number }) => +midiHz(n.midi).toFixed(2))).toEqual([261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25]);
  });
  it('chord-grids: names, numerals in the chapter’s key, the marked notes', () => {
    const row = (cs: string, key: string, marks?: string) => gridsOf(cs.split(','), parseMarks(marks), key).map((r: { g: { name: string; names: string[]; midi: number[] }; numeral: string; rings: number[] }) => [r.g.name, r.numeral, r.rings.map(m => r.g.names[r.g.midi.indexOf(m)]).join('+')]);
    expect(row('C,Dm,Em,F,G,Am,B°', 'C').map((r: string[]) => r[1])).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(row('Cmaj7,Dm7,Em7,Fmaj7,G7,Am7,Bø7', 'C').map((r: string[]) => r[1])).toEqual(['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7']);
    expect(row('G7,C', 'C', 'B>C,F>E')).toEqual([['G7', 'V7', 'B3+F4'], ['C', 'I', 'C4+E4']]);
    expect(row('C,Cmaj7,C7,Am,Am7', 'C', 'C>B>B♭>A>G').map((r: string[]) => r[2])).toEqual(['C4', 'B3', 'B♭3', 'A3', 'G3']);
    expect(row('Am,AmMaj7,Am7,Am6,Fmaj7', 'Am', 'A>G♯>G>F♯>F')).toEqual([['Am', 'i', 'A3'], ['AmMaj7', 'i(maj7)', 'G♯3'], ['Am7', 'i7', 'G3'], ['Am6', 'i6', 'F♯3'], ['Fmaj7', '♭VImaj7', 'F3']]);
  });
  it('the platform’s Part II presets: planks, bottom notes, the frets against the planks', async () => {
    const { RATIO_PRESETS: P, ratioPlatform, pitchOf } = await import('../src/book/figures/platformTwo');
    const pl = (p: string, v: string) => { const pre = P[p], va = pre.variants.find(x => x.id === v)!; return { pre, va, ...ratioPlatform(pre, va) }; };
    const d = pl('diminished', 'h7'); expect(d.planks).toEqual([5, 6, 7]); near(d.base, 98, 0.005);
    d.va.notes.forEach((x, i) => near(pitchOf(d.pre, x, true), [490, 588, 686][i], 0.01));
    const cents = (x: { va: { notes: { n: number }[] }; base: number }, i: number) => { const p = T.fretHz(x.va.notes[i].n) / x.base; return T.ct(p / Math.round(p)); };
    near(cents(d, 0), 13.7, 0.05); near(cents(d, 1), -2.0, 0.05); near(cents(d, 2), 31.2, 0.05);
    const dk = pl('diminished', 'key'); expect(dk.planks).toEqual([45, 54, 64]); near(dk.base, 490 / 45, 0.005); near(pitchOf(dk.pre, dk.va.notes[2], true), 696.89, 0.01);
    near(T.ct(696.89 / 686), 27.3, 0.05);
    const m7 = pl('major-7th', 'maj7'); expect(m7.planks).toEqual([8, 10, 12, 15]); expect(m7.odd).toEqual([1, 5, 3, 15]); near(m7.base, 16.35, 0.005);
    near(15 * m7.base, 245.27, 0.005); near(16 * m7.base, 261.63, 0.005); near(T.ct(246.94 / (15 * m7.base)), 11.7, 0.05);
    expect(pl('major-7th', 'm7').planks).toEqual([10, 12, 15, 18]); expect(pl('major-7th', 'm7').odd).toEqual([5, 3, 15, 9]);
    expect(pl('major-7th', 'dom7').planks).toEqual([4, 5, 6, 7]); expect(pl('major-7th', 'dom7key').planks).toEqual([36, 45, 54, 64]);
    expect(pl('major-7th', 'hdim').planks).toEqual([5, 6, 7, 9]); expect(pl('major-7th', 'hdimkey').planks).toEqual([45, 54, 64, 80]);
    near(T.ct(7 / 5), 582.5, 0.05);
    const am = pl('minor-with-floor', 'am'), fl = pl('minor-with-floor', 'floor'), gs = pl('minor-with-floor', 'gsharp');
    expect([am.planks, fl.planks, gs.planks]).toEqual([[10, 12, 15], [8, 10, 12, 15], [40, 48, 60, 75]]); near(am.base, 22); near(fl.base, 22); near(gs.base, 5.5);
    expect(fl.va.notes.map(x => +pitchOf(fl.pre, x, true).toFixed(2))).toEqual([176, 220, 264, 330]); expect(gs.odd).toEqual([5, 3, 15, 75]);
    near(T.ct(25 / 16), 772.6, 0.05);
    // the fret's F: B and D pure, F on its fret, 31.2¢ above plank 7
    const df = pl('diminished', 'fret'); expect(df.planks).toEqual([5, 6, 7]); near(T.ct(pitchOf(df.pre, df.va.notes[2], true) / (7 * df.base)), 31.2, 0.05);
  });
  it('every “Show me” of Part II opens a key and a chord the app reads', async () => {
    const { CHAPTERS, allBlocks } = await import('../src/book/book');
    const { readChord } = await import('../src/models/chordText');
    const shows = CHAPTERS.filter(c => c.part.startsWith('II ')).flatMap(c => allBlocks(c.blocks).flatMap(b => (b.kind === 'show' ? [b] : b.kind === 'try' ? b.items.flatMap(i => (i.show ? [i.show] : [])) : [])));
    expect(shows.length).toBeGreaterThanOrEqual(6);
    for (const s of shows) { expect(s.key).toMatch(/^[A-G][♯♭]?m?$/); if (s.chord) expect(readChord(s.chord).ok, s.chord).toBe(true); }
    expect(shows.map(s => s.chord)).toEqual(expect.arrayContaining(['G7', 'Cmaj7', 'E7']));
  });
  it('the sounds of Part II: their notes, as the spec lists them', () => {
    const f = (id: keyof typeof PROGRAMS) => program(id).map(fs);
    const tc = f('three-chords'); expect(tc.slice(0, 4).map(x => x.length)).toEqual([4, 5, 6, 5]);
    expect(tc.slice(4).flat()).toEqual([261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25]);
    expect(program('three-chords').map(s => s.dur)).toEqual([1.5, 1.5, 1.5, 1.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1.5]);
    expect(f('dim-on-g')).toEqual([[246.94, 293.66, 349.23], [98, 246.94, 293.66, 349.23]]);
    expect(program('two-rests').map(s => [s.label!.split(':')[0], s.dur])).toEqual([['C', 1.2], ['F', 1.2], ['G', 1.2], ['C', 2.5], ['Am', 1.2], ['Dm', 1.2], ['Em', 1.2], ['Am', 2.5]]);
    expect(f('around-the-circle').flat()).toEqual([261.63, 392, 293.66, 440, 329.63, 493.88, 369.99, 277.18, 415.3, 311.13, 466.16, 349.23, 261.63, 261.63, 261.63]);
    expect(program('three-jobs').map(s => [s.label!.split(':')[0] || '|', s.dur])).toEqual([['C', 1.5], ['F', 1.5], ['G', 1.5], ['|', 2], ['C', 3]]);
    const chords = (id: keyof typeof PROGRAMS) => program(id).map(s => s.label!.split(':')[0] || '|').join(' ');
    expect(chords('three-endings')).toBe('C F G7 C | C Am F C | C F G7 Am');
    expect(chords('three-endings-minor')).toBe('Am Dm Em Am | Am Dm E Am | Am Dm E7 Am');
    expect(chords('am-to-f')).toBe('Am F G C | Am F E7 Am | F B♭ C7 Am F');
    expect(f('four-sevenths')).toEqual([[130.81, 164.81, 196, 246.94], [130.81, 164.81, 196, 233.08], [130.81, 155.56, 196, 233.08], [130.81, 155.56, 185, 233.08]]);
    expect(chords('sus-and-six')).toBe('C Csus4 C C6 Am7'); expect(fs(program('sus-and-six')[1])).toEqual([130.81, 174.61, 196, 261.63, 349.23]);
    // the walking line: the moving note brought out, A3 G♯3 G3 F♯3 F3
    const loud = program('walking-line').map(s => { const v = s.voices!, top = Math.max(...v.map(x => x.amps[0])); return +v.find(x => x.amps[0] === top)!.f.toFixed(2); });
    expect(loud).toEqual([220, 207.65, 196, 185, 174.61]);
    // strummed low to high over 0.15 s
    expect(program('three-chords')[1].voices!.map(v => +v.at!.toFixed(4))).toEqual([0, 0.0375, 0.075, 0.1125, 0.15]);
  });
});

describe('Part II in a page: every chapter finished, every figure drawn and answering', () => {
  const hooks = { markdown: (t: string) => { const p = document.createElement('p'); p.textContent = t; return [p]; }, level: 'intermediate' as const, show() {}, go() {} };
  it('Chapters 9 to 13 and Breakout A are finished: no placeholder, every figure drawn', async () => {
    const { renderChapter } = await import('../src/book/render');
    const { CHAPTERS, DRAFT_CHAPTERS } = await import('../src/book/book');
    for (const id of ['ch09', 'ch10', 'brA', 'ch11', 'ch12', 'ch13']) {
      expect(DRAFT_CHAPTERS.map(c => c.id), id).not.toContain(id);
      const c = CHAPTERS.find(x => x.id === id)!, page = document.createElement('article'); document.body.append(page);
      const stop = renderChapter(page, c, hooks);
      expect(page.querySelector('.book-missing'), id).toBeNull();
      for (const f of page.querySelectorAll('figure.book-fig')) expect(f.children.length, `${id} ${f.getAttribute('data-fig')}`).toBeGreaterThan(0);
      stop(); page.remove();
    }
  });
  it('each figure’s controls answer, and what it plays is what it shows', async () => {
    const { BookState } = await import('../src/book/figures/state');
    const { partTwo } = await import('../src/book/figures/partTwo');
    const heard: Step[][] = [], st = new BookState();
    st.voice = (steps: Step[]) => { heard.push(steps); return { stop() {}, mask() {}, sounding: false }; };
    const mk = (id: string, p: Record<string, string>, ch = 'ch09') => { const el = partTwo(id, st, p, 'intermediate', ch) as HTMLElement; document.body.append(el); return el; };
    const say = (el: Element) => el.querySelector('.book-readout')!.textContent;
    // key-build: three steps
    const kb = mk('key-build', { key: 'C' }); const next = () => [...kb.querySelectorAll<HTMLButtonElement>('.book-btn')].find(b => b.textContent === 'Next')!.click();
    expect(say(kb)).toBe('F, C, G: three roots a 5th apart, on the key’s row.');
    next(); next(); expect(say(kb)).toBe('7 notes: C D E F G A B. C is in F and C; G is in C and G.'); expect(kb.querySelectorAll('.book-ring').length).toBe(2);
    // key-chords: step 3 names the chain and its comma
    const kc = mk('key-chords', { key: 'C' }); const n2 = () => [...kc.querySelectorAll<HTMLButtonElement>('.book-btn')].find(b => b.textContent === 'Next')!.click();
    n2(); expect(say(kc)).toContain('Dm’s D is not G’s: 10/9 and 9/8 of C, 21.5¢ apart pure, one fret on the guitar.'); expect(kc.querySelectorAll('.book-shared').length).toBe(5);
    n2(); expect(say(kc)).toContain('B° (vii°) has no triangle: B, D, F'); expect(say(kc)).toContain('27/20, 21.5¢ above the key’s F (4/3)');
    // two-homes: the switch moves the numerals; I–IV–V–I for the home shown
    const th = mk('two-homes', { key: 'C' });
    th.querySelector<HTMLButtonElement>('.book-seg button[data-v="Am"]')!.click();
    expect(say(th)).toBe('Am i · B° ii° · C ♭III · Dm iv · Em v · F ♭VI · G ♭VII');
    th.querySelector<HTMLButtonElement>('.book-btn-play')!.click();
    expect(heard.at(-1)!.map(s => s.label!.split(':')[0])).toEqual(['Am', 'Dm', 'Em', 'Am']);
    // chord-grids: a grid strums its grip; the marked notes in turn
    const cg = mk('chord-grids', { chords: 'G7,C', marks: 'B>C,F>E' }, 'ch11');
    cg.querySelector<HTMLButtonElement>('.book-grid')!.click(); expect(heard.at(-1)![0].voices!.map(v => +v.f.toFixed(2))).toEqual([98, 123.47, 146.83, 196, 246.94, 349.23]);
    cg.querySelector<HTMLButtonElement>('.book-btn-play')!.click(); expect(heard.at(-1)!.map(fs)).toEqual([[246.94, 349.23], [261.63, 329.63]]);
    expect(cg.querySelectorAll('.book-gridring').length).toBe(4);
    // move: the two notes
    const mv = mk('move', { key: 'C', from: 'G7', to: 'C' }, 'ch11');
    [...mv.querySelectorAll<HTMLButtonElement>('.book-btn-play')][1].click(); expect(heard.at(-1)!.map(fs)).toEqual([[246.94, 349.23], [261.63, 329.63]]);
    expect(say(mv)).toBe('B3 and F4, then C4 and E4: the tritone closes.');
    // add-seventh: the switch adds the 7th and names the chord
    const as = mk('add-seventh', { key: 'C', chord: 'C' }, 'ch12');
    as.querySelector<HTMLButtonElement>('.book-seg button[data-v="on"]')!.click();
    expect(say(as)).toBe('C + B = Cmaj7 (Imaj7): C and Em sharing E–G. It shares three notes with Em7 and with Am7.');
    // two-switches: raising the 7 marks ♭III, v, ♭VII as changed
    const ts = mk('two-switches', { key: 'Am' }, 'ch13');
    ts.querySelectorAll<HTMLElement>('.book-seg')[1].querySelector<HTMLButtonElement>('button[data-v="r"]')!.click();
    expect([...ts.querySelectorAll('.book-chordchip.changed')].map(b => b.getAttribute('data-chord'))).toEqual(['C+', 'E', 'G♯°']);
    expect(say(ts)).toBe('Changed: C → C+ (♭III+), Em → E (V), G → G♯° (vii°).');
    // the platform's Part II preset: the frets against the planks, in words
    const pf = mk('platform', { preset: 'diminished' }, 'ch10');
    expect(say(pf)).toBe('Planks 5 : 6 : 7 of 98.00 Hz (folded 5 : 3 : 7).');
    pf.querySelectorAll<HTMLElement>('.book-seg')[1].querySelector<HTMLButtonElement>('button[data-v="frets"]')!.click();
    expect(say(pf)).toBe('On the frets: B 13.7¢ above plank 5, D 2.0¢ below plank 6, F 31.2¢ above plank 7.');
    expect(mk('platform', { preset: 'major' }, 'ch03') ?? null).toBeNull;
    st.dispose();
  });
});

describe('Chapter 2: the two-notes slider by keyboard', () => {
  it('the arrow keys step from stop to stop, up and down', async () => {
    const { BookState } = await import('../src/book/figures/state');
    const { twoNotes } = await import('../src/book/figures/twoNotes');
    const st = new BookState();
    st.voice = () => ({ stop() {}, mask() {}, sounding: false, tune() {} } as never);
    const fig = twoNotes(st, {}); document.body.append(fig);
    const sl = fig.querySelector<HTMLInputElement>('input[type=range]')!;
    const key = (k: string) => sl.dispatchEvent(new KeyboardEvent('keydown', { key: k, cancelable: true }));
    const start = +sl.value;
    key('ArrowRight');
    const up1 = +sl.value;
    expect(up1).toBeGreaterThan(start);
    expect(settle(up1, true)).not.toBeNull();
    key('ArrowRight');
    expect(+sl.value).toBeGreaterThan(up1);
    key('ArrowLeft');
    expect(+sl.value).toBeCloseTo(up1, 1);
    st.dispose();
  });
});
