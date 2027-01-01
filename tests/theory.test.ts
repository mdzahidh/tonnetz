import { describe, expect, it } from 'vitest';
import { cycle, dominantOf, keysOf, moves, triadAt, triadName, stepInterval, stepRatio } from '../src/view/theory';
import { BLUES_SCALE, COMPOSITE_EXTRA, blues, bendsOver, fitOver, markOf, practiceMoves } from '../src/models/blues';
import { spellUp, pcOf } from '../src/models/note';

const C = triadAt('up', 0, 0), Am = triadAt('dn', -1, 0);

describe('spelling by interval', () => {
  it('spells by letter, not by fret', () => {
    expect(spellUp('C', 4, 7)).toBe('G');
    expect(spellUp('C', 1, 1)).toBe('D♭');
    expect(spellUp('C', 0, 11)).toBe('C♭');
    expect(spellUp('F♯', 6, 11)).toBe('E♯');
    expect(spellUp('G♯', 6, 11)).toBe('F𝄪');
  });
});

describe('triads on the lattice', () => {
  it('names the parts', () => {
    expect(C.names).toEqual(['C', 'E', 'G']);
    expect(Am.names).toEqual(['A', 'C', 'E']);
    expect(triadName(Am)).toBe('Am');
  });
});

describe('P, R, L are reflections across the three edges', () => {
  it('from C major', () => {
    const [P, R, L] = moves(C);
    expect([triadName(P.target), P.from, P.to, P.frets]).toEqual(['Cm', 'E', 'E♭', -1]);
    expect([triadName(R.target), R.from, R.to, R.frets]).toEqual(['Am', 'G', 'A', 2]);
    expect([triadName(L.target), L.from, L.to, L.frets]).toEqual(['Em', 'C', 'B', -1]);
    expect(P.keeps).toEqual(['C', 'G']);
  });
  it('from A minor', () => {
    const [P, R, L] = moves(Am);
    expect([triadName(P.target), P.from, P.to]).toEqual(['A', 'C', 'C♯']);
    expect([triadName(R.target), R.from, R.to]).toEqual(['C', 'A', 'G']);
    expect([triadName(L.target), L.from, L.to]).toEqual(['F', 'E', 'F']);
  });
  it('each is its own inverse', () => {
    for (const t of [C, Am]) for (const [i, m] of moves(t).entries())
      expect(moves(m.target)[i].target.place).toEqual(t.place);
  });
  it('alternating P and L walks the hexatonic cycle', () => {
    expect(cycle(0, '', ['P', 'L'])).toEqual(['C', 'Cm', 'A♭', 'A♭m', 'E', 'Em']);
  });
});

describe('dominant seventh and tritone substitute', () => {
  it('to C major', () => {
    const d = dominantOf(C);
    expect(d.v7).toBe('G7');
    expect(d.notes).toEqual(['G', 'B', 'D', 'F']);
    expect(d.resolves).toEqual([['B', 'C', 1], ['F', 'E', -1]]);
    expect([d.sub, d.subNotes]).toEqual(['D♭7', ['D♭', 'F', 'A♭', 'C♭']]);
  });
  it('to A minor: the 7th falls a whole step to ♭3', () => {
    const d = dominantOf(Am);
    expect(d.v7).toBe('E7');
    expect(d.notes).toEqual(['E', 'G♯', 'B', 'D']);
    expect(d.resolves).toEqual([['G♯', 'A', 1], ['D', 'C', -2]]);
    expect(d.sub).toBe('B♭7');
  });
  it('K30: a substitute whose letter takes a double flat or an F♭ root is named as players write it', () => {
    // a half step above E♭ by letter is F♭, above A♭ it is B𝄫: players write E7 and A7, spelled from that root
    const Eb = triadAt('up', -3, 0), Ab = triadAt('up', -4, 0);
    expect(Eb.names[0]).toBe('E♭');
    expect([dominantOf(Eb).sub, dominantOf(Eb).subNotes]).toEqual(['E7', ['E', 'G♯', 'B', 'D']]);
    expect([dominantOf(Ab).sub, dominantOf(Ab).subNotes]).toEqual(['A7', ['A', 'C♯', 'E', 'G']]);
    // the half step above holds: 1 fret above the target's root
    for (const t of [Eb, Ab]) expect((pcOf(dominantOf(t).subNotes[0]) - pcOf(t.names[0]) + 12) % 12).toBe(1);
  });
});

describe('keys that contain a triad', () => {
  it('C major chord', () => {
    const k = keysOf(C);
    expect(k.major.map(x => x.key + ' ' + x.numeral)).toEqual(['C I', 'G IV', 'F V']);
    expect(k.minor.map(x => x.key + ' ' + x.numeral)).toEqual(['A III', 'E VI', 'D VII', 'F V']);
  });
  it('A minor chord', () => {
    const k = keysOf(Am);
    expect(k.major.map(x => x.key + ' ' + x.numeral)).toEqual(['G ii', 'F iii', 'C vi']);
    expect(k.minor.map(x => x.key + ' ' + x.numeral)).toEqual(['A i', 'E iv', 'D v']);
  });
  it('theoretical keys become their written twins', () => {
    const k = keysOf(triadAt('up', 8, 0));          // G♯ major: I of "G♯ major" is written A♭ major
    expect(k.major.map(x => x.key + ' ' + x.numeral)).toEqual(['A♭ I', 'E♭ IV', 'C♯ V']);
  });
});

// The dominant 7th's resolution, as common-practice voice leading teaches it: the leading tone rises a half step to
// the root and the 7th falls by step to the 3rd (a half step to major's 3rd, a whole step to minor's ♭3); voiced as
// a diminished 5th the tritone closes inward, as an augmented 4th it opens outward. G7 → C: B → C (+1), F → E (−1);
// G is held (V's root is I's 5th); D may go to E (+2) or C (−2), equal in frets, and either way every note of C
// sounds (with G held: G C E E or G C C E). The table takes D → E; four-part textbooks prefer D → C (the root
// doubled, not the 3rd). The table is not drawn in the app (only these lines read it), so the tie is noted here, not
// shown. E7 → Am: G♯ → A (+1), D → C (−2), E held; the table's B → C doubles the 3rd, where the textbook line is
// B → A (2 down to 1). (RB10)
describe('V7 → I and V7 → i: each voice of the dominant 7th, by step', () => {
  it('G7 → C and E7 → Am', () => {
    expect(dominantOf(C).voices.map(v => `${v.from}→${v.to} ${v.frets}`)).toEqual(['G→G 0', 'B→C 1', 'D→E 2', 'F→E -1']);
    expect(dominantOf(Am).voices.map(v => `${v.from}→${v.to} ${v.frets}`)).toEqual(['E→E 0', 'G♯→A 1', 'B→C 1', 'D→C -2']);
  });
});

// The 12-bar blues in A, as it is played and taught: three dominant 7ths, I7 IV7 V7 (A7 D7 E7), in the standard
// form with the turnaround on V7 in bar 12; the lead's blues scale is 1 ♭3 4 ♭5 5 ♭7 (A C D E♭ E G).
describe('the 12-bar blues in A: its chords, form and scale', () => {
  const b = blues('A'), scale = BLUES_SCALE.map(b.note), penta = scale.filter(n => n.degree !== '♭5');
  const comp = [...scale, ...COMPOSITE_EXTRA.map(b.note)];
  it('chords and form', () => {
    expect(b.chords.map(c => c.name)).toEqual(['A7', 'D7', 'E7']);
    expect(b.chords.map(c => c.tones.join(' '))).toEqual(['A C♯ E G', 'D F♯ A C', 'E G♯ B D']);
    expect(b.form.map(c => c.numeral).join(' ')).toBe('I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7');
    expect(scale.map(n => n.name).join(' ')).toBe('A C D E♭ E G');
  });
  // "fits" = a chord tone of the dominant 7th or its 9th (the 1, 3, 5, 7, 9 of the app's harmonic reading). The minor
  // pentatonic A C D E G: over A7 (A C♯ E G) A, E, G (C is the blue ♭3, D the 4th); over D7 (D F♯ A C) D, A, C and E
  // the 9th (G is the 11th, the avoid note over a dominant 7th); over E7 (E G♯ B D) E and D (A the 11th, C the ♭13, G
  // the blue ♭3). The harmonic numbers over D7: A is D's 3rd harmonic (its 5th), C the 7th, D the 1st, E the 9th.
  it('the pentatonic notes that are chord tones or the 9th: 3 on I, 4 on IV, 2 on V', () => {
    expect(b.chords.map(c => penta.filter(n => fitOver(n, c) !== null).length)).toEqual([3, 4, 2]);
    expect(penta.map(n => fitOver(n, b.chords[1]))).toEqual([3, 7, 1, 9, null]);   // A C D E G over D7
  });
  // A bend starts on a note that is not a chord tone of the chord under it and lands, a half or whole step up, on
  // one that is: over A7, C → C♯ (the blue ♭3 curled to the 3rd) and D → E (4 to 5); over E7, G → G♯ (its ♭3 to its
  // 3rd). One more over I7 starts on a chord tone: G → A, the ♭7 bent up to the root, the strongest arrival. With the major pentatonic's notes, the 6 bent a
  // half step to the ♭7 of each chord: F♯ → G over A7, B → C over D7, C♯ → D over E7.
  it('the bends over each chord, the blues bends and the major pentatonic’s 6 → ♭7', () => {   // (not all on a chord tone: RB10)
    const fmt = (i: number, ns = scale) => bendsOver(b.chords[i], ns).map(x => `${x.from.name}→${x.to}`);
    expect(fmt(0)).toEqual(['C→C♯', 'D→E', 'G→A']);
    expect(fmt(2)).toContain('G→G♯');
    expect(fmt(0, comp)).toContain('F♯→G');      // the Blues Bend over A7
    expect(fmt(1, comp)).toContain('B→C');       // over D7
    expect(fmt(2, comp)).toContain('C♯→D');      // over E7
  });
});

// The moves players use over each chord, in the app's order. The moves themselves come from the bends above plus
// holds and slides; not every bend lands on a chord tone (C → D, ♭3 → 4, over A7 and G → A over E7 are marked X,
// RB10); the order is a convention drawn from common blues teaching, not a
// count from a corpus, and this test only keeps it stable.
describe('moves as played over each chord of a blues in A, in the app’s order (a convention)', () => {
  const show = (r: string, i: number) => practiceMoves(r, blues(r).chords[i]).map(x => `${x.kind} ${x.from}→${x.to} ${x.fromI}→${x.toI}${x.harmonic === null ? 'X' : x.harmonic}`);
  it('over A7', () => expect(show('A', 0)).toEqual(['curl C→C♯ ♭3→35', 'bend D→E 4→53', 'bend G→A ♭7→11',
    'slide D→E 4→53', 'slide G→A ♭7→11', 'bend F♯→G 6→♭77', 'bend B→C♯ 2→35', 'bend C→D ♭3→4X']));
  it('over D7: hold the C; the Blues Bend B → C', () => expect(show('A', 1)).toEqual(['bend G→A ♭7→13', 'hold C→C ♭3→♭37', 'bend D→E 4→59',
    'slide F→F♯ ♭6→65', 'bend B→C 2→♭37']));
  it('over E7', () => expect(show('A', 2)).toEqual(['curl G→G♯ ♭7→75', 'bend D→E 4→51', 'bend C→D ♭3→47', 'slide F→E ♭6→51', 'bend G→A ♭7→1X']));
  it('spells from the root in any key', () => expect(show('E♭', 0)[0]).toBe('curl G♭→G ♭3→35'));
});

describe('practiceMoves: intervals from the chord', () => {
  const ci = (k: number) => practiceMoves('A', blues('A').chords[k]).map(m => m.chordI && `${m.chordI.from}→${m.chordI.to}`);
  it('is the same count as the key over I7', () => expect(ci(0).every(x => x === null)).toBe(true));
  it('shows each chord’s own ♭3 → 3', () => {
    expect(ci(1)[3]).toBe('♭3→3');   // F → F♯ over D7
    expect(ci(2)[0]).toBe('♭3→3');   // G → G♯ over E7
  });
});

describe('practiceMoves: the main reason for each move', () => {
  const rs = (k: number) => practiceMoves('A', blues('A').chords[k]).map(m => m.reason);
  // RR4.7 (RRB3): the area is the blue 7th (its standard name); the 7th harmonic is one explanation of it, not a
  // reason a player bends. A chord tone held at its fret (the IV's ♭7) has nothing between the frets: no tag
  it('over A7', () => expect(rs(0)).toEqual(['blue 3rd', 'resolve', null, 'blue 5th', null, 'blue 7th', 'blue 3rd', 'tension']));
  it('over D7', () => expect(rs(1)).toEqual(['resolve', null, null, 'blue 3rd', 'blue 7th']));
  it('in every key: no move is tagged "7th harmonic", a held chord tone has no tag, and no Beginner line names a harmonic', () => {
    for (const root of ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭']) for (const c of blues(root).chords) for (const m of practiceMoves(root, c)) {
      expect(m.reason, `${root} ${c.name}`).not.toBe('7th harmonic');
      if (m.kind === 'hold') { expect(m.reason).toBeNull(); expect(c.tones).toContain(m.to); }
      expect(m.why.split(' | ')[0], `${root} ${c.name}`).not.toMatch(/harmonic/);
    }
  });
  it('over E7', () => expect(rs(2)).toEqual(['blue 3rd', null, 'resolve', 'resolve', 'tension']));
  // RR5.8 (RSB6): a note fits a chord when it is its root, 3rd, 5th, ♭7 or 9th (markOf). Over A7 the bend G → A
  // starts on the ♭7; over D7 the bend D → E starts on the root; over E7 the bend D → E starts on the ♭7: none rubs,
  // so none "resolves". A7's 4 → 5 (D, the 4th), D7's ♭7 → 1 (G, its 4th), E7's ♭3 → 4 (C, its ♭6) do.
  it('in all 12 roots a move tagged "resolve" starts on a note that does not fit the chord and lands on one that does; "tension" lands on one that does not', () => {
    let n = 0;
    for (const root of ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭']) for (const c of blues(root).chords) for (const m of practiceMoves(root, c)) {
      const start = markOf(m.fromPc - pcOf(c.root)), end = markOf(m.fromPc + m.frets - pcOf(c.root)), at = `${root} ${c.name} ${m.fromI} → ${m.toI}`;
      if (m.reason === 'resolve') { n++; expect(start, at).not.toBe('fit'); expect(end, at).toBe('fit'); }
      if (m.reason === 'tension') expect(end, at).toBe('rub');
    }
    expect(n).toBe(12 * 4);   // A7's 4 → 5; D7's ♭7 → 1; E7's ♭3 → 4 and ♭6 → 5
  });
});

describe('key tonics as the map spells them', () => {
  it('D♭ major, D♯ minor, G♯ minor', async () => {
    const { tonicName } = await import('../src/models/scales'), { keyDegree } = await import('../src/models/naming');
    expect([tonicName(1, ''), tonicName(3, 'm'), tonicName(8, 'm'), tonicName(10, 'm'), tonicName(6, '')]).toEqual(['D♭', 'D♯', 'G♯', 'B♭', 'F♯']);
    // numbered against the major scale (decision 2): in D♯ minor B is ♭6 and C♯ ♭7 (D♯ major has B♯ and C𝄪), not ♯♯5, ♯♯6
    expect(keyDegree('B', 3, 'm')).toBe('♭6'); expect(keyDegree('C♯', 3, 'm')).toBe('♭7');
    expect(keyDegree('D♭', 1, '')).toBe('1');
  });
});

import { readFileSync } from 'node:fs';
// RR1.3 (KB5): ii's root in a major key is a 5th under vi's root: 5/3 ÷ 3/2 = 10/9 (182¢), a syntonic comma
// (9/8 ÷ 10/9 = 81/80, 21.5¢) under the 9/8 that V needs. (A major 3rd under A would be 5/3 ÷ 5/4 = 4/3, F.)
describe('an interval on the lattice: its name agrees with its ratio', () => {
  const SEMIS: Record<string, number> = { unison: 0, 'minor 2nd': 1, 'major 2nd': 2, 'minor 3rd': 3, 'major 3rd': 4, 'perfect 4th': 5,
    'augmented 4th': 6, 'diminished 5th': 6, 'perfect 5th': 7, 'minor 6th': 8, 'major 6th': 9, 'minor 7th': 10, 'major 7th': 11 };
  it('the D of ii lies a perfect 5th under A: 10/9, 182¢, a comma of 81/80 (21.5¢) under 9/8 (204¢)', () => {
    expect(stepInterval([-2, 1], [-1, 1])).toMatchObject({ ratio: [3, 2], name: 'perfect 5th' });
    expect(stepRatio([-2, 1])).toEqual([10, 9]);
    expect(stepRatio([2, 0])).toEqual([9, 8]);
    const comma = stepInterval([-2, 1], [2, 0]);
    expect(comma.ratio).toEqual([81, 80]);
    expect(comma.cents.toFixed(1)).toBe('21.5');
    expect((1200 * Math.log2(10 / 9)).toFixed(0)).toBe('182');
  });
  it('every named step in the lattice has the size its name says, to the nearest half step', () => {
    let named = 0;
    for (let a = -4; a <= 4; a++) for (let b = -2; b <= 2; b++) {
      const iv = stepInterval([0, 0], [a, b]);
      if (!iv.name) continue;
      named++;
      expect(Math.round(iv.cents / 100) % 12, `${iv.ratio.join('/')} ${iv.name}`).toBe(SEMIS[iv.name]);
    }
    expect(named).toBeGreaterThan(14);
  });
  it('in every key ii’s root and vi’s root are spelled a 5th apart, as the widget names them', () => {
    for (const T of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) {
      const D = spellUp(T, 1, 2), A = spellUp(T, 5, 9);
      expect(('CDEFGAB'.indexOf(A[0]) - 'CDEFGAB'.indexOf(D[0]) + 7) % 7, T).toBe(4);
      expect((pcOf(A) - pcOf(D) + 12) % 12, T).toBe(7);
    }
    expect(readFileSync('src/view/keyBasics.ts', 'utf8')).not.toMatch(/a major 3rd under/);
  });
});
