import { describe, expect, it } from 'vitest';
import { NAMES, fret, tri } from '../src/core/cd';
import { bentGeometry } from '../src/view/rings';
import { buildMap } from '../src/core/map';
import { homeMap } from '../src/view/homeMap';

const pic = (m: ReturnType<typeof homeMap>) => JSON.stringify({ w: m.window, r: m.rows, t: m.triangles.map(t => [t.chord, t.place, t.faded]), n: m.notes.map(n => [n.a, n.b, n.used]) });

describe('a key and its relative minor share one map', () => {
  for (let r = 0; r < 12; r++) {
    const rel = (r + 9) % 12, M = homeMap(r, ''), m = homeMap(rel, 'm'), core = buildMap(rel, 'm');
    it(`${NAMES[r]} and ${NAMES[rel]}m: the same picture, the stars moved`, () => {
      expect(pic(m)).toBe(pic(M));
      const st = m.triangles.filter(t => t.star);
      expect(st.length).toBe(1);
      expect(st[0].row.root).toBe(rel); expect(st[0].row.kind).toBe('m');
      const root = m.notes.filter(n => n.root);
      expect(root.length).toBe(1); expect(fret([root[0].a, root[0].b])).toBe(rel);
    });
    it(`${NAMES[rel]}m keeps its own numbers from core`, () => {
      const want = new Map(core.neighbourhood.map(x => [`${x.root}|${x.kind}`, [x.key, x.vl, x.td12, x.order, x.home]]));
      for (const x of m.neighbourhood) expect([x.key, x.vl, x.td12, x.order, x.home]).toEqual(want.get(`${x.root}|${x.kind}`));
      const note = new Map(core.notes.map(n => [fret([n.a, n.b]), [n.vl, n.td12]]));
      for (const n of m.notes) expect([n.vl, n.td12]).toEqual(note.get(fret([n.a, n.b])));
    });
  }
});

import { dimLabel, tonicName } from '../src/view/homeMap';
// RR1.4 (M1): the key's diminished chord is built on the key's own scale note: vii° of E major is D♯ F♯ A (D♯°;
// E♭° would be E♭ G♭ B𝄫), ii° of C♯ minor is D♯ F♯ A. The label's root is the tritone's first note, spelled from
// the key, the 7th letter of a major key and the 2nd of a minor one.
describe('the key’s diminished chord, spelled from the key', () => {
  it('in all 24 keys the label drawn has the tritone label’s first note as its root, a letter of the key', () => {
    for (const k of ['', 'm'] as const) for (let r = 0; r < 12; r++) {
      const t = homeMap(r, k).tritone, label = dimLabel(t), tonic = tonicName(r, k);
      expect(label.startsWith(`${t.ends[0]}° (`), `${tonic}${k}: ${label}`).toBe(true);
      const letters = ('CDEFGAB'.indexOf(t.ends[0][0]) - 'CDEFGAB'.indexOf(tonic[0]) + 7) % 7;
      expect(letters, `${tonic}${k}: ${label}`).toBe(k ? 1 : 6);
      expect(label).toMatch(k ? /\(ii°\)$/ : /\(vii°\)$/);
    }
  });
  it('E major: D♯° (vii°); F♯ major: E♯°; C♯ minor: D♯° (ii°)', () => {
    expect(dimLabel(homeMap(4, '').tritone)).toBe('D♯° (vii°)');
    expect(dimLabel(homeMap(6, '').tritone)).toBe('E♯° (vii°)');
    expect(dimLabel(homeMap(1, 'm').tritone)).toBe('D♯° (ii°)');
  });
});

describe('K37: a minor key’s V on the map (decision 4)', () => {
  it('the major triad on the 5th has the numeral V and the dominant color, in all 12 minor keys; v keeps its own', async () => {
    const { functionAt, stepOf } = await import('../src/view/facts');
    for (let r = 0; r < 12; r++) {
      const m = homeMap(r, 'm'), five = (r + 7) % 12;
      const V = m.triangles.filter(t => t.row.root === five && t.row.kind === '' && !t.faded);
      expect(V.length, `${NAMES[r]}m`).toBeGreaterThan(0);
      for (const t of V) { expect(t.numeral, `${NAMES[r]}m: ${t.chord}`).toBe('V'); expect(functionAt('m', stepOf('m', t.numeral))).toBe('dominant'); }
      const v = m.triangles.filter(t => t.row.root === five && t.row.kind === 'm' && !t.faded);
      for (const t of v) expect(t.numeral, `${NAMES[r]}m: ${t.chord}`).toBe('v');
    }
  });
});

describe('N3, N4, N2: a note is named as it was clicked, and numbered one way (decision 2)', () => {
  it('in all 24 keys, every note drawn: the panel’s name is the map’s first line, and its heading and description give one degree', async () => {
    const { shownNames, ordered, keyDegree, tonicName, drawn } = await import('../src/view/homeMap');
    const { noteInKey } = await import('../src/view/notes');
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = { tonic: tonicName(r, k), kind: k }, m = homeMap(r, k);
      for (const n of m.notes.filter(x => x.used)) {
        const shown = shownNames(n.names), first = drawn(ordered(n.names)[0]).replace(/ \(.*\)$/, '');
        if (shown.name !== first) bad.push(`${key.tonic}${k}: the map shows ${first}, the panel ${shown.name}`);
        const d = keyDegree(shown.name, fret([n.a, n.b]), r, k), nk = noteInKey(key, shown.name);
        if (/̂/.test(d) || nk.degree !== d) bad.push(`${key.tonic}${k} ${shown.name}: heading ${d}, panel ${nk.degree}`);
        if (nk.off && !nk.off.startsWith(`${d}:`) && !nk.off.startsWith(`${d}, the same pitch as `)) bad.push(`${key.tonic}${k} ${shown.name} (${d}): "${nk.off.slice(0, 40)}"`);
        // the label drawn carries the same degree, with no caret
        const lab = drawn(ordered(n.names)[0]).match(/\((.*)\)$/)?.[1];
        if (lab && lab !== d) bad.push(`${key.tonic}${k} ${shown.name}: the map says (${lab}), the panel ${d}`);
      }
    }
    expect([...new Set(bad)].slice(0, 10)).toEqual([]);
  });
  it('the lattice’s spelling is the "also" line, not the title: G in E major (not F𝄪), C♯ / D♭ as drawn', async () => {
    const { shownNames } = await import('../src/view/homeMap');
    expect(shownNames(['F♯♯ (♯♯2̂)', 'G (♭3̂)'])).toEqual({ name: 'G', alt: 'F𝄪' });
    expect(shownNames(['C♯ (♯1̂)', 'D♭ (♭2̂)'])).toEqual({ name: 'C♯', alt: 'D♭' });
    expect(shownNames(['C♯ (3)'])).toEqual({ name: 'C♯' });
  });
  it('a minor key’s notes are numbered against the major scale: A minor is 1 2 ♭3 4 5 ♭6 ♭7, its raised 7th 7', async () => {
    const { keyDegree } = await import('../src/view/homeMap');
    expect(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'G♯'].map(n => keyDegree(n, ({ A: 9, B: 11, C: 0, D: 2, E: 4, F: 5, G: 7, 'G♯': 8 } as Record<string, number>)[n], 9, 'm')))
      .toEqual(['1', '2', '♭3', '4', '5', '♭6', '♭7', '7']);
  });
});

import { keyDegree as kd, shownNames as sn } from '../src/view/homeMap';
describe('SPELL-1: a double sharp the key spells is its first name (the fresh read of RR2, RB1)', () => {
  // the leading tone is 15/8 above the tonic (3·5: one fifth and one major 3rd up), the Picardy 3rd 5/4 (one major 3rd up).
  // D♯ minor's are C𝄪 (A♯ major, its V, is A♯ C𝄪 E♯) and F𝄪; "D (♭1)" would name 48/25 and "G (♭4)" 32/25
  const at = (r: number, da: number, db: number) => {
    const m = homeMap(r, 'm', 1), t = m.notes.find(n => n.root)!, n = m.notes.find(x => x.a === t.a + da && x.b === t.b + db)!;
    const s = sn(n.names); return `${s.name} ${kd(s.name, fret([n.a, n.b]), r, 'm')}`;
  };
  it('D♯ minor and G♯ minor: the leading tone is C𝄪 and F𝄪, degree 7; D♯ minor’s Picardy 3rd is F𝄪, degree 3', () => {
    expect([at(3, 1, 1), at(3, 0, 1), at(8, 1, 1)]).toEqual(['C𝄪 7', 'F𝄪 3', 'F𝄪 7']);
  });
  it('in every minor key the leading tone is named as the 7th and the Picardy 3rd as the 3rd', () => {
    for (let r = 0; r < 12; r++) {
      expect(at(r, 1, 1).split(' ')[1], `key ${r}m`).toBe('7');
      expect(at(r, 0, 1).split(' ')[1], `key ${r}m`).toBe('3');
    }
  });
});

import { ringGeometry, ringModel, tonicK } from '../src/view/rings';
import { keyWindow, seam, torusModel } from '../src/view/torus';
describe('THEORY-1, SPELL-1: the circle of fifths in minor keys (the fresh read of RR2, RR2.25)', () => {
  const ring = (r: number) => { const flat = homeMap(r, 'm', 1), w = keyWindow(flat); return ringModel(flat, r, 'm', w); };
  it('RB2: in every minor key the leading tone on the circle is named as the 7th, the Picardy 3rd as the 3rd', () => {
    for (let r = 0; r < 12; r++) {
      const m = ring(r), lt = (r + 11) % 12, p3 = (r + 4) % 12;
      // (as the map writes them)
      const at = (pc: number) => m.notes.filter(n => fret([n.a, n.b]) === pc).flatMap(n => noteLines(n.names, pc, n.used, 'intermediate', [r, 'm']).lines);
      expect(at(lt).some(n => / \(7\)$/.test(n)), `key ${r}m: ${at(lt)}`).toBe(true);
      expect(at(lt).some(n => / \(♭1\)$/.test(n)), `key ${r}m: ${at(lt)}`).toBe(false);
      expect(at(p3).some(n => / \(♭4\)$/.test(n)), `key ${r}m: ${at(p3)}`).toBe(false);
    }
  });
  it('RB3: in every minor key the circle numbers the major dominant V, as the flat map does', () => {
    for (let r = 0; r < 12; r++) {
      const V = ring(r).triangles.find(t => !t.faded && t.place[0] === 'up' && fret(tri(...t.place)[0]) === (r + 7) % 12);
      expect(V?.numeral, `key ${r}m`).toBe('V');
    }
  });
});

// RR5.3, RR5.5, RR5.9 (M3, RSB1, RSA3, RSA4, RSA17): at Beginner a chord has one name, the same on the map, in the panel's
// head and in every row
import { beginnerChordName, readIn as readIn5 } from '../src/view/chordRead';
import { readChord as readChord5 } from '../src/view/chordText';
import { pcOf as pc5, spellUp as up5 } from '../src/view/theory';
describe('LVL-3, SPELL-1: one name per chord at Beginner', () => {
  const rootOf = (n: string) => n.match(/^[A-G][♯♭]*/)![0];
  const keyOf = (r: number, k: '' | 'm') => ({ tonic: tonicName(r, k), kind: k });
  const scaleOf = (tonic: string, k: '' | 'm') => (k ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((s, i) => up5(tonic, i, s));
  const ODD = /^(E♯|B♯|F♭|C♭)$|♯♯|♭♭|𝄪|𝄫/;
  it('in all 24 keys a chord of the key is named by the key’s own spelling: E♭, never "E♭ / D♯"', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = keyOf(r, k), scale = scaleOf(key.tonic, k);
      for (const t of homeMap(r, k, 1).triangles) {
        const n = beginnerChordName(t.names[0], key);
        expect(n).not.toMatch(/ \/ /);
        expect(pc5(rootOf(n)), `${key.tonic}${k}: ${t.names.join(' / ')} → ${n}`).toBe(pc5(rootOf(t.names[0])));     // the same chord
        if (t.numeral && !t.faded) expect(scale, `${key.tonic}${k}: ${t.names.join(' / ')} (${t.numeral}) → ${n}`).toContain(rootOf(n));
        // the rule reads the pitch, not the spelling it was handed: either name of the triangle gives the same answer
        for (const other of t.names) expect(beginnerChordName(other, key)).toBe(n);
      }
    }
    expect(beginnerChordName('D♯', { tonic: 'E♭', kind: '' })).toBe('E♭');
    expect(beginnerChordName('G♯', { tonic: 'E♭', kind: '' })).toBe('A♭');
  });
  it('a chord from outside the key gets the name players write: the spelling whose notes are plain (G not A𝄫, C♯m not D♭m, B♭m not A♯m)', () => {
    const notes = (n: string) => { const c = readChord5(n); if (!c.ok) throw new Error(n); return c.chord.notes; };
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = keyOf(r, k), scale = scaleOf(key.tonic, k);
      for (const t of homeMap(r, k, 1).triangles) {
        const n = beginnerChordName(t.names[0], key);
        if (scale.includes(rootOf(n))) continue;
        // no other spelling of this chord has fewer oddly spelled notes
        const mine = notes(n).filter(x => ODD.test(x)).length;
        for (const alt of t.names) expect(mine, `${key.tonic}${k}: ${n} against ${alt}`).toBeLessThanOrEqual(notes(alt).filter(x => ODD.test(x)).length);
        expect(rootOf(n), `${key.tonic}${k}: ${n}`).not.toMatch(/♯♯|♭♭/);
      }
    }
    const C = { tonic: 'C', kind: '' as const }, Db = { tonic: 'D♭', kind: '' as const }, D = { tonic: 'D', kind: '' as const };
    expect(beginnerChordName('A𝄫', Db)).toBe('G');                 // RSA4: the triangle the map draws as G
    expect(beginnerChordName('D♭m', C)).toBe('C♯m');               // D♭m would need F♭
    expect(beginnerChordName('A♯m', D)).toBe('B♭m');               // A♯m would need E♯ (RSA17)
    expect(beginnerChordName('F♭', { tonic: 'E♭', kind: '' })).toBe('E');
    expect(beginnerChordName('F♯', C)).toBe('G♭');                 // both clean: flats, where the key has no sharps
    expect(beginnerChordName('G♭', D)).toBe('F♯');                 // both clean: sharps in a sharp key
  });
  it('RSA4: for every triangle in all 24 keys, the panel opened under the map’s name names its rows as the map names them', () => {
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = keyOf(r, k), ctx = { key, keyName: `${key.tonic} ${k ? 'minor' : 'major'}`, homeName: key.tonic + k, triad: null, row: null };
      const seen = new Set<string>();
      for (const t of homeMap(r, k, 1).triangles) {
        const label = beginnerChordName(t.names[0], key);
        if (seen.has(label)) continue; seen.add(label);
        const c = readChord5(label); if (!c.ok) { bad.push(`${key.tonic}${k}: cannot read ${label}`); continue; }
        expect(c.chord.name).toBe(label);                                         // the head is the map's label
        if (c.chord.notes.some(n => /♯♯|♭♭|𝄪|𝄫/.test(n)) && !scaleOf(key.tonic, k).includes(rootOf(label))) bad.push(`${key.tonic}${k}: ${label} has ${c.chord.notes.join(' ')}`);
        const rd = readIn5(c.chord, ctx, 'beginner');
        // (one spelling on a row, R7C10, R7E8: a chord's own V7 is spelled from it (C♯7 → F♯m in C major), a chord on
        // its root keeps the root's name, and a chord that shares notes with it may name them as it does (B → D♯m))
        const ownV7 = up5(c.chord.root, 4, 7) + '7', notes = c.chord.notes;
        const clash = (name: string) => { const x = readChord5(name); return x.ok ? x.chord.notes.filter(n => notes.some(y => pc5(y) === pc5(n) && y !== n)).length : 99; };
        const fair = (name: string) => name === ownV7 || rootOf(name) === c.chord.root || clash(name) < clash(beginnerChordName(name, key));
        for (const m of [...rd.goes, ...rd.leads, ...rd.smooth, ...rd.steps]) if (m.other.name !== beginnerChordName(m.other.name, key) && !fair(m.other.name)) bad.push(`${key.tonic}${k}, ${label}: row ${m.other.name}, the map says ${beginnerChordName(m.other.name, key)}`);
      }
    }
    expect(bad).toEqual([]);
  }, 240000);
  it('RSB1, RSA3: the Blues view names its root itself (E♭, A♭), and its map is spelled from that name in all 12 roots', () => {
    for (let r = 0; r < 12; r++) {
      const root = NAMES[r], key = { tonic: root, kind: 'm' as const }, names = homeMap(r, 'm').triangles.map(t => ({ t, n: beginnerChordName(t.names[0], key) }));
      expect(names.find(x => x.t.numeral === 'i' && !x.t.faded)!.n, root).toBe(`${root}m`);
      if (root.includes('♭')) for (const x of names) if (x.t.numeral) expect(x.n, `${root}: ${x.t.names.join(' / ')}`).not.toMatch(/♯/);
    }
    const eb = homeMap(3, 'm').triangles.map(t => beginnerChordName(t.names[0], { tonic: 'E♭', kind: 'm' }));
    expect(eb).toEqual(expect.arrayContaining(['E♭m', 'A♭m', 'B♭m', 'G♭', 'D♭', 'F']));
    expect(eb.filter(n => /^(D♯|G♯|A♯|E♯)/.test(n))).toEqual([]);
  });
});

// The first visit's line (DO-4, U2) says "Chords marked like C (I) and F (IV) are in C major": true only if the
// map gives a numeral to the key's own chords and to no other, in every key, with the home chord and IV (iv) among them.
// (In minor the key's chords are the natural minor's six and the major V, from the raised 7th: the common-practice
// dominant of a minor key, as the textbooks count it)
describe('only the key\'s chords carry a numeral on the map', () => {
  for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) it(`${NAMES[r]}${k}`, () => {
    const m = homeMap(r, k), marked = m.triangles.filter(t => t.numeral && !t.faded);
    expect(marked.filter(t => t.order !== 0).map(t => t.numeral)).toEqual(k ? ['V'] : []);
    expect(new Set(marked.map(t => t.chord)).size).toBe(k ? 7 : 6);
    expect(marked.some(t => t.home)).toBe(true);
    expect(marked.some(t => /^iv$/i.test(t.numeral))).toBe(true);
  });
});

// RR6.6 (R7E5, R7E6, R7E7, decision 21): one name for a note in a key, and the key's own spelling for its own
import { keyNameIn, keySpelled, oneNoteName } from '../src/view/homeMap';
describe('one name for a note in a key (RR6.6)', () => {
  it('Beginner: no theoretical name unless it is the key\'s own; the degree counted from the name kept', () => {
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const own = keySpelled(r, k), m = homeMap(r, k);
      for (const n of m.notes.filter(x => x.used)) {
        const one = oneNoteName(n.names, fret([n.a, n.b]), r, k), nm = one.replace(/ \(.*\)$/, '');
        if (/𝄪|𝄫|^[EB]♯|^[CF]♭/.test(nm) && !own.includes(nm.replace(/𝄪/g, '♯♯').replace(/𝄫/g, '♭♭'))) bad.push(`${NAMES[r]}${k}: ${one}`);
        if (/\(♭1\)|\(♭4\)|\(𝄫/.test(one)) bad.push(`${NAMES[r]}${k}: ${one}`);
      }
    }
    expect(bad.slice(0, 8)).toEqual([]);
    expect(oneNoteName(['C♭ (♭1)', 'B'], 11, 0, 'm')).toBe('B (7)');      // C minor's leading tone
  });
  it('the key\'s own chords and notes are named by the key\'s spelling, once', () => {
    expect(keyNameIn(['E♭', 'D♯'], 3, '')).toBe('E♭');
    expect(keyNameIn(['G♯', 'A♭'], 9, 'm')).toBe('G♯');                   // A minor's raised 7th
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const m = homeMap(r, k);
      for (const t of m.triangles.filter(x => x.numeral && !x.faded)) expect(keyNameIn(t.names, r, k), `${NAMES[r]}${k} ${t.chord}`).toBeTruthy();
    }
  });
});

describe('function colors and words in a minor key (decision 22, RR6.13)', () => {
  it('RB8: of a triangle’s two names the fret’s plain one comes first', async () => {
    const { plainFirst } = await import('../src/view/mapView');
    expect(plainFirst(['E♯m', 'Fm'])).toEqual(['Fm', 'E♯m']);
    expect(plainFirst(['C♭', 'B'])).toEqual(['B', 'C♭']);
    expect(plainFirst(['F♯♯', 'G'])).toEqual(['G', 'F♯♯']);
    expect(plainFirst(['G♯m', 'A♭m'])).toEqual(['G♯m', 'A♭m']);   // both plain: the map's order stands
  });
  it('V is the full dominant, a minor key’s v and VII the softer tint; a major key is unchanged', async () => {
    const { fnFill, FN_FILL } = await import('../src/view/mapView');
    expect(fnFill('V', true)).toBe(FN_FILL.dominant);
    expect(fnFill('v', true)).toBe(FN_FILL.softer);
    expect(fnFill('VII', true)).toBe(FN_FILL.softer);
    expect(fnFill('V', false)).toBe(FN_FILL.dominant);
    expect(fnFill('vi', false)).toBe(FN_FILL.tonic);
  });
  it('a Beginner tonic stand-in is not called home (R7C14)', async () => {
    const { PLAIN_FN } = await import('../src/view/plainWords');
    expect(PLAIN_FN.tonic).not.toMatch(/home, or/);
  });
});

describe('F25: the lowest row continues the map from bottom to top', () => {
  for (const k0 of ['', 'm'] as const) for (let r = 0; r < 12; r++) it(`${NAMES[r]}${k0}: each bottom note's minor-third and major-third lines run straight to the top row`, async () => {
    const { Pflat } = await import('../src/view/mapView');
    const m = homeMap(r, k0, 1), bs = m.notes.map(n => n.b), b0 = Math.min(...bs), bTop = Math.max(...bs), up = bTop - b0;
    const has = new Set(m.notes.map(n => `${n.a},${n.b}`));
    let lines = 0;
    for (const n of m.notes.filter(n => n.b === b0)) for (const da of [-1, 0]) {      // ↖ minor thirds, ↗ major thirds
      const top: [number, number] = [n.a + da * up, bTop];
      if (!has.has(top.join(','))) continue;
      // four minor thirds are 12 half steps (the same note: E♭ to D♯ in A); four major thirds 16 (a major third up: E♭ to F𝄪/G)
      expect((fret(top) - fret([n.a, n.b]) + 12) % 12).toBe(da ? 0 : 4);
      const p0 = Pflat([n.a, b0]), p1 = Pflat(top);
      for (let k = 1; k < up; k++) {
        const q = Pflat([n.a + da * k, b0 + k]);
        expect(Math.abs((p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0]))).toBeLessThan(1e-9);
      }
      lines++;
    }
    expect(lines).toBeGreaterThan(1);
  });
  it('F251: the way to the circle starts on the whole torus and ends with its two ends one', async () => {
    const { Pflat } = await import('../src/view/mapView');
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const m = homeMap(r, k, 1), w = keyWindow(m), tk = tonicK(m), t = torusModel(m, r, k, w), flat = bentGeometry(w, tk, 0), ring = ringGeometry(w, tk), closed = bentGeometry(w, tk, 1), near = (p: number[], q: number[]) => { expect(p[0]).toBeCloseTo(q[0], 9); expect(p[1]).toBeCloseTo(q[1], 9); };
      for (const n of t.notes) near(flat.P([n.a, n.b]), Pflat([n.a, n.b]));                        // nothing moves before it bends
      const [left, right] = seam(t); left.forEach((p, i) => near(closed.P(p), closed.P(right[i])));  // the ends meet, row by row
      const c = ringModel(m, r, k, w); expect(c.triangles.length).toBe(72); expect(c.notes.length).toBe(48); expect(new Set(c.triangles.map(x => `${x.row.root}${x.row.kind}`)).size).toBe(24);
      expect(new Set(c.notes.map(n => ring.P([n.a, n.b]).map(v => v.toFixed(6)).join())).size).toBe(48);   // (each note its own place)
      const major = homeMap(k ? (r + 3) % 12 : r, '', 1).notes.find(n => n.root)!, [x, y] = ring.P([major.a, major.b]); expect(x).toBeCloseTo(ring.ccx, 9); expect(y).toBeLessThan(ring.ccy);
      // on the way no two rows cross and no end passes the other
      for (const v of [0.2, 0.5, 0.8, 1]) { const g = bentGeometry(w, tk, v); for (const x of c.triangles) { const [p, q, s] = tri(...x.place).map(g.P), turn = (q[0] - p[0]) * (s[1] - p[1]) - (s[0] - p[0]) * (q[1] - p[1]); expect(turn * (x.place[0] === 'up' ? 1 : -1)).toBeGreaterThan(0); } }
    }
  });
});

// RR6.19, RR2E4: Beginner's one name for a chord takes the key's letter on an E♯, B♯, F♭ or C♭ root only for the key's
// own chords: F major in F♯ major is F, not E♯ (E♯ G𝄪 B♯); Fm in D♯ minor, not E♯m. E♯° (vii°) keeps E♯
import { chordOf as chordOf6 } from '../src/view/chordRead';
describe('RR2E4: Beginner never names a chord from outside the key on E♯, B♯, F♭ or C♭', () => {
  it('all 24 keys, every chord the map draws', () => {
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = { tonic: tonicName(r, k), kind: k }, scale = keySpelled(r, k);
      for (const t of homeMap(r, k).triangles.filter(x => !x.faded)) {
        const nm = beginnerChordName(t.chord.replace(/ \(.*\)$/, '').replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫'), key), c = chordOf6(nm);
        const own = !!c && c.notes.every(n => scale.includes(n.replace(/𝄪/g, '♯♯').replace(/𝄫/g, '♭♭')));
        if (c && /^(E♯|B♯|F♭|C♭)$/.test(c.root) && !own) bad.push(`${nm} in ${key.tonic}${k}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('F and Fm in F♯ major and D♯ minor; E♯° stays the key’s vii° and ii°', () => {
    for (const key of [{ tonic: 'F♯', kind: '' as const }, { tonic: 'D♯', kind: 'm' as const }]) {
      expect(beginnerChordName('E♯', key)).toBe('F');
      expect(beginnerChordName('E♯m', key)).toBe('Fm');
      expect(beginnerChordName('E♯°', key)).toBe('E♯°');
    }
    // a root players write keeps the key's letter, as charts do: A♯ (V of vi) in F♯ major, G♭m (the borrowed iv) in D♭
    expect(beginnerChordName('A♯', { tonic: 'F♯', kind: '' })).toBe('A♯');
    expect(beginnerChordName('G♭m', { tonic: 'D♭', kind: '' })).toBe('G♭m');
  });
});

// RR6.19, RR2E9 (and RR2E2 for the faded repeats): a fret of the key's own notes is named by the key, a faded repeat too:
// D♭ major's and B♭ minor's faded C𝄫 is drawn "B♭ / C𝄫", never "A♯ / C𝄫"
import { noteLines } from '../src/view/homeMap';
describe('RR2E9: every point on a fret of the key’s notes, faded or not, is drawn first by the key’s name', () => {
  it('all 24 keys, both levels that draw repeats', () => {
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const own = keySpelled(r, k).map(n => n.replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫'));
      for (const n of homeMap(r, k, 1).notes) for (const lv of ['intermediate', 'advanced'] as const) {
        const f = fret([n.a, n.b]), want = own.find(x => pc5(x) === ((f % 12) + 12) % 12), first = noteLines(n.names, f, n.used, lv, [r, k]).lines[0]?.replace(/ \(.*\)$/, '');
        if (want && first !== want) bad.push(`${tonicName(r, k)}${k} ${n.a},${n.b}: ${first}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
