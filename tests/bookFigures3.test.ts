// @vitest-environment happy-dom
// The figures and sounds of Parts III and IV and the breakouts (Chapters 14 to 19, Breakouts A and B;
// docs/BOOK_FIGURES-III-V.md; Part V's are in bookFigures5.test.ts): every number a figure shows or a sound plays,
// computed by the app's code, against the spec's tables and their derivations; each figure drawn in a page and its
// main control answering.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ALL_CHAPTERS, unbuilt } from '../src/book/book';

const hooks = (level: 'beginner' | 'intermediate' | 'advanced' = 'beginner') => ({ markdown: (t: string) => { const p = document.createElement('p'); p.textContent = t; return [p]; }, level, show() {}, go() {} });
const PARTS = ['brA', 'ch14', 'ch15', 'ch24', 'ch16', 'brB', 'ch17', 'ch18', 'ch23', 'ch19', 'ch20', 'ch21', 'ch22'];

describe('Parts III to V in a page', () => {
  it('every chapter asks only for what is built (Part II’s chord grids aside), and draws every figure at every level', async () => {
    const { renderChapter } = await import('../src/book/render');
    for (const id of PARTS) {
      const c = ALL_CHAPTERS.find(x => x.id === id)!;
      expect(unbuilt(c.blocks).filter(u => u !== 'figure chord-grids'), id).toEqual([]);
      for (const lv of ['beginner', 'intermediate', 'advanced'] as const) {
        const page = document.createElement('article'); document.body.append(page);
        const stop = renderChapter(page, c, hooks(lv));
        for (const f of page.querySelectorAll('figure.book-fig')) if (f.getAttribute('data-fig') !== 'chord-grids') expect(f.children.length, `${id} ${f.getAttribute('data-fig')}`).toBeGreaterThan(1);
        stop(); page.remove();
      }
    }
  });
});

import { PROGRAMS, voicesOf } from '../src/book/listen';
import { PROGRAMS_35, CIRCLE, gripHz, midiHz } from '../src/book/listen35';
import { LISTENS_35 } from '../src/book/ids35';
import { shares } from '../src/book/sound';
import * as T from '../src/book/tuning';
import { chordOf, moveOf, numeralIn } from '../src/book/figures/chords35';
import { moves, triadName } from '../src/view/theory';
import { triadIn } from '../src/book/figures/flip';
import { formsOn, walkOn, SETS } from '../src/book/figures/neckTriads';
import { dominantFor, sixOf, writtenFor } from '../src/book/figures/dominantOf';
import { inKey } from '../src/view/transitions';
import { pcOf } from '../src/view/theory';
import { resolveOf, tritoneSides } from '../src/book/figures/sharedTritone';
import { pullOf } from '../src/book/figures/tritonePull';
import { rest, shot, place, stage } from '../src/book/figures/torus3d';
import { type View, WRITTEN, RT, LIFT, camera, backToFront, project, facing, NOTES, onSheet, TRIS } from '../src/book/figures/sheet3d';
import { ringsOf } from '../src/book/figures/rings';
import { rulers, TEN } from '../src/book/figures/twoRulers';
import { boxesOf, fretText } from '../src/book/figures/boxesFig';
import { boxGripsOf, upperTriadsOf } from '../src/book/figures/gripsFig';
import { scaleOf, sevenths } from '../src/book/figures/chordScaleFig';
import { ADDED, addedPairs, addedRoughness } from '../src/book/figures/addedNote';
import { notesHz } from '../src/book/figures/platform';
import { sixthsOf } from '../src/book/figures/sixths';
import { TUNING } from '../src/view/voicings';
import { CHAPTERS } from '../src/book/book';

const near = (a: number, b: number, d = 0.01) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(d);
const hz = (fs: number[]) => fs.map(f => +f.toFixed(2));
const said = (m: ReturnType<typeof moveOf>) => [m.held.join(' '), m.moves.map(v => `${v.from}${v.frets > 0 ? '+' : ''}${v.frets}${v.to}`).join(' '), m.total];

describe('the sounds of Parts III to V', () => {
  it('every one is in the book’s list, and every step stays under the peak', () => {
    for (const id of LISTENS_35) {
      expect(PROGRAMS[id], id).toBe(PROGRAMS_35[id]);
      for (const s of PROGRAMS_35[id]()) expect(shares(voicesOf(s), 1).flat().reduce((x, a) => x + Math.abs(a), 0), id).toBeLessThanOrEqual(1 + 1e-12);
    }
  });
  it('the grips the sounds play: each string’s note, as the spec lists them', () => {
    expect(hz(gripHz('x32010'))).toEqual([130.81, 164.81, 196, 261.63, 329.63]);
    expect(hz(gripHz('x4342x'))).toEqual([138.59, 174.61, 246.94, 277.18]);
    expect(hz(gripHz('320001'))).toEqual([98, 123.47, 146.83, 196, 246.94, 349.23]);
    expect(hz(gripHz('466544'))).toEqual([103.83, 155.56, 207.65, 261.63, 311.13, 415.3]);
    expect(hz(gripHz('133111'))[3]).toBe(207.65); expect(hz(gripHz('133211'))[3]).toBe(220);
    expect(hz(gripHz('3x321x'))).toEqual([98, 174.61, 220, 261.63]); expect(hz(gripHz('3x343x'))).toEqual([98, 174.61, 246.94, 293.66]);
    expect(hz(gripHz('x32430'))).toEqual([130.81, 164.81, 246.94, 293.66, 329.63]); expect(hz(gripHz('x32001'))).toEqual([130.81, 164.81, 196, 246.94, 349.23]);
    expect(hz(gripHz('x02020'))).toEqual([110, 164.81, 196, 277.18, 329.63]);
  });
  it('around the circle: twelve 5ths on the frets come home, in the octave C4–B4', () => {
    expect(hz(CIRCLE.map(midiHz))).toEqual([261.63, 392, 293.66, 440, 329.63, 493.88, 369.99, 277.18, 415.3, 311.13, 466.16, 349.23, 261.63]);
    expect((12 * 7) % 12).toBe(0);
  });
  it('one note moves while two ring on; the seventh pure and on the frets; harmonic 7 against its fret; the curl', () => {
    const [P, , R, , L] = PROGRAMS_35['one-note-moves']();
    const moved = (s: ReturnType<typeof voicesOf>) => s.filter(v => v.until || v.at).map(v => +v.f.toFixed(2));
    expect(moved(voicesOf(P))).toEqual([329.63, 311.13]); expect(moved(voicesOf(R))).toEqual([196, 220]); expect(moved(voicesOf(L))).toEqual([261.63, 246.94]);
    const [pure, fret] = PROGRAMS_35['seventh-pure-fret']();
    expect(hz(voicesOf(pure).map(v => v.f))).toEqual([220, 275, 330, 385]); expect(hz(voicesOf(fret).map(v => v.f))).toEqual([220, 277.18, 329.63, 392]);
    const s7 = PROGRAMS_35['seven-and-its-fret'](); near(s7[2].beat!, 13.99, 0.01); near(voicesOf(s7[1])[0].f, 783.99);
    const [curl] = PROGRAMS_35.curl(), c = voicesOf(curl).at(-1)!;
    near(c.f, 523.25); near(c.to!, 538.58); expect(c.bend).toEqual({ at: 2.5, dur: 1 }); expect(curl.dur).toBe(6);
    near(T.ct(c.to! / c.f), 50, 1e-9); expect(c.to!).toBeLessThan(midiHz(73));
  });
  it('the guide tones alone: one chorus and home, two notes a bar over a quiet root', () => {
    const g = PROGRAMS_35['guide-tones-alone']();
    expect(g.length).toBe(13);
    expect(hz(voicesOf(g[0]).map(v => v.f))).toEqual([196, 277.18, 110]); expect(hz(voicesOf(g[4]).map(v => v.f))).toEqual([185, 261.63, 146.83]);
    expect(hz(voicesOf(g[8]).map(v => v.f))).toEqual([207.65, 293.66, 82.41]);
    const two = PROGRAMS_35['same-shape-two-basses']();
    expect(hz(voicesOf(two[0]).map(v => v.f))).toEqual([82.41, 207.65, 293.66]); expect(hz(voicesOf(two[3]).map(v => v.f))).toEqual([116.54, 207.65, 293.66]);
  });
});

describe('Chapter 14: the flips, the move diagram, the triads on the neck', () => {
  it('P, R and L from C and from Am, each its own reverse; the chain P, L, R from C', () => {
    const from = (name: string) => Object.fromEntries(moves(triadIn(0, name)).map(m => [m.key, `${triadName(m.target)} ${m.from}→${m.to} ${m.frets}`]));
    expect(from('C')).toEqual({ P: 'Cm E→E♭ -1', R: 'Am G→A 2', L: 'Em C→B -1' });
    expect(from('Am')).toEqual({ P: 'A C→C♯ 1', R: 'C A→G -2', L: 'F E→F 1' });
    let t = triadIn(0, 'C'); const seen: string[] = [];
    for (const k of ['P', 'L', 'R'] as const) { t = moves(t).find(m => m.key === k)!.target; seen.push(triadName(t)); }
    expect(seen).toEqual(['Cm', 'A♭', 'Fm']);
    for (const m of moves(triadIn(0, 'C'))) expect(triadName(moves(m.target).find(x => x.key === m.key)!.target)).toBe('C');
  });
  it('the move diagram: held notes, moves and frets in all, as the spec’s table', () => {
    expect(said(moveOf('C', 'Am'))).toEqual(['C E', 'G+2A', 2]);
    expect(said(moveOf('C', 'Cm'))).toEqual(['C G', 'E-1E♭', 1]);
    expect(said(moveOf('C', 'Em'))).toEqual(['E G', 'C-1B', 1]);
    expect(said(moveOf('C', 'F'))).toEqual(['C', 'E+1F G+2A', 3]);
    expect(said(moveOf('C', 'G'))).toEqual(['G', 'C-1B E-2D', 3]);
    expect(said(moveOf('C', 'D'))[2]).toBe(6);
    expect(said(moveOf('A7', 'Dm'))).toEqual(['A', 'C♯+1D E+1F G-2F', 4]);
    expect(said(moveOf('G7', 'C'))).toEqual(['G', 'B+1C D-2C F-1E', 4]);
    expect(said(moveOf('D♭7', 'C'))).toEqual(['', 'D♭-1C F-1E A♭-1G C♭+1C', 4]);
    expect(said(moveOf('Fm', 'C'))).toEqual(['C', 'F-1E A♭-1G', 2]);
    expect(said(moveOf('C', 'A♭'))).toEqual(['C', 'E-1E♭ G+1A♭', 2]);
    expect(said(moveOf('C', 'E'))).toEqual(['E', 'C-1B G+1G♯', 2]);
    expect(said(moveOf('A7', 'D7'))).toEqual(['A', 'C♯-1C E-2D G-1F♯', 4]);
    expect(numeralIn({ tonic: 'C', kind: '' }, 'A7', 'Dm')).toBe('V7/ii'); expect(numeralIn({ tonic: 'C', kind: '' }, 'Fm')).toBe('iv');
    expect(numeralIn({ tonic: 'C', kind: '' }, 'G7', 'C')).toBe('V7');
  });
  it('the triads on strings 3–1: C, Am, F, Dm nearest the nut; C’s forms up the neck', () => {
    expect(walkOn(['C', 'Am', 'F', 'Dm'], SETS['3-1']).map(s => s.t.frets.join(' '))).toEqual(['0 1 0', '2 1 0', '2 1 1', '2 3 1']);
    const forms = formsOn('C', SETS['3-1']);
    expect(forms.map(s => s.t.frets.join(' '))).toEqual(['0 1 0', '5 5 3', '9 8 8', '12 13 12']);
    expect(forms.map(s => s.t.inv)).toEqual([2, 0, 1, 2]);
    // (I, IV and V within four frets, the chapter's: C 5 5 3, F 5 6 5, G 4 3 3)
    expect(formsOn('F', 3).map(s => s.t.frets.join(' '))).toContain('5 6 5'); expect(formsOn('G', 3).map(s => s.t.frets.join(' '))).toContain('4 3 3');
  });
});

describe('Chapter 15: the dominant of each chord, the shared tritone', () => {
  it('each chord of C, its dominant 7th, the notes from outside the key and its written form', () => {
    const k = { tonic: 'C', kind: '' as const };
    const rows = sixOf('C').map(c => { const d = dominantFor(c.name); return [c.name, d.name, d.notes.join(' '), d.notes.filter(n => !inKey(k, [n])).join(' '), writtenFor(c.numeral)]; });
    expect(rows).toEqual([['C', 'G7', 'G B D F', '', 'V7'], ['Dm', 'A7', 'A C♯ E G', 'C♯', 'V7/ii'], ['Em', 'B7', 'B D♯ F♯ A', 'D♯ F♯', 'V7/iii'],
      ['F', 'C7', 'C E G B♭', 'B♭', 'V7/IV'], ['G', 'D7', 'D F♯ A C', 'F♯', 'V7/V'], ['Am', 'E7', 'E G♯ B D', 'G♯', 'V7/vi']]);
  });
  it('G7 and D♭7 share B (C♭) and F; pure, 7/5 and 10/7 lie 17.5¢ either side of 600¢', () => {
    const t = tritoneSides('C');
    expect([t.V, t.sub, t.v7.join(' '), t.s7.join(' ')]).toEqual(['G7', 'D♭7', 'G B D F', 'D♭ F A♭ C♭']);
    near(t.pure.fromV, 582.5, 0.05); near(t.pure.fromSub, 617.5, 0.05); near(t.pure.fromV + t.pure.fromSub, 1200, 1e-9);
    expect(resolveOf(t.s7, t.home).moves.map(m => `${m.from}${m.frets}`)).toEqual(['D♭-1', 'F-1', 'A♭-1', 'C♭1']);
  });
});

describe('Chapter 16 and Breakout B: the rings, the two rulers', () => {
  it('against C E G: 3 chords keep two notes, 9 one, 11 none; the key’s own six', () => {
    const R = ringsOf('C'), names = (n: number) => R.by(n).map(t => t.chord).sort();
    expect(names(2)).toEqual(['Am', 'Cm', 'Em']);
    expect(names(1)).toEqual(['A', 'A♭', 'C♯m', 'E', 'E♭', 'F', 'Fm', 'G', 'Gm'].sort());
    expect(names(0).length).toBe(11);
    expect(R.own.map(t => t.chord).sort()).toEqual(['Am', 'C', 'Dm', 'Em', 'F', 'G']);
  });
  it('the two rulers from C: VL, TD₁₂, TD pure and the band, as the chapter’s table', () => {
    const want: [string, number, number, number, string][] = [['Am', 2, 3.17, 3.17, 'near'], ['Cm', 1, 4.04, 4.64, 'near'], ['Em', 1, 4.04, 3.91, 'near'],
      ['E', 2, 4.74, 6.97, 'near'], ['A♭', 2, 4.74, 6.97, 'near'], ['F', 3, 4.77, 4.75, 'near'], ['G', 3, 4.77, 4.75, 'near'], ['A♭m', 3, 6.34, 10.87, 'far'],
      ['E♭', 3, 7.21, 6.97, 'far'], ['A', 3, 7.21, 6.97, 'far'], ['Dm', 5, 4.81, 7.92, 'near'], ['Fm', 2, 5.54, 7.81, 'far'], ['C♯m', 2, 7.61, 9.29, 'remote'], ['B♭', 6, 7.23, 9.51, 'far']];   // (TD₁₂ redefined 2026-12-16, SPEC §4)
    for (const [to, v, t12, pure, band] of want) {
      const r = rulers('C', to);
      expect([to, r.vl, +r.td12.toFixed(2), +r.pure.toFixed(2), r.band]).toEqual([to, v, t12, pure, band]);
    }
    expect(TEN.length).toBe(10);
    // the two pairings part: C to G, VL sends C to B, TD₁₂ sends C to D
    expect(rulers('C', 'G').vlMove.moves.map(m => `${m.from}→${m.to}`)).toEqual(['C→B', 'E→D']);
    expect(rulers('C', 'G').prices.map(m => `${m.from}→${m.to} ${m.price.toFixed(2)}`).sort()).toEqual(['C→D 3.17', 'E→B 1.60']);
    // F minor: C held; E to A♭ (4 frets, 2.37) and G to F (10 frets, 3.17). D minor: three 4ths and 5ths at 1.60
    expect(rulers('C', 'Fm').prices.map(m => m.price.toFixed(2))).toEqual(['2.37', '3.17']);
    expect(rulers('C', 'Dm').prices.map(m => m.price.toFixed(2))).toEqual(['1.60', '1.60', '1.60']);
  });
});

describe('Chapters 17 and 18: the boxes, the forms, the grips in each box', () => {
  it('C’s five boxes, the C chord in each, and the box at the nut again 12 frets up', () => {
    const B = boxesOf('C');
    expect(B.list.map(x => `${x.box.shape} ${x.box.lo}-${x.box.hi} ${fretText(x.shape!)}`)).toEqual(['C 0-3 x32010', 'A 2-6 x35553', 'G 4-8 87555x', 'E 7-10 8-10-10-9-8-8', 'D 9-13 x-x-10-12-13-12']);
    expect(B.copy && `${B.copy.box.lo}-${B.copy.box.hi} ${fretText(B.copy.shape!)}`).toBe('12-15 x-15-14-12-13-12');
    // the C box: 17 dots, string by string as the spec lists them
    const cbox = B.list[0].notes, by = (s: number) => cbox.filter(n => n[0] === s).map(n => n[1]);
    expect([0, 1, 2, 3, 4, 5].map(by)).toEqual([[0, 1, 3], [0, 2, 3], [0, 2, 3], [0, 2], [0, 1, 3], [0, 1, 3]]);
    expect(cbox.length).toBe(17);
  });
  it('G in each of C’s boxes, its shape there and its doubling', () => {
    const rows = boxGripsOf('C', 'G');
    expect(rows.map(x => `${x.box.shape}/${x.shape} ${fretText(x.v!)}`)).toEqual(['C/G 320003', 'A/E 355433', 'G/D xx5787', 'E/C x-10-9-7-8-7', 'D/A x-10-12-12-12-10']);
    const count = (d: (string | null)[], x: string) => d.filter(y => y === x).length;
    expect([count(rows[0].degrees, '1'), count(rows[0].degrees, '3'), count(rows[0].degrees, '5')]).toEqual([3, 2, 1]);
    expect([count(rows[1].degrees, '1'), count(rows[1].degrees, '3'), count(rows[1].degrees, '5')]).toEqual([3, 1, 2]);
  });
  it('the platform: the forms of C on planks 3 4 5, 4 5 6, 5 6 8 of C2; A7 on planks 4 to 7 of 55 Hz and its frets', () => {
    const inv = T.PRESETS.inversions, d7 = T.PRESETS['dominant-7th'];
    near(inv.base!, 65.41); expect(inv.forms!.map(f => f.planks)).toEqual([[3, 4, 5], [4, 5, 6], [5, 6, 8]]);
    // each form's pure notes, as ratios of the platform, are its fretted notes' nearest planks
    for (const f of inv.forms!) expect(notesHz(f.low, f.frets, false).map(x => Math.round(x / inv.base!))).toEqual(f.planks);
    expect(hz(inv.forms![0].planks.map(k => k * inv.base!))).toEqual([196.22, 261.63, 327.03]);
    expect(d7.planks!.map(k => k * d7.base!)).toEqual([220, 275, 330, 385]);
    const off = notesHz(d7.low, d7.frets, false).map((f, i) => +T.ct(f / (d7.planks![i] * d7.base!)).toFixed(1));
    expect(off).toEqual([0, 13.7, -2, 31.2]);
  });
});

describe('Chapter 18: the 6ths on strings 3 and 1, and the sounds of the inversions (F43)', () => {
  it('the key of C in 6ths: the frets, the notes, and the shape that says major or minor', () => {
    const S6 = sixthsOf('C');
    expect(S6.map(q => q.frets.join(' '))).toEqual(['0 0', '2 1', '4 3', '5 5', '7 7', '9 8', '10 10', '12 12']);
    expect(S6.map(q => q.names.join(' '))).toEqual(['G E', 'A F', 'B G', 'C A', 'D B', 'E C', 'F D', 'G E']);
    expect(S6.map(q => q.octaves.join(' '))).toEqual(['G3 E4', 'A3 F4', 'B3 G4', 'C4 A4', 'D4 B4', 'E4 C5', 'F4 D5', 'G4 E5']);
    // each pair's notes are the frets on the strings (TUNING), and the open strings G3 and E4 lie nine frets apart
    for (const q of S6) expect(q.midi).toEqual([TUNING[3] + q.frets[0], TUNING[5] + q.frets[1]]);
    expect(TUNING[5] - TUNING[3]).toBe(9);
    // same fret: nine frets apart, a major 6th; the G string one higher: eight, a minor 6th
    for (const q of S6) {
      expect(q.semis).toBe(q.midi[1] - q.midi[0]);
      expect([q.frets[0] - q.frets[1], q.semis, q.quality]).toEqual(q.frets[0] === q.frets[1] ? [0, 9, 'major'] : [1, 8, 'minor']);
    }
    expect(S6.map(q => `${q.chord} ${q.third}`)).toEqual(['Em ♭3', 'F 3', 'G 3', 'Am ♭3', 'B° ♭3', 'C 3', 'Dm ♭3', 'Em ♭3']);
    // the rule of 9: a major chord's 3 turns over to a minor 6th, a minor or diminished chord's ♭3 to a major 6th
    for (const q of S6) expect(q.quality).toBe(q.third === '3' ? 'minor' : 'major');
  });
  it('the sounds: only the bass changes under the open C; the endings; the walk up and down; the bass that steps', () => {
    const b = PROGRAMS_35['bass-takes-turns']().map(x => hz(voicesOf(x).map(v => v.f)));
    expect(b).toEqual([[130.81, 164.81, 196, 261.63, 329.63], [82.41, 130.81, 164.81, 196, 261.63, 329.63], [98, 130.81, 164.81, 196, 261.63, 329.63]]);
    expect(PROGRAMS_35['bass-takes-turns']().map(x => x.dur)).toEqual([2.5, 2.5, 2.5]);
    const e = PROGRAMS_35['inversion-endings']().filter(x => x.voices!.length);
    expect(e.map(x => `${x.dur} ${hz(voicesOf(x).map(v => v.f))[0]}`)).toEqual(['1.5 98', '2.5 130.81', '1.5 98', '2.5 82.41', '1.5 98', '2.5 98']);
    expect(hz(voicesOf(e[0]).map(v => v.f))).toEqual([98, 123.47, 146.83, 196, 246.94, 349.23]);
    const w = PROGRAMS_35['sixths-walk']();
    expect(w.map(x => hz(voicesOf(x).map(v => v.f)).join('+'))).toEqual(['196+329.63', '220+349.23', '246.94+392', '261.63+440', '293.66+493.88', '329.63+523.25', '349.23+587.33', '392+659.26',
      '349.23+587.33', '329.63+523.25', '293.66+493.88', '261.63+440', '246.94+392', '220+349.23', '196+329.63']);
    expect(w.map(x => x.dur)).toEqual([...Array(14).fill(0.6), 1.2]);
    const d = PROGRAMS_35['bass-walks-down']().filter(x => x.voices!.length);
    expect(d.map(x => hz(voicesOf(x).map(v => v.f))[0])).toEqual([130.81, 123.47, 110, 130.81, 98, 110]);
    expect(hz(voicesOf(d[1]).map(v => v.f))).toEqual([123.47, 146.83, 196, 246.94, 392]);
    expect(hz(voicesOf(d[4]).map(v => v.f))).toEqual([98, 123.47, 146.83, 196, 246.94, 392]);
    expect(d.map(x => x.label!.match(/(\S+) lowest/)![1])).toEqual(['C3', 'B2', 'A2', 'C3', 'G2', 'A2']);
    // (F44) E minor, then C over E: both B's go up a fret to C, and E stays lowest; then 9 8 7 and 9 8 8
    const ce = PROGRAMS_35['em-then-c-over-e']().filter(x => x.voices!.length).map(x => hz(voicesOf(x).map(v => v.f)));
    expect(ce).toEqual([[82.41, 123.47, 164.81, 196, 246.94, 329.63], [82.41, 130.81, 164.81, 196, 261.63, 329.63], [329.63, 392, 493.88], [329.63, 392, 523.25]]);
    // C/E and Em on one platform, on C: 10 : 12 : 16 and 10 : 12 : 15; E's harmonic 13 against the C above it
    expect(T.platform([[1, 1], [6, 5], [3, 2]])).toEqual({ planks: [10, 12, 15], bottom: [1, 10] }); expect(T.platform([[1, 1], [6, 5], [8, 5]])).toEqual({ planks: [5, 6, 8], bottom: [1, 5] });
    near(T.ct(13 / 8), 840.53, 0.005); near(T.ct(13 / 8) - 800, 40.5, 0.05); near(T.ct(13 / 8) - T.ct(8 / 5), 26.8, 0.05); near(1000 - T.ct(7 / 4), 31.2, 0.05); near(T.ct(11 / 8), 551.3, 0.05);
  });
  it('Chapter 18 is finished: in the build, not a draft', () => {
    expect(CHAPTERS.some(c => c.id === 'ch18')).toBe(true);
  });
});

describe('Chapter 19: the chord scale, the added note, the upper triads', () => {
  it('each seventh chord of C: its tensions and its avoid notes, by the app', () => {
    const rows = sevenths('C').map(c => { const s = scaleOf('C', c); return [c, s.tensions.map(n => `${n.name}${n.label}`).join(' '), s.avoid.map(n => `${n.name}${n.label}`).join(' ')]; });
    expect(rows).toEqual([['Cmaj7', 'D9 A13', 'F11'], ['Dm7', 'E9 G11 B13', ''], ['Em7', 'A11', 'F♭9 C♭13'], ['Fmaj7', 'G9 B♯11 D13', ''],
      ['G7', 'A9 E13', 'C11'], ['Am7', 'B9 D11', 'F♭13'], ['Bø7', 'E11 G♭13', 'C♭9']]);
  });
  it('the added note: E4 against F5 a half step at every pair; C4 against D5 a whole step; pure, C’s harmonic 9 is D’s 4', () => {
    const f = addedPairs(ADDED.F, false), d = addedPairs(ADDED.D, false);
    expect(f.pairs.filter(p => p.i === 2 * p.j).map(p => [p.i, p.j, +p.hz.toFixed(1)])).toEqual([[2, 1, 39.2], [4, 2, 78.4], [6, 3, 117.6], [8, 4, 156.8]]);
    expect(d.pairs.filter(p => p.i === 2 * p.j).map(p => [p.i, p.j, +p.hz.toFixed(1)])).toEqual([[2, 1, 64.1], [4, 2, 128.2], [6, 3, 192.2], [8, 4, 256.3]]);
    for (const p of addedPairs(ADDED.F, true).pairs.filter(q => q.i === 2 * q.j)) near(p.cents, 111.7, 0.05);
    expect(addedPairs(ADDED.D, true).pairs.some(p => p.i === 9 && p.j === 4 && Math.abs(p.cents) < 0.01)).toBe(true);
    // the model's two numbers, as the chapter quotes them (F45: an octave up, where the model tells them apart): the
    // half step about one and a half times the whole step; an octave lower, in the open grips, the two nearly alike
    const rf = addedRoughness(ADDED.F, false), rd = addedRoughness(ADDED.D, false);
    expect(rd).toBeLessThan(rf); near(rf, 0.1476, 0.0005); near(rd, 0.0922, 0.0005); near(rf / rd, 1.6, 0.01);
    near(T.roughness(midiHz(52), 2 ** (13 / 12), 6), 0.1727, 0.0005); near(T.roughness(midiHz(48), 2 ** (14 / 12), 6), 0.1639, 0.0005);
    // the grips the figure and "clear-or-rub" play: only the top string's note changes
    expect(hz(gripHz(ADDED.F.grip))).toEqual([261.63, 329.63, 493.88, 698.46]); expect(hz(gripHz(ADDED.D.grip))).toEqual([261.63, 329.63, 493.88, 587.33]);
    expect(PROGRAMS_35['clear-or-rub']().map(x => hz(voicesOf(x).map(v => v.f)).join(' '))).toEqual(['261.63 329.63 493.88 659.26', '261.63 329.63 493.88 587.33', '261.63 329.63 493.88 698.46']);
    expect(PROGRAMS_35['clear-or-rub']()[2].label).toBe('Cmaj7 with F (x x 10 9 12 13): 261.63 + 329.63 + 493.88 + 698.46 Hz');
  });
  it('the key’s triads over C: the degrees, the avoid note, the grips', () => {
    const rows = upperTriadsOf('C', 'Cmaj7');
    expect(rows.map(x => `${x.name} ${x.labels.join(' ')}${x.avoid ? ' avoid' : ''}`)).toEqual(['Em 3 5 7', 'G 5 7 9', 'B° 7 9 11 avoid', 'Dm 9 11 13 avoid', 'F 11 13 1 avoid', 'Am 13 1 3']);
    expect(rows.map(x => fretText(x.v!))).toEqual(['x3x000', 'x3000x', 'x3x431', 'x3x231', 'x3x211', 'x3x210']);
    expect(rows.find(x => x.name === 'G')!.result).toBe('Cmaj9');
  });
});

describe('the figures in a page answer their controls', () => {
  const mount = async (id: string, p: Record<string, string>, level: 'beginner' | 'intermediate' | 'advanced' = 'beginner') => {
    const { BookState } = await import('../src/book/figures/state'); const { partThree } = await import('../src/book/figures/partThree');
    const st = new BookState(), el = partThree(id, st, p, level) as HTMLElement; document.body.append(el); return { el, st };
  };
  it('the map rolled up: one step at a time, said in words; a family of lines brought out', async () => {
    const { el } = await mount('torus-3d', { way: '5ths' }, 'intermediate'), slide = el.querySelector('input[type=range]') as HTMLInputElement, said = () => el.querySelector('.book-readout')!.textContent!;
    const to = (v: number) => { slide.value = String(v); slide.dispatchEvent(new Event('input')); return said(); };
    expect(said()).toMatch(/^Flat, as the app draws it\. The 5ths run along the rows/); expect(to(250)).toMatch(/^The top and bottom rows come round to meet/); expect(to(500)).toMatch(/^A tube: three major 3rds up is an octave/); expect(to(750)).toMatch(/^The tube’s ends come round/);
    expect(to(1000)).toBe('A torus: no edge anywhere. The 5ths run round the ring the long way: twelve steps and home. That is the circle of 5ths.');
    (el.querySelector('.book-seg button[data-v=maj3]') as HTMLButtonElement).click(); expect(said()).toMatch(/three steps and home\.$/);
    expect(el.querySelector('.book-btn-play')!.textContent).toBe('Unroll it');
  });
  it('the map rolled up: the seam and the lines brought out are never one color, and a line along the seam shows both (F293)', async () => {
    const { el } = await mount('torus-3d', { way: '5ths' }, 'intermediate'), all = [...el.querySelectorAll('path.book-torus-e')], at = (c: string) => all.filter(p => p.matches(c)).map(p => p.getAttribute('d'));
    expect(at('.rim').length).toBe(30); expect(at('.on').length).toBe(48); expect(at('.rim').filter(d => at('.on').includes(d)).length).toBe(24);   // (the top and bottom rows are 5ths and seam; the two ends, seam alone)
    expect(at('.rim.on')).toEqual([]);
    const css = readFileSync('src/book/figures/figures35.css', 'utf8'), ink = (c: string) => css.match(new RegExp(`\\.book-torus-${c}[^{]*\\{[^}]*?(?:stroke|fill): var\\((--[a-z-]+)\\)`))![1];
    expect(ink('e\\.on')).toBe(ink('n\\.lit')); expect(ink('e\\.on')).not.toBe(ink('e\\.rim'));
    const gl = readFileSync('src/book/figures/sheet3d.ts', 'utf8'), token = (k: string) => gl.match(new RegExp(`\\b${k}: '(--[a-z-]+)'`))![1]; expect([token('accent'), token('pick')]).toEqual([ink('e\\.rim'), ink('e\\.on')]);
  });
  it('flip: an edge flips the chord and draws the move; start again returns', async () => {
    const { el } = await mount('flip', { key: 'C', chord: 'C' });
    (el.querySelector('g.book-edge[data-move=R]') as SVGGElement).dispatchEvent(new Event('click'));
    expect(el.querySelector('.book-move svg')!.getAttribute('aria-label')).toBe('C to Am: C held; E held; G to A, up 2');
    (el.querySelector('g.book-edge[data-move=L]') as SVGGElement).dispatchEvent(new Event('click'));
    expect(el.querySelector('.book-move svg')!.getAttribute('aria-label')).toMatch(/^Am to F:/);
    (el.querySelector('.book-btn') as HTMLButtonElement).click(); expect(el.querySelector('.book-move')).toBeNull();
  });
  it('flip: a note outside the key goes by its chord\'s spelling (the A triangle\'s corner is C♯, not D♭), at every level', async () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
      const { el } = await mount('flip', { key: 'C', chord: 'C' }, level);
      (el.querySelector('g.book-edge[data-move=R]') as SVGGElement).dispatchEvent(new Event('click'));   // C → Am: its P neighbour is A major
      const texts = [...el.querySelectorAll('svg.book-map text')].map(t => t.textContent ?? '');
      expect(texts.some(t => t.startsWith('C♯')), `${level}: ${texts.join(' | ')}`).toBe(true);
      expect(texts.some(t => /D♭/.test(t)), `${level}: ${texts.join(' | ')}`).toBe(false);
      el.remove();
    }
  });
  it('two-shapes, and every chord grid: the high E on top, the nut at the left (F203)', async () => {
    const { pairsOf } = await import('../src/book/figures/twoShapes'), { gripGrid } = await import('../src/book/figures/gripGrid'), num = (e: Element, a: string) => Number(e.getAttribute(a));
    expect(pairsOf('xxx010>xxx210,x32010>x02210,x32010>577555,x-x-10-9-8-8>xx7555').map(p => p.total)).toEqual([2, 5, 5, 13]);
    const { el: f } = await mount('two-shapes', { chords: 'C,Am', shapes: 'xxx010>xxx210,x32010>x02210,x32010>577555' }), twos = [...f.querySelectorAll('.book-two')]; expect(twos.length).toBe(3);
    for (const t of twos) { const names = [...t.querySelectorAll('.book-neck-name')]; expect(names.map(e => num(e, 'y'))).toEqual([...names.map(e => num(e, 'y'))].sort((a, b) => b - a)); expect(names.length).toBe(6); }
    expect([...twos[1].querySelectorAll('.book-two-n')].map(e => e.textContent)).toEqual(['−3', '+2']); expect(twos[1].querySelectorAll('.held').length).toBe(3);
    const g = gripGrid([null, 3, 2, 0, 1, 0]), d = [...g.querySelectorAll('.book-grid-dot')].map(e => [num(e, 'cx'), num(e, 'cy')]); expect(d[0][0]).toBeGreaterThan(d[1][0]); expect(d[1][0]).toBeGreaterThan(d[2][0]); expect(d[0][1]).toBeGreaterThan(d[1][1]); expect(d[1][1]).toBeGreaterThan(d[2][1]);
  });
  it('neck-triads steps; dominant-of, rings, two-rulers and chord-scale redraw on a pick', async () => {
    const n = await mount('neck-triads', { key: 'C', chords: 'C,Am,F,Dm', set: '3-1' });
    (n.el.querySelector('.book-btn[aria-label="Next step"]') as HTMLButtonElement).click();
    expect(n.el.querySelector('.book-readout')!.textContent).toBe('2 of 4. Am: frets 2 1 0 (A C E). G → A, up 2 (R).');
    const d = await mount('dominant-of', { key: 'C', target: 'Dm' }, 'intermediate');
    (d.el.querySelector('.book-seg button[data-v="Em"]') as HTMLButtonElement).click();
    expect(d.el.querySelector('.book-readout')!.textContent).toBe('Em\'s dominant 7th is B7 (V7/iii): B D♯ F♯ A. From outside the key: D♯ and F♯.');
    const r = await mount('rings', { key: 'C' });
    (r.el.querySelector('.book-seg button[data-v="0"]') as HTMLButtonElement).click();
    expect(r.el.querySelector('.book-readout')!.textContent).toMatch(/^11 chords keep no note of C/);
    const t = await mount('two-rulers', { key: 'C' });
    (t.el.querySelector('.book-seg button[data-v="Fm"]') as HTMLButtonElement).click();
    expect(t.el.querySelector(':scope > .book-readout')!.textContent).toMatch(/^C to Fm: VL 2, TD₁₂ 5\.54, far/);
    const x = await mount('neck-sixths', { key: 'C' }, 'intermediate');
    expect(x.el.querySelectorAll('.book-mute-x').length).toBe(1);
    for (let i = 0; i < 2; i++) (x.el.querySelector('.book-btn[aria-label="Next step"]') as HTMLButtonElement).click();
    expect(x.el.querySelector('.book-readout')!.textContent).toBe('3 of 8. B under G, frets 4 3: the G string one fret higher. A minor 6th: the 3 and the root of G, turned over.');
    expect([...x.el.querySelectorAll('.book-ndot.dim')].map(g => g.getAttribute('data-f'))).toEqual(['2', '1']);
    const c = await mount('chord-scale', { key: 'C', chord: 'Cmaj7' }, 'intermediate');
    (c.el.querySelector('.book-seg button[data-v="G7"]') as HTMLButtonElement).click();
    expect([...c.el.querySelectorAll('.book-chip35')].map(x => x.textContent)).toEqual(['G1', 'A9', 'B3', 'C11', 'D5', 'E13', 'F♭7']);
  });
});

describe('the tritone chapter and the rolled-up map (C6)', () => {
  it('the tritone drawn is the dominant 7th’s own, and lands on the chord’s root and 3rd', () => {
    for (const to of ['C', 'Cm', 'F', 'Am', 'D']) { const t = pullOf(to), v = chordOf(t.V).notes, c = chordOf(to).notes;
      expect([t.lt, t.sev]).toEqual([v[1], v[3]]); expect([t.root, t.third]).toEqual([c[0], c[1]]);
      expect((pcOf(t.root) - pcOf(t.lt) + 12) % 12).toBe(1); expect((pcOf(t.sev) - pcOf(t.third) + 12) % 12).toBe(5 - t.to3rd); }
  });
  it('rolled up, the edges meet: row 3 is row 0 once a tube, and the 13th note is the first once a ring; every edge joins what it did', () => {
    const near = (p: number[], q: number[]) => Math.hypot(...p.map((x, i) => x - q[i])) < 1e-6;
    for (let a = 0; a < 12; a++) { expect(near(place(a, 0, 0.5), place(a, 3, 0.5))).toBe(true); expect(near(place(a, 0, 1), place(a, 3, 1))).toBe(true); }
    for (let b = 0; b < 3; b++) { expect(near(place(0, b, 1), place(12, b, 1))).toBe(true); expect(near(place(0, b, 0.5), place(12, b, 0.5))).toBe(false); }
    const all = [...Array(36).keys()].map(i => place(i % 12, Math.floor(i / 12), 1)); all.forEach((p, i) => all.forEach((q, j) => { if (i !== j) expect(Math.hypot(...p.map((x, k) => x - q[k]))).toBeGreaterThan(0.2); }));
  });
});

describe('the map in 3D', () => {
  it('it is the app’s own map: flat, every line at its true length; each of the 24 chords and 12 notes in its three places', () => {
    const far = (p: number[], q: number[]) => Math.hypot(...p.map((x, i) => x - q[i]));
    expect(far(place(0, 0, 0), place(1, 0, 0))).toBeCloseTo(Math.log2(3), 9); expect(far(place(0, 0, 0), place(0, 1, 0))).toBeCloseTo(Math.log2(5), 9); expect(far(place(1, 0, 0), place(0, 1, 0))).toBeCloseTo(Math.log2(5), 9);
    const n = new Map<string, number>(); for (const t of TRIS) n.set(t.name, (n.get(t.name) ?? 0) + 1);
    expect(TRIS.length).toBe(72); expect(n.size).toBe(24); expect([...n.values()].every(k => k === 3)).toBe(true); expect(TRIS.filter(t => t.own && /^(C|F|G|Am|Dm|Em)$/.test(t.name)).length).toBe(6);
    // (a note on an edge is drawn at both ends, as on the map: rolled up, each stands in three places)
    for (let pc = 0; pc < 12; pc++) expect(new Set(NOTES.filter(x => x.pc === pc).map(x => place(x.a, x.b, 1).map(v => (Math.round(v * 1e6) / 1e6 + 0).toFixed(4)).join())).size).toBe(3);
  });
  it('rolling, it never turns over: the middle of the sheet faces the reader till it is a tube (F257)', () => {
    const b = [...new Set(NOTES.map(n => n.b))].reduce((x, y) => x + y) / 4; for (const t of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) expect(facing(onSheet(0, b, stage(t).roll), stage(t).roll, 0)[2]).toBeCloseTo(1, 9);
  });
  it('rolling, its two edges meet in front of the reader, then its two ends do (F256)', () => {
    const rows = [...new Set(NOTES.map(n => n.b))].sort((a, b) => a - b), all = (t: number) => NOTES.map(n => place(n.a, n.b, t)), z = (ps: number[][]) => ps.map(p => p[2]);
    const row = (b: number, t: number) => NOTES.filter(n => n.b === b).map(n => place(n.a, n.b, t));
    // the tube: the top row and the bottom row lie together, nearest the reader; just before, both already are
    for (const t of [0.42, 0.5]) for (const b of [rows[0], rows.at(-1)!]) expect(Math.min(...z(row(b, t)))).toBeGreaterThan(Math.max(...z(row(rows[1], t))));
    expect(Math.hypot(...row(rows[0], 0.5)[6].map((x, i) => (i === 0 ? 0 : x - row(rows.at(-1)!, 0.5)[6][i])))).toBeLessThan(1e-6);
    // the ring: the ends of each row are its nearest part
    for (const t of [0.8, 1]) for (const b of rows) { const r = row(b, t), near = Math.max(...z(r)); expect(near - Math.max(r[0][2], r.at(-1)![2])).toBeLessThan(0.35 * (near - Math.min(...z(all(t))))); }
  });
  it('its edges meet, then the view rises above the tube, then the ring closes: the view holds its angle meanwhile (F259)', () => {
    expect(rest(0).pitch).toBe(0); expect(Math.abs(rest(0).yaw)).toBe(0); for (const t of [0.5, 0.6, 0.8, 1]) { expect(rest(t).pitch).toBeCloseTo(0.95, 9); expect(rest(t).yaw).toBeCloseTo(0, 9); }
    expect(rest(0.33).pitch).toBeCloseTo(0, 9); expect(stage(0.33).roll).toBeGreaterThan(0.9); expect(stage(0.38).roll).toBe(1); expect(stage(0.5).join).toBe(0);
    for (let t = 0; t < 0.5; t += 0.02) { expect(rest(t + 0.02).pitch).toBeGreaterThanOrEqual(rest(t).pitch); expect(rest(t + 0.02).pitch - rest(t).pitch).toBeLessThan(0.18); }
  });
  it('the view keeps one distance till the ring is closed, then goes in once; every shape on the way is whole in it (F260)', () => {
    for (const aspect of [1.4, 2]) { const ts = [...Array(101).keys()].map(i => i / 100), ds = ts.map(t => shot(t, aspect).dist);
      ts.forEach((t, i) => { if (t <= 0.87) expect(ds[i]).toBeCloseTo(ds[0], 9); else expect(ds[i]).toBeLessThan(ds[i - 1]); });
      for (const t of ts) { const v: View = { ...stage(t), ...rest(t), lit: 0, way: 'all' }, c = camera(v, shot(t, aspect)); for (const n of NOTES) { const [x, y] = project(c, place(n.a, n.b, t), aspect); expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1); } }
      // (where it looks moves only while it rises and while it goes in)
      for (const [a, b] of [[0, 0.33], [0.5, 0.87]]) shot(a, aspect).mid.forEach((x, k) => expect(shot(b, aspect).mid[k]).toBeCloseTo(x, 9)); }
  });
  it('what is nearer lies over what is farther, however it is rolled and turned (F258)', () => {
    for (const t of [0.15, 0.3, 0.38, 0.45, 0.7, 1]) for (const [yaw, pitch] of [[0, 0], [0.3, 0.45], [-0.6, -0.8], [2.6, 0.2]]) {
      const v: View = { ...stage(t), yaw, pitch, lit: 0, way: 'all' }, c = camera(v, shot(t, 2)), order = backToFront(v, c), z = order.map(i => c.turn(place(...WRITTEN[i], t))[2]);
      expect([...order].sort((i, j) => i - j)).toEqual(WRITTEN.map((_, i) => i)); for (let i = 1; i < z.length; i++) expect(z[i]).toBeGreaterThanOrEqual(z[i - 1]); }
    // a name stands clear of the flat pieces the sheet is drawn in (ten to a triangle's side), and far less than the tube is thick
    expect(LIFT).toBeGreaterThan(RT * (1 - Math.cos((2 * Math.PI) / 3 / 10 / 2))); expect(LIFT).toBeLessThan(RT / 40);
  });
  it('the ring shows the circle of 5ths from above: home’s row on top, home at the far side, the 5ths clockwise', () => {
    const [, y] = facing(onSheet(0, 0, 1), 1, 1); expect(-y).toBeGreaterThan(0.99);     // (the sheet's back is the ring's outside)
    const row = NOTES.filter(n => n.b === 0).map(n => place(n.a, n.b, 1)), home = place(0, 0, 1); expect(home[2] - Math.min(...row.map(p => p[2]))).toBeLessThan(0.5);
    expect(place(1, 0, 1)[0]).toBeGreaterThan(home[0]);     // (seen from above, right at the far side is clockwise)
  });
});
