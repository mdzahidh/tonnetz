---
id: ch06
title: The bargain in every fret
part: "I · Why notes agree"
order: 6
question: If pure intervals are the ones that agree, why isn't my guitar built to play them?
summary: Pure tuning does not close, even inside one key (its 2 has to be two pitches a comma apart, and a loop of pure chords drifts), and a fret is one wire across six strings. Twelve equal half steps fix both, at a small, known price on each interval.
needs: [ch02, ch03, ch05]
after:
  - say why no fretted guitar plays pure chords in every key, and that this is a design and not a fault
  - say what each interval pays for it
  - hear the price on your own G string
terms: [just-intonation, equal-temperament, comma, syntonic-comma, temperament]
next: ch07
absorbs: [tuning@just-and-equal]
---

## Why not build it pure?

Play an open E chord and lower the G string a touch, until the chord goes still. You have lowered its 3, the G♯, until it sits an octave under the low E string's own harmonic 5. Now, without retuning, play an open C chord. The same open G is this chord's 5, and it has gone sour.

No setting of that string is right for both chords. So why not move the frets, and build a guitar that plays everything pure?

Try to build it. It fails, for two reasons, and the way it fails is the most useful thing in this part of the book.

## The loop that sinks

Take four chords everyone knows: C, A minor, D minor and G, then back to C. From here on a letter alone means a major chord, and a small m means minor: Am, Dm.

Tune every chord pure. And when two chords share a note, keep that note exactly where it is, as a choir would.

::figure comma-loop
  > C, Am, Dm, G and back to C, each chord tuned pure, each shared note held. A needle shows where home is. Press play and watch it after each lap. Then switch to "on the frets" and run it again.

You come home lower than you left. Play the loop again and you are lower still. After five laps, home has sunk by more than a whole fret.

::listen home-after-five "Hear home before the loop and after five laps"
  > The first C, then the C you arrive at after five pure laps, then the two together. On the frets the two would be one note.

Nothing was played wrong. Every chord was perfect. The loop itself does not close.

## One note that has to be two

The culprit is a single note: the D. The G chord wants its D a pure 5th above G; the D minor chord wants its D a pure 5th below A. Those are two different pitches, about a fifth of a fret apart, and one fret cannot be both ([[ch10]] follows them through the key).

So even the seven pure notes of one key hide a sour 5th, from D up to A, a fifth of a fret narrow.

::listen sour-fifth "Hear a pure 5th, then the pure scale's D to A"
  > D with a pure 5th above it: still. Then D with the A that the pure scale of C really has: the same wobble you learned to count in Chapter 2, about five times a second.

:::intermediate The comma, named | How big is the gap between the two Ds?

Over a C of 1, G is 3/2 and A is 5/3. The D a pure 5th above G is 3/2 × 3/2 = 9/4: an octave down, 9/8 (203.9¢). The D a pure 5th below A is 5/3 ÷ 3/2 = 10/9 (182.4¢).

Their ratio is 9/8 ÷ 10/9 = **81/80**, which is 21.5¢. This small interval is the **syntonic comma**. A **comma** is the gap between two pure routes to what should be the same note.

So a fret is not one fixed ratio: the 2's fret stands for both Ds, and the map has two places for it ([[ch08]]). Whichever D you choose, one of the two chords pays the whole 21.5¢ ([[ch10]]).

:::

:::advanced The loop, step by step | After one lap with every chord pure, how far has home moved?

In ratios from the first C = 1:

| Chord | Held from before | New notes | |
|---|---|---|---|
| C | | C 1, E 5/4, G 3/2 | |
| Am | C, E | A 5/3 | a pure 5th below E |
| Dm | A | D 10/9, F 4/3 | D a pure 5th below A |
| G | D | G 40/27, B 50/27 | G a pure 5th below D |
| C | G | C 80/81 | C a pure 5th below G |

Home returns at 80/81: one syntonic comma, 21.5¢, low. Five laps make 107.5¢.

The mathematician Giovanni Battista Benedetti showed this kind of drift, a comma at each repeat of a short passage, in letters to the composer Cipriano de Rore written about 1563 and printed in 1585. Today it is often called a comma pump.

:::

:::advanced The sour 5th in the pure scale | Are all six perfect 5ths of a pure major scale pure?

Five are. The pure major scale over C is 1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8. F–C, C–G, G–D, A–E and E–B are all 3/2, 702.0¢. D–A is 5/3 ÷ 9/8 = 40/27, 680.4¢.

D–A is narrower than 3/2 by 81/80, the same 21.5¢: the loop's fault, seen standing still. On the D of the open 4th string, 146.83 Hz, it beats 5.4 times a second: 3 × 146.83 = 440.49 against 2 × 217.53 = 435.06.

The seventh 5th of the scale, B–F, is the key's tritone.

:::

## One wire, six strings

A guitar has a second problem, which a piano does not. A fret is one straight wire across all six strings.

Look at the 1st fret. On the G string it gives G♯, the 3 of your E chord, which would like to be a little low. On the B string it gives C, the 5 of an F chord, which would like to be a hair high. One straight wire cannot lean both ways.

## The bargain

The way out is a bargain. Make all twelve half steps exactly the same size.

Now nothing drifts. Every shape works at every fret, and every key is as good as every other. The standard name is **12-tone equal temperament**, 12-TET for short.

Here is what it costs.

::figure price-list
  > Each interval as two marks on one scale: where the pure interval is, and where the fret is. The octave costs nothing. The 5th and the 4th are off by a whisker. The 3rds and 6ths are off by about a seventh of a fret.

The octave is exact, and the 5th and the 4th miss by a fiftieth of a fret. The 3rds and 6ths pay the bill. The major 3rd's fret is about a seventh of a fret sharp of pure (14 cents; a cent is a hundredth of a fret), and the others are off by about as much.

So nobody plays out of tune by fretting cleanly. The small shimmer in a major chord is the instrument working as designed.

:::intermediate Just intonation and equal temperament {#just-and-equal} | What does each interval pay for twelve equal frets?

Tuning by pure ratios is **just intonation**: its intervals do not beat. Tuning that adjusts them to make a system close is a **temperament**; in 12-TET every half step is 2^(1/12), exactly 100¢.

| Interval | Pure | On the frets | The fret is |
|---|---|---|---|
| octave | 1200.0 | 1200 | exact |
| 5th | 702.0 | 700 | 2.0¢ flat |
| 4th | 498.0 | 500 | 2.0¢ sharp |
| major 3rd | 386.3 | 400 | 13.7¢ sharp |
| minor 3rd | 315.6 | 300 | 15.6¢ flat |
| major 6th | 884.4 | 900 | 15.6¢ sharp |
| minor 6th | 813.7 | 800 | 13.7¢ flat |
| harmonic 7 (7/4) | 968.8 | 1000 | 31.2¢ sharp |

**Your G string, in numbers.** Lower the open G by 13.7¢ and the E chord's 3rd is pure. The C chord's 5th, from C to that G, is then 1.955 + 13.686 = 15.6¢ narrow, and beats 3.5 times a second.

:::

:::math Tempering as shares of a comma | Why 2.0¢ on the 5th and 13.7¢ on the major 3rd, and not some other split?

Twelve pure 5ths overshoot seven octaves by the Pythagorean comma, 23.460¢ ([[ch07]]). Equal temperament closes the circle by narrowing every 5th by a twelfth of it: 23.460 ÷ 12 = 1.955¢.

A major 3rd is reached by four 5ths, less two octaves. Four pure 5ths overshoot a pure major 3rd by the syntonic comma, 21.506¢. Four tempered 5ths take back 4 × 1.955 = 7.820¢ of that, so the fretted major 3rd is wide by 21.506 − 7.820 = 13.686¢.

Every row of the price list but the last is a sum of those two numbers: the minor 3rd is a 5th less a major 3rd, so it is off by 1.955 + 13.686 = 15.641¢. Harmonic 7 is outside the scheme: 7 is another prime, and its 31.2¢ comes from neither comma.

Zhu Zaiyu described the twelve equal steps, calculated with the twelfth root of 2, in 1584; Simon Stevin worked it out independently in Europe.

:::

## Players put some back

{practice} The bargain is struck in the instrument, not in the player. Singers and players of unfretted instruments are free to shade a held chord toward pure intervals, and many aim to. Guitarists do it with a slide, with a bend, and with a little extra pressure on one note of a chord. A bend or extra pressure can only raise a note, so they help a note the frets leave low, such as a minor chord's ♭3; a major chord's 3 wants to come down, which takes a slide, or the string tuned a touch flat.

## Worked example

The loop, one chord at a time, following only what moves.

1. **C.** Tune C, E and G pure.
2. **Am.** Keep C and E. Put A a pure 5th below E.
3. **Dm.** Keep A. Put D a pure 5th below A. This D is a fifth of a fret lower than the D the G chord would choose.
4. **G.** Keep that D as the chord's 5. Then G itself must be a pure 5th below it: a fifth of a fret lower than the G you began with.
5. **C.** Home is a pure 5th below the new G. So home is a fifth of a fret low too.

## What this changes

Every guitarist has fought that G string. It is not your ear, and not your guitar: it is the bargain, and it explains why good players bend, shade and sweeten.

It also says what the app's two main pictures are to each other. The map draws the pure ties. The neck plays the bargain.

::show map key=C chord=G
  > Opens the map in the key of C with the G chord picked. Its D is the note this chapter was about.

## Next: follow the crack outward

You have found a crack inside a single key: one 5th that will not come out pure. Does it close up if you go further, or does it get worse?

## Try it

- **Ear** Run the loop pure, then on the frets. In which one does home sink? (Pure.)
- **Ear** Play "Hear a pure 5th, then the pure scale's D to A" with your eyes shut. Which one beats? (The second.) *(Intermediate)*
- **Neck** Do the G-string experiment of the opening. Then retune with your tuner, play the E chord again, and listen for the shimmer of its 3 that you had tuned away.
- **Neck** Check your tuning with the 5th-fret and 7th-fret chimes of neighboring strings. On a well-tuned guitar they swell slowly; they do not stand still. *(Intermediate)*
- **Neck** With a slide, or a bend from the fret below, find the pure major 3rd over an open string by ear: the place where the beat stops. *(Advanced)*
- **Figure** In the loop figure, run five laps pure and read the needle. (A little more than a whole fret low.)

## In short

{worked out} Pure tuning does not close: the loop of pure chords C, Am, Dm, G, with shared notes held, comes home about a fifth of a fret low. Twelve equal half steps close everything, at a fiftieth of a fret on 5ths and 4ths and about a seventh of a fret on 3rds and 6ths.

{practice} Twelve equal frets is the bargain guitars strike; sweetening intervals by ear, where the instrument allows it, is part of playing well.

<!-- sources (checked 2026-12-15):
- Benedetti: two letters to Cipriano de Rore (the first dated 1563), printed in Diversarum speculationum mathematicarum & physicorum liber (Turin, 1585), pp. 277-83; the second shows "that using Just ratios would cause the pitch to rise by a comma for each repetition of the two-measure pattern": Duffin, Music Theory Online 12.3 (2006), https://mtosmt.org/issues/mto.06.12.3/mto.06.12.3.duffin.html . ("Comma pump" is a modern term, and the text says so.)
- Zhu Zaiyu, 1584: https://en.wikipedia.org/wiki/Zhu_Zaiyu ("In 1584, Zhu innovatively described the equal temperament via accurate mathematical calculation"); the twelfth root of 2: https://en.wikipedia.org/wiki/12_equal_temperament
-->
<!-- verify: the date of Stevin's manuscript (Vande Spiegheling der singconst): sources give about 1585 and about 1605, so no date is printed. -->
<!-- verify: that lutes and viols were commonly fretted in or near equal temperament from the 16th century, before keyboards (the outline's history note): sources disagree on how general it was, so it is not printed. -->
<!-- verify: that singers and players of unfretted instruments are free to shade a held chord toward pure intervals, and that many aim to, is stated as practice; measurements are mixed, and none is cited or printed. -->
