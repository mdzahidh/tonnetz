// The blues' moves between its three chords (no DOM): every chord is a dominant 7th, so each carries a tritone
// between its 3 and ♭7, the guide tones; the 12-bar form changes chord five ways, and each change moves those
// two notes by half steps (or, V → IV, by whole steps together). The voices are computed from the chords, the
// names and the why are the standard ones. Then the common substitutes, each still a pull into one of the three.
import { blues, type BluesChord } from './theory';
import { pcOf, plainName, pretty, spellUp, halfStepsUp } from '../models/note';
import type { Quality } from '../models/numerals';

export interface Voice { from: string; to: string; frets: number }
export interface BluesMove {
  from: BluesChord; to: BluesChord;
  /** the bars where the form makes this change, 1-based: [4, 5] is bar 4 into bar 5 (12 → 1 wraps) */
  bars: [number, number][];
  term: string; why: string;
  /** the same move in a beginner's words: what it is in the 12 bars, with no term the level has not got (B8) */
  plain: { term: string; why: string };
  voices: Voice[];          // the guide tones (3 and ♭7) and where they go
  held: string[];           // the notes both chords share
}
export interface BluesSub { chord: string; numeral: string; to: BluesChord; term: string; why: string;
  /** the substitute itself, and the chord it moves into next (the target, or for a ii–V the V before it) */
  src: { name: string; root: string; quality: Quality }; next: BluesChord }

const step = (a: string, b: string) => { const d = halfStepsUp(a, b); return d > 6 ? d - 12 : d; };
/** the source's 3 and ♭7, each to one of the targets: the pairing that moves least */
function guide(from: BluesChord, targets: [string, string]): Voice[] {
  const src = [from.tones[1], from.tones[3]];
  const ways = [[0, 1], [1, 0]].map(([i, j]) => [[src[0], targets[i]], [src[1], targets[j]]].map(([f, t]) => ({ from: pretty(f), to: pretty(t), frets: step(f, t) })));
  const cost = (vs: Voice[]) => vs.reduce((s, v) => s + Math.abs(v.frets), 0);
  return ways.sort((x, y) => cost(x) - cost(y))[0];
}

export function bluesMoves(root: string) {
  const b = blues(root), [I, IV, V] = b.chords, P = pretty;
  const at = (c: BluesChord) => b.chords.indexOf(c);
  const barsOf = (f: BluesChord, t: BluesChord) => b.form.flatMap((c, i) => (c === f && b.form[(i + 1) % 12] === t ? [[i + 1, (i + 1) % 12 + 1] as [number, number]] : []));
  const shared = (f: BluesChord, t: BluesChord) => f.tones.filter(n => t.tones.some(m => pcOf(m) === pcOf(n))).map(P);
  const mk = (f: BluesChord, t: BluesChord, term: string, why: string, plain: [string, string]): BluesMove =>
    ({ from: f, to: t, bars: barsOf(f, t), term, why, plain: { term: plain[0], why: plain[1] }, voices: guide(f, [t.tones[1], t.tones[3]]), held: shared(f, t) });
  const moves: BluesMove[] = [
    mk(I, IV, `${I.name} as the V7 of ${P(IV.root)}`,
      `${I.name} is the dominant 7th of ${P(IV.root)}: its guide tones each fall a half step onto ${IV.name}’s. A quick-change blues makes this move in bar 1 → 2 too.`,
      ['to the IV: the first change', `The first chord change of the 12 bars: ${I.name} leans toward ${IV.name}.`]),
    mk(IV, I, 'the plagal return (IV → I)',
      `Home again: the guide tones each rise a half step, and ${P(IV.root)} falls to ${P(I.tones[1])}, the 4 → 3 of an amen cadence.`,
      ['back home', `Home again, a soft landing: two notes of ${IV.name} each rise one fret.`]),
    mk(I, V, 'up to V (I → V)',
      `Both guide tones rise a half step. In bar 8 → 9 it opens the form’s last line; in bar 11 → 12 it is the turnaround, which sets up bar 1.`,
      ['up to the V', `It opens the last line, and at the very end it is the turnaround: ${V.name} sets up the next 12 bars.`]),
    mk(V, IV, 'the blues retrogression (V → IV)',
      `V steps back to IV instead of resolving, a move classical harmony avoids and the blues makes its own: the guide tones fall a whole step together.`,
      ['down to the IV', `${V.name} steps down to ${IV.name} instead of going straight home: a move the blues made its own.`]),
    mk(V, I, 'the dominant resolution (V → I)',
      `The guide tones each fall a half step, as in I → IV: ${P(V.tones[1])} to ${P(I.tones[3])}, ${I.name}’s ♭7, and ${P(V.tones[3])} to ${P(I.tones[1])}. In the textbook resolution to a plain triad the leading tone ${P(V.tones[1])} rises to ${P(I.root)} instead; blues players do either.`,
      ['home from the V', `The strongest pull in the blues: ${V.name}, the tension chord, goes home to ${I.name}.`]),
  ];
  const n = (s: number, f: number, q: string) => plainName(spellUp(root, s, f)) + q;
  const src = (s: number, f: number, q: Quality) => ({ name: n(s, f, q), root: plainName(spellUp(root, s, f)), quality: q });
  const subs: BluesSub[] = ([
    { chord: n(1, 1, '7'), src: src(1, 1, '7'), next: I, numeral: '♭II7', to: I, term: 'tritone substitute for V7',
      why: `It shares ${V.name}’s tritone and slides into ${I.name} by half steps from above: bar 12 of a jazz blues.` },
    { chord: n(3, 6, '°7'), src: src(3, 6, '°7'), next: I, numeral: '♯iv°7', to: I, term: 'passing diminished chord',
      why: `Bar 6, after ${IV.name}: the bass climbs ${P(IV.root)} → ${n(3, 6, '')} → ${P(I.tones[2])}, ${I.name}’s 5th, back home by half steps.` },
    { chord: `${n(4, 7, 'm7')} → ${I.name}`, src: src(4, 7, 'm7'), next: I, numeral: 'v7 → I7', to: IV, term: 'a ii–V into IV',
      why: `Bar 4 of a jazz blues: ${I.name} gets its own ii, so the move into ${IV.name} is a ii–V–I in ${P(IV.root)}.` },
    { chord: n(5, 8, '7'), src: src(5, 8, '7'), next: V, numeral: '♭VI7', to: V, term: 'chromatic approach',
      why: `In the turnaround, every note of ${n(5, 8, '7')} slides a half step down onto ${V.name}.` },
    { chord: n(1, 2, 'm7'), src: src(1, 2, 'm7'), next: V, numeral: 'ii7', to: V, term: 'ii–V home',
      why: `Bar 9 of a jazz blues: ${n(1, 2, 'm7')} → ${V.name} → ${I.name}, the ii–V–I of the home key.` },
  ] as BluesSub[]);
  return { moves, subs, at };
}
