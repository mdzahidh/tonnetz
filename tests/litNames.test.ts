// @vitest-environment happy-dom
// F88: whatever lights on the map has its name: every note and triangle of a chord picked, a tone past the map's edge
// and a faded copy at Beginner included, each called as the chord spells it.
import { describe, expect, it } from 'vitest';
import { DEFAULT_ENCODING } from '../src/core/colour';

import { homeMap } from '../src/view/homeMap';
import { renderMap } from '../src/view/mapView';
import { readChord } from '../src/models/chordText';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { pcOf } from '../src/models/note';

const NS = 'http://www.w3.org/2000/svg', ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const draw = (r: number, k: '' | 'm', level: 'beginner' | 'intermediate') => {
  const svg = document.createElementNS(NS, 'svg') as SVGSVGElement, m = homeMap(r, k, 1);
  return { svg, m, h: renderMap(svg, m, DEFAULT_ENCODING, { scale: false, vl: false, td: false, color: 'mm', level, home: [r, k], oneName: (n: string[]) => n[0] } as never, () => {}, () => {}) };
};

describe('F88: whatever lights on the map has its name', () => {
  it('in all 24 keys, every chord type on every root: each tone past the edge is drawn, named by the chord’s own spelling', () => {
    let past = 0, tris = 0;
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const { svg, m, h } = draw(r, k, 'intermediate'), on = new Set(m.notes.map(n => `${n.a},${n.b}`));
      for (const t of CHORD_TYPES) for (const root of ROOTS) {
        const c = readChord(root + t.sym); if (!c.ok) throw new Error(root + t.sym);
        const { name, notes, shape } = c.chord;
        h.chord({ name, root: pcOf(c.chord.root), shape, notes });
        const got = [...svg.querySelectorAll('g.pick circle.past + text.past')].map(x => x.textContent!);
        const want = new Set(notes.map(n => n.replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫')));
        for (const g of got) expect(want.has(g), `${name} in ${r}${k}: ${g}`).toBe(true);
        for (const p of svg.querySelectorAll('g.pick polygon.past')) { tris++; expect(p.nextElementSibling!.textContent, name).toMatch(/^[A-G][♯♭𝄪𝄫]?m?$/); }
        // as many as the chord has tones off the map where it is drawn
        const lit = svg.querySelectorAll('g.pick circle.past').length; expect(lit).toBe(got.length); past += lit;
      }
      expect(on.size).toBe(m.notes.length);
    }
    expect(past).toBeGreaterThan(0); expect(tris).toBeGreaterThan(0);
  }, 120000);
  it('E♭m7 in C: the note past the edge is D♭, the chord’s 7th, not C♯, and the triangle there is G♭', () => {
    const { svg, h } = draw(0, '', 'intermediate'), c = readChord('Ebm7'); if (!c.ok) throw 0;
    h.chord({ name: c.chord.name, root: 3, shape: c.chord.shape, notes: c.chord.notes });
    expect([...svg.querySelectorAll('g.pick text.past')].map(x => x.textContent).sort()).toEqual(['D♭', 'G♭']);
  });
  it('at Beginner, in all 24 keys: a faded copy lit with its chord is named, and only while it is lit', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const { svg, m, h } = draw(r, k, 'beginner');
      for (const t of m.triangles.filter(x => !x.faded)) {
        h.select({ place: t.place, edges: [] });
        for (const g of svg.querySelectorAll('.rep.lit')) expect([...g.querySelectorAll('text')].some(x => x.textContent!.trim()), t.chord).toBe(true);
      }
      h.select(null); expect(svg.querySelectorAll('.lit').length).toBe(0);
    }
  }, 240000);
});
