// @vitest-environment happy-dom
// Review RR7.1 round 3, pass B (audits/review-rr7r3-b.md): Chapters 2, 5, 6, 7 and 8. What the text states as a number
// is computed here and compared with the text as written; what it says a figure or the map does is done to the figure.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from '../src/book/tuning';
import { td } from '../src/core/cd';
import { LOW, settle, stopLabel, upperAt } from '../src/book/figures/twoNotes';
import { COUNTS, LOWS, axisTop, dips } from '../src/book/figures/roughness';
import { fretHzOf } from '../src/book/figures/window';
import { mapPiece } from '../src/book/figures/mapPiece';
import { BookState } from '../src/book/figures/state';

const text = (file: string) => readFileSync(`src/book/${file}`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const CH2 = text('ch02-two-notes.md'), CH5 = text('ch05-family-ties.md'), CH6 = text('ch06-the-bargain.md'), CH7 = text('ch07-never-comes-home.md'), CH8 = text('ch08-the-map-is-a-window.md');
const fretR = (k: number, f: number, n = 6) => T.roughness(f, 2 ** (k / 12), n);
/** the same model with each pair weighted by the product of the two strengths (the other published weighting) */
const prodR = (k: number, f: number, n = 6) => { let s = 0; for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) s += T.pairRoughness(i * f, j * f * 2 ** (k / 12), 1, 1) / (i * j); return s; };

describe('Chapter 8: what the text says of the map’s lines holds at every level (RR3B1, High)', () => {
  it('no sentence about "every solid line"; the three lines are told apart by direction', () => {
    expect(CH8).not.toMatch(/every solid line/i);
    expect(CH8).toContain('A level line joins a note to its harmonic 3, and a line up the slant joins it to its harmonic 5');
    expect(CH8).toContain('The third line joins those two relatives to each other');
    // the story (outside the marked sections) never says "solid" or "dotted": which lines are dotted depends on the level
    const story = CH8.replace(/^:::(intermediate|advanced|math)[\s\S]*?^:::\s*$/gm, '');
    expect(story).not.toMatch(/\bsolid\b|\bdotted\b/i);
  });
  it('the piece of the map under it: three edges at every level; the minor 3rd dotted from Intermediate, as "The edges" says', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
      const st = new BookState(), el = mapPiece(st, { key: 'C', notes: 'C,G,E' }, level); document.body.append(el);
      const lines = [...el.querySelectorAll('line')].filter(l => l.getAttribute('stroke-linecap') === 'round');
      const dotted = lines.filter(l => l.hasAttribute('stroke-dasharray'));
      expect(lines.length, level).toBe(3);
      if (level !== 'beginner') expect(dotted.length, level).toBe(1);
      st.dispose(); el.remove();
    }
    expect(CH8).toMatch(/^:::intermediate The edges \| Why is the minor-3rd edge drawn dotted\?/m);
  });
  it('the drift is signed as the window figure signs it: pure minus fret, 1.955·a − 13.686·b (RR3B20)', () => {
    expect(CH8).toContain('1.955·a − 13.686·b cents'); expect(CH8).not.toContain('13.686·b − 1.955·a');
    expect(T.drift(4, -1).toFixed(2)).toBe('21.51'); expect(T.drift(0, 3).toFixed(2)).toBe('-41.06'); expect(T.drift(12, 0).toFixed(2)).toBe('23.46');
    for (const s of ['→ 7.82 + 13.69 = 21.51', '→ −41.06', '→ 23.46']) expect(CH8).toContain(s);
  });
  it('the window figure on the frets: twins sound one pitch (RR3B21)', () => {
    // C's two Ds, (2, 0) and (−2, 1), and the same in a window moved to G
    expect(fretHzOf([2, 0], [0, 0])).toBeCloseTo(fretHzOf([-2, 1], [0, 0]), 9); expect(fretHzOf([2, 0], [0, 0])).toBeCloseTo(T.C4 * 2 ** (2 / 12), 9);
    expect(fretHzOf([3, 0], [1, 0])).toBeCloseTo(fretHzOf([-1, 1], [1, 0]), 9);
  });
});

describe('Chapter 2: the two-notes figure can do what the text asks (RR3B2, RR3B3)', () => {
  it('"a hair off the 5th" is the figure’s own switch: on the frets the three pairs swell slowly; no drag can do it', () => {
    expect(CH2).toContain('Now switch the figure to "On the frets". The E moves a hair off the pure 5th');
    expect(CH2).not.toMatch(/nudge the upper note/);
    const e = upperAt(T.STOPS.find(s => s.id === '5th')!, false), beats = [1, 2, 3].map(k => Math.abs(3 * k * LOW - 2 * k * e));
    expect(beats.map(b => b.toFixed(1))).toEqual(['1.5', '3.0', '4.5']);
    for (const b of beats) expect(b).toBeLessThan(T.SWELL_MAX);
    // (why the text does not say "nudge": the slider holds a stop until 12¢ away, where the first pair already beats 9 times a second)
    expect(settle(713, true)?.id).toBe('5th'); expect(settle(714.1, true)).toBeNull();
    expect(2 * 660 * (2 ** (12 / 1200) - 1)).toBeGreaterThan(9);
  });
  it('a Beginner’s buttons read the words the chapter uses; P5, m2 and TT come at Intermediate', () => {
    const by = (id: string) => T.STOPS.find(s => s.id === id)!;
    expect(stopLabel(by('5th'), 'beginner')).toBe('5th'); expect(stopLabel(by('half-step'), 'beginner')).toBe('half step'); expect(stopLabel(by('M3'), 'beginner')).toBe('major 3rd');
    expect(stopLabel(by('5th'), 'intermediate')).toBe('P5'); expect(stopLabel(by('tritone'), 'advanced')).toBe('TT');
    for (const s of T.STOPS) expect(stopLabel(s, 'beginner')).not.toMatch(/^[PMm]\d$|^TT$/);
    expect(CH2).toContain('One fret is a **half step**; two frets are a whole step.');
    expect(CH2.indexOf('**half step**')).toBeLessThan(CH2.indexOf('means about a half step'));
  });
  it('the worked products are the products of the factors printed (RR3B11, RR3B12)', () => {
    for (const ch of [CH2, CH6]) for (const m of ch.matchAll(/(\d) × (\d+\.\d\d) = (\d+\.\d\d)/g)) expect((+m[1] * +m[2]).toFixed(2), m[0]).toBe(m[3]);
    expect(CH6).toContain('1.955 + 13.686 = 15.6¢'); expect((T.PYTH / 12 + (T.SYNT - T.PYTH / 3)).toFixed(1)).toBe('15.6');
  });
});

describe('Chapter 2 and 5: roughness, and whose statement each is (RR3B4–RR3B7, RR3B10, RR3B13)', () => {
  const E2 = T.fretHz(-29), A2 = 110, E4 = T.fretHz(-5);
  it('the register claim is the model’s, labeled so, and out of {hearing research}', () => {
    const para = (ch: string, label: string) => ch.split('\n').filter(l => l.startsWith(`{${label}}`));
    for (const ch of [CH2, CH5]) for (const p of para(ch, 'hearing research')) expect(p, p).not.toMatch(/whole step/);
    expect(CH2).not.toContain('there a whole step rubs as much as a half step');
    const model = para(CH2, 'worked out').find(p => /two lowest strings/.test(p) && /0\.49 against the half step’s 0\.44|0\.49 against the half step's 0\.44/.test(p))!;
    expect(model).toMatch(/this model's scores, not measurements/);
    expect(fretR(2, A2).toFixed(2)).toBe('0.49'); expect(fretR(1, A2).toFixed(2)).toBe('0.44');
    // "on the two lowest strings the whole step scores as high": at the open low E and the open A, and with either weighting
    for (const f of [E2, A2]) { expect(fretR(2, f)).toBeGreaterThanOrEqual(fretR(1, f)); expect(prodR(2, f)).toBeGreaterThan(prodR(1, f)); }
    // "weigh each pair by the product … and the whole step leads by more"
    expect(prodR(2, A2) / prodR(1, A2)).toBeGreaterThan(fretR(2, A2) / fretR(1, A2));
    // "from the open high E string's pitch up, the half step is its roughest interval" (six harmonics, every fret to the 24th)
    for (let k = -5; k <= 19; k++) for (let j = 2; j <= 11; j++) expect(fretR(j, T.fretHz(k)), `${j} frets over ${k}`).toBeLessThan(fretR(1, T.fretHz(k)));
    expect(para(CH2, 'practice').some(p => /low interval limits/.test(p))).toBe(true);
  });
  it('Chapter 5: the tritone is less rough than the half step on every fret of the guitar, in the model the app uses', () => {
    expect(CH5).toContain('the tritone comes out less rough than the half step on every fret of the guitar, from the open low E string up');
    expect(CH5).toMatch(/\{worked out\} In the model behind Chapter 2's curve/);
    for (let k = -29; k <= 19; k++) expect(fretR(6, T.fretHz(k)), `over ${k}`).toBeLessThan(fretR(1, T.fretHz(k)));
    // and why it is labeled the model's: with the product weighting the tritone passes the half step on the low E
    expect(prodR(6, E2)).toBeGreaterThan(prodR(1, E2));
    expect(E4).toBeCloseTo(329.63, 2);
  });
  it('Persichetti is named for "sharp" and "mild"; Plomp and Levelt’s listeners judged consonance', () => {
    expect(CH2).toContain('The composer Vincent Persichetti, in a harmony book of 1961');
    expect(CH2).toContain("Persichetti's sorting into sharp and mild dissonances");
    expect(CH2).not.toMatch(/the ear's sorting|agrees with the ear|harmony teaching has names/);
    expect(CH2).toContain('judged least consonant'); expect(CH2).not.toContain('judged roughest');
    // "about two fifths of the half step's": the major 7th against the half step, on the figure's middle C
    expect(fretR(11, T.C4) / fretR(1, T.C4)).toBeCloseTo(0.4, 1); expect(CH2).toContain("about two fifths of the half step's");
  });
  it('where the dips are: only while both meeting harmonics sound (the text), and the figure shows them move', () => {
    expect(CH2).not.toContain('Where the dips are does not.');
    expect(CH2).toContain("a 5th needs the lower note's harmonic 3, a major 6th its harmonic 5");
    expect(dips(T.roughnessCurve(T.C4, 2))).toEqual([726]);                 // no harmonic 3: no dip at 702
    expect(dips(T.roughnessCurve(T.C4, 4))).toEqual([498, 702, 901]);       // no harmonic 5: none at 884
    expect(dips(T.roughnessCurve(T.C4, 6))).toEqual([316, 386, 498, 702, 884]);
  });
  it('the curve is never cut flat: the axis tops every curve the figure can draw', () => {
    const top = axisTop();
    for (const [f] of Object.values(LOWS)) for (const n of COUNTS) expect(Math.max(...T.roughnessCurve(f, n)), `${f} ${n}`).toBeLessThan(top);
    expect(top).toBeLessThan(0.65);
  });
});

describe('Chapters 5, 6, 7: numbers and wording (RR3B8, RR3B9, RR3B17–RR3B19, RR3B24)', () => {
  it('the app’s TD for two notes is log₂ of the odd limit for every fret but the tritone, where it reads 4.644 (25/18)', () => {
    const tdOf = (a: number, b: number) => td([[0, 0]], [[a, b]]).total;
    // the table's rows: | Ties | Odd parts | Odd limit | log₂ |
    const rows = [...CH5.matchAll(/^\| ([^|]+) \| \d+ and \d+ \| (\d+) \| (\d\.\d{3}) \|$/gm)].map(m => ({ ties: m[1], limit: +m[2], log: m[3] }));
    expect(rows.map(r => r.limit)).toEqual([3, 5, 5, 9, 15, 45]);
    for (const r of rows) expect(Math.log2(r.limit).toFixed(3)).toBe(r.log);
    const pts: [number, number][] = [[1, 0], [0, 1], [1, -1], [2, 0], [1, 1]];
    pts.forEach((p, i) => expect(tdOf(...p).toFixed(3), rows[i].ties).toBe(rows[i].log));
    expect(tdOf(2, 1).toFixed(3)).toBe('4.644'); expect(Math.log2(25).toFixed(3)).toBe('4.644');   // 45/32's point: TD takes 25/18
    expect(CH5).toContain('For the first five rows the last column is exactly what the app');
    expect(CH5).toContain('For the tritone TD reads 4.644');
    expect(CH5).not.toMatch(/The last column is exactly/);
  });
  it('harmonic 7’s price is no sum of the two commas’ shares', () => {
    expect(CH6).not.toContain('Everything in the price list is a sum');
    expect(CH6).toContain('Every row of the price list but the last is a sum of those two numbers');
    const h7 = T.PRICES[T.PRICES.length - 1]; expect(h7.name).toBe('harmonic 7');
    expect(Math.abs(T.pureMinusFret(h7.ratio, h7.frets)).toFixed(1)).toBe('31.2'); expect(CH6).toContain('its 31.2¢ comes from neither comma');
    // every other row is m·(a twelfth of the Pythagorean comma) + n·(the 3rd's 13.686), m and n whole
    const p = T.PYTH / 12, t = T.SYNT - T.PYTH / 3;
    for (const r of T.PRICES.slice(0, -1)) {
      const d = T.pureMinusFret(r.ratio, r.frets); let ok = false;
      for (let m = -2; m <= 2; m++) for (let n = -2; n <= 2; n++) if (Math.abs(m * p + n * t - d) < 1e-9) ok = true;
      expect(ok, r.name).toBe(true);
    }
  });
  it('wording: the VL column that is not there, the comma between two names, the sum that was a product', () => {
    expect(CH5).not.toMatch(/The app's VL counts frets/);
    expect(CH7).not.toContain('the same sum'); expect(CH7).not.toContain('a rough near-octave');
    expect(CH7).toContain('twelve 5ths up from C is a B♯, a quarter of a fret above C');
    expect(T.dial(12, 0) / 100).toBeCloseTo(0.25, 1);
    expect(CH6).toContain("an octave under the low E string's own harmonic 5");
    expect(T.fretHz(-13) * 2).toBeCloseTo(5 * T.fretHz(-29), -1);   // G♯3's octave beside E2's harmonic 5 (13.7¢ apart on the frets)
  });
});
