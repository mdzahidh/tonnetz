// The book (F30, F31): the chapters parse, every directive is one the app can build, and the figures' numbers (the
// string's modes, the pluck strengths, the light touch, the nodes in frets) agree with the chapters' own tables.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHAPTERS, FIGURES, LISTENS, allBlocks, chapter, parseChapter, storyOf, type Block } from '../src/book/book';
import { BRIDGE, DUR, F1, N, NOTE, SCALE_MM, TAU, cents, fretMm, fretsAt, nodeName, pluck, snapTouch, sounding, strengths, survives } from '../src/book/modes';
import { sectionsOf } from '../src/book/sections';
import { envelope, length, program, stepAt } from '../src/book/listen';
import { ARTICLES, DRAFTS } from '../src/view/kbData';
import '../src/view/kbBodies';

const flat = allBlocks;
/** the directives' blocks (a Show me in Try it included) */
const directives = (bs: Block[]) => flat(bs).flatMap(b => (b.kind === 'figure' || b.kind === 'listen' || b.kind === 'show' ? [b] : b.kind === 'try' ? b.items.flatMap(i => (i.show ? [i.show] : [])) : []));
const ch1 = chapter('ch01')!;
const text = readFileSync('src/book/ch01-one-string.md', 'utf8');
/** a Markdown table in the chapter, found by its header's first cells */
const table = (head: RegExp) => {
  const lines = text.split('\n'), i = lines.findIndex(l => head.test(l));
  expect(i, String(head)).toBeGreaterThan(-1);
  const rows: string[][] = [];
  for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j++) rows.push(lines[j].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  return rows;
};
const num = (s: string) => +s.replace('−', '-').replace(/[^\d.+-]/g, '');

describe('the book: chapters and directives', () => {
  it('every chapter parses, in order, with its question', () => {
    expect(CHAPTERS.length).toBeGreaterThan(0);
    for (const c of CHAPTERS) { expect(c.title.length, c.id).toBeGreaterThan(3); expect(c.question, c.id).toMatch(/\?$/); }
    expect(CHAPTERS.map(c => c.order)).toEqual([...CHAPTERS.map(c => c.order)].sort((a, b) => a - b));
  });
  it('F280: "chord family" is a section of Chapter 10 that a search finds, with the standard term and its three uses (KB-9)', () => {
    const s = sectionsOf(chapter('ch10')!).find(x => /chord family/i.test(x.title))!;
    expect(s?.id).toBe('chord-family'); for (const w of [/diatonic chords/, /By job/, /By type/]) expect(s.text).toMatch(w);
  });
  it('every directive in Chapter 1 is one the app builds', () => {
    const bs = flat(ch1.blocks);
    expect(bs.filter(b => b.kind === 'figure').map(b => b.kind === 'figure' && b.id).sort()).toEqual(['harmonic-rows', 'plate', 'spectrogram', 'string']);
    expect(bs.filter(b => b.kind === 'listen').map(b => b.kind === 'listen' && b.id).sort()).toEqual(['build-up', 'pluck-point', 'solo-3', 'touch-12']);
    for (const b of bs) if (b.kind === 'figure') expect(FIGURES as readonly string[]).toContain(b.id);
    for (const b of bs) if (b.kind === 'listen') expect(LISTENS as readonly string[]).toContain(b.id);
    expect(directives(ch1.blocks).filter(b => b.kind === 'show')).toContainEqual(expect.objectContaining({ key: 'A', chord: 'A', view: 'map' }));
    // the story's deeper parts are in the flow, marked: Intermediate sections and the math
    const marks = bs.flatMap(b => (b.kind === 'section' ? [b.mark] : []));
    expect(marks).toContain('intermediate'); expect(marks).toContain('math');
    // every directive line in the file was read as one (none left in the text), and every one has its caption
    expect(text.split('\n').filter(l => /^::\w/.test(l.trim())).length).toBe(directives(ch1.blocks).length);
    for (const b of directives(ch1.blocks)) expect(b.caption.length, JSON.stringify(b)).toBeGreaterThan(20);
    for (const b of bs) if (b.kind === 'md') { expect(b.text).not.toMatch(/^::/m); expect(b.text).not.toMatch(/<!--/); }
  });
  it('an unknown directive or section is an error (the format’s own cases: tests/bookFormat.test.ts)', () => {
    const doc = (body: string) => `---\nid: x\ntitle: A test\n---\n${body}\n`;
    expect(() => parseChapter(doc('::video string\n  > a caption'))).toThrow(/unknown directive/);
    expect(() => parseChapter(doc(':::aside More | Why?\ntext\n:::'))).toThrow(/unknown section/);
    expect(() => parseChapter(doc(':::advanced More | Why?\ntext'))).toThrow(/not closed/);
  });
  it('the chapter that absorbs an article is found from it; its next chapter is shown only if written', () => {
    // (a chapter may absorb an article still a draft: it returns once written, decision 13)
    for (const c of CHAPTERS) for (const a of c.absorbs) { expect(ARTICLES.has(a) || DRAFTS.includes(a), `${c.id} absorbs ${a}`).toBe(true); expect(storyOf(a)?.id).toBe(c.id); }
    expect(storyOf('harmonics')?.id).toBe('ch01');
    expect(ch1.next).toBe('ch02');
  });
});

describe('the book: the string’s numbers agree with Chapter 1', () => {
  it('a pluck at a point: strengths sin(nπp)/n², every even harmonic 0 at the middle', () => {
    for (const p of [0.13, 0.31, 0.5, 0.77]) {
      const a = pluck(p);
      a.forEach((x, i) => expect(x / a[0]).toBeCloseTo(Math.sin((i + 1) * Math.PI * p) / (i + 1) ** 2 / Math.sin(Math.PI * p), 12));
    }
    pluck(0.5).forEach((x, i) => { if ((i + 1) % 2 === 0) expect(Math.abs(x)).toBeLessThan(1e-12); else expect(Math.abs(x)).toBeGreaterThan(0); });
    // the sine series of the triangle sums back to the pull at the pluck point (with many modes)
    expect(pluck(0.3, 4000).reduce((y, a, i) => y + a * Math.sin((i + 1) * Math.PI * 0.3), 0)).toBeCloseTo(1, 3);
  });
  it('the strengths table in The math', () => {
    const rows = table(/^\| Pluck at \| 1 \| 2/);
    const p = (label: string) => label.includes('1/2') ? 0.5 : label.includes('1/4') ? 0.25 : BRIDGE;
    expect(rows.length).toBe(3);
    for (const r of rows) strengths(pluck(p(r[0]))).forEach((v, i) => expect(Math.abs(v - num(r[i + 1])), `${r[0]}, harmonic ${i + 1}`).toBeLessThan(0.0006));
    expect(BRIDGE).toBeCloseTo(0.039, 3);
  });
  it('the harmonics in cents and against their frets', () => {
    // the fret against the harmonic, in words (F37): "13.7¢ sharp" is the fret 13.7¢ above it, "2.0 flat" 2.0¢ below, "exact" 0
    const sharp = (s: string) => /sharp/.test(s) ? num(s) : /flat/.test(s) ? -num(s) : (expect(s).toBe('exact'), 0);
    // The math's cents, now in a sentence (F60): "1902.0¢ for harmonic 3, 2786.3¢ for 5 and 3368.8¢ for 7, against the nearest frets' 1900, 2800 and 3400"
    const said = [...text.matchAll(/([\d.]+)¢ for (?:harmonic )?(\d)/g)];
    expect(said.map(m => +m[2])).toEqual([3, 5, 7]);
    for (const m of said) expect(cents(+m[2])).toBeCloseTo(+m[1], 1);
    expect(text).toContain("against the nearest frets' 1900, 2800 and 3400");
    for (const [n, f] of [[3, 1900], [5, 2800], [7, 3400]]) expect(Math.round(cents(n) / 100) * 100).toBe(f);
    // the closer look's table: frequency, note, and the cents against the fret
    const rows = table(/^\| Harmonic \| The string swings in/);
    rows.forEach((r, i) => { const n = i + 1; expect(num(r[2])).toBe(n * F1); expect(r[3]).toContain(NOTE[i]);
      expect(sharp(r[5])).toBeCloseTo(Math.round(cents(n) / 100) * 100 - cents(n), 1); });
  });
  it('a light touch leaves only the harmonics with a node there', () => {
    const on = Array(N).fill(true), at = (q: number) => sounding(0.2 + 1e-3, on, q).map((a, i) => (a ? i + 1 : 0)).filter(Boolean);
    expect(at(1 / 2)).toEqual([2, 4, 6, 8]);
    expect(at(1 / 3)).toEqual([3, 6]);
    expect(at(1 / 4)).toEqual([4, 8]);
    expect(at(2 / 4)).toEqual([2, 4, 6, 8]);
    expect(survives(5, 0.2)).toBe(true); expect(survives(4, 0.2)).toBe(false); expect(survives(3, null)).toBe(true);
    expect(snapTouch(0.495)).toBe(0.5); expect(snapTouch(0.335)).toBeCloseTo(1 / 3, 12); expect(snapTouch(0.45)).toBe(0.45);
    expect(nodeName(snapTouch(0.502))).toBe('1/2'); expect(nodeName(2 / 6)).toBe('1/3'); expect(nodeName(0.45)).toBe('');
  });
  it('the nodes in frets, and on a 648 mm string, as the table in The math gives them', () => {
    const rows = table(/^\| Harmonic \| Node at \|/);
    expect(rows.length).toBe(9);
    for (const r of rows) {
      const [k, n] = r[1].split('/').map(Number), x = k / n;
      expect(Number.isInteger(+r[0]) && n === +r[0]).toBe(true);
      expect(fretsAt(x)).toBeCloseTo(num(r[2].split('=').pop()!), 2);
      const mm = r[3].match(/^([\d.]+) mm/)!; expect(SCALE_MM * x).toBeCloseTo(+mm[1], 1);
      // "0.5 mm past the 7th fret", "4.1 mm short of the 4th fret"
      const off = r[3].match(/([\d.]+) mm (past|short of) the (\d+)\w\w fret/);
      if (off) { const d = SCALE_MM * x - fretMm(+off[3]); expect(Math.abs(d)).toBeCloseTo(+off[1], 1); expect(d > 0).toBe(off[2] === 'past'); }
      if (/on the 12th fret/.test(r[3])) expect(SCALE_MM * x).toBeCloseTo(fretMm(12), 6);
      if (/between frets 2 and 3/.test(r[3])) { expect(fretsAt(x)).toBeGreaterThan(2); expect(fretsAt(x)).toBeLessThan(3); }
    }
    expect(fretMm(4)).toBeCloseTo(133.7, 1);
  });
});

describe('the book: what is heard is what is drawn', () => {
  it('the play buttons: the harmonics added one by one, the touch at the middle, harmonic 3 alone, two pluck points', () => {
    const live = (a: number[]) => a.map((x, i) => (x ? i + 1 : 0)).filter(Boolean);
    expect(program('build-up').map(s => live(s.amps))).toEqual(Array.from({ length: N }, (_, k) => Array.from({ length: k + 1 }, (_, i) => i + 1)));
    expect(program('touch-12').map(s => live(s.amps))).toEqual([[1, 2, 3, 4, 5, 6, 7, 8], [2, 4, 6, 8]]);
    expect(program('solo-3').map(s => live(s.amps))).toEqual([[3]]);
    expect(program('pluck-point').map(s => live(s.amps))).toEqual([[1, 3, 5, 7], [1, 2, 3, 4, 5, 6, 7, 8]]);
    // every note is over within 4 s; a glide (Chapter 2's two tones drawn apart) within 20 s
    for (const id of LISTENS) for (const s of program(id)) expect(s.dur, id).toBeLessThanOrEqual(s.voices?.some(v => v.to !== undefined) ? 20 : DUR);
  });
  it('every note starts softly, decays and is silent by its end', () => {
    for (const d of [1.1, 2.4, DUR]) {
      expect(envelope(0, d, TAU)).toBe(0); expect(envelope(d, d, TAU)).toBe(0); expect(envelope(d - 1e-4, d, TAU)).toBeLessThan(1e-3);
      expect(envelope(0.05, d, TAU)).toBeGreaterThan(envelope(0.5, d, TAU));
    }
    const s = program('touch-12'); expect(stepAt(s, 0.1)?.i).toBe(0); expect(stepAt(s, 3)?.i).toBe(1); expect(stepAt(s, length(s) + 0.01)).toBeNull();
  });
  it('the sound plays the harmonics drawn, at n × 110 Hz, at most −18 dBFS, and every note ends', async () => {
    const made: { f: number; start: number; stop: number }[] = [], gains: P[] = [];
    class P { value = 0; setValueCurveAtTime() {} setTargetAtTime() {} cancelScheduledValues() {} setValueAtTime() {} linearRampToValueAtTime() {} }
    class Node { connect() {} }
    class Gain extends Node { gain = new P(); }
    class Osc extends Node { frequency = new P(); type = ''; rec = { f: 0, start: 0, stop: 0 }; start(t: number) { this.rec.start = t; this.rec.f = this.frequency.value; made.push(this.rec); }
      stop(t: number) { this.rec.stop = t; } addEventListener() {} }
    class Ctx { currentTime = 0; sampleRate = 48000; state = 'running'; destination = new Node();
      createGain() { const g = new Gain(); gains.push(g.gain); return g; } createOscillator() { return new Osc(); }
      createDynamicsCompressor() { return Object.assign(new Node(), { threshold: new P(), knee: new P(), ratio: new P(), attack: new P(), release: new P() }); } resume() { return Promise.resolve(); } }
    (globalThis as unknown as { window: unknown }).window = { AudioContext: Ctx };
    const { play } = await import('../src/book/sound');
    const steps = program('touch-12'), h = play(steps);
    expect(h.sounding).toBe(true);
    expect(made.map(m => m.f)).toEqual([...[1, 2, 3, 4, 5, 6, 7, 8], ...[2, 4, 6, 8]].map(n => n * F1));
    for (const m of made) expect(m.stop - m.start).toBeLessThanOrEqual(DUR + 0.05);
    expect(made.at(-1)!.stop).toBeCloseTo(0.03 + length(steps) + 0.02, 6);
    // gains: the master (−18 dBFS), then per note its envelope and a share per harmonic: the shares sum to 1
    expect(gains[0].value).toBeCloseTo(10 ** (-18 / 20), 6);
    const shares = gains.slice(1).map(g => Math.abs(g.value)).filter(v => v > 0);
    expect(shares.slice(0, 8).reduce((x, y) => x + y, 0)).toBeCloseTo(1, 9);
    expect(shares.slice(8).reduce((x, y) => x + y, 0)).toBeCloseTo(1, 9);
  });
});
