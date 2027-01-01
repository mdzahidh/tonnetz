// A chord typed as plain text (src/view/chordText.ts).
import { describe, expect, it } from 'vitest';
import { fret } from '../src/core/cd';
import { CHORD_TYPES, chordOn } from '../src/view/notes';
import { readChord, SYMBOLS, type TypedChord } from '../src/view/chordText';
import { pcOf } from '../src/view/theory';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const bad = (s: string) => { const r = readChord(s); return r.ok ? '' : r.error; };

describe('chord symbols', () => {
  it('reads every chord type of the panel as the panel builds it', () => {
    for (const c of CHORD_TYPES) for (const root of ['C', 'F#', 'Bb']) {
      const x = read(root + c.sym), y = chordOn(root.replace('#', '♯').replace('b', '♭'), c);
      expect([x.name, x.notes, x.formula, x.shape]).toEqual([y.name, y.notes, y.formula, y.shape]);
      expect(x.type).toBe(c);
    }
  });
  it('reads the usual spellings of each quality', () => {
    const notes = (s: string) => read(s).notes.join(' ');
    for (const s of ['Cm', 'Cmin', 'C-']) expect(notes(s)).toBe('C E♭ G');
    for (const s of ['Cmaj7', 'CM7', 'CΔ7', 'CΔ', 'Cma7']) expect(notes(s)).toBe('C E G B');
    for (const s of ['Cm7b5', 'Cø', 'Cø7', 'Cm7♭5', 'Cmin7(b5)']) expect(notes(s)).toBe('C E♭ G♭ B♭');
    for (const s of ['Cdim7', 'C°7', 'Co7']) expect(notes(s)).toBe('C E♭ G♭ B𝄫');
    for (const s of ['Caug', 'C+']) expect(notes(s)).toBe('C E G♯');
    for (const s of ['CmM7', 'Cm(maj7)', 'Cmmaj7']) expect(notes(s)).toBe('C E♭ G B');
    expect(notes('CM')).toBe('C E G');
    expect(notes('C5')).toBe('C G');
    expect(notes('Csus')).toBe('C F G');
    expect(notes('C7sus4')).toBe('C F G B♭');
    expect(notes('C6/9')).toBe('C E G A D');
    expect(notes('Cm11')).toBe('C E♭ G B♭ D F');
    expect(notes('Cm13')).toBe('C E♭ G B♭ D F A');
    expect(notes('C+7')).toBe('C E G♯ B♭');
  });
  it('reads alterations, additions and omissions', () => {
    expect(read('C7b9').formula).toEqual(['1', '3', '5', '♭7', '♭9']);
    expect(read('C7#9').notes).toEqual(['C', 'E', 'G', 'B♭', 'D♯']);
    expect(read('C9#11').formula).toEqual(['1', '3', '5', '♭7', '9', '♯11']);
    expect(read('C13b9').formula).toEqual(['1', '3', '5', '♭7', '♭9', '13']);
    expect(read('C7(b9, #11)').formula).toEqual(['1', '3', '5', '♭7', '♭9', '♯11']);
    expect(read('C7b5').notes).toEqual(['C', 'E', 'G♭', 'B♭']);
    expect(read('Cadd9').notes).toEqual(['C', 'E', 'G', 'D']);
    expect(read('C7no5').notes).toEqual(['C', 'E', 'B♭']);
    expect(read('C7b9').name).toBe('C7♭9');
  });
  it('reads a bass note: an inversion keeps the shape, another note is added', () => {
    const ce = read('C/E');
    expect([ce.name, ce.bass, ce.notes]).toEqual(['C/E', 'E', ['C', 'E', 'G']]);
    const am = read('Am/G');
    expect([am.notes, am.formula]).toEqual([['A', 'C', 'E', 'G'], ['1', '♭3', '5', '♭7']]);
  });
  it('places each tone on the lattice at its pitch class', () => {
    for (const s of ['C13#11', 'F#m7b5', 'Bbdim7', 'E7#9', 'Abm11', 'D7b13', 'G/C#']) {
      const x = read(s);
      x.shape.forEach((p, i) => expect(fret(p)).toBe(((pcOf(x.notes[i].replace('𝄫', '♭♭').replace('𝄪', '♯♯')) - pcOf(x.root)) % 12 + 12) % 12));
    }
  });
  it('explains what it cannot read', () => {
    expect(bad('H7')).toMatch(/root/);
    expect(bad('C7q')).toMatch(/“q” after “C7”/);
    expect(bad('C/')).toMatch(/bass/);
    expect(bad('Cm5')).toMatch(/power chord/);
    expect(bad('')).toBe('');
  });
});

describe('notes listed from the bottom', () => {
  it('names the chord they spell, in any inversion', () => {
    expect(read('C E G Bb').name).toBe('C7');
    expect(read('e, g, c').name).toBe('C/E');
    expect(read('A C E G').name).toBe('Am7');
    expect(read('C E G A').name).toBe('C6');
  });
  it('keeps the spelling typed, so G♯ and A♭ are different places', () => {
    // (C E G♯ D and C E A♭ D spell no named chord: the first note is the root, each tone placed by its spelling)
    expect(read('C E G# D').shape[2]).toEqual([0, 2]);     // 25/16
    expect(read('C E Ab D').shape[2]).toEqual([0, -1]);    // 8/5
  });
  it('RR2A2: a °7 or + is named from the note its letters stack in 3rds from, so name and formula agree', () => {
    // (each sounds the same from any of its notes; the spelling picks the root: D F A♭ B is B°7 over D, not D°7 with a 6)
    expect([read('D F Ab B').name, read('D F Ab B').formula.join(' ')]).toEqual(['B°7/D', '1 ♭3 ♭5 𝄫7']);
    expect([read('C Eb Gb A').name, read('C Eb Gb A').formula.join(' ')]).toEqual(['A°7/C', '1 ♭3 ♭5 𝄫7']);
    expect([read('E G# C').name, read('E G# C').formula.join(' ')]).toEqual(['C+/E', '1 3 ♯5']);
    expect([read('C E Ab').name, read('C E Ab').formula.join(' ')]).toEqual(['A♭+/C', '1 3 ♯5']);
    expect(read('B D F Ab').name).toBe('B°7');
    expect(read('C E G#').name).toBe('C+');
    // every °7 and + typed from the bottom in any inversion, on every spelling of every root: no 6 beside °7, no ♭6 beside +
    const bad: string[] = [];
    for (const r of ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B']) for (const sym of ['dim7', 'aug']) {
      const c = read(r + sym), ns = c.notes.map(n => n.replace('♯', '#').replace('♭', 'b').replace('𝄪', '##').replace('𝄫', 'bb'));
      for (let i = 0; i < ns.length; i++) {
        const x = read([...ns.slice(i), ...ns.slice(0, i)].join(' '));
        if (x.formula.includes('6') || x.formula.includes('♭6') || x.root !== c.root) bad.push(`${ns.join(' ')} from ${ns[i]}: ${x.name} ${x.formula.join(' ')}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('RR2D12: Csus2sus4 keeps both suspensions, C D F G, and names no type it is not', () => {
    const c = read('Csus2sus4');
    expect(c.notes).toEqual(['C', 'D', 'F', 'G']);
    expect(c.type).toBeUndefined();
  });
  it('F308: an added 11th with its 3rd is named so, never a sus4, on the first note alone; a major 7th ♯5 in any inversion, by its own letters', () => {
    const said = (t: string) => { const c = read(t); return `${c.name}: ${c.formula.join(' ')}`; };
    expect(['D F# A E G', 'D F# G E A', 'C E F G', 'A C D E'].map(said)).toEqual(['Dadd9add11: 1 3 5 9 11', 'Dadd9add11: 1 3 5 9 11', 'Cadd11: 1 3 5 11', 'Amadd11: 1 ♭3 5 11']);
    expect(read('D G A E').name).not.toMatch(/add11/); expect(read('E D F# G A').unnamed).toBe(true); expect(read('D F# E G').unnamed).toBe(true);      // (no 3rd; not on its root; no 5th)
    expect(['G B D# F#', 'Eb F# G B', 'D# F# G B', 'C C# F A'].map(said)).toEqual(['Gmaj7♯5: 1 3 ♯5 7', 'Gmaj7♯5/D♯: 1 3 ♯5 7', 'Gmaj7♯5/D♯: 1 3 ♯5 7', 'D♭maj7♯5/C: 1 3 ♯5 7']); expect(read('Eb F# G B').notes).toEqual(['G', 'B', 'D♯', 'F♯']);
    // what a chord of these is called reads back as the same notes over the same bass
    const bad = SYMBOLS.flatMap(sym => ['C', 'E♭', 'F♯', 'A'].flatMap(r => { const c = read(r.replace('♯', '#').replace('♭', 'b') + sym.replace(/♯/g, '#').replace(/♭/g, 'b')), b = read(c.notes.join(' ')), pcs = (x: string[]) => x.map(pcOf).sort().join(); return pcs(b.notes) === pcs(c.notes) && !b.unnamed && pcOf(b.bass ?? b.root) === pcOf(c.root) ? [] : [`${c.name} as ${b.name}`]; }));
    expect(bad).toEqual([]);
  });
  it('takes the first as the root when they spell no named chord', () => {
    const x = read('C Db E');
    expect([x.name, x.formula]).toEqual(['C D♭ E', ['1', '♭2', '3']]);
  });
});

describe('K41: the spelling typed is the spelling shown', () => {
  it('keeps C♭, F♭, B♯ and E♯ as typed (C♭ is IV of G♭ major, VI of E♭ minor)', () => {
    expect(read('Cb').name).toBe('C♭');
    expect(read('Cb').notes).toEqual(['C♭', 'E♭', 'G♭']);
    expect(read('Cbm').notes).toEqual(['C♭', 'E𝄫', 'G♭']);
    expect(read('B#7').notes).toEqual(['B♯', 'D𝄪', 'F𝄪', 'A♯']);
  });
  it('reads a double sharp or flat written as two signs, in ASCII or as ♯♯ and ♭♭', () => {
    for (const s of ['F##dim7', 'F♯♯dim7', 'F𝄪dim7']) { expect(read(s).name, s).toBe('F𝄪dim7'); expect(read(s).notes, s).toEqual(['F𝄪', 'A♯', 'C♯', 'E']); }
    for (const s of ['Ebb', 'E♭♭', 'E𝄫']) expect(read(s).notes, s).toEqual(['E𝄫', 'G♭', 'B𝄫']);
  });
  it('reads the minor add9 (Cmadd9, Cm(add9)) and still reads "ma7" as maj7', () => {
    for (const s of ['Cmadd9', 'Cm(add9)']) expect(read(s).formula, s).toEqual(['1', '♭3', '5', '9']);
    expect(read('Cma7').formula).toEqual(['1', '3', '5', '7']);
  });
  it('refuses the symbols charts write two ways, and says how to write each', () => {
    expect(bad('C2')).toMatch(/Csus2 .*Cadd9/);
    expect(bad('C4')).toMatch(/Csus4 .*Cadd4/);
    expect(bad('C7+')).toMatch(/C7♯5 .*Cmaj7/);
    expect(bad('F#2')).toMatch(/F♯sus2/);
  });
});

import { pcOf as pcR7 } from '../src/view/theory';
describe('a bass that is one of the chord’s notes (F326)', () => {
  it('has the letter the chord gives it, however it was typed; kept as typed where no chart writes that letter', () => {
    const name = (n: string) => { const r = readChord(n); return r.ok ? r.chord.name : ''; };
    expect(['D/Gb', 'E/Ab', 'Cm/D#', 'D7/Gb', 'A/Db', 'Am/Ab', 'Bb/D', 'D/F#'].map(name)).toEqual(['D/F♯', 'E/G♯', 'Cm/E♭', 'D7/F♯', 'A/C♯', 'AmMaj7/G♯', 'B♭/D', 'D/F♯']);
    expect(['Dbm/E', 'Gbm/A'].map(name)).toEqual(['D♭m/E', 'G♭m/A']);
  });
});
describe('a slash chord over a bass that is no chord tone (R7C3)', () => {
  const get = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return r.chord; };
  it('is read as the chord its notes make on the bass, written as typed: C/A is Am7, Cm/A Aø7, Am/F♯ F♯ø7', () => {
    expect([get('C/A'), get('Cm/A'), get('Am/F#')].map(c => `${c.name} ${c.written}`)).toEqual(['Am7 C/A', 'Aø7 Cm/A', 'F♯ø7 Am/F♯']);
  });
  it('RA25: a triad over its own 7th is the 7th chord in third inversion: G/F is G7/F, C/B Cmaj7/B, Am/G Am7/G', () => {
    expect(['G/F', 'C/B', 'Am/G'].map(s => `${get(s).name} ${get(s).written}`)).toEqual(['G7/F G/F', 'Cmaj7/B C/B', 'Am7/G Am/G']);
  });
  it('where they make no chord on the bass (C7/C♯, Am/C♯), it keeps its notes but is named no type; F/G is no "added 9th" but the sus chord on G', () => {
    for (const s of ['C7/C#', 'Am/C#', 'G/C']) { const c = get(s); expect(c.type, s).toBeUndefined(); expect(c.foreignBass, s).toBe(true); }
    for (const s of ['F/G', 'C/D']) { const c = get(s); expect(c.foreignBass, s).toBeUndefined(); expect(c.formula, s).toEqual(['1', '4', '♭7', '9']); }
    expect(get('C7/C#').formula).toEqual(['1', '3', '5', '♭7', '♯1']);   // (no "?": the bass's degree by letter, R7D5)
  });
  it('over all 12 roots and the common types, a foreign bass never takes the upper chord’s type name', () => {
    for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const q of ['', 'm', '7', 'm7', 'maj7'])
      for (const b of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) {
        const c = get(`${r}${q}/${b}`);
        // (read on the bass, or as the 7th chord over its own 7th, G/F as G7/F: RA25)
        if (c.written) expect(pcR7(c.bass ?? c.root), `${r}${q}/${b}`).toBe(pcR7(b));
        else if (c.foreignBass) expect(c.type, `${r}${q}/${b}`).toBeUndefined();
      }
  });
});

import { spellUp } from '../src/view/theory';
describe('decision 32 (RR2D11): a chord over the note that makes it the sus dominant on the bass is read as that sus chord', () => {
  const get = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return r.chord; };
  it('in C: F/G is G9sus4 without its 5th, Dm7/G G9sus4, Fmaj7/G G13sus4 without its 5th, each written as typed', () => {
    const want: [string, string, string[], string[]][] = [
      ['F/G', 'G9sus4', ['G', 'C', 'F', 'A'], ['1', '4', '♭7', '9']],
      ['Dm7/G', 'G9sus4', ['G', 'C', 'D', 'F', 'A'], ['1', '4', '5', '♭7', '9']],
      ['Fmaj7/G', 'G13sus4', ['G', 'C', 'F', 'A', 'E'], ['1', '4', '♭7', '9', '13']],
      ['Bb/C', 'C9sus4', ['C', 'F', 'B♭', 'D'], ['1', '4', '♭7', '9']],
      ['F6/G', 'G9sus4', ['G', 'C', 'D', 'F', 'A'], ['1', '4', '5', '♭7', '9']],
    ];
    for (const [s, name, notes, formula] of want) {
      const c = get(s);
      expect([c.name, c.root, c.written, c.notes, c.formula, c.bass ?? null, c.foreignBass ?? null], s)
        .toEqual([name, name.match(/^[A-G]♭?/)![0], s.replace('b', '♭'), notes, formula, null, null]);
    }
  });
  it('over all 12 roots: a major triad over its 2, an m7 over its 4, a maj7 over its 2 are the sus chord on the bass; a minor triad over its 2 or a major triad over its 4 is not', () => {
    for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) {
      const two = spellUp(r, 1, 2), four = spellUp(r, 3, 5);
      expect(get(`${r}/${two}`).name, r).toBe(`${two}9sus4`);
      expect(get(`${r}m7/${four}`).name, r).toBe(`${four}9sus4`);
      expect(get(`${r}maj7/${two}`).name, r).toBe(`${two}13sus4`);
      expect(get(`${r}m/${two}`).name, r).not.toMatch(/sus/);
      expect(get(`${r}/${four}`).name, r).not.toMatch(/sus/);
    }
  });
});
describe('F312: names a player types', () => {
  const get = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
  it('Cdim(maj7) has a major 7th, C°7 a diminished one', () => {
    for (const s of ['Cdim(maj7)', 'C°M7', 'Cdimmaj7']) { const c = get(s); expect([c.notes, c.formula], s).toEqual([['C', 'E♭', 'G♭', 'B'], ['1', '♭3', '♭5', '7']]); } expect(get('C°7').notes).toEqual(['C', 'E♭', 'G♭', 'B𝄫']);
  });
  it('the 7♯9 is that chord with its ♯9 typed as the ♭3 it sounds like, on its root; and what stands for “alt” has a shape and a name', () => {
    expect(get('E G# B D G').name).toBe('E7♯9'); expect(get('C E Bb D# G#').name).toBe('C7♯5♯9'); expect(get('C E Bb Eb Ab').name).toBe('C7♯5♯9'); expect(get('G E G# B D').name).not.toMatch(/♯9/);
    const no = readChord('C7alt'); expect(no.ok ? '' : no.error).toMatch(/like C7♯5♯9\.$/);
  });
});
