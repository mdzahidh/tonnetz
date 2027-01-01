# The book's figures and sounds, Parts III to V: specifications

The same shape as docs/BOOK_FIGURES.md, for Chapters 14 to 22 and Breakout B; to be merged into it. For each
figure a chapter asks for (`::figure <id>`) that is not yet built: what it shows, what the reader does with it,
every number it uses (derived), and the app code it can reuse. The sounds (`::listen <id>`) follow in one table.
Written 2026-12-15 with the chapters.

**Rules and conventions** are those of BOOK_FIGURES.md (drawn by the app's own code; numbers from tested pure
functions; a sound starts only on a click, is quiet, and ends; A4 = 440 Hz; "pure minus fret"). From Part II on a
figure is mostly a piece of the app itself (the map, the neck, the move diagram, the 12-bar strip) cut to what the
chapter names, so most of these specifications say which view, in which state, and what the reader may change.

**Figures of Part I and Part II used again here:** `map-piece` (14, 16), `platform` (14, 18, 20; three new presets
below), `chord-grids` (15, 16, 18, 19, 20; Part II's figure, with its `chords=` parameter, and here also `grips=`
for a grip that is not the app's first choice: a list of six-character grips, `x` for a string not played).

**The chapters name their notes** (C in Parts III and IV, A in Part V), so each figure opens on the key its
chapter names; following the key on screen waits on the same format change as in Part I.

---

## Chapter 14

### `flip` (14a) · interactive, a piece of the app's map

**Shows.** The chord named, as its triangle on a small piece of the map, with the three triangles that share an
edge with it drawn faintly. Under the map, the move diagram (`move-diagram`) of the last flip made.

**The reader** clicks an edge: the triangle turns over it (a short motion that ends), the new chord sounds, the
edge's letter (P, R or L) shows on it, and the move diagram redraws. A click on the same edge flips back. A
"start again" button returns to the chord the figure opened on.

**Parameters.** `key=C chord=C`.

**Numbers.** For a major chord with root r (frets above C, mod 12): P keeps r and r + 7 and moves r + 4 → r + 3
(1 fret); R keeps r and r + 4 and moves r + 7 → r + 9 (2 frets); L keeps r + 4 and r + 7 and moves r → r − 1
(1 fret). For a minor chord with root r: P moves r + 3 → r + 4; R moves r → r − 2; L moves r + 7 → r + 8.
From C: P → Cm (E → E♭), R → Am (G → A), L → Em (C → B). From Am: P → A (C → C♯), R → C (A → G), L → F (E → F).
The chain P, L, R from C: Cm, A♭, Fm. Each flip is its own reverse.

**Reuse.** `map-piece` for the drawing; the moves from `src/view/transitions.ts` (the P, R, L rows); the map's own
P, R, L badges.

### `move-diagram` (14b in part, 16b, and the outline's "move diagram for two chords") · still, the app's own

**Shows.** One chord change as the app's line diagram: the first chord's notes above, the second's below, on one
scale of half steps drawn to scale; a level line for each held note, an arrow for each note that moves, labeled
in frets (+2, −1).

**The reader** clicks it to hear the two chords (on the frets, close position), the held notes ringing through.

**Parameters.** `from=C to=Am`. A four-note chord is written as the app reads it (`from=A7 to=Dm`,
`from=G7 to=C`). `key=` is optional and adds the two numerals in that key.

**Numbers** (the pairing is VL's: the fewest frets in all, each note to a different note).

| from → to | Held | Moves | Frets in all |
|---|---|---|---|
| C → Am | C, E | G → A +2 | 2 |
| C → Cm | C, G | E → E♭ −1 | 1 |
| C → Em | E, G | C → B −1 | 1 |
| C → F | C | E → F +1, G → A +2 | 3 |
| C → G | G | C → B −1, E → D −2 | 3 |
| C → D | | C → D, E → F♯, G → A, +2 each | 6 |
| A7 → Dm (15) | A | C♯ → D +1, G → F −2, E → D −2 or E → F +1 | as the app draws it |
| G7 → C (15) | G | B → C +1, F → E −1, D → C −2 | |
| D♭7 → C (15) | | D♭ → C −1, F → E −1, C♭ → C +1, A♭ → G −1 | 4 |
| Fm → C (16) | C | F → E −1, A♭ → G −1 | 2 |
| C → A♭ (16) | C | E → E♭ −1, G → A♭ +1 | 2 |
| C → E (16) | E | C → B −1, G → G♯ +1 | 2 |
| C → A♭m (16) | | C → C♭ −1, E → E♭ −1, G → A♭ +1 | 3 |

**Reuse.** `src/view/lineDiagram.ts`, fed by `vl` (`src/core/cd.ts`) for triads and by the app's transitions for
four-note chords.

### `neck-triads` (14b, 18a) · interactive, the app's neck

**Shows.** The app's neck with the chords named drawn as close triads on one set of three neighboring strings,
each shape's notes joined.

**The reader** steps through the chords with next / back: the notes two neighbors share stay lit, and the note
that moves carries its arrow and its frets. With one chord only (`chords=C`), the steps are that chord's forms up
the neck (Chapter 18): each carries its lowest note's name and, from Intermediate, "root position", "1st
inversion", "2nd inversion". A click sounds the shape.

**Parameters.** `key=C chords=C,Am,F,Dm set=3-1` (the string set as the app names it: `6-4`, `5-3`, `4-2`,
`3-1`).

**Numbers.** Frets on strings 3, 2, 1 (G, B, E).
- Chapter 14, nearest the nut: C 0 1 0 (G C E); Am 2 1 0 (A C E); F 2 1 1 (A C F); Dm 2 3 1 (A D F). Moves: G → A
  +2 (R); E → F +1 (L); C → D +2 (R).
- Chapter 18, the forms of C: 0 1 0 (G C E, the 5th lowest); 5 5 3 (C E G, the root lowest); 9 8 8 (E G C, the
  3rd lowest); 12 13 12 (the first again, an octave up).
- Chapter 18, I, IV and V within four frets: C 5 5 3 (C E G); F 5 6 5 (C F A); G 4 3 3 (B D G). Frets 3 to 6.

**Reuse.** `closeTriads` (`src/models/voicings.ts`) and the neck's Triads layer (`src/view/neckDock.ts`).

---

## Chapter 15

### `dominant-of` (15a) · interactive, the app's map

**Shows.** The key on the app's map (scale boundary on, function colors), with one of its chords picked as the
target. The dominant 7th a 5th above the target is drawn as the map draws a 7th chord; each of its notes that is
outside the key carries a ring and its name. Under the map, `move-diagram` for the move into the target.

**The reader** picks another chord of the key (the six major and minor ones; the diminished chord is shown dimmed,
with the line "no dominant of its own"); clicks the dominant to hear the two chords in turn. From Intermediate
the chord's written form (V7/ii …) shows beside its name.

**Parameters.** `key=C target=Dm`.

**Numbers.** In C:

| Target | Its dominant 7th | Notes | Outside the key | Written |
|---|---|---|---|---|
| Dm (ii) | A7 | A C♯ E G | C♯ | V7/ii |
| Em (iii) | B7 | B D♯ F♯ A | D♯, F♯ | V7/iii |
| F (IV) | C7 | C E G B♭ | B♭ | V7/IV |
| G (V) | D7 | D F♯ A C | F♯ | V7/V |
| Am (vi) | E7 | E G♯ B D | G♯ | V7/vi |
| C (I) | G7 | G B D F | none | V7 |

The rule, in frets above the target's root t: the dominant's root is t + 7, its 3 is t + 11 (one fret under the
root), its 5 is t + 2, its ♭7 is t + 5 (one fret above a major target's 3rd, two above a minor target's).
A7 → Dm: C♯ → D (+1), G → F (−2), A held.

**Reuse.** The map (`src/view/mapView.ts`), the app's secondary-dominant rows (`src/view/transitions.ts`),
`move-diagram`.

### `shared-tritone` (15b) · interactive, small

**Shows.** Two rows of four notes on one line of half steps: G7 above (G B D F) and D♭7 below (D♭ F A♭ C♭). The
two frets they share, B (C♭) and F, are lit in both rows and joined. A third row, C (C E G), stands between
them.

**The reader** presses "resolve" for either chord: its notes move to the C chord (arrows with frets), and it
sounds. A switch *on the frets / pure* shows the tritone's size: 600¢ on the frets; pure, 582.5¢ read from G7
and 617.5¢ read from D♭7.

**Parameters.** `key=C` (the dominant of the key and its substitute).

**Numbers.** G7 → C: B → C +1, F → E −1, G held, D → C −2 (or D → E +2). D♭7 → C: C♭ → C +1, F → E −1, D♭ → C
−1, A♭ → G −1. Pure: B to F in 4 : 5 : 6 : 7 on G is 7/5 = 582.5¢; the same two frets in 4 : 5 : 6 : 7 on D♭ (F
harmonic 5, C♭ harmonic 7), measured from B up to F, are 10/7 = 617.5¢; 7/5 × 10/7 = 2, so the two are
17.5¢ either side of 600¢. In frets above a root r: 3 at r + 4, ♭7 at r + 10; for the root r + 6 they are r + 10
and r + 4.

**Reuse.** `move-diagram`'s scale of half steps and arrows; the app's tritone colors in `lineDiagram.ts`.

---

## Chapter 16

### `rings` (16a) · interactive, the app's map with the scale boundary on

**Shows.** The app's map for the key, scale boundary on, home picked. A stepper with four stops lights the major
and minor chords by how many notes they share with the home chord: *the key* (its own six major and minor
chords), *two notes kept*, *one note kept*, *none kept*. A lit chord shows the shared notes as filled corners.

**The reader** steps outward and back; clicks a chord to hear home and then that chord, and to see its
`move-diagram` under the map.

**Parameters.** `key=C`.

**Numbers.** Against C E G, of the 23 other major and minor chords:
- two notes kept (3): Cm (C, G), Am (C, E), Em (E, G);
- one note kept (9): F, Fm, A♭ (C); E, A, C♯m (E); G, Gm, E♭ (G);
- none kept (11): D♭, D, F♯, B♭, B, and the minor chords on D, E♭, F♯, A♭, B♭, B.
The key's own six: C, Dm, Em, F, G, Am (Dm keeps none; F and G keep one; Am and Em keep two).
Borrowed from C minor (C D E♭ F G A♭ B♭): Cm, E♭, Fm, Gm, A♭, B♭ (and D°, not drawn in these rings).
The four major chords a 3rd from C: E (L then P), A (R then P), E♭ (P then R), A♭ (P then L). C → C♯m keeps E
and moves C → C♯, G → G♯. C → A♭m keeps none: C → C♭, E → E♭, G → A♭ (P, L, P). VL for each as in
`move-diagram`'s table and the chapter's.

**Reuse.** The map with its scale boundary (`src/view/mapView.ts`); `vl` for the moves.

---

## Breakout B

### `two-rulers` (B) · interactive, two move diagrams side by side

**Shows.** One change from the home chord, measured twice. Left: `move-diagram` with VL's pairing and the total,
"VL 3". Right: the same two chords with TD₁₂'s pairing, each arrow labeled with its interval and its price, and
the total, "TD₁₂ 4.77", with its band (near, far, remote). Above both, a small piece of the map with the two
chords, colored by the ruler the reader last touched. The heading over the figure reads "The app's own measures".

**The reader** picks the second chord (any major or minor chord; the chapter's ten are offered first); clicks
either diagram to hear the change voiced by that pairing.

**Parameters.** `key=C` (the home chord of the key is the first chord).

**Numbers** (from `vl`, `td` and `td12` in `src/core/cd.ts`, recomputed 2026-12-16 after TD₁₂'s redefinition, SPEC §4; the test compares the chapter's
table with them).
- Price of a move by its fret step, `etdFret`: 0 → 0.00; 1, 11 → 4.04; 2, 10 → 3.17; 3, 9 → 2.46; 4, 8 → 2.37;
  5, 7 → 1.60; 6 → 5.24.
- From C:

| To | VL | VL's moves | TD₁₂ | TD₁₂'s moves (price) | TD pure | Band |
|---|---|---|---|---|---|---|
| Am | 2 | G → A | 3.17 | G → A (3.17) | 3.17 | near |
| Cm | 1 | E → E♭ | 4.04 | E → E♭ (4.04) | 4.64 | near |
| Em | 1 | C → B | 4.04 | C → B (4.04) | 3.91 | near |
| E | 2 | C → B, G → G♯ | 4.74 | C → G♯ (2.37), G → B (2.37) | 6.97 | near |
| A♭ | 2 | E → E♭, G → A♭ | 4.74 | E → A♭ (2.37), G → E♭ (2.37) | 6.97 | near |
| F | 3 | E → F, G → A | 4.77 | E → A (1.60), G → F (3.17) | 4.75 | near |
| G | 3 | C → B, E → D | 4.77 | C → D (3.17), E → B (1.60) | 4.75 | near |
| A♭m | 3 | C → B, E → E♭, G → A♭ | 6.34 | C → A♭ (2.37), E → B (1.60), G → E♭ (2.37) | 10.87 | far |
| E♭ | 3 | C → B♭, E → E♭ | 7.21 | C → B♭ (3.17), E → E♭ (4.04) | 6.97 | far |
| A | 3 | C → C♯, G → A | 7.21 | C → C♯ (4.04), G → A (3.17) | 6.97 | far |
| Dm | 5 | C → D, E → F, G → A | 4.81 | C → F (1.60), E → A (1.60), G → D (1.60) | 7.92 | near |
| Fm | 2 | E → F, G → A♭ | 5.54 | E → A♭ (2.37), G → F (3.17) | 7.81 | far |
| C♯m | 2 | C → C♯, G → G♯ | 7.61 | C → G♯ (2.37), G → C♯ (5.24) | 9.29 | remote |
| B♭ | 6 | each note down 2 | 7.23 | C → F (1.60), E → D (3.17), G → B♭ (2.46) | 9.51 | far |

- Bands: near under 5.5, far 5.5 to 7.5, remote over 7.5. VL up to 2 is "smooth".
- Pure t = log₂(odd limit): 3/2 → 1.58; 5/4, 6/5 → 2.32; 9/8 → 3.17; 16/15 → 3.91; 25/16, 25/24 → 4.64.
- `etdFret[k]` = Σ wᵢ·tᵢ / Σ wᵢ over the pure ratios near k frets, wᵢ = exp(−dᵢ²/2σ²)·2^(−2tᵢ), σ = 15¢
  (SPEC.md).

**Reuse.** `move-diagram`; `vl`, `td`, `td12`, `group` (`src/core/cd.ts`); the map's two color codes
(`src/core/colour.ts`).

---

## Chapter 17

### `five-boxes` (17b) · still, the app's neck

**Shows.** The app's neck, nut to fret 15, in the key named, with all five boxes marked as bands over their frets
and named ("C box", "A box" …), the key's notes as dots, and in each box the home chord's shape lit (the app's
first shape there). The box that repeats above the 12th fret is drawn and named too. From Advanced, each shape's
roots are ringed, and a root two neighboring shapes share is joined across them.

**The reader** clicks a box to hear its home chord shape, then the box's notes from the lowest to the highest.

**Parameters.** `key=C`.

**Numbers** (`boxes(0, false)` and `boxVoicings` in `src/models/voicings.ts`, computed 2026-12-15). In C: C box
frets 0–3 (again 12–15), A box 2–6, G box 4–8, E box 7–10, D box 9–13. The C chord in each: x32010; x35553;
87555x; 8-10-10-9-8-8; x-x-10-12-13-12. The roots (C) on the neck: 6th string fret 8; 5th string 3 and 15; 4th
string 10; 3rd string 5; 2nd string 1 and 13; 1st string 8. Shared between neighboring shapes: C and A, the 5th
string at 3; A and G, the 3rd string at 5; G and E, the 6th and 1st strings at 8; E and D, the 4th string at 10;
D and C, the 2nd string at 13. Numbering (the app's, one common convention): E 1, D 2, C 3, A 4, G 5. In A
minor the same five bands are named by A minor's shapes: A 0–3, G 2–6, E 4–8, D 7–10, C 9–13.

**Reuse.** The neck strip with its boxes and "All boxes" (`src/view/neck.ts`, `neckDock.ts`).

### `neck-box` (17a) · interactive, the app's neck

**Shows.** The app's neck in the key named with one box picked: the key's notes as dots in the box (dim
elsewhere), the home chord's shape lit, the red star on home. From Intermediate, a switch puts the degree on
every dot.

**The reader** picks another box by its name; clicks a dot to hear it; presses "play the box" to hear it from the
lowest note to the highest and back to the nearest home.

**Parameters.** `key=C box=C` (`box=` one of C, A, G, E, D).

**Numbers.** The C box of C, strings 6 to 1: E F G (0 1 3); A B C (0 2 3); D E F (0 2 3); G A (0 2); B C D
(0 1 3); E F G (0 1 3): 17 dots, of which the open C chord x32010 is five (C E G C E). The 3s (E) in the box: the
6th string open, the 4th string at fret 2, the 1st string open. Home (C) in the box: the 5th string at 3, the
2nd string at 1. The same box with home on A is A minor: the open Am, x02210; home at the open 5th string and
the 3rd string at fret 2.

**Reuse.** The neck with a box picked and a chord shape shown; `scaleInBox` (`src/models/voicings.ts`).

---

## Chapter 18

`neck-triads` with `chords=C` is specified under Chapter 14.

### `platform preset=inversions` (18, a new preset of Part I's `platform`)

**Shows.** One platform on C2 = 65.41 Hz, and the C chord's three forms on the top three strings standing on it
in turn. A stepper moves between them; the planks do not move.

**Numbers.** Pure, as ratios to the platform: 0 1 0 = G3 C4 E4 = planks 3, 4, 5 (196.22, 261.63, 327.03 Hz with
C4 = 261.63); 5 5 3 = C4 E4 G4 = planks 4, 5, 6 (261.63, 327.03, 392.44 Hz); 9 8 8 = E4 G4 C5 = planks 5, 6, 8
(327.03, 392.44, 523.25 Hz). "Find the platform" gives the same bottom note for all three (played at C3,
130.81 Hz). On the frets: G3 196.00, C4 261.63, E4 329.63, G4 392.00, C5 523.25 Hz (E 13.7¢ above its plank, G
2.0¢ below). The open chords of the doubling table, as planks of their roots: C x32010 = C3 E3 G3 C4 E4 = planks
4, 5, 6, 8, 10 of C1; E 022100 = planks 2, 3, 4, 5, 6, 8 of E1 (Chapter 3's `open-e`); G 320003 = G2 B2 D3 G3
B3 G4 = planks 4, 5, 6, 8, 10, 16 of G0.

### `two-shapes` (14d, F203) · still, small necks

**Shows.** Two chords' shapes on one small neck, one neck for each pair of shapes: the first orange, the second blue, a note in the same place
in both rings, and a line for each voice, paired low to high (`voicesOf`), with its half steps. The high E on top and the nut at the left, as
the app's neck. **The reader** clicks one to hear both shapes. **Parameters.** `chords=C,Am shapes=x32010>x02210,…` (low E first; past fret 9
with hyphens). **Numbers.** From C x-x-10-9-8-8: 2, 5 and 13 half steps, VL 2.

### `box-grips` (18b) · still, chord grids from the app's neck

**Shows.** One chord in each of the key's five boxes, as five chord grids in a row, each headed by its box and
the shape the chord takes there ("A box · E shape"), with the fret number under the grid (it lies as the
neck does, F203) and doubled notes marked by their degree (1, 3, 5) at each string's end.

**The reader** clicks a grid to hear it (strummed low to high).

**Parameters.** `key=C chord=G`.

**Numbers** (`boxes`, `chordShapeIn`, `boxVoicings`, computed 2026-12-15). G in C's boxes: C box, G shape,
320003; A box, E shape, 355433; G box, D shape, xx5787; E box, C shape, x-10-9-7-8-7; D box, A shape,
x-10-12-12-12-10. Doubling: 320003 = G B D G B G (root 3, 3rd 2, 5th 1); 355433 = G D G B D G (root 3, 3rd 1,
5th 2).

**Reuse.** The app's chord grids (`src/models/grips.ts`), `boxVoicings`, `fingersFor`.

### `neck-sixths` (18c, F43) · interactive, the app's neck

**Shows.** The app's neck from the nut to fret 12 with the key's scale walked in 6ths on the 3rd (G) and 1st
(high E) strings: each pair's two notes lit and joined, the 2nd string drawn muted (x) between them. Under the
pair: its two notes and, from Intermediate, "major 6th" or "minor 6th" and the chord whose 3rd and root it is.

**The reader** steps along with next / back (the pair before stays faintly lit); a click sounds the pair.

**Parameters.** `key=C`.

**Numbers.** Open strings G3 (MIDI 55) and E4 (64), nine frets apart: both fingers at one fret is 9 frets, a
major 6th; the G string one fret higher is 8, a minor 6th. For each scale note on the top string, the lower note
is the scale note a 6th under it (five scale steps down).

| Frets (3rd, 1st) | Notes | Frets apart | 6th | The chord (3rd under root) |
|---|---|---|---|---|
| 0 0 | G3 E4 | 9 | major | Em |
| 2 1 | A3 F4 | 8 | minor | F |
| 4 3 | B3 G4 | 8 | minor | G |
| 5 5 | C4 A4 | 9 | major | Am |
| 7 7 | D4 B4 | 9 | major | B° |
| 9 8 | E4 C5 | 8 | minor | C |
| 10 10 | F4 D5 | 9 | major | Dm |
| 12 12 | G4 E5 | 9 | major | Em |

With the 2nd string put back, each pair is a first-inversion triad (frets on strings 3, 2, 1): 0 0 0 Em/G, 2 1 1
F/A, 4 3 3 G/B, 5 5 5 Am/C, 7 6 7 B°/D, 9 8 8 C/E, 10 10 10 Dm/F, 12 12 12 Em/G (`neck-triads`' own forms).
The chapter's 3rds on strings 2 and 1 (a table, no figure): 1 0, 3 1, 5 3, 6 5, 8 7, 10 8, 12 10, 13 12 = C E, D F,
E G, F A, G B, A C, B D, C E; the B string one fret higher is a major 3rd (4 frets), two higher a minor 3rd (3).

**Reuse.** The neck and its Triads layer (`src/view/neckDock.ts`), as `neck-triads` does; the scale from the key.

---

## Chapter 19

### `chord-scale` (19a) · interactive, the app's chord-scale strip and neck

**Shows.** The chord's scale in the key as the app's strip of seven chips, from the chord's root: chord tones
outlined, tensions plain, avoid notes dashed; under each chip, from Intermediate, its number from the chord's
root (1, 9, 3, 11 …). Under the strip, the app's neck with the chord's shape in the box picked and the gap notes
around it, an avoid note ringed.

**The reader** clicks a gap note to hear the chord with that note held on top (voiced above the chord);
picks another seventh chord of the key (the row of seven).

**Parameters.** `key=C chord=Cmaj7`.

**Numbers.** In C, each seventh chord's gap notes, by their distance above the chord tone below:

| Chord | Chord tones | A whole step above a chord tone (tensions) | A half step above (avoid) |
|---|---|---|---|
| Cmaj7 | C E G B | D (9), A (13) | F (11), above E |
| Dm7 | D F A C | E (9), G (11), B (13) | none |
| Em7 | E G B D | A (11) | F (♭9), above E; C (♭13), above B |
| Fmaj7 | F A C E | G (9), B (♯11), D (13) | none |
| G7 | G B D F | A (9), E (13) | C (11), above B |
| Am7 | A C E G | B (9), D (11) | F (♭13), above E |
| Bø7 | B D F A | E (11), G (♭13) | C (♭9), above B |

The key's two half steps are E–F and B–C, so only F and C can be a half step above a chord tone. (The app also
dashes the 13 over ii as one school's avoid note; the figure follows the app and the caption of that chip says
"by some schools".)

**Reuse.** `src/models/chordScale.ts` (the strip, the tensions, the avoid notes); the neck with Avoid notes on.

### `added-note` (19b) · interactive, small, built on Part I's harmonic rows

**Shows.** Two rows of harmonics on one line of pitch: a chord tone below and an added note a 9th above it.
Pairs of harmonics closer than a whole step and a half are joined and labeled with their gap ("a half step",
"a whole step") and, on the frets, the difference in Hz.

**The reader** switches between the notes named (`notes=D,F`: D against the chord's C; F against the chord's
E); flips *pure / on the frets*; presses play for the two notes, or for the whole chord with the added note.

**Parameters.** `chord=Cmaj7 notes=D,F`.

**Numbers.** As gripped, on the top four strings (F45, 2026-12-15: an octave above the open grips x32001 and
x32430, where the model could not tell the two apart): E4 329.63 Hz and F5 698.46 Hz (frets 10 9 12 13: C4 E4 B4
F5); C4 261.63 Hz and D5 587.33 Hz (frets 10 9 12 10: C4 E4 B4 D5). The line of pitch runs from 240 to 2900 Hz.
- E4 against F5: E's harmonics 2, 4, 6 (659.26, 1318.51, 1977.77 Hz) against F's 1, 2, 3 (698.46, 1396.91,
  2095.37 Hz): 39.2, 78.4, 117.6 Hz apart, a half step each. Pure: F is 32/15 of E (1311.7¢); E's harmonic 2n
  to F's harmonic n is 16/15 (111.7¢) for every n.
- C4 against D5: C's harmonics 2, 4, 6 (523.25, 1046.50, 1569.75 Hz) against D's 1, 2, 3 (587.33, 1174.66,
  1761.99 Hz): 64.1, 128.2, 192.2 Hz apart, a whole step each. Pure: D is 9/4 of C; C's harmonic 9 and D's
  harmonic 4 coincide.
- The summed roughness of each pair, from the model of `roughness-curve` (six harmonics, strengths 1/k), is shown
  as two bars: on the frets 0.148 (F over E) and 0.092 (D over C), a ratio of 1.60; pure, 0.138 and 0.090. The
  chapter quotes the fretted pair, and the pair an octave lower (E3 + F4 0.173, C3 + D4 0.164).

**Reuse.** `two-notes` (the rows, the pairs, the beat marks) with the upper note above the octave.

### `upper-triads` (19c) · still, the app's own chart

**Shows.** The key's triads, each over the chord's root in the bass, as the app's chord grids, labeled with the
slash name (from Advanced), the degrees the triad's notes are over the root, and the chord it makes; a triad that
holds an avoid note is marked.

**The reader** clicks one to hear it.

**Parameters.** `key=C chord=Cmaj7`; `chord=G7` for the Advanced section's table.

**Numbers.** Over C in the bass (the triads on the chord's 3, 5, 7, 9, 11, 13): Em (E G B: 3 5 7) = Cmaj7; G
(G B D: 5 7 9) = Cmaj9 without its 3rd; B° (B D F: 7 9 11), Dm (D F A: 9 11 13) and F (F A C: 11 13 1) hold the
avoid note F; Am (A C E: 13 1 3) = C6. Over G in the bass: B°/G (3 5 ♭7) = G7; Dm/G (5 ♭7 9) = G9 without its
3rd; F/G (♭7 9 11) = G9sus4 without its 5th.

**Reuse.** The app's upper-triads chart (`src/view/chordPanel.ts`, `triadOver` in `src/models/voicings.ts`).

---

## Chapter 20

### `twelve-bars` (20a) · interactive, the app's 12-bar strip

**Shows.** The twelve bars of the blues on the root named, as the Blues view's strip: three lines of four bars,
each bar with its chord and, from Intermediate, its numeral (I7, IV7, V7). Beside it, small: the bar's chord on a
piece of the map (the three roots in one row, IV ← I → V) and as a chord grid.

**The reader** clicks a bar to hear its chord and to move the map piece and the grid to it; presses play to hear
the whole form (one strum a bar, about 1.2 s a bar, the bar sounding lit; a stop button; it ends after one
chorus). A switch offers the quick change (IV7 in bar 2).

**Parameters.** `key=A`.

**Numbers.** A7 A7 A7 A7 | D7 D7 A7 A7 | E7 D7 A7 E7. I7 in bars 1–4, 7, 8, 11 (seven bars); IV7 in 5, 6, 10;
V7 in 9, 12. Quick change: bar 2 is D7. A7 = A C♯ E G (x02020); D7 = D F♯ A C (xx0212); E7 = E G♯ B D
(020100). The roots: D ← A → E, each a 5th from the next (D = (−1, 0), A = (0, 0), E = (1, 0) from A).

**Reuse.** The Blues view's strip (`src/view/bluesPanel.ts`, `blues()` in `src/view/theory.ts`).

### `platform preset=dominant-7th` (20b, a new preset of Part I's `platform`)

**Shows.** A low A's platform (A1 = 55 Hz) with four notes on planks 4, 5, 6 and 7. The *pure / on the frets*
switch moves each note to its fret and shows its distance from the plank; plank 7's is the one that shows.

**Numbers.** Pure: 220, 275, 330, 385 Hz = 4, 5, 6, 7 × 55 Hz. On the frets: A3 220.00, C♯4 277.18 (13.7¢ above
plank 5), E4 329.63 (2.0¢ below plank 6), G4 392.00 Hz (31.2¢ above plank 7; 7.0 Hz; 1.8 %). The chapter's
table is the same chord an octave up, on A = 110 Hz: 440, 550, 660, 770 Hz against 440.00, 554.37, 659.26,
783.99 Hz. 7/4 = 968.8¢; the tritone C♯–G pure is 7/5 = 582.5¢. Planks filled by the four notes' harmonics below
16: 4, 5, 6, 7, 8, 10, 12, 14, 15. With the 2s folded out: 1 : 5 : 3 : 7. "Find the platform" works on the
ratios (4 : 5 : 6 : 7), as for every preset. The open A7, x02020 (A2 E3 G3 C♯4 E4), is planks 4, 6, 7, 10, 12 of
A0 = 27.5 Hz.

---

## Chapter 21

### `blues-box` (21b, and the scale's build) · interactive, the app's neck

**Shows.** The app's neck with the minor pentatonic of the blues on the root named, in box 1 (the E box of the
minor key, where the home minor chord would take its Em shape), each dot with its letter and, from
Intermediate, its number from the root.

- `marks=build`: a stepper through I7, IV7, V7. Each step lights that chord's root and its ♭7 in the box and
  names them ("D7: root D, ♭7 C"); after the third step every dot is lit.
- `marks=bends`: the three staple bends over I7 as the Blues view draws bends: an arc from the start note to
  the pitch it reaches, the end green where it fits the chord, the curl as a short arc that stops between two
  frets.

**The reader** steps (build), or clicks a bend to hear it glide (bends): the start note, the glide over about
0.4 s, the held end, over the chord.

**Parameters.** `key=A marks=build|bends`.

**Numbers.** A minor pentatonic, box 1, strings 6 to 1: frets 5 8 (A C); 5 7 (D E); 5 7 (G A); 5 7 (C D); 5 8
(E G); 5 8 (A C). Build: A7 → A, G; D7 → D, C; E7 → E, D; together A C D E G = 1 ♭3 4 5 ♭7. Bends over A7: 3rd
string, fret 7, D → E, a whole step (200¢), from a note that rubs to the chord's 5th; 2nd string, fret 8, G → A,
a whole step, the ♭7 to the root; 3rd string, fret 5, C → toward C♯, the curl, drawn to about a quarter tone
(50¢), half way to the next fret, and labeled "about" (a teaching convention; no ratio is printed, decision 5).
The blues scale's ♭5 (E♭): the 5th string at fret 6 and the 3rd string at fret 8. The major pentatonic (A B C♯ E
F♯) lies in the same shape three frets lower (frets 2 to 5).

**Reuse.** `bluesInBox` (`src/models/voicings.ts`), the Blues view's neck and its bend arcs
(`src/view/bluesPanel.ts`).

### `blues-fit` (21a) · interactive, the Blues view's own marks

**Shows.** The 12-bar strip of `twelve-bars` and, under it, the five notes on the neck in box 1. With a bar
picked, each note carries the Blues view's mark for that bar's chord: a green ✓ (fits), a blue ~ (the chord's
♭3), an orange X (rubs); and the line "3 of 5 fit". From Intermediate each dot also shows its number from the
chord's root.

**The reader** picks a bar; clicks a note to hear it held over the bar's chord.

**Parameters.** `key=A`.

**Numbers** (`markOf` and `harmonicOf` in `src/view/theory.ts`, computed 2026-12-15).

| Over | A | C | D | E | G | Fit |
|---|---|---|---|---|---|---|
| A7 | fits (1) | blue (♭3) | rubs (4) | fits (5) | fits (♭7) | 3 of 5 |
| D7 | fits (5) | fits (♭7) | fits (1) | fits (9) | rubs (4) | 4 of 5 |
| E7 | rubs (4) | rubs (♭6) | fits (♭7) | fits (1) | blue (♭3) | 2 of 5 |

The rule (the app's own): a note fits when its fret is that of harmonic 1, 3, 5, 7 or 9 of the chord's root.
Each rub is a half step above a chord tone (the 4 above the 3; the ♭6 above the 5). The scale's D as root of
IV7 (4/3 above A, 498.0¢) and as harmonic 7 of E (21/16, 470.8¢) are 27.3¢ apart pure, and one fret.

**Reuse.** The Blues view (`src/view/bluesPanel.ts`, `bluesContext.ts`, `theory.ts`).

---

## Chapter 22

### `guide-tones` (22) · interactive, the 12-bar strip over two strings of the neck

**Shows.** The strip of `twelve-bars` and, under it, the 4th and 3rd strings of the app's neck from fret 3 to
fret 8. With a bar picked, the chord's 3 and ♭7 are lit and labeled (note, and "3" or "♭7"); thin arrows from
the previous bar's two notes show how far each moved, in frets.

**The reader** picks a bar; presses play to hear the form in guide tones alone over a quiet bass (the roots),
the bar sounding lit; a switch puts B♭7 in bar 12 (the two notes stay; the bass note changes).

**Parameters.** `key=A`.

**Numbers.** Guide tones (3, ♭7): A7 C♯, G; D7 F♯, C; E7 G♯, D; B♭7 D, A♭. On the 4th and 3rd strings: A7
frets 5 (G) and 6 (C♯); D7 frets 4 (F♯) and 5 (C); E7 frets 6 (G♯) and 7 (D); B♭7 frets 6 (A♭) and 7 (D), the
same as E7. Moves: A7 → D7, −1 and −1 (bars 4 → 5); D7 → A7, +1 and +1 (6 → 7, 10 → 11); A7 → E7, +1 and +1
(8 → 9, 11 → 12); E7 → D7, −2 and −2 (9 → 10); E7 → A7, −1 and −1 (12 → 1). On the lower string the note is
the ♭7 in A7 and the 3 in D7 and E7. With roots: A7 5x56xx, D7 x545xx, E7 x767xx, B♭7 6x67xx.
`move-diagram from=A7 to=D7`: A held; G → F♯ −1; C♯ → C −1; E → D −2.

**Reuse.** The Blues view's strip and its guide-tone rows (`src/view/bluesMoves.ts`); the neck.

---

## The sounds (`::listen`)

String tones (the book's tone), on the frets unless "pure" is said. Each is also drawn: by the figure nearest it,
or as a small strip under the button (the notes as bars; a moving note as a bar that steps).

| id | Chapter | What plays |
|---|---|---|
| `one-note-moves` | 14 | Three pairs, each pair twice, 1.5 s a chord, the two held notes not re-struck: G3 C4 E4 (196.00, 261.63, 329.63 Hz) → G3 C4 E♭4 (311.13): the top note moves; G3 C4 E4 → A3 C4 E4 (220.00): the bottom note moves; G3 C4 E4 → G3 B3 E4 (246.94): the middle note moves. |
| `with-its-dominant` | 15 | Open-chord voicings, 1.5 s a chord. C (x32010: C3 E3 G3 C4 E4), Dm (xx0231: D3 A3 D4 F4). A pause. C, A7 (x02020: A2 E3 G3 C♯4 E4), Dm. |
| `tritone-swap` | 15 | 1.5 s a chord. Dm (xx0231), G7 (320001: G2 B2 D3 G3 B3 F4), C (x32010). A pause. Dm, D♭7 (x4342x: D♭3 138.59, F3 174.61, B3 246.94, D♭4 277.18 Hz), C. The lowest notes of the second: D3, D♭3, C3. |
| `borrowed-loop` | 16 | One barre shape, 1.5 s a chord, twice round: C (8-10-10-9-8-8), A♭ (466544: A♭2 E♭3 A♭3 C4 E♭4 A♭4), B♭ (688766), C. |
| `borrowed-ending` | 16 | 2 s a chord. F (133211: F2 C3 F3 A3 C4 F4), C (x32010). A pause. Fm (133111: the A3, 220.00 Hz, becomes A♭3, 207.65 Hz), C. The moving voice A♭3 → G3 (196.00 Hz) is drawn. |
| `phrase-home` | 17 | Single notes in C's C box, 0.4 s each, the last 1.2 s. E4 F4 G4, G4 E4 D4 C4 (329.63, 349.23, 392.00; 392.00, 329.63, 293.66, 261.63 Hz). A pause. E4 F4 G4, G4 E4 C4 D4. Drawn on the box as dots lighting in turn. |
| `three-forms` | 18 | On the frets, 1.5 s each: G3 C4 E4 (196.00, 261.63, 329.63 Hz); C4 E4 G4 (261.63, 329.63, 392.00); E4 G4 C5 (329.63, 392.00, 523.25). A pause. The same three, each over C3 (130.81 Hz). |
| `sus-dominant` | 18 | 2 s a chord. F/G (3x321x: G2 98.00, F3 174.61, A3 220.00, C4 261.63 Hz), C (x32010). A pause. F/G, G7 (3x343x: G2, F3, B3 246.94, D4 293.66 Hz), C. The voice C4 → B3 → C4 is drawn. |
| `bass-takes-turns` | 18 (F43) | 2.5 s each, strummed low to high. C (x32010: C3 130.81, E3 164.81, G3 196.00, C4 261.63, E4 329.63 Hz). C/E (032010: E2 82.41 Hz under the same five). C/G (332010: G2 98.00 Hz under the same five). Only the lowest note changes. |
| `inversion-endings` | 18 (F43) | 1.5 s then 2.5 s, three times with a pause between. G7 (320001: G2 98.00, B2 123.47, D3 146.83, G3 196.00, B3 246.94, F4 349.23 Hz), then C: x32010; then 032010; then 332010 (as `bass-takes-turns`). |
| `sixths-walk` | 18 (F43) | Two string tones together, 0.6 s a pair, the last 1.2 s; up and back down. Strings 3 and 1 at frets 0 0, 2 1, 4 3, 5 5, 7 7, 9 8, 10 10, 12 12: G3 196.00 + E4 329.63; A3 220.00 + F4 349.23; B3 246.94 + G4 392.00; C4 261.63 + A4 440.00; D4 293.66 + B4 493.88; E4 329.63 + C5 523.25; F4 349.23 + D5 587.33; G4 392.00 + E5 659.26 Hz. Drawn on `neck-sixths`, the pair sounding lit. |
| `bass-walks-down` | 18 (F43) | 1.5 s a chord. C (x32010), G/B (x20003: B2 123.47, D3 146.83, G3 196.00, B3 246.94, G4 392.00 Hz), Am (x02210: A2 110.00, E3 164.81, A3 220.00, C4 261.63, E4 329.63 Hz). A pause. C, G (320003: G2 98.00, B2 123.47, D3 146.83, G3 196.00, B3 246.94, G4 392.00 Hz), Am. The lowest notes are drawn: C3 B2 A2 (130.81, 123.47, 110.00), then C3 G2 A2. |
| `em-then-c-over-e` | 18 (F44) | Strummed low to high, 2.5 s each: Em (022000: E2 82.41, B2 123.47, E3 164.81, G3 196.00, B3 246.94, E4 329.63 Hz), C/E (032010: E2, C3 130.81, E3, G3, C4 261.63, E4): both B's go up a fret. A pause. Then on strings 3, 2, 1, 2 s each: 9 8 7 (E4 329.63, G4 392.00, B4 493.88 Hz), 9 8 8 (E4, G4, C5 523.25 Hz). |
| `clear-or-rub` | 19 | 2.5 s each, on the top four strings (F45: an octave above the open grips). Cmaj7 (frets 10 9 12 12: C4 261.63, E4 329.63, B4 493.88, E5 659.26 Hz). With D (10 9 12 10: C4, E4, B4, D5 587.33). With F (10 9 12 13: C4, E4, B4, F5 698.46). Only the top string's note changes. |
| `seventh-pure-fret` | 20 | Pure, 4 s: 220, 275, 330, 385 Hz (harmonics 4, 5, 6, 7 of 55 Hz). Then on the frets, 4 s: 220.00, 277.18, 329.63, 392.00 Hz. Eight harmonics each. |
| `seven-and-its-fret` | 20 | A plain tone at 770 Hz (harmonic 7 of the 110 Hz string), 2 s; the fretted G5, 783.99 Hz, a string tone, 2 s; both, 3 s (14.0 Hz apart). |
| `curl` | 21 | A7 (x02020: A2 110.00, E3 164.81, G3 196.00, C♯4 277.18, E4 329.63 Hz) held 6 s in all. Over it C5 (523.25 Hz) at its fret, 2.5 s; then the same C5 gliding up over 1 s to 538.58 Hz (50¢ higher, half way to C♯5 at 554.37 Hz) and held 2.5 s. The glide is drawn as an arc between the two frets. |
| `guide-tones-alone` | 22 | One chorus, 1.2 s a bar, two string tones a bar over a quiet plain-tone bass on the root. A7: G3 196.00 + C♯4 277.18 Hz (bass A2 110.00). D7: F♯3 185.00 + C4 261.63 (bass D3 146.83). E7: G♯3 207.65 + D4 293.66 (bass E2 82.41). Bars: A7 ×4, D7 ×2, A7 ×2, E7, D7, A7, E7, and a last A7. |
| `same-shape-two-basses` | 22 | 2 s each. G♯3 207.65 + D4 293.66 Hz over E2 82.41 Hz; then A7 (A2 110.00, G3 196.00, C♯4 277.18). A pause. The same two notes over B♭2 116.54 Hz; then A7. |
