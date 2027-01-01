# The book's figures and sounds: specifications

For each figure a chapter asks for (`::figure <id>`) that is not yet built: what it shows, what the reader does
with it, every number it uses (derived), and the app code it can reuse. The sounds (`::listen <id>`) follow, with
their exact frequencies. Format: docs/BOOK_FORMAT.md. Outline: docs/BOOK_OUTLINE.md (its figure numbers 2a, 3a …
are given in brackets). Written 2026-12-15 with Chapters 2 to 8.

**Built already** (`src/book/figures/`): `string`, `harmonic-rows`, `spectrogram`, `plate`; sounds `build-up`,
`touch-12`, `solo-3`, `pluck-point`. **Built 2026-12-15:** every figure and sound of Part I below (Chapters 2 to 8),
`fold-twos` (F36, folded in after `triad-family`) and `interval-table` (F37, folded in after `twelve-ties`); their numbers are tested in tests/bookFigures.test.ts.

**Rules for all of them** (the outline's section 5): drawn by the app's own code; numbers from tested pure
functions, the same ones the text is checked against; what is heard is also drawn, from the same numbers; a sound
starts only on a click, is quiet, and ends; motion only as the answer to an action; keyboard and touch; Safari and
Chrome; small controls at the size the app's rules set.

**Conventions.** A4 = 440 Hz; a fretted note n half steps from A4 is 440·2^(n/12). Cents = 1200·log₂(ratio).
"Pure minus fret" is the sign used everywhere (5th +2.0, major 3rd −13.7). Open strings: E2 82.41, A2 110.00,
D3 146.83, G3 196.00, B3 246.94, E4 329.63 Hz. A "string tone" is the book's tone (`sound.ts`): whole-number
harmonics with the strengths of a pluck an inch from the bridge (`modes.ts`, `pluck(BRIDGE)`); a "plain tone" is
harmonic 1 alone.

**The chapters name their notes in the text** (A in Chapters 1 to 3, C from Chapter 5), so each figure opens on
the root its chapter names. Following the key on screen (the outline's "examples follow the reader") needs the
text to follow too; that is not built and is listed at the end.

---

## What the sound needs first

`sound.ts` plays one note at a time: `play(steps, f1)`, each step a set of harmonic strengths over one
fundamental. The new figures need three more things, all from the same additive source:

1. **Several notes at once,** each with its own fundamental (a pure ratio or a fretted pitch) and its own
   harmonic strengths: a step becomes a list of voices `{ f, amps }`. The peak rule stays: all partials of all
   voices are scaled to sum to at most 1 before the master gain.
2. **A glide:** one voice whose fundamental moves from f₀ to f₁ over the step (the sliding finger of `ruler`,
   the drawn-apart tones of `draw-apart`, the slider of `two-notes`).
3. **A held tone with a stop button** (drones under `walk` and `twelve-ties`): it stops on the button, when the
   figure leaves the screen, and by itself after 30 seconds.

Each figure draws from the list of voices it plays; one test per figure compares the two.

---

## Chapter 2

### `two-notes` (2a) · component N3, harmonic rows

**Shows.** Two rows of harmonics on one line of pitch (log frequency): a lower note and an upper note. Where a
harmonic of one coincides with a harmonic of the other, the pair is lit. A near-miss shows its gap and, under it,
the swell of its beat drawn at the true rate.

**The reader** slides the upper note from the unison to the octave (it stops gently at the pure intervals, and
fret marks stand beside them); presses play to hear both notes at the slider's position; clicks a lit or
near-miss pair to hear those two harmonics alone; flips *pure / on the frets* (the slider's stops change);
flips *one harmonic each* (both notes become plain tones).

**Parameter.** `upper=` the stop it opens on: `5th` (Chapter 2), or `unison`, `m3`, `M3`, `4th`, `tritone`,
`m6`, `M6`, `octave`, `half-step`.

**Numbers.** Lower note A4 = 440 Hz (the top string's 5th fret), harmonics 1 to 9 (3960 Hz); upper note harmonics
1 to 8. (F45, 2026-12-15: moved up from the open A, 110 Hz. At 440 Hz the half step is the roughest of the twelve
for every number of harmonics, plain tones included, as the chapter says; at 110 Hz a whole step is as rough, and
at 220 Hz it still leads when each note is one plain tone.)
- Stops, pure (ratio, cents): 1/1 0; 16/15 111.7; 9/8 203.9; 6/5 315.6; 5/4 386.3; 4/3 498.0; 45/32 590.2;
  3/2 702.0; 8/5 813.7; 5/3 884.4; 16/9 996.1; 15/8 1088.3; 2/1 1200. Fret marks at every 100¢.
- Coincidence: for the ratio p/q (lowest terms) the upper note's harmonic q is the lower note's harmonic p
  (q·(p/q)·f = p·f), and again at every multiple. Lit when the two frequencies are within 0.05 Hz.
- Near-miss: a pair of harmonics within 60¢ and not coincident. Its beat rate is the difference in Hz. Drawn as
  a swell when under 20 a second, as a hatched "rough" mark above that.
- On the frets, over A4 (upper note 440·2^(k/12)):

| Interval | Upper note | The pair | Beats a second |
|---|---|---|---|
| minor 3rd | 523.25 | 6 × 440 = 2640 against 5 × 523.25 = 2616.26 | 23.7 |
| major 3rd | 554.37 | 5 × 440 = 2200 against 4 × 554.37 = 2217.46 | 17.5 |
| 4th | 587.33 | 4 × 440 = 1760 against 3 × 587.33 = 1761.99 | 2.0 |
| 5th | 659.26 | 3 × 440 = 1320 against 2 × 659.26 = 1318.51 | 1.5 |
| minor 6th | 698.46 | 8 × 440 = 3520 against 5 × 698.46 = 3492.28 | 27.7 |
| major 6th | 739.99 | 5 × 440 = 2200 against 3 × 739.99 = 2219.97 | 20.0 |

- The half step, pure (16/15): harmonic k of one is 111.7¢ from harmonic k of the other, for every k; the first
  coincidence is the upper note's 15 with the lower note's 16 (7040 Hz), off the figure.
- The chapter's worked example is this figure at `5th`: 1320, 2640 and 3960 Hz lit.

**Reuse.** `figures/harmonicRows.ts` (the pitch line, the bars, the note names) and `modes.ts` (`cents`);
`BookState` for play and redraw; the sound with two voices and the glide.

### `roughness-curve` (2b) · still, computed; in an Advanced section

**Shows.** One curve across the octave: the summed roughness of two string tones as the upper one rises from the
unison to the octave. The simple ratios are marked on the axis, the frets under them.

**The reader** changes the number of harmonics (1, 2, 4, 6, 8) and the lower note (middle C, or the open A
string) and watches the dips deepen, fill in or move apart. No sound.

**Numbers.** Each pair of harmonics (frequencies f₁ ≤ f₂, strengths a₁, a₂) adds

d = min(a₁, a₂) · (e^(−3.5·s·(f₂ − f₁)) − e^(−5.75·s·(f₂ − f₁))),  s = 0.24 / (0.021·f₁ + 19),

summed over every harmonic of the lower note against every harmonic of the upper. Strengths 1/n. This is a
standard fit to Plomp and Levelt's curve (Sethares): a pair is roughest when f₂ − f₁ = 0.021·f₁ + 19 Hz (28 Hz
at 440 Hz, about a half step; 21 Hz at 110 Hz, about a minor 3rd).
*Verify the constants against the source before the figure is built; they are written here from memory.*
<!-- spec fix (a note, not a change): built with the constants as given here (3.5, 5.75, 0.24, 0.021, 19); the table and
the dips above are reproduced to the 3rd decimal by tests/bookFigures.test.ts. Sethares's published fit is, as far as
the builder recalls, b₁ = 3.51, b₂ = 5.75, d* = 0.24, s₁ = 0.0207, s₂ = 18.96: the rounding here moves no dip and no
claim; still to be checked against the source (Tuning, Timbre, Spectrum, Scale, appendix E). -->

Computed on 2026-12-15, C4 = 261.63 Hz, six harmonics (arbitrary units):

| Upper note | Roughness | | Upper note | Roughness |
|---|---|---|---|---|
| 16/15 | 0.413 | | 3/2 | 0.049 |
| 9/8 | 0.319 | | 8/5 | 0.137 |
| 6/5 | 0.211 | | 5/3 | 0.079 |
| 5/4 | 0.176 | | 16/9 | 0.122 |
| 4/3 | 0.120 | | 15/8 | 0.159 |
| 45/32 | 0.159 | | 2/1 | 0.004 |

Highest point: 0.42 at 90¢. Dips (local minima) at 316, 386, 498, 702 and 884¢: the minor 3rd, major 3rd, 4th,
5th (the deepest) and major 6th. A last rise to 0.17 at 1123¢, then almost nothing at the octave. On the frets:
major 3rd 0.189, 5th 0.056, tritone 0.158, half step 0.420, major 7th 0.164.

**What the text may claim from it.** That the ridge beside the unison is the highest, that the dips are the
simple ratios, that the 5th is the deepest, and that the tritone is less rough than the half step (true at C4
and at A2, with six or eight harmonics, with strengths 1/n or 0.88ⁿ). **Not** that the major 7th is rougher than
the tritone: in this model the two come out level at C4 (0.159 and 0.159) and their order changes with the mix.
The outline's section 1 says "the half step and the major 7th are the roughest"; Chapters 2 and 5 say only what
the curve supports.

**Reuse.** New drawing (an SVG path); the app's axis and label styles. A pure function `roughness(f, ratio, n)`
with a unit test on the table above.

---

## Chapter 3

### `platform` (3a) · component N9, built on N3

**Shows.** A low note's harmonic series as a row of planks (1 to 16, on the pitch line of `two-notes`). Notes
stand on it; each note lights its own first six harmonics, green on a plank, amber between two.

**The reader** moves a note up or down by a fret, adds or removes one, and presses *find the platform*: the
figure redraws the planks for the series that holds every note and plays its bottom note (in an audible
octave). A *pure / on the frets* switch shows how far each note is from its plank.

**Parameter.** `preset=`: `no-fundamental` (one note, harmonic 1 off), `major` (A C♯ E as 4 : 5 : 6; Chapter
3's first use), `open-e` (the open E chord; its second use), `open-em`, `minor`.

**How the platform is found: on ratios, never on fretted frequencies.** Each note carries an exact ratio to the
chord's lowest note: the pure reading of its distance in frets, from Chapter 5's table (3 frets 6/5, 4 frets
5/4, 7 frets 3/2, octaves ×2 …). With the ratios written over one denominator as a : b : c … in lowest terms,
the bottom note is the lowest note ÷ a. One tested function does this, and the chapters' ratios are checked
against it.
A search on the fretted frequencies with a tolerance gives **wrong answers** and must not be used: tried on
2026-12-15 with a 16¢ tolerance, the open E minor chord came out as planks 8, 12, 16, 19, 24 and 32 of a low E
(the G on harmonic 19, which is 2.5¢ from its fret: Chapter 5's "honest limit"), not as 10 : 12 : 15 on C.

**Numbers.**
- The lemma: a note on plank n has harmonic m on plank m·n.
- `major`: A3 220, C♯4 275, E4 330 Hz = 4, 5, 6 × 55 Hz. Planks filled by the three notes' harmonics: 4, 5, 6,
  8, 10, 12, 15, 16, 18, 20, 24 …; below 12 the holes are 1, 2, 3, 7, 9, 11. On the frets: 220, 277.18,
  329.63 Hz (C♯ 13.7¢ above plank 5, E 2.0¢ below plank 6).
- `open-e` (022100) on E1 = 41.20 Hz:

| String | Note | Hz | Plank | The plank's Hz | Pure minus fret |
|---|---|---|---|---|---|
| 6 | E2 | 82.41 | 2 | 82.41 | 0 |
| 5 | B2 | 123.47 | 3 | 123.61 | +2.0¢ |
| 4 | E3 | 164.81 | 4 | 164.81 | 0 |
| 3 | G♯3 | 207.65 | 5 | 206.02 | −13.7¢ |
| 2 | B3 | 246.94 | 6 | 247.22 | +2.0¢ |
| 1 | E4 | 329.63 | 8 | 329.63 | 0 |

- `open-em` (022000): ratios to E2 of 1, 3/2, 2, 12/5, 3 and 4; cleared of fractions (× 10), 10 : 15 : 20 : 24 : 30 : 40.
  Bottom note E2 ÷ 10 = 8.24 Hz, a C (a pure major 3rd below an E). On E's own platform (E1) the G sits at
  plank 4.8, so its harmonics land on a plank only at every fifth one (24, 48 …).
- `minor`: 10 : 12 : 15; for A3 C4 E4 the bottom note is 22 Hz, an F.
- Inversions of the major chord: 5 : 6 : 8 and 3 : 4 : 5, the same bottom note.
- `no-fundamental`: A2 without harmonic 1 is 220, 330, 440 … Hz; the spacing, and the platform, is still 110.
- The bottom note is played in the octave nearest 110 Hz (E: 82.41; C under E minor: 65.93 or 131.85; F under
  A minor: 87.31).
  <!-- spec fix: in "pure" the bottom note is the platform's own pitch, so F under pure A C E (A3 220) is 22 × 4 = 88 Hz,
  not the fretted F2, 87.31 (13.7¢ lower; fold-twos says 88 too); 87.31 is what "on the frets" plays. And "nearest
  110 Hz" is on a log scale: 131.85 Hz is 0.26 octave from 110, 65.93 is 0.74, so C under E minor plays at 131.85,
  as chord-with-root has it. Built so. -->

**Reuse.** `figures/harmonicRows.ts` for the rows and the pitch line; the chord's notes can be shown beside the
figure with the app's chord grid (`src/models/grips.ts`); the sound with several voices.
**Later chapters** (12, 13, 20) will ask for presets with harmonic 7 (4 : 5 : 6 : 7); those are given as ratios,
like the rest.

### `triad-family` (3b) · component N3, small

**Shows.** A major chord as three rows of harmonics and, above them, the one low series they all fit, planks 4,
5 and 6 marked.

**The reader** flips *pure / on the frets* and presses play. On the frets the 3rd's row slides up and its
meeting places open into beats, drawn at their true rate.

**Numbers.** A major on A3. Pure: 220, 275, 330 Hz; series on 55 Hz. On the frets: 220, 277.18, 329.63 Hz.
Beats on the frets: the 3rd against the root, 4 × 277.18 = 1108.73 against 5 × 220 = 1100: 8.7 a second; the
5th against the root, 2 × 329.63 = 659.26 against 3 × 220 = 660: 0.7 a second; the 5th against the 3rd,
5 × 329.63 = 1648.14 against 6 × 277.18 = 1663.10: 15.0 a second.

**Reuse.** `two-notes` with a third row.

### `fold-twos` (not in the outline; F36) · new component, small; the planks of `platform`

**Shows.** Two to four notes in a row, lowest first, each a column. Under each note, three lines of numbers, one
for each step, appearing as the step is pressed:

0. the note's pure ratio to the lowest note (1, 5/4, 3/2), with its name and degree;
1. **Clear the fractions:** the multiplier (× 4) and the whole numbers (4 : 5 : 6). A strip of planks under the
   row (the pitch line of `platform`, planks 1 to 16, or to the highest number in use) lights the planks the
   notes stand on, and shows the bottom note's frequency as the greatest common divisor of the notes' (55 Hz);
2. **Fold out the 2s:** every even number halves, one halving at a time (4 → 2 → 1; 6 → 3), its marker dropping
   an octave along the strip at each halving and keeping its note name; odd numbers stay. The line ends at the
   odd parts (1 : 5 : 3);
3. **Find the 1:** the note whose odd part is 1 is ringed and named ("A holds the 1"), and every other note
   reads "A's harmonic 5", "A's harmonic 3". If no note holds the 1, an empty, dashed column appears at the left
   for the hidden note, named and with its odd part 1 ("F, not in the chord"), and each note reads "F's harmonic
   5", and so on. Under the row, one line for each pair whose odd parts divide: "15 ÷ 5 = 3: E is A's harmonic 3";
   and for the root's pairs that do not: "3 does not divide by 5: C is not among A's harmonics".

**The reader** presses the three steps in order (or *all*, which runs them one after another, each as the answer
to the press; with reduced motion the numbers change without the halving animation); picks the notes: a preset,
or any two to four of the twelve degrees over the root, each raised or lowered by an octave; presses a note to
hear it; presses *hidden note* (step 3, when there is one) to hear it under the chord. A degree with two pure
readings in Chapter 5's table (the 2, the ♭7, the ♭5) carries a small switch between them, and the steps run
again: the same fret, two answers (Chapter 6's point, on the figure).

**Parameter.** `preset=`: `major` (Chapter 3's first use), `minor` (its second), `fifth`, `inverted` (the major
chord with its 3rd lowest), `major7` (the minor chord with its hidden note sounded), `root-5-7` (Zahid's own
first example, 1, 3/2, 15/8).

**How it is worked: on exact ratios, never on fretted frequencies** (as `platform`; the same tested function
finds the bottom note, and the chapters' numbers are checked against it).
- Each note i has a ratio pᵢ/qᵢ to the lowest note, in lowest terms: the pure reading of its distance in frets
  from Chapter 5's table (octaves × 2).
- Step 1: L = the least common multiple of the qᵢ; nᵢ = pᵢ·L/qᵢ. The nᵢ then have no common factor (the lowest
  note is 1/1, so its number is L; a prime dividing every nᵢ would divide L, and the note whose qᵢ carries that
  prime's full power in L has nᵢ free of it). So the bottom note is the lowest note ÷ L, which in hertz is the
  greatest common divisor of the notes' frequencies.
- Step 2: oᵢ = nᵢ with every factor 2 removed (the odd part; nᵢ = 2^k·oᵢ, k halvings, k octaves).
- Step 3: the 1 is held by a note with oᵢ = 1 (an octave of the bottom note); if none, the bottom note is hidden.
  Note i is a harmonic of note j, octaves aside, exactly when oⱼ divides oᵢ; the harmonic is oᵢ ÷ oⱼ.
- The hidden note's name: the root is its harmonic o (the root's odd part), so it lies below the root by the
  interval of harmonic o, octaves aside: 3, a 5th; 5, a major 3rd; 9, a whole step; 15, a major 7th (or a half
  step above); 45, a tritone.

**Numbers.** Pure tuning throughout; root A3 = 220 Hz (the chapter's A).

| Preset | Ratios | × | Whole numbers | Odd parts | The 1 | Hz | Bottom note (the gcd) |
|---|---|---|---|---|---|---|---|
| `major` A C♯ E | 1, 5/4, 3/2 | 4 | 4 : 5 : 6 | 1 : 5 : 3 | A | 220, 275, 330 | 55 Hz, A, two octaves down |
| `minor` A C E | 1, 6/5, 3/2 | 10 | 10 : 12 : 15 | 5 : 3 : 15 | hidden: F | 220, 264, 330 | 22 Hz, F, three octaves and a major 3rd down |
| `fifth` A E | 1, 3/2 | 2 | 2 : 3 | 1 : 3 | A | 220, 330 | 110 Hz, A |
| `inverted` C♯ E A | 1, 6/5, 8/5 | 5 | 5 : 6 : 8 | 5 : 3 : 1 | A | 275, 330, 440 | 55 Hz, A |
| `major7` F A C E | 1, 5/4, 3/2, 15/8 | 8 | 8 : 10 : 12 : 15 | 1 : 5 : 3 : 15 | F | 176, 220, 264, 330 | 22 Hz, F |
| `root-5-7` A E G♯ | 1, 3/2, 15/8 | 8 | 8 : 12 : 15 | 1 : 3 : 15 | A | 220, 330, 412.5 | 27.5 Hz, A, three octaves down |

- The divisibility lines. `minor`: 15 ÷ 5 = 3, E is A's harmonic 3; 3 does not divide by 5, C is not among A's
  harmonics; 15 ÷ 3 = 5, E is C's harmonic 5. `root-5-7`: 15 ÷ 3 = 5, G♯ is E's harmonic 5. `major7`: 15 ÷ 5 = 3
  and 15 ÷ 3 = 5.
- The halvings, as sound and as markers on the strip. `major`: plank 4, 220 → 110 → 55 Hz; plank 6, 330 → 165 Hz;
  plank 5, 275 Hz, stays. `minor`: plank 10, 220 → 110 Hz (plank 5 of 22 Hz); plank 12, 264 → 132 → 66 Hz (plank
  3); plank 15, 330 Hz, stays.
- The hidden note is played in the octave nearest 110 Hz, as a string tone: F under A C E, 22 × 4 = 88 Hz (the
  fretted F is 87.31 Hz, 13.7¢ lower, since the pure F is a pure major 3rd under A).
- Two notes, for the reader's own picks (Chapter 5's table): 4th 3 : 4 → 3 : 1; major 3rd 4 : 5 → 1 : 5; minor
  3rd 5 : 6 → 5 : 3, hidden note the root ÷ 5; major 6th 3 : 5 → 3 : 5, hidden note the root ÷ 3; ♭7 9 : 16 →
  9 : 1; ♭2 15 : 16 → 15 : 1; ♭5 45 : 64 → 45 : 1.
- The switch on a degree with two readings. The 2: 9/8 gives 8 : 9 → 1 : 9 (the root holds the 1); 10/9 gives
  9 : 10 → 9 : 5 (hidden note the root ÷ 9, a whole step under it: B♭ under C). The two are 9/8 ÷ 10/9 = 81/80
  apart, 1200·log₂(81/80) = 21.5¢. The ♭7: 16/9 → 9 : 1; 9/5 → 5 : 9. The ♭5: 64/45 → 45 : 1; as ♯4, 45/32 →
  1 : 45; as 7/5 → 5 : 7.
- With four notes the numbers can grow: C E G B♭ with the ♭7 as 16/9 is 36 : 45 : 54 : 64 → 9 : 45 : 27 : 1 (the
  B♭ holds the 1); with 9/5 it is 20 : 25 : 30 : 36 → 5 : 25 : 15 : 9 (hidden note the root ÷ 20, an A♭). The
  strip then shows only the planks in use, on a broken scale; the numbers are never rounded.

**Tests.** The function's output for every preset equals the table above and the numbers printed in Chapters 3,
5 and 6 (4 : 5 : 6 → 1 : 5 : 3; 10 : 12 : 15 → 5 : 3 : 15; 5 : 6 : 8 → 5 : 3 : 1; 3 : 4 : 5 → 3 : 1 : 5;
45 : 54 : 64 → 45 : 27 : 1; 16 : 20 : 25 → 1 : 5 : 25; Chapter 5's eleven rows); the voices played at each
halving are the frequencies drawn.

**Reuse.** `platform`'s planks, pitch line and bottom-note function; `figures/harmonicRows.ts` for the strip;
the app's degree labels (`src/view/notes.ts`); the sound with several voices (BOOK_FIGURES.md, "What the sound
needs first").

---

## Chapter 4

### `ruler` (4a) · component N4

**Shows.** One string drawn to scale, nut at the left, with frets 1 to 24. Under it, the still points of Chapter
1: 1/2, 1/3, 2/3, 1/4, 1/5, 2/5, 3/5, 1/6.

**The reader** slides a finger along the string and hears the note under it, continuously, with a soft tick at
each fret. A readout gives the string left (mm and fraction), the ratio to the open string, the note, and the
distance from the nearest fret in cents. The finger settles gently on frets and on still points.

**Parameter.** `mode=frets` (the default) or `mode=equal-lengths`: wires a fixed distance apart, each as wide as
the real 1st fret.

**Numbers.** String L = 648 mm, open A2 = 110 Hz.
- Fret k at xₖ = L·(1 − 2^(−k/12)): 1 → 36.4 mm; 2 → 70.7; 3 → 103.1; 4 → 133.7; 5 → 162.5; 7 → 215.5;
  9 → 262.7; 12 → 324.0; 16 → 390.8; 19 → 431.8; 24 → 486.0. Spaces: nut to fret 1, 36.4 mm; fret 12 to 13,
  18.2 mm (exactly half).
- Each fret: frequency × 2^(1/12) = 1.05946; string left × 0.94387; one part in 17.817 removed.
- A finger at x: string left L − x; ratio L/(L − x); frets from the nut 12·log₂(L/(L − x)); cents from the
  nearest fret = 100·(that − its nearest whole number).
- Still points, in frets from the nut and against the fret: 1/2 → 12.00 (0); 1/3 → 7.02 (+2.0¢); 1/4 → 4.98
  (−2.0¢); 1/5 → 3.86 (−13.7¢); 1/6 → 3.16 (+15.6¢); 2/3 → 19.02; 2/5 → 8.84; 3/5 → 15.86. In mm: 1/3 = 216.0
  (fret 7 at 215.5); 1/4 = 162.0 (fret 5 at 162.5); 1/5 = 129.6 (fret 4 at 133.7: 4.1 mm).
- `equal-lengths`: wire k at k·d, d = 36.37 mm, k = 1 … 17. Step sizes in cents: 100, 106, 113, 121, 130, 141,
  153, 168, 186; total after k wires 1200·log₂(L/(L − k·d)): 100.0, 206.1, 319.2, 440.2, 570.2, 710.9, 863.9,
  1031.9, 1217.9. The octave (x = 324 mm) falls at k = 8.9.

**Reuse.** `modes.ts`: `fretsAt`, `fretMm`, `SCALE_MM`, `cents` (already tested against Chapter 1's node
table). The string and its still points from `figures/string.ts`. The sound's glide.

### `open-strings` (4b) · still, the app's neck

**Shows.** The neck with its six open strings named, and between each pair the number of frets from one to the
next: 5, 5, 5, 4, 5.

**The reader** clicks a string to hear it, and a pair to hear the lower string fretted against the upper one
open (the same note).

**Numbers.** E2 82.41, A2 110.00, D3 146.83, G3 196.00, B3 246.94, E4 329.63 Hz. 5 + 5 + 5 + 4 + 5 = 24 frets:
two octaves (82.41 × 4 = 329.63).

**Reuse.** The app's neck (`src/view/neck.ts`), frets 0 to 5, no key marks.

---

## Chapter 5

### `twelve-ties` (5a) · component N5

**Shows.** The twelve frets above a root as a ring, each labeled with its degree. Beside the ring, the tie of
the one selected, drawn as harmonic rows in the style of `two-notes`: the root's row, the note's row, and where
there is one, the parent's row under both, with the two harmonics that make the tie lit.

**The reader** clicks a degree: the tie is drawn and the two notes sound. *Pure / on the frets* changes the
pitch and shows the gap. *Parent* adds the parent note underneath. A filter shows one kind of tie at a time
(children, two steps, upside down, siblings, remote). One extra button: harmonic 7, against the ♭7's fret.

**Numbers.** Root C4 = 261.63 Hz.

| Fret | Degree | Over C | Pure ratio | Cents | Pure minus fret | Kind | The tie |
|---|---|---|---|---|---|---|---|
| 1 | ♭2 | D♭ | 16/15 | 111.7 | +11.7 | remote | C is D♭'s harmonic 15 |
| 2 | 2 | D | 9/8 | 203.9 | +3.9 | two steps | D is G's harmonic 3; C's harmonic 9 |
| 3 | ♭3 | E♭ | 6/5 | 315.6 | +15.6 | siblings | harmonics 5 and 6 of A♭ |
| 4 | 3 | E | 5/4 | 386.3 | −13.7 | child | C's harmonic 5 |
| 5 | 4 | F | 4/3 | 498.0 | −2.0 | upside down | C is F's harmonic 3 |
| 6 | ♭5 | G♭ | 64/45 | 609.8 | +9.8 | remote | (♯4: 45/32, 590.2, −9.8) |
| 7 | 5 | G | 3/2 | 702.0 | +2.0 | child | C's harmonic 3 |
| 8 | ♭6 | A♭ | 8/5 | 813.7 | +13.7 | upside down | C is A♭'s harmonic 5 |
| 9 | 6 | A | 5/3 | 884.4 | −15.6 | siblings | harmonics 3 and 5 of F |
| 10 | ♭7 | B♭ | 16/9 | 996.1 | −3.9 | upside down, two steps | C is B♭'s harmonic 9 |
| 11 | 7 | B | 15/8 | 1088.3 | −11.7 | two steps | B is G's harmonic 5; C's harmonic 15 |

Harmonic 7: 7/4, 968.8¢, 31.2¢ under the ♭7's fret. Parents (the lower note ÷ q for a ratio p/q): 5th 2 : 3,
the root an octave down; 4th 3 : 4, F; major 3rd 4 : 5, the root two octaves down; minor 6th 5 : 8, A♭; minor
3rd 5 : 6, A♭; major 6th 3 : 5, F. Second readings shown on request: 2 as 10/9 (182.4, −17.6); ♭7 as 9/5
(1017.6, +17.6); the tritone as 7/5 (582.5, −17.5).

**Reuse.** `two-notes` for the rows; the app's degree labels (`src/view/notes.ts`); the sound with two or three
voices.

### `interval-table` (not in the outline; F37) · new component, a table; no new sound source

**Shows.** Thirteen rows, the frets 0 to 12 above a root (C, the chapter's root), in eight columns. Three rows
(frets 2, 6 and 10) carry a compact sub-line for each further pure reading, in smaller type under the row, with
the same columns from "Pure ratio" on.

**The columns, left to right, and why in this order.** The order is the order of a player's questions: where
do I put my finger, what do I call it, what is it aiming at, why, how well does the fret hit it, how far is
it, where do I use it.

| # | Heading | What it holds | Why here |
|---|---|---|---|
| 1 | Frets | 0 to 12, frets above the root | what the hand does comes first; it is also the row's play button |
| 2 | Degree | 1 ♭2 2 ♭3 3 4 ♯4/♭5 5 ♭6 6 ♭7 7 8, the one count (decision 26) | what the player calls it |
| 3 | Interval | the standard name | what theory calls it; degree and name sit side by side, as one naming |
| 4 | Pure ratio | p/q, and its size in cents | what the fret stands for |
| 5 | Tie | root : note with the 2s folded out (F36), then the mark in words | why: read straight off the ratio beside it |
| 6 | The fret | "13.7¢ sharp", "2.0¢ flat", "exact" | how well the fret hits the ratio; needs column 4 just before it |
| 7 | TD₁₂ | the app's own distance, two decimals | one number for "how far", after the reasons it sums up; headed as the app's own |
| 8 | Scale | major, minor, both, or empty | where it is used; last, because the row's shading already says it across the whole row |

The numbers are right-aligned in tabular figures. On a narrow page the table scrolls sideways with columns 1
and 2 held in place; no column is dropped.

**The mark (column 5), from the folded pair a : b (root : note).** One rule, no list of cases:
- a = 1 and b = 1: "the root" (fret 0), "the root, an octave up" (fret 12);
- a = 1, b > 1: "the root's harmonic b";
- b = 1, a > 1: "the root is its harmonic a";
- neither is 1: "harmonics a and b of a hidden note", with the hidden note named over the chapter's root
  (root ÷ a, octaves aside: for 5 : 3, the A♭ under C; for 3 : 5, the F).

The harmonic's number is always shown, so the reader sees how remote it is: 3 and 5 are direct, 9 (3 × 3) and
15 (3 × 5) take two steps, 45 (3 × 3 × 5) takes three. Nothing is called "in" or "out" (Chapter 5, "The honest
limit").

**The fret against pure (column 6), in words, never a bare sign.** d = pure − fret in cents, the sign used
everywhere (BOOK_FIGURES.md, "Conventions"; `measure().dev` in `src/view/notes.ts`).
- |d| < 0.05: "exact";
- d < 0 (the pure note is below the fret): "the fret is |d|¢ **sharp**"; in the cell, "13.7¢ sharp";
- d > 0 (the pure note is above the fret): "|d|¢ **flat**".

One sense with the rest: the map's hover says "the pure note is 13.7¢ below it" for the same d = −13.7, the
book's signed tables say "pure minus fret −13.7", and the harmonic-7 texts say "the fretted ♭7 is 31¢ above
harmonic 7" (decision 5). The figure takes the words from one function shared with `againstFret` (notes.ts), so
"sharp" can never appear where the map says "above".

**Scale marks and shading (column 8).** From the core's scale steps (`STEPS` in `src/core/cd.ts`: major
0 2 4 5 7 9 11, natural minor 0 2 3 5 7 8 10; fret 12 as fret 0).
- both (frets 0, 2, 5, 7, 12): the strongest tint, the word "both";
- major only (4, 9, 11): one tint, "major";
- natural minor only (3, 8, 10): a second tint, "minor";
- neither (1, 6): no tint, an empty cell.

The tints are two quiet washes of the theme and their overlay, with enough contrast in light and dark; the word
is always there, so nothing is said by color alone. A legend line under the table names the three.

**The reader** clicks a row (or presses its play button in column 1; Enter or Space on a focused row): the
root with the **pure** note for 1.4 s, a short gap, then the root with the **fretted** note for 1.4 s. While
each sounds, the cell it comes from is lit ("Pure ratio", then "Frets") and a small label under the row says
"pure" or "fret". A sub-line is clicked the same way and plays its own ratio against the same fret. A second
click stops. Rows 0 and 12 play too (pure and fret are the same pitch: the label says "exact"). Nothing else
moves.

**Parameter.** `root=` (default `C`), the note the rows are named over. The chapter and the lookup both use the
default.

**How it is worked: from the core, never retyped.** Each row is a point (a, b) of the lattice, pitch 3ᵃ·5ᵇ.
- The row's point is the point on that fret with the fewest steps |a| + |b| from the root. This is the
  convention the chapter states ("the reading built from the fewest 3s and 5s"), and it gives the usual
  5-limit scale of just intonation. It is unique for every fret but the tritone, where (2, 1) and (−2, −1)
  tie at three steps; the row takes (2, 1), 45/32, the major scale's own tritone (its 4 up to its 7:
  15/8 ÷ 4/3 = 45/32), and (−2, −1) is the first sub-line.
- The sub-lines' lattice points: fret 2, (−2, 1); fret 10, (2, −1): the next nearest point on the fret, each
  at three steps. Two readings are not on the lattice (it has only 3s and 5s) and are given as ratios: 7/5
  (fret 6) and 7/4 (fret 10). These two ratios are the only numbers the figure is handed.
- Ratio p/q: `stepRatio([a, b])` (`src/view/theory.ts`); fret 12 is 2/1. Cents: 1200·log₂(p/q).
- Fret: `fret([a, b])` (core), 100¢ each. d = cents − 100·fret.
- Folded pair: q and p with every factor 2 removed (the tested function of `fold-twos`, BOOK_FIGURES-F36.md).
- TD₁₂: `pcTD(fret)` (`src/core/cd.ts`), the locked `etdFret` of `src/core/palette.ts`, shown to two decimals
  as the chord panel shows it. A sub-line has no TD₁₂ of its own: TD₁₂ belongs to the fret, not to one ratio,
  so the cell is the row's, spanning its sub-lines.
- Degree and note name: the app's degree labels and spelling (`src/view/notes.ts`, core `spell`), in the one
  count; fret 6 shows both, "♯4 / ♭5", and fret 12 shows 8.
- Scale marks: `STEPS`, as above.

**Numbers.** Pure tuning against 12 equal frets; root C4 = 261.63 Hz. Cents to 0.1¢.

| Frets | Degree | Interval | Over C | (a, b) | Pure ratio | Cents | Root : note | Folded | The mark | Pure − fret | The fret | TD₁₂ (`etdFret`) | Scale |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 1 | perfect unison | C | (0, 0) | 1/1 | 0.0 | 1 : 1 | 1 : 1 | the root | 0.0 | exact | 0.00 (0.0007) | both |
| 1 | ♭2 | minor 2nd | D♭ | (−1, −1) | 16/15 | 111.7 | 15 : 16 | 15 : 1 | the root is its harmonic 15 | +11.7 | 11.7¢ flat | 4.04 (4.0374) | |
| 2 | 2 | major 2nd | D | (2, 0) | 9/8 | 203.9 | 8 : 9 | 1 : 9 | the root's harmonic 9 | +3.9 | 3.9¢ flat | 3.17 (3.1718) | both |
| 3 | ♭3 | minor 3rd | E♭ | (1, −1) | 6/5 | 315.6 | 5 : 6 | 5 : 3 | harmonics 5 and 3 of a hidden note (A♭) | +15.6 | 15.6¢ flat | 2.46 (2.4552) | minor |
| 4 | 3 | major 3rd | E | (0, 1) | 5/4 | 386.3 | 4 : 5 | 1 : 5 | the root's harmonic 5 | −13.7 | 13.7¢ sharp | 2.37 (2.3709) | major |
| 5 | 4 | perfect 4th | F | (−1, 0) | 4/3 | 498.0 | 3 : 4 | 3 : 1 | the root is its harmonic 3 | −2.0 | 2.0¢ sharp | 1.60 (1.6022) | both |
| 6 | ♯4 / ♭5 | augmented 4th / diminished 5th (the tritone) | F♯ / G♭ | (2, 1) | 45/32 | 590.2 | 32 : 45 | 1 : 45 | the root's harmonic 45 | −9.8 | 9.8¢ sharp | 5.24 (5.2368) | |
| 7 | 5 | perfect 5th | G | (1, 0) | 3/2 | 702.0 | 2 : 3 | 1 : 3 | the root's harmonic 3 | +2.0 | 2.0¢ flat | 1.60 (1.6022) | both |
| 8 | ♭6 | minor 6th | A♭ | (0, −1) | 8/5 | 813.7 | 5 : 8 | 5 : 1 | the root is its harmonic 5 | +13.7 | 13.7¢ flat | 2.37 (2.3709) | minor |
| 9 | 6 | major 6th | A | (−1, 1) | 5/3 | 884.4 | 3 : 5 | 3 : 5 | harmonics 3 and 5 of a hidden note (F) | −15.6 | 15.6¢ sharp | 2.46 (2.4552) | major |
| 10 | ♭7 | minor 7th | B♭ | (−2, 0) | 16/9 | 996.1 | 9 : 16 | 9 : 1 | the root is its harmonic 9 | −3.9 | 3.9¢ sharp | 3.17 (3.1718) | minor |
| 11 | 7 | major 7th | B | (1, 1) | 15/8 | 1088.3 | 8 : 15 | 1 : 15 | the root's harmonic 15 | −11.7 | 11.7¢ sharp | 4.04 (4.0374) | major |
| 12 | 8 | perfect octave | C | (0, 0), × 2 | 2/1 | 1200.0 | 1 : 2 | 1 : 1 | the root, an octave up | 0.0 | exact | 0.00 (0.0007) | both |

The sub-lines (each begins with what the reading is, then the same columns):

| Under | Reading | (a, b) | Pure ratio | Cents | Root : note | Folded | The mark | Pure − fret | The fret |
|---|---|---|---|---|---|---|---|---|---|
| 2 | the 5th harmonic's route (F36's second D) | (−2, 1) | 10/9 | 182.4 | 9 : 10 | 9 : 5 | harmonics 9 and 5 of a hidden note (B♭) | −17.6 | 17.6¢ sharp |
| 6 | as ♭5, the row's inversion | (−2, −1) | 64/45 | 609.8 | 45 : 64 | 45 : 1 | the root is its harmonic 45 | +9.8 | 9.8¢ flat |
| 6 | with harmonic 7; not on the map | none | 7/5 | 582.5 | 5 : 7 | 5 : 7 | harmonics 5 and 7 of a hidden note (A♭) | −17.5 | 17.5¢ sharp |
| 10 | the 5th above the ♭3 | (2, −1) | 9/5 | 1017.6 | 5 : 9 | 5 : 9 | harmonics 5 and 9 of a hidden note (A♭) | +17.6 | 17.6¢ flat |
| 10 | harmonic 7; not on the map | none | 7/4 | 968.8 | 4 : 7 | 1 : 7 | the root's harmonic 7 | −31.2 | 31.2¢ sharp |

- The unrounded gaps, for the test's tolerance: 1.955 (5th, 4th), 3.910 (2, ♭7), 9.776 (tritone, both), 11.731
  (♭2, 7), 13.686 (3, ♭6), 15.641 (♭3, 6), 17.596 (10/9, 9/5), 17.488 (7/5), 31.174 (7/4).
- Inversions agree, as they must: a row at fret f and the row at 12 − f have ratios that multiply to 2, gaps
  equal and opposite, the folded pair swapped, the same TD₁₂ (`etdFret` is symmetric), and "sharp" against
  "flat".
- The 7/4 sub-line is labeled as decision 5 words it: one explanation of the blues' low ♭7; singers, slides and
  bends can reach it. No ratio is printed as a blue note's edge.
- The two readings of a fret differ by a comma where both are on the lattice: 9/8 ÷ 10/9 = 9/5 ÷ 16/9 = 81/80,
  21.5¢; 64/45 ÷ 45/32 = 2048/2025, 19.6¢. Against harmonic 7: 16/9 ÷ 7/4 = 64/63, 27.3¢; 45/32 ÷ 7/5 = 225/224,
  7.7¢.
- VL is not a column. The app's VL is the shorter way round, min(f, 12 − f): 0 1 2 3 4 5 6 5 4 3 2 1 0 for
  frets 0 to 12. Column 1 is "frets above the root", and the chapter's text (and the lookup entry) says the one
  line: the 7, eleven frets up, is VL 1.
- What is played, in hertz (root 261.63): pure = 261.63 × p/q, fret = 261.63 × 2^(f/12). The 3: 327.03 then
  329.63. The 5: 392.44 then 392.00. The ♭7: 465.11 then 466.16; its 7/4 sub-line: 457.84 then 466.16. The
  tritone: 367.91 then 369.99. String tones, as everywhere in the book.

**Where the F37 assessment is corrected.** Its text sorted 8/5 and 16/15 with "both sit on a hidden note". By
the fold they are not: 8/5 is 5 : 8 → 5 : 1 and 16/15 is 15 : 16 → 15 : 1, so the note holds the 1 and the root
is the note's harmonic (5, and 15). Only 6/5 and 5/3 (and, in the sub-lines, 10/9, 9/5 and 7/5) have no 1.

**Tests.**
- Every cell of the two tables above, from the figure's own row function: the ratio, the cents and the gap to
  0.05¢, the folded pair, the mark's words, "sharp" / "flat" / "exact", TD₁₂ equal to `pcTD(f).toFixed(2)`,
  the scale mark equal to membership in `STEPS`.
- The row's point is the nearest lattice point on its fret (searched over |a| ≤ 6, |b| ≤ 3), unique but at
  fret 6.
- The words agree with the map: for every row, "sharp" exactly when `againstFret` says "below".
- The inversion checks listed above, for f = 1 … 11.
- The voices played for a row are the two frequencies drawn (pure, then fret).
- Chapter 5's own numbers (the tritone table, the three worked folds, "the ♭3 reads 2.46, not 2.32") against
  the same function.

**The lookup.** `src/kb/intervalTable.md` ("The intervals at a glance", group *Scales and modes*) holds
`{{intervalTable}}`: the knowledge base's own block for a live piece of the app (`setWidget` in
`src/view/kb.ts`). The builder registers `intervalTable` to draw this same component, so the chapter and the
lookup open one table. No change to the book's format is needed. Until then the article is `draft: true`
(decision 13: hidden, and listed in `tests/kb.test.ts`); Chapter 5 absorbs it, so once it is shown it ends with
the line that leads to the chapter. When the figure is built: add `interval-table` to `FIGURES`, register the
widget, remove `draft: true` and take the id out of the test's list of drafts.

**For `fold-twos` (BOOK_FIGURES-F36.md).** Its "Chapter 5's eleven rows" are now this figure's rows (the same
function), and the tritone's first reading is 45/32 (1 : 45), with 64/45 (45 : 1) and 7/5 (5 : 7) behind its
switch.

**Reuse.** The fold function of `fold-twos`; `stepRatio`, `measure` and `againstFret` (`src/view/notes.ts`,
`theory.ts`); `pcTD`, `fret`, `spell`, `STEPS` (core); the book's string tone with two voices (BOOK_FIGURES.md,
"What the sound needs first"); the knowledge base's table styles for the frame.
<!-- spec fix: "Inversions agree … for f = 1 … 11" holds for every fret but 6. The tritone is its own inversion (12 − 6 =
6) and its row takes 45/32 both ways: 45/32 × 45/32 = 2025/1024, not 2, and the gaps are equal, not opposite (−9.8
and −9.8). The pair that multiplies to 2 is the row and its first sub-line, 45/32 × 64/45 = 2. Built and tested so. -->

### `tie-steps` (5b) · animated on request, then still; the map's own drawing

**Shows.** The same twelve notes laid out by their ties: one step right for a 5th, one step up the slant for a
major 3rd, a tie read upside down as the same step backward. It settles into a piece of the map.

**The reader** presses play to see the notes placed one at a time, in the chapter's order (5, 3; 2, 7; 4, ♭6,
♭7; 6, ♭3; ♭2, ♭5), each with its route drawn from the root; clicks a note to see its route and hear it.

**Numbers.** The point (a, b), a steps right and b steps up, is 3ᵃ·5ᵇ (octaves ignored):

| Degree | (a, b) | Degree | (a, b) |
|---|---|---|---|
| 1 | (0, 0) | ♭5 | (−2, −1); as ♯4 (2, 1) |
| 5 | (1, 0) | ♭6 | (0, −1) |
| 3 | (0, 1) | 6 | (−1, 1) |
| 2 | (2, 0); also (−2, 1) | ♭3 | (1, −1) |
| 7 | (1, 1) | ♭7 | (−2, 0); also (2, −1) |
| 4 | (−1, 0) | ♭2 | (−1, −1) |

Check: (−1, −1) = 1/15 → 16/15; (2, 1) = 45 → 45/32; (−2, 1) = 5/9 → 10/9; (1, −1) = 3/5 → 6/5.

**Reuse.** The map's geometry and drawing (`src/core/map.ts`, `src/view/mapView.ts`): the locked `xy(a, b)`,
the note discs, the solid and dotted edges. No triangles yet (they arrive in Chapter 8).

---

## Chapter 6

### `comma-loop` (6a) · component N6

**Shows.** The loop C → Am → Dm → G → C as four chords on Chapter 5's grid, and a needle for where home is,
against a fixed mark for where it began.

**The reader** presses play: the loop sounds, each chord lighting as it plays. In *pure* every chord is tuned
pure and each shared note is held; after each lap the needle has sunk 21.5¢ and a button sounds the new home
against the first. In *on the frets* the needle does not move. A lap counter; a reset.

**Numbers.** Ratios from the first C = 1; C4 = 261.63 Hz.

| Chord | Notes (ratios) | Hz in lap 1 | Held from the chord before |
|---|---|---|---|
| C | 1, 5/4, 3/2 | 261.63, 327.03, 392.44 | |
| Am | 5/3 (A), 1, 5/4 | 436.04 (played an octave down, 218.02) | C, E |
| Dm | 10/9 (D), 4/3 (F), 5/3 | 290.70, 348.83 | A |
| G | 40/27 (G), 50/27 (B), 10/9 | 387.59, 484.49 | D |
| C | 80/81 | 258.40 | G |

Home after n laps: 261.63·(80/81)ⁿ = 258.40, 255.21, 252.05, 248.94, 245.87 Hz; the needle at −21.5, −43.0,
−64.5, −86.0, −107.5¢. In lap n every frequency above is multiplied by (80/81)^(n−1). On the frets: the four
chords in 12-TET, home fixed at 261.63 Hz. The figure stops after five laps.

**Reuse.** `tie-steps` for the grid and the chord shapes; the sound's sequences with several voices.

### `price-list` (6b) · still

**Shows.** Each interval as two marks on one scale of cents: the pure interval and the fret. The gap is drawn to
scale and labeled.

**The reader** clicks a row to hear the interval pure and then on the frets.

**Numbers.** Pure, fret, pure minus fret: octave 1200.0, 1200, 0; 5th 702.0, 700, +2.0; 4th 498.0, 500, −2.0;
major 3rd 386.3, 400, −13.7; minor 3rd 315.6, 300, +15.6; major 6th 884.4, 900, −15.6; minor 6th 813.7, 800,
+13.7; harmonic 7 968.8, 1000, −31.2. Each is a sum of two numbers: a fretted 5th is 1.955¢ narrow (a twelfth
of the Pythagorean comma, 23.460¢), and a fretted major 3rd 13.686¢ wide (21.506 − 4 × 1.955).

**Reuse.** New drawing (bars); numbers from the same table as `twelve-ties`.

---

## Chapter 7

### `walk` (7a) · component N7

**Shows.** The endless grid in the map's geometry, home in the middle, the reader's place marked, the route so
far drawn. A dial: how far the pitch at this point is from the nearest octave of home, in cents.

**The reader** steps with four arrows (right, left, up the slant, down it) or clicks a point; each step sounds
its note over a quiet drone of home. A readout names the point, its ratio, and the dial's value. Three marked
walks play themselves on request and end by sounding where they arrived against home; then the same walk *on
the frets*, arriving exactly.

**Parameter.** `preset=two-ds`: home C, the points (2, 0) and (−2, 1) marked, nothing else (Chapter 7's second
use: the two Ds of Chapter 6).

**Numbers.** The point (a, b) is 3ᵃ·5ᵇ times home. Dial = (a·1901.955 + b·2786.314) mod 1200, taken into
(−600, 600]. The grid shown: a from −12 to 12, b from −4 to 4.
- Twelve 5ths, (12, 0): 3¹²/2¹⁹ = 531441/524288, +23.46¢ (the Pythagorean comma).
- Three major 3rds, (0, 3): 125/128, −41.06¢ (the lesser diesis).
- Four 5ths against a major 3rd, (4, −1): 81/80, +21.51¢ (the syntonic comma).
- Four minor 3rds, (4, −4): 648/625, +62.57¢ (the greater diesis).
- The closest in range: (8, 1), 32805/32768, +1.95¢ (the schisma), and its mirror (−8, −1). Every other point
  within 25¢: (±4, ∓1) 21.51; (±4, ±2) ∓19.55; (±12, 0) ±23.46; (±12, ±3) ∓17.60. Zero only at (0, 0).
- Heard, home A3 = 220 Hz, each step folded into 220 to 440 Hz. Twelve 5ths pass 330.0, 247.5, 371.3, 278.4,
  417.7, 313.2, 234.9, 352.4, 264.3, 396.4, 297.3 and arrive at 223.0 Hz: 3.0 beats a second against 220.
  Three major 3rds: 275.0, 343.75, 429.69 Hz: 10.3 beats a second against 440.
- `two-ds`, home C4 = 261.63: (2, 0) = 9/8 = 294.33 Hz; (−2, 1) = 10/9 = 290.70 Hz; 21.5¢ apart.
- Note names: spelled along the line of 5ths at a + 4b steps from home (the app's own spelling).

**Reuse.** The map's geometry and discs (`src/core/map.ts`, `src/view/mapView.ts`) and its pan and zoom
(`src/view/panzoom.ts`); the note spelling in `src/core/`; the sound's drone.

---

## Chapter 8

### `map-piece` (8b, and the outline's "a piece of the map with chosen notes and triangles")

**Shows.** A small still piece of the app's map for a key: only the notes and triangles asked for, with their
edges, labels and ▲ ▼ marks, drawn exactly as the map draws them.

**The reader** clicks a note to hear it and a triangle to hear its chord (on the frets).

**Parameters.** `key=C`; `notes=C,G,E` (only those notes and the edges between them) or `chords=F,C,G` (those
triangles; a minor chord as `Am`).

**Numbers.** None of its own: positions from the locked `xy(a, b)`; in C, C (0, 0), G (1, 0), E (0, 1), F
(−1, 0), A (−1, 1), B (1, 1), D (2, 0). F major = F A C, C major = C E G, G major = G B D; A minor = A C E,
sharing the edge C–E with C major.

**Reuse.** The map renderer itself (`src/view/mapView.ts`), cut to a list of points; used again from Chapter 9
on.

### `window` (8a) · component N7

**Shows.** The endless grid of `walk`, with the app's window drawn on it as a frame around the key.

**The reader** drags the frame to another key (it keeps its shape); flips *pure pitches / frets*. In *pure
pitches* each point shows how far it has drifted from its fret, growing away from home. In *frets* points on the
same fret take one color and twins are joined by the app's arrow. Clicking a point sounds it; clicking a point with
twins sounds each at its pure pitch, then together, and on "Frets" the one fretted pitch they share, once (RR3B21).

**Numbers.**
- On the frets the point (a, b) is 7a + 4b half steps above home, modulo 12.
- The two folds: (4, −1) → 24 half steps; (0, 3) → 12. Points left: |4 × 3 − (−1) × 0| = 12.
- Drift, pure minus fret: 1.955·a − 13.686·b cents. (4, −1) → 21.51; (0, 3) → −41.06; (12, 0) → 23.46.
- The frame is the app's own window for the key (the rows and columns the map shows); the edge lengths and the
  70.04° angle are the app's own model (cos θ = log₂3 / (2·log₂5)) and are labeled so.

**Reuse.** `walk`; the map's window and its faded twins with their arrow (`src/view/mapView.ts`); the map's
colors.

---

## The sounds (`::listen`)

String tones unless "plain" (harmonic 1 only). Each is also drawn by the figure nearest it, or as a small strip
of its own under the button (the pitches as bars, a beat as a swell).

| id | Chapter | What plays |
|---|---|---|
| `beat-slow` | 2 | Plain tones: 330 + 331 Hz, 3 s (1 beat a second); 330 + 332 Hz, 3 s (2 a second); 330 + 330 Hz, 2 s. |
| `third-pure-fret` | 2 | C4 261.63 + E 327.03 Hz (5/4), 4 s; then C4 + E4 329.63 Hz, 4 s. The pair 5 × 261.63 = 1308.13 and 4 × 329.63 = 1318.51 beats 10.4 a second. Eight harmonics each. |
| `draw-apart` | 2 | Plain tones: 440 Hz held; a second glides from 440 to 580 Hz, evenly in hertz, over 20 s. A marker shows the difference in Hz as it goes. |
| `missing-fundamental` | 3 | The open A (110 Hz), 2 s each: all eight harmonics; harmonics 2 to 8; harmonics 3 to 8. |
| `series-to-chord` | 3 | One note on 55 Hz with only harmonics 4, 5, 6, 8, 10 and 12 (220, 275, 330, 440, 550, 660 Hz), 3 s. Then three notes, 220, 275 and 330 Hz, each with its harmonics 1 and 2 only, entering one by one and held together, 4 s: the same six frequencies. |
| `chord-with-root` | 3 | Pure, 2.5 s each: E major (164.81, 206.02, 247.22 Hz); the same with E2 82.41 Hz; E minor (164.81, 197.78, 247.22 Hz); the same with C3 131.85 Hz (8 : 10 : 12 : 15, a C major 7th chord). |
| `octaves` | 4 | 110, 220, 440 Hz, 1.5 s each. |
| `equal-length-scale` | 4 | Ten notes on evenly spaced wires: 110.0, 116.5, 123.9, 132.3, 141.8, 152.9, 165.9, 181.2, 199.6, 222.3 Hz. Then ten on real frets: 110.0, 116.5, 123.5, 130.8, 138.6, 146.8, 155.6, 164.8, 174.6, 185.0 Hz. |
| `with-parent` | 5 | Pure: C4 261.63 + A4 436.04 Hz (5/3), 3 s; then the same with F3 174.42 Hz, 3 s (F : C : A = 2 : 3 : 5 of 87.21 Hz). |
| `two-tensions` | 5 | On the frets: C4 261.63 + D♭4 277.18 Hz, 3 s; C4 + G♭4 369.99 Hz, 3 s. |
| `home-after-five` | 6 | C4 261.63 Hz, 2 s; 245.87 Hz (261.63 × (80/81)⁵, 107.5¢ lower), 2 s; both, 3 s. |
| `sour-fifth` | 6 | D3 146.83 + 220.25 Hz (3/2), 3 s; D3 + 217.53 Hz (40/27), 4 s: 3 × 146.83 = 440.49 against 2 × 217.53 = 435.05, 5.4 beats a second. |
| `twelve-fifths` | 7 | The twelve steps of `walk` from 220 Hz, 0.5 s each; then 223.0 + 220 Hz, 4 s (3.0 beats a second). |
| `three-thirds` | 7 | 220, 275, 343.75, 429.69 Hz, 0.8 s each; then 429.69 + 440 Hz, 4 s (10.3 beats a second). |
| `twins` | 8 | Pure, over C4: D 294.33 Hz (9/8), then D 290.70 Hz (10/9), 1.5 s each; both, 3 s (3.6 beats a second on the fundamentals); then the fretted D4 293.66 Hz, 2 s. |

---

## Open points for the builder

1. **The key on screen.** The outline wants each figure drawn for the key on screen. The chapters' text names
   its notes (A, C, E), so for now each figure opens on its chapter's root. Making both follow the reader needs
   note names in the text to be filled in at render time; that is a format change, not made here.
2. **Exercises that need a sound of their own** (a pair played in random order, an interval to name) are written
   so that they use the chapter's figures and play buttons. A "play one of these at random" exercise needs a
   directive the format does not have yet.
3. **`::show`.** Chapters 2 to 8 use `::show map key=… chord=…` and, in Chapter 4, `::show neck key=E chord=E`.
4. **The frame's non-chapter needs** (a tuner, a tape measure, the open E chord) are said in the story, since
   `needs` holds chapter ids only.

---

# Part II

The figures and sounds asked for by Chapters 9 to 13 and Breakout A, written 2026-12-15 with those chapters. The
rules and conventions at the head of this page hold unchanged. From here on the sound is the outline's one simple
thing: a figure that shows a chord, a scale or a move has a play button that sounds it **on the frets** (a chord
strummed low to high, a move as its two chords with the moving notes brought out, a scale note by note), since
these chapters are about what the guitar plays. Pure tuning is heard only where a figure says so (`platform`,
`twins`).

Part II's chapters name their notes for the key of C (Chapters 9 to 12, Breakout A) and A minor (Chapter 13).
**Built 2026-12-15:** every figure and sound below, and the `::show` lines (the parser reads any chord name; the app opens it as if typed). Where the builder departed from the text, it is said in the figure's own entry (*Built*, below). Tested in tests/bookFigures.test.ts and the ui-check scenario `book-figures-2`.

*Built*, where the figures depart from or add to the entries below (every spec number checked; all hold, to the
rounding of G2 = 97.999 Hz, whose fifth harmonic is 489.99 Hz):
- `chord-grids`: Dm7 and Em7 take the app's first open shapes (xx0211, 020000); Bø7 takes the A-form half-diminished
  grip x2323x, since the app's first open shape (x20201) is no standard grip. A figure line with no `key=` names its
  numerals in its chapter's key (C; A minor in Chapter 13). A mark rings its note on the highest string that sounds it.
- `move`: *the two notes* are the first chord's tritone where it has one (G7, E7), else the notes a half step from where
  they land (E → Am: G♯ and B; Em → Am and F → C have one, and the button reads *the moving note*). A tritone's notes
  resolve one way (the 3rd up, the 7th down: E7 → Am, D falls to C); another note as near two targets goes to either
  (G7 → C: D to C or E). In C the three moves are picked one at a time; in A minor they stand side by side.
- `key-chords`: at Intermediate and Advanced the readout adds ii's twin D (10/9 against 9/8, 21.5¢) and the chain's F
  (27/20, 21.5¢ above the key's 4/3).
- `add-seventh`: Bø7's Dm is drawn on the chain's D–F edge, the triangle (dn, 2, −1), whose A is 27/16, a comma above the
  key's A (5/3); G7's F is the chain's own (3, −1).
- `platform`: `diminished` has a three-way switch for the F (harmonic 7, the key's, the fret's) beside *pure / on the
  frets*; the key's F is drawn on G's platform like the fret's, with its distance from plank 7 said (27.3¢; RR3C1), and
  *Find the platform* still finds its own 45 : 54 : 64; `major-7th` offers six tunings (the dominant and the half-diminished each with harmonic 7 and in the key), all
  on C3 = 130.81 Hz, so the minor 7th's A is 5/3 of C3 (218.02 Hz) and its floor 21.80 Hz; `minor-with-floor` is a
  three-way switch (A C E, add the floor, add G♯). The inner C E G♯ = 16 : 20 : 25 is in the text only.
- `around-the-circle`: the thirteen marks round a ring replace the play button's strip. `dim-on-g` and `four-sevenths`
  are strummed like the rest.
- `::show`: no `view=circle` was added; Breakout A's text asks the reader to press "Circle of 5ths".

Breakout A asks for no figure of its own: the app already rolls the map into the circle, so the page uses
`::show map key=C chord=C` and tells the reader to press "Circle of 5ths" in the toolbar. (The outline's slider
between the flat map and the circle would be that toggle with a handle; not specified here.)

## New figures

### `key-build` (9a) · stepped; the map's own drawing

**Shows.** A piece of the map for the key, built in three steps with a *Next* button (and *Back*): (1) the three
roots on the key's row, F C G, joined by their two level edges; (2) each root's up-pointing triangle, with its
numeral (IV, I, V); (3) every corner lit and named, with a count "7 notes" and the two shared corners (C and G)
ringed.

**The reader** presses Next and Back; clicks a note or a triangle to hear it.

**Parameter.** `key=C`.

**Numbers.** In C: F (−1, 0), C (0, 0), G (1, 0), D (2, 0), A (−1, 1), E (0, 1), B (1, 1). F A C, C E G, G B D;
nine corners, seven notes. Each chord of the key holds: C in I and IV; D in V; E in I; F in IV; G in I and V; A
in IV; B in V.

**Reuse.** `map-piece` with a step counter; today's *Key basics* stepped drawing.

### `scale-string` (9b) · still; the app's neck

**Shows.** One string of the app's neck, frets 0 to 13, with the key's seven notes marked and named, and a
bracket over each step saying "whole" (two frets) or "half" (one fret).

**The reader** clicks a note to hear it; a play button runs the scale up.

**Parameters.** `key=C string=B`.

**Numbers.** On the B string: C 1, D 3, E 5, F 6, G 8, A 10, B 12, C 13. Steps in frets 2 2 1 2 2 2 1. The half
steps are E–F and B–C. Sounded on the frets: C4 261.63, D4 293.66, E4 329.63, F4 349.23, G4 392.00, A4 440.00,
B4 493.88, C5 523.25 Hz.

**Reuse.** The neck renderer (`src/view/neck*.ts`), one string.

### `chord-grids` (9c, 10c, 11c, 12b, 13d) · still; the app's chord grids

**Shows.** A row of chord grids from the app's own shapes, each with its name, its numeral in the key where the
chapter gives one, and the note of each sounding string named under it.

**The reader** clicks a grid to hear it strummed; where `marks=` is given, a second button plays only the marked
notes, one grid after the next.

**Parameters.** `chords=F,C,G` (the app's names: `Am`, `B°`, `G7`, `Cmaj7`, `Bø7`, `AmMaj7`, `Am6`). `marks=`
names the note to ring in each grid, in order: `B>C,F>E` rings B and F in the first grid and C and E in the
second; `A>G♯>G>F♯>F` rings one note in each of five grids.
`numerals=off` shows the names only, for a row the chapter does not read in its key (Chapter 12's C7, which the
text calls the V7 of F; Chapter 13's walking line, one chord throughout).

**The grips the chapters name** (the figure should show these; all others are the app's first open shape):

| Chord | Grip | Notes, low to high |
|---|---|---|
| C | x32010 | C3 E3 G3 C4 E4 |
| F | xx3211 | F3 A3 C4 F4 |
| G | 320003 | G2 B2 D3 G3 B3 G4 |
| G7 | 320001 | G2 B2 D3 G3 B3 F4 |
| Am | x02210 | A2 E3 A3 C4 E4 |
| Dm | xx0231 | D3 A3 D4 F4 |
| Em | 022000 | E2 B2 E3 G3 B3 E4 |
| E | 022100 | E2 B2 E3 G♯3 B3 E4 |
| E7 | 020100 | E2 B2 D3 G♯3 B3 E4 |
| B° | xxx431 | B3 D4 F4 |
| Cmaj7 | x32000 | C3 E3 G3 B3 E4 |
| C7 | x32310 | C3 E3 B♭3 C4 E4 |
| Am7 | x02010 | A2 E3 G3 C4 E4 |
| AmMaj7 | x02110 | A2 E3 G♯3 C4 E4 |
| Am6 | x04210 | A2 F♯3 A3 C4 E4 |
| Fmaj7 | xx3210 | F3 A3 C4 E4 |

Checks the text depends on: in G7 and C the top two strings are B3 + F4, then C4 + E4 (the tritone closing onto
a major 3rd, one finger changing strings); from C, x32000 changes C4 to B3 and x32310 changes G3 to B♭3; from Am,
x02010 changes A3 to G3 and leaves G3 C4 E4 on the top three strings; the walking line is A3, G♯3, G3 on the G
string (frets 2, 1, 0), then F♯3, F3 on the D string (frets 4, 3).

**Reuse.** `src/models/grips.ts` and the chord-grid drawing.

### `key-chords` (10a) · stepped; the map's own drawing

**Shows.** The key's patch of the map in three steps: (1) the three major triangles with numerals; (2) the three
minor triangles between them (vi, iii, ii), each new shared edge lit as it appears; (3) the diminished chord as
the map draws it, a straight chain of two dotted edges, and around everything the app's scale boundary.

**The reader** presses Next and Back; clicks a triangle to hear it.

**Parameter.** `key=C`.

**Numbers.** Am = A (−1, 1), C (0, 0), E (0, 1): shares A–C with F and C–E with C. Em = E (0, 1), G (1, 0),
B (1, 1): shares E–G with C and G–B with G. Dm = D (−2, 1), F (−1, 0), A (−1, 1): shares F–A with F. Its D is
(−2, 1), 10/9; G's D is (2, 0), 9/8; they are twins, 81/80 (21.5¢) apart pure and one fret (Chapter 8). B° is
B (1, 1), D (2, 0) and the F at (3, −1), the twin of the key's F (−1, 0): the chain's two edges are pure minor
3rds (6/5), and its F is 27/20, a comma above 4/3. With the key's own notes the chord is 45 : 54 : 64 (B–D 6/5,
D–F 32/27, B–F 64/45).

**Reuse.** `map-piece`; the map's scale boundary and diminished chain (`src/view/mapView.ts`).

### `two-homes` (10b) · interactive, small

**Shows.** The key's seven chords on the map patch of `key-chords`, with numerals. One switch moves the star
between I and vi. Only the star and the numerals change.

**The reader** flips the switch; clicks a chord to hear it; a play button sounds the chords on the home's 1, 4 and 5 and
home again, and is named by their numerals: *Play I–IV–V–I* (C F G C) or *Play i–iv–v–i* (Am Dm Em Am) (RR3C2).

**Parameter.** `key=C`.

**Numbers.** From C: I ii iii IV V vi vii° = C Dm Em F G Am B°. From A: ♭III iv v ♭VI ♭VII i ii° for the same
chords. Degrees against A's major scale: C ♭3, F ♭6, G ♭7.

**Reuse.** `map-piece`; the app's numerals for a major and a minor home (the one count, decision 26).

### `functions` (11a) · still; the map's function colors

**Shows.** The key's seven chords on the map patch, filled with the map's own function colors and a three-line
key: rest (tonic), away (subdominant), pull (dominant).

**The reader** clicks a chord to hear it; clicks two in turn to hear one after the other.

**Parameter.** `key=C`.

**Numbers.** Tonic: C, Am, Em (I, vi, iii). Subdominant: F, Dm (IV, ii). Dominant: G, B° (V, vii°). Shared
notes: vi–I C E; iii–I E G; ii–IV F A; vii°–V B D; also vi–IV A C and iii–V G B.

**Reuse.** The map's "function" color mode (`src/view/main.ts`).

### `move` (11b, 13b) · interactive; the app's move diagram

**Shows.** Two chords side by side as rows of notes, a line from each note of the first to where it goes in the
second: level for a note that stays, sloped for one that moves, labeled with the distance in frets. The
tritone's two notes are drawn heavier.

**The reader** presses play (the two chords, on the frets), then *the two notes* (only the notes that move by a
half step, then where they land); picks another move from a short list beside the figure.

**Parameters.** `key=C from=G7 to=C` (list: G7 → C, F → C, G7 → Am); `key=Am from=Em to=Am` (list: Em → Am,
E → Am, E7 → Am, shown side by side when there is room).

**Numbers.**

| Move | Stays | Moves |
|---|---|---|
| G7 → C | G | B → C (+1 fret), F → E (−1), D → C or E (2) |
| F → C | C | F → E (−1), A → G (−2) |
| G7 → Am | | B → C (+1), F → E (−1), G → A (+2), D → C or E (2) |
| Em → Am | E | G → A (+2), B → C (+1) |
| E → Am | E | G♯ → A (+1), B → C (+1) |
| E7 → Am | E | G♯ → A (+1), D → C (−2), B → C (+1) |

Sounded for *the two notes*: B3 246.94 + F4 349.23, then C4 261.63 + E4 329.63 Hz; in A minor G♯3 207.65 +
D4 293.66, then A3 220.00 + C4 261.63 Hz. Pure, in the key: B → C and F → E are 16/15 each (111.7¢); the tritone
64/45 (609.8¢) closes onto 5/4. Into A minor: G♯ → A is 16/15, D → C is 10/9 (182.4¢); G → A is 10/9.

**Reuse.** The move diagram of the Key view's transitions (`src/view/transitions.ts`).

### `add-seventh` (12a) · interactive; a piece of the map

**Shows.** One chord of the key as its triangle on the map patch. A switch, *add the 7*, lights the fourth note
and the second triangle it completes, and names the chord (C → Cmaj7).

**The reader** flips the switch; plays the chord with and without the 7; picks another chord of the key.

**Parameters.** `key=C chord=C`.

**Numbers.** Cmaj7 = C + Em (sharing E–G); Dm7 = Dm + F (F–A); Em7 = Em + G (G–B); Fmaj7 = F + Am (A–C); G7 =
G + B° (B–D); Am7 = Am + C (C–E); Bø7 = B° + Dm (D–F). Imaj7 shares three notes with iii7 and with vi7.

**Reuse.** `map-piece`.

### `two-switches` (13a) · interactive; the book's one new figure of Part II

**Shows.** A minor key with two switches, one for the 6 (♭6 / 6) and one for the 7 (♭7 / 7). For the setting
chosen: its name; the scale on one position of the app's neck, the two movable notes ringed; the key's seven
chords in a row with their numerals in the one count, the chords that the last switch changed marked.

**The reader** throws a switch; plays the scale (up and down) and the home cadence of the setting (v → i or
V → i); clicks a chord to hear it.

**Parameter.** `key=Am`.

**Numbers.**

| ♭6 / 6 | ♭7 / 7 | Name | Notes | Steps in frets | Chords |
|---|---|---|---|---|---|
| F | G | natural minor | A B C D E F G | 2 1 2 2 1 2 2 | Am B° C Dm Em F G = i ii° ♭III iv v ♭VI ♭VII |
| F | G♯ | harmonic minor | A B C D E F G♯ | 2 1 2 2 1 3 1 | Am B° C+ Dm E F G♯° = i ii° ♭III+ iv V ♭VI vii° |
| F♯ | G♯ | melodic (jazz) minor | A B C D E F♯ G♯ | 2 1 2 2 2 2 1 | Am Bm C+ D E F♯° G♯° = i ii ♭III+ IV V vi° vii° |
| F♯ | G | Dorian | A B C D E F♯ G | 2 1 2 2 2 1 2 | Am Bm C D Em F♯° G = i ii ♭III IV v vi° ♭VII |

Raising the 7 changes the chords on ♭3, 5 and 7; raising the 6 changes those on 2, 4 and 6. Melodic minor
played downward sounds the same notes as upward (the jazz form); the classical "plain coming down" is said in
the text, not played.

**Reuse.** The neck renderer; the chord row of the Key panel; the app's scale and numeral code for the four
settings (`src/core`), so the names and numerals are the app's own.

## New presets of `platform` (10, 12c, 13c)

All given as ratios, as the Chapter 3 specification requires.

- `diminished` (Chapter 10): B D F on a low G. Planks of G2 = 98.00 Hz: 5 → 490.00, 6 → 588.00, 7 → 686.00 Hz.
  A switch for the F: *harmonic 7* (686.00 Hz, 5 : 6 : 7), *the key's F* (16/9 above G: 696.89 Hz, 27.3¢ above
  plank 7; the chord is then 45 : 54 : 64, and *find the platform* moves to an F five octaves and a tritone
  under the B), *the fret's F* (F5 698.46 Hz, 31.2¢ above plank 7). On the frets B4 is 493.88 Hz (13.7¢ above
  plank 5) and D5 587.33 Hz (2.0¢ under plank 6).
- `major-7th` (Chapter 12), with a selector for the other three kinds:
  - major 7th, C E G B = 8 : 10 : 12 : 15 (folded 1 : 5 : 3 : 15) on C. With C3 = 130.81 Hz at plank 8, plank 1
    is 16.35 Hz; plank 15 is 245.27 Hz (the fret's B3, 246.94 Hz, is 11.7¢ above it) and plank 16 is 261.63 Hz,
    marked "the root's octave", 16/15 (111.7¢) above plank 15. The pair 15–16 is marked as a rub.
  - minor 7th, A C E G = 10 : 12 : 15 : 18 (folded 5 : 3 : 15 : 9) on F; the top three are 12 : 15 : 18 =
    4 : 5 : 6.
  - dominant 7th, G B D F = 4 : 5 : 6 : 7 (folded 1 : 5 : 3 : 7); with the key's F, 36 : 45 : 54 : 64; the
    tritone B–F marked (7/5, 582.5¢; in the key 64/45, 609.8¢; on the frets 600¢).
  - half-diminished, B D F A = 5 : 6 : 7 : 9 on G (folded 5 : 3 : 7 : 9); in the key 45 : 54 : 64 : 80.
- `minor-with-floor` (Chapter 13): A3 C4 E4 = 220, 264, 330 Hz, planks 10, 12 and 15 of 22 Hz (an F). The button
  *add the floor* sounds plank 8, 176 Hz (F3; the fret's is 174.61 Hz): 8 : 10 : 12 : 15, an F major 7th chord.
  A second button swaps E's neighbor in: A C E G♯ = 40 : 48 : 60 : 75 (folded 5 : 3 : 15 : 75), whose platform
  starts two octaves lower, at 5.5 Hz; inside it C E G♯ = 16 : 20 : 25 (folded 1 : 5 : 25; outer interval
  772.6¢, 27.4¢ under the fret).

## The sounds of Part II (`::listen`)

String tones on the frets, chords strummed low to high over about 0.15 s, in the grips of the `chord-grids`
table, unless a line says otherwise. A fretted note n half steps from A4 is 440·2^(n/12).

| id | Chapter | What plays |
|---|---|---|
| `three-chords` | 9 | F, C, G, C, 1.5 s each. Then C4 261.63, D4 293.66, E4 329.63, F4 349.23, G4 392.00, A4 440.00, B4 493.88, C5 523.25 Hz, 0.5 s each, the last 1.5 s. |
| `twins` | 10 (and 8) | As specified for Chapter 8; Chapter 10 gives it a label of its own. |
| `dim-on-g` | 10 | B3 246.94 + D4 293.66 + F4 349.23 Hz, 3 s. Then the same with G2 98.00 Hz underneath, 3 s (G7 without a doubled root). |
| `two-rests` | 10 | C, F, G, C, then Am, Dm, Em, Am: 1.2 s each, the last chord of each four 2.5 s. |
| `around-the-circle` | A | 261.63, 392.00, 293.66, 440.00, 329.63, 493.88, 369.99, 277.18, 415.30, 311.13, 466.16, 349.23, 261.63 Hz (C G D A E B F♯ D♭ A♭ E♭ B♭ F C, named as the app's circle names them (RR3C3), each brought into the octave C4–B4), 0.5 s each; then the first and the last together, 2 s: one note, no beat. Drawn as thirteen marks round a ring. |
| `three-jobs` | 11 | C, F, G, 1.5 s each; 2 s of silence (drawn as a gap); C, 3 s. |
| `three-endings` | 11 | C F G7 C; C Am F C; C F G7 Am: 1.2 s a chord, the last of each phrase 2.5 s, 1 s between phrases. |
| `four-sevenths` | 12 | On C3 130.81 Hz, close position, 2 s each: Cmaj7 (+ E3 164.81, G3 196.00, B3 246.94); C7 (B♭3 233.08 in place of B3); Cm7 (E♭3 155.56, G3, B♭3); Cø7 (E♭3, G♭3 185.00, B♭3). |
| `sus-and-six` | 12 | C (x32010), Csus4 (x33011: C3 F3 G3 C4 F4), C, 1.5 s each. Then C6 (x35555: C3 G3 C4 E4 A4, all four of its notes), 2 s, and Am7 (x02010), 2 s. |
| `three-endings-minor` | 13 | Am Dm Em Am; Am Dm E Am; Am Dm E7 Am: timing as `three-endings`. |
| `am-to-f` | 13 | Am F G C; Am F E7 Am; F B♭ C7 Am F (B♭ as x13331: B♭2 F3 B♭3 D4 F4): timing as `three-endings`. |
| `walking-line` | 13 | Am, AmMaj7, Am7, Am6, Fmaj7 in the grips of the table, 1.5 s each, the moving note (A3 220.00, G♯3 207.65, G3 196.00, F♯3 185.00, F3 174.61 Hz) a little louder than the rest. |

## Open points for the builder (Part II)

1. **`::show`.** Part II uses `::show map key=C chord=G7`, `chord=Cmaj7`, `key=Am chord=E7` and `key=G chord=G`:
   chord names beyond a letter and `m`, which today's parser (`src/book/book.ts`) does not read.
2. **The circle.** Breakout A's `::show map key=C chord=C` opens the flat map and asks the reader to press
   "Circle of 5ths". A `view=circle` option would let the page open the circle directly.
3. **`chord-grids marks=`** is new syntax (`>` between grids, `,` between marked notes).
4. **Exercises on one's own figure** use the **Figure** kind; none needs a sound of its own.
