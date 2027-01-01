import { describe, expect, it } from 'vitest';
import { readChord } from '../src/models/chordText';
import { asMotion, holdsInKey, resolutions, chromaticMoves, memberName } from '../src/view/resolutions';

const res = (n: string) => { const r = readChord(n); if (!r.ok) throw new Error(n); return resolutions(r.chord).map(x => `${x.numerals}: ${x.chord.name}`); };

describe('resolutions', () => {
  it('a dominant 7th: authentic first, then minor, deceptive, the tritone sub', () => {
    expect(res('G7')).toEqual(['V7 → I: C', 'V7 → i: Cm', 'V7 → vi: Am', 'V7 → ♭VI: A♭', '♭II7 → I: F♯']);
    expect(res('D♭7')[4]).toBe('♭II7 → I: C');
    expect(res('E7')[0]).toBe('V7 → I: A');
  });
  it('RR3H2: a tritone substitute resolves to a chord players write (E7 → E♭, never D♯), as the ♭VI beside it is written', () => {
    const sub = (n: string) => res(n)[4].replace('♭II7 → I: ', '');
    expect(['E7', 'A7', 'B7', 'D7'].map(sub)).toEqual(['E♭', 'A♭', 'B♭', 'D♭']);
    // every dominant 7th: a half step below its root, and never a major chord on D♯, G♯, A♯ or C♯ (the row beside it
    // writes ♭VI with flats), nor on E♯, B♯, F♭, C♭
    for (const n of ['C', 'C♯', 'D♭', 'D', 'D♯', 'E♭', 'E', 'F', 'F♯', 'G♭', 'G', 'G♯', 'A♭', 'A', 'A♯', 'B♭', 'B']) {
      const r = readChord(n + '7'), t = readChord(sub(n + '7'));
      if (!r.ok || !t.ok) throw new Error(n);
      expect(t.chord.shape.length, n).toBe(3);
      expect(sub(n + '7'), n).toMatch(/^(C|D♭|D|E♭|E|F|F♯|G|A♭|A|B♭|B)$/);
    }
    // in a key that writes the chord itself, the key's name stands: C♯ minor's V is G♯
    const a7 = readChord('A7'); if (!a7.ok) throw new Error('A7');
    expect(resolutions(a7.chord, root => root === 'G♯')[4].chord.name).toBe('G♯');
  });
  it('ii goes to V (a 7th to a 7th), the half-diminished to the dominant 7th', () => {
    expect(res('Dm7')[0]).toBe('ii → V7: G7');
    expect(res('Dm')[0]).toBe('ii → V: G');
    expect(res('Bø7')[0]).toBe('iiø7 → V7: E7');
  });
  it('leading-tone chords step up a half step; suspensions settle', () => {
    expect(res('G♯°7')[0]).toBe('vii°7 → i: Am');
    expect(res('B°')[0]).toBe('vii° → I: C');
    expect(res('Gsus4')[0]).toBe('Vsus4 → V: G');
    expect(res('G7sus4')[0]).toBe('V7sus4 → V7: G7');
  });
  it('major chords: V → I, then the plagal IV → I', () => {
    expect(res('G').slice(0, 2)).toEqual(['V → I: C', 'IV → I: D']);
    expect(res('F♯')[0]).toBe('V → I: B');
  });
});

describe('chromatic moves', () => {
  const ch = (n: string) => { const r = readChord(n); if (!r.ok) throw new Error(n); return chromaticMoves(r.chord).map(x => `${x.term}: ${x.chord.name}`); };
  it('from C: the four mediants, the slide, the hexatonic pole', () =>
    expect(ch('C')).toEqual(['Chromatic mediant (major 3rd up): E', 'Chromatic mediant (major 3rd down): A♭', 'Chromatic mediant (minor 3rd up): E♭',
      'Chromatic mediant (minor 3rd down): A', 'Slide: C♯m', 'Hexatonic pole: A♭m']));
  it('from Am: minor mediants, the slide down to A♭, the pole C♯', () =>
    expect(ch('Am')).toEqual(['Chromatic mediant (major 3rd up): C♯m', 'Chromatic mediant (major 3rd down): Fm', 'Chromatic mediant (minor 3rd up): Cm',
      'Chromatic mediant (minor 3rd down): F♯m', 'Slide: A♭', 'Hexatonic pole: C♯']));
  it('only for plain triads', () => expect(ch('G7')).toEqual([]));
});

describe('resolutions read in a home key', () => {
  const chord = (n: string) => { const r = readChord(n); if (!r.ok) throw new Error(n); return r.chord; };
  const named = (src: string, to: string, tonic: string) => {
    const c = chord(src), r = resolutions(c).find(x => x.chord.name === to)!;
    return holdsInKey(r, tonic) ? r.term : asMotion(c, r).term;
  };
  it('a cadence keeps its name where its numerals hold', () => {
    expect(named('F', 'C', 'C')).toBe('Plagal cadence');
    expect(named('G7', 'Am', 'C')).toBe('Deceptive cadence');
    expect(named('E7', 'F', 'A')).toBe('Deceptive cadence to ♭VI');      // V7 → VI in A minor
    expect(named('G', 'A', 'A')).toBe('Mixolydian cadence');            // ♭VII → I onto a Picardy A
  });
  it('elsewhere the move is named by what holds in any key', () => {
    expect(named('C', 'G', 'A')).toBe('Up a 5th');                       // in A minor: III → VII, no plagal cadence
    expect(named('C', 'Dm', 'A')).toBe('Up a whole step');               // III → iv, no deceptive cadence
    expect(named('A7', 'Dm', 'C')).toBe('Secondary dominant');           // V7/ii → ii
    expect(named('Gsus4', 'G', 'A')).toBe('Suspension');                // a suspension in any key
    const c = chord('E'), r = resolutions(c).find(x => x.chord.name === 'F♯m')!;
    expect(holdsInKey(r, 'A', true)).toBe(false);                        // V → vi is major's deceptive cadence
    expect(holdsInKey(r, 'A', false)).toBe(true);
  });
});

import { CHORD_TYPES } from '../src/models/chordTypes';
import { pcOf } from '../src/models/note';
// RR1.1 (K27, K28): a resting major chord's lines (I → IV, IV → I, I → vi) are built from the two chords' notes.
// Cmaj7 = C E G B, Am7 = A C E G: C, E, G stay; B falls a whole step to A, Am7's root (not its 5th, which is E).
// C6 = C E G A has no 7th, Cadd9 = C E G D no 6th: no line may name a member the chord lacks.
describe('a resting major chord: its lines name only what the two chords hold', () => {
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SYMS = [...CHORD_TYPES.map(t => t.sym), '6/9', 'maj13', 'maj7♯11'];
  const members = (formula: string[]) => new Map(formula.map(f => [memberName(f), f]));
  it('Cmaj7 → Am7: three notes stay; the 7th steps down to the new root', () => {
    const r = readChord('Cmaj7'); if (!r.ok) throw new Error();
    const am = resolutions(r.chord).find(x => x.chord.name === 'Am7')!;
    expect(am.about).toContain('Note by note: three notes stay; the 7th steps down to the new root.');
    expect(am.about).not.toMatch(/new chord’s 5th/);
  });
  it('on 12 roots, every chord type: each member named is in its chord, and “stay” only of notes both hold', () => {
    let lines = 0;
    for (const root of ROOTS) for (const sym of SYMS) {
      const r = readChord(root + sym); if (!r.ok) throw new Error(root + sym);
      const a = r.chord;
      for (const res of resolutions(a)) {
        const m = res.about.match(/Note by note: (.*)\.$/);
        if (!m) { expect(res.about).not.toMatch(/its 7th, the key|the 7th becomes|other two step/); continue; }
        lines++;
        const b = res.chord, src = members(a.formula), dst = members(b.formula);
        const both = a.notes.filter(n => b.notes.some(x => pcOf(x) === pcOf(n)));
        const [first, ...rest] = m[1].split('; ');
        const hasStay = /\bstays?\b/.test(first), movePart = hasStay ? rest.join('; ') : m[1];
        if (hasStay) {
          const count = first.match(/^(\w+) notes stay$/);
          if (count) expect(['three', 'four', 'five', 'six'].indexOf(count[1]) + 3).toBe(both.length);
          else {
            const [, from, to] = first.match(/^the (.+?) stays?, as the new (.+)$/)!;
            const fs = from.split(/, | and /), ts = to.split(/, | and /);
            expect(fs.length).toBe(both.length);
            fs.forEach((f, i) => {
              expect(src.has(f), `${a.name} → ${b.name}: ${f}`).toBe(true);
              expect(dst.has(ts[i]), `${a.name} → ${b.name}: new ${ts[i]}`).toBe(true);
              const note = a.notes[a.formula.indexOf(src.get(f)!)];
              expect(b.notes.some(x => pcOf(x) === pcOf(note)), `${a.name} → ${b.name}: ${f} stays`).toBe(true);
            });
          }
        } else expect(both.length).toBe(0);
        for (const mv of movePart.split(/, | and (?=the )/).filter(Boolean)) {
          const [, from, to] = mv.match(/^the (.+?) (?:steps|moves) (?:up|down) to the new (.+)$/)!;
          expect(src.has(from), `${a.name} → ${b.name}: ${from}`).toBe(true);
          expect(dst.has(to), `${a.name} → ${b.name}: new ${to}`).toBe(true);
          // a note said to move is not one both chords hold
          const note = a.notes[a.formula.indexOf(src.get(from)!)];
          expect(b.notes.some(x => pcOf(x) === pcOf(note)), `${a.name} → ${b.name}: ${from} moves`).toBe(false);
        }
      }
    }
    expect(lines).toBe(12 * 7 * 3);   // maj7, 6, add9, maj9, 6/9, maj13, maj7♯11: three lines each
  });
});
