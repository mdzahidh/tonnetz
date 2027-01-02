---
id: ch08
title: The map is a window
part: "I · Why notes agree"
order: 8
question: So what am I looking at when I open this app?
summary: The map is the grid of pure 5ths and major 3rds; a triangle is a chord (point up major, point down minor). The screen is a window on the endless grid, and the twelve frets fold it, so some notes and chords appear twice. Each fret of your guitar is a strip of it. The map draws the pure ties and counts by the frets.
needs: [ch03, ch05, ch06, ch07]
after:
  - read a note, an edge and a triangle on the map
  - find a faded chord's twin, and say why there are two
  - say what the map draws (the pure grid) and what it counts by (the frets)
  - name a fret's notes as a row of 5ths, and say what changes between the G and B strings
  - say which inversion a triangle of the map is on three neighboring strings
terms: [tonnetz, edge, triangle, twin, syntonic-comma, lesser-diesis, torus]
next: ch09
absorbs: [readingMap@grid]
---

## Reading the map {#grid}

Play an open C chord, then open the map in the key of C. Your chord is the triangle with the red star.

**A circle is a note.** One step to the right is a 5th up, C to G. One step up the slant is a major 3rd, C to E. One step down the slant is a minor 3rd, C to E♭. The line between two neighbors is called an **edge**.

::figure map-piece key=C notes=C,G,E
  > A small piece of the map around C. The level edge runs from C to G, a 5th. The slanted edge runs from C to E, a major 3rd. Click a note to hear it.

**A triangle is a chord:** the three notes at its corners. Pointing up, ▲, it is major. Pointing down, ▼, it is minor. Two triangles that share an edge share two notes, so from one to the other only one note moves. From C to A minor it is G, which goes up to A.

::figure map-piece key=C chords=C,Am
  > Two triangles. C major points up: C, E, G. A minor points down: A, C, E. They share the edge from C to E, so they share those two notes. Click a triangle to hear its chord.

**The star is home.** The home note has one on its circle, and the home chord one in its triangle. The triangles around it with a Roman numeral are the chords of your key.

That is all you need to use the map. The rest of this chapter is why it looks as it does.

It is the grid of [[ch05]] and [[ch07]]. A level line joins a note to its harmonic 3, and a line up the slant joins it to its harmonic 5: its two nearest relatives. The third line joins those two relatives to each other and closes the triangle. So ▲ is a root with its harmonics 3 and 5, the major chord of [[ch03]].

Such a net of notes is called a **Tonnetz**, German for "tone network".

:::intermediate The edges | Why is the minor-3rd edge drawn dotted?

Read left to right, every edge goes up in pitch.

| Edge | Interval | Ratio | Over C | The tie |
|---|---|---|---|---|
| one step right | perfect 5th | 3/2 | C → G | G is harmonic 3 of C |
| one step up the slant | major 3rd | 5/4 | C → E | E is harmonic 5 of C |
| the dotted slant down | minor 3rd | 6/5 | C → E♭ | siblings |

The dotted edge is not a third kind of step. It is a 5th up and a major 3rd back: 6/5 = 3/2 ÷ 5/4. And neither of its notes is a harmonic of the other: they are siblings ([[ch05]]). So the map draws it dotted.

Read right to left, each edge is its inversion: a 4th, a minor 6th, a major 6th.

:::

## A window on an endless sheet

Play the D on your B string's 3rd fret, then look for D on the map in the key of C. It is there more than once. One note under your finger, several points on the map: what is the map a picture of, that it needs them?

The pure grid never ends and never repeats ([[ch07]]). It will not fit on a screen.

So the screen is a window onto it, centered on your key. Change the key and the window slides; the sheet underneath stays the same.

::figure window
  > The endless grid, with the app's window as a frame. Drag the frame to another key: it is the same shape everywhere. Then flip the switch from "pure pitches" to "frets" and watch which points turn out to be the same note.

## Twelve frets fold the sheet {#fold}

Your guitar has only twelve notes. So on the frets, the endless sheet folds up.

Go four 5ths to the right and one major 3rd down, and you are back on the note you started from, two octaves up. Go three major 3rds up, and you are on it again.

That is why notes and chords appear on the map more than once. The app draws the sheet twelve 5ths across and three major 3rds up. After twelve 5ths the row begins again, and after three major 3rds so does the column. Drag the map and it comes round for ever. Every note is on it three times, and two copies of one note are **twins**. The key's own part is drawn clearly and the rest is faint.

::listen twins "Hear a pair of twins, pure and on the frets"
  > The two Ds of the key of C, as the pure grid has them: one after the other, then together, a fifth of a fret apart. Then the same two points on the frets: one note.

On the pure grid, neighboring twins are a syntonic comma apart ([[ch07]]). Under your fingers they are one place.

::figure torus-3d
  > The app's map, twelve 5ths across and three major 3rds up. Press "Roll it up", or move the slider: its top row meets its bottom row in front of you and it is a tube, then the tube's two ends meet. The green lines are the edges that meet. Drag to turn it, and click a note to light its three copies. "5ths" and the two 3rds bring out one family of lines. On the ring no line is true to length any more, which is why the app draws the map flat.

A surface like this, a ring with a hole, is called a **torus**. It has no edge and no corner: whichever way you walk, you come back. Every chord and every chord change your fretboard can play is somewhere on it.

:::math The fold, the twelve points and the drift | Why do exactly twelve points survive the fold?

The point (a, b) is 3ᵃ·5ᵇ times home. On the frets a 5th is 7 half steps and a major 3rd is 4, so the point is 7a + 4b half steps above home, counted modulo 12.

Two walks return to the same fret:

- (4, −1): 28 − 4 = 24 half steps, two octaves. Pure, it is the **syntonic comma**, 21.5¢.
- (0, 3): 12 half steps, one octave. Pure, it is the **lesser diesis**, 41.1¢.

Glue the sheet along both and it closes into a **torus**, a ring with a hole. The number of points left is the determinant |4 × 3 − (−1) × 0| = 12: one for each note.

**Drift.** The fret is 1.955¢ flat of a pure 5th and 13.686¢ sharp of a pure major 3rd. So at the point (a, b) the pure pitch lies above its fret by

1.955·a − 13.686·b cents,

and below it where that is negative. Check: (4, −1) → 7.82 + 13.69 = 21.51, so the fret is 21.5¢ flat. (0, 3) → −41.06: the fret is 41.1¢ sharp. (12, 0) → 23.46: the fret is 23.5¢ flat.

**The drawing is the app's own.** Each edge is as long as the app's tonal distance for its interval, log₂ of the odd limit ([[ch05]]): 1.585 for the 5th, 2.322 for both 3rds. That sets the angle between the two directions at 70.04°, from cos θ = log₂3 / (2·log₂5). It is a model, not something the ear has been measured to do, and other Tonnetz drawings use other angles.

:::

## Your fretboard, one fret at a time {#neck}

Name your open strings from the G string down: G, D, A, E. On the map that is a walk to the right, a 5th each time. (On the strings each one sounds a 4th lower: the same notes, an octave down.) One step more is B, and the top two strings are E and B. So the six open strings are five neighbors in one row of 5ths, G D A E B, with the E used twice.

Every fret is such a strip. The 1st fret is the one a half step up, A♭ E♭ B♭ F C, and on the map it lies one row down. Three frets up you are back on the row you began on, three 5ths to the left.

There is one kink. Down the strings every step is a 5th on the map, E to B and then G to D to A to E, but from B to G it is not: those two strings are a major 3rd apart, where all the others are a 4th. That is where the strip is cut.

## The map, taped onto the neck {#tape}

**Without the kink, the neck is one long strip of the map.** Imagine for a moment every string a 4th from the next. The top two would be C and F. Now go down across the 5th fret from the top string: B♭ F C G D A. That A on the low string is also the note the top string has one fret back, so the walk goes on there: A E B F♯ C♯ G♯. Fret by fret it never breaks. So you could tear the map's band of triangles out along one row of 5ths, like clear tape, and tape it on: across one fret, torn off at the low string, and on from the top string one fret back.

::figure tape-on-neck
  > A maple neck and the map, in space: drag to turn them, zoom with a pinch or the buttons. Press "Tape it on", or "Next strip" for one fret at a time. First the map turns over, as a page does: its 5ths now run to the left, and major still points up. Then a band of it peels out like tape, runs straight up to the neck, and is drawn across the 5th fret, from the top string down. At the low string it rips, and from that same note it goes on, across the next fret back. While they go on, every string is a 4th from the next. When the neck is taped, the map turns back, as the app draws it. Two triangles are lit, A and F♯m, and the top two strings are tuned down to B and the high E: watch both fall flat. Last, on the lower strings, where a triangle keeps its shape, four chords of C go by, down a 5th, up a 4th, down a 5th: Am Dm G C. After that, pick any chord, or click a triangle of the map, to see and hear it.

On your guitar the top two strings are a half step lower than that, B and E. So their notes lie one fret higher up the neck, and now each fret ends on the note it began with: the low string and the top string have the same note. The triangles that cross from the G string to the B pay for it. Some bend, and some fall flat into a line: the open D, G and B strings are a G chord, and the open G, B and E strings are an E minor.

**Why is there a major 3rd among the 4ths?** Count it out. A 4th is 5 half steps. Five of them make 25, two octaves and a half step, and your outer strings would be E and F. Make one of the five a major 3rd, 4 half steps, and the sum is 24: exactly two octaves. So both outer strings are E, and at every fret the two have the same note.

That is what a full barre chord stands on. Lay one finger across the 1st fret, add the shape of an open E chord above it, and you have F: frets 1 3 3 2 1 1 from the low string up, the notes F C F A C F. The finger alone holds three of them, on strings 6, 2 and 1. With 4ths throughout, the top C and F would each lie one fret further back, behind the finger, where they cannot sound: the finger already stops those strings. What the finger would hold instead is F on string 6 and F♯ on string 1, a half step apart but for the octaves, and no major or minor chord has both.

{practice} So the tuning is a trade. You get full six-string chords that slide up the neck under one finger, and you pay with the kink: a shape changes by a fret where it crosses from the G string to the B. Some players make the other trade and tune in 4ths throughout, so that a shape is the same on every set of strings.

The strips fit edge to edge on the frets only. Each note on a strip's upper edge is a major 3rd above one on its lower edge, and it lands on a note of the next strip that is four 5ths further along from there. Those two are twins again: one note on the frets, a syntonic comma apart on the pure grid.

**A chord is two neighbors from one strip and one note from the strip beside it.** Take C. C and G are a 5th apart, so they lie on one fret: the 3rd, on the A string and the low E. E is a major 3rd up from C, and it is on the next higher string, one fret back. That is a C chord on your three lowest strings: 3rd fret, 3rd fret, 2nd fret. Slide it along the strings, or across them, and it keeps its shape, until it crosses from the G string to the B: there it changes by a fret.

**Point up is a second inversion, point down a first.** From one string to the next higher one, a triangle has only two steps: on the same fret, a 4th, and one fret back, a major 3rd. Major is the 4th and then the major 3rd: 5 1 3, low to high, as in G C E. That is the second inversion ([[ch03]]). Minor is the major 3rd and then the 4th: ♭3 5 1, as in C E A for A minor. That is the first inversion. Where a shape crosses from the G string to the B it bends or goes flat, and the order of its notes stays. A chord's other close forms have a minor 3rd between two of their strings. There the neck gives you a twin of the triangle's note, and not the one next to it on the map.

:::math From the map to the neck | Is every spot on the neck exactly one point of the map?

Number the strings upward from the low E, and take the strings a 4th (5 half steps) apart. The point (a, b), a 5ths and b major 3rds from a note, lies b − a strings higher and b frets lower. Check it in half steps: 5·(b − a) − b = 4b − 5a, and −5 and 7 are the same note, so that is 7a + 4b.

From strings and frets you can go back: b is the frets down, and a is b less the strings up. Whole numbers give whole numbers both ways. So on a neck tuned all in 4ths, every spot is one point and no two spots share one. On yours the top two strings sit one fret further along, and it is still so.

Lay the strips side by side and you have a piece of the map again, leaned, and turned over: going up the neck you go down the rows. On a left-handed neck, its nut at the right, it is not turned over.

:::

## Three moves on the neck {#moves}

A step on the map is a move of your hand. Go from one string to the next higher one:

- **Up a 4th:** the same fret. On the map, one step to the left.
- **Up a major 3rd:** one fret back. On the map, one step up the slant.
- **Up a 5th:** two frets on. On the map, one step to the right.

From the G string to the B, go one fret further, whichever move it is.

::figure neck-moves
  > The same neck, with the map still on it. Press "Play", or take one step at a time. An arrow goes up the strings by 4ths, one by major 3rds and one by 5ths, on the neck and on the map, and you hear each note as it comes. Then strings 1 and 2 are tuned to E and B, and the three go once more: the same notes, now one fret further between strings 3 and 2.

## The agreement the map keeps

So the map does two things at once, on purpose.

It *draws* the pure grid, so you can see why chords are related: who is whose harmonic, and who shares a parent. It *names and counts* everything by the frets, so what you see is what you play: a note counts once, however many times the window draws it ([[brB]]).

{practice} That agreement is this app's choice, and so is the exact shape of the drawing.

Every later chapter is read off this picture. A key will be a patch of it, and a chord change a step on it.

## Next: three chords make a key

You have notes, intervals, chords, frets and a map. Now put a song on it. Why do so many songs get by on three chords?

## Try it

- **Map** Find two triangles that share an edge, and name the two notes they share.
- **Map** Work out how far the point four 5ths right and one 3rd down has drifted from its fret. (It is 21.5¢ above it: the fret is 21.5¢ flat.) *(Advanced)*
- **Neck** Play the corners of A's triangle as chimes on your A string: over the 12th fret, over the 7th, and just short of the 4th.
- **Map** Find a faded chord at the edge of the map, click it, and follow the arrow to its twin.
  ::show map key=C chord=C
    > Opens the map in the key of C with the C chord picked.

## In short

{worked out} The map is the endless grid of pure 5ths and major 3rds, seen through a window; on the frets two walks return to the start, which folds the grid onto twelve notes and draws some notes twice, as twins. Each fret is five neighbors in one of its rows of 5ths, laid across the strings in two pieces, cut between the G and B strings.

{practice} Drawing the pure grid while naming and counting by the frets is the app's choice, and so are the lengths and the angle of the drawing.

<!-- sources (checked 2026-12-15):
- Euler, Tentamen novae theoriae musicae, 1739: https://en.wikipedia.org/wiki/Tonnetz ("The Tonnetz originally appeared in Leonhard Euler's 1739 Tentamen novae theoriae musicae"; "disseminated in an 1866 treatise of Arthur von Oettingen"; Oettingen and Riemann explored it). The chapter does not say who first used the word.
-->
