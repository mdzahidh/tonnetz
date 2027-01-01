---
id: brB
title: Two rulers
part: "III · Moving between chords"
order: 16.5
question: The map colors every chord by how far it is from home. Far by what measure?
summary: The map has two rulers for the distance between two chords. VL, the usual measure of voice leading, counts the frets the notes move. TD₁₂, this app's own model, keeps the notes the chords share and adds up how simple the other links are, priced by the fret, where a note is one fret however the map spells it. They can disagree, and neither is a measurement of what a listener hears.
needs: [ch05, ch08, ch14, ch16]
after:
  - read the two numbers the app gives for a chord change, and say what each one counts
  - find a change that is near by one ruler and far by the other
terms: [vl, td, color, odd-limit]
next: ch17
absorbs: [td@td, color@color]
---

## Two meanings of "near"

Play C, then G. Then play C, then F minor.

F minor was the smaller change: two notes move one fret each, and the third stays. Yet G is the closer relative, a 5th away and in the key, while F minor brings a note from outside. Which one is nearer?

Both, by different rulers. The app keeps two, one standard and one of its own making, and this page says what each one counts, so that you can read the colors on the map and know what they are, and are not, telling you.

## The first ruler: frets moved

This is **VL**, from [[ch14]]. Send each note to a different note of the next chord by the shortest way, and add up the frets.

It is the hand's ruler. A fret is a fret, whatever the two notes are to each other.

## The second ruler: how simple the intervals are {#td}

The second ruler starts from Part I. Some intervals are simple ties (the 5th, the 3rds) and some are remote (the half step, the tritone). [[ch05]] sorted the twelve that way.

The app puts a price on each interval for how remote it is. For a chord change it does three things:

1. A note the two chords share stays where it is, free.
2. Each other note is linked to a note of the new chord, and each link is priced by the frets between them.
3. Of all the ways to link them, the app keeps the cheapest.

The total is **TD₁₂**, read "T D twelve", for tonal distance on the twelve frets.

| A note moves by | Its price |
|---|---|
| nothing (held) | 0 |
| a 5th or a 4th | 1.60 |
| a major 3rd or a minor 6th | 2.37 |
| a minor 3rd or a major 6th | 2.46 |
| a whole step | 3.17 |
| a half step | 4.04 |
| a tritone | 5.24 |

Look at what that list does. A half step, the shortest reach on the neck, is one of the dearest moves. A 5th, a long reach, is the cheapest.

Each price is the odd limit of the pure interval the fret stands for ([[ch05]]), counted in octaves: log₂ 3 = 1.58 for the 5th, log₂ 5 = 2.32 for the 3rds, nudged a little by the frets. The derivation, and how the prices fall into five groups, is on the reference page [[kb:measures|The two rulers, VL and TD₁₂]].

TD₁₂ is measured on the frets, not on the map. The map may draw one note in two places, a comma apart ([[ch10]]); on the guitar both are one fret, and TD₁₂ counts it once.

{practice} Tonal distance is this app's own measure. It is a model, not a standard unit of music theory, and not a measurement of what listeners report.

## Where they disagree

::figure two-rulers key=C
  > A chord change from C, measured twice. On the left, the pairing that moves the fewest frets, and its total, VL. On the right, the shared notes held and the other notes linked at the least price by the frets, and the total, TD₁₂. Pick another chord and watch the two pairings part company.

| From C to | VL | TD₁₂ | How TD₁₂ links the notes |
|---|---|---|---|
| E | 2 | 4.74 | C to G♯ and G to B, a 3rd each; E held |
| G | 3 | 4.77 | E to B, a 5th; C to D, a whole step; G held |
| Dm | 5 | 4.81 | C to F and E to A, 4ths; G to D, a 5th |
| Fm | 2 | 5.54 | E to A♭, a 3rd; G to F, a whole step; C held |

**C to G.** Three frets for the hand. The model holds G, moves one note a 5th and one a whole step: near.

**C to D minor.** Five frets for the hand: no note is shared, and every note must move. But each moves by a 4th or a 5th, the cheapest links there are. Near.

**C to F minor.** Two frets for the hand, by two half steps. The model prices a half step high, and its cheapest links, a 3rd and a whole step, still come to 5.54, just over the line into far. [[ch16]] counts F minor among the nearest of the borrowed chords, by the notes it shares with home; this ruler asks something else.

So a change can be easy for the hand and far in the model, or the other way round.

:::intermediate How the map shows both {#color} | What do the colors and the dots mean?

Color the map by tonal distance and every chord is painted by its TD₁₂ from home: dark blue near, through green, to bright yellow far. The app sorts the numbers into three bands.

| Band | TD₁₂ from home |
|---|---|
| near | under 5.5 |
| far | 5.5 to 7.5 |
| remote | over 7.5 |

Small dots on a chord then show the other ruler, VL, whenever the change moves more than two frets. So one look gives you both.

Color it by voice-leading distance and it is the other way round: the color is VL, and the dots show the TD₁₂ band.

In C, by TD₁₂, every chord of the key is near: Am 3.17, Em 4.04, F and G 4.77, D minor and B° 4.81.

:::

:::advanced Where the model parts from the textbooks | Why does this model put E major as near to C as G?

By TD₁₂, E is 4.74 from C, and G is 4.77.

One standard kind of account agrees: the kind that counts how far the voices move. By voice leading, E major is 2 frets from C and G is 3, and neo-Riemannian theory ([[ch14]]) treats C, E and A♭ as close for that reason.

The accounts that deal in keys say the opposite. On the circle of fifths G is one step from C and E is four. The key of G shares six of C's seven notes, and the key of E shares three. By those, G is one of C's nearest relatives and E is a visitor from outside.

What is the model's own is its reason. To get from C to E, it sends C to G♯ and G to B, each a cheap 3rd. A hand would move C down one fret to B. So putting E as near as G is the model's doing: TD₁₂ asks only how simple the intervals between two chords' notes are, at best. It does not know about keys, and it does not listen.

By this ruler G7 to C, at 4.81, is no nearer than G to C, at 4.77. What makes V7 to I the stronger cadence is something this ruler does not measure: the tension of the tritone B–F and its release by two half steps onto C–E ([[ch11]]).

:::

## What this changes

The colors on the map become readable. Blue means: by this app's model, simple intervals lead there from home. It does not mean "sounds good", and bright yellow does not mean "sounds bad".

Use the two rulers as two questions to ask of any change. How far does my hand go? And how closely related are the notes I am moving between?

::show map key=C chord=Fm
  > Opens the map in the key of C with F minor picked: two frets from home by VL, and far by TD₁₂. Color the map by tonal distance, then by voice-leading distance, and watch F minor change color.

## Next: the neck

That is the map. The next part goes back to the instrument. The key has seven notes, and the neck has well over a hundred places to put a finger. How do you see the one in the other?

## Try it

- **Figure** In the two-rulers figure, pick G and then F minor. Which is nearer by VL? Which by TD₁₂? (F minor; G.)
- **Figure** Find a chord outside the key that is 2 by VL and under 5.5 by TD₁₂. (E or A♭.) *(Intermediate)*
- **Map** Color the map by tonal distance, then by voice-leading distance. Name one chord that changes from a dark color to a light one, or back.
- **Map** Two chords of the key share no note with C. Which, and how near are they by TD₁₂? (D minor and B°, both 4.81: each links to C by 4ths and 5ths alone.) *(Advanced)*

## In short

VL adds up frets moved. TD₁₂ holds the shared notes and links the rest at the least price: low for 5ths and 3rds, high for half steps and the tritone. From C, G is 3 by VL and near by TD₁₂; F minor is 2 by VL and far.

{practice} VL is the usual measure of voice leading in music theory, one of several. TD₁₂ is this app's own; ranking ratios by their odd numbers is Harry Partch's idea. The standard accounts of chord relations (shared notes, the circle of fifths, function) are in Chapters 9 to 18, and they do not always agree with TD₁₂.

<!-- sources (checked 2026-12-15):
- "The term [limit] was devised by Harry Partch": https://en.wikipedia.org/wiki/Limit_(music) (reached as Odd_limit).
- Every number: computed from src/core/cd.ts (vl, td12, etdFret) for C against each chord named (SPEC §4). tests/bookReviewD.test.ts holds the page's numbers to the core. The derivations moved to src/kb/measures.md on 2026-12-17 (F60).
-->
