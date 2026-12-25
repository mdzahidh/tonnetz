---
title: Voice-leading distance (VL)
summary: Voice-leading distance (VL) counts the fewest half steps the notes can move in all, each to a different note of the next chord.
group: The map
---

**Between two notes:** the number of half steps between them (one half step is one fret), the short way around. C → B is 1 half step, not 11, and an octave counts as nothing.

**Between two chords:** send each note of the first chord to a note of the second and add up the half steps, choosing the pairing that makes the total smallest. A held note costs 0. A total of 0–2 is smooth: one or two notes move, a half step or a whole step in all, and the rest are held. At 6, as from C to D, every note moves.

## On the neck

VL belongs to the two chords, not to where they are played: it is the least their notes could move, the same for every pair of shapes. What the voices really move depends on the shapes. C to A minor has a VL of 2. From C as x-x-10-9-8-8:

- to x-x-10-9-10-8: G → A, **2 half steps**, the least there is. The bass stays on C: Am/C.
- to x-x-7-9-10-8: the low C goes down to A as well, **5 half steps**.
- to xx7555: every voice falls, **13 half steps**, though two fingers only slide.

The voices are paired low to high. Where one shape has more notes, the others come in or drop out, and are not counted. When the voices that carry on have all the notes of both chords, they match VL or move more, never less.

With **Transition** on, the neck counts this for the two shapes shown, and names the shape whose voices would move least; press it to see it. Few half steps are not always few finger moves, nor always the bass you want. The tonal distance ([[td|TD₁₂]]) is, like VL, the same in every shape.

## The math

**Notes.** Number the notes in half steps above C, 0–11. Then d(x, y) = min(|x − y| mod 12, 12 − |x − y| mod 12), from 0 (the same note) to 6 (a tritone).

- C → B: min(11, 1) = 1
- C → G: min(7, 5) = 5 (down a 4th is shorter than up a 5th)

**Chords.** VL(X, Y) = the smallest Σᵢ d(xᵢ, yσ(i)) over the 3! = 6 ways σ to pair the notes.

- C → G = {0, 4, 7} → {7, 11, 2}: C → B 1, E → D 2, G held 0, so VL = 3.
