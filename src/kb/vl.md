---
title: Voice-leading distance (VL)
summary: Voice-leading distance (VL) counts the fewest half steps the notes can move in all, each to a different note of the next chord.
group: The map
---

**Between two notes:** the number of half steps between them (one half step is one fret), the short way around. C → B is 1 half step, not 11, and an octave counts as nothing.

**Between two chords:** send each note of the first chord to a note of the second and add up the half steps, choosing the pairing that makes the total smallest. A held note costs 0. A total of 0–2 is smooth: one or two notes move, a half step or a whole step in all, and the rest are held. At 6, as from C to D, every note moves.

## On the neck

VL belongs to the two chords, not to where they are played: it is the least their notes could move, the same for every pair of shapes. What the voices really move depends on the shapes. C to A minor has a VL of 2:

- xxx010 to xxx210: G → A, 2 half steps in all, the least there is.
- x32010 to x02210: 5 half steps. C and E are there twice, and the low C goes down to A.
- x32010 to 577555: 10 half steps.

Shapes with all their chords' notes match VL or move more, never less; one that leaves a note out can move less. With **Transition** on, the neck counts it for the two shapes shown. The tonal distance ([[td|TD₁₂]]) is also the same in every shape. None of the three measures the hand: a barre slid two frets, C to D, moves every voice and keeps the fingers as they are.

## The math

**Notes.** Number the notes in half steps above C, 0–11. Then d(x, y) = min(|x − y| mod 12, 12 − |x − y| mod 12), from 0 (the same note) to 6 (a tritone).

- C → B: min(11, 1) = 1
- C → G: min(7, 5) = 5 (down a 4th is shorter than up a 5th)

**Chords.** VL(X, Y) = the smallest Σᵢ d(xᵢ, yσ(i)) over the 3! = 6 ways σ to pair the notes.

- C → G = {0, 4, 7} → {7, 11, 2}: C → B 1, E → D 2, G held 0, so VL = 3.
