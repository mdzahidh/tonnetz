import { describe, expect, it } from 'vitest';
import { boxes, chordShapeIn, fingersFor, boxShapes, fretString as fs_, shapeOf, partsOf, misvoiced as mis_, playedTwice, shapeOf as shapeOfV, oddSplit, scaleInBox as sib35, LAST_FRET, openShape, shapesInBoxes } from '../src/models/voicings';

// C major's boxes, nut first: C 0–3, A 2–6, G 4–8, E 7–10, D 9–13
const C = boxes(0, false);
const shapes = (root: number, minor: boolean) => C.map(b => chordShapeIn(b, root, minor)).join('');

describe('the shape a chord takes in a box', () => {
  it('the tonic takes the box’s own shape', () => {
    expect(C.map(b => b.shape).join('')).toBe('CAGED');
    expect(shapes(0, false)).toBe('CAGED');
  });
  it('G in C: open G, A shape, D shape (xx5787), C shape (x-10-9-7-8-7), A shape at 10', () =>
    expect(shapes(7, false)).toBe('GEDCA'));
  it('F in C: E shape at the nut (133211), D (xx3565), C (x87565), A, G', () => expect(shapes(5, false)).toBe('EDCAG'));
  it('Am in C: open Am (A shape), G, E (577555), D, C, as A minor names its boxes', () => {
    expect(shapes(9, true)).toBe('AGEDC');
    expect(boxes(9, true).map(b => b.shape).join('')).toBe('AGEDC');
  });
  it('B♭ in C, off the key: the A shape at the nut (x13331)', () => expect(shapes(10, false)[0]).toBe('A'));
});

// a chart as written, low E first ('x' muted), and the fingers guitar methods teach for it ('-' none)
const chart = (s: string) => (s.includes('-') ? s.split('-') : [...s]).map(c => (c === 'x' ? null : Number(c)));
const fingers = (s: string) => (fingersFor(chart(s)) ?? []).map(g => g ?? '-').join('');
describe('fingers on a shape, as guitarists play it', () => {
  const cases: [string, string, string][] = [
    ['C', 'x32010', '-32-1-'], ['A', 'x02220', '--123-'], ['G', '320003', '32---4'], ['E', '022100', '-231--'],
    ['D', 'xx0232', '---132'], ['Am', 'x02210', '--231-'], ['Em', '022000', '-23---'], ['Dm', 'xx0231', '---231'],
    ['C7', 'x32310', '-3241-'], ['G7', '320001', '32---1'], ['B7', 'x21202', '-213-4'], ['E7', '020100', '-2-1--'],
    ['Fmaj7', 'xx3210', '--321-'], ['Cmaj7', 'x32000', '-32---'],
    ['F (E-shape barre)', '133211', '134211'], ['Fm', '133111', '134111'], ['F7', '131211', '131211'],
    ['Bm (Am-shape barre)', 'x24432', '-13421'], ['C (A-shape barre)', 'x35553', '-12341'], ['Am (E-shape)', '577555', '134111'],
    ['F, small', 'xx3211', '--3211'], ['C, E-shape barre', '8-10-10-9-8-8', '134211'], ['G, D shape', 'xx5787', '---1243'.slice(1)],
    ['G, C shape', 'x-10-9-7-8-7', '-43121'],
    ['C, G shape without the top', '8-7-5-5-5-x', '43111-'], ['C, G shape without the bass', 'x-x-5-5-5-8', '--1114'],
    ['C, C-shape barre', 'x-8-7-5-6-5', '-43121'],
  ];
  for (const [name, frets, want] of cases) it(`${name} ${frets}: ${want}`, () => expect(fingers(frets)).toBe(want));
});

describe('shapes no hand holds', () => {
  it('the whole G-shape barre: two notes three frets past the barre', () => {
    expect(fingersFor(chart('8-7-5-5-5-8'))).toBeNull();
    expect(fingersFor(chart('13-12-10-10-10-13'))).toBeNull();
  });
  it('so F, in the box at frets 9–13 (C major’s D box, F’s G shape), leads with 13-12-10-10-10-x (4 3 1 1 1)', async () => {
    const { boxes, boxVoicings, fretString } = await import('../src/models/voicings');
    const g = boxes(0, false).find(b => b.lo === 9)!;
    const vs = boxVoicings([5, 9, 0], 5, [], g).sort((a, z) => z.midi.length - a.midi.length || a.fingers - z.fingers);
    expect(vs.map(fretString)).not.toContain('13-12-10-10-10-13');
    expect(fretString(vs[0])).toBe('13-12-10-10-10-x');
  });
});

// RR3.1 (G4): the standard open grips, the eight the playability test refused and those that led before, at the nut.
// [name, pitch classes, bass, may leave out, added notes, the grip]
const OPEN: [string, number[], number, number[], number[], string][] = [
  ['A7', [9, 1, 4, 7], 9, [4], [], 'x02020'], ['Gmaj7', [7, 11, 2, 6], 7, [2], [], '320002'], ['D6', [2, 6, 9, 11], 2, [], [11], 'xx0202'],
  ['Em6', [4, 7, 11, 1], 4, [], [1], '022020'], ['E7sus4', [4, 9, 11, 2], 4, [11], [9], '020200'], ['Bm7', [11, 2, 6, 9], 11, [6], [], 'x20202'],
  ['D°7', [2, 5, 8, 11], 2, [], [], 'xx0101'], ['D/F♯', [2, 6, 9], 6, [], [], '200232'],
  ['C', [0, 4, 7], 0, [], [], 'x32010'], ['A', [9, 1, 4], 9, [], [], 'x02220'], ['G', [7, 11, 2], 7, [], [], '320003'], ['E', [4, 8, 11], 4, [], [], '022100'],
  ['D', [2, 6, 9], 2, [], [], 'xx0232'], ['Am', [9, 0, 4], 9, [], [], 'x02210'], ['Em', [4, 7, 11], 4, [], [], '022000'], ['Dm', [2, 5, 9], 2, [], [], 'xx0231'],
  ['C7', [0, 4, 7, 10], 0, [7], [], 'x32310'], ['G7', [7, 11, 2, 5], 7, [2], [], '320001'], ['E7', [4, 8, 11, 2], 4, [11], [], '020100'], ['D7', [2, 6, 9, 0], 2, [9], [], 'xx0212'],
  ['Cmaj7', [0, 4, 7, 11], 0, [7], [], 'x32000'], ['Am7', [9, 0, 4, 7], 9, [4], [], 'x02010'], ['Em7', [4, 7, 11, 2], 4, [11], [], '020000'], ['Dm7', [2, 5, 9, 0], 2, [9], [], 'xx0211'],
  ['Amaj7', [9, 1, 4, 8], 9, [4], [], 'x02120'], ['Dmaj7', [2, 6, 9, 1], 2, [9], [], 'xx0222'], ['Emaj7', [4, 8, 11, 3], 4, [11], [], '021100'],
  ['C/E', [0, 4, 7], 4, [], [], '032010'], ['C/G', [0, 4, 7], 7, [], [], '332010'], ['G/B', [7, 11, 2], 11, [], [], 'x20003'],
];
describe('G4: the standard open grips lead at the nut', () => {
  for (const [name, pcs, bass, opt, up, want] of OPEN) it(`${name} ${want}, in a box at the nut to fret 3 or 4`, () => {
    for (const hi of [3, 4]) expect(fs_(boxShapes(pcs, bass, opt, { shape: '', lo: 0, hi }, { upper: up, tension: [], guide: [] })[0])).toBe(want);
  });
  it('an open string rings between two fretted notes (A7 x02020: 2 and 3); never under a barre', () => {
    expect(fingers('x02020')).toBe('--2-3-');
    expect(fingers('xx0101')).toBe('---1-2');
    expect(fingersFor(chart('131011'))).toBeNull();          // F7 with an open G under the index
  });
  it('the fingers never cross: x10331 (the 2 on the 1st string behind the 3 and the 4) and 310031 have no fingering', () => {
    expect(fingersFor(chart('x10331'))).toBeNull();
    expect(fingersFor(chart('310031'))).toBeNull();
    expect(fingers('x02420')).not.toBe('');                  // Aadd9: the 2 on the next string, two frets behind the 3
    expect(fingers('xx2453')).toBe('--1342');                // the D-form minor
  });
});

// RR3.2 (G5): no barre with notes two frets past it on both of its sides (Cmaj7 875557, A♭maj7 431113)
import { CHORD_TYPES } from '../src/models/chordTypes';
describe('G5: no fingering a hand cannot hold', () => {
  it('875557 and 431113 have no fingering; the dominant form 875556 has one (4 3 1 1 1 2)', () => {
    expect(fingersFor(chart('875557'))).toBeNull();
    expect(fingersFor(chart('431113'))).toBeNull();
    expect(fingers('875556')).toBe('431112');
  });
  it('so Cmaj7 in C major’s G box (frets 4–8) leads with the top-string form, xxx557', () => {
    const g = boxes(0, false).find(b => b.lo === 4)!;
    expect(fs_(boxShapes([0, 4, 7, 11], 0, [7], g)[0])).toBe('xxx557');
  });
  it('over the 21 chord types on 12 roots, in every box of every key, no shape reaches past a barre on both sides', () => {
    const wins = new Map<string, ReturnType<typeof boxes>[0]>();
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const b of boxes(k, m)) wins.set(`${b.lo}-${b.hi}`, b);
    const bad: string[] = [];
    for (const b of wins.values()) for (let r = 0; r < 12; r++) for (const t of CHORD_TYPES) {
      const pcs = [...new Set(t.tones.map(x => (r + x[2]) % 12))], opt = pcs.length >= 4 && pcs.includes((r + 7) % 12) ? [(r + 7) % 12] : [];
      for (const v of boxShapes(pcs, r, opt, b)) {
        const g = fingersFor(v.frets)!, on1 = g.flatMap((k, s) => (k === 1 ? [s] : []));
        if (on1.length < 2) continue;
        const bf = v.frets[on1[0]]!, past = (s: number) => v.frets[s] !== null && v.frets[s]! - bf >= 2;
        if ([0, 1, 2, 3, 4, 5].some(s => s < on1[0] && past(s)) && [0, 1, 2, 3, 4, 5].some(s => s > on1[on1.length - 1] && past(s))) bad.push(`${r}${t.sym} ${fs_(v)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

// RR3.3 (G6): a shape is named from where its roots lie (CAGED: E 6 4 1, D 4 2, C 5 2, A 5 3, G 6 3 1)
const shapeOfChart = (s: string, root: number, minor = false) => {
  const fr = chart(s), midi = fr.flatMap((f, i) => (f === null ? [] : [[40, 45, 50, 55, 59, 64][i] + f]));
  return shapeOf({ frets: fr, midi, pos: 0, fingers: 0, barre: null }, root, minor);
};
describe('G6: a shape is named from where its roots lie', () => {
  const cases: [string, string, number, boolean, string][] = [
    ['F, the top of the E shape', 'xx3211', 5, false, 'E'], ['G, the top of the E shape', 'xx5433', 7, false, 'E'], ['Am, the top of the E shape', 'xx7555', 9, true, 'E'],
    ['D', 'xx0232', 2, false, 'D'], ['G in its D shape', 'xx5787', 7, false, 'D'], ['F, E-shape barre', '133211', 5, false, 'E'], ['Bm, A-shape barre', 'x24432', 11, true, 'A'],
    ['G', '320003', 7, false, 'G'], ['C', 'x32010', 0, false, 'C'], ['G in its C shape', 'x-10-9-7-8-7', 7, false, 'C'], ['G in its A shape', 'x-10-12-12-12-10', 7, false, 'A'],
    ['C/E', '032010', 0, false, 'C'], ['C/G', '332010', 0, false, 'C'], ['G/B', 'x20003', 7, false, 'G'], ['Bm in its E shape', '799777', 11, true, 'E'],
    ['C, G shape without the top', '8-7-5-5-5-x', 0, false, 'G'], ['Dm', 'xx0231', 2, true, 'D'], ['Em', '022000', 4, true, 'E'], ['Am', 'x02210', 9, true, 'A'],
    // a tie between two shapes is decided by which way the hand reaches from the root (the fresh read of RR3, RNA1)
    ['Em7, the D form', 'xx2433', 4, true, 'D'], ['B7, the A form', 'x24242', 11, false, 'A'], ['Bø7, the A form', 'x2323x', 11, true, 'A'],
    ['C7, the A form', 'x35353', 0, false, 'A'], ['Fm, the top of the E shape', 'xx3111', 5, true, 'E'],
  ];
  for (const [name, s, r, m, want] of cases) it(`${name} ${s}: the ${want} shape`, () => expect(shapeOfChart(s, r, m)).toBe(want));
});

// RR3.5 (G8, G9, G10, G13): the grips and fingerings players use, from chords as typed
import { readChord, readChord as rc11, SYMBOLS } from '../src/models/chordText';
const firstIn = (name: string, lo: number, hi: number) => {
  const r = readChord(name); if (!r.ok) throw new Error(name);
  const p = partsOf(r.chord), v = boxShapes(p.pcs, p.bass, p.optional, { shape: '', lo, hi }, p.voice)[0];
  return v ? fs_(v) : 'none';
};
describe('G8, G9, G10, G13: the grips and fingerings players use', () => {
  const GRIPS: [string, number, number, string][] = [
    // (C9: the full grip x32333, the ring finger across the top three strings, once it could be fingered (RR2F3, RR2F7);
    // x3233x is the next shape in the box, below)
    ['Cadd9', 0, 3, 'x32030'], ['Asus4', 0, 4, 'x02230'], ['Esus4', 0, 4, '022200'], ['C9', 0, 3, 'x32333'], ['A13', 0, 4, 'x02022'],
    ['B7', 0, 4, 'x21202'], ['E6', 0, 4, '022120'], ['A6', 0, 4, 'x02222'], ['Fmaj7', 0, 3, 'xx3210'],
    ['Bm7b5', 1, 4, 'x2323x'], ['Bm7b5', 2, 5, 'x2323x'], ['Cm7b5', 2, 6, 'x3434x'], ['Bm7b5', 6, 10, '7877xx'],
  ];
  for (const [name, lo, hi, want] of GRIPS) it(`${name} in frets ${lo}–${hi}: ${want} first`, () => expect(firstIn(name, lo, hi)).toBe(want));
  it('a tension sits above the 3rd and 7th and an added note is not next to the bass: no x30310 (C9), x04020 (A13), x30010 (Cadd9)', () => {
    for (const [name, bad] of [['C9', 'x30310'], ['A13', 'x04020'], ['Cadd9', 'x30010']]) expect(firstIn(name, 0, 4)).not.toBe(bad);
  });
  const FINGERS: [string, string][] = [['xx0211', '---211'], ['x02222', '--1111'], ['xx0233', '---134'], ['7877xx', '1211--'], ['x21202', '-213-4']];
  for (const [frets, want] of FINGERS) it(`${frets} is fingered ${want}`, () => expect(fingers(frets)).toBe(want));
});

// RR3.6 (G11, decision 9): the shell grips, the 5th string muted, from Intermediate
describe('G11: the shell grips are offered from Intermediate', () => {
  const offered = (name: string, lo: number, hi: number, shells: boolean) => {
    const r = readChord(name); if (!r.ok) throw new Error(name);
    const p = partsOf(r.chord);
    return boxShapes(p.pcs, p.bass, p.optional, { shape: '', lo, hi }, p.voice, shells).map(fs_);
  };
  for (const [name, lo, hi, grip] of [['G7', 2, 6, '3x343x'], ['Gmaj7', 2, 6, '3x443x'], ['Gm7', 2, 6, '3x333x'], ['Bm7b5', 6, 10, '7x776x']] as [string, number, number, string][])
    it(`${name}: ${grip} among the shapes in frets ${lo}–${hi} from Intermediate, not at Beginner`, () => {
      expect(offered(name, lo, hi, true)).toContain(grip);
      expect(offered(name, lo, hi, false)).not.toContain(grip);
    });
  it('a shell is a standard grip, its 5th string muted; its fingers: 1 on the root (muting the 5th string)', () => {
    expect(fingersFor(chart('3x343x'))?.[0]).toBe(1);
  });
});

// the fresh read of RR3 (RNA2, RNA3): a shape that breaks the rules of voicing is offered only if players are taught it
import { standardness, isStandard, MOVABLE_GRIPS } from '../src/models/grips';
describe('RNA2, RNA3: no badly voiced shape is offered unless it is a taught grip', () => {
  it('C13 in C major’s box at frets 4–8: 857556 (its 9 on the bass, its 13 under the 3rd and 7th) is not offered', () => {
    const r = readChord('C13'); if (!r.ok) throw new Error('C13');
    const p = partsOf(r.chord), g = boxes(0, false).find(b => b.lo === 4)!;
    expect(boxShapes(p.pcs, p.bass, p.optional, g, p.voice, true).map(fs_)).not.toContain('857556');
  });
  it('over the 21 chord types on 12 roots in every box of every key, every shape offered is well voiced or taught', () => {
    const wins = new Map<string, ReturnType<typeof boxes>[0]>();
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const b of boxes(k, m)) wins.set(`${b.lo}-${b.hi}`, b);
    const bad: string[] = [], ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
    for (const b of wins.values()) for (const root of ROOTS) for (const t of CHORD_TYPES) {
      const r = readChord(root + t.sym); if (!r.ok) continue;
      const p = partsOf(r.chord);
      for (const v of boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true)) if (mis_(v, p.voice) && !standardness(v.frets)) bad.push(`${root}${t.sym} ${fs_(v)}`);
    }
    expect(bad).toEqual([]);
  });
});

// the fresh read of RR3 (RNA5, RNA6, RNA8): grips and fingerings as methods teach them
describe('RNA5, RNA6, RNA8: grips and fingerings, as methods teach them', () => {
  const inG = (name: string) => { const r = readChord(name); if (!r.ok) throw new Error(name);
    const p = partsOf(r.chord); return boxShapes(p.pcs, p.bass, p.optional, boxes(0, false).find(b => b.lo === 4)!, p.voice, true).map(fs_); };
  it('the whole G-form barre does not lead in C major’s box at frets 4–8 (C7 875556, C6 875555, Cadd9 87575x)', () => {
    expect(inG('C7')[0]).not.toBe('875556'); expect(inG('C6')[0]).not.toBe('875555'); expect(inG('Cadd9')[0]).not.toBe('87575x');
  });
  // (320202, Gmaj9: as the G family is held, middle, index, then ring and little on the treble side, RR2F8)
  const F: [string, string][] = [['3x333x', '2-333-'], ['x32333', '-21333'], ['8-10-8-9-8-9', '131214'], ['320202', '21-3-4'],
    // V2T17: the three-finger forms with the 5th on top
    ['3x3433', '2-3411'], ['5x5655', '2-3411'], ['3x3333', '2-3333'],
    // RNA11: as the charts give them
    ['xxx557', '---113'], ['x-x-10-12-10-12', '--1314'], ['022200', '-234--'], ['xx0230', '---13-'], ['x32033', '-21-34']];
  for (const [fr, want] of F) it(`${fr} is fingered ${want}`, () => expect(fingers(fr)).toBe(want));
  it('RNA10: the grips every chart has lead where they fit: Fadd9 at the nut is xx3213, not 1030xx; C6 x32210', () => {
    const lead = (name: string, lo: number) => { const r = readChord(name); if (!r.ok) throw new Error(name);
      const p = partsOf(r.chord); return boxShapes(p.pcs, p.bass, p.optional, boxes(0, false).find(b => b.lo === lo)!, p.voice).map(fs_)[0]; };
    expect(lead('Fadd9', 0)).toBe('xx3213');
    expect(lead('C6', 0)).toBe('x32210');
    for (const g of ['xx3213', 'x3243x', '8-x-8-9-10-x', 'x32033', 'x32210']) expect(isStandard(chart(g)), g).toBe(true);
  });
});

import { chordScale as cs11, triadsIn } from '../src/models/chordScale';
import { NAMES as N11 } from '../src/core/cd';
describe('the neck: triads, the box at the nut, grips (RR6.11)', () => {
  const get = (s: string) => { const r = rc11(s); if (!r.ok) throw new Error(s); return r.chord; };
  it('R7F3: only where the home chord’s shape would need frets below the nut is it sent an octave up: B, Bm, C♯m, F♯m, G♯m', () => {
    const up: string[] = [];
    for (let r = 0; r < 12; r++) for (const m of [false, true]) for (const b of boxes(r, m)) if (b.up) up.push(N11[r] + (m ? 'm' : ''));
    expect(up.sort()).toEqual(['A♭m', 'B', 'Bm', 'C♯m', 'F♯m'].sort());
    expect(boxes(2, false).find(b => b.shape === 'D')!.up).toBeUndefined();          // the open D, xx0232
  });
  it('R7F15: in the box at the nut, the G string’s 4th fret is left to the open B string', () => {
    const nut = boxes(4, true).find(b => b.lo === 0)!;
    expect(playedTwice(3, 4, nut)).toBe(true);
    expect(playedTwice(3, 2, nut)).toBe(false);
    expect(playedTwice(0, 3, nut)).toBe(false);
  });
  it('R7F9 (decision 24): an 11th is voiced without its 3rd, and a minor 13th may leave out its 11', () => {
    expect(partsOf(get('C11')).pcs).not.toContain(4);
    expect(partsOf(get('Cm13')).optional).toContain(5);
    for (const name of ['G11', 'Cm13', 'A11', 'Dm13']) {
      const c = get(name), p = partsOf(c);
      const any = boxes(0, false).some(b => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true).length > 0);
      expect(any, name).toBe(true);
    }
  });
  it('R7F11: a grip whose roots fit two shapes is named for the box it is played in (C6 87798x in the E box: E)', () => {
    expect(shapeOf({ frets: [8, 7, 7, 9, 8, null] } as never, 0, false, 'E')).toBe('E');
  });
  it('R7F12: the taught movable grips are standard: C7 x3231x, Cm6 x3121x, Gmaj7 xx5432', () => {
    expect(isStandard([null, 3, 2, 3, 1, null])).toBe(true);
    expect(isStandard([null, 3, 1, 2, 1, null])).toBe(true);
    expect(isStandard([null, null, 5, 4, 3, 2])).toBe(true);
  });
  it('R7F2: a chord with no seven-note scale still holds its triads: C°7 holds four diminished triads', () => {
    const c = get('Cdim7');
    expect(triadsIn(c, cs11(c, { tonic: 'C', kind: '' })).map(t => t.name)).toEqual(['C°', 'E♭°', 'G♭°', 'B𝄫°']);
  });
});

// RR6.20 (review RR7.1, second round, pass F): the neck, as a guitarist checks it
const ROOT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
/** the diatonic triads and 7th chords of a key (and V, V7 in minor), by name */
const diatonic = (k: number, minor: boolean) => {
  const deg: [number, string][] = minor
    ? [[0, 'm7'], [2, 'm7b5'], [3, 'maj7'], [5, 'm7'], [7, 'm7'], [8, 'maj7'], [10, '7'], [7, '7'], [0, 'm'], [3, ''], [5, 'm'], [7, ''], [8, ''], [10, '']]
    : [[0, 'maj7'], [2, 'm7'], [4, 'm7'], [5, 'maj7'], [7, '7'], [9, 'm7'], [11, 'm7b5'], [0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm']];
  return deg.map(([d, q]) => ROOT_NAMES[(k + d) % 12] + q);
};
/** the open E, A and D forms (major, minor, 7, m7, maj7, 6, m6, sus): a grip that is one of them moved up the neck,
 *  whole or with strings muted (5x565x is E7 020100 at fret 5 without its 5th and 1st strings), is that form */
const OPEN_FORMS: [string, string[]][] = [
  ['E', ['022100', '022000', '020100', '020000', '021100', '022120', '022020', '022200', '020200']],
  ['A', ['x02220', 'x02210', 'x02020', 'x02010', 'x02120', 'x02222', 'x02212', 'x02230', 'x02200']],
  ['D', ['xx0232', 'xx0231', 'xx0212', 'xx0211', 'xx0222', 'xx0202', 'xx0201', 'xx0233', 'xx0230']],
];
const formOf = (fr: (number | null)[]) => {
  for (const [form, ts] of OPEN_FORMS) for (const t of ts.map(chart)) {
    const s0 = t.findIndex(f => f !== null), r = fr[s0];
    if (r === null || r < 1 || fr.findIndex(f => f !== null) !== s0) continue;
    if (fr.every((f, s) => f === null || (t[s] !== null && f === t[s]! + r))) return form;
  }
  return null;
};
import { pcOf } from '../src/models/note';
describe('RR2F1: a grip is named by its form, never by the box it sits in', () => {
  const named = (name: string, k: number, minor: boolean) => {
    const r = readChord(name); if (!r.ok) throw new Error(name);
    const c = r.chord, p = partsOf(c), root = pcOf(c.root), mc = c.formula.includes('♭3') && !c.formula.includes('3');
    return boxes(k, minor).flatMap(b => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true)
      .map(v => [fs_(v), shapeOfV(v, root, mc, chordShapeIn(b, root, mc))!] as const));
  };
  it('the review’s cases: 242222 F♯m7 E, x24342 Bmaj7 A, 5x565x A7 E, 5x555x Am7 E, 7877xx Bm7♭5 E, x2323x A, xx2434 E7 D', () => {
    const cases: [string, number, boolean, string, string][] = [
      ['F♯m7', 9, false, '242222', 'E'], ['Bmaj7', 11, false, 'x24342', 'A'], ['A7', 2, true, '5x565x', 'E'], ['Am7', 0, false, '5x555x', 'E'],
      ['Dm7', 0, false, '10-x-10-10-10-x', 'E'], ['Bm7b5', 0, false, 'x2323x', 'A'], ['Bm7b5', 0, false, '7877xx', 'E'], ['Bm7b5', 0, false, '7x776x', 'E'],
      ['E7', 4, false, 'xx2434', 'D'], ['G9', 0, false, 'x-10-9-10-10-x', 'C'],
    ];
    for (const [name, k, m, grip, want] of cases) {
      const got = named(name, k, m).filter(([g]) => g === grip);
      expect(got.length, `${name} ${grip} offered`).toBeGreaterThan(0);
      for (const [, n] of got) expect(n, `${name} ${grip}`).toBe(want);
    }
  });
  it('in all 24 keys, every box: a diatonic chord’s grip has one name, and an E, A or D form moved up the neck is never called G or C', () => {
    const names = new Map<string, Set<string>>(), wrong: string[] = [];
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const name of diatonic(k, m)) for (const [g, n] of named(name, k, m)) {
      const id = `${name} ${g}`;
      if (!names.has(id)) names.set(id, new Set());
      names.get(id)!.add(n);
      const f = formOf(chart(g));
      if (f && f !== n) wrong.push(`${id}: ${n}, the ${f} form`);
    }
    expect(wrong).toEqual([]);
    expect([...names].filter(([, s]) => s.size > 1).map(([id, s]) => `${id}: ${[...s].join('/')}`)).toEqual([]);
  });
});

describe('RR2F2, RR2F3, RR2F5–RR2F8, RR2F15: the chart grips are offered, and fingered as charts finger them', () => {
  /** the shapes offered for a chord in a key's box (by its shape name), from Intermediate (shells on) or at Beginner */
  const inBox = (name: string, k: number, minor: boolean, box: string, shells = true) => {
    const r = readChord(name); if (!r.ok) throw new Error(name);
    const p = partsOf(r.chord), b = boxes(k, minor).find(x => x.shape === box)!;
    return boxShapes(p.pcs, p.bass, p.optional, b, p.voice, shells).map(fs_);
  };
  it('RR2F2: the open Csus4 x33011 leads in C major’s C box, the open Gsus4 330013 in G major’s G box', () => {
    expect(inBox('Csus4', 0, false, 'C')[0]).toBe('x33011');
    expect(inBox('Gsus4', 7, false, 'G')[0]).toBe('330013');
    expect(isStandard(chart('3x0013'))).toBe(true);
    expect(fingers('x33011')).toBe('-34-11');
    expect(fingers('330013')).toBe('23--14');
  });
  it('RR2F2: a suspended 4th or 2nd is no added note: on 12 roots, sus4, sus2, 7sus4 and 9sus4 keep it off the list a voicing must keep off the bass', () => {
    for (const root of ROOT_NAMES) for (const [t, k] of [['sus4', 5], ['sus2', 2], ['7sus4', 5], ['9sus4', 5]] as [string, number][]) {
      const r = readChord(root + t); if (!r.ok) throw new Error(root + t);
      const p = partsOf(r.chord), sus = (pcOf(r.chord.root) + k) % 12;
      expect(p.voice.upper, root + t).not.toContain(sus);
      expect(p.voice.tension, root + t).not.toContain(sus);
    }
  });
  it('RR2F3: every movable grip on the list can be held at some fret (none is listed and never drawn)', () => {
    const never = MOVABLE_GRIPS.filter(t => ![...Array(12).keys()].some(i => {
      const fr = t.map(o => (o === null ? null : i + 1 + o));
      return fr.every(f => f === null || f >= 1) && fingersFor(fr) !== null;
    }));
    expect(never.map(t => chart(t.map(o => (o === null ? 'x' : String(o))).join('-')).join(','))).toEqual([]);
  });
  it('RR2F3: C6 in C major’s A box is x35555, the ring finger across the top four strings (1 3 3 3 3), not x32253', () => {
    expect(inBox('C6', 0, false, 'A')[0]).toBe('x35555');
    expect(fingers('x35555')).toBe('-13333');
    expect(inBox('C6', 0, false, 'A')).not.toContain('x32253');
  });
  it('RR2F5 (decision 24): the 11th and the 9sus4 take the bar grip x3333x (B♭/C) on every root, first in a box that holds it', () => {
    for (let k = 0; k < 12; k++) for (const t of ['11', '9sus4']) {
      const name = ROOT_NAMES[k] + t, f = (k - 9 + 12) % 12 || 12;      // the root's fret on the 5th string
      const grip = f > 9 ? `x-${f}-${f}-${f}-${f}-x` : `x${f}${f}${f}${f}x`;
      const wins = [...new Map([false, true].flatMap(m => [...Array(12).keys()].flatMap(key => boxes(key, m))).map(b => [`${b.lo}-${b.hi}`, b])).values()]
        .filter(b => b.lo >= 1 && b.lo <= f && b.hi >= f);
      expect(wins.length, name).toBeGreaterThan(0);
      const r = readChord(name); if (!r.ok) throw new Error(name);
      const p = partsOf(r.chord);
      for (const b of wins) expect(fs_(boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true)[0]), `${name} in frets ${b.lo}–${b.hi}`).toBe(grip);
    }
    expect(inBox('C11', 0, false, 'C')[0]).toBe('x3333x');
  });
  it('RR2F6: an add11 keeps its 3rd, as an add4 does: on 12 roots the same shapes; Cadd11 x32011, Gadd11 320013 at the nut', () => {
    for (const root of ROOT_NAMES) {
      const a = readChord(root + 'add11'), b = readChord(root + 'add4'); if (!a.ok || !b.ok) throw new Error(root);
      expect(partsOf(a.chord).pcs, root).toContain((pcOf(a.chord.root) + 4) % 12);
      for (const bx of boxes(0, false)) {
        const pa = partsOf(a.chord), pb = partsOf(b.chord);
        expect(boxShapes(pa.pcs, pa.bass, pa.optional, bx, pa.voice, true).map(fs_), root).toEqual(boxShapes(pb.pcs, pb.bass, pb.optional, bx, pb.voice, true).map(fs_));
      }
    }
    expect(inBox('Cadd11', 0, false, 'C')[0]).toBe('x32011');
    expect(inBox('Gadd11', 7, false, 'G')[0]).toBe('320013');
    const c11 = readChord('C11'); if (!c11.ok) throw new Error('C11');
    expect(partsOf(c11.chord).pcs).not.toContain(4);                 // the dominant 11th still leaves out its 3rd
  });
  it('RR2F7: the 13th with the 5th string muted (G13 3x345x, C13 8x8-9-10-x, B♭13 6x678x) leads its box from Intermediate', () => {
    expect(inBox('G13', 0, false, 'A')[0]).toBe('3x345x');
    expect(inBox('C13', 5, false, 'A')[0]).toBe('8-x-8-9-10-x');
    expect(inBox('B♭13', 5, false, 'C')[0]).toBe('6x678x');
    expect(inBox('G13', 0, false, 'A', false)).not.toContain('3x345x');
  });
  it('RR2F7: a taught grip that lost its bass string to another shape is offered after it: Cadd9 x32033, G 320033, C9 x3233x', () => {
    expect(inBox('Cadd9', 0, false, 'C')).toEqual(expect.arrayContaining(['x32030', 'x32033']));
    expect(inBox('G', 7, false, 'G')).toEqual(['320003', '320033']);
    expect(inBox('C9', 0, false, 'C')).toEqual(expect.arrayContaining(['x32333', 'x3233x']));
  });
  it('RR2F8: the G-family open chords and E7♭9 are fingered as taught', () => {
    for (const [g, want] of [['320002', '21---3'], ['320203', '21-3-4'], ['320202', '21-3-4'], ['320200', '21-3--'], ['020101', '-2-1-3']])
      expect(fingers(g), g).toBe(want);
  });
  it('RR2F15: a shape that splits the hand round open strings comes after one that keeps it together: F6/9 xx3233 before 100011', () => {
    expect(inBox('F6/9', 0, false, 'C')[0]).toBe('xx3233');
    expect(fingersFor(chart('100011'))).not.toBeNull();              // (still offered, after it)
    const wins = new Map<string, ReturnType<typeof boxes>[0]>();
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const b of boxes(k, m)) wins.set(`${b.lo}-${b.hi}`, b);
    const bad: string[] = [];
    for (const b of wins.values()) for (const root of ROOT_NAMES) for (const t of CHORD_TYPES) {
      const r = readChord(root + t.sym); if (!r.ok) continue;
      const p = partsOf(r.chord), vs = boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true);
      if (vs.length && oddSplit(vs[0]) && vs.some(v => !oddSplit(v) && !mis_(v, p.voice))) bad.push(`${root}${t.sym} ${fs_(vs[0])} in ${b.lo}–${b.hi}`);
    }
    expect(bad).toEqual([]);
  });
  it('RR2F15: the diminished 7th with its root on the 6th string, the 5th string muted (G°7 3x232x), from Intermediate', () => {
    expect(inBox('G°7', 0, false, 'C')).toContain('3x232x');
    expect(inBox('G°7', 0, false, 'C', false)).not.toContain('3x232x');
    expect(isStandard(chart('3x232x'))).toBe(true);
  });
});

describe('F35, F157: every box that is whole within 22 frets again, 12 frets up (NECK-4)', () => {
  const MAJ35 = [0, 2, 4, 5, 7, 9, 11], KEY35 = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  it('in all 24 keys: the copy is the box moved exactly 12 frets, never cut; the lowest always has one, at the 12th or 13th; none is left out that would fit', () => {
    for (let r = 0; r < 12; r++) for (const m of [false, true]) {
      const all = boxes(r, m), name = KEY35[r] + (m ? 'm' : '');
      expect(all.length, name).toBe(5);
      for (const b of all) {
        expect(!!b.again, `${name} ${b.shape}`).toBe(b.hi + 12 <= LAST_FRET);
        if (b.again) expect([b.again.shape, b.again.lo, b.again.hi], name).toEqual([b.shape, b.lo + 12, b.hi + 12]);
      }
      expect([12, 13], name).toContain(all[0].again!.lo);
    }
    expect(boxes(0, false).map(b => (b.again ? `${b.shape} ${b.again.lo}–${b.again.hi}` : b.shape)).join(', ')).toBe('C 12–15, A 14–18, G 16–20, E 19–22, D');
  });
  it('C major: the C box at 0–3 and 12–15; G major’s G box and D major’s D box at 0–4 and 12–16; D♭’s C box at 1–4 and 13–16', () => {
    const at = (r: number) => { const b = boxes(r, false)[0]; return [b.shape, b.lo, b.hi, b.again!.lo, b.again!.hi]; };
    expect(at(0)).toEqual(['C', 0, 3, 12, 15]);
    expect(at(7)).toEqual(['G', 0, 4, 12, 16]);
    expect(at(2)).toEqual(['D', 0, 4, 12, 16]);
    expect(at(1)).toEqual(['C', 1, 4, 13, 16]);
  });
  it('the neck runs to fret 22, and a box’s scale there is the scale on those frets (the dock draws the copy as the nut picture + 12)', () => {
    expect(LAST_FRET).toBe(22);
    const g = boxes(7, false)[0].again!, pcs = MAJ35.map(i => (7 + i) % 12);
    expect(sib35(pcs, g).every(([, f]) => f >= 12 && f <= 16)).toBe(true);
  });
});

describe('F310: open strings among notes up the neck, only where a box has no other shape and a player would use it (VOIC-5)', () => {
  const get = (n: string) => { const r = readChord(n); if (!r.ok) throw new Error(n); return r.chord; }, G = boxes(7, false);
  const at = (n: string, bs = G, beginner = false) => shapesInBoxes(get(n), bs, beginner).map(l => l.map(fs_));
  it('Dadd9add11 in G is x54055, at every level; Emadd9 075077; Em7 in frets 5 and up 055000', () => {
    for (const b of [false, true]) expect(at('Dadd9add11', G, b).flat()).toEqual(['x54055']);
    const all = (n: string) => Array.from({ length: 12 }, (_, k) => at(n, boxes(k, false)).flat()).flat(); expect(all('Emadd9')).toContain('075077'); expect(all('Em7')).toContain('055000');
  });
  it('in every key, for every chord the app names: a box that had a shape is as it was; each new one is playable, whole, in order from the bass up, and in one box only', () => {
    const bad: string[] = []; let n = 0;
    for (const sym of [...CHORD_TYPES.map(t => t.sym), ...SYMBOLS]) for (const r of ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) { const c = get(r + sym.replace(/♯/g, '#').replace(/♭/g, 'b')), p = partsOf(c), sev = c.formula.some(f => /^[♭𝄫]?7$/.test(f));
      for (let k = 0; k < 12; k++) { const bs = boxes(k, false), now = shapesInBoxes(c, bs, false); bs.forEach((b, i) => { const was = boxShapes(p.pcs, p.bass, p.optional, b, p.voice, true).map(fs_); if (was.length) { if (now[i].map(fs_).join() !== was.join()) bad.push(`${c.name} ${b.lo}: changed`); return; }
        for (const v of now[i]) { n++; const held = v.frets.filter((f): f is number => !!f), pcs = new Set(v.midi.map(m => m % 12)), say = (ok: boolean, why: string) => { if (!ok) bad.push(`${c.name} ${fs_(v)}: ${why}`); };
          say(v.frets.includes(0) && held.length >= 2 && held.length <= 4 && Math.max(...held) - Math.min(...held) <= 2 && v.midi.length >= 4 && !!fingersFor(v.frets), 'the hand'); say(held.every(f => f >= b.lo && f <= b.hi), 'outside its box');
          say(v.midi.every((m, j) => !j || m >= v.midi[j - 1]) && v.midi[0] % 12 === p.bass && [...pcs].every(x => p.pcs.includes(x)) && p.pcs.every(x => pcs.has(x) || sev && p.optional.includes(x)), 'its notes');
          say(now.flat().filter(w => fs_(w) === fs_(v)).length === 1, 'twice'); } }); } }
    expect(bad.slice(0, 10)).toEqual([]); expect(n).toBeGreaterThan(300);
  }, 60000);
  it('a chord with no open string in it has none, nor is one offered at the nut or past the 12th fret; at Beginner only an open chord as charts write it, or a chord with no shape at all, has one (F382)', () => {
    const p = partsOf(get('F#')); for (const b of G) expect(openShape(p, b, false)).toBe(null); expect(openShape(partsOf(get('E')), { shape: '', lo: 11, hi: 14 }, false)).toBe(null); expect(openShape(partsOf(get('E')), { shape: '', lo: 0, hi: 4 }, false)).toBe(null);
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const n of ['C', 'A', 'G', 'E', 'D', 'Am', 'Em', 'Dm', 'E7', 'A7', 'Em7', 'Cmaj7']) { const bs = boxes(k, m), q = partsOf(get(n)), was = bs.map(b => boxShapes(q.pcs, q.bass, q.optional, b, q.voice, false).map(fs_)), now = shapesInBoxes(get(n), bs, true);
      now.forEach((l, i) => { if (was[i].length) expect(l.map(fs_), `${n} in ${k}`).toEqual(was[i]); else for (const v of l) expect(standardness(v.frets), `${n} in ${k}: ${fs_(v)}`).toBe(2); }); }
  });
  it('a Beginner has the open chord wherever the other levels have it: E in G♭ is 022100, never only x76454 (F382)', () => {
    for (let k = 0; k < 12; k++) for (const m of [false, true]) for (const [n, grip] of [['C', 'x32010'], ['A', 'x02220'], ['G', '320003'], ['E', '022100'], ['D', 'xx0232'], ['Am', 'x02210'], ['Em', '022000'], ['Dm', 'xx0231']]) {
      const has = (b: boolean) => at(n, boxes(k, m), b).flat().includes(grip); expect(has(true), `${n} in ${k}${m ? 'm' : ''}`).toBe(has(false)); }
    expect(at('E', boxes(6, false), true)[0]).toEqual(['022100']);
  });
});
