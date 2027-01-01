---
id: ch02
title: When two notes agree
part: "I · Why notes agree"
order: 2
question: Why do some pairs of notes sound like one thing, and others fight?
summary: Two notes are two families of harmonics. Where harmonics coincide the pair is smooth; where they nearly coincide they beat, and fast beating is roughness. The simple ratios are the ones whose harmonics coincide.
needs: [ch01]
after:
  - say which harmonics of two notes meet, for any simple interval
  - hear a beat, count it, and tune two strings by making it stop
  - tell beating from roughness
terms: [beat, roughness, consonance, dissonance, ratio, critical-band]
next: ch03
absorbs: []
---

## Two crowds in the air

Play the A on your B string, at the 10th fret, together with the E above it: the top string at the 12th fret. The pair sits so easily that it sounds almost like one thing.

Now keep that A and play the top string at the 6th fret instead: B♭, a stretch from first finger to little finger. They fight. Why do some pairs agree, and others fight?

One fret is a **half step**; two frets are a whole step. And each note, [[ch01]] showed, is a crowd of harmonics. So two notes are two crowds in the air at once, and the answer has to be in how the crowds meet.

::figure two-notes upper=5th
  > Two rows of harmonics on one line of pitch: the A you just played below (440 swings a second), a second note above. Where a harmonic of one lands on a harmonic of the other, the pair lights up. Slide the upper note anywhere from the A to its octave and watch the rows lock and come apart. Press play to hear what you see.

## Where the harmonics land together

Set the figure to the 5th. The E swings three times for every two swings of the A, so E's harmonic 2 and A's harmonic 3 are the same pitch. So are E's 4 and A's 6, and so on all the way up: they agree over and over.

Slide down to the major 3rd, C♯. It agrees too, a little later: its harmonic 4 meets A's harmonic 5. The meetings come less often.

:::intermediate Which harmonic meets which | A 5th's harmonics first meet at 2 and 3. Where do a minor 3rd's?

Write an interval as a **ratio** of frequencies: a pure 5th is 3/2, read "three to two", because the upper note swings 3 times to the lower note's 2. For the ratio p/q in lowest terms, the upper note's harmonic q is the lower note's harmonic p, since q × (p/q) = p. They meet again at every multiple.

| Interval | Ratio | First meeting: upper, lower | Over A = 440 Hz |
|---|---|---|---|
| octave | 2/1 | 1, 2 | 880 Hz |
| 5th | 3/2 | 2, 3 | 1320 Hz |
| 4th | 4/3 | 3, 4 | 1760 Hz |
| major 3rd | 5/4 | 4, 5 | 2200 Hz |
| minor 3rd | 6/5 | 5, 6 | 2640 Hz |
| half step | 16/15 | 15, 16 | 7040 Hz |

The simpler the ratio, the sooner and the more often the two notes meet. The standard words are **consonance**, for intervals that sound smooth and at rest, and **dissonance**, for those that sound rough or restless.

{practice} Where the line falls is a matter of style, and it has moved. Harmony textbooks call the octave and the 5th perfect consonances, the 3rds and 6ths imperfect ones, and the 2nds, the 7ths and the tritone dissonances; a 4th is a dissonance when it stands above the bass. Acoustics ranks the roughness; a style decides what to do with it.

:::

## A near-miss beats

Now switch the figure to "On the frets". The E moves a hair off the pure 5th, to where your fret puts it, and the meeting places split in two: pairs of harmonics that almost agree.

Two pitches that almost agree **beat**: the sound swells and fades, slowly, like breathing. The closer the two pitches, the slower the swell, and when they agree exactly it stops.

::listen beat-slow "Hear a near-miss beat, then stop"
  > Two plain tones, 330 and 331 swings a second: one swell every second. Then 330 and 332: two a second. Then both at 330: still.

Two pitches beat as many times a second as their swings a second differ. So agreement is not a matter of taste: you can time it with a watch.

:::math Two sines as one beating tone | Why is the beat rate exactly the difference of the two frequencies?

Add two equal sines at f and f′:

cos(2πft) + cos(2πf′t) = 2·cos(π(f − f′)t) · cos(π(f + f′)t).

The right side is one tone at the mean frequency whose loudness follows the slow factor. Loudness peaks twice in each cycle of that factor, so the swell comes |f − f′| times a second. With unequal strengths the swell is shallower; its rate is the same.

Between two notes the beat belongs to a *pair of harmonics*: for a lower note f and an upper note near (p/q)·f, harmonic p of the lower and harmonic q of the upper beat |p·f − q·f_upper| times a second. On middle C, the fretted major 3rd's pair is 5 × 261.63 = 1308.15 Hz against 4 × 329.63 = 1318.52 Hz: 10.4 beats a second. The fretted 5th's is 3 × 261.63 = 784.89 Hz against 2 × 392.00 = 784.00 Hz: 0.9.

:::

Here is the comparison the whole book rests on.

::listen third-pure-fret "Hear a pure major 3rd, then the same 3rd on the frets"
  > Middle C with the E above it, twice. First the E is placed where its harmonic 4 meets C's harmonic 5 exactly: still. Then the E is where your fret puts it, a little higher: the same pair of harmonics now beats about ten times a second.

Neither is wrong. [[ch06]] is about why your frets sit where they do. For now, hear the difference and know where in the sound it lives.

## From a swell to a rub

Pull two pitches further apart and the swell quickens to a flutter, then to a buzz too fast to count. This is **roughness**. Keep going and it clears into two separate, smooth pitches.

::listen draw-apart "Hear two plain tones drawn slowly apart"
  > Two plain tones start on the same pitch and one rises: stillness, a swell, a flutter, a rub, and then two clean notes. The moving tone is drawn against the still one as it goes.

{hearing research} Roughness is a fact about ears, not about taste, and it is worst when two pitches are close together. High on the neck, "close" means about a half step. Lower down the rough zone is wider: on the bottom strings even a 3rd falls inside it.

:::advanced Roughness, measured | Is a half step rough because of its ratio, or because of how the ear is built?

Because of the ear. Hermann von Helmholtz put dissonance down to the roughness of beats in 1863. In 1965 Plomp and Levelt played pairs of plain tones to listeners: a pair was judged least consonant about a quarter of a **critical band** apart, and consonant once more than a whole band apart. The critical band is the range of frequencies the inner ear takes in together: roughly 100 Hz wide for tones below about 500 Hz, and wider above.

{worked out} A quarter of 100 Hz is 25 Hz. At the A of 440 Hz, 25 Hz is almost exactly a half step (26 Hz). At the open A string, 110 Hz, it is more than a minor 3rd. That is why F and A growl on the two lowest strings (22.7 Hz apart) and are sweet two octaves up (90.8 Hz apart, nearly a whole band).

{hearing research} Roughness is one part of what listeners call dissonance. How well the notes fit one series is another ([[ch03]]), and what the listener is used to is a third.

:::

## Smooth, and why

So here is the rule for two notes. They sound smooth when their harmonics either land together or keep well clear of each other. They sound rough when many harmonics nearly meet.

The simple intervals, the octave, the 5th and the major 3rd among them, are the ones whose harmonics land together. That is all "simple" means.

And away from the lowest notes, the half step is the roughest interval inside the octave. Slide the figure to the fret above the A: every harmonic of one note sits a half step from its partner in the other. Nothing meets, and everything is close.

:::intermediate Sharp and mild {#sharp-and-mild} | Do a half step and a whole step clash in the same way?

{practice} No. The composer Vincent Persichetti, in a harmony book of 1961, sorted most of the dissonances into two kinds by the character of their sound.

| Kind | Intervals | Above A |
|---|---|---|
| **sharp** | the half step and the major 7th | B♭ and G♯ |
| **mild** | the whole step and the minor 7th | B and G |

Each row is one pair of notes turned over ([[kb:intervalInversion|inversion of an interval]]). The tritone is in neither row: Persichetti calls it ambiguous.

{practice} Styles lean on the difference. A mild dissonance can sit in a chord for a whole bar: the G in A7 is a minor 7th above the root. A sharp one is the hardest clash two notes can make, and each style decides how long it may stay.

:::

:::advanced A model's scores | What does a computed model of roughness say about each interval?

Sum the roughness of every pair of harmonics in two string tones and you get one curve across the octave.

::figure roughness-curve
  > A model, computed: the roughness of two string tones on middle C, six harmonics each, as the upper note rises through an octave. The ridge is highest beside the unison, about a half step up. The dips are the simple ratios; short of the octave itself, the 5th is the deepest. Change the number of harmonics and watch the dips deepen, fill in or move.

How deep a dip is depends on the mix of harmonics. Where it is does not, so long as the two harmonics that meet there are both in the sound: a 5th needs the lower note's harmonic 3, a major 6th its harmonic 5. Just under the octave the curve rises again: a major 7th rubs only every second harmonic of the lower note, about two fifths of the half step's roughness.

{worked out} On middle C, on the frets, the model scores the half step 0.42, the whole step 0.32, the major 7th 0.16 and the minor 7th 0.12. Set beside Persichetti's sorting into sharp and mild dissonances, it agrees within the 2nds and within the 7ths, but not between them: the whole step comes out twice as rough as the major 7th.

{worked out} Down the neck the ridge widens. From about the D string's 1st fret up, the half step is the model's roughest interval; on the two lowest strings the whole step scores as high: 0.49 against the half step's 0.44 over the open A. These are this model's scores, not measurements, and they lean on how it weighs a strong harmonic against a weak one (by the weaker); weigh by the product, as other versions do, and the whole step leads by more.

{practice} Arrangers reach the same caution by ear: their "low interval limits" keep 2nds and 3rds out of the bottom of the range.

:::

Beats are how you tune: two strings agree when the beat between them stops. Roughness is why a half step stings. Every "rub" later in this book is this chapter again.

::show map key=C chord=C
  > Opens the map on a C chord. The level edge from C to G is a 5th, the interval you just heard go still. The slanted edge from C to E is a major 3rd.

## Next: many strings, one note

Not rubbing is half of what it means for notes to agree. The other half is stranger: some notes agree so well that your ear stops hearing them as separate notes at all.

## Try it

- **Neck** Sound the A string's chime over the 7th fret, an E, and while it rings pluck the open high E string. Listen for a slow swell, and turn the high E's peg until it stops: you have tuned by ear, to the pure 5th, a hair above where a tuner puts the string ([[ch06]]).
- **Neck** Sound the A string's chime just short of the 4th fret, a C♯, and while it rings play the high E string at the 9th fret, the same C♯. The pair wobbles four or five times a second: the string's own major 3rd against the fret's.
- **Ear** Play the two halves of "Hear a pure major 3rd, then the same 3rd on the frets" with your eyes shut. Which one beats?
- **Ear** Count the fretted 3rd's beats for ten seconds and divide by ten: how many hertz apart are the two harmonics? (About 10.) *(Intermediate)*
- **Neck** Play F and A on the two lowest strings (1st fret and open). Then play the same two notes on the top two strings (6th fret and 5th fret). Which pair growls? (The low one.) *(Intermediate)*
- **Neck** Play the open A string against the low E string at the 6th fret, a half step. Then against its 7th fret, a whole step. Down here, does one rub more than the other? (Hardly: in the chapter's model the two are level, the whole step a little ahead.) *(Advanced)*
- **Neck** Play A with B♭ above it, then A with B: the B string's 10th fret against the top string's 6th fret, then its 7th. Which is the sharp dissonance, and which the mild? (The half step is sharp; the whole step is mild.) *(Intermediate)*
- **Figure** On the two-notes figure, slide to the 4th, five frets up, and read which harmonics meet. (The upper note's 3 and the lower note's 4.)

## In short

{worked out} For two notes in a simple ratio, harmonics of one coincide with harmonics of the other, the sooner and the more often the simpler the ratio. Two pitches a little apart beat as many times a second as their frequencies differ.

{hearing research} Fast beating is heard as roughness, worst for pitches close together in the ear, so away from the lowest notes the half step is the roughest interval. Roughness is one part of dissonance, not all of it.

{practice} Which intervals a style treats as consonant, and what it does with a rough one, is the style's choice.

<!-- sources (checked 2026-12-15):
- Helmholtz, On the Sensations of Tone (1863, date checked for Chapter 1): dissonance as the roughness of beating partials. Ellis's translation, ch. VIII, https://www.saltire.com/helmholtz/dev/Chapter8.html ("The most penetrating roughness arises even in the upper parts of the scale from beats of 30 to 40 in a second"). His figure for the rate is not printed.
- R. Plomp and W. J. M. Levelt, "Tonal consonance and critical bandwidth", JASA 38, 548-560 (1965). Abstract, https://www.mpi.nl/publications/item66382/tonal-consonance-and-critical-bandwidth : "Simple-tone intervals are evaluated as consonant for frequency differences exceeding this bandwidth"; "the most dissonant intervals correspond with frequency differences of about a quarter of this bandwidth".
- Critical band about 100 Hz below 500 Hz, wider above: https://community.sw.siemens.com/articles/en_US/Knowledge/critical-bands-in-human-hearing (citing Zwicker and Fastl, Psychoacoustics).
- 3rds as imperfect consonances in medieval theory; the 4th above the bass as a dissonance: https://en.wikipedia.org/wiki/Consonance_and_dissonance , https://en.wikipedia.org/wiki/Perfect_fourth
-->
<!-- the musician's review, 2026-12-15 (roughness against what is taught). Recomputed that day with tuning.ts `roughness` (12-TET, 6 harmonics, strengths 1/k; lower note, then m2 M2 ... M7):
  E2 .475 .552 .526 .492 .445 .444 .325 .375 .328 .322 .267 | A2 .443 .490 .447 .404 .346 .350 .227 .291 .246 .253 .221 | C3 .435 .456 .402 .354 .290 .299 .177 .249 .205 .219 .203
  E3 .429 .412 .344 .292 .223 .240 .122 .202 .160 .181 .186 | A3 .424 .356 .275 .224 .155 .184 .075 .159 .117 .142 .172 | C4 .420 .323 .237 .189 .123 .158 .056 .141 .098 .123 .164 | A4 .394 .224 .145 .118 .065 .112 .029 .106 .062 .078 .142
- "the half step is the roughest of the twelve; only on the lowest strings does a whole step rub as much": the half step leads from E3 up; at C3 the two are level (.435, .456); at A2 and E2 the whole step leads by 10 to 16% (with 10 harmonics the two are level from E2 to C3). The curve's highest point: 226¢ at E2, 193¢ at A2, 161¢ at C3, 127¢ at E3, 101¢ at A3, 90¢ at C4, 67¢ at A4.
- "about half the half step's" (major 7th / half step): strengths 1/k: 0.47 at C3, 0.39 at C4; equal strengths: 0.55, 0.52; 0.88^k: 0.53, 0.49. Recompute if the model changes.
- F45, 2026-12-15: the figure two-notes moved from the open A (110 Hz) to A4 (440 Hz, the top string's 5th fret; in the story the B string's 10th fret, so that E5 and B♭4 can be played over it on the top string, frets 12 and 6). Why A4 and not A3: at 440 Hz the half step is the roughest of the twelve at every setting of the figure (fretted, lower note first, m2 then M2: 1 harmonic .181 .129; 2: .263 .165; 4: .345 .191; 6: .394 .224; 9 against 8, as the figure plays: .448 .281; pure 16/15 and 9/8, 6 harmonics: .373 .220). At 220 Hz it leads with six harmonics (.424 .356) but with one harmonic each the whole step leads (.162 .176), so "One harmonic each" would have contradicted the text. At 110 Hz, 9 against 8: .549 .570. The Try-it exercise on the two lowest strings (A2 with B♭2, then B2) rests on .443 .490 (6 harmonics) and .549 .570 (9 against 8): "level, the whole step a little ahead".
- "Sharp and mild" (Intermediate) and the Advanced comparison: on middle C, fretted, 6 harmonics: m2 .420, M2 .323, m7 .123, M7 .164; M2 / M7 = 1.97 ("twice"). The tritone "neither sharp nor mild": Persichetti calls it ambiguous, “can be either neutral or restless” (p. 14, read 2027-01-01; printed with his name since review RR3B, 2026-12-15).
- The textbook sorting (perfect and imperfect consonances; 2nds, 7ths and the tritone dissonant; the 4th dissonant above the bass) is the common-practice one (Kostka and Payne, Tonal Harmony; Aldwell and Schachter, Harmony and Voice Leading). "Sharp" (minor 2nd, major 7th) and "mild" (major 2nd, minor 7th) dissonances are Persichetti's terms (Twentieth-Century Harmony, 1961, ch. 1), who calls the tritone ambiguous: his p. 14, “Their textural characteristics”, read 2027-01-01 in a scanned copy's text (https://archive.org/stream/943204/92491743-Vincent-Persichetti-Twentieth-Century-Harmony_djvu.txt); that the names “have stuck in jazz and arranging teaching” had no source and is no longer said (CIT1). The textbooks were not opened: written from the reviewer's knowledge. -->
<!-- checked 2026-12-15 (review RR3B, confirmed from the reviewer's knowledge; no source opened): "Early medieval theory counted only the octave, the 5th and the 4th as consonances" (the Pythagorean consonances, as in Boethius; 3rds as imperfect consonances from the 13th century, e.g. Johannes de Garlandia; 6ths later): from the reviewer's knowledge, to be checked against a history of theory before it is taken as checked. -->
<!-- checked 2026-12-15 (review RR3B, confirmed from the reviewer's knowledge; neither paper opened): "Roughness is one part of what listeners call dissonance ... fit to one series ... what the listener is used to": McDermott, Lehr and Oxenham, "Individual differences reveal the basis of consonance", Current Biology 20 (2010), 1035-1041 (preference for consonance goes with preference for harmonic spectra, not with dislike of beating); Harrison and Pearce, "Simultaneous consonance in music perception and composition", Psychological Review 127 (2020), 216-244 (interference, harmonicity and familiarity together). Cited from memory; open both before a name or a finding is printed. The text names neither. -->
<!-- checked 2026-12-15 (review RR3B), in part: the program on the author's page (https://sethares.engr.wisc.edu/comprog.html, opened that day) has Dstar=0.24, S1=0.0207, S2=18.96, A1=-3.51, A2=-5.75, C1=5 and weights a pair by a=min(...), the smaller strength. The 1993 paper was not opened; Zahid (2026-12-15): the paper and the later book differ on the weighting (the paper: the product). So every statement that turns on the weighting (the whole step against the half step low down, the tritone against the half step) is printed as this model's output, {worked out}, never as hearing research. With the product, same constants, 6 harmonics, m2 M2 TT: E2 .242 .310 .293, A2 .233 .289 .224, E3 .242 .263 .139, A3 .252 .240 .096. The older note: Sethares's constants. As far as the reviewer knows, the paper (Sethares, "Local consonance and the relationship between timbre and scale", JASA 94 (1993), 1218-1228) prints d(x) = e^(-3.5x) - e^(-5.75x), d* = 0.24, s1 = 0.021, s2 = 19, which is what tuning.ts uses; the program in Tuning, Timbre, Spectrum, Scale (app. E, and the author's web page) has 3.51, 5.75, 0.24, 0.0207, 18.96 and a scale factor of 5. The two sets differ only in rounding (no dip or ranking in the text moves) and the factor only in units. Not known for certain: whether the paper weights a pair by the product of the two strengths and the book's program by the smaller (tuning.ts uses the smaller). Check against the source; guess nothing. -->
<!-- checked 2026-12-15 (review RR3B, confirmed from the reviewer's knowledge; no source opened): that above 500 Hz the critical band is "about a fifth of the center frequency" (Zwicker): only a search snippet was seen, so the text says "wider above" and prints no figure. -->
<!-- verify: that Plomp and Levelt themselves summed their curve over pairs of harmonics to get the curve for complex tones (their abstract says only that "some properties of consonant intervals consisting of complex tones are explained"); the text describes the sum without crediting it. -->
<!-- checked 2026-12-15 (review RR3B: recomputed, the caption's numbers hold; tests/bookReviewB.test.ts holds them): the constants of the roughness model behind the figure roughness-curve (docs/BOOK_FIGURES.md); the caption's description of the curve was computed with them on 2026-12-15 and must be recomputed if they change. -->
