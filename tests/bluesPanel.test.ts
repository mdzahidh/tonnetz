// @vitest-environment happy-dom
// The Blues view's note and chord panels and the Blues basics (src/view/bluesPanel.ts), rendered in-process.
import { describe, expect, it } from 'vitest';
import { renderBlues, renderBluesBasics, renderBluesNote, renderBluesTriad } from '../src/view/bluesPanel';
import { bluesTriadNames, chordInBlues, noteInBlues } from '../src/models/bluesContext';
import { NAMES } from '../src/core/cd';
import { INTERVALS, pcOf, spellUp } from '../src/models/note';
import { blues } from '../src/models/blues';

const text = (el: HTMLElement) => el.textContent!.replace(/\s+/g, ' ');
const LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];

describe('RR2F10: a note’s bars count its blue-note bars apart from those where it fits', () => {
  it('in all 12 roots: the line says the bars where it fits and, apart, the bars where it is the blue note', () => {
    for (const root of NAMES) for (let k = 0; k < 12; k++) {
      const note = spellUp(root, LETTER[k], k), n = noteInBlues(root, note);
      const blue = new Set(n.over.filter(o => o.mark === 'blue').map(o => o.chord.name));
      expect(n.blueBars, `${note} in ${root}`).toBe(blues(root).form.filter(c => blue.has(c.name)).length);
      const el = document.createElement('div');
      renderBluesNote(el, root, note, undefined, () => {}, 'intermediate');
      if (!n.scales.length && !n.bars && !n.blueBars) continue;
      expect(text(el), `${note} in ${root}`).toContain(`It fits in ${n.bars ? `${n.bars} of the 12 bars` : 'none of the 12 bars'}${n.blueBars ? `, and is the blue note in ${n.blueBars}` : ''}.`);
    }
    const c = document.createElement('div');
    renderBluesNote(c, 'A', 'C', undefined, () => {}, 'beginner');
    expect(text(c)).toContain('It fits in 3 of the 12 bars, and is the blue note in 7.');
  });
});

describe('RR2F13: a chord with no job in the blues is named plainly; its notes counted by letter', () => {
  it('in all 12 roots, a triad with no standard job is headed by its name, no numeral', () => {
    for (const root of NAMES) for (let k = 0; k < 12; k++) for (const kind of ['', 'm'] as const) {
      const [r, t, f] = bluesTriadNames(root, (pcOf(root) + k) % 12, kind), c = chordInBlues(root, r, kind, [r, t, f]);
      if (c.role) continue;
      const el = document.createElement('div'), name = r + kind;
      renderBluesTriad(el, root, name, kind ? 'minor' : 'major', r, kind, [r, t, f], () => {});
      expect(text(el), `${name} in ${root}`).toContain(`${name}: no standard job in the blues`);
      expect(text(el), `${name} in ${root}`).not.toContain(c.numeral + ' from');
    }
  });
  it('in all 12 roots, the notes of every triad with a job are counted by their letter (A♯ over A is ♯1, not ♭2)', () => {
    for (const root of NAMES) for (let k = 0; k < 12; k++) for (const kind of ['', 'm'] as const) {
      const ns = bluesTriadNames(root, (pcOf(root) + k) % 12, kind), c = chordInBlues(root, ns[0], kind, ns);
      if (!c.role) continue;                     // (a chord with no job shows its name only, above)
      // (a root that took its plain name, A for A♭'s ♭II B𝄫, is counted by sound, as its numeral)
      const plain = ('CDEFGAB'.indexOf(ns[0][0]) - 'CDEFGAB'.indexOf(root[0]) + 7) % 7 !== LETTER[k];
      if (plain) { expect(c.tones.map(t => t.interval), `${ns[0]} in ${root}`).toEqual(ns.map(n => INTERVALS[(pcOf(n) - pcOf(root) + 12) % 12])); continue; }
      for (const t of c.tones) {
        const letters = ('CDEFGAB'.indexOf(t.name[0]) - 'CDEFGAB'.indexOf(root[0]) + 7) % 7;
        expect(t.interval.replace(/[♭♯]/g, ''), `${t.name} over ${root}`).toBe(String(letters + 1));
      }
    }
    expect(chordInBlues('A', 'F♯', '', ['F♯', 'A♯', 'C♯']).tones[1].interval).toBe('♯1');
  });
});

describe('RR2F14: the harmonics account names the 7th harmonic one way', () => {
  it('the Blues basics row reads “harmonic vs fret”', () => {
    const el = document.createElement('div');
    renderBluesBasics(el, { root: 'A', chord: null });
    expect(text(el)).toContain('harmonic vs fret');
    expect(text(el)).not.toContain('it, vs the fret');
  });
  it('in all 12 roots and at every level, the bend rulers mark the low stop “h7”, never the ratio 7/4', () => {
    let seen = 0;
    for (const root of NAMES) for (const level of ['beginner', 'intermediate', 'advanced'] as const) for (const chord of [0, 1, 2]) {
      const el = document.createElement('div');
      renderBlues(el, { root, relMajor: spellUp(root, 2, 3), chord, bar: null, lead: true, level }, { bar() {}, preview() {} });
      const labels = [...el.querySelectorAll('svg.ruler text')].map(t => t.childNodes[0]?.textContent ?? '');
      expect(labels, `${root} ${level}`).not.toContain('7/4');
      seen += labels.filter(l => l === 'h7').length;
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('decision 27 (RR2F12): the Blues view keeps I7 IV7 V7 at Beginner, decision 25’s written exception', () => {
  it('in all 12 roots, Beginner’s 12-bar form and moves carry the numerals', () => {
    for (const root of NAMES) {
      const el = document.createElement('div');
      renderBlues(el, { root, relMajor: spellUp(root, 2, 3), chord: 0, bar: null, lead: true, level: 'beginner' }, { bar() {}, preview() {} });
      const t = text(el);
      for (const n of ['I7', 'IV7', 'V7']) expect(t, `${root}: ${n}`).toContain(n);
      expect(t, root).toContain('(I7 → IV7)');
    }
  });
});
