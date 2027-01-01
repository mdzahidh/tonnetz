---
title: Reading the map
summary: Reading the map: fifths go right, major 3rds up the slant, minor 3rds down it, and triangles are chords.
group: The map
see: intervals, harmonics, tuning, vl, td, color
---

Every circle is a note and every triangle is a chord. Home is red: its note is the red circle, and its chord has the red star.

- **One step right** is a perfect 5th up: C → G.
- **One step up the slant** ↗ is a major 3rd: C → E.
- **One step down the slant** ↘, the dotted line, is a minor 3rd: C → E♭.
- **▲ is a major chord, ▼ a minor one,** with its three notes at the corners. Two triangles that share an edge share two notes: these are the smoothest changes (see [[moves]]).

Click a chord or a note to read about it; click it again to let it go. A right click (on a touch screen, a long press) opens a menu of what can be done with it: hear it, or hear the change to it from the chord on display, go to it, add it to the Composer, make it home, or add a note to the chord.

Tonnetz is German for 'tone network', the name of this kind of map. Leonhard Euler drew the first one in 1739.

## The key

With **Scale boundary** on, the six triangles inside it are the key's chords (I ii iii IV V vi in a major key; i ♭III iv v ♭VI ♭VII in its relative minor). The red band is the scale's [[tritone|tritone]], the two ends of its diminished chord (vii° in major, ii° in minor).

## Why a note is there more than once

The map goes round and round: drag it in any direction and it never ends. Its left edge is its right edge, and its top row is its bottom row, one and a half 5ths along. Each chord has three places on it: one in the key's own part, bright, and two faded. They are one chord, on the same frets: pick whichever is near, and its moves are drawn from there, the shortest way. So is a note that stands twice in the key's own part, a [[comma|comma]] apart in pure tuning: on a guitar it is one fret.

## Two distances

- **[[vl|Voice-leading distance]] (VL)** counts the fewest half steps the notes can move in all, each to a different note of the next chord.
- **[[td|Tonal distance]] (TD₁₂ on screen)** is this app's own measure of how simple the ratios between the notes are: a model, not a standard unit.

A move can be near for the hand and far in the model, or the reverse: C → Fm is VL 2 but TD₁₂ 5.54, while C → Dm is VL 5 and TD₁₂ 4.81.

## The edges, in ratios

Read left to right, every edge goes up in pitch:

| Edge | Interval | Ratio | Example | Harmonic link |
|---|---|---|---|---|
| one step right | perfect 5th | 3/2 | C → G | G is harmonic 3 of C |
| one step up the slant ↗ | major 3rd | 5/4 | C → E | E is harmonic 5 of C |
| the dotted slant down ↘ | minor 3rd | 6/5 | C → E♭ | none direct |

The solid edges are the map's two generators: each joins a note to one of its [[harmonics|harmonics]], the upper note a harmonic of the lower. The dotted edge is not a step of its own. It is a 5th up and a major 3rd back (6/5 = 3/2 ÷ 5/4), and neither note is a harmonic of the other: C and E♭ are harmonics 5 and 6 of A♭, a major 3rd below C. Since neither is a harmonic of the other, the map draws the link dotted.

Read right to left, each edge gives its [[intervalInversion|inversion]]: a perfect 4th, a minor 6th, a major 6th. Octaves aside, every note on the map is 3ᵃ·5ᵇ times home: a step right multiplies by 3 (a 5th and an octave) and a step up the slant by 5 (a major 3rd and two octaves), the 3rd and 5th [[harmonics|harmonics]]. The angle between the two axes is set so that every edge is drawn at its true [[td|tonal distance]]: a short edge is a simple ratio.

## The math

On pure ratios the grid is endless: no chain of 5ths and 3rds ever lands exactly on its start ([[comma|comma]]). A guitar ignores those small misses. A 5th is 7 half steps and a major 3rd 4, so the note at (a, b) is 7a + 4b half steps above home, counted modulo 12. Two moves come back to the same note:

- **4 fifths right, 1 third down**, (4, −1): 28 − 4 = 24 half steps, two octaves. In pure tuning, the syntonic comma (21.5¢).
- **3 thirds up**, (0, 3): 12 half steps, one octave. In pure tuning, the lesser diesis 128/125 (41¢).

Glue the grid along those two steps and it closes into a ring with a hole: a torus, with exactly 12 points (|4·3 − (−1)·0| = 12), one per note. The map lays it out flat, three times over: twelve 5ths across, three major thirds up.
