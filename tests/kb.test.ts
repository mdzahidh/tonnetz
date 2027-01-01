import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { ARTICLES, DRAFTS, GROUPS } from '../src/view/kbData';
import '../src/view/kbBodies';

const ids = new Set(ARTICLES.keys());
describe('the knowledge base', () => {
  it('every article has a title, a one-line summary and a known group', () => {
    for (const a of ARTICLES.values()) {
      expect(a.title, a.id).not.toBe(a.id);
      expect(a.summary.length, a.id).toBeGreaterThan(10);
      expect(a.summary, a.id).not.toMatch(/\n/);
      expect(GROUPS, a.id).toContain(a.group);
    }
  });
  it('an author\'s note (<!-- … -->: sources, what is left to check, file paths) is never in an article a reader sees', () => {
    for (const [id, a] of ARTICLES) expect(a.body.includes('<!--') || /src\/|tests\/|verify:/.test(a.body), id).toBe(false);
  });
  it('every [[link]] and "see" names an article', () => {
    for (const a of ARTICLES.values()) {
      for (const m of a.body.matchAll(/\[\[([\w-]+)/g)) expect(ids, `${a.id} → ${m[1]}`).toContain(m[1]);
      for (const s of a.see) expect(ids, `${a.id} see ${s}`).toContain(s);
    }
  });
  it('every help card link and tip names an article, and no tip is said twice', () => {
    const g = readFileSync('src/view/guide.ts', 'utf8') + readFileSync('src/view/tips.ts', 'utf8');
    for (const m of g.matchAll(/\[\s*'(\w+)',\s*'[^']*',\s*'(?:key|blues)'\]|kb: '(\w+)'/g)) expect(ids, m[1] ?? m[2]).toContain(m[1] ?? m[2]);
    const texts = [...g.matchAll(/text: '([^']*)'/g)].map(m => m[1]);
    expect(texts.length).toBeGreaterThan(30);
    expect(new Set(texts).size).toBe(texts.length);
  });
  it('every ⓘ and linked term in the app has its article', () => {
    const src = ['info', 'infoFacts', 'panel', 'notePanel', 'keyBasics', 'bluesPanel', 'neckDock', 'main', 'guide', 'tips'].map(f => readFileSync(`src/view/${f}.ts`, 'utf8')).join('\n');
    const keys = new Set([...src.matchAll(/(?:info|term)\('(\w+)'/g), ...src.matchAll(/sec\(\s*(?:'[^']*'|`[^`]*`)\s*,\s*'(\w+)'/g)].map(m => m[1]));
    const entries = [...readFileSync('src/view/infoFacts.ts', 'utf8').matchAll(/^ {2}(\w+): [{n]/gm)].map(m => m[1]);
    expect(entries.length).toBeGreaterThan(30);           // the facts are read (they moved out of info.ts once)
    for (const k of [...keys, ...entries]) expect(ids, k).toContain(k);
  });
});

import { boxes, boxVoicings, shapeOf } from '../src/models/voicings';
import { TUNING } from '../src/models/pitch';
// RR1.5: every grip an article names (chord, frets, CAGED shape) is the app's, and the wrong phrases are gone.
// Frets low E first; the shape is read by the app's own shapeOf.
describe('the guitar facts in the articles agree with the voicing code', () => {
  const art = (id: string) => ARTICLES.get(id)!;
  const chart = (s: string) => (s.includes('-') ? s.split('-') : [...s]).map(c => (c === 'x' ? null : Number(c)));
  const pcs = (fr: (number | null)[]) => new Set(fr.flatMap((f, s) => (f === null ? [] : [(TUNING[s] + f) % 12])));
  // [article, chord's pitch classes (root first), frets as the article writes them, shape]
  const GRIPS: [string, number[], string, string][] = [
    ['keyNeck', [11, 2, 6], '799777', 'E'],                 // Bm, its Em shape (G major's C box)
    ['voicings', [7, 11, 2], '355433', 'E'],                // G, E shape (C major's A box)
    ['voicings', [7, 11, 2], 'x-10-12-12-12-10', 'A'],      // G, A shape (C major's D box)
    ['voicings', [0, 4, 7], 'x35553', 'A'],                 // C, the A-shape barre
  ];
  it('each grip named holds the chord’s notes, with the root in the bass, and is the shape the article says', () => {
    for (const [id, tones, frets, shape] of GRIPS) {
      expect(art(id).body, `${id}: ${frets}`).toContain(frets);
      const fr = chart(frets);
      expect([...pcs(fr)].sort(), frets).toEqual([...tones].sort());
      const low = fr.findIndex(f => f !== null);
      expect((TUNING[low] + fr[low]!) % 12, `${frets}: the bass`).toBe(tones[0]);
      expect(shapeOf({ frets: fr, midi: [], pos: 0, fingers: 0, barre: null }, tones[0]), frets).toBe(shape);
    }
  });
  it('the boxes they are placed in: Bm 799777 in G major’s C box, G 355433 in C major’s A box, x-10-12-12-12-10 in its D box', () => {
    const box = (tonic: number, minor: boolean, s: string) => boxes(tonic, minor).find(b => b.shape === s)!;
    const first = (tones: number[], b: ReturnType<typeof box>) => boxVoicings(tones, tones[0], [], b)[0].frets.map(f => f ?? 'x').join('-');
    expect(box(7, false, 'C')).toMatchObject({ lo: 7, hi: 10 });
    expect(first([11, 2, 6], box(7, false, 'C'))).toBe('7-9-9-7-7-7');
    expect(first([11, 2, 6], box(7, false, 'E'))).toBe('x-2-4-4-3-2');      // the A-shape Bm is in the E box
    expect(box(0, false, 'A')).toMatchObject({ lo: 2, hi: 6 });
    expect(first([7, 11, 2], box(0, false, 'A'))).toBe('3-5-5-4-3-3');
    expect(first([7, 11, 2], box(0, false, 'D'))).toBe('x-10-12-12-12-10');
  });
  it('the box frets `boxes` gives are the app’s: C major, A minor’s box 1, and which boxes span five frets', () => {
    const body = art('boxes').body, C = boxes(0, false);
    const line = body.match(/In C major: (.*)\./)![1];       // "the C box at frets 0–3, the A box 2–6, G 4–8, …" (decision 7: a place is a box)
    for (const b of C) expect(line, b.shape).toContain(b.shape === 'C' ? `C box at frets ${b.lo}–${b.hi}` : b.shape === 'A' ? `A box ${b.lo}–${b.hi}` : `${b.shape} ${b.lo}–${b.hi}`);
    const am1 = boxes(9, true).find(b => b.shape === 'E')!;
    expect(body).toContain(`box 1 is the E box, where Am takes its Em shape, at frets ${am1.lo}–${am1.hi}`);
    const wide = C.filter(b => b.hi - b.lo === 4).map(b => b.shape).sort().join('');
    expect(wide).toBe('ADG');
    expect(body).toContain('Three of the five boxes need a one-fret stretch for that and span five frets (in a major key, the A, G and D boxes)');
    // in every key, major or minor (a minor key names the same places by its own shapes: R7A1), three boxes stretch,
    // or two do and the third has become the open position, frets 0–4, where the open strings take the stretch
    for (let r = 0; r < 12; r++) for (const m of [false, true]) {
      const bs = boxes(r, m), stretch = bs.filter(b => b.lo > 0 && b.hi - b.lo === 4).length, open = bs.some(b => b.lo === 0 && b.hi === 4);
      expect(stretch === 3 || (stretch === 2 && open), `${r} ${m}`).toBe(true);
    }
  });
  it('the wrong phrases are gone', () => {
    const gone: [string, RegExp][] = [
      ['keyNeck', /Bm is the A-shape barre/], ['bends', /full bend aims at the fret above/], ['upperTriads', /Am over D gives Dm9/],
      ['voicings', /G in C major's A shape is the barre at fret 3/], ['boxes', /Most guitar methods/],
      ['majorPentatonic', /three frets lower is the F♯ minor pentatonic\./], ['blue3', /400¢, the 3rd fret/],
    ];
    for (const [id, re] of gone) expect(art(id).body + art(id).summary, id).not.toMatch(re);
    expect(readFileSync('src/view/neckDock.ts', 'utf8')).not.toMatch(/C box is the A-shape barre/);
    // an avoid note: the summary names its subject; on a dominant 7th the ♭9 and ♭13 are tensions, the 11 is avoided
    expect(art('avoidNote').summary).toMatch(/^An avoid note is/);
    expect(art('avoidNote').body).toMatch(/dominant 7th\*\* the ♭9 and ♭13 are tensions in common use, not avoid notes/);
    expect(art('avoidNote').body).toMatch(/Its avoid note is the 11/);
  });
});

import { chord, td, td12, vl } from '../src/core/cd';
import { homeMap } from '../src/view/homeMap';
import { pcOf } from '../src/models/note';
import { stepInterval } from '../src/view/theory';
// RR1.6 (requirement KB-3): every number an article prints that the app can compute agrees with it, to the precision
// printed. Nothing is typed from memory: the ratios by 1200·log₂(p/q), the TD and VL figures by the core.
describe('every number in an article that the app can compute agrees with it', () => {
  const close = (printed: string, value: number) => Math.abs(value - Number(printed)) <= 0.5 * 10 ** -((printed.split('.')[1] ?? '').length) + 1e-9;
  const all = [...ARTICLES.values()].map(a => ({ id: a.id, text: `${a.summary}\n${a.body}` }));
  it('a ratio written with its size in cents (7/6 = 267¢, 45/32 (590¢, 81/80, 21.5¢) is that size', () => {
    let n = 0;
    for (const { id, text } of all) for (const m of text.matchAll(/(\d+)\/(\d+)\s*(?:=\s*|\(|,\s*)(\d+(?:\.\d+)?)¢(?!\s*(?:under|over|above|below|sharp|flat))/g)) {
      n++;
      expect(close(m[3], 1200 * Math.log2(+m[1] / +m[2])), `${id}: ${m[0]}`).toBe(true);
    }
    expect(n).toBeGreaterThan(20);
  });
  it('a log₂ written out is that log', () => {
    for (const { id, text } of all) for (const m of text.matchAll(/(?<!\+ )log₂(\d+) = (\d+\.\d+)(?! \+)/g))
      expect(close(m[2], Math.log2(+m[1])), `${id}: ${m[0]}`).toBe(true);
  });
  const triad = (s: string) => chord(pcOf(s.replace(/m$/, '')), s.endsWith('m') ? 'm' : '');
  it('a move quoted with its VL and TD has the core’s numbers (TD₁₂ the 12-TET value, TD the pure one)', () => {
    let n = 0;
    for (const { id, text } of all) for (const m of text.matchAll(/([A-G][♯♭]?m?) → ([A-G][♯♭]?m?) is VL (\d+)(?: but| and) TD(₁₂)? (\d+\.\d+)/g)) {
      n++;
      const X = triad(m[1]), Y = triad(m[2]);
      expect(vl(X, Y).total, `${id}: ${m[0]}`).toBe(+m[3]);
      expect(close(m[5], m[4] ? td12(X, Y).total : td(X, Y).total), `${id}: ${m[0]}`).toBe(true);
    }
    expect(n).toBeGreaterThanOrEqual(2);
  });
  it('the TD article’s worked example: C → G is 4.75 pure, 4.77 in 12-TET, and 7.08 on VL’s pairing', () => {
    const body = ARTICLES.get('td')!.body, C = chord(0, ''), G = chord(7, '');
    expect(body).toContain(`= ${td(C, G).total.toFixed(2)}.`);
    expect(body).toContain(`it is ${td12(C, G).total.toFixed(2)}, against ${td(C, G).total.toFixed(2)} pure`);
    expect(td(C, G).held).toBe(1);                                    // the pairing the app keeps holds G
    expect(body).toContain(`= ${(Math.log2(15) + Math.log2(9)).toFixed(2)}.`);
    expect(vl(C, G).moves.map(x => `${x.from}→${x.to}`).sort()).toEqual(['C→B', 'E→D']);
    expect(body).not.toMatch(/pair the voices as for VL/);
  });
  it('F50: the main screen names one tonal distance, TD₁₂; pure TD is the book’s alone', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    for (const f of readdirSync('snapshots').filter(f => f.endsWith('.txt'))) {
      const bare = readFileSync(`snapshots/${f}`, 'utf8').split('\n').filter(l => /\bTD(?!₁₂)/.test(l));
      expect(bare, f).toEqual([]);
    }
    expect(ARTICLES.get('td')!.title).toBe('Tonal distance on the frets (TD₁₂)');
  });
  it('RR4.1, RR4.6 (S2, RRA1, RRA5, RRA6): the article defines TD as the app’s own, the screen names its figure TD₁₂, and the two are told apart with numbers', async () => {
    const { TD_IS, TD_DEF } = await import('../src/view/theory');
    const body = ARTICLES.get('td')!.body, odd = (p: number, q: number) => { while (p % 2 === 0) p /= 2; while (q % 2 === 0) q /= 2; return Math.max(p, q); };
    expect(TD_DEF).toBe("TD is this app's own measure. For two notes it is log₂ of the interval's odd limit, a notion from Harry Partch; for two chords it adds that up over the voices. It is a model, not a standard unit.");
    expect(body.startsWith(TD_DEF)).toBe(true);
    // decision 17: the screen's sentence names TD₁₂, calls it the app's own, and carries no log, odd limit or Partch
    expect(TD_IS).toMatch(/^TD₁₂ is tonal distance on the frets: this app's own measure/);
    expect(TD_IS).not.toMatch(/log|odd limit|Partch/);
    expect(ARTICLES.get('readingMap')!.body).not.toMatch(/log₂ of the interval|Partch/);
    // the example where the two part, from the core: C → E is 6.97 pure and 4.74 on the frets
    const C = chord(0, ''), E = chord(4, '');
    expect(body).toContain(`C → E is TD ${td(C, E).total.toFixed(2)} but TD₁₂ ${td12(C, E).total.toFixed(2)}`);
    expect(body).toContain(`log₂25 = ${Math.log2(25).toFixed(2)}`);
    expect(body).toContain(`(${(td12(C, E).total / 2).toFixed(2)})`);            // each of its two moves, 4 and 8 frets, costs the same
    expect(body).toContain(`C → G: ${td(C, chord(7, '')).total.toFixed(2)} pure, ${td12(C, chord(7, '')).total.toFixed(2)} on the frets`);
    // no view prints a figure under the bare name: `TD ${…}` and "TD is ${…}" are TD₁₂'s
    for (const f of ['chordPanel', 'transitions', 'infoFacts', 'main', 'mapView', 'notePanel', 'bluesPanel'])
      expect(readFileSync(`src/view/${f}.ts`, 'utf8'), f).not.toMatch(/\bTD(?!₁₂)[ a-z]{0,6}\$\{/);
    expect(body).toMatch(/Harry Partch \(\*Genesis of a Music\*, 1949\)/);
    expect(body).not.toMatch(/Partch's measure/);
    for (const [p, q] of [[3, 2], [5, 4], [6, 5], [16, 15]]) expect(body).toContain(`log₂${odd(p, q)} = ${Math.log2(odd(p, q)).toFixed(2)}`);
    expect(body).toMatch(/not voice-leading distance .*not a count of P, L, R steps, and not a measure of what listeners report/);
    for (const a of ARTICLES.values()) expect(a.body, a.id).not.toMatch(/\bby ear\b|\bto the ear\b|\bfor the ear\b|what the ear hears|sounds like a gentle shift|another world/i);
  });
  it('RR4.2 (S1, B9, KB-harmonic7, KB-bluesScale): the harmonic-series account is one explanation, and a 7th harmonic shares a fret, not a pitch', () => {
    const c = (r: number) => 1200 * Math.log2(r), h7 = c(7 / 4);
    const D1 = 'One explanation: a dominant 7th is close to harmonics 4 : 5 : 6 : 7 of its root, which is why it can sound settled.';
    const D2 = `The fretted ♭7 is ${(1000 - h7).toFixed(0)}¢ above harmonic 7.`, D3 = 'Singers, slides and bends can reach the lower pitch.';
    for (const id of ['harmonic7', 'fundamentals']) for (const d of [D1, D2, D3]) expect(ARTICLES.get(id)!.body, id).toContain(d);
    expect(ARTICLES.get('bluesScale')!.body).toContain(D1);
    // of the Gs beside A on the map, 16/9 (two 4ths up) and 9/5 (a major 3rd and two minor 3rds up) are sharp of 7/4
    expect(ARTICLES.get('harmonic7')!.body).toContain(`16/9 and 9/5 are ${(c(16 / 9) - h7).toFixed(0)}¢ and ${(c(9 / 5) - h7).toFixed(0)}¢ above 7/4`);
    // E's 7th harmonic measured from A: 3/2 · 7/4 = 21/8, down an octave 21/16; the root D is 4/3
    expect(ARTICLES.get('bluesScale')!.body).toContain(`the 7th harmonic of E is 21/16 (${c(21 / 16).toFixed(0)}¢) and the root D is 4/3 (${c(4 / 3).toFixed(0)}¢)`);
    for (const id of ['bluesScale', 'pentatonic']) expect(ARTICLES.get(id)!.body, id).toMatch(/share a fret, not a pitch/);
    // RR4.7 (RRB2, RRB7, RRB8, RRB10): the pentatonic's extra notes are the chords' ♭7s (a fact), the harmonic reading
    // the one explanation; the right G; the 6 → 7/4 bend is 69¢; no unhedged "the dominant 7th the blues lives on"
    for (const id of ['bluesScale', 'pentatonic']) { expect(ARTICLES.get(id)!.body, id).toMatch(/♭7s of their chords/); expect(ARTICLES.get(id)!.body, id).not.toMatch(/frets of their 7th harmonics/); }
    expect(ARTICLES.get('harmonic7')!.body).toMatch(/16\/9 = 996\.1¢, two 4ths up: the G two steps left of A, on the row of the three roots/);
    expect(ARTICLES.get('harmonic7')!.body).toMatch(/9\/5 = 1017\.6¢[^\n]*the ringed G on the row below/);
    expect(ARTICLES.get('bends')!.body).toContain(`about two thirds of a half step (${(h7 - 900).toFixed(0)}¢)`);
    expect(ARTICLES.get('harmonics')!.body).toMatch(/you are close to a dominant 7th, 31¢ low on its 7th: one explanation/);
    for (const a of ARTICLES.values()) {
      expect(a.body, a.id).not.toMatch(/the true ♭7|true 7\/4|exactly the three (fundamentals|bass notes)[^.]*7th harmonics|Every grid G/);
      expect(a.body, a.id).not.toMatch(/area runs from about \d+¢ to \d+¢/);   // a blue note has no ratio for an edge
    }
  });
  it('RR4.11 (RRA9, RRA14): a smooth move is "one or two notes", as the core counts it; the primary triads are named', () => {
    // from C, of the triads within VL 2, some move two voices a half step each (Fm: E → F, G → A♭): not "one finger"
    const C = chord(0, ''), near = [...Array(12).keys()].flatMap(r => [chord(r, ''), chord(r, 'm')]).filter(Y => { const v = vl(C, Y).total; return v > 0 && v <= 2; });
    expect(near.some(Y => vl(C, Y).moves.filter(m => m.from !== m.to).length === 2)).toBe(true);
    expect(ARTICLES.get('vl')!.body).toContain('one or two notes move, a half step or a whole step in all, and the rest are held');
    expect(ARTICLES.get('vl')!.body).not.toMatch(/one finger slides/);
    expect(ARTICLES.get('keyFundamentals')!.body).toMatch(/primary triads, its subdominant, tonic and dominant/);
  });
  it('RR4.5 (RRB1): a harmonic given with its distance from the fret is on that side, by that much, in every article', () => {
    // "harmonic 5, 14¢ under": 1200·log₂5 = 386.3¢ above an octave of the root, 13.7¢ under the 400¢ fret
    const re = /harmonic (\d+),? (\d+)¢ (under|over|above|below)/g;
    let seen = 0;
    for (const a of ARTICLES.values()) for (const m of a.body.matchAll(re)) {
      const cents = (1200 * Math.log2(Number(m[1]))) % 1200, off = cents - 100 * Math.round(cents / 100);
      expect(Math.round(Math.abs(off)), `${a.id}: ${m[0]}`).toBe(Number(m[2]));
      expect(off > 0 ? ['over', 'above'] : ['under', 'below'], `${a.id}: ${m[0]}`).toContain(m[3]);
      seen++;
    }
    expect(seen).toBeGreaterThanOrEqual(2);
    // the chord's 3rd is harmonic 5 and its 5th harmonic 3: a sentence about "harmonics" never says "the 3rd 14¢"
    for (const a of ARTICLES.values()) expect(a.body, a.id).not.toMatch(/harmonics[^.]*\((the )?3rd \d+¢/);
    expect(ARTICLES.get('bends')!.body).toContain('the 3rd, harmonic 5, 14¢ under; the 5th, harmonic 3, 2¢ over');
  });
  it('the tritone band the map draws, and the Pythagorean comma', () => {
    const ch = homeMap(0, '').tritone.chain, band = stepInterval(ch[0], ch[ch.length - 1]);
    expect(ARTICLES.get('tritone')!.body).toContain(`${band.ratio.join('/')} (${band.cents.toFixed(0)}¢)`);
    expect(ARTICLES.get('circle')!.body).toContain(`(3¹²/2¹⁹, ${(1200 * Math.log2(3 ** 12 / 2 ** 19)).toFixed(1)}¢)`);
    expect(ARTICLES.get('circle')!.body).toMatch(/overshoot seven octaves/);
  });
  it('the wrong statements are gone (fit’s rule, the torus, the first overtone)', () => {
    expect(ARTICLES.get('fit')!.body).not.toMatch(/when q is a power of 2/);
    expect(ARTICLES.get('fit')!.body).toMatch(/harmonic 1, 3, 5, 7 or 9 of the chord’s root/);
    expect(ARTICLES.get('fit')!.body).toMatch(/✓[\s\S]*~[\s\S]*X/);
    expect(ARTICLES.get('readingMap')!.body).not.toMatch(/fretboard's own shape|far for the ear|frets your fingers move/);
    expect(ARTICLES.get('harmonics')!.body).not.toMatch(/\(or overtones/);
    expect(ARTICLES.get('harmonics')!.body).toMatch(/first overtone is harmonic 2/);
    // the syntonic comma is 21.5¢ wherever it is given (1200·log₂(81/80) = 21.51), never 22¢
    for (const { id, text } of all) expect(text, id).not.toMatch(/\b22¢/);
  });
});

// RR1.7 (KB-summaries, H6): an article's summary is the tooltip of its ⓘ, read on its own: one sentence that names its
// subject. Each ⓘ opens the article about the thing it sits beside; where none fits, it has no article (no "More").
describe('summaries name their subject, and each ⓘ opens its own article', () => {
  const SUBJECT: Record<string, RegExp> = {
    avoidNote: /avoid note/, bends: /bends/, blue3: /blue third/, bluesBasics: /blues basics/, bluesChords: /chords in the blues/,
    bluesGreats: /greats/, bluesLeads: /blues leads/, bluesMoves: /moves between the blues/, bluesScale: /blues scale/,
    bluesSubs: /substitutes in the blues/, boxes: /five boxes/, cents: /cents/, cadence: /cadence/, changeKey: /another key/, chordScale: /chord's scale/, progressions: /progression/, chordText: /writing a chord/,
    chromatic: /chromatic moves/, circle: /circle of fifths/, closeTriads: /triads on the neck/, color: /color code/, comma: /comma/,
    fit: /fits/, function: /function/, fundamentals: /three roots/, halfSteps: /half-step moves/, harmonic7: /7th harmonic/, fiveLimit: /5-limit lattice/, intervalInversion: /inversion of an interval/, measures: /the two rulers/,
    harmonics: /harmonics/, harmonicsChords: /harmonics and chords/, intervals: /degrees and intervals/, into: /lead into a chord/,
    intervalTable: /every fret from a root to its octave/, inversion: /inversion/, keyBasics: /key basics/, keyChords: /chords between/, keyFundamentals: /three roots/, keyNeck: /neck/,
    keyRelative: /relative minor/, keyScale: /seven notes of a major key/, keyTriads: /major triad/, keys: /keys that contain a chord/,
    kingdoms: /relative minor/, majorPentatonic: /major pentatonic/, modes: /mode/, moves: /p, r and l/, pentatonic: /minor pentatonic/,
    readingMap: /reading the map/, readings: /readings/, scale: /scale boundary/, scaleBuilt: /how a scale is built/,
    sub: /tritone substitution/, td: /tonal distance/, tensions: /tensions/, toAny: /lead to a chord whatever the home key/,
    tritone: /tritone/, tuning: /just intonation/, twelveBar: /12-bar blues/, upperTriads: /upper triads/, v7: /dominant 7th/,
    vl: /voice-leading distance/, voicings: /chord shapes/, distances: /^distances/,
  };
  it('F81: VL is the usual measure of voice leading, never called the app’s own; TD₁₂ is', () => {
    const files = [...readdirSync('src/book').filter(n => n.endsWith('.md')).map(n => 'src/book/' + n), ...readdirSync('src/kb').filter(n => n.endsWith('.md')).map(n => 'src/kb/' + n), 'src/book/figures/twoRulers.ts', 'src/book/contents.ts'];
    const bad = files.flatMap(p => readFileSync(p, 'utf8').split('\n').filter(l => /VL[^.|]{0,40}(this app['’]s own|the app['’]s own)|(app['’]s own|its own) count|Both (rulers|are) (are )?this app['’]s own|The app['’]s own measures|app['’]s measures/i.test(l)).map(l => `${p}: ${l.slice(0, 90)}`));
    expect(bad).toEqual([]);
    expect(ARTICLES.get('td')!.body).toContain("TD is this app's own measure");
  });
  it('every summary is one sentence that names its subject', () => {
    for (const a of ARTICLES.values()) {
      expect(SUBJECT[a.id], `${a.id}: no subject listed for this article`).toBeDefined();
      expect(a.summary.toLowerCase(), a.id).toMatch(SUBJECT[a.id]);
      expect(a.summary, a.id).toMatch(/\.$/);
      expect(a.summary.replace(/B\.B\. /g, '').slice(0, -1), `${a.id}: more than one sentence`).not.toMatch(/[.!?]\s+[A-Z]/);
    }
    expect(ARTICLES.get('pentatonic')!.summary).toBe('The minor pentatonic is 1 ♭3 4 5 ♭7: five notes of the minor scale.');
  });
  it('each section’s ⓘ opens the article about that section', () => {
    const src = ['chordPanel', 'panel', 'bluesPanel', 'keyBasics'].map(f => readFileSync(`src/view/${f}.ts`, 'utf8')).join('\n');
    const pairs = new Map([...src.matchAll(/(?:section|sec)\(\s*(['`])([^'`]*)\1\s*,\s*'(\w+)'|H\('h3', \{[^}]*\}, (['`])([^'`]*)\4, info\('(\w+)'\)/g)]
      .map(m => [m[2] ?? m[5], m[3] ?? m[6]]));
    const EXPECT: Record<string, string> = {
      'Where it goes': 'function', 'What leads here': 'into', 'Chromatic moves': 'chromatic', 'Stands in for': 'function',
      'Color it': 'tensions', Cadences: 'cadence', 'Keys with this chord': 'keys', 'The 12-bar form': 'twelveBar',
      'Out of ${c.name}': 'bluesMoves', 'Into ${c.name}': 'bluesMoves', 'Substitutes into ${c.name}': 'bluesSubs',
      'Three roots (I, IV, V)': 'fundamentals', 'Their 7th chords': 'harmonic7', 'The ${st.root} minor pentatonic': 'pentatonic',
      'The ${st.root} major pentatonic': 'majorPentatonic', 'The lead over ${c.name}': 'fit', 'Bends and slides, most played first': 'bends',
      '${N} over the three chords': 'fit', 'Its notes in the lead': 'pentatonic', '1 · Three roots (I, IV, V)': 'keyFundamentals',
      '2 · The scale': 'keyTriads', '3 · The seven notes': 'keyScale', '4 · The chords between': 'keyChords',
    };
    for (const [heading, id] of pairs) expect(id, heading).toBe(EXPECT[heading]);
    expect(pairs.size).toBeGreaterThanOrEqual(Object.keys(EXPECT).length);
    // "Where it pulls" (where a chord goes, read from its root) has no article: toAny is the other direction
    expect(src).toMatch(/'Where it can resolve', info\(RESOLVES\)\)/);
    expect(src).not.toMatch(/'Where it pulls', info\('/);
  });
});

// RR1.10 (KB-drafts, decision 13): a draft is not listed, not linked from a help card, a tip, an ⓘ or another article
// at any level, and not opened by its address: the app's article map holds the finished ones only.
describe('draft articles are hidden', () => {
  it('no draft is in the article map, so none is listed, searched or opened by its address', () => {
    expect(DRAFTS.sort()).toEqual(['bluesGreats', 'bluesLeads', 'harmonicsChords', 'kingdoms', 'scaleBuilt']);
    for (const d of DRAFTS) expect(ARTICLES.has(d), d).toBe(false);
    expect([...ARTICLES.values()].some(a => a.draft)).toBe(false);
  });
  it('no help card, tip, ⓘ, see-also or [[link]] names a draft', () => {
    const src = ['guide', 'tips', 'info', 'infoFacts', 'panel', 'chordPanel', 'notePanel', 'keyBasics', 'bluesPanel', 'neckDock', 'main']
      .map(f => readFileSync(`src/view/${f}.ts`, 'utf8').replace(/\/\/.*$/gm, '')).join('\n');
    for (const d of DRAFTS) expect(src, d).not.toMatch(new RegExp(`'${d}'`));
    for (const a of ARTICLES.values()) for (const d of DRAFTS) {
      expect(a.see, `${a.id} see ${d}`).not.toContain(d);
      expect(a.body, `${a.id} links ${d}`).not.toMatch(new RegExp(`\\[\\[${d}\\b`));
    }
  });
});

describe('N6: one name for the scale, "natural minor"', () => {
  it('no app text or article says "plain minor"', async () => {
    const { readdirSync } = await import('node:fs');
    const view = ['src/view', 'src/models'].flatMap(d => readdirSync(d).map(f => `${d}/${f}`)).filter(f => f.endsWith('.ts')).map(f => readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '')).join('\n');
    expect(view).not.toMatch(/plain minor/i);
    for (const a of ARTICLES.values()) expect(a.body, a.id).not.toMatch(/plain minor/i);
  });
});

describe('KB-low: one count in the articles too (decision 26)', () => {
  it('no article writes a scale degree with a caret (7̂, 4̂)', () => {
    for (const a of ARTICLES.values()) expect(a.body, a.id).not.toMatch(/̂/);
  });
});

// RR6.21 (RR2A1–RR2A12, RR2B1–RR2B8, RR2E5, RR2F11): the second fresh read of the articles and tips. Each claim the
// app can compute is checked against it; each wrong phrase stays gone.
describe('RR6.21: the articles and tips, second fresh read', () => {
  const art = (id: string) => ARTICLES.get(id)!;
  const body = (id: string) => `${art(id).summary}\n${art(id).body}`;
  it('RR2A3, RR2F11: the fit count is not called the form’s tension and release, and its numbers are the app’s', async () => {
    expect(body('fit')).not.toMatch(/That count is|smoothest|tension and release/);
    // A minor pentatonic against harmonics 1 3 5 7 9 of A7, D7, E7 (fret classes): 3, 4 and 2 fit
    const pent = [9, 0, 2, 4, 7], fits = (r: number) => pent.filter(p => [0, 7, 4, 10, 2].some(h => (r + h) % 12 === p)).length;
    expect([fits(9), fits(2), fits(4)]).toEqual([3, 4, 2]);
    expect(body('fit')).toContain('3 of 5 on I, 4 of 5 on IV, 2 of 5 on V');
    expect(readFileSync('src/view/tips.ts', 'utf8')).not.toMatch(/most relaxed stretch/);
  });
  it('RR2A4, decision 29: a root-position diminished triad on the low sets is drawn, marked as a five-fret stretch, and nothing else is', async () => {
    const { closeTriads } = await import('../src/models/voicings');
    const roots = closeTriads([11, 2, 5]).filter(t => t.inv === 0);
    // every inversion on every set (VOIC-4): B–D–F at 7–5–3 on strings 6–4, and 14–12–10 on strings 5–3
    for (const set of [0, 1, 2, 3]) expect(roots.some(t => t.set === set), `set ${set}`).toBe(true);
    expect(roots.filter(t => t.set === 0).map(t => t.frets)).toContainEqual([7, 5, 3]);
    expect(roots.filter(t => t.set === 1).map(t => t.frets)).toContainEqual([14, 12, 10]);
    expect(roots.filter(t => t.set < 2).every(t => t.stretch)).toBe(true);
    // the only five-fret shapes, over every triad (major, minor, diminished, augmented, sus2, sus4) on every root
    // and inversion, are the diminished triad's root position on the two low sets
    const KINDS: [string, number[]][] = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['°', [0, 3, 6]], ['+', [0, 4, 8]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]]];
    for (let r = 0; r < 12; r++) for (const [k, iv] of KINDS) for (const t of closeTriads(iv.map(i => (r + i) % 12))) {
      const span = Math.max(...t.frets) - Math.min(...t.frets);
      expect(span <= 4 && (span === 4) === !!t.stretch, `${r}${k}`).toBe(true);
      if (t.stretch) expect(k === '°' && t.inv === 0 && t.set < 2, `${r}${k} set ${t.set} inv ${t.inv}`).toBe(true);
    }
    expect(body('closeTriads')).not.toMatch(/does not fit a hand|upper two only/);
    expect(body('closeTriads')).toContain('spans five frets (B–D–F at 7–5–3 on strings 6–4)');
  });
  it('RR2A5: a triad’s half-step moves are the five the app lists, P and L among them', async () => {
    const { readChord } = await import('../src/models/chordText');
    const { halfSteps } = await import('../src/view/halfSteps');
    const r = readChord('C'); if (!r.ok) throw new Error('C');
    const names = halfSteps(r.chord).map(m => m.chord.name);
    expect(names.length).toBe(5);
    expect(body('halfSteps')).toContain('A major or minor triad has five.');
    expect(names.sort()).toEqual(['C+', 'Cm', 'Csus4', 'C♯°', 'Em']);
    for (const n of ['C → Cm', 'C → Em', 'Csus4 (E up to F)', 'C+ (G up to G♯)', 'C♯° (C up to C♯)']) expect(body('halfSteps')).toContain(n);
  });
  it('RR2A6–RR2A9, RR2A12: examples name their key, the count is said plainly, no repeated clause, letters kept, no unsourced figure', () => {
    expect(body('bends')).toContain('In A, the staples over the I chord are 4 → 5 (D up to E)');
    expect(body('bluesScale')).not.toMatch(/count letters from the root/);
    expect(body('bluesScale')).toContain('counted against the A major scale: its 3 is C♯, so C, a half step lower, is ♭3');
    expect(body('avoidNote')).not.toMatch(/cancels what the chord is/);
    expect(art('avoidNote').summary).toMatch(/^An avoid note is, by the usual rule,/);
    expect(body('avoidNote')).toContain('the 13 over a minor 7th acting as ii (B over Dm7)');
    // C → A♭m: C's C falls to C♭ (A♭ C♭ E♭), three moves P, L, P: C → Cm → A♭ → A♭m
    expect(body('chromatic')).toContain('(C → C♭, E → E♭, G → A♭)');
    expect(body('chromatic')).toContain('three steps away on the map (P, L, P)');
    expect(body('chromatic')).not.toMatch(/P–L steps/);
    expect(body('cents')).not.toMatch(/5 to 10¢/);
  });
  it('RR2A10, RR2A11: no unhedged rule of shared notes, and voice-leading distance is not called a distance for the hand', () => {
    expect(body('bluesChords')).not.toMatch(/the more of them it shares/);
    for (const id of ['color', 'halfSteps', 'moves']) expect(body(id), id).not.toMatch(/under the fingers|hand barely moves|fingers stay/);
  });
  it('RR2B2: a minor key’s V is its own dominant, never borrowed; the outline, which leaves it out, says so', () => {
    for (const id of ['keyRelative', 'scale']) expect(body(id), id).not.toMatch(/borrow (a real )?V\b/);
    expect(readFileSync('src/view/keyBasics.ts', 'utf8')).not.toMatch(/borrow V/);
    expect(body('scale')).toContain('A minor key also has its V on the raised 7th (E in A minor): the key’s own dominant, just outside the outline');
    const m = homeMap(9, 'm'), inKey = new Set(m.keyPlaces.map(p => p.join()));
    expect(m.triangles.filter(t => !t.faded && t.row.root === 4 && t.row.kind === '').some(t => inKey.has(t.place.join()))).toBe(false);
  });
  it('RR2B3: a pure major 3rd is 14¢ narrower than the fretted one; against their frets A and B are 16¢ and 12¢ low', () => {
    const c = (r: number) => 1200 * Math.log2(r);
    expect(Math.round(400 - c(5 / 4))).toBe(14);
    expect([Math.round(c(5 / 3) - 900), Math.round(c(15 / 8) - 1100)]).toEqual([-16, -12]);
    const src = readFileSync('src/view/keyBasics.ts', 'utf8');
    expect(src).not.toMatch(/Every major 3rd sits/);
    expect(src).toContain('Each pure major 3rd is ${Math.round(-c5)}¢ narrower than the fretted one.');
  });
  it('RR2B4–RR2B6: octaves set aside, the modes’ colors in full, and the G form’s two grips as they are', () => {
    expect(body('readingMap')).toContain('Octaves aside, every note on the map is 3ᵃ·5ᵇ times home');
    expect(body('modes')).toContain('which of the 2nd, 3rd, 4th, 5th, 6th and 7th above home are raised or lowered');
    // C7 875556: its top, xxx556 (C E B♭), is part of it; 8785xx (C E B♭ C) has B♭ where the full shape has G
    const STD = [40, 45, 50, 55, 59, 64], at = (fr: (number | null)[]) => fr.map((f, s) => (f === null ? null : (STD[s] + f) % 12));
    expect(at([8, 7, 5, 5, 5, 6])).toEqual([0, 4, 7, 0, 4, 10]);
    expect(at([8, 7, 8, 5, null, null])).toEqual([0, 4, 10, 0, null, null]);
    expect(body('voicings')).not.toMatch(/two halves/);
    expect(body('voicings')).toContain('two smaller grips (8785xx on the low strings, xxx556 on the top)');
  });
  it('RR2B1, RR2E5: every figure on screen is TD₁₂ (decision 17): the tips, the color key and the color popup', async () => {
    const { MAP_TIPS } = await import('../src/view/tips');
    for (const t of MAP_TIPS.filter(x => x.kind === 'app')) expect(t.text).not.toMatch(/\bTD\b(?!₁₂)/);
    const { levelText } = await import('../src/core/colour');
    expect(levelText({ ...(await import('../src/core/colour')).DEFAULT_ENCODING, colour_by: 'vl' }).join(' ')).not.toMatch(/\bTD\b(?!₁₂)/);
    expect(art('color').summary).toContain('(TD₁₂ or VL)');
  });
  it('KB-layers (DEEP-1): reading the map starts with what it means in music, in the article and where the help card’s link lands; the numbers come after', () => {
    const a = body('readingMap'), at = (x: string | RegExp) => a.search(x), MATHS = /\d\/\d|ᵃ|ᵇ|\bratio|determinant|torus|harmonic|\|4·3|half steps above|¢/;
    expect(at('## The math')).toBeGreaterThan(at('## The edges, in ratios')); expect(a.slice(0, at('## Why a note'))).not.toMatch(MATHS); expect(a.slice(0, at('## The math'))).not.toMatch(/torus|\(4, −1\)|modulo/);
    const ch8 = readFileSync('src/book/ch08-the-map-is-a-window.md', 'utf8'), sec = ch8.slice(ch8.indexOf('{#grid}'), ch8.indexOf('That is all you need to use the map.'));
    expect(sec.length).toBeGreaterThan(600); expect(sec).not.toMatch(MATHS); expect(sec).not.toMatch(/\[\[ch/);
  });
  it('RR2B7, RR2B8: the Dorian tip counts one way, and the start page does not overclaim', () => {
    const tips = readFileSync('src/view/tips.ts', 'utf8');
    expect(tips).not.toMatch(/raised 6th|sounding sad/);
    expect(readFileSync('src/view/kb.ts', 'utf8')).not.toMatch(/Every term and idea/);
    expect(readFileSync('src/view/main.ts', 'utf8')).not.toMatch(/Every term and idea/);
  });
});

it('F87: the map closes on the frets: no tip says otherwise', async () => {
  const { MAP_TIPS, NECK_TIPS } = await import('../src/view/tips');
  const said = [...MAP_TIPS, ...NECK_TIPS].flatMap(t => [t.text, t.plain ?? '']);
  // (the neck's 12-fret repeat is the octave, not the reason the map wraps)
  for (const t of said) expect(t).not.toMatch(/never closes|map wraps around, as the neck/);
});
