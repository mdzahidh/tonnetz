// @vitest-environment happy-dom
// The neck under the map (src/view/neckDock.ts), rendered in-process: what it draws in a box, and what it names.
import { fingerMoves } from '../src/view/shapeMoves';
import { describe, expect, it, vi } from 'vitest';
import { askOther, askShape, shapeDrawn, stringMoves, bluesScale, DOT, modeBeside, modeScale, pentatonicOf, renderDock, scaleOver, showOnNeck, type NeckMarks } from '../src/view/neckDock';
import { chordScale } from '../src/view/chordScale';
import { boxIndex, fx, pickBox, wire } from '../src/view/neck';
import { chordOf } from '../src/view/chordRead';
import { readChord } from '../src/view/chordText';
import { boxes, fingersFor, TUNING } from '../src/view/voicings';
import { pcOf } from '../src/view/theory';

const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** the bold dots drawn, as [string (0 the low E), fret], from each note's title "… (string 6, fret 5)"; in the box at
 *  its lowest place, or (`again`) in the lowest box's copy an octave up (F35) */
const dots = (el: HTMLElement, again = false) => [...el.querySelectorAll(`g.sc-note${again ? '.again' : ':not(.again)'} > title`)].map(t => {
  const m = /\(string (\d), fret (\d+)\)/.exec(t.textContent!)!;
  return [6 - Number(m[1]), Number(m[2])] as [number, number];
});
/** the Blues view's neck in a box, with the blues scale picked */
const bluesNeck = (root: string, box: number) => {
  const el = document.createElement('div');
  pickBox(box);
  showOnNeck('scale');
  renderDock(el, { T: root, home: { name: root, minor: true }, key: { tonic: root, kind: 'm' }, keyName: `${root} blues`, chord: null, blues: true, level: 'intermediate' });
  (el.querySelectorAll('.mode-chip')[1] as HTMLElement).click();     // the blues scale
  return el;
};

describe('RR2F4: the blues scale in a box, as players learn its boxes', () => {
  it('in all 12 roots and all five boxes: the box’s minor pentatonic, each ♭5 once, a fret above a 4 on its string, no pitch twice', () => {
    const bad: string[] = [];
    for (const root of ROOTS) for (let i = 0; i < 5; i++) {
      const el = bluesNeck(root, i), ds = dots(el), r = pcOf(root), at = `${root} box ${i}`;
      const pitch = ([s, f]: [number, number]) => TUNING[s] + f, rel = (d: [number, number]) => (pitch(d) - r + 120) % 12;
      // (no pitch twice; at the nut the pentatonic may keep a string's second note, the open string's twin: the
      // minor pentatonic's own rule, R7F15; never a ♭5)
      const nut = boxes(r, true)[i].lo === 0, ps = ds.filter(d => !nut || rel(d) === 6).map(pitch);
      if (new Set(ps).size !== ps.length) bad.push(`${at}: a pitch drawn twice`);
      for (const d of ds.filter(x => rel(x) === 6)) if (!ds.some(([s, f]) => s === d[0] && f === d[1] - 1 && rel([s, f]) === 5)) bad.push(`${at}: ♭5 at ${d} not above a 4`);
      for (const d of ds.filter(x => rel(x) === 5)) if (d[1] < 15 && !ds.some(x => rel(x) === 6 && pitch(x) === pitch(d) + 1)) bad.push(`${at}: no ♭5 above the 4 at ${d}`);
      if (ds.some(d => ![0, 3, 5, 6, 7, 10].includes(rel(d)))) bad.push(`${at}: a note off the blues scale`);
    }
    expect(bad).toEqual([]);
  }, 20000);     // (a sweep over every key: seconds alone, slower beside other test files)
  it('A blues: box 1 (frets 5–8) and box 2 (7–10) as the charts give them', () => {
    const chartOf = (el: HTMLElement) => [0, 1, 2, 3, 4, 5].map(s => dots(el).filter(d => d[0] === s).map(d => d[1]).sort((a, b) => a - b).join(' ')).join(' · ');
    const order = boxes(9, true).map(b => b.shape);                  // nut first: A G E D C
    expect(chartOf(bluesNeck('A', order.indexOf('E')))).toBe('5 8 · 5 6 7 · 5 7 · 5 7 8 · 5 8 · 5 8');
    expect(chartOf(bluesNeck('A', order.indexOf('D')))).toBe('8 10 11 · 7 10 · 7 10 · 7 8 9 · 8 10 · 8 10 11');
    expect(chartOf(bluesNeck('A', order.indexOf('A')))).toBe('0 3 · 0 3 · 0 1 2 · 0 2 · 1 3 4 · 0 3');
    // (and the box at the nut again 12 frets up, F35: its open strings at the 12th, the ♭5 at the 16th)
    const upOf = (el: HTMLElement) => [0, 1, 2, 3, 4, 5].map(s => dots(el, true).filter(d => d[0] === s).map(d => d[1]).sort((a, b) => a - b).join(' ')).join(' · ');
    expect(upOf(bluesNeck('A', order.indexOf('A')))).toBe('12 15 · 12 15 · 12 13 14 · 12 14 · 13 15 16 · 12 15');
    // (box 1 whole again at 17–20, F157; box 3, 9–13, would need the 25th fret)
    expect(upOf(bluesNeck('A', order.indexOf('E')))).toBe('17 20 · 17 18 19 · 17 19 · 17 19 20 · 17 20 · 17 20');
    expect(upOf(bluesNeck('A', order.indexOf('C')))).toBe(' ·  ·  ·  ·  · ');
  });
});

describe('RR2F9: a box where no shape of the chord fits names no shape', () => {
  it('in all 24 keys, for chords with boxes that hold no shape, a dimmed box has no shape under its name', () => {
    const bad: string[] = [];
    let dimmed = 0;
    for (let k = 0; k < 12; k++) for (const minor of [false, true]) for (const name of ['Cadd11', 'B°', 'G13', 'C11', 'F♯ø7']) {
      const r = readChord(name); if (!r.ok) throw new Error(name);
      const tonic = ROOTS[k], el = document.createElement('div');
      pickBox(0); showOnNeck('chord');
      renderDock(el, { T: tonic, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: r.chord, level: 'intermediate' });
      for (const g of el.querySelectorAll('g.boxlab')) {
        if (g.classList.contains('all')) continue;
        const sh = g.querySelector('text.sh')?.textContent ?? '';
        if (g.classList.contains('none')) { dimmed++; if (sh) bad.push(`${name} in ${tonic}${minor ? 'm' : ''}: “${sh}” under a dimmed box`); }
      }
    }
    expect(dimmed).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  }, 20000);     // (a sweep over every key: seconds alone, slower beside other test files)
});

describe('decision 28 (RR2F16): a minor chord’s form is the “Em shape”, the box keeps its letter', () => {
  it('in all 24 keys: a minor chord with its 5th names its shapes “Xm shape”; major, ° and ø keep the letter; boxes keep theirs', () => {
    const bad: string[] = [];
    for (let k = 0; k < 12; k++) for (const minor of [false, true]) for (const name of ['Am', 'Am7', 'Am6', 'Am(maj7)', 'Am9', 'C', 'G7', 'B°', 'Bø7']) {
      const r = readChord(name); if (!r.ok) throw new Error(name);
      const tonic = ROOTS[k], el = document.createElement('div'), want = /^Am/.test(name) ? /^[CAGED]m shape$/ : /^[CAGED] shape$/;
      pickBox(0); showOnNeck('chord');
      renderDock(el, { T: tonic, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: r.chord, level: 'intermediate' });
      for (const g of el.querySelectorAll('g.boxlab:not(.all)')) {
        const sh = g.querySelector('text.sh')?.textContent ?? '', box = g.querySelector('tspan.l')?.textContent ?? '';
        if (sh && !want.test(sh)) bad.push(`${name} in ${tonic}${minor ? 'm' : ''}: “${sh}”`);
        if (!/^[CAGED]$/.test(box)) bad.push(`${name} in ${tonic}${minor ? 'm' : ''}: box “${box}”`);
      }
    }
    expect(bad).toEqual([]);
  }, 20000);     // (a sweep over every key: seconds alone, slower beside other test files)
  it('Am 577555 in A minor: “Am in its Em shape, in the E box”; the box’s title says the home chord takes its Em shape', () => {
    const r = readChord('Am'); if (!r.ok) throw new Error('Am');
    const el = document.createElement('div');
    pickBox(0); showOnNeck('chord');
    renderDock(el, { T: 'A', home: { name: 'A', minor: true }, key: { tonic: 'A', kind: 'm' }, keyName: 'A minor', chord: r.chord, level: 'intermediate' });
    const labels = [...el.querySelectorAll('g.boxlab:not(.all)')].map(g => g.getAttribute('aria-label') ?? '');
    expect(labels.some(l => l.startsWith('Am in its Em shape, in the E box (1)'))).toBe(true);
    const scale = document.createElement('div');
    showOnNeck('scale');
    renderDock(scale, { T: 'A', home: { name: 'A', minor: true }, key: { tonic: 'A', kind: 'm' }, keyName: 'A minor', chord: null, level: 'intermediate' });
    const titles = [...scale.querySelectorAll('g.boxlab:not(.all) > title')].map(t => t.textContent ?? '');
    expect(titles.some(t => /The E box of A minor, frets 4–8, and again 12 frets up, 16–20, where its home chord takes the Em shape/.test(t)), titles.join(' | ')).toBe(true);
  });
});

describe('decision 29 (RR2A4): the root-position diminished triad on the low sets is drawn, with its stretch said', () => {
  it('B° in C major, all four sets along the whole neck: drawn at 7–5–3, 19–17–15 and 14–12–10, the caption and the line’s title say it is a stretch', async () => {
    localStorage.setItem('harmonica-neck', JSON.stringify({ shape: false, triads: true, triadSet: -1, all: true }));
    vi.resetModules();
    const dock = await import('../src/view/neckDock'), text = await import('../src/view/chordText');
    const r = text.readChord('B°'); if (!r.ok) throw new Error('B°');
    const el = document.createElement('div');
    dock.showOnNeck('chord');
    dock.renderDock(el, { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: r.chord, level: 'intermediate' });
    expect(el.textContent).toContain('Root position on strings 6–4 and 5–3: a five-fret stretch near the nut, easier higher up.');
    const titles = [...el.querySelectorAll('polyline.fd-link > title')].map(t => t.textContent);
    expect(titles.filter(t => t === 'root position: a five-fret stretch near the nut, easier higher up').length).toBe(3);
    localStorage.removeItem('harmonica-neck');
  });
});

describe('F176: one home', () => {
  it('the home star stands over a chord, not over the scale (NECK-3, F176)', () => {
    const stars = (view: 'scale' | 'chord', name: string | null, mode = 0, blues = false) => { const el = document.createElement('div'); showOnNeck(view);
      renderDock(el, { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: name ? chordOf(name) : null, level: 'intermediate', mode, ...(blues ? { blues: true } : {}) }); return el.querySelectorAll('svg.fd > .home-star').length; };
    expect(stars('scale', null)).toBe(0); expect(stars('scale', 'G7')).toBe(0); expect(stars('scale', null, 3)).toBe(0); expect(stars('chord', 'G7')).toBeGreaterThan(5); expect(stars('chord', 'C')).toBeGreaterThan(5);
  });
});

describe('F156: the modes beside the key (MAP-29)', () => {
  const strip = (tonic: string, minor: boolean, T: string, mode: number, level: 'beginner' | 'intermediate' = 'intermediate') => {
    const el = document.createElement('div'), host = document.createElement('div');
    showOnNeck('scale');
    renderDock(el, { T, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: null, level, mode, strip: host });
    return host;
  };
  const said = (q: { name: string; notes: [string, string][] }) => `${q.name}: ${q.notes.map(n => n.join('')).join(' ')}`;
  it('what a key or a mode says of itself when pointed at: its notes from home, each with its interval', () => {
    expect(said(modeScale('C', 0))).toBe('C Ionian: C1 D2 E3 F4 G5 A6 B7'); expect(said(modeScale('C', 1))).toBe('D Dorian: D1 E2 F♭3 G4 A5 B6 C♭7');
    expect(said(modeScale('C', 5))).toBe('A Aeolian: A1 B2 C♭3 D4 E5 F♭6 G♭7'); expect(said(modeScale('F♯', 3))).toBe('B Lydian: B1 C♯2 D♯3 E♯♯4 F♯5 G♯6 A♯7');
    expect(said(bluesScale('A', 1))).toBe('A blues scale: A1 C♭3 D4 E♭♭5 E5 G♭7'); expect(said(modeScale('C', 0, 'beginner'))).toBe('C Ionian: C D E F G A B');
  });
  it('in every key, each mode’s formula is the standard one', () => {
    const F = ['1 2 3 4 5 6 7', '1 2 ♭3 4 5 6 ♭7', '1 ♭2 ♭3 4 5 ♭6 ♭7', '1 2 3 ♯4 5 6 7', '1 2 3 4 5 6 ♭7', '1 2 ♭3 4 5 ♭6 ♭7', '1 ♭2 ♭3 4 ♭5 ♭6 ♭7'];
    // beside the major or minor scale on the same root (F174), the notes that differ given both ways
    expect([0, 1, 2, 3, 4, 5, 6].map(i => modeBeside('C', i))).toEqual(['The C major scale', 'D minor, but with a major 6th: B, not B♭', 'E minor, but with a ♭2: F, not F♯', 'F major, but with a ♯4: B, not B♭', 'G major, but with a ♭7: F, not F♯', 'The A natural minor scale', 'B minor, but with a ♭2 and a ♭5: C and F, not C♯ and F♯']);
    for (const T of ROOTS) for (let i = 0; i < 7; i++) { const m = modeBeside(T, i).match(/: (.*), not (.*)$/), own = modeScale(T, i).notes.map(n => n[0]); if (!m) continue;
      m[1].split(' and ').forEach((n, k) => { const o = m[2].split(' and ')[k]; expect(own, `${T} ${i}`).toContain(n); expect(own).not.toContain(o); expect(o[0]).toBe(n[0]); expect([1, 11]).toContain((pcOf(n) - pcOf(o) + 12) % 12); }); }
    for (const T of ROOTS) F.forEach((f, i) => { const m = modeScale(T, i); expect(m.notes.map(n => n[1]).join(' '), m.name).toBe(f); expect(new Set(m.notes.map(n => n[0][0])).size, m.name).toBe(7); });
  });
  it('the modes stand in one line, in the key’s own order from its home, each marked by the triad on it (F177)', () => {
    const line = (T: string, minor: boolean) => [...strip(T, minor, minor ? 'C' : T, minor ? 5 : 0).querySelectorAll('.mode-line .mode-chip')].map(b => `${b.textContent} ${b.classList[1]}`).join(', ');
    expect(line('C', false)).toBe('C Ionian maj, D Dorian min, E Phrygian min, F Lydian maj, G Mixolydian maj, A Aeolian min, B Locrian dim');
    expect(line('A', true)).toBe('A Aeolian min, B Locrian dim, C Ionian maj, D Dorian min, E Phrygian min, F Lydian maj, G Mixolydian maj');
  });
  it('Beginner has no modes to turn to', () => { expect(strip('C', false, 'C', 0, 'beginner').querySelectorAll('.mode-chip').length).toBe(0); });
});

describe('F157: the 22-fret neck (NECK-4)', () => {
  it('every fret is drawn equally wide (F179), and two dots side by side never touch', () => {
    for (let f = 2; f <= 22; f++) expect(wire(f) - wire(f - 1), `fret ${f}`).toBeCloseTo(wire(f - 1) - wire(f - 2), 6);
    for (let f = 2; f <= 22; f++) expect(fx(f) - fx(f - 1), `fret ${f}`).toBeGreaterThan(2 * DOT + 3);
  });
  it('two picked notes on neighboring strings never touch, outlines and all', () => {
    const el = document.createElement('div'); renderDock(el, { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: null, level: 'intermediate' });
    const ys = [...new Set([...el.querySelectorAll('circle.sc-dot')].map(c => Number(c.getAttribute('cy'))))].sort((a, b) => a - b);
    expect(ys.length).toBe(6); for (let i = 1; i < 6; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThan(2 * DOT + 4);
  });
  it('a shape of the Composer in the copy of any box turns the neck to that copy', () => {
    const r = readChord('C'), c = r.ok ? r.chord : null!;
    for (const [frets, box] of [[[null, 15, 17, 17, 17, null], 'A'], [[20, 22, 22, 21, 20, 20], 'E']] as const) {
      pickBox(0); showOnNeck('chord'); askShape(c, [...frets]);
      const draw = () => { const el = document.createElement('div'); renderDock(el, { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: c, level: 'intermediate' }); return el; };
      draw(); const on = [...draw().querySelectorAll('.boxlab.on:not(.all)')];
      expect(on.map(g => g.querySelector('.l')!.textContent + (g.classList.contains('again') ? ' up' : ''))).toEqual([`${box} up`]);
    }
  });
});

describe('F35: the lowest box again, 12 frets up (NECK-4)', () => {
  const MINOR_T: Record<string, string> = { C: 'E♭', 'D♭': 'E', D: 'F', 'E♭': 'G♭', E: 'G', F: 'A♭', 'F♯': 'A', G: 'B♭', 'A♭': 'B', A: 'C', 'B♭': 'D♭', B: 'D' };
  const sorted = (xs: [number, number][]) => xs.map(([s, f]) => `${s},${f}`).sort().join(' ');
  it('in all 24 keys, the scale in the copy is the picture at the nut moved 12 frets, dot for dot (open strings at the 12th)', () => {
    for (const root of ROOTS) for (const minor of [false, true]) {
      const el = document.createElement('div');
      pickBox(0); showOnNeck('scale');
      renderDock(el, { T: minor ? MINOR_T[root] : root, home: { name: root, minor }, key: { tonic: root, kind: minor ? 'm' : '' }, keyName: `${root}${minor ? 'm' : ''}`, chord: null, level: 'intermediate' });
      const nut = dots(el), up = dots(el, true);
      expect(up.length, root).toBeGreaterThan(0);
      expect(sorted(up), `${root}${minor ? 'm' : ''}`).toBe(sorted(nut.map(([s, f]) => [s, f + 12])));
      expect(el.querySelectorAll('svg .fd-box').length, root).toBe(2);
    }
  });
  it('C in C’s C box and D in G’s G box: the shape at the nut drawn again 12 frets up', () => {
    const shape = (tonic: string, chord: string, box: number) => {
      const el = document.createElement('div'), r = readChord(chord);
      if (!r.ok) throw new Error(chord);
      pickBox(box); showOnNeck('chord');
      renderDock(el, { T: tonic, home: { name: tonic, minor: false }, key: { tonic, kind: '' }, keyName: `${tonic} major`, chord: r.chord, level: 'intermediate' });
      const fr = (again: boolean) => { const x: (number | null)[] = [null, null, null, null, null, null]; for (const [s, f] of dots(el, again)) x[s] = f; return x.map(f => f ?? 'x').join(' '); };
      return [fr(false), fr(true)];
    };
    expect(shape('C', 'C', 0)).toEqual(['x 3 2 0 1 0', 'x 15 14 12 13 12']);
    expect(shape('G', 'D', 0)).toEqual(['x x 0 2 3 2', 'x x 12 14 15 14']);
    // (B major: the home chord's C shape needs fret −1 at the nut (R7F3), so up here it is that shape, from the 11th)
    expect(shape('B', 'B', 0)[1]).toBe('x 14 13 11 12 11');
  });
});

describe('F153: the same shape 12 frets up is a place of its own (NECK-4)', () => {
  const r = readChord('C'), c = r.ok ? r.chord : null!, given: (string | undefined)[] = [];
  const draw = () => { const el = document.createElement('div');
    renderDock(el, { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: c, level: 'intermediate', take: (_c: unknown, g: (number | null)[] | null) => { given.push(g?.map(f => f ?? 'x').join(' ')); } } as unknown as Parameters<typeof renderDock>[1]); return el; };
  const lit = (el: HTMLElement) => [...el.querySelectorAll('.boxlab.on:not(.all)')].map(g => (g.classList.contains('again') ? 'up' : 'low')).join();
  const quiet = (el: HTMLElement) => [...new Set([...el.querySelectorAll('g.sc-note.away')].map(g => (g.classList.contains('again') ? 'up' : 'low')))].join();
  const click = (el: HTMLElement, q: string) => el.querySelector(q)!.dispatchEvent(new Event('click', { bubbles: true }));
  it('either is chosen by its own button; the other is quieter; the add button gives the one chosen', () => {
    pickBox(0); showOnNeck('chord'); let el = draw(); click(el, '.boxlab:not(.again):not(.all)'); el = draw();
    expect([lit(el), quiet(el)]).toEqual(['low', 'up']); click(el, '.put');
    click(el, '.boxlab.again'); el = draw(); expect([lit(el), quiet(el)]).toEqual(['up', 'low']); click(el, '.put');
    expect(given).toEqual(['x 3 2 0 1 0', 'x 15 14 12 13 12']);
  });
  it('a chord of the Composer with the shape up there turns the neck to it, and back', () => {
    askShape(c, [null, 3, 2, 0, 1, 0]); expect(lit(draw())).toBe('low');
    askShape(c, [null, 15, 14, 12, 13, 12]); expect(lit(draw())).toBe('up');
  });
  it('a scale lights both, as one box', () => { showOnNeck('scale'); expect(lit(draw())).toBe('low,up'); showOnNeck('chord'); });
});

describe('a string a triad shown plays is never marked muted (Zahid, 2026-12-15)', () => {
  it('in six keys (A minor first, where it was seen), the Triad tab on each string set in every box (a tab of its own, F181: no shape under it): no x on a string with a triad note', async () => {
    const bad: string[] = [];
    let seen = 0;
    for (let set = 0; set < 4; set++) {
      // (the neck reads its settings once, as it loads)
      localStorage.setItem('harmonica-neck', JSON.stringify({ triads: true, triadSet: set, all: false }));
      vi.resetModules();
      const dock = await import('../src/view/neckDock'), nk = await import('../src/view/neck'), text = await import('../src/view/chordText');
      for (const [tonic, minor] of [['A', true], ['C', false], ['E♭', false], ['F♯', true], ['B♭', false], ['E', true]] as const) for (const name of ['D♯m', 'C', 'G7']) {
        const r = text.readChord(name); if (!r.ok) throw new Error(name);
        for (let box = 0; box < 5; box++) {
          const el = document.createElement('div');
          nk.pickBox(box); dock.showOnNeck('chord');
          dock.renderDock(el, { T: tonic, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: r.chord, level: 'intermediate' });
          const xs = new Set([...el.querySelectorAll('path.fd-x')].map(p => Math.round(Number(/^M[\d.-]+ ([\d.-]+)/.exec(p.getAttribute('d')!)![1]) + 3.5)));
          const triY = new Set([...el.querySelectorAll('polyline.fd-link')].flatMap(l => l.getAttribute('points')!.split(' ').map(q => Math.round(Number(q.split(',')[1])))));
          if (triY.size) seen++;
          for (const yy of triY) if (xs.has(yy)) bad.push(`${name} in ${tonic}${minor ? 'm' : ''}, box ${box}, set ${set}: a string with a triad note is marked muted`);
        }
      }
    }
    localStorage.removeItem('harmonica-neck');
    expect(seen).toBeGreaterThan(0);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 240000);     // (a sweep over keys, boxes and sets)
});

describe('NECK-3: the neck counts from the root as guitarists do, home in one red', () => {
  it('C major’s scale reads 1 2 3 4 5 6 7, A minor’s 1 2 ♭3 4 5 ♭6 ♭7, in every box; every 1 is the red home dot', () => {
    for (const [root, minor, want] of [['C', false, '1 2 3 4 5 6 7'], ['A', true, '1 2 ♭3 4 5 ♭6 ♭7']] as const) for (let b = 0; b < 5; b++) {
      const el = document.createElement('div');
      pickBox(b); showOnNeck('scale');
      renderDock(el, { T: 'C', home: { name: root, minor }, key: { tonic: root, kind: minor ? 'm' : '' }, keyName: `${root}${minor ? 'm' : ''}`, chord: null, level: 'intermediate' });   // (A minor on C major's map)
      const notes = [...el.querySelectorAll('g.sc-note')];
      const degs = new Set(notes.map(g => g.querySelector('.sc-iv')!.textContent!.trim()));
      const order = ['1', '2', '♭3', '3', '4', '5', '♭6', '6', '♭7', '7'];
      expect([...degs].sort((a, c) => order.indexOf(a) - order.indexOf(c)).join(' '), `${root}${minor ? 'm' : ''} box ${b + 1}`).toBe(want);
      for (const g of notes) if (g.querySelector('.sc-iv')!.textContent!.trim() === '1') expect(g.classList.contains('one'), `${root} box ${b + 1}`).toBe(true);
    }
  });
});

describe('F171: the pentatonic in a mode (NECK-10)', () => {
  const NAMES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
  it('is the standard one in every key and mode: 1 2 3 5 6 over a major 3rd, 1 ♭3 4 5 ♭7 over a minor 3rd, none in Locrian', () => {
    for (const T of ROOTS) NAMES.forEach((m, i) => { const p = pentatonicOf(i), iv = modeScale(T, i).notes.map(n => n[1]);
      expect(p && p.at.map(k => iv[k]).join(' '), `${T}: ${m}`).toBe(i === 6 ? null : [0, 3, 4].includes(i) ? '1 2 3 5 6' : '1 ♭3 4 5 ♭7'); });
  });
  it('on the neck: two notes on every string of every box, all of them the scale’s; Full brings the seven back', () => {
    for (const [T, tonic, minor] of [['C', 'C', false], ['F♯', 'F♯', false], ['C', 'A', true], ['E♭', 'C', true]] as const) for (let b = 0; b < 5; b++) {
      pickBox(b); const el = document.createElement('div'), draw = () => renderDock(el, { T, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: null, level: 'intermediate' });
      const press = (t: string) => { [...el.querySelectorAll<HTMLButtonElement>('.ds-row .seg button')].find(x => x.textContent === t)!.click(); draw(); };
      draw(); press('Pentatonic'); const on = [...el.querySelectorAll('.sc-note:not(.again) > title')].map(t => t.textContent!.match(/string (\d), fret (\d+)/)!.slice(1).map(Number)), ivs = new Set([...el.querySelectorAll('.sc-note .sc-iv')].map(e => e.textContent));
      for (let s = 1; s <= 6; s++) expect(on.filter(n => n[0] === s).length, `${tonic}, box ${b}, string ${s}`).toBe(2);
      expect([...ivs].sort()).toEqual((minor ? ['1', '♭3', '4', '5', '♭7'] : ['1', '2', '3', '5', '6']).sort());
      expect(el.querySelector('.nk-note')!.textContent).toContain(minor ? 'without its 2' : 'without its 4');
      press('Full'); expect(new Set([...el.querySelectorAll('.sc-note .sc-iv')].map(e => e.textContent)).size).toBe(7);
    }
    pickBox(0);
  });
});

const MODE_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
describe('F178: harmonic and melodic minor, and a chord’s own scale (NECK-11)', () => {
  const dock = (T: string, tonic: string, minor: boolean, chord: string | null, level: 'beginner' | 'intermediate' | 'advanced') => { const el = document.createElement('div');
    const draw = () => renderDock(el, { T, home: { name: tonic, minor }, key: { tonic, kind: minor ? 'm' : '' }, keyName: `${tonic} ${minor ? 'minor' : 'major'}`, chord: chord ? chordOf(chord) : null, level });
    draw(); const seg = () => [...el.querySelectorAll<HTMLButtonElement>('.ds-row .seg button')];
    return { el, seg: () => seg().map(b => b.textContent), press: (t: string) => { seg().find(b => b.textContent === t)!.click(); }, ivs: () => new Set([...el.querySelectorAll('.sc-note .sc-iv')].map(e => e.textContent)), names: () => new Set([...el.querySelectorAll('.sc-note .sc-lab')].map(e => e.textContent)),
      at: () => [...el.querySelectorAll('.sc-note:not(.again) > title')].map(x => x.textContent!.match(/string (\d), fret (\d+)/)!.slice(1).map(Number)) }; };
  it('F223: there is no form of minor to set: every key has Full and Pentatonic, at every level', () => {
    showOnNeck('scale'); for (const lv of ['beginner', 'intermediate', 'advanced'] as const) for (const m of [true, false]) expect(dock('C', m ? 'A' : 'C', m, null, lv).seg()).toEqual(['Full', 'Pentatonic']);
  });
  it('F223: the scale follows the chord in all twelve minor keys and every box: over V7 the harmonic minor, over IV Dorian, over a chord of the key its own scale; seven letters, each note moved in place', () => {
    for (const T of ROOTS) { const ns = modeScale(T, 5).notes.map(n => n[0]), tonic = ns[0], want: [string, string, string, string][] = [
      [`${ns[4]}7`, `${tonic} harmonic minor`, '1 2 ♭3 4 5 ♭6 7', '7'], [ns[3], `${tonic} Dorian`, '1 2 ♭3 4 5 6 ♭7', '6'], [`${tonic}m`, '', '1 2 ♭3 4 5 ♭6 ♭7', ''], [`${ns[6]}7`, '', '1 2 ♭3 4 5 ♭6 ♭7', '']];
      for (let b = 0; b < 5; b++) { pickBox(b); let count = 0;
        for (const [chord, name, degs, moved] of [...want].reverse()) { showOnNeck('scale'); const d = dock(T, tonic, true, chord, 'advanced'), w = `${chord} in ${tonic} minor, box ${b}`;
          expect([...d.ivs()].sort(), w).toEqual(degs.split(' ').sort()); expect(new Set([...d.names()].map(n => n![0])).size, w).toBe(7);
          expect([...d.el.querySelectorAll('.pc.scale')].map(e => e.textContent + (e.getAttribute('aria-pressed') === 'true' ? '*' : '')), w).toEqual(name ? [`${tonic} Aeolian`, `${name}*`] : [`${tonic} Aeolian*`]);
          expect([...new Set([...d.el.querySelectorAll('.sc-note:has(> .moved) .sc-iv')].map(e => e.textContent))].join(), w).toBe(moved);
          const at = d.at(); if (!name) count = at.length; else expect(Math.abs(at.length - count), w).toBeLessThanOrEqual(1); expect(new Set(at.map(String)).size, w).toBe(at.length);
          const bx = boxes(pcOf(tonic), true)[b]; for (const [, fr] of at) { expect(fr, w).toBeGreaterThanOrEqual(Math.max(0, bx.lo - 1)); expect(fr, w).toBeLessThanOrEqual(bx.hi + 1); } } } }
    pickBox(0);
  });
  it('F223: the home’s scale is pressed to see it over the same chord, and the next chord is followed again; the words say what takes whose place', () => {
    showOnNeck('scale'); const d = dock('C', 'A', true, 'E7', 'intermediate'), chips = (x = d) => [...x.el.querySelectorAll('.pc.scale')].map(e => e.textContent + (e.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' | ');
    expect(d.el.querySelector('.ds-what')!.textContent).toContain('Over E7: G♯ in place of G'); expect(d.el.querySelector('.ds-what')!.textContent).toContain('From E it is E Phrygian dominant'); expect(d.el.querySelector('.pc-temp')).toBe(null);
    d.el.querySelector<HTMLButtonElement>('.pc.scale')!.click(); expect(chips()).toBe('A Aeolian* | A harmonic minor'); expect(d.names().has('G♯')).toBe(false);
    d.el.querySelectorAll<HTMLButtonElement>('.pc.scale')[1].click(); expect(chips()).toBe('A Aeolian | A harmonic minor*'); d.el.querySelector<HTMLButtonElement>('.pc.scale')!.click();
    expect(chips(dock('C', 'A', true, 'D', 'intermediate'))).toBe('A Aeolian | A Dorian*'); expect(chips(dock('C', 'A', true, 'E7', 'intermediate'))).toBe('A Aeolian | A harmonic minor*');
  });
  it('F223: every chord type on every root, in C major and A minor: what is lit holds the chord, or the key’s scale stays; home is the 1 while it is in it', () => {
    const over = (minor: boolean, n: string) => { const T = 'C', key = { tonic: minor ? 'A' : 'C', kind: minor ? 'm' as const : '' as const }, c = chordOf(n)!; return { c, f: scaleOver(MODE_NOTES, minor ? 5 : 0, c, chordScale(c, key)), T }; };
    for (const minor of [true, false]) for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const q of ['', 'm', '7', 'maj7', 'm7', 'm7♭5', '°7', '+', '7♭9', '7♯9', 'sus4', 'm(maj7)', '6', 'm6', '9', '13']) {
      const { c, f } = over(minor, r + q), pcs = c.notes.map(pcOf), key = MODE_NOTES.map(pcOf), w = `${r}${q} in ${minor ? 'A minor' : 'C major'}`; if (pcs.every(p => key.includes(p))) { expect(f, w).toBe(null); continue; }
      if (!f) continue; const lit = f.notes.map(pcOf); for (const p of pcs) expect(lit, w).toContain(p); expect(new Set(f.notes.map(n => n[0])).size, w).toBe(7); expect(f.out.length, w).toBe(f.gone.length); expect(f.root, w).toBe(lit.includes(minor ? 9 : 0) ? minor ? 'A' : 'C' : f.root); expect(lit, w).toContain(pcOf(f.root)); }
    expect(over(false, 'E7').f!.name).toBe('C Ionian with G♯'); expect(over(false, 'D7').f!.name).toBe('C Lydian'); expect(over(false, 'Fm').f!.name).toBe('C Aeolian'); expect(over(false, 'D♭7').f!.name).toBe('D♭ Lydian dominant'); expect(over(false, 'G7♭9').f!.out).toEqual(['A♭']); expect(over(true, 'E7♯9').f, 'its G and G♯ are in no seven-note scale by letter').toBe(null);
  });
  it('F223: what the map is told to mark: the raised 7th at rest in a minor key, ringed on the neck too; the pentatonic on show, with the chord’s other notes ringed', () => {
    const el = document.createElement('div'); let m: NeckMarks | null = null; const draw = (minor: boolean, chord: string | null, level: 'beginner' | 'intermediate' = 'intermediate') => renderDock(el, { T: 'C', home: { name: minor ? 'A' : 'C', minor }, key: { tonic: minor ? 'A' : 'C', kind: minor ? 'm' : '' }, keyName: minor ? 'A minor' : 'C major', chord: chord ? chordOf(chord) : null, level, marks: x => { m = x; } });
    const ringed = () => [...new Set([...el.querySelectorAll('.sc-extra text')].map(e => e.textContent))].sort().join(' '), five = (on: boolean) => [...el.querySelectorAll<HTMLButtonElement>('.ds-row .seg button')].find(b => b.textContent === (on ? 'Pentatonic' : 'Full'))!.click();
    showOnNeck('scale'); draw(true, null); expect([m!.raised, ringed()]).toEqual([8, 'G♯']); draw(true, 'Am'); showOnNeck('scale'); draw(true, 'Am'); expect([m!.raised, ringed()]).toEqual([null, '']); draw(false, null); expect(m!.raised).toBe(null); draw(true, null, 'beginner'); expect([m!.raised, ringed()]).toEqual([null, '']);
    draw(true, null); five(true); expect([...m!.five].sort((a, b) => a - b)).toEqual([0, 2, 4, 7, 9]); expect(m!.major).toBe(false); draw(true, 'E7'); expect(ringed()).toBe('B G♯'); expect(el.querySelectorAll('.pc.scale').length).toBe(1);
    draw(false, null); expect(m!.major).toBe(true); showOnNeck('chord'); draw(false, 'G'); expect(m!.five).toEqual([]); showOnNeck('scale'); draw(false, null); five(false); expect(m!.five).toEqual([]);
  });
  it('a chord’s own scale, no mode of the key, is pressed to see it: counted from the chord’s root, with home starred; the home scale’s name brings it back', () => {
    for (const [T, tonic, minor, chord, name, degs, moved] of [['C', 'A', true, 'E7', 'E Phrygian dominant', '1 ♭2 3 4 5 ♭6 ♭7', 'G♯'], ['C', 'C', false, 'D♭7', 'D♭ Lydian dominant', '1 2 3 ♯4 5 6 ♭7', 'E♭ A♭ B♭'], ['E♭', 'C', true, 'G7', 'G Phrygian dominant', '1 ♭2 3 4 5 ♭6 ♭7', 'B']] as const) {
      showOnNeck('chord'); const d = dock(T, tonic, minor, chord, 'intermediate'), b = d.el.querySelector<HTMLButtonElement>('.chord-card .own')!; expect(b.textContent).toBe(name); b.click();
      expect([...d.ivs()].sort(), chord).toEqual(degs.split(' ').sort()); expect([...d.el.querySelectorAll('.pc.scale')].map(e => `${e.textContent} ${e.getAttribute('aria-pressed')}`)[1]).toBe(`${name} true`); expect(d.el.querySelectorAll('.home-star').length > 0, chord).toBe(chord !== 'D♭7');      // (D♭ Lydian dominant has a C♭ and no C)
      expect(new Set([...d.el.querySelectorAll('.sc-note > .sc-dot.moved')].map(e => e.parentElement!.querySelector('.sc-lab')!.textContent)), chord).toEqual(new Set(moved.split(' ')));
      d.el.querySelector<HTMLButtonElement>('.pc.scale')!.click(); expect([...d.el.querySelectorAll('.pc.scale')].map(e => e.getAttribute('aria-pressed'))).toEqual(['true', 'false']); expect(d.el.querySelectorAll('.home-star').length).toBe(0);
      d.el.querySelector<HTMLButtonElement>('.pc-temp .x-close')!.click(); expect(d.el.querySelectorAll('.pc-temp').length).toBe(0); expect(d.el.querySelectorAll('.pc.scale').length, 'the scale over the chord is back').toBe(2);
    }
    showOnNeck('chord'); expect(dock('C', 'C', false, 'G7', 'intermediate').el.querySelector('.chord-card .own')).toBe(null); showOnNeck('scale');
  });
});

it('the blues scale in every key and box: no note past the last fret (review 2026-12-24)', async () => {
  for (const root of ROOTS) { for (let b = 0; b < 5; b++) for (const t of bluesNeck(root, b).querySelectorAll('.sc-note > title')) expect(Number(t.textContent!.match(/fret (\d+)/)![1]), `${root}, box ${b}: ${t.textContent}`).toBeLessThanOrEqual(22);
    await new Promise(r => setTimeout(r)); }      // (what each drawing left for the next frame is let go)
  pickBox(0);
});

describe('two of a kind to compare (F182, F183, F184; NECK-12, NECK-13)', () => {
  type In = Parameters<typeof renderDock>[1];
  // (the strings of the chosen chord's triads: a menu, F209)
  const strSel = (el: HTMLElement) => el.querySelector<HTMLSelectElement>('select[aria-label="Strings"]')!, strNow = (el: HTMLElement) => strSel(el)?.querySelector('option[selected]')?.textContent, strOff = (el: HTMLElement, n: string) => [...strSel(el).options].find(x => x.textContent === n)!.disabled;
  const strSet = (el: HTMLElement, n: string) => { const q = strSel(el); q.value = [...q.options].find(x => x.textContent === n)!.value; q.dispatchEvent(new Event('change')); };
  const make = (over: Partial<In> = {}) => { const el = document.createElement('div'), way = () => [...el.querySelectorAll('.ds-both button[aria-pressed="true"]')].some(b => b.textContent === 'Transition'), shapes = () => { const g = [...el.querySelectorAll('.ds-subject .pc[data-grip]')]; return way() && g.length > 1 ? g.map(b => `${b.textContent} ${b.getAttribute('data-grip')}`).join(' → ') : ''; }, o: In = { T: 'C', home: { name: 'C', minor: false }, key: { tonic: 'C', kind: '' }, keyName: 'C major', chord: null, level: 'intermediate', ...over };
    const draw = (more: Partial<In> = {}) => { Object.assign(o, more); renderDock(el, o); }; draw();
    return { el, draw, press: (sel: string, t?: string) => { [...el.querySelectorAll<HTMLElement>(sel)].find(b => t === undefined || b.textContent === t)!.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, words: () => { const g = [...el.querySelectorAll('.ds-subject .pc[data-grip]')], on = g.find(b => b.getAttribute('aria-pressed') === 'true'), said = el.querySelector('.ds-what')!.textContent!; return way() && g.length > 1 ? `${shapes()} · ${said}` : on ? `${on.getAttribute('data-grip')}, ${said}` : said; }, shapes: () => shapes(), chips: () => [...el.querySelectorAll('.ds-subject .pc')].map(b => (b.closest('.pc-temp') ? '~' : '') + b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' ') }; };
  const pairOf = (on: number, close?: () => void): In['pair'] => ({ items: [{ name: 'F', role: 'sel' }, { name: 'C', role: 'other', ...(close ? { close } : {}) }], on, arrow: true, pick() {} });
  it('each of the two chords keeps the shape picked for it; a chord no longer on show starts again', () => {
    pickBox(0); showOnNeck('chord'); const d = make({ chord: chordOf('F'), pair: pairOf(0) }), grip = () => d.words().split(',')[0], shape = '.ds-pick [aria-label="Shape"] button';
    const f1 = grip(); d.press(shape, '2'); const f2 = grip(); expect(f2).not.toBe(f1);
    d.draw({ chord: chordOf('C'), pair: pairOf(1) }); const c1 = grip(); if (d.el.querySelector(shape)) { d.press(shape, '2'); expect(grip()).not.toBe(c1); }
    d.draw({ chord: chordOf('F'), pair: pairOf(0) }); expect(grip()).toBe(f2);
    d.draw({ chord: chordOf('G'), pair: undefined }); d.draw({ chord: chordOf('F') }); expect(grip()).toBe(f1);
  });
  it('F192: each of the two chords keeps its own box, its shape there and which of a box’s two places; a chord not seen yet starts in the box on show', () => {
    pickBox(0); showOnNeck('chord'); const d = make({ chord: chordOf('E7'), pair: { ...pairOf(0)!, items: [{ name: 'E7', role: 'sel' }, { name: 'Am', role: 'other' }] }, keep: ['E7', 'Am'] }), two = d.el;
    const turn = (n: string, on: number, more: Partial<In> = {}) => d.draw({ chord: chordOf(n), pair: { items: [{ name: 'E7', role: 'sel' }, { name: 'Am', role: 'other' }], on, arrow: true, pick() {} }, ...more });
    const lab = (up = false) => [...two.querySelectorAll<SVGGElement>('.boxlab:not(.all)')].filter(g => g.classList.contains('again') === up), press = (i: number, up = false) => { lab(up)[i].dispatchEvent(new MouseEvent('click', { bubbles: true })); d.draw(); };
    const at = () => [d.words().split(/[,·]/)[0].trim(), [...two.querySelectorAll('.boxlab.on')].map(g => g.getAttribute('aria-label')!.match(/frets? .*$/)![0]).join()].join(' | ');
    press(2); const s = two.querySelectorAll<HTMLElement>('.ds-pick [aria-label="Shape"] button'); s[1]?.click(); const e7 = at();
    turn('Am', 1); expect(boxIndex(), 'not seen yet: the box on show').toBe(2); press(4); const am = at(); expect(am).not.toBe(e7);
    turn('E7', 0); expect(at()).toBe(e7); turn('Am', 1); expect(at()).toBe(am);
    // a look at another chord, the scale, and back: each is where it was
    d.draw({ chord: chordOf('F'), pair: { items: [{ name: 'E7', role: 'sel' }, { name: 'F', role: 'other' }], on: 1, arrow: true, pick() {} } }); press(0); turn('Am', 1); expect(at()).toBe(am);
    showOnNeck('scale'); d.draw(); press(1); showOnNeck('chord'); turn('E7', 0); expect(at()).toBe(e7);
    // the same box, one of them 12 frets up
    press(0, true); const up = at(); turn('Am', 1); press(0); turn('E7', 0); expect(at()).toBe(up);
    // both at once: each from its own place, the arrows between the two shapes as they lie
    press(2); turn('Am', 1); press(4); const b = [...two.querySelectorAll<HTMLElement>('.ds-both button')].find(x => x.textContent === 'Transition')!; const mine = at().split(' | ')[0]; b.click(); expect(d.words()).toContain(mine);
    [...two.querySelectorAll<HTMLElement>('.ds-both button')].find(x => x.textContent === 'Transition')!.click();
    // another key: its boxes are others, and nothing is kept
    d.draw({ T: 'D', home: { name: 'D', minor: false }, key: { tonic: 'D', kind: '' }, keyName: 'D major' }); const box = boxIndex(); turn('E7', 0); expect(boxIndex()).toBe(box); pickBox(0); showOnNeck('scale');
  });
  it('F195, F209: each of the two chords has its own strings for triads, in a menu under its name where Bass is for the full chord; they hold as the user turns between them, and changing one leaves the other', async () => {
    let turned = 0, apart = 0;
    for (const set of ['6–4', '5–3', '4–2', '3–1']) for (let b = 0; b < 5; b++) {
      make({ home: { name: 'D', minor: false } }); await new Promise(r => setTimeout(r, 5));
      pickBox(b); showOnNeck('chord'); const pr = (on: number) => ({ items: [{ name: 'F7', role: 'sel' as const }, { name: 'B♭maj7', role: 'other' as const }], on, arrow: true, pick() {} }), d = make({ chord: chordOf('F7'), pair: pr(0) }), both = (n: string, on: number) => d.draw({ chord: chordOf(n), pair: pr(on) });
      expect(d.el.querySelectorAll('.ds-both > .ds-row').length).toBe(1); d.press('.ds-both button', 'Triads'); expect(d.el.querySelectorAll('.ds-both > .ds-row').length, 'no line of its own').toBe(1);
      expect(!!strSel(d.el).closest('.chord-card')).toBe(true); expect(d.el.querySelectorAll('.dbass').length).toBe(1);
      if (!strOff(d.el, set)) { strSet(d.el, set); for (const [n, on] of [['B♭maj7', 1], ['F7', 0]] as const) { const was = boxIndex(); both(n, on); expect(strNow(d.el), `${n}, box ${b}`).toBe(set); if (boxIndex() !== was) turned++;
        const at = [...d.el.querySelectorAll('.sc-note:not(.away) title')].map(e => e.textContent!.match(/string (\d)/)![1]); expect(new Set(at).size, `${n} on ${set}`).toBe(3); }
        both('B♭maj7', 1); const to = ['3–1', '4–2', '5–3', '6–4'].find(x => x !== set && !strOff(d.el, x)); if (to) { strSet(d.el, to); apart++; both('F7', 0); expect(strNow(d.el), `F7 again, box ${b}, ${set}/${to}`).toBe(set); both('B♭maj7', 1); expect(strNow(d.el), `B♭maj7 again, box ${b}, ${set}/${to}`).toBe(to); }
        both('F7', 0); d.press('.ds-both button', 'Transition'); expect(strNow(d.el)).toBe(set); if (to) { const on = (c: string) => new Set([...d.el.querySelectorAll(`.sc-note.${c} title, .sc-note.held title`)].map(e => e.textContent!.match(/string (\d)/)![1])); expect([...on('to')].length, 'both drawn').toBeGreaterThan(2); const g = [...d.el.querySelectorAll('.pc[data-grip]')].map(e => e.getAttribute('data-grip')!); expect(g.length).toBe(2); }
        expect(strOff(d.el, 'All'), 'all strings have no one shape to move from').toBe(true); d.press('.ds-both button', 'Transition'); }
      d.press('.ds-both button', 'Full');
    }
    expect(turned).toBeGreaterThan(0); expect(apart).toBeGreaterThan(5); pickBox(0); showOnNeck('scale');
  });
  it('F210: what the key makes of a chord is the panel’s to say: on the guitar no chord carries a warning, outside the key or in it', () => {
    showOnNeck('chord'); for (const level of ['beginner', 'intermediate', 'advanced'] as const) for (const n of ['Bbmaj7', 'Ab', 'C']) { const d = make({ chord: chordOf(n), level }); expect(d.el.querySelector('.ds-side')!.textContent, `${n}, ${level}`).not.toMatch(/outside|In C major/i); expect(d.el.querySelector('.ds-subject .pc svg')).toBe(null); } showOnNeck('scale');
  });
  it('only what is looked at has a ✕ and a broken outline; the user’s own has neither', () => {
    showOnNeck('chord'); let gone = 0; const d = make({ chord: chordOf('F'), pair: pairOf(0, () => { gone++; }) });
    expect(d.chips()).toBe('F* ~C'); expect(d.el.querySelectorAll('.ds-subject .x-close').length).toBe(1); d.press('.ds-subject .x-close'); expect(gone).toBe(1);
    d.draw({ pair: pairOf(0) }); expect(d.chips()).toBe('F* C'); expect(d.el.querySelector('.ds-subject .x-close')).toBe(null);
  });
  it('a chord’s scale stands beside the home’s and never moves home; it stays as chords change, and goes by its ✕ or with the home', () => {
    let home = 0; showOnNeck('chord'); const d = make({ chord: chordOf('Dm'), setMode: () => { home++; } });
    d.press('.chord-card .mode-chip'); expect(d.chips()).toBe('C Ionian ~D Dorian*'); const notes = () => new Set([...d.el.querySelectorAll('.sc-note .sc-lab')].map(e => e.textContent)).size;
    d.press('.ds-row .seg button', 'Pentatonic'); expect(notes()).toBe(5); d.press('.pc.scale', 'C Ionian'); expect(notes(), 'the home scale keeps its own').toBe(7); d.press('.pc.scale', 'D Dorian'); expect(notes()).toBe(5); d.press('.ds-row .seg button', 'Full'); expect(d.words()).toContain('D minor, but with a major 6th'); expect(home).toBe(0);
    expect([...new Set([...d.el.querySelectorAll('.sc-note.one .sc-lab')].map(e => e.textContent))]).toEqual(['D']);
    d.press('.pc.scale', 'C Ionian'); expect(d.chips()).toBe('C Ionian* ~D Dorian'); d.draw({ chord: null }); expect(d.chips()).toBe('C Ionian* ~D Dorian');
    d.draw({ mode: 4 }); expect(d.chips()).toBe('G Mixolydian*');
    d.draw({ mode: 0, chord: chordOf('C') }); showOnNeck('chord'); d.draw(); d.press('.chord-card .mode-chip'); expect(d.chips()).toBe('C Ionian*');       // (the home's own: nothing to set beside it)
  });
  it('a triad goes into the Composer as drawn, under the name of its lowest note, and comes back from the address and onto the neck the same', async () => {
    const { plays } = await import('../src/view/instrument'), { readSong, writeSong } = await import('../src/view/song'), names = new Set<string>(); let n = 0;
    for (const name of ['C', 'Am', 'Bdim', 'G7', 'Dm7']) for (let b = 0; b < 5; b++) {
      const got: [NonNullable<ReturnType<typeof chordOf>>, (number | null)[]][] = []; pickBox(b); showOnNeck('chord'); const d = make({ chord: chordOf(name), take: (c, g) => got.push([c, g!]) });
      d.press('[aria-label="How much of the chord"] button', 'Triads');
      for (const set of ['6–4', '5–3', '4–2', '3–1']) { if (strOff(d.el, set)) continue; strSet(d.el, set);
        for (let k = 0; k < Math.max(1, d.el.querySelectorAll('[aria-label="Shape"] button').length); k++) { const s = d.el.querySelectorAll<HTMLButtonElement>('[aria-label="Shape"] button')[k]; s?.click();
          got.length = 0; d.press('.put'); const [c, g] = got[0], w = `${name}, box ${b}, ${set}: ${c.name} ${g.join()}`; n++; names.add(c.name);
          expect(g.filter(f => f !== null).length, w).toBe(3); expect(plays(g, c), w).toBe(true);
          expect(readSong(writeSong([{ name: c.name, beats: 4, grip: g }], 4), 4)[0], w).toEqual({ name: c.name, beats: 4, grip: g });
          const e = make({ chord: c }); askShape(c, g); e.draw(); e.draw(); expect(e.el.querySelector('[aria-label="How much of the chord"] [aria-pressed="true"]')!.textContent, w).toBe('Triads');
          expect(e.words().split(',')[0].replace(/-/g, ' '), w).toBe(g.some(f => f !== null && f > 9) ? g.map(f => f ?? 'x').join(' ') : g.map(f => f ?? 'x').join(''));
          pickBox(b); showOnNeck('chord'); d.draw(); } }
      d.press('.boxlab.all'); expect(d.el.querySelector('.put')!.getAttribute('aria-disabled'), `${name}: every box`).toBe('true'); d.press('.boxlab:not(.all)'); d.press('[aria-label="How much of the chord"] button', 'Full');
    }
    // (a shape of the Composer is shown as what it is; the user's own Full or Triads comes back with the next chord)
    { const which = () => d.el.querySelector('[aria-label="How much of the chord"] [aria-pressed="true"]')!.textContent, d = make({ chord: chordOf('F') }); d.press('.ds-both button', 'Triads'); expect(which()).toBe('Triads');
      askShape(chordOf('F')!, [1, 3, 3, 2, 1, 1]); d.draw(); d.draw(); expect(which()).toBe('Full'); d.draw({ chord: chordOf('G') }); expect(which()).toBe('Triads'); d.press('.ds-both button', 'Full'); askShape(chordOf('F')!, null); }
    expect(n).toBeGreaterThan(60); expect([...names]).toEqual(expect.arrayContaining(['C', 'C/E', 'C/G', 'Am/C'])); pickBox(0); showOnNeck('scale');
  });
  it('F199, F228, F230: under each of the two chords its own add and sound buttons, each for the shape that chord has there, whichever is chosen and with Transition too', async () => {
    let n = 0; const three = (g: (number | null)[]) => g.filter(f => f !== null).length, text = (g: (number | null)[]) => g.map(f => f ?? 'x').join(g.some(f => f !== null && f > 9) ? '-' : '');
    for (const [from, to] of [['F7', 'Bbmaj7'], ['Dm7', 'G7'], ['E7', 'Am']]) for (const on of [0, 1]) for (const how of ['Full', 'Triads']) for (let b = 0; b < 5; b++) {
      await new Promise(r => setTimeout(r, 5)); make({ home: { name: 'D', minor: false } }); pickBox(b); showOnNeck('chord'); const got: [string, (number | null)[]][] = [];
      const d = make({ chord: chordOf(on ? to : from), bass() {}, take: (c, g) => got.push([c.name, g!]), pair: { items: [{ name: from, role: 'sel' }, { name: to, role: 'other' }], on, arrow: true, pick() {} } }), w = `${from} → ${to}, ${on}, ${how}, box ${b}`;
      const look = (ww: string) => { for (const k of [0, 1]) { const cell = d.el.querySelector(`.pc-cell.c${k}`)!, put = cell.querySelectorAll<HTMLButtonElement>('.put'), hear = cell.querySelectorAll('.pc-puts .playb'), grip = cell.querySelector('.pc')!.getAttribute('data-grip'); expect([put.length, hear.length], ww).toEqual([1, 1]);
        if (!grip || put[0].hasAttribute('aria-disabled')) continue; got.length = 0; put[0].click(); n++; const g = got[0]; expect(text(g[1]), `${ww}, chord ${k}: what is added is what is said`).toBe(grip); expect(hear[0].getAttribute('data-hear')!.split(' ')[1], ww).toBe(grip);
        if (how === 'Full') expect(g[0], ww).toBe(chordOf(k ? to : from)!.name); else expect(three(g[1]), ww).toBe(3); } };
      d.press('.ds-both button', how); look(w); const mine = () => [...d.el.querySelectorAll('.pc-cell .pc')].map(e => e.getAttribute('data-grip')).join(); const alone = mine();
      d.press('.ds-both button', 'Transition'); if (d.el.querySelector('.tr-dot, .sc-note.from')) { look(`${w}, Transition`); expect(mine().split(',')[on], w).toBe(alone.split(',')[on]); }
      d.press('.ds-both button', 'Transition'); d.press('.ds-both button', 'Full'); }
    expect(n).toBeGreaterThan(100); pickBox(0); showOnNeck('scale');
  });
  it('F230: with every box on show there is no one shape to hear or to add, and both buttons are dim', () => {
    pickBox(0); showOnNeck('chord'); const d = make({ chord: chordOf('C'), take() {} }); expect(d.el.querySelector('.hear')!.getAttribute('title')).toBe('Hear C in this shape'); d.press('.boxlab.all'); expect(d.el.querySelector('.hear')).toBe(null); expect(d.el.querySelectorAll('.pc-puts [aria-disabled]').length).toBe(2); d.press('.boxlab:not(.all)'); showOnNeck('scale');
  });
  it('F204, F208: the smoothest shape and the easiest, pressed, is shown, goes just as far as was said, and then none goes less; it is the tried chord’s, else the second’s', async () => {
    let n = 0; const kinds: Record<string, number> = {}; const tot = (el: HTMLElement) => Number(el.querySelector('.ds-what')!.textContent!.match(/total (\d+) half/)?.[1] ?? -1);
    for (const [f0, t0, key] of [['C', 'Am', 'C'], ['G7', 'C', 'C'], ['Dm7', 'G7', 'C'], ['F', 'C/E', 'C'], ['D', 'A', 'D'], ['Bb', 'F7', 'Bb'], ['B', 'E', 'B']]) for (const how of ['Full', 'Triads']) for (let b = 0; b < 5; b++) for (const temp of [0, 1, 2]) {
      const [from, to] = [f0, t0].map(x => chordOf(x)!.name);
      await new Promise(r => setTimeout(r, 3)); make({ home: { name: 'F#', minor: false } }); pickBox(b); showOnNeck('chord'); const w = `${from} → ${to} in ${key}, ${how}, box ${b}, ${temp}`; let on = 0; const x = { close() {} };
      const pr = (): In['pair'] => ({ items: [{ name: from, role: 'sel', ...(temp === 0 ? x : {}) }, { name: to, role: 'other', ...(temp === 1 ? x : {}) }], on, arrow: true, pick(i) { on = i; d.draw({ chord: chordOf(on ? to : from), pair: pr() }); } }), k = { T: key, home: { name: key, minor: false }, key: { tonic: key, kind: '' as const } };
      const d = make({ ...k, chord: chordOf(from), pair: pr() }); on = b % 2; d.draw({ chord: chordOf(on ? to : from), pair: pr() }); d.press('.ds-both button', how); d.press('.ds-both button', 'Transition');
      // (the smoothest by the half steps its voices move, the easiest by how far the fingers go, each as it says: F204, F208)
      const go = d.el.querySelector<HTMLButtonElement>(`.least${(b + temp) % 2 ? ':last-of-type' : ''}`); if (go) { const kind = go.dataset.kind!, sm = kind === 'smoothest', travel = () => Number(d.el.querySelector('.ft')?.textContent ?? 99), said = Number(go.dataset.total), was = sm ? tot(d.el) : travel(), grips = () => d.shapes().split(' → '), g0 = grips(), mv = temp === 0 ? 0 : 1; kinds[kind] = (kinds[kind] ?? 0) + 1;
        expect(go.textContent, w).toBe(`the ${kind} ${chordOf(mv ? to : from)!.name}`); expect(said, w).toBeLessThan(was); go.click(); n++; expect(sm ? tot(d.el) : travel(), `${w}, ${kind}: ${g0} then ${grips()}`).toBe(said); expect(grips()[1 - mv], w).toBe(g0[1 - mv]); expect(on, w).toBe(mv); expect(d.el.querySelector(`.least[data-kind*="${kind}"]`), w).toBe(null); if (kind.includes('and')) expect(d.el.querySelector('.least'), w).toBe(null); }
      if (d.el.querySelector('.ds-both button[aria-pressed="true"]') && [...d.el.querySelectorAll('.ds-both button')].some(q => q.textContent === 'Transition' && q.getAttribute('aria-pressed') === 'true')) d.press('.ds-both button', 'Transition'); d.press('.ds-both button', 'Full'); }
    expect(n).toBeGreaterThan(50); for (const x of ['smoothest', 'easiest', 'smoothest and easiest']) expect(kinds[x], x).toBeGreaterThan(3); pickBox(0); showOnNeck('scale');
  }, 120000);
  it('the strings of triads change only while triads are shown: a box picked in Full leaves them (3–1, as they open)', () => {
    make({ home: { name: 'D', minor: false } }); pickBox(0); showOnNeck('chord'); const d = make({ chord: chordOf('G7') }), now = () => strNow(d.el);
    d.press('.ds-both button', 'Triads'); const open = [0, 1, 2, 3, 4].map(b => { pickBox(b); d.draw(); return !strOff(d.el, '3–1'); }); expect(open).toContain(false); expect(open).toContain(true);
    const [no, yes] = [open.indexOf(false), open.indexOf(true)]; pickBox(yes); d.draw(); strSet(d.el, '3–1'); d.press('.ds-both button', 'Full'); pickBox(no); d.draw(); pickBox(yes); d.draw(); d.press('.ds-both button', 'Triads'); expect(now()).toBe('3–1');
    d.press('.ds-both button', 'Full'); pickBox(0); showOnNeck('scale');
  });
  it('a control stands with what it is for: the fingers with the chord, never with a scale; what both chords share over their names, what is one’s own under them', () => {
    pickBox(0); showOnNeck('scale'); const d = make({ chord: chordOf('F'), pair: pairOf(0), bass() {} }), has = (t: string) => [...d.el.querySelectorAll('button')].some(b => b.textContent === t);
    expect(has('Fingers')).toBe(false); showOnNeck('chord'); d.draw(); expect(has('Fingers')).toBe(true);
    const before = (a: string, b: string) => !!(d.el.querySelector(a)!.compareDocumentPosition(d.el.querySelector(b)!) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(before('.ds-both .seg', '.ds-subject .pc')).toBe(true); expect(before('.ds-subject .pc', '.dbass')).toBe(true); expect(before('.ds-subject .pc', '[aria-label="Shape"]')).toBe(true);
    d.press('.ds-both button', 'Triads'); expect(before('.ds-subject .pc', '[aria-label="Strings"]')).toBe(true); d.press('.ds-both button', 'Full'); showOnNeck('scale');
  });  it('F298: from one chord of a song to another, each stands in the shape the song has it in, a chord with no plain name too, wherever the neck was; what the user turns to or puts on by hand after that stands', () => {
    const X = null, shapes: [string, (number | null)[], string, (number | null)[]][] = [['Cadd9', [X, 3, 2, 0, 3, 3], 'D F# G E A', [X, 5, 4, 0, 5, 5]], ['G', [3, 5, 5, 4, 3, 3], 'Em', [X, 7, 9, 9, 8, 7]], ['Am', [X, 0, 2, 2, 1, 0], 'G', [3, 2, 0, 0, 3, 3]], ['C', [X, 15, 14, 12, 13, 12], 'F', [1, 3, 3, 2, 1, 1]], ['C', [X, 3, 2, 0, 1, 0], 'F', [X, X, X, 10, 10, 8]]];
    const text = (g: (number | null)[]) => { const t = g.map(f => (f === null ? 'x' : String(f))); return t.some(x => x.length > 1) ? t.join('-') : t.join(''); };
    for (const [m, g, n, h] of shapes) for (const b of [0, 3]) for (const trans of [false, true]) {
      const w = `${m} → ${n}, box ${b}`, main = chordOf(m)!, other = chordOf(n)!, pr = (on: number): In['pair'] => ({ items: [{ name: main.name, role: 'sel' }, { name: other.name, role: 'other' }], on, arrow: true, pick() {} });
      make({ home: { name: 'D', minor: false } }); pickBox(b); showOnNeck('chord'); askShape(main, [...g]); askOther(main, other, null); askOther(main, other, [...h]);
      const d = make({ chord: main, pair: pr(0) }); d.draw(); const both = [...d.el.querySelectorAll('.ds-both button')].find(x => x.textContent === 'Transition') as HTMLButtonElement, is = () => [shapeDrawn(main), shapeDrawn(other)].map(x => x && text(x)); if (trans) both.click(); d.draw();
      expect(is(), w).toEqual([text(g), text(h)]); d.draw({ chord: other, pair: pr(1) }); expect(is(), `${w}, the second`).toEqual([text(g), text(h)]); d.draw({ chord: main, pair: pr(0) }); expect(is(), `${w}, the first again`).toEqual([text(g), text(h)]);
      if (trans) ([...d.el.querySelectorAll('.ds-both button')].find(x => x.textContent === 'Transition') as HTMLButtonElement).click();
    }
    // (by hand: it stands, though the song has another)
    const c = chordOf('C')!, f = chordOf('F')!, pr: In['pair'] = { items: [{ name: 'C', role: 'sel' }, { name: 'F', role: 'other' }], on: 0, arrow: true, pick() {} };
    askShape(c, [X, 3, 2, 0, 1, 0]); askOther(c, f, [1, 3, 3, 2, 1, 1]); const d = make({ chord: c, pair: pr }); d.draw(); askOther(c, f, [X, 8, 10, 10, 10, 8], true); askOther(c, f, [1, 3, 3, 2, 1, 1]); d.draw(); expect(text(shapeDrawn(f)!)).toBe('x-8-10-10-10-8');
    askShape(c, null); askOther(c, chordOf('Dm7')!, null); pickBox(0); showOnNeck('scale');
  });
  it('F188: both chords at once: each in the shape it has alone, an arrow for each finger that moves, clear of the notes; triads each on its own three strings', async () => {
    const both = (el: HTMLElement) => [...el.querySelectorAll('.ds-both button')].find(b => b.textContent === 'Transition') as HTMLButtonElement; let arrows = 0, held = 0, fingered = 0, near = 99;
    for (const [from, to] of [['E7', 'Am'], ['G', 'C'], ['Dm7', 'G7'], ['F', 'C/E'], ['C', 'G7'], ['G7', 'C'], ['C', 'Am']]) for (let b = 0; b < 5; b++) {
      await new Promise(r => setTimeout(r, 20));      // (what each drawing left for the next frame is let go)
      make({ home: { name: 'D', minor: false } });    // (another key: where the last pair stood is forgotten, F192)
      pickBox(b); showOnNeck('chord'); const w = `${from} → ${to}, box ${b}`, pr = (on: number): In['pair'] => ({ items: [{ name: from, role: 'sel' }, { name: to, role: 'other' }], on, arrow: true, pick() {} });
      const d = make({ chord: chordOf(from), pair: pr(0) }), alone = [d.words().split(',')[0]]; d.draw({ chord: chordOf(to), pair: pr(1) }); alone.push(d.words().split(',')[0]);
      for (const on of [0, 1]) { d.draw({ chord: chordOf(on ? to : from), pair: pr(on) }); both(d.el).click();
        const said = d.shapes().match(/^\S+ ([\dx-]+) → \S+ ([\dx-]+)$/); if (!said) { expect(d.words(), w).toMatch(/No shape of/); both(d.el).click(); continue; }
        const read = (t: string) => (t.includes('-') ? t.split('-') : [...t]).map(f => (f === 'x' ? null : Number(f))), [p, q] = [read(said[1]), read(said[2])], ms = stringMoves(p, q);
        if (alone.every(g => Math.min(...read(g).map(f => f ?? 99)) < 12)) expect([said[1], said[2]], w).toEqual(alone);
        const hand = fingerMoves(p, q); if (!hand) { expect(d.el.querySelector('.tr-arrow, .tr-finger'), w).toBe(null); expect(d.words(), w).toContain('No fingering'); }
        const n = (c: string) => d.el.querySelectorAll(`.sc-note.${c}`).length; expect(n('held'), w).toBe(ms.filter(m => m.from === m.to).length); expect(n('from') + n('held'), w).toBe(p.filter(f => f !== null).length); expect(n('to') + n('held'), w).toBe(q.filter(f => f !== null).length);
        // (F201: every finger once, on its arrow or by its note, clear of the notes)
        const no = (q: string) => [...d.el.querySelectorAll(`${q} .fd-finger-n`)].map(e => Number(e.textContent)).sort(), num = (e: Element, a: string) => Number(e.getAttribute(a));
        expect(no('.tr-arrow'), w).toEqual((hand ?? []).filter(m => m.how === 'slide' || m.how === 'jump').map(m => m.k)); expect(no('.tr-finger'), w).toEqual((hand ?? []).filter(m => m.how !== 'slide' && m.how !== 'jump').map(m => m.k)); fingered += no('.fd').length;
        for (const b of d.el.querySelectorAll('.tr-arrow .fd-finger')) for (const o of d.el.querySelectorAll('.tr-dot')) expect(Math.hypot(num(b, 'cx') - num(o, 'cx'), num(b, 'cy') - num(o, 'cy')), w).toBeGreaterThanOrEqual(num(o, 'r') + 3);
        // (F207: no number on another, and no home star on a number or its arrow)
        { const at = [...d.el.querySelectorAll('.tr-arrow .fd-finger, .tr-finger .fd-finger')].map(e => [num(e, 'cx'), num(e, 'cy')]); at.forEach((a, i) => at.slice(i + 1).forEach(b => expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${w}: numbers`).toBeGreaterThan(12)));
          const stars = [...d.el.querySelectorAll('.home-star')].filter(e => !e.closest('.sw')).map(e => { const v = e.getAttribute('d')!.match(/-?[\d.]+/g)!.map(Number), xs = v.filter((_, i) => !(i % 2)), ys = v.filter((_, i) => i % 2); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; });
          for (const s of stars) for (const a of at) near = Math.min(near, Math.hypot(a[0] - s[0], a[1] - s[1])); }
        { const f = [...d.el.querySelectorAll<HTMLButtonElement>('.ds-both button')].find(b => b.textContent === 'Fingers')!; expect(f.getAttribute('aria-disabled'), w).toBe('true'); }
        arrows += d.el.querySelectorAll('.tr-arrow').length; held += n('held'); both(d.el).click(); expect(d.el.querySelector('.tr'), w).toBe(null); }
      d.draw({ chord: chordOf(from), pair: pr(0) }); d.press('.ds-both button', 'Triads'); both(d.el).click();
      const on3: Record<string, string> = { '6–4': '456', '5–3': '345', '4–2': '234', '3–1': '123' };
      for (const [set, its] of [['6–4', '6–4'], ['5–3', '3–1'], ['4–2', '4–2'], ['3–1', '6–4']]) { d.draw({ chord: chordOf(to), pair: pr(1) }); strSet(d.el, its); d.draw({ chord: chordOf(from), pair: pr(0) }); strSet(d.el, set); const sides = (c: string) => [...d.el.querySelectorAll(`.sc-note.${c} title, .sc-note.held title`)].map(e => Number(e.textContent!.match(/string (\d)/)![1])).sort().join('');
        expect([sides('from'), sides('to')], `${w}, ${set} → ${its}`).toEqual([on3[set], on3[its]]); }
      d.press('.boxlab.all'); expect(both(d.el).getAttribute('aria-pressed')).toBe('false'); d.press('.boxlab:not(.all)'); d.press('.ds-both button', 'Full');
    }
    expect(near, 'a star on a number').toBeGreaterThan(9); expect(fingered).toBeGreaterThan(40); expect(arrows).toBeGreaterThan(50); expect(held).toBeGreaterThan(10); expect(both(make({ chord: chordOf('C') }).el)).toBe(undefined); pickBox(0); showOnNeck('scale');
  });
});
