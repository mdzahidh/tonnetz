// @vitest-environment happy-dom
// Part V's figures (Chapters 20 to 22, docs/BOOK_FIGURES-III-V.md): the twelve bars, the blues box (its build and its
// bends), what fits over each chord, the guide tones. Every number against its derivation and the spec's tables; each
// figure drawn in a page, its main control answering, and what it plays the numbers it draws.
import { midiHz } from '../src/models/pitch';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mod } from '../src/core/cd';
import { blues } from '../src/models/blues';
import { pcOf } from '../src/models/note';
import { bluesInBox, fretString, scaleInBox } from '../src/models/voicings';
import type { Step } from '../src/book/listen';
import { BAR_S, bluesForm, openGrip } from '../src/book/figures/twelveBars';
import { bendsDrawn, boxFret, boxOne, degreeOf } from '../src/book/figures/bluesBox';
import { fitsOver } from '../src/book/figures/bluesFit';
import { bassMidi, guidePair, guideStep, subOf } from '../src/book/figures/guideTones';

const ct = (r: number) => 1200 * Math.log2(r);

describe('Chapter 20: the twelve bars', () => {
  it('the form in A: I7 in bars 1–4, 7, 8, 11; IV7 in 5, 6, 10; V7 in 9, 12; the quick change puts D7 in bar 2', () => {
    expect(bluesForm('A').map(c => c.name).join(' ')).toBe('A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7');
    const bars = (n: string) => bluesForm('A').flatMap((c, i) => (c.numeral === n ? [i + 1] : []));
    expect([bars('I7'), bars('IV7'), bars('V7')]).toEqual([[1, 2, 3, 4, 7, 8, 11], [5, 6, 10], [9, 12]]);
    expect(bluesForm('A', true)[1].name).toBe('D7');
  });
  it('the open grips, the chords’ notes, and the roots a 5th apart (D ← A → E)', () => {
    const b = blues('A');
    expect(b.chords.map(c => fretString(openGrip(c)))).toEqual(['x02020', 'xx0212', '020100']);
    expect(b.chords.map(c => c.tones.join(' '))).toEqual(['A C♯ E G', 'D F♯ A C', 'E G♯ B D']);
    expect(b.chords.map(c => mod(pcOf(c.root) - 9, 12))).toEqual([0, 5, 7]);
    expect(BAR_S).toBe(1.2);
  });
});

describe('Chapter 21: the blues box, what fits, the bends', () => {
  it('box 1 is the minor key’s E box; the pentatonic in it, frets 5 to 8, string by string', () => {
    const { box, notes } = boxOne('A');
    expect(box.shape).toBe('E');
    const by = [0, 1, 2, 3, 4, 5].map(s => notes.filter(n => n[0] === s).map(n => n[1]));
    expect(by).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
    // the blues scale's ♭5 (E♭): the 5th string at fret 6 and the 3rd string at fret 8; the major pentatonic (A B C♯ E
    // F♯) lies in the same shape three frets lower
    expect(bluesInBox(9, box).filter(n => !notes.some(m => m[0] === n[0] && m[1] === n[1]))).toEqual([[1, 6], [3, 8]]);
    const major = scaleInBox([9, 11, 1, 4, 6], { ...box, lo: box.lo - 3, hi: box.hi - 3 }).filter(n => n[1] >= 2);
    expect(major.map(n => n[1] + 3)).toEqual(notes.map(n => n[1]));
  });
  it('the build: each chord’s root and ♭7; together A C D E G, 1 ♭3 4 5 ♭7', () => {
    const b = blues('A'), got = b.chords.map(c => [c.root, c.tones[3]]);
    expect(got).toEqual([['A', 'G'], ['D', 'C'], ['E', 'D']]);
    const all = [...new Set(got.flat())].sort((x, y) => mod(pcOf(x) - 9, 12) - mod(pcOf(y) - 9, 12));
    expect(all.join(' ')).toBe('A C D E G'); expect(all.map(n => degreeOf(pcOf(n) - 9)).join(' ')).toBe('1 ♭3 4 5 ♭7');
  });
  it('the marks over each chord: the spec’s table, and the count that fits', () => {
    const row = (r: string) => fitsOver('A', r).map(x => x.mark);
    expect(row('A')).toEqual(['fit', 'blue', 'rub', 'fit', 'fit']);
    expect(row('D')).toEqual(['fit', 'fit', 'fit', 'fit', 'rub']);
    expect(row('E')).toEqual(['rub', 'rub', 'fit', 'fit', 'blue']);
    expect(['A', 'D', 'E'].map(r => row(r).filter(m => m === 'fit').length)).toEqual([3, 4, 2]);
    // the numbers from each chord's root (A C D E G): over A7 1 ♭3 4 5 ♭7; over D7 5 ♭7 1 9 4; over E7 4 ♭6 ♭7 1 ♭3
    const nums = (r: number) => [9, 0, 2, 4, 7].map(pc => degreeOf(pc - r)).join(' ');
    expect([nums(9), nums(2), nums(4)]).toEqual(['1 ♭3 4 5 ♭7', '5 ♭7 1 9 4', '4 ♭6 ♭7 1 ♭3']);
    // the scale's D as IV7's root (4/3 over A) and as harmonic 7 of E (21/16 over A): 27.3¢ apart
    expect(ct(4 / 3) - ct(21 / 16)).toBeCloseTo(27.26, 2);
  });
  it('the bends over A7: D → E on the 3rd string at 7, G → A on the 2nd at 8 (both fit), the curl on C at the 3rd string’s 5th', () => {
    const bs = bendsDrawn('A').map(d => [d.s, d.f, d.up, d.from, d.to, d.fits, d.curl]);
    expect(bs).toEqual(expect.arrayContaining([[3, 7, 2, 'D', 'E', true, false], [4, 8, 2, 'G', 'A', true, false], [3, 5, 0.5, 'C', 'C♯', false, true]]));
    expect(bs.length).toBe(3);
    // the curl: 50¢ above C5, half way to C♯5
    const c5 = midiHz(72), up = c5 * 2 ** (50 / 1200);
    expect(+up.toFixed(2)).toBe(538.58); expect(+midiHz(73).toFixed(2)).toBe(554.37);
  });
});

describe('Chapter 22: the guide tones', () => {
  it('the 3 and ♭7 of each chord on the 4th and 3rd strings, and B♭7’s, the same frets as E7’s', () => {
    const b = blues('A'), pair = (c: { tones: string[] }) => { const p = guidePair(c); return [p.lower.name, p.lower.f, p.upper.name, p.upper.f]; };
    expect(b.chords.map(pair)).toEqual([['G', 5, 'C♯', 6], ['F♯', 4, 'C', 5], ['G♯', 6, 'D', 7]]);
    expect(subOf('A').name).toBe('B♭7'); expect(pair(subOf('A'))).toEqual(['A♭', 6, 'D', 7]);
    // the lower string holds the ♭7 in A7 and the 3 in D7 and E7
    expect(b.chords.map(c => guidePair(c).lower.role)).toEqual(['♭7', '3', '3']);
    // moves, string by string: A7 → D7 −1; D7 → A7 +1; A7 → E7 +1; E7 → D7 −2; E7 → A7 −1
    const mv = (x: number, y: number) => guidePair(b.chords[y]).lower.f - guidePair(b.chords[x]).lower.f;
    expect([mv(0, 1), mv(1, 0), mv(0, 2), mv(2, 1), mv(2, 0)]).toEqual([-1, 1, 1, -2, -1]);
    // a bar in guide tones: the two notes, and the root as a quiet plain tone (A2, D3, E2, B♭2)
    expect(['A', 'D', 'E', 'B♭'].map(r => +midiHz(bassMidi(r)).toFixed(2))).toEqual([110, 146.83, 82.41, 116.54]);
    expect(guideStep(b.chords[0], '').voices!.map(v => +v.f.toFixed(2))).toEqual([196, 277.18, 110]);
  });
});

describe('Part V’s figures in a page', () => {
  it('each is drawn, answers its main control, and plays what it draws', async () => {
    const { BookState } = await import('../src/book/figures/state');
    const { partFive } = await import('../src/book/figures/partFive');
    const heard: Step[][] = [], st = new BookState();
    st.voice = (steps: Step[]) => { heard.push(steps); return { stop() {}, mask() {}, sounding: false }; };
    const fig = (id: string, p: Record<string, string>, level: 'beginner' | 'intermediate' = 'beginner') => { const el = partFive(id, st, p, level)! as HTMLElement; document.body.append(el); return el; };
    const bar5 = (el: HTMLElement) => { const before = el.innerHTML; el.querySelectorAll<HTMLButtonElement>('.book-bar')[4].click(); expect(el.innerHTML).not.toBe(before); };

    const tb = fig('twelve-bars', { key: 'A' }, 'intermediate');
    expect([...tb.querySelectorAll('.book-bar')].map(b => b.querySelector('b')!.textContent).join(' ')).toBe('A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7');
    expect(tb.querySelector('.book-bar-num')!.textContent).toBe('I7');
    bar5(tb);
    expect(heard.at(-1)![0].voices!.map(v => +v.f.toFixed(2))).toEqual([146.83, 220, 261.63, 369.99]);   // D7, xx0212
    tb.querySelector<HTMLButtonElement>('.book-seg button[data-v=quick]')!.click();
    expect(tb.querySelectorAll('.book-bar b')[1].textContent).toBe('D7');
    tb.querySelector<HTMLButtonElement>('.book-btn-play')!.click();
    expect(heard.at(-1)!.length).toBe(12); expect(heard.at(-1)!.every(s => s.dur === 1.2)).toBe(true);
    expect(fig('twelve-bars', { key: 'A' }).querySelector('.book-bar-num')).toBeNull();   // (numerals from Intermediate)

    const build = fig('blues-box', { key: 'A', marks: 'build' });
    expect(build.querySelectorAll('.book-ndot').length).toBe(12);
    const next = build.querySelector<HTMLButtonElement>('.book-btn[aria-label^="Next"]')!;
    next.click(); expect(build.querySelectorAll('.book-ndot.on').length).toBe(5);   // A (three) and G (two)
    next.click(); next.click(); expect(build.querySelectorAll('.book-ndot.on').length).toBe(12);
    expect(next.disabled).toBe(true);

    const bends = fig('blues-box', { key: 'A', marks: 'bends' });
    expect(bends.querySelector('svg.book-neck')!.getAttribute('aria-label')).toBe('The box at the 5th fret with the bends over A7');   // (RR3G12)
    const arcs = bends.querySelectorAll<SVGElement>('g.book-bend');
    expect(arcs.length).toBe(3); expect(bends.querySelectorAll('g.book-bend.fits').length).toBe(2);
    expect(bends.querySelector('g.book-bend.curl text')!.textContent).toBe('about');
    bends.querySelector<SVGElement>('g.book-bend.curl')!.dispatchEvent(new MouseEvent('click'));
    const curl = heard.at(-1)![0].voices!.at(-1)!;
    expect([+curl.f.toFixed(2), +curl.to!.toFixed(2), curl.bend]).toEqual([261.63, 269.29, { at: 0.6, dur: 0.4 }]);   // C4 on the 3rd string, 50¢ up

    const fit = fig('blues-fit', { key: 'A' });
    expect(fit.querySelector('.book-readout')!.textContent).toContain('3 of 5 fit');
    bar5(fit); expect(fit.querySelector('.book-readout')!.textContent).toContain('D7');
    expect(fit.querySelector('.book-readout')!.textContent).toContain('4 of 5 fit');
    fit.querySelectorAll<HTMLButtonElement>('.book-bar')[8].click(); expect(fit.querySelector('.book-readout')!.textContent).toContain('2 of 5 fit');

    const gt = fig('guide-tones', { key: 'A' });
    bar5(gt);
    expect([...gt.querySelectorAll('.book-arrowtext')].map(t => t.textContent)).toEqual(['−1', '−1']);
    gt.querySelector<HTMLButtonElement>('.book-seg button[data-v=sub]')!.click();
    expect(gt.querySelectorAll('.book-bar b')[11].textContent).toBe('B♭7');
    gt.querySelector<HTMLButtonElement>('.book-btn-play')!.click();
    expect(heard.at(-1)!.length).toBe(13); expect(+heard.at(-1)![11].voices![2].f.toFixed(2)).toBe(116.54);
    st.dispose();
  });
});

// Review RR7.1, third round, pass G (audits/review-rr7r3-g.md): what the three chapters say, against its derivation
// and against what the Blues view does.
describe('Part V’s text (review RR3G)', () => {
  const read = (f: string) => readFileSync(`src/book/${f}.md`, 'utf8');
  const ch20 = read('ch20-twelve-bars-three-chords'), ch21 = read('ch21-one-scale-over-three-chords'), ch22 = read('ch22-beyond-three-chords');
  const b = blues('A'), scale = (['1', '♭3', '4', '5', '♭7'] as const).map(d => b.note(d).pc);
  const triad = (root: string) => [0, 4, 7].map(i => mod(pcOf(root) + i, 12));

  it('RR3G1: all of ♭III’s notes are in the lead’s scale; of ♭VII’s only two, so the text does not say "their notes"', () => {
    expect(triad('C').filter(pc => !scale.includes(pc))).toEqual([]);            // C E G
    expect(triad('G').filter(pc => !scale.includes(pc))).toEqual([pcOf('B')]);   // G B D: B, the 2 of A, is outside
    expect(scale.includes(pcOf('C')) && scale.includes(pcOf('G'))).toBe(true);   // both roots are in it
    // (and the blues scale's ♭5 does not rescue it)
    expect(b.note('♭5').pc).not.toBe(pcOf('B'));
    // the riff A, C, D: its chords' 3rds C♯ and F♯ are not the lead's notes, only the roots are
    expect([triad('A')[1], triad('D')[1]].some(pc => scale.includes(pc))).toBe(false);
    expect(ch22).not.toMatch(/their notes are already in the scale/);
    expect(ch22).not.toMatch(/is the lead's own notes as chords/);
    expect(ch22).toContain('both roots are notes of the scale the lead is playing, and all three notes of ♭III are');
  });

  it('RR3G2: the ♭7 the Blues map draws is 9/5, the farther of the map’s two from harmonic 7, and the text says which', () => {
    expect(ct(9 / 5) - ct(7 / 4)).toBeGreaterThan(ct(16 / 9) - ct(7 / 4));
    expect((3 / 2) * (6 / 5)).toBeCloseTo(9 / 5, 12);   // a minor 3rd above the 5th
    expect(readFileSync('src/view/bluesPanel.ts', 'utf8')).toContain('it reaches the grid’s ♭7, 9/5');
    expect(ch20).not.toMatch(/nearest point it has|at the end of a dotted line|the map's other ♭7/);
    expect(ch20).toContain(`| the ♭7 the Blues map draws, a minor 3rd above the 5th | 9/5 | ${ct(9 / 5).toFixed(1)} | ${(ct(9 / 5) - ct(7 / 4)).toFixed(1)}¢ |`);
  });

  it('RR3G3, RR3G4: the chapters send the reader to what the Blues panel shows, by its own headings', () => {
    const panel = readFileSync('src/view/bluesPanel.ts', 'utf8');
    expect(panel).toContain('`The lead over ${c.name}`'); expect(panel).toContain('`Into ${c.name}`');
    expect(readFileSync('src/view/neckDock.ts', 'utf8')).not.toMatch(/markOver|fitOver/);   // (no fit marks on the Blues neck)
    expect(ch21).not.toMatch(/the neck marks each of the five notes|read the marks on the neck/);
    expect(ch21).toContain('read "The lead over D7" in the panel');
    expect(ch22).not.toMatch(/then the bar after it|click bar 12 and then bar 1/);
    expect(ch22).toMatch(/find E7 → A7 under "Into A7"\..*\*\(Intermediate\)\*/);
  });

  it('RR3G5 to RR3G7: the low 7th is one reason for bends; the 3 and 7 leave out the half-diminished; one scale is ordinary', () => {
    expect(ct(7 / 4) - 900).toBeGreaterThan(0); expect(ct(7 / 4)).toBeLessThan(1000);   // reached by a bend up from the 6's fret
    expect(ch20).not.toMatch(/you know why blues guitar is full of bends|reach down toward/);
    // Am7 and Aø7 have the same 3 and 7
    expect([3, 10]).toEqual([[0, 3, 7, 10], [0, 3, 6, 10]].map(c => [c[1], c[3]]).reduce((x, y) => (x.join() === y.join() ? x : [])));
    expect(ch22).not.toMatch(/which of Chapter 12's kinds of seventh chord/);
    // none of the three chords' 3rds is in the scale
    expect(b.chords.map(c => pcOf(c.tones[1])).filter(pc => scale.includes(pc))).toEqual([]);
    expect(ch21).not.toMatch(/That is unusual\. In most music the notes you choose change/);
  });

  it('RR3G12, RR3G14: the box is named by its lowest note’s fret; the ♭5 takes a plain name for a double flat too', () => {
    expect(boxFret('A')).toBe('5th fret'); expect(boxOne('A').box.lo).toBe(4);
    expect(['B♭', 'E♭'].map(k => blues(k).note('♭5').name)).toEqual(['E', 'A']);
  });
});
