// @vitest-environment happy-dom
// F254: a chord has one name on the screen: its panel is headed by the name the map draws large, in every key, at every level.
import { describe, expect, it } from 'vitest';
import { renderChordPanel } from '../src/view/chordPanel';
import { calledIn, keyNameIn } from '../src/models/naming';
import { readChord, type TypedChord } from '../src/models/chordText';
import { homeMap } from '../src/view/homeMap';
import { tonicName } from '../src/models/scales';
import { spelledAs, triadAt, triadName } from '../src/view/theory';

const read = (n: string): TypedChord => { const r = readChord(n); if (!r.ok) throw new Error(n); return r.chord; };
const DOUBLE = /𝄪|𝄫|♯♯|♭♭/;

describe('one name for a chord, on the map and in its panel (F254)', () => {
  const heads: string[] = [], roots: string[] = [], leads: string[] = [];
  let n = 0;
  for (const k of ['', 'm'] as const) for (let r = 0; r < 12; r++) {
    const m = homeMap(r, k), tonic = tonicName(r, k), key = { tonic, kind: k };
    for (const t of m.triangles) {
      const lattice = triadAt(...t.place), name = calledIn(triadName(lattice), key), own = t.numeral && !t.faded ? keyNameIn(t.names, r, k) : null;
      if (own && own !== name) leads.push(`${tonic}${k}: ${own} / ${name}`);
      if (name === triadName(lattice)) continue;
      n++;
      const c = read(name), tr = spelledAs(lattice, c.root);
      if (tr.names.join() !== c.notes.join()) roots.push(`${name}: ${tr.names.join(' ')}`);
      for (const lv of ['intermediate', 'advanced'] as const) {
        const box = document.createElement('div');
        renderChordPanel(box, c, { key, keyName: `${tonic} ${k ? 'minor' : 'major'}`, homeName: tonic + k, triad: tr, row: t.row }, lv, { preview() {}, close() {} });
        const h = box.querySelector('h2')!.firstChild!.textContent!;
        if (h !== name || DOUBLE.test(h)) heads.push(`${tonic}${k}: ${h} for ${name}`);
        box.querySelectorAll('[data-move]').forEach(e => { if (/^[A-G](𝄪|𝄫|♯♯|♭♭)/.test(e.getAttribute('data-move')!.split('|')[1])) roots.push(`${name} in ${tonic}${k}: ${e.getAttribute('data-move')}`); });
      }
    }
  }
  it('the panel’s head is the map’s large name, never on a double-flat or double-sharp root, in all 24 keys', () => {
    expect(n).toBeGreaterThan(50);
    expect(leads).toEqual([]); expect(heads).toEqual([]); expect(roots).toEqual([]);
  });
  it('A in C minor is A C♯ E, not B𝄫 D♭ F♭', () => {
    const t = homeMap(0, 'm').triangles.find(t => triadName(triadAt(...t.place)) === 'B𝄫')!;
    expect(calledIn('B𝄫', { tonic: 'C', kind: 'm' })).toBe('A');
    expect(spelledAs(triadAt(...t.place), 'A').names).toEqual(['A', 'C♯', 'E']);
  });
});
