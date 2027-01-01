---
id: ch07
title: The grid that never comes home
part: "I · Why notes agree"
order: 7
question: Go up by pure 5ths, or by pure 3rds, far enough. Don't you get back to the note you started on?
summary: On the grid of pure 5ths and major 3rds no walk ever returns to an octave of home, because products of 3s and 5s are odd and octaves are powers of 2. The near-misses are the commas, and twelve equal frets are the decision to treat some of them as hits.
needs: [ch05, ch06]
after:
  - say why no walk on the pure grid comes home, and prove it in one line
  - name three commas and say how big each is
  - hear a comma between your own two E strings
terms: [comma, pythagorean-comma, syntonic-comma, diesis, schisma]
next: ch08
absorbs: [comma@commas]
---

## Further out

Play C, then climb by 5ths: C, G, D, A, E, B, and on. After twelve of them your neck is back on a C. Do twelve *pure* 5ths come home too? Follow [[ch06]]'s crack outward and find out.

The grid you drew in [[ch05]] has no edge. A step right is a pure 5th, a step up the slant is a pure major 3rd, and you can keep stepping as long as you like.

::figure walk
  > The grid of Chapter 5, carried on in every direction, with home in the middle. Step with the arrows, or click any point. The dial shows how far that pitch is from the nearest octave of home. Try the three marked walks, then try to find a point where the dial reads zero.

## Twelve steps right

On your neck, twelve 5ths are twelve times seven frets: 84 frets, exactly seven octaves.

On the pure grid they do not. Twelve pure 5ths overshoot home by about a quarter of a fret.

::listen twelve-fifths "Hear twelve pure 5ths arrive, beside home"
  > Twelve steps right, folded into one octave so they stay in a comfortable range. Then the place you arrived, together with home: close, and beating about three times a second.

## Three steps up

On your neck, three major 3rds bring you home too: three times four frets is twelve, one octave.

On the pure grid they fall short, by nearly half a fret.

::listen three-thirds "Hear three pure major 3rds arrive, beside home"
  > Three steps up the slant. Then the place you arrived, together with the octave of home: nearly the same note, and rough.

## No route lands

Try any route you like on the figure. The dial never reads zero, except at home.

The reason fits in one line. A step right multiplies the pitch by 3. A step up multiplies it by 5. An octave multiplies it by 2.

To come home you would need some 3s and 5s multiplied together to equal some 2s multiplied together. But 3s and 5s always make an odd number, and 2s always make an even one. They can come close. They can never be equal.

Stepping backward does not help. It only moves a 3 or a 5 to the other side of the equals sign.

:::math The proof in full | Why can no mixture of steps, forward or backward, return to an octave of home?

Call the point a steps right and b steps up (a, b); negative numbers are steps back. Its pitch is 3ᵃ·5ᵇ times home, with octaves ignored. It is an octave of home only if

3ᵃ · 5ᵇ = 2ᶜ

for whole numbers a, b, c. Move any negative powers to the other side, so that every exponent is positive. Each side is then a product of primes, and a whole number factors into primes in only one way. No prime appears on both sides, so the two sides can be equal only if every exponent is zero. So a = b = c = 0: home itself.

In plain words: with a 2 on one side only, one side is even and the other odd. With no 2 at all, a power of 3 would have to equal a power of 5, and every power of 5 ends in 5 while no power of 3 does.

Adding a third kind of step for harmonic 7 changes nothing: 7 is another prime.

:::

## Every note name is a family {#commas}

So the pure grid is endless, and nothing on it repeats. Every note name on it, every C and every E, is really a whole family of slightly different pitches.

The small gaps between members of a family have a name. They are **commas**. The fifth of a fret between Chapter 6's two Ds was one: four steps right against one step up. A comma can also lie between two different names that share a fret: twelve 5ths up from C is a B♯, a quarter of a fret above C.

::figure walk preset=two-ds
  > Chapter 6's two Ds, over a home of C. One is two steps right. The other is two steps left and one step up. They carry the same name and sit a fifth of a fret apart. Click each to hear it, then both.

Twelve equal frets are the decision to treat certain near-misses as hits. Which ones, and what that does to the grid, is the map.

:::intermediate The commas, named and sized | By how much do twelve pure 5ths overshoot seven octaves?

By 23.5¢, the **Pythagorean comma**. Each comma is a walk on the grid that nearly comes home.

| The walk | Against | Ratio | Size | Name |
|---|---|---|---|---|
| twelve 5ths | seven octaves | 531441/524288 | 23.5¢ over | Pythagorean comma |
| four 5ths | a major 3rd and two octaves | 81/80 | 21.5¢ over | syntonic comma |
| three major 3rds | one octave | 125/128 | 41.1¢ short | lesser **diesis** |
| four minor 3rds | one octave | 648/625 | 62.6¢ over | greater diesis |

On the frets, every one of these walks lands exactly. Each fretted 5th is narrower than pure by 23.5 ÷ 12, about 2¢, and that is what closes the first walk.

:::

:::advanced The closest misses | Is there a walk that lands within two cents of home?

Yes: eight 5ths and one major 3rd. The ratio is 3⁸ × 5 against 2¹⁵, 32805/32768, which is 1.95¢ over. It is called the **schisma**.

What each miss sounds like, with home on the A of 220 Hz:

| The walk | Arrives at | Against | Beats a second |
|---|---|---|---|
| twelve 5ths | 223.0 Hz | home, 220 Hz | 3.0 |
| three major 3rds | 429.7 Hz | home's octave, 440 Hz | 10.3 |

And on your guitar, tuned by chimes (Try it): the high E string comes out at 329.63 × 80/81 = 325.56 Hz, against the low E string's harmonic 4 at 329.63 Hz. That is 4.1 beats a second.

:::

## Worked example

Twelve 5ths against seven octaves.

1. Twelve steps right multiply the pitch by 3, twelve times: 531,441.
2. To fold that back down next to home you halve it. Nineteen halvings come closest: 2 multiplied by itself nineteen times is 524,288.
3. 531,441 is odd. 524,288 is even. They differ by a little over 1 percent.
4. In pitch, that is about a quarter of a fret, and no further halving or doubling will ever make it nothing.

## What this changes

This is the one idea that joins tuning, the frets and the map. And it is a fact about odd and even numbers that a guitarist can hear.

::show map key=C chord=C
  > Opens the map: the same grid of 5ths and major 3rds, with a window drawn around the key of C.

## Next: the map is a window

An endless grid will not fit on a screen, and your neck has only twelve notes. So what exactly is the app showing you?

## Try it

- **Ear** Play "Hear twelve pure 5ths arrive, beside home". Is the arrival above home or below it? (Above.)
- **Neck** Tune the old way, by chimes only, from a low E string you trust. For each pair of neighboring strings, sound the lower string's chime over the 5th fret against the upper string's over the 7th, and turn the upper peg until the beat stops; from G to B, use the G string's chime just short of the 4th fret against the B string's over the 5th. Every neighboring pair is now pure. Play the two E strings together. (The high one is flat, by a fifth of a fret: the comma was hiding between your outer strings. Retune with your tuner.)
- **Neck** Before you play the two E strings together, predict the beat. (About four a second.) *(Advanced)*
- **Figure** In the walk figure, hunt for a point within two cents of home. (Eight steps right and one step up.) *(Advanced)*

## In short

{worked out} A point of the grid is some 3s and 5s multiplied together, and an octave of home is 2s multiplied together, so no walk ever lands. The near-misses are the commas: twelve pure 5ths miss by about a quarter of a fret, three pure major 3rds by nearly half a fret.

{practice} *Comma* is the standard word. Tuning by chimes leaves a comma between the outer strings; a tuner sets every string to the frets.
