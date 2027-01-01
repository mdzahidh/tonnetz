// @vitest-environment happy-dom
// A mode as home (THEORY-16, ARCH D6): the map, the chord's view, the note's view and the progressions count from it.
import { describe, expect, it } from 'vitest';
import { fret } from '../src/core/cd';
import { renderChordPanel } from '../src/view/chordPanel';
import { chordOf } from '../src/models/chordText';
import { keyChords, readIn } from '../src/view/chordRead';
import { homeCalled, keySpelled, mapRoot, tonicName, type Home, MODE, MODE_NAMES, modeStep, scaleOf, type Key } from '../src/models/scales';
import { homeMap } from '../src/view/homeMap';
import { noteInKey } from '../src/view/notes';
import { pcOf } from '../src/models/note';
import { torusModel } from '../src/view/torus';
import { countMinor, numeralOf } from '../src/models/numerals';
import { inKey } from '../src/view/transitions';

const HOMES: Home[] = [...Array(12).keys()].flatMap(r => MODE_NAMES.map((m): Home => [(r + modeStep(m)) % 12, MODE[m].kind, m]));
const keyOf = ([r, k, m]: Home): Key => ({ tonic: tonicName(r, k, m), kind: k, mode: m });
const read = (n: string, key: Key, lv: 'intermediate' | 'advanced' = 'intermediate') => readIn(chordOf(n)!, { key, keyName: '', homeName: '', triad: null, row: null }, lv);
const bare = (n: string) => n.replace(/ \(.*$/, '');

describe('the map with a mode as home (THEORY-16, MAP-19)', () => {
  it('is its key’s map, place for place and name for name; only what is counted from home changes', () => {
    for (const h of HOMES) { const [r, k, m] = h, M = homeMap(r, k, 1, m), P = homeMap(mapRoot(...h), '', 1);
      expect(M.triangles.map(t => [t.place, t.names, t.faded])).toEqual(P.triangles.map(t => [t.place, t.names, t.faded]));
      expect(M.triangles.map(t => !!t.numeral)).toEqual(P.triangles.map(t => !!t.numeral));
      const own = keySpelled(...h);
      expect([...own].sort()).toEqual([...keySpelled(mapRoot(...h), '')].sort());
      for (const [i, n] of M.notes.entries()) { const key = own.find(x => pcOf(x) === fret([n.a, n.b])); if (!key || !n.used) continue;
        const shown = [...n.names].find(x => bare(x) === key)!, num = shown.match(/\((.*)\)/)![1].replace(/\u0302/g, '');
        const at = scaleOf(keyOf(h)).indexOf((pcOf(key) - r + 12) % 12);
        expect(num.replace(/[♭♯]/g, ''), `${homeCalled(...h)}: ${shown}`).toBe(String(at + 1));
        expect(bare(P.notes[i].names.find(x => bare(x) === key) ?? key)).toBe(key); }
    }
  });
  it('the star is on the mode’s home chord, once, and every chord of the key has its numeral from there', () => {
    for (const h of HOMES) { const [r, k, m] = h, M = homeMap(r, k, 1, m), star = M.triangles.filter(t => t.star);
      expect(star.length).toBe(1); expect([star[0].row.root, star[0].row.kind, star[0].home]).toEqual([r, k, true]);
      expect(star[0].row.vl).toBe(0);
      for (const t of M.triangles) if (t.numeral && !t.faded) expect(t.numeral, homeCalled(...h)).toBe(numeralOf(keyOf(h), keySpelled(...h).find(n => pcOf(n) === t.row.root)!, t.row.kind)); }
    const g = homeMap(7, '', 1, 'mixolydian'), num = (root: number, kind: string) => g.triangles.find(t => !t.faded && t.numeral && t.row.root === root && t.row.kind === kind)?.numeral;
    expect([num(7, ''), num(5, ''), num(2, 'm'), num(0, '')]).toEqual(['I', '♭VII', 'v', 'IV']);
  });
  it('is called by its own name: G Mixolydian, E♭ Dorian in D♭, B Lydian in F♯', () => {
    expect(homeCalled(7, '', 'mixolydian')).toBe('G Mixolydian'); expect(homeCalled(3, 'm', 'dorian')).toBe('E♭ Dorian'); expect(homeCalled(11, '', 'lydian')).toBe('B Lydian');
  });
  it('the whole torus counts from it too', () => {
    const f = homeMap(7, '', 1, 'mixolydian'), t = torusModel(f, 7, '', { center: 0.5, bottom: -2 }, 'mixolydian');
    for (const n of t.notes) if (fret([n.a, n.b]) === 5) expect(n.names.join()).toMatch(/F \(♭7/);
  });
});

describe('a chord read with a mode as home (THEORY-16)', () => {
  it('its seven triads are the key’s own, numbered from home; none has a function name or a role from major or minor', () => {
    for (const h of HOMES) { const key = keyOf(h);
      for (const y of keyChords(key)) { const r = read(y.root + y.q, key); expect(inKey(key, chordOf(y.root + y.q)!.notes)).toBe(true);
        expect([r.job!.inside, r.job!.fn, r.job!.why.length], `${y.root}${y.q} in ${homeCalled(...h)}`).toEqual([true, '', 0]); expect(r.job!.num, `${y.root}${y.q}`).not.toBe('');
        expect(r.job!.isHome).toBe(pcOf(y.root) === h[0]); } }
  });
  it('the mode’s own note is named where a chord holds it: G in D Dorian holds the 6, B', () => {
    expect(read('G', { tonic: 'D', kind: 'm', mode: 'dorian' }).job!.note).toBe('Holds the 6, B: the note that makes the mode Dorian.');
    expect(read('Am', { tonic: 'D', kind: 'm', mode: 'dorian' }).job!.note).toBeUndefined();
  });
  it('its ways home are the mode’s cadences, and nothing speaks of the key’s own dominant function', () => {
    const D: Key = { tonic: 'D', kind: 'm', mode: 'dorian' }, G: Key = { tonic: 'G', kind: '', mode: 'mixolydian' };
    expect(read('G', D).goes.find(m => m.other.name === 'Dm')?.term).toBe('Dorian plagal cadence');
    expect(read('F', G).goes.find(m => m.other.name === 'G')?.term).toBe('Mixolydian cadence');
    // (the cadence home heads the list, and no row lands on home's chord of the other quality)
    expect(read('F', G).goes[0].other.name).toBe('G'); expect(read('G', D).goes[0].other.name).toBe('Dm');
    const bad: string[] = [];
    for (const h of HOMES) for (const y of keyChords(keyOf(h))) { const r = read(y.root + y.q, keyOf(h), 'advanced');
      for (const m of r.goes) if (pcOf(m.other.root) === h[0] && /^m?$/.test(m.other.name.slice(m.other.root.length)) && m.other.name.slice(m.other.root.length) !== h[1]) bad.push(`${homeCalled(...h)} ${y.root}${y.q} → ${m.other.name}`);
      for (const m of [...r.goes, ...r.leads]) if (/Authentic|Predominant|To the dominant|Tonic to|subdominant|parallel minor|Neapolitan|Backdoor|leading tone, a half/i.test(`${m.term} ${m.why ?? ''}`)) bad.push(`${homeCalled(...h)} ${y.root}${y.q}: ${m.other.name} ${m.term}`); }
    expect(bad.slice(0, 10)).toEqual([]);
  }, 240000);
  it('its panel shows the mode’s cadence, counted from home, and names no key but the mode', () => {
    const box = document.createElement('aside'), key: Key = { tonic: 'G', kind: '', mode: 'mixolydian' };
    renderChordPanel(box, chordOf('F')!, { key, keyName: 'G Mixolydian', homeName: 'G', triad: null, row: null }, 'intermediate', { preview() {}, close() {} });
    expect(box.querySelector('.phalf')!.textContent).toBe('♭VII in G Mixolydian');
    expect([...box.querySelectorAll('.prow')].map(x => (x as HTMLElement).dataset.prog)).toEqual(['♭VII–I']);
  });
  it('a note is numbered from home, and only home and the mode’s own note are said to be anything', () => {
    const G: Key = { tonic: 'G', kind: '', mode: 'mixolydian' }, f = noteInKey(G, 'F'), b = noteInKey(G, 'B');
    expect([f.degree, f.onScale, f.name, f.facts]).toEqual(['♭7', true, undefined, ['The ♭7: the note that makes the mode Mixolydian.']]);
    expect(b.inChords.map(c => c.chord).sort()).toEqual(['B°', 'Em', 'G']); expect(b.facts).toEqual([]);
    expect(countMinor(numeralOf({ tonic: 'E', kind: 'm', mode: 'phrygian' }, 'D', 'm'))).toBe('♭vii');
  });
});
