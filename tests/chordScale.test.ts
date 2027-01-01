// A chord in a key: its chord scale, avoid notes and triads over the root (src/models/chordScale.ts), and its
// guitar voicings (src/models/voicings.ts).
import { describe, expect, it } from 'vitest';
import { mod } from '../src/core/cd';
import { chordScale, triadsOver, bluesChordScale } from '../src/models/chordScale';
import { readChord, type TypedChord } from '../src/models/chordText';
import { pcOf, spellUp, pretty as pretty_ } from '../src/models/note';
import type { Key } from '../src/models/scales';
import { boxes, boxVoicings, closeTriads, fretString, inBox, triadOver, handMove, homePosition, spread, voicings } from '../src/models/voicings';
import { TUNING } from '../src/models/pitch';

const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(r.error); return r.chord; };
const K = (tonic: string, kind: '' | 'm' = ''): Key => ({ tonic, kind });
const scaleOf = (c: string, k: Key) => chordScale(read(c), k);
const avoids = (c: string, k: Key) => scaleOf(c, k).notes.filter(n => n.avoid).map(n => n.label);
const over = (c: string, k: Key) => Object.fromEntries(triadsOver(read(c), scaleOf(c, k)).map(t => [t.name, t]));

describe('the chord scale', () => {
  it('is the key’s scale from the chord’s root, named by its mode', () => {
    expect(scaleOf('Dm7', K('C')).name).toBe('D Dorian');
    expect(scaleOf('Dm7', K('F')).name).toBe('D Aeolian (natural minor)');
    expect(scaleOf('Dm7', K('B♭')).name).toBe('D Phrygian');
    expect(scaleOf('G7', K('C')).name).toBe('G Mixolydian');
    expect(scaleOf('Bm7b5', K('C')).name).toBe('B Locrian');
  });
  it('takes in the notes of a chord from outside the key', () => {
    // (E7 in A minor is not outside: its G♯ is the key's raised 7th, decision 4; see K37 below)
    const e7 = scaleOf('E7', K('A', 'm'));
    expect([e7.name, e7.how, e7.outside]).toEqual(['E Phrygian dominant', 'the A harmonic minor scale from E', false]);
    expect(scaleOf('A7', K('C')).name).toBe('A Mixolydian ♭13');     // V7/ii: 9 and ♭13 from the key
    expect(scaleOf('C7', K('C')).name).toBe('C Mixolydian');         // V7/IV
  });
  // decision 16 (RNB3): one derivation for every borrowed chord, as decision 8 gave the ♭VII. The chord's notes with
  // the key's own make a scale players use: E♭ in C is E♭ F G A B♭ C D, E♭ Lydian (C minor's A♭ is in neither the
  // chord nor the key); Gm in C is G A B♭ C D E F, G Dorian (the key's E, not C minor's E♭: G Phrygian). Only where
  // they make none does the chord take the parallel key's scale: A♭ in C (A♭ B C D E♭ F G is no one's) is A♭ Lydian;
  // Fm in C, C minor from F. Cm, the parallel key's own home chord, borrows that key itself.
  it('a borrowed chord keeps the key’s notes where they make a scale, else takes the parallel key’s (decision 16)', () => {
    expect(scaleOf('E♭', K('C')).name).toBe('E♭ Lydian');               // ♭III
    expect(scaleOf('E♭maj7', K('C')).name).toBe('E♭ Lydian');
    expect(scaleOf('Gm', K('C')).name).toBe('G Dorian');                 // v
    expect(scaleOf('Gm7', K('C')).name).toBe('G Dorian');
    expect(scaleOf('B♭', K('C')).name).toBe('B♭ Lydian');               // ♭VII, decision 8
    expect(scaleOf('A♭', K('C')).name).toBe('A♭ Lydian');               // ♭VI, not "Lydian ♯2"
    expect(scaleOf('Fm', K('C')).how).toBe('the C minor scale from F (borrowed from the parallel key)');
    expect(scaleOf('Cm', K('C')).name).toBe('C Aeolian (natural minor)');   // the parallel key's home
    expect(scaleOf('Cm7', K('C')).name).toBe('C Aeolian (natural minor)');
    // in every major key, the same for its ♭III and v
    for (const t of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) {
      expect(scaleOf(spellUp(t, 2, 3), K(t)).name, `♭III in ${t}`).toMatch(/ Lydian$/);
      expect(scaleOf(spellUp(t, 4, 7) + 'm', K(t)).name, `v in ${t}`).toMatch(/ Dorian$/);
    }
  });
  it('far from the key: the usual scale for the chord, said so', () => {
    const g = scaleOf('G♯m', K('C'));
    expect([g.name, g.how]).toEqual(['G♯ Dorian', 'the usual one over a minor chord (no scale of C major fits it)']);
    expect(scaleOf('F♯', K('C')).name).toBe('F♯ Ionian (major)');     // no Phrygian dominant over a far triad
    expect(scaleOf('G♯m7b5', K('C')).name).toBe('G♯ Locrian');        // no altered scale over a half-diminished chord
  });
});

describe('avoid notes: a half step above a chord tone', () => {
  it('the 11 over a major 3rd', () => {
    expect(avoids('Cmaj7', K('C'))).toEqual(['11']);
    expect(avoids('C', K('C'))).toEqual(['11']);
  });
  it('on a dominant 7th only the 11: its ♭9 and ♭13 are tensions', () => {
    expect(avoids('G7', K('C'))).toEqual(['11']);
    expect(avoids('E7', K('A', 'm'))).toEqual(['11']);
  });
  it('the ♭9 and ♭13 of a Phrygian minor 7th; the ♭9 of a half-diminished', () => {
    expect(avoids('Em7', K('C'))).toEqual(['♭9', '♭13']);
    expect(avoids('Dm7', K('B♭'))).toEqual(['♭9', '♭13']);
    expect(avoids('Bm7b5', K('C'))).toEqual(['♭9']);
  });
  it('none over Dorian; the 3rd a sus chord replaces', () => {
    expect(avoids('Dm7', K('C'))).toEqual([]);
    expect(avoids('Csus4', K('C'))).toEqual(['3']);
  });
  it('says which chord tone it sits on', () => {
    expect(scaleOf('Cmaj7', K('C')).notes.find(n => n.avoid)!.avoid).toBe('a half step above the 3');
    expect(scaleOf('Em7', K('C')).notes.find(n => n.avoid)!.avoid).toBe('a half step above the root');
  });
});

describe('triads over the root', () => {
  it('are stacked in thirds from the root and name what they make', () => {
    expect(triadsOver(read('Dm7'), scaleOf('Dm7', K('C'))).map(t => t.name)).toEqual(['Dm', 'F', 'Am', 'C', 'Em', 'G', 'B°']);
    expect(over('Dm7', K('C')).Am.result).toBe('Dm9');
    expect(over('C', K('C')).Em.result).toBe('Cmaj7');
    expect(over('C', K('C')).Am.result).toBe('C6');
  });
  it('change with the key: the same chord, one note apart', () => {
    expect(over('E7', K('A')).Bm.result).toBe('E9');
    expect(over('E7', K('A', 'm'))['B°'].result).toBe('E7♭9');
    expect(over('Dm7', K('B♭'))['A°'].avoid).toEqual({ label: '♭9', why: 'a half step above the root' });
  });
  it('the chord’s own triads add nothing', () => {
    const t = over('Dm7', K('C'));
    expect([t.Dm.inside, t.F.inside, t.Am.inside]).toEqual([true, true, false]);
  });
});

describe('guitar voicings', () => {
  const pcs = (s: string) => { const c = read(s); return { pcs: [...new Set(c.notes.map(pcOf))], bass: pcOf(c.bass ?? c.root) }; };
  const shapes = (s: string, optional: number[] = []) => { const { pcs: p, bass } = pcs(s); return voicings(p, bass, optional).map(fretString); };
  it('finds the open and barre shapes guitarists use', () => {
    expect(shapes('C')).toEqual(expect.arrayContaining(['x32010', 'x35553', '8-10-10-9-8-8']));
    expect(shapes('E')).toContain('022100');
    expect(shapes('Am')).toContain('x02210');
    expect(shapes('G7')).toContain('320001');
    expect(shapes('F')).toContain('133211');
  });
  it('plays every chord tone, the bass lowest, with at most four fingers', () => {
    for (const s of ['C', 'Dm7', 'G7', 'Cmaj7', 'F#m7b5', 'Bb', 'C/E', 'E7#9']) {
      const { pcs: p, bass } = pcs(s);
      for (const v of voicings(p, bass)) {
        const got = new Set(v.midi.map(m => mod(m, 12)));
        expect(p.every(x => got.has(x))).toBe(true);
        expect(mod(v.midi[0], 12)).toBe(bass);
        expect(v.fingers).toBeLessThanOrEqual(4);
        expect(v.midi.every((m, i) => TUNING.includes(m - (v.frets.filter(f => f !== null)[i] as number)))).toBe(true);
      }
    }
  });
  it('spreads its picks along the neck', () => {
    const ps = spread(voicings(pcs('C').pcs, 0)).map(v => v.pos).sort((a, b) => a - b);
    expect(ps.every((p, i) => !i || p - ps[i - 1] >= 2)).toBe(true);
  });
  it('the home position: open for C, G, E and A; the first fret for F and B♭', () => {
    const tonic = (s: string) => pcs(s).pcs;
    expect(['C', 'G', 'E', 'A', 'D'].map(s => homePosition(tonic(s)))).toEqual([0, 0, 0, 0, 0]);
    expect(['F', 'Bb'].map(s => homePosition(tonic(s)))).toEqual([1, 1]);
  });
  it('the triads on the neck: every inversion on every string set, in close position', () => {
    const am = closeTriads([9, 0, 4]), on = (set: number) => am.filter(t => t.set === set).map(t => t.frets.join('-'));
    expect(on(3)).toEqual(['2-1-0', '5-5-5', '9-10-8', '14-13-12']);       // G B E: A C E, C E A, E A C, A C E
    expect(on(0)).toEqual(['5-3-2', '8-7-7', '12-12-10']);                    // E A D: A C E, C E A, E A C
    for (let s = 0; s < 4; s++) expect(new Set(am.filter(t => t.set === s).map(t => t.inv)).size).toBe(3);
  });
  it('the key’s five boxes (CAGED), up the neck', () => {
    const at = (t: number, m = false) => boxes(t, m).map(b => `${b.shape} ${b.lo}-${b.hi}`);
    expect(at(0)).toEqual(['C 0-3', 'A 2-6', 'G 4-8', 'E 7-10', 'D 9-13']);           // the A box: the stretch to F
    expect(at(7)).toEqual(['G 0-4', 'E 2-5', 'D 4-8', 'C 7-10', 'A 9-13']);           // the G box at the nut: frets 0–4
    expect(at(4)).toEqual(['E 0-4', 'D 1-5', 'C 4-7', 'A 6-10', 'G 8-12']);           // E major's open position: E F♯ G♯ on the low E
    expect(at(9, true)).toEqual(['A 0-3', 'G 2-6', 'E 4-8', 'D 7-10', 'C 9-13']);   // A minor: C major's boxes, named by Am's shapes
  });
  it('the shapes in a box: the ones guitarists play there', () => {
    const inC = (s: string) => { const { pcs: p, bass } = pcs(s); return boxes(0, false).map(b => boxVoicings(p, bass, [], b).map(fretString)); };
    const c = inC('C'), g = inC('G');
    expect([c[0], c[1], c[3]].map(x => x[0])).toEqual(['x32010', 'x35553', '8-10-10-9-8-8']);
    expect([g[0], g[1], g[3]].map(x => x[0])).toEqual(['320003', '355433', 'x-10-9-7-8-7']);
  });
  it('the hand’s move: nothing to the same shape, one half step for a leading-tone change', () => {
    const v = (s: string, f: string) => voicings(pcs(s).pcs, pcs(s).bass).find(x => fretString(x) === f)!;
    expect(handMove(v('C', 'x32010'), v('C', 'x32010'))).toBe(0);
    expect(handMove(v('C', 'x32010'), v('Am', 'x02210'))).toBeGreaterThan(0);
  });

  it('every diagram the window draws is playable', () => {
    // one note per string; the played strings adjacent (muted only outside the block, or between the bass and an
    // upper triad); the fretted notes within four frets; at most four fingers; the lowest note the bass; every
    // required chord tone present; inside the box it was drawn for
    const chords = ['C', 'Cm', 'C7', 'Cmaj7', 'Cm7', 'Cm7b5', 'Cdim7', 'C6', 'Csus4', 'Caug', 'C9', 'C/E', 'C7#9'];
    const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    let n = 0;
    for (const k of roots) for (const minor of [false, true]) for (const b of boxes(pcOf(k), minor)) for (const q of chords) for (const rt of ['C', 'E', 'G', 'A', 'Bb']) {
      const c = read(q.replace(/^C/, rt).replace('/E', '/' + (read(rt).notes[1]))), { pcs: p, bass } = pcs(c.name);
      for (const v of boxVoicings(p, bass, [], b)) {
        n++;
        const idx = v.frets.flatMap((f, s) => (f === null ? [] : [s]));
        const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
        expect(idx[idx.length - 1] - idx[0] + 1).toBe(idx.length);                 // adjacent strings
        expect(inBox(v.frets, b)).toBe(true);
        expect(fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0).toBeLessThanOrEqual(3);
        expect(v.fingers).toBeLessThanOrEqual(4);
        expect(mod(v.midi[0], 12)).toBe(bass);
        expect(p.every(x => v.midi.some(m => mod(m, 12) === x))).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(1000);
    for (let r = 0; r < 12; r++) for (const home of [0, 3, 5, 7, 10]) {
      const v = triadOver(r, [mod(r + 4, 12), mod(r + 7, 12), mod(r + 11, 12)], home);   // the iii triad over the root: maj7
      if (!v) continue;
      const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
      expect(v.frets.filter(f => f !== null)).toHaveLength(4);
      expect(fretted.length ? Math.max(...fretted) - Math.min(...fretted) : 0).toBeLessThanOrEqual(3);
      expect(mod(v.midi[0], 12)).toBe(r);
    }
    for (let r = 0; r < 12; r++) for (const t of closeTriads([r, mod(r + 3, 12), mod(r + 7, 12)]))
      expect(Math.max(...t.frets) - Math.min(...t.frets)).toBeLessThanOrEqual(3);
  });

  it('every box holds an unbroken run of the scale, in every key', () => {
    // ascending through a box string by string, no scale note is skipped: each box is a playable scale position
    const MAJ = [0, 2, 4, 5, 7, 9, 11];
    for (let t = 0; t < 12; t++) for (const minor of [false, true]) {
      const major = minor ? (t + 3) % 12 : t, scale = MAJ.map(f => (major + f) % 12);
      for (const b of boxes(t, minor)) {
        const ms = [...new Set(TUNING.flatMap(o => Array.from({ length: b.hi - b.lo + 1 }, (_, i) => o + b.lo + i).filter(m => scale.includes(mod(m, 12)))))].sort((x, y) => x - y);
        for (let i = 1; i < ms.length; i++) {
          const between = Array.from({ length: ms[i] - ms[i - 1] - 1 }, (_, k) => ms[i - 1] + k + 1).filter(m => scale.includes(mod(m, 12)));
          expect(between, `${t}${minor ? 'm' : ''} ${b.shape} ${b.lo}-${b.hi}: a gap at MIDI ${ms[i - 1]}`).toEqual([]);
        }
        expect(ms[ms.length - 1] - ms[0]).toBeGreaterThanOrEqual(24);   // two octaves at least
      }
    }
  });
});

describe('K37: a minor key’s V is the key’s own on the neck (decision 4)', () => {
  const MINOR = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  it('V and V7 are never "outside"; their scale is Phrygian dominant, the 5th mode of harmonic minor; V7 has its avoid note', () => {
    for (const t of MINOR) {
      const k = K(t, 'm'), V = read(t + 'm').notes[2];   // the 5th of i is V's root
      for (const s of ['', '7']) {
        const sc = chordScale(read(V + s), k);
        expect(sc.outside, `${V}${s} in ${t} minor`).toBe(false);
        expect(sc.name, `${V}${s} in ${t} minor`).toMatch(/Phrygian dominant$/);
        expect(sc.how).toBe(`the ${t} harmonic minor scale from ${V}`);
      }
      // the 4 is a half step above the 3rd (the leading tone): V7's avoid note
      const av = chordScale(read(V + '7'), k).notes.filter(n => n.avoid).map(n => n.label);
      expect(av, `${V}7 in ${t} minor`).toEqual(['11']);
    }
  });
});

describe('THEORY-8: "borrowed from the parallel key" is said only of a chord the parallel key holds (G17)', () => {
  const TONICS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SYMS = ['', 'm', '7', 'maj7', 'm7', '°', '°7', 'ø7', '6', 'add9', 'sus4', '+'];
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10, 11];

  it('in all 24 keys, any chord the line calls borrowed has every note in the parallel key', () => {
    const bad: string[] = [];
    for (const t of TONICS) for (const kind of ['', 'm'] as const) {
      const par = (kind ? MAJ : MIN).map(f => mod(pcOf(t) + f, 12));
      for (const r of ROOTS) for (const sym of SYMS) {
        const c = read(r + sym), how = chordScale(c, K(t, kind)).how;
        if (how.includes('borrowed') && !c.notes.every(n => par.includes(pcOf(n)))) bad.push(`${c.name} in ${t}${kind}: ${how}`);
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it('G°7 in C: the C minor scale with its D♭ and F♭, not "borrowed"; A♭ in C is borrowed', () => {
    expect(scaleOf('G°7', K('C')).how).not.toContain('borrowed');
    expect(scaleOf('Ab', K('C')).how).toContain('borrowed from the parallel key');
  });
});

describe('THEORY-8: "harmonic minor" only for the harmonic minor scale (the fresh read of RR2, RA4)', () => {
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SYMS = ['', 'm', '7', 'maj7', 'm7', '°', '°7', 'ø7', '6', 'm6', 'mMaj7', '+', '7♭9'];
  const HM = [0, 2, 3, 5, 7, 8, 11];
  it('in every minor key, a scale called "harmonic minor" holds exactly that scale’s notes, spelled as it spells them', () => {
    const bad: string[] = [];
    for (const t of MINORS) {
      for (const r of ROOTS) for (const sym of SYMS) {
        const c = read(r + sym), sc = chordScale(c, K(t, 'm'));
        if (!sc.how.includes('harmonic minor') || / has its notes, as /.test(sc.how)) continue;      // (held by sound alone, and said so: A♭° in A minor, as G♯ B D)
        // (the home minor-major 7th takes melodic minor first and names harmonic minor second: decision 31; its notes
        // are then melodic minor's, from the key's tonic)
        if (/ melodic minor$/.test(sc.name)) {
          const mel = [0, 2, 3, 5, 7, 9, 11].map((f, i) => spellUp(t, i, f)).sort().join(' ');
          if (pcOf(c.root) !== pcOf(t) || sc.notes.map(n => n.name).sort().join(' ') !== mel || !sc.how.includes(`${t} harmonic minor fits too`)) bad.push(`${c.name} in ${t} minor: ${sc.name}`);
          continue;
        }
        // (the scale named as the key, or as its other name where the key's own spelling of the chord's degree is
        // theoretical: G° in G♯ minor is read in A♭ harmonic minor, not with F𝄪, R7D8)
        const named = sc.how.match(/([A-G][♯♭]?) harmonic minor/)![1];
        expect(pcOf(named), sc.how).toBe(pcOf(t));
        const want = HM.map((f, i) => spellUp(named, i, f).replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫')).sort().join(' ');
        const got = sc.notes.map(n => n.name).map(x => x.replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫')).sort().join(' ');
        if (got !== want || sc.outside) bad.push(`${c.name} in ${t} minor: ${sc.name}, ${got}${sc.outside ? ', outside' : ''}`);
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('B°7 in A minor (B D F A♭) is not "the A harmonic minor scale from B" and is outside; G♯°7 is the key’s own', () => {
    expect(scaleOf('B°7', K('A', 'm')).how).not.toContain('harmonic minor');
    expect(scaleOf('B°7', K('A', 'm')).outside).toBe(true);
    expect(scaleOf('G#°7', K('A', 'm')).how.startsWith('the A harmonic minor scale from G♯;')).toBe(true);
    expect(scaleOf('G#°7', K('A', 'm')).outside).toBe(false);
  });
});

describe('THEORY-8: no scale with two names on one fret (the fresh read of RR2, RA5)', () => {
  const T: [string, '' | 'm'][] = [...['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].map((t): [string, '' | 'm'] => [t, '']),
    ...['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'].map((t): [string, '' | 'm'] => [t, 'm'])];
  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SYMS = ['', 'm', '7', 'maj7', 'm7', '°', '°7', 'ø7', '6', 'add9', 'sus4', '+', '7♭9', '7♯9', 'mMaj7'];
  it('in all 24 keys, every chord scale holds each fret once', () => {
    const bad: string[] = [];
    for (const [t, k] of T) for (const r of ROOTS) for (const sym of SYMS) {
      const c = read(r + sym), sc = chordScale(c, K(t, k)), pcs = sc.notes.map(n => pcOf(n.name));
      if (new Set(pcs).size < pcs.length) bad.push(`${c.name} in ${t}${k}: ${sc.name}`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('C°7 in C: its notes alone, and the diminished scale named as what fits', () => {
    const sc = scaleOf('C°7', K('C'));
    expect([sc.name, sc.how]).toEqual(['C E♭ G♭ B𝄫', 'no scale of C major fits it: its notes alone (the diminished scale, whole–half, does)']);
  });
});

describe('THEORY-8: a dominant 7sus4 keeps the key’s Mixolydian (the fresh read of RR2, RA16)', () => {
  it('C7sus4 in C is C Mixolydian, not "borrowed" C Aeolian; G7sus4 in C stays G Mixolydian', () => {
    expect(scaleOf('C7sus4', K('C')).name).toBe('C Mixolydian');
    expect(scaleOf('C7sus4', K('C')).how).not.toContain('borrowed');
    expect(scaleOf('G7sus4', K('C')).name).toBe('G Mixolydian');
  });
});

// RR3.4 (G7, G14): the Blues view's scales
import { blues } from '../src/models/blues';
const BLUES_ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
describe('G7, G14: the Blues view’s scales', () => {
  it('12 blues keys × I7, IV7, V7: the chord’s own scale is its root’s Mixolydian, never one read from a minor key', () => {
    const bad: string[] = [];
    for (const r of BLUES_ROOTS) for (const ch of blues(r).chords) {
      const rc = readChord(ch.name), sc = rc.ok ? bluesChordScale(rc.chord) : null;
      if (!sc || sc.name !== `${pretty_(ch.root)} Mixolydian` || /minor/.test(sc.how)) bad.push(`${ch.name} in ${r}: ${sc?.name} (${sc?.how})`);
    }
    expect(bad).toEqual([]);
  });
  it('A7 in the blues: A Mixolydian, A B C♯ D E F♯ G; a chord other than a dominant 7th gets none', () => {
    const rc = readChord('A7'), sc = rc.ok ? bluesChordScale(rc.chord) : null;
    expect(sc?.notes.map(n => pretty_(n.name)).join(' ')).toBe('A B C♯ D E F♯ G');
    const dm = readChord('Dm');
    expect(dm.ok && bluesChordScale(dm.chord)).toBeNull();
  });
  it('in every blues key each box of the major pentatonic (the major key’s boxes) holds two notes on each string', () => {
    const bad: string[] = [];
    for (let r = 0; r < 12; r++) {
      const pcs = [0, 2, 4, 7, 9].map(x => (r + x) % 12);
      for (const b of boxes(r, false)) {
        const per = TUNING.map(t => { let n = 0; for (let f = b.lo; f <= b.hi; f++) if (pcs.includes((t + f) % 12)) n++; return n; });
        // (the box at the nut takes, on one string, the note the string below would have at fret −1, as the minor
        // pentatonic's does)
        if (b.lo > 0 ? per.some(n => n !== 2) : per.some(n => n < 2 || n > 3) || per.filter(n => n === 3).length > 2) bad.push(`${r} ${b.lo}-${b.hi}: ${per.join('')}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

// RR3.6 (G15, decision 8; G16): the borrowed ♭VII and the tritone substitute
describe('G15: a major key’s ♭VII takes the chord’s notes with the key’s (decision 8); a tritone substitute Lydian dominant', () => {
  it('B♭ and B♭maj7 in C: B♭ Lydian; B♭7: B♭ Lydian dominant; none of them takes C minor’s E♭', () => {
    for (const c of ['B♭', 'B♭maj7']) expect(scaleOf(c, K('C')).name).toBe('B♭ Lydian');
    const b7 = scaleOf('B♭7', K('C'));
    expect(b7.name).toBe('B♭ Lydian dominant');
    expect(b7.notes.map(n => n.name).join(' ')).toBe('B♭ C D E F G A♭');
    for (const c of ['B♭', 'B♭maj7', 'B♭7']) expect(scaleOf(c, K('C')).how).not.toMatch(/minor|borrowed/);
  });
  it('a minor key’s own VII stays its Mixolydian: G and G7 in A minor', () => {
    for (const c of ['G', 'G7']) expect(scaleOf(c, K('A', 'm')).name).toBe('G Mixolydian');
  });
  it('D♭7 in C is a tritone substitute, D♭ Lydian dominant, not "borrowed from the parallel key"', () => {
    const d = scaleOf('D♭7', K('C'));
    expect([d.name, d.how]).toEqual(['D♭ Lydian dominant', 'the usual scale over a dominant 7th off the key, such as a tritone substitute (as one, it stands for G7 and resolves a half step down to C)']);
    expect(d.notes.map(n => n.name).join(' ')).toBe('D♭ E♭ F G A♭ B♭ C♭');
    expect(scaleOf('A♭7', K('C')).how).toMatch(/it stands for D7 and resolves a half step down to G/);
  });
});

describe('the fresh read of RR3: the tritone substitute’s scale (RNB1, RNB2)', () => {
  it('RNB1: an altered dominant on that root shows no scale its own line contradicts (D♭7♭9 in C: no B♭ "from C major")', () => {
    for (const c of ['D♭7♭9', 'D♭7♯9']) {
      const sc = scaleOf(c, K('C'));
      const named = sc.how.match(/C major scale with the chord’s (.*)$/);
      // every note the line lists is the key's or the chord's
      const keyPcs = new Set([0, 2, 4, 5, 7, 9, 11]), tones = new Set(read(c).notes.map(pcOf));
      expect(sc.notes.every(n => keyPcs.has(pcOf(n.name)) || tones.has(pcOf(n.name))) || !named).toBe(true);
      expect(sc.notes.map(n => n.name)).not.toContain('B♭');
    }
  });
  it('RNB2: the substitute is found by pitch, however spelled: B7 in B♭ and E7 in E♭ are Lydian dominant', () => {
    expect(scaleOf('B7', K('B♭')).name).toBe('B Lydian dominant');
    expect(scaleOf('B7', K('B♭')).how).toMatch(/it stands for F7 and resolves a half step down to B♭/);
    expect(scaleOf('E7', K('E♭')).name).toBe('E Lydian dominant');
  });
});

describe('upper triads and scales name what they are (R7D10, R7D11, R7D5)', () => {
  const get = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return r.chord; };
  const C: Key = { tonic: 'C', kind: '' };
  it('a 7th the triad lacks goes into the symbol: Cmaj11 over C, E♭mMaj7 over E♭m in C minor, never a bare "(7"', () => {
    const r = (s: string, k: Key) => { const c = get(s); return triadsOver(c, chordScale(c, k)).map(t => t.result); };
    expect(r('C', C)).toContain('Cmaj11');
    expect(r('Ebm', { tonic: 'C', kind: 'm' })).toContain('E♭mMaj7');
    for (const t of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) for (const k of ['', 'm'] as const)
      for (const q of ['', 'm', '6', 'm6', 'add9']) {
        const c = get(t + q);
        for (const x of triadsOver(c, chordScale(c, { tonic: t, kind: k }))) expect(x.result, `${t}${q} in ${t}${k}`).not.toMatch(/\((♭?7)[,)]/);
      }
  });
  it('notes that make no scale players name are no chord scale: G7♯9 in C has its notes alone, no tensions', () => {
    const sc = chordScale(get('G7#9'), C);
    expect(sc.notes.every(n => n.tone)).toBe(true);
    expect(sc.how).toMatch(/^no scale of C major fits it/);
  });
  it('G18: a 7♭9 with no mode in the key names the half-whole diminished scale that fits it', () => {
    const sc = chordScale(get('G7b9'), C);
    expect(sc.how).toBe('no scale of C major fits it: its notes alone (the diminished scale, half–whole, does)');
    expect(chordScale(get('G7#9'), C).how).toBe('no scale of C major fits it: its notes alone (the diminished scale, half–whole, does)');
  });
  it('two chord notes on one letter fit no scale: C7/C♯ keeps C and C♯, and offers nothing more', () => {
    const sc = chordScale(get('C7/C#'), C);
    expect(sc.notes.map(n => n.name)).toEqual(expect.arrayContaining(['C', 'C♯']));
    expect(sc.notes.every(n => n.tone)).toBe(true);
  });
});

describe('the same chord, the same scale (R7D8, R7D9)', () => {
  const get = (s: string) => { const r = readChord(s); if (!r.ok) throw new Error(s); return r.chord; };
  it('the borrowed ♭VI takes Lydian in every major key, however its root is spelled', () => {
    for (const t of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) {
      const b6 = spellUp(t, 5, 8), r = /𝄫|♭♭/.test(b6) ? ({ 'B𝄫': 'A', 'E𝄫': 'D', 'A𝄫': 'G', 'D𝄫': 'C', 'B♭♭': 'A', 'E♭♭': 'D' } as Record<string, string>)[b6] ?? b6 : b6;
      expect(chordScale(get(r), { tonic: t, kind: '' }).name, `${r} in ${t}`).toMatch(/Lydian$/);
    }
  });
  it('a secondary-dominant triad takes its V7’s scale: A and A7 in C are both A Mixolydian ♭13, B and B7 in A minor Phrygian dominant', () => {
    expect(chordScale(get('A'), { tonic: 'C', kind: '' }).name).toBe(chordScale(get('A7'), { tonic: 'C', kind: '' }).name);
    expect(chordScale(get('B'), { tonic: 'A', kind: 'm' }).name).toBe(chordScale(get('B7'), { tonic: 'A', kind: 'm' }).name);
  });
});

describe('decision 31 (RR2D20): a home minor-major 7th takes melodic minor first, harmonic minor second', () => {
  const MINORS = ['A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'B♭', 'F', 'C', 'G', 'D'];
  it('in all 12 minor keys, i(maj7) is the jazz minor, its 6th a whole step above the 5th, and nothing avoided', () => {
    for (const t of MINORS) {
      const sc = scaleOf(`${t}mMaj7`, K(t, 'm'));
      const sixth = sc.notes.find(n => n.steps === 5)!;
      expect(sc.name, t).toBe(`${t} melodic minor`);
      expect(sixth.frets, t).toBe(9);
      expect(sc.notes.filter(n => n.avoid), t).toEqual([]);
      expect(sc.notes.filter(n => !n.tone).map(n => n.label), t).toEqual(['9', '11', '13']);
      expect(sc.outside, t).toBe(false);
      expect(sc.how, t).toContain(`${t} harmonic minor fits too`);
    }
    expect(scaleOf('AmMaj7', K('A', 'm')).how).toBe('the jazz minor: its 6th, F♯, a whole step above the 5th, leaves the 9, 11 and 13 all free; A harmonic minor fits too, its F rubbing a half step above the 5th');
    expect(scaleOf('F#mMaj7', K('F♯', 'm')).name).toBe('F♯ melodic minor');
  });
  it('elsewhere harmonic minor stays: V7 in minor is Phrygian dominant', () => {
    expect(scaleOf('E7', K('A', 'm')).how).toBe('the A harmonic minor scale from E');
    expect(scaleOf('AmMaj7', K('A', 'm')).name).not.toMatch(/harmonic/);
  });
});
