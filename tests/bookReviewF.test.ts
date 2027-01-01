// Review RR7.1 round 3, pass F (audits/review-rr7r3-f.md): what Chapters 18 and 19 say of the app and of the numbers,
// held to the code that computes them (chordScale, readChord, boxShapes, the grips' notes) and to the arithmetic.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readChord } from '../src/models/chordText';
import { chordScale } from '../src/models/chordScale';
import { boxes, boxShapes, fretString, partsOf } from '../src/models/voicings';
import { pcOf } from '../src/models/note';
import { gripMidi } from '../src/book/listen35';
import { upperTriadsOf } from '../src/book/figures/gripsFig';

const read = (f: string) => readFileSync(`src/book/${f}`, 'utf8');
const ch18 = read('ch18-chords-you-can-hold.md'), ch23 = read('ch23-fewer-notes-more-notes.md'), kbText = (id: string) => readFileSync(`src/kb/${id}.md`, 'utf8'), ch19 = read('ch19-a-chords-own-scale.md');
const C = { tonic: 'C', kind: '' as const }, Am = { tonic: 'A', kind: 'm' as const };
const rc = (t: string) => { const r = readChord(t); if (!r.ok) throw new Error(`${t}: ${r.error}`); return r.chord; };
const ascii = (s: string) => s.replace(/♭/g, 'b').replace(/♯/g, '#');
const ct = (r: number) => 1200 * Math.log2(r), mod = (a: number, n: number) => ((a % n) + n) % n;

describe('RR3F1 (High): which scale the app gives a borrowed chord', () => {
  it('the text no longer says the app uses the first school throughout', () => {
    expect(ch19).not.toMatch(/uses the first throughout/);
    expect(ch19).not.toMatch(/one rule holds for every borrowed chord/);
    expect(ch19).toContain('The app uses the first wherever it gives a scale players name, as in all three rows.');
    expect(ch19).toContain('so they take C minor\'s notes, F Dorian and A♭ Lydian.');
  });
  it('the table\'s three rows: the app gives the first column, note for note', () => {
    const rows = [...ch19.matchAll(/^\| (B♭|E♭|Gm) \| ([^:|]+): ([^|]+) \| ([^:|]+): ([^|]+) \|$/gm)];
    expect(rows.map(r => r[1])).toEqual(['B♭', 'E♭', 'Gm']);
    for (const [, name, notes, scale, second] of rows) {
      const sc = chordScale(rc(ascii(name)), C);
      expect(sc.name, name).toBe(scale.trim());
      expect(sc.notes.map(n => n.name).join(' '), name).toBe(notes.trim());
      expect(sc.how, name).toMatch(/^the C major scale with the chord’s/);
      // the second column is the same letters in C minor: it differs from the first, so the choice is a real one
      expect(second.trim(), name).not.toBe(notes.trim());
    }
  });
  it('Fm and A♭ in C take C minor\'s notes, because the first school leaves A♭ beside B', () => {
    const major = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], minor = ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'];
    for (const [name, scale] of [['Fm', 'F Dorian'], ['Ab', 'A♭ Lydian']] as const) {
      const c = rc(name), sc = chordScale(c, C);
      expect(sc.name).toBe(scale);
      expect(sc.how).toMatch(/^the C minor scale from .* \(borrowed from the parallel key\)$/);
      expect([...sc.notes.map(n => n.name)].sort()).toEqual([...minor].sort());
      // the first school: each letter is the chord's note where the chord has that letter, else the key's
      const first = major.map(k => c.notes.find(n => n[0] === k[0]) ?? k);
      expect(first).toContain('A♭'); expect(first).toContain('B');
      expect(mod(pcOf('B') - pcOf('A♭'), 12)).toBe(3);      // an augmented 2nd: no scale players name
    }
  });
});

describe('RR3F2: the gap test holds for a major key\'s chords, not for every chord in every key', () => {
  it('the text claims no more', () => {
    expect(ch19).not.toMatch(/any chord in any key/);
    expect(ch19).toContain('You have a test you can run on every chord of a major key.');
  });
  it('for the seven 7th chords of C the app\'s avoid notes are exactly the gap notes a half step above a chord note', () => {
    for (const name of ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']) {
      const sc = chordScale(rc(name), C), tones = sc.notes.filter(n => n.tone).map(n => pcOf(n.name));
      const half = sc.notes.filter(n => !n.tone && tones.includes(mod(pcOf(n.name) - 1, 12))).map(n => n.name);
      expect(sc.notes.filter(n => n.avoid).map(n => n.name), name).toEqual(half);
    }
  });
  it('E7 in A minor: three gap notes lie a half step above a chord note, and only the 11 is avoided', () => {
    const sc = chordScale(rc('E7'), Am), tones = sc.notes.filter(n => n.tone).map(n => pcOf(n.name));
    expect(sc.notes.filter(n => !n.tone && tones.includes(mod(pcOf(n.name) - 1, 12))).map(n => n.name)).toEqual(['F', 'A', 'C']);
    expect(sc.notes.filter(n => n.avoid).map(n => `${n.name} ${n.label}`)).toEqual(['A 11']);
    expect(ch19).toContain('except the ♭9 and the ♭13 of a dominant 7th, which is tense already; its 11 stays the avoid note.');
  });
});

describe('RR3F3: the bass\'s harmonics 3 and 5 do not rank the inversions', () => {
  it('first inversion: two half steps; second: a half step and a whole step', () => {
    const chord = [0, 4, 7], near = (bass: number) => [7, 4].map(h => mod(bass + h, 12)).filter(p => !chord.includes(p))
      .map(p => Math.min(...chord.map(c => Math.min(mod(p - c, 12), mod(c - p, 12))))).sort();
    expect(near(0)).toEqual([]); expect(near(4)).toEqual([1, 1]); expect(near(7)).toEqual([1, 2]);
    // and a minor chord, root lowest, has the bass's harmonic 5 a half step from its ♭3
    expect(mod(9 + 4 - 0, 12)).toBe(1);
    expect(ch18).not.toMatch(/Why is it the least stable\?/);
    expect(ch18).not.toMatch(/hears them exactly so/);
    expect(ch18).toContain('By this count the first inversion rubs at least as much as the second: two half steps, against a half step and a whole step.');
  });
});

describe('RR3F4, RR3F8, RR3F11, RR3F18: what the app reads and draws', () => {
  it('a typed C13 has no 11; C11 and Cm13 have it', () => {
    expect(rc('C9').formula.join(' ')).toBe('1 3 5 ♭7 9');
    expect(rc('C11').formula.join(' ')).toBe('1 3 5 ♭7 9 11');
    expect(rc('C13').formula.join(' ')).toBe('1 3 5 ♭7 9 13');
    expect(rc('Cm13').formula).toContain('11');
    expect(ch18).not.toMatch(/the lower added notes come with them/);
    // F60: typing a chord left the book for its lookup entry, Writing a chord
    expect(kbText('chordText')).toContain('C13 leaves out the 11, Cm13 keeps it');
  });
  it('the grips with a muted 5th string are the 6th-string 7th-chord forms: G7\'s 3x343x is offered from Intermediate', () => {
    const shapes = (name: string, shells: boolean) => { const p = partsOf(rc(name)); return boxes(0, false).flatMap(b => boxShapes(p.pcs, p.bass, p.optional, b, p.voice, shells).map(fretString)); };
    expect(shapes('G7', true)).toContain('3x343x'); expect(shapes('G7', false)).not.toContain('3x343x');
    expect(ch18).not.toMatch(/also a grip with one inner string muted/);
    // F60: how the app chooses shapes left the book for its lookup entry, Chord shapes in a box
    expect(kbText('voicings')).toContain('from Intermediate also the drop-3 voicings (root, 7th, 3rd, 5th), the 5th string muted by the finger on the root: 3x343x (G7)');
  });
  it('what a shape may leave out, as partsOf has it', () => {
    const opt = (n: string) => { const c = rc(n), p = partsOf(c); return c.formula.filter((_, i) => p.optional.includes(pcOf(c.notes[i])) || !p.pcs.includes(pcOf(c.notes[i]))).join(' '); };
    expect(opt('C')).toBe(''); expect(opt('C7')).toBe('5'); expect(opt('C13')).toBe('5 9'); expect(opt('Cm13')).toBe('5 9 11'); expect(opt('C11')).toBe('3 5');
    expect(kbText('voicings')).toContain('a chord of four notes or more may leave out its 5th, a 13th its 9 (a minor 13th its 11 too), and an 11th with a major 3rd is played without that 3rd');
  });
  it('the sus-dominant table gives each grip\'s notes low to high', () => {
    const N = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], deg: Record<number, string> = { 0: '1', 2: '9', 5: '4', 7: '5', 10: '♭7' };
    const rows = [...ch23.matchAll(/^\| (F\/G|Dm7\/G) \| ([A-G ]+) \| ([^|]+) \| (\S+) \|$/gm)];
    expect(rows.map(r => r[1])).toEqual(['F/G', 'Dm7/G']);
    for (const [, name, notes, count, grip] of rows) {
      const m = gripMidi(grip);
      expect(m.map(x => N[x % 12]).join(' '), name).toBe(notes.trim());
      expect(m.map(x => deg[mod(x - 7, 12)]).join(' '), name).toBe(count.trim());
    }
    expect(rc('F/G').formula).toContain('4');
    expect(ch19).toContain('| F/G | F A C | ♭7 9 4 |');
  });
});

describe('RR3F5, RR3F6: a "Show me" names the level its controls come at', () => {
  it('the neck\'s triads from Intermediate; the scale line from Intermediate, the panel\'s chord scale at Advanced', () => {
    expect(ch18).not.toMatch(/step through (the|its) three forms\.?\s*$/m);
    expect(ch18).toMatch(/::show neck key=C chord=C triads=3-1 boxes=all\n  > Opens the neck[^\n]*triads on strings 3–1[^\n]*Triads come at Intermediate/);   // (F85: the Show me sets them)
    expect(ch19).toMatch(/::show neck key=C chord=Cmaj7\n  > [^\n]*From Intermediate the notes button over the neck names its scale\. At Advanced the panel/);
  });
});

describe('RR3F7: the nearest of E\'s harmonics to C, within the first sixteen', () => {
  it('13 is the nearest of the first sixteen; 25 is nearer', () => {
    const off = (n: number) => Math.abs(mod(ct(n), 1200) - 800);
    const odd = (to: number) => Array.from({ length: to }, (_, i) => i + 1).filter(n => n % 2 === 1);
    expect(odd(16).sort((a, b) => off(a) - off(b))[0]).toBe(13);
    expect(off(13).toFixed(1)).toBe('40.5'); expect((mod(ct(13), 1200) - ct(8 / 5)).toFixed(1)).toBe('26.8');
    expect(off(25)).toBeLessThan(off(13));
    expect(ch18).not.toMatch(/^The nearest is harmonic 13/m);
    expect(ch18).toContain('Among the first sixteen, the nearest is harmonic 13: 13/8, 840.5¢.');
  });
});

describe('RR3F15: the upper triads over Cmaj7 that add the 9', () => {
  it('three hold the 9; only G holds no avoid note', () => {
    const withNine = upperTriadsOf('C', 'Cmaj7').filter(t => t.labels.includes('9'));
    expect(withNine.map(t => `${t.name}${t.avoid ? '!' : ''}`)).toEqual(['G', 'B°!', 'Dm!']);
    expect(ch19).toContain('find the triad that adds the 9 to a C in the bass and no avoid note.');
  });
});
