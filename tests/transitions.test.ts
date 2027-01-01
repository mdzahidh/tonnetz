// Moves out of and into a chord, named and ranked in the home key (src/view/transitions.ts).
import { describe, expect, it } from 'vitest';
import { NAMES, POS } from '../src/core/cd';
import { triadAt, type Triad, tritoneLine } from '../src/view/theory';
import { METAPHOR, NONSTANDARD, standardLine, inKey, interpretation, movesIn, outsideReadings, movesOut, movesToAnyKey, sameAsAnyKey, voiceMoves, borrowsLine, outsideNotes } from '../src/view/transitions';
import { degreeIn, numeralOf } from '../src/models/numerals';
import type { Key } from '../src/models/scales';
import notes from '../reference/key-story/data/transitions.json';

/** a triad with its root on row 0 at the root's line-of-fifths place: a major chord is the up-triangle there;
 *  a minor chord (root (a, 0), ♭3rd (a+1, −1), 5th (a+1, 0)) is the down-triangle at (a, −1) */
const major = (pc: number) => triadAt('up', POS[pc], 0);
const minor = (pc: number) => triadAt('dn', POS[pc], -1);
const name = (t: Triad) => t.names[0] + t.kind;
const C: Key = { tonic: 'C', kind: '' }, G: Key = { tonic: 'G', kind: '' }, Am: Key = { tonic: 'A', kind: 'm' };

describe('the helpers', () => {
  it('triads', () => { expect(name(minor(9))).toBe('Am'); expect(name(major(7))).toBe('G'); });
  it('numerals: classical minor (III VI VII, raised 7th unmarked), accidentals against the key', () => {
    expect(['C', 'D', 'E', 'F', 'G', 'A'].map((r, i) => numeralOf(C, r, ['', 'm', 'm', '', '', 'm'][i] as '' | 'm'))).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi']);
    expect(numeralOf(Am, 'G', '')).toBe('VII');
    expect(numeralOf(Am, 'E', '7')).toBe('V7');
    expect(numeralOf(Am, 'G♯', '°7')).toBe('vii°7');
    // decision 23: a numeral only where standard analysis writes one; by pitch, never by the root's spelling
    expect(numeralOf(Am, 'G♯', 'm')).toBe('');                // the L of V: no numeral a teacher writes
    expect(numeralOf(Am, 'G', 'm')).toBe('');                 // (Phrygian-side, not a mixture chord)
    expect(numeralOf({ tonic: 'C', kind: 'm' }, 'A', '')).toBe('');          // the raised 6th's major chord: no ♭VII (R7C1, R7D2)
    expect(numeralOf({ tonic: 'C', kind: 'm' }, 'B♭', '')).toBe('VII');
    expect(numeralOf({ tonic: 'C♯', kind: 'm' }, 'D♭', 'm')).toBe('i');     // home respelled is still i (R7D3)
    expect(numeralOf({ tonic: 'D♭', kind: '' }, 'C♯', '')).toBe('I');       // (R7D4)
    expect(numeralOf({ tonic: 'C♯', kind: 'm' }, 'C', '')).toBe('');        // no ♭I (R7C12)
    expect(numeralOf(C, 'F♯', '')).toBe('');                  // a tritone away: no ♯IV / ♭V
    expect(numeralOf(C, 'A♭', 'm')).toBe('♭vi');              // the hexatonic pole, a doubly chromatic mediant
    expect(numeralOf(C, 'C♯', '°7')).toBe('♯i°7');            // vii°7/ii
    expect(numeralOf(Am, 'B♭', '7')).toBe('♭II7');
    expect(numeralOf(C, 'E♭', '')).toBe('♭III');
  });
  it('voice leading pairs one to one, the fewest frets: G7 → C', () => {
    const v = voiceMoves(['G', 'B', 'D', 'F'], ['C', 'E', 'G']);
    expect(v.held).toEqual(['G']);
    expect(v.moves.reduce((s, m) => s + Math.abs(m.frets), 0)).toBe(4);
    expect(v.moves.find(m => m.from === 'B')).toMatchObject({ to: 'C', frets: 1 });
  });
});

describe('the key changes the story, not the moves', () => {
  const g = major(7);
  it('the same three moves out of G in any key', () => {
    const t = (k: Key) => movesOut(k, g).map(o => name(o.move.target));
    expect(t(C)).toEqual(t(Am));
    expect(movesOut(C, g).map(o => `${o.from}→${o.to}`)).toEqual(['V→v', 'V→iii', 'V→']);   // (Bm in C: no numeral, decision 23)
    expect(movesOut(Am, g).map(o => `${o.from}→${o.to}`)).toEqual(['VII→', 'VII→v', 'VII→ii']);
  });
  it('into G: home in G major, the dominant in C major, the passing step in A minor', () => {
    expect(movesIn(G, g).slice(0, 2).map(i => `${i.chord} ${i.term}`)).toEqual(['D7 Authentic cadence', 'D Authentic cadence (V, no 7th)']);
    expect(movesIn(C, g)[0]).toMatchObject({ chord: 'Dm', numeral: 'ii' });
    expect(movesIn(C, g).find(i => i.chord === 'D7')?.numeral).toBe('V7/V');
    expect(movesIn(Am, g)[0]).toMatchObject({ chord: 'Am', term: 'Down a whole step' });
  });
  it('into Am in A minor: E7 first, then iv; B♭7 as the tritone substitute', () => {
    const ins = movesIn(Am, minor(9));
    expect(ins.map(i => i.chord)).toEqual(['E7', 'E', 'Dm', 'G', 'G♯°7', 'B♭7', 'Em']);
    expect(ins[2].story).toBe('soft, plagal: ♭6 falls to 5');
  });
  it('out of Am in A minor: L is i → VI; the notes\' line, a metaphor ("the parent revealed"), is not shown (K33)', () =>
    expect(movesOut(Am, minor(9)).find(o => o.move.key === 'L')).toMatchObject({ to: 'VI', story: 'two notes stay, 5 rises to ♭6', storyNoted: false }));
  it('into F in C, in the order the notes give: I, V7/IV, vi, V, iii, subV7/IV', () =>
    expect(movesIn(C, major(5)).map(i => `${i.chord} ${i.numeral}`)).toEqual(['C I', 'C7 V7/IV', 'Am vi', 'G V', 'Em iii', 'G♭7 subV7/IV']));
  it('the tonic in the other mode keeps the key’s own V7, V and ♭II7 (A in A minor, Cm in C major)', () => {
    const picardy = movesIn(Am, major(9));
    expect(picardy.map(i => `${i.chord} ${i.numeral} ${i.term}`)).toEqual(['E7 V7 Authentic cadence', 'E V Authentic cadence (V, no 7th)', 'B♭7 ♭II7 Tritone substitute']);
    expect(picardy[0].moves).toContainEqual({ from: 'D', to: 'C♯', frets: -1 });      // into major: the 7th falls a half step
    expect(movesIn(Am, minor(9))[0].moves).toContainEqual({ from: 'D', to: 'C', frets: -2 });   // into minor: a whole step
    expect(movesIn(C, minor(0)).map(i => `${i.chord} ${i.numeral}`)).toEqual(['G7 V7', 'G V', 'D♭7 ♭II7']);
  });
  it('a chord outside the key gets its secondary dominant and substitute, spelled as players write them', () =>
    // (F♯ in C has no numeral: decision 23; its dominant and substitute are listed, unnumbered, not V7/♯IV)
    expect(movesIn(C, major(6)).map(i => `${i.chord} ${i.numeral}`)).toEqual(['C♯7 ', 'G7 ']));
  it('a chord borrowed from the parallel minor gets the moves that lead to it in the key', () =>
    expect(movesIn(C, major(3)).map(i => `${i.chord} ${i.numeral}`)).toEqual(['C I', 'B♭ ♭VII', 'B♭7 V7/♭III', 'E7 subV7/♭III']   /* its own dominant 7th beside the ♭VII triad: PRAC1 */));
});

describe('moves to a chord in any key', () => {
  it('G: its V7, the tritone substitute, and its three neighbors, each moving back by one voice', () => {
    const any = movesToAnyKey(major(7));
    expect(any.map(a => `${a.kind} ${a.chord}`)).toEqual(['V7 D7', 'sub A♭7', 'P Gm', 'R Em', 'L Bm']);
    expect(any.slice(2).map(a => a.moves.length)).toEqual([1, 1, 1]);
    expect(any.find(a => a.kind === 'R')!.term).toBe('Relative major');
  });
  it('the same list in every key; the ranking marks which of its rows repeat it', () => {
    const any = movesToAnyKey(major(7)), inC = movesIn(C, major(7));
    expect(inC.filter(i => sameAsAnyKey(i, any)).map(i => i.chord)).toEqual(['D7', 'A♭7']);
    expect(movesIn(G, major(7)).filter(i => sameAsAnyKey(i, any)).map(i => i.chord)).toEqual(['D7', 'A♭7']);
  });
});

describe('every chord in every key', () => {
  const NOTE = /(^|[\s(·—→,])[A-G][♯♭]?(m|7)?(?=$|[\s)·—→,:;])/;
  it('has ranked moves in, and every quoted line from the notes names no note', () => {
    for (let k = 0; k < 12; k++) for (const kind of ['', 'm'] as const) for (let pc = 0; pc < 12; pc++) for (const t of [major(pc), minor(pc)]) {
      const key = { tonic: NAMES[k], kind }, ins = movesIn(key, t), outs = movesOut(key, t);
      expect(ins.length).toBeGreaterThanOrEqual(2);
      expect(ins.map(i => i.rank)).toEqual(ins.map((_, j) => j + 1));
      for (const s of [...ins.map(i => i.story), ...outs.map(o => o.story)]) if (s) expect(s).not.toMatch(NOTE);
      expect(ins.some(i => i.chord === name(t))).toBe(false);
    }
  });
});

describe('in step with the notes (reference/key-story/data/transitions.json)', () => {
  // the diatonic triads of C major and A minor (with A minor's borrowed V), which the notes cover
  const chords: [Key, Triad][] = [
    ...[[0, 0], [2, 1], [4, 1], [5, 0], [7, 0], [9, 1]].map(([pc, m]) => [C, m ? minor(pc) : major(pc)] as [Key, Triad]),
    ...[[9, 1], [0, 0], [2, 1], [4, 1], [4, 0], [5, 0], [7, 0]].map(([pc, m]) => [Am, m ? minor(pc) : major(pc)] as [Key, Triad]),
  ];
  const app = new Set(chords.flatMap(([k, t]) => {
    const here = numeralOf(k, t.names[0], t.kind), kk = k.kind ? 'minor' : 'major';
    return [...movesOut(k, t).map(o => `${kk} out ${o.from}>${o.to}`), ...movesIn(k, t).map(i => `${kk} in ${i.numeral}>${here}`)];
  }));
  // decision 23: the notes number these targets (Bm in C; E♭m, A♭m, B♭m, C♯m, G♯m in A minor's frame) with numerals no
  // analyst writes; the app shows the same moves, by chord name, with no numeral
  const UNNUMBERED = new Set(['major out V>vii', 'minor out III>iii', 'minor out V>♯iii', 'minor out V>♯vii', 'minor out VI>vi', 'minor out VII>vii']);
  const theirs = new Set((notes as { moves: { key: string; kind: string; from: string; to: string }[] }).moves
    .map(m => `${m.key} ${m.kind} ${m.from}>${m.to}`).map(x => UNNUMBERED.has(x) ? x.replace(/>.*$/, '>') : x));
  it('every move in the notes is a move the app shows', () => expect([...theirs].filter(x => !app.has(x))).toEqual([]));
  // moves the app added since the last round, whose lines are asked of Newton (ERRATA R4)
  const PENDING = new Set(['major in V>I', 'minor in V>i', 'minor in V7/III>III', 'minor in V7/VI>VI', 'minor in V7/VII>VII'])   // (V7/III, V7/VI: the app's own rows, PRAC1);
  it('every move the app shows has a line from the notes (or is asked for)', () =>
    expect([...app].filter(x => !theirs.has(x) && !PENDING.has(x))).toEqual([]));
});

describe('both directions of every transition have a line', () => {
  it('degrees against the tonic major scale; key membership', () => {
    expect(['C', 'E♭', 'F♯', 'B♭', 'C♯'].map(n => degreeIn(C, n))).toEqual(['1', '♭3', '♯4', '♭7', '♯1']);
    expect(degreeIn(Am, 'A♭')).toBe('♭1');
    expect(inKey(Am, ['E', 'G♯', 'B'])).toBe(true);           // V, with the raised 7th
    expect(inKey(C, ['A', 'C♯', 'E'])).toBe(false);
  });
  it('the notes where they have one, else the app\'s line in the same voice', () => {
    const outA = movesOut(C, minor(9)), P = outA.find(o => o.move.key === 'P')!;
    expect(P.story).toBe('vi turns major: its 3rd, ♯1, leads up to 2');
    expect(P.backStory).toBe('VI darkens to vi: ♯1 falls to 1, back inside the key');
    for (const key of [C, G, Am])
      for (let pc = 0; pc < 12; pc++)
        for (const t of [major(pc), minor(pc)])
          for (const o of movesOut(key, t)) { expect(o.story).toBeTruthy(); expect(o.backStory).toBeTruthy(); }
  });
});

describe('in the key: only what the key adds', () => {
  it('a transition is shown only when the notes give it a meaning there', () => {
    const outs = movesOut(Am, major(0));                    // C in A minor: III
    const shown = outs.filter(o => interpretation(o)).map(o => o.move.key);
    expect(shown).toEqual(['R']);                           // L III ↔ v: "two notes stay, ♭3 falls to 2" both ways; P's line
    // ("the sibling darkens: its 3rd falls a semitone") is a metaphor and is not shown (K33)
    // C → Am, L: "two notes stay, 3 rises to 4" adds nothing; the way back's line ("the parent's house becomes the
    // shadow tonic's") is a metaphor and is not shown (K33), so the move reads the same as in any key
    const am = movesOut(C, minor(9));
    expect(interpretation(am.find(o => o.move.key === 'L')!)).toBeNull();
  });
  it('an outside chord: why it may still matter, or nothing', () => {
    const asChord = (t: Triad) => ({ root: t.names[0], notes: t.names, formula: t.kind ? ['1', '♭3', '5'] : ['1', '3', '5'] });
    const heads = (k: Key, t: Triad) => outsideReadings(k, asChord(t)).map(r => r.head);
    // RR4.6 (RRA1, RRA5): the Close-by line names its figure TD₁₂ and carries no definition
    const near = outsideReadings(C, asChord(minor(0)), true, 4.04, 'C').find(r => r.head === 'Close by')!;
    expect(near.why).toBe('On the app’s own measure of tonal distance, TD₁₂ 4.04 from C, as low as some of the key’s own chords.');   // (the app's measure, said so: R7D18)
    expect(heads(Am, major(4))).toEqual(['The minor key’s dominant']);    // E in A minor
    expect(heads(Am, major(9))).toEqual(['Picardy third', 'V of iv']);     // A in A minor
    expect(heads(C, major(2))).toEqual(['V of V']);
    expect(heads(C, major(10))).toEqual(['Borrowed ♭VII']);
    expect(heads(C, minor(5))).toEqual(['Minor iv']);
    expect(heads(C, major(1))).toEqual(['Neapolitan']);
    expect(heads(C, minor(3))).toEqual([]);                                // D♯m: far, nothing to say
  });
});

describe('the dominant 7th: its tritone', () => {
  it('names the tritone, each note’s step, and that it resolves into both modes', () => {
    const [v7, sub] = movesToAnyKey(minor(9));                // Am
    expect(v7.why).toMatch(/tritone, G♯–D/);
    expect(v7.why).toMatch(/closing to A–C/);
    expect(v7.points!.map(p => p.split(':')[0])).toEqual(['G♯ → A (+1)', 'D → C (−2)', 'The rest only supports', 'E alone, without the 7th, pulls too']);
    expect(v7.also!.head).toBe('Pulls to A major as well');
    expect(v7.also!.text).toMatch(/D falls a half step \(−1\) to C♯/);
    expect(v7.tritone).toEqual({ lt: 'G♯', sev: 'D', root: 'A', third: 'C', to3rd: 3 });
    expect(sub.also!.head).toBe('Pulls to A major as well');
    expect(sub.why).toMatch(/The same tritone as E7’s, G♯ and D \(G♯ written A♭ in B♭7\)/);
    const [g7] = movesToAnyKey(major(0));                     // C
    expect(g7.points![1]).toMatch(/^F → E \(−1\)/);
    expect(g7.also!.head).toBe('Pulls to C minor as well');
    expect(g7.also!.text).toMatch(/F falls a whole step \(−2\) to E♭/);
  });
});

import { resolutions } from '../src/view/resolutions';
import { readChord } from '../src/models/chordText';
import { pcOf, spellUp } from '../src/models/note';
import { readFileSync } from 'node:fs';
// RR1.9 (K31): the move tables' wording. A dominant 7th's tritone is its 3rd and 7th; the substitute a tritone away
// holds the same two pitches with the roles swapped. F7 (F A C E♭) and B7 (B D♯ F♯ A) share A and E♭ (= D♯).
describe('the move tables say what the chords do', () => {
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const dom7 = (r: string) => [r, spellUp(r, 2, 4), spellUp(r, 4, 7), spellUp(r, 6, 10)];
  it('the tritone line names the dominant’s own 3rd and 7th, the substitute’s 7th and 3rd by pitch, in every key', () => {
    for (const X of ROOTS) for (const t of [major(pcOf(X)), minor(pcOf(X))]) {
      const [v7, sub] = movesToAnyKey(t), d = dom7(v7.root), s = dom7(sub.root);
      const m = sub.why.match(/^The same tritone as (\S+)7’s, (\S+) and (\S+?)[ ,]/)!;
      expect(m[1], sub.why).toBe(v7.root);
      expect([m[2], m[3]]).toEqual([d[1], d[3]]);                       // the dominant's 3rd and 7th
      expect(pcOf(m[2])).toBe(pcOf(s[3]));                               // its 3rd is the substitute's 7th, by pitch
      expect(pcOf(m[3])).toBe(pcOf(s[1]));
      expect(sub.why).not.toMatch(/(\S+) is \1 written/);
    }
    expect(tritoneLine('F', 'B')).toMatch(/^The same tritone as F7’s, A and E♭ \(E♭ written D♯ in B7\)/);
  });
  it('the resolution table’s tritone substitute quotes the chord at hand, never G7 as a fixed example', () => {
    for (const X of ROOTS) {
      const r = readChord(X + '7'); if (!r.ok) throw new Error(X);
      const sub = resolutions(r.chord).find(x => x.numerals === '♭II7 → I')!;
      const m = sub.about.match(/The same tritone as (\S+)7’s, (\S+) and (\S+?)[ ,]/)!;
      // the V7 a tritone away from the chord at hand: its 3rd and 7th are the chord's own 7th and 3rd, by pitch
      expect((pcOf(m[1]) - pcOf(X) + 12) % 12).toBe(6);
      expect(pcOf(m[2])).toBe(pcOf(r.chord.notes[3]));
      expect(pcOf(m[3])).toBe(pcOf(r.chord.notes[1]));
      if (X !== 'D♭') expect(sub.about).not.toMatch(/G7’s B–F is D♭7’s/);
    }
  });
  it('A♭ in C borrows two notes (A♭ and E♭); D7 in C one (F♯)', () => {
    const C = { tonic: 'C', kind: '' as const };
    expect(outsideNotes(C, ['A♭', 'C', 'E♭'])).toEqual(['A♭', 'E♭']);
    expect(borrowsLine(C, ['A♭', 'C', 'E♭'])).toBe('it borrows two notes from outside the key');
    expect(borrowsLine(C, ['D', 'F♯', 'A', 'C'])).toBe('it borrows a note from outside the key');
    expect(outsideNotes({ tonic: 'A', kind: 'm' }, ['E', 'G♯', 'B'])).toEqual([]);     // the raised 7th is minor's own
  });
  it('the wrong phrases are gone', () => {
    const src = ['transitions', 'resolutions', 'chordPanel', 'guide', 'tips', 'mapView'].map(f => readFileSync(`src/view/${f}.ts`, 'utf8')).join('\n');
    expect(src).not.toMatch(/onto VI instead of i|its borrowed dominant|The rock way back home|as its own home|\bround the circle|wraps round|written from \$\{sub\}/);
    expect(src).toMatch(/The leading tone rises to the tonic note as before, but the bass steps up a half step to ♭6/);
    expect(readFileSync('src/view/resolutions.ts', 'utf8')).not.toMatch(/that leaves the key behind/);
  });
});
describe('the tritone substitute’s line in the resolution table uses players’ names', () => {
  it('B7 read as ♭II7: the same tritone as F7’s, A and E♭ (E♭ written D♯ in B7); the dominant named has no double sharp, E♯ or C♭, from any root', () => {
    const r = readChord('B7'); if (!r.ok) throw new Error();
    expect(resolutions(r.chord).find(x => x.numerals === '♭II7 → I')!.about).toMatch(/The same tritone as F7’s, A and E♭ \(E♭ written D♯ in B7\)/);
    for (const X of ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B']) {
      const c = readChord(X + '7'); if (!c.ok) throw new Error(X);
      // the dominant it names, and that dominant's 3rd and 7th, in players' names (the chord typed keeps its own)
      const m = resolutions(c.chord).find(x => x.numerals === '♭II7 → I')!.about.match(/same tritone as (\S+)7’s, (\S+) and (\S+?)[ ,]/)!;
      expect(m[1], X).not.toMatch(/𝄪|𝄫|E♯|B♯|F♭|C♭/);                 // its root: F7, not E♯7
      expect(m.slice(2).join(' '), X).not.toMatch(/𝄪|𝄫/);              // its notes (G♯7's B♯ is its own leading tone)
    }
  });
});

describe('RR4.4 (K33, decision 3): the notes\' metaphors are not shown, in any key', () => {
  it('no move line out of or into any chord, in any of the 24 keys, uses one; the lines say half step and whole step', () => {
    const bad: string[] = [];
    for (const tonic of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) for (const kind of ['', 'm'] as const) {
      const key = { tonic: kind ? spellUp(tonic, 5, 9) : tonic, kind } as Key;
      for (let r = 0; r < 12; r++) for (const t of [major(r), minor(r)]) {
        for (const o of movesOut(key, t)) for (const l of [o.story, o.backStory, o.about]) if (l && (METAPHOR.test(l) || /semitone|\btone\b(?<!leading tone)|colour/.test(l))) bad.push(`${key.tonic}${kind} ${o.from}→${o.to}: ${l}`);
        for (const i of movesIn(key, t)) for (const l of [i.story, i.why]) if (l && (METAPHOR.test(l) || /semitone|colour/.test(l))) bad.push(`${key.tonic}${kind} into ${i.numeral}: ${l}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('RR4.10 (RRA4, RRA10): no quoted line names a move by a non-standard term, and the app labels no move "Departure"', () => {
    const bad: string[] = [], labels = new Set<string>();
    for (const tonic of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) for (const kind of ['', 'm'] as const) {
      const key = { tonic: kind ? spellUp(tonic, 5, 9) : tonic, kind } as Key;
      for (let r = 0; r < 12; r++) for (const t of [major(r), minor(r)]) {
        for (const o of movesOut(key, t)) for (const l of [o.story, o.backStory]) if (l && NONSTANDARD.test(l)) bad.push(l);
        for (const i of movesIn(key, t)) { if (i.story && NONSTANDARD.test(i.story)) bad.push(i.story); labels.add(i.term); }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
    expect(labels.size).toBeGreaterThan(20);
    expect([...labels].filter(l => /Departure/.test(l))).toEqual([]);
    expect([...labels]).toEqual(expect.arrayContaining(['Tonic to subdominant', 'Tonic to minor dominant']));   // (i → ii°, 'Tonic to predominant', leads into a diminished chord)
    // the five lines the fresh read of RR4 named, as the notes give them
    for (const l of ['the backdoor: ♭7 climbs a whole tone to 1, and 4 falls to 3', 'the predominant hands over: the minor half cadence', 'the passing step darkens: 2 falls to ♭2',
      'two notes stay, 2 falls to 1: the predominant widens', 'down a fifth: one link along the chain']) expect(standardLine(l), l).toBeUndefined();
    // the backdoor cadence keeps its name where it is true: ♭VII7 → I, in the app's own reason
    expect(standardLine('two notes stay, 5 rises to 6')).toBe('two notes stay, 5 rises to 6');
  });
  it('a plain line is kept, in the app\'s words', () => {
    expect(standardLine('the Andalusian descent begins: home steps down a tone')).toBe('the Andalusian descent begins: home steps down a whole step');
    expect(standardLine('the ♭3 rises a semitone: the same root, suddenly bright (the Picardy third)')).toBe('the ♭3 rises a half step: the same root, suddenly bright (the Picardy third)');
    expect(standardLine('the engine resolves: 7→1 and 2→1, and the tritone closes, 4→3')).toBeUndefined();
  });
});

