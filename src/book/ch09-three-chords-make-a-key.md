---
id: ch09
title: Three chords make a key
part: "II · A key"
order: 9
question: Why do so many songs get by on three chords, and why those three?
summary: A key is three major chords on roots a 5th apart (in C: F, C and G). Their nine notes are seven different ones, the major scale, and every note of the scale is in at least one of the three chords. The chords are numbered by the scale note they stand on: I, IV and V.
needs: [ch03, ch08]
after:
  - build any major key from three chords, and pick its scale out of them
  - say which of the three is the middle one, and find it on the map
  - read and write I, IV and V in any key
terms: [key, major-scale, whole-step, half-step, roman-numeral, tonic, subdominant, dominant, pythagorean-tuning]
next: ch10
absorbs: [keyBasics@three-chords, keyFundamentals@three-roots, keyTriads@three-triads, scaleBuilt@count-the-notes, keyScale@whole-and-half]
---

## Three chords, a thousand songs {#three-chords}

Play C, F, G, C, four slow strums each. Countless folk songs, hymns and early rock and roll songs get by on those three chords and never need a fourth.

Why those three, and why are three enough? It is not laziness. Those three chords hold every note of the key. This chapter builds them, and the scale falls out on the way.

## A root and its two nearest relatives {#three-roots}

Start from one note and call it home. Take C.

[[ch05]] found a note's nearest relative: its 5, which is its harmonic 3. C has one above it, G. And C is itself the 5 of another note, F.

So there are three roots in a row, each one the harmonic 3 of the one before: F, C, G. On the map they sit side by side on one level line.

::figure key-build key=C
  > Press Next. First the three roots, F, C and G, in a row. Then each root's triangle. Then every corner lit: count the notes.

## Give each root its own chord {#three-triads}

Now give each root its own harmonics 3 and 5. That is the major chord of [[ch03]]: planks 4, 5 and 6, the chord that fuses into one note.

F takes A and C. C takes E and G. G takes B and D. Three chords, F A C, C E G and G B D, and each one fuses. On the map they are three triangles in a row, as in [[tour]].

## Count the notes {#count-the-notes}

Three chords of three notes make nine. But C is in two of the chords, and so is G.

The 3s bring three new notes: A, E and B. The 5s bring C and G, which were roots already, and one new note, D.

So there are seven different notes. Put them in order from C:

**C D E F G A B**

That is the **major scale**, and the seven notes are the **key** of C major. Nobody decreed it. It is what three neighboring chords contain.

::listen three-chords "Hear F, C and G, then the scale picked out of them"
  > The three chords, strummed: F, C, G, C. Then their notes one at a time, in order from C up to the next C: the major scale.

:::advanced Which came first | Did the scale come from the three chords, or the chords from the scale?

The seven notes are much older than chords. A far older way to reach them is a chain of pure 5ths, F C G D A E B, with no 3rds in the reckoning at all: **Pythagorean tuning**.

Reading the same seven notes as three major chords came later, with the theory of harmony. On the frets the two readings give the same seven notes. Pure, they differ in three of them. The chain of 5ths puts A, E and B at 27/16, 81/64 and 243/128, each one a syntonic comma (81/80, 21.5¢) above the 5/3, 5/4 and 15/8 that the three chords give.

So "the scale is three chords" is a way of reading the scale, the one that explains its harmony. It is not a claim about who thought of what first.

:::

## Whole steps and half steps {#whole-and-half}

Play the seven notes up one string and look at the frets between them.

::figure scale-string key=C string=B
  > The C major scale along the B string: frets 1, 3, 5, 6, 8, 10, 12, and C again at 13. Five of the steps are two frets wide. Two are one fret wide: E to F, and B to C.

One fret is a **half step** ([[ch04]]). Two frets are a **whole step**. Every major scale has the same pattern: whole, whole, half, whole, whole, whole, half.

Look at where the two half steps are. E is the 3 of the C chord, and F is the next root to the left. B is the 3 of the G chord, and C is the next root to its left. Each half step is the gap from one chord's 3 up to its neighbor's root.

:::intermediate W W H W W W H | Where do the major scale's two half steps come from?

Take the three chords pure, with C = 1. The roots are 2/3, 1 and 3/2 (F is brought up an octave to 4/3). Each 3 is 5/4 above its root.

- E to F: 4/3 ÷ 5/4 = **16/15**, 111.7¢.
- B to C: 2 ÷ 15/8 = **16/15**, 111.7¢.

In both, the step runs from a chord's 3 to a root a 4th above that chord's root: 4/3 ÷ 5/4. That is the same 16/15 [[ch05]] gave for the pure half step. On the frets both are exactly 100¢.

:::

:::advanced Two sizes of whole step | Are the whole steps of a pure major scale all one size?

They are not. Take each chord 4 : 5 : 6 on its root (roots 2/3, 1 and 3/2) and bring every note into the octave above C = 1:

| Note | C | D | E | F | G | A | B | C |
|---|---|---|---|---|---|---|---|---|
| Ratio | 1 | 9/8 | 5/4 | 4/3 | 3/2 | 5/3 | 15/8 | 2 |
| Cents | 0 | 203.9 | 386.3 | 498.0 | 702.0 | 884.4 | 1088.3 | 1200 |
| The fret is | exact | 3.9¢ flat | 13.7¢ sharp | 2.0¢ sharp | 2.0¢ flat | 15.6¢ sharp | 11.7¢ sharp | exact |
| Step up to the next | 9/8 | 10/9 | 16/15 | 9/8 | 10/9 | 9/8 | 16/15 | |

Three whole steps are 9/8 (203.9¢) and two are 10/9 (182.4¢). They differ by 81/80, the syntonic comma of [[ch06]], 21.5¢. The frets make all five 200¢, and the seven steps multiply to the octave: (9/8)³ × (10/9)² × (16/15)² = 2.

Against the frets, the 3, 6 and 7 move the most. They are the three chords' 3s.

On the map the D is the point (2, 0), two 5ths to the right of C. [[ch10]] needs another one.

:::

## Every note has a chord

Now the answer to the question. Look at which chords each note of the scale belongs to.

| Note | C | D | E | F | G | A | B |
|---|---|---|---|---|---|---|---|
| In the chord | C, F | G | C | F | C, G | F | G |

Every note of the key is in at least one of the three chords. So whatever note a tune in this key lands on, one of the three chords already contains it. That is why three are enough.

## The middle one

Of the three roots, only C has a relative on each side: its own 5 above it (G), and the note it is the 5 of below it (F). F has no neighbor to its left in the set, and G has none to its right.

So C is the middle of the key, and the key takes its name.

{practice} Being in the middle is geometry. What makes a chord *sound* like home in a song is where the music comes to rest, and [[ch11]] is about that.

## Numbering the chords: I, IV, V

Musicians number a key's chords by the scale note each one stands on, and they write the number as a **Roman numeral**.

C is note 1 of its scale, F is note 4 and G is note 5. So the three chords are **I**, **IV** and **V**: read them "one", "four" and "five". A capital numeral means a major chord.

The numerals say what the letters cannot: the job is the same in every key. "One, four, five" in C is C, F and G. In G it is G, C and D, built the same way: G B D, C E G and D F♯ A. In A it is A, D and E. The map marks every chord of the key with its numeral.

:::intermediate Why numerals | Why number a key's chords instead of naming them?

A song written in numerals is the same song in every key. I–IV–V–I is C–F–G–C in C and A–D–E–A in A; a singer who needs it lower loses nothing but the letters.

The three chords also have names, which are the names of the scale notes they stand on: I is the **tonic**, V the **dominant**, and IV the **subdominant**, "the dominant below": the 5th under the tonic, as the dominant is the 5th over it. Together the three are the key's **primary triads**.

Roman numerals for chords go back to the late 18th century. Gottfried Weber's textbook of 1817–21 is usually credited with spreading them, and with writing major chords large and minor chords small.

:::

## Worked example

The key of C, from nothing but three chords.

1. Home is C. Its 5 is G. The note it is the 5 of is F. Roots: F, C, G.
2. Each root with its 3 and 5: F A C, C E G, G B D.
3. Strike out the repeats (one C, one G). Seven notes are left.
4. In order from home: C D E F G A B.
5. Number the chords by their roots' places: C is I, F is IV, G is V.

::figure chord-grids chords=F,C,G
  > F, C and G as the chord shapes the app uses, with each string's note named under it. Between them the three grids name seven different notes.

## What this changes

A scale stops being a row of dots to memorize. It is three chords, laid out in order. And three chords stop being a beginner's limit: they are the whole key, with nothing left over.

::show map key=C chord=C
  > Opens the map in the key of C. Find the three triangles that point up along the key's row, and read their numerals: IV, I, V.

## Next: the chords between

Between the three triangles that point up, the map has triangles that point down, and they use the same seven notes. What are those?

## Try it

- **Neck** Hold each chord and pick its strings one at a time, saying the notes: C E G, then F A C, then G B D. You have just said the whole scale.
- **Neck** Do the same in G: the chords C, G and D give G A B C D E F♯. *(Intermediate)*
- **Neck** Play the scale up the B string: frets 1, 3, 5, 6, 8, 10, 12, 13. Listen for the two short steps.
- **Ear** Play C, F, G and stop on the G. Then play C, F, G, C. Which ending sounds finished?
- **Ear** Play "Hear F, C and G, then the scale picked out of them" and stop it on the B. Sing the note that has to come next.
- **Ear** Play any three-chord song you know, and say "one", "four" or "five" at each change.
- **Figure** In the stepped figure, stop at the triangles and say the seven notes before you press Next.
- **Map** Find the three up-pointing triangles of the key on screen, and name the note each pair shares.
- **Map** Move the key one step to the right, from C to G. Which one note changes? (F becomes F♯.) *(Intermediate)*
- **Map** Work out by which note the pure key of C and the pure key of G differ, besides F♯. (The A: G's own A is a pure 5th above D, a comma above C's.) *(Advanced)*
  ::show map key=G chord=G
    > Opens the map in the key of G, one step to the right of C.

## In short

{worked out} Three roots a 5th apart, each with its harmonics 3 and 5, give seven different notes, the major scale, and every one of them is in at least one of the three chords.

{hearing research} Each of the three chords is planks 4, 5 and 6 of its own root, so each one fuses ([[ch03]]).

{practice} Roman numerals, capital for major, are a convention; which chord a song treats as home is the song's to decide.

<!-- sources (checked 2026-12-15):
- Roman numerals: https://en.wikipedia.org/wiki/Roman_numeral_analysis ("The earliest usage of Roman numerals may be found in the first volume of Johann Kirnberger's Die Kunst des reinen Satzes in 1774"; Vogler 1778; "Gottfried Weber's Versuch einer geordneten Theorie der Tonsetzkunst (1817–21) is often credited with popularizing the method"; he "introduced the usage of large capital numerals for major chords, small capitals for minor"). The chapter says "late 18th century" and "usually credited", and names no first user.
-->
<!-- checked 2026-12-15 (review RR3C): "Which came first" names no person and no date. The outline's "Rameau and after" for reading the scale as three chords, and any date for Pythagorean tuning's use in practice, were not opened in a source and are not printed. -->
<!-- checked 2026-12-15 (review RR3C): "subdominant" explained as "the dominant below" (the 5th under the tonic) is the reading most textbooks give and the one Rameau's sous-dominante is usually said to carry; no source was opened for the word's history, and the chapter gives no name or date for it. -->
