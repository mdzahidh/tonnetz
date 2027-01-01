---
title: The two rulers, VL and TD₁₂
summary: The two rulers, VL and TD₁₂, derived in full: where the fret prices come from, the five groups of interval they fall into, pure TD against TD₁₂, and how chords of different sizes are compared.
group: The map
see: td, vl, color, fiveLimit, intervalInversion
---

This is the reference behind the breakout "Two rulers". **VL** ([[vl]]) adds up the frets the notes move. **TD₁₂** ([[td]]) holds the notes two chords share and links the rest at the least total price, each link priced by its fret step. VL is the usual measure of voice leading in music theory; TD₁₂ is this app's own, not a standard unit, and neither is a measurement of what listeners report.

## From C to each chord

| From C to | VL | TD₁₂ | How TD₁₂ links the notes |
|---|---|---|---|
| Am | 2 | 3.17 | G to A, a whole step; two held |
| Cm | 1 | 4.04 | E to E♭, a half step; two held |
| Em | 1 | 4.04 | C to B, a half step; two held |
| E | 2 | 4.74 | C to G♯ and G to B, a 3rd each; E held |
| A♭ | 2 | 4.74 | E to A♭ and G to E♭, a 3rd each; C held |
| F | 3 | 4.77 | E to A, a 4th; G to F, a whole step; C held |
| G | 3 | 4.77 | E to B, a 5th; C to D, a whole step; G held |
| Dm | 5 | 4.81 | C to F and E to A, 4ths; G to D, a 5th |
| Fm | 2 | 5.54 | E to A♭, a 3rd; G to F, a whole step; C held |
| B♭ | 6 | 7.23 | C to F, a 4th; E to D, a whole step; G to B♭, a minor 3rd |

C to G, by both rulers. VL holds G and moves C down one fret to B and E down two to D: 3. TD₁₂ holds G and moves C up a whole step to D (3.17) and E up a 5th to B (1.60): 4.77. The two rulers pair the notes differently: a whole step and a 5th cost less than a half step and a whole step.

Prices are shown to two places, and totals are added before rounding.

## Where the prices come from

Each fret count stands for a pure interval: 5 frets is the 4th, 4 : 3, within 2 cents. A pure interval's price is its odd limit, the higher of the two harmonics its notes are, octaves aside, counted in octaves (log₂): log₂ 3 = 1.58 for the 4th and the 5th, log₂ 5 = 2.32 for the 3rds, log₂ 9 = 3.17 for the whole step, log₂ 15 = 3.91 for the half step.

A fret lies near more than one pure interval, so its price is an average over those near it, the closest and simplest counting most. That is why the 4th costs 1.60, not 1.58, and why the tritone, with no simple interval near it, costs most.

**Two notes, pure.** Write their interval as a ratio p/q in lowest terms. Strike every factor of 2 from p and from q: octaves are free. The larger odd number left is the interval's **odd limit**, and its tonal distance is t = log₂ of that.

| Interval | Ratio | Odd limit | t |
|---|---|---|---|
| 5th | 3/2 | 3 | 1.58 |
| major 3rd | 5/4 | 5 | 2.32 |
| minor 3rd | 6/5 | 5 | 2.32 |
| whole step | 9/8 | 9 | 3.17 |
| half step | 16/15 | 15 | 3.91 |

Grouping ratios by their odd numbers is Harry Partch's idea of a limit (*Genesis of a Music*, 1949). Taking the logarithm and adding it over a chord's voices are this app's own.

**The price of a fret.** A fret cannot tell G♯ from A♭, so a link of k frets is priced at p(k), an average of t over the pure ratios 3ᵃ·5ᵇ (|a| ≤ 6, |b| ≤ 3, folded into one octave; the [[fiveLimit|5-limit lattice]]):

p(k) = Σ wᵢ·tᵢ / Σ wᵢ, with wᵢ = exp(−dᵢ² / 2σ²) · 2^(−2tᵢ)

Here dᵢ is ratio i's distance in cents from 100·k, measured round the octave, and σ = 15¢. The bell curve keeps the ratios that lie close to the fret; the factor 2^(−2t) favors the simple ones. Three frets, worked:

- 5 frets: 4/3 lies at 498.0¢ and takes 99.5 % of the weight; 27/20 (519.6¢, t = 4.75) takes nearly all the rest. p(5) = 1.60.
- 2 frets: 9/8 (203.9¢) and 10/9 (182.4¢) share it, 66 % to 34 %. Both have t = 3.17, so p(2) = 3.17.
- 6 frets: no simple ratio lies near. 45/32 and 64/45 (t = 5.49) take 34 % each, 25/18 and 36/25 (t = 4.64) 16 % each. p(6) = 5.24.

## Five groups of interval

The price list names intervals in pairs: an interval and its inversion, the same two notes with the other one on the bottom. Turning an interval over swaps its two numbers and adds a 2 (3/2 becomes 4/3); the 2 is struck out, and the odd limit stays the same ([[intervalInversion|inversion of an interval]]). So the eleven intervals inside the octave fall into five groups: four by odd limit, and the tritone, which has no simple ratio near it.

| Odd limit | Intervals | Price | In the textbooks |
|---|---|---|---|
| 3 | 5th, 4th | 1.60 | perfect consonance |
| 5 | major 3rd, minor 6th; minor 3rd, major 6th | 2.37, 2.46 | imperfect consonance |
| 9 | whole step, minor 7th | 3.17 | mild dissonance |
| 15 | half step, major 7th | 4.04 | sharp dissonance |
| 25 or 45 | tritone | 5.24 | set apart |

Perfect and imperfect consonance are the harmony textbooks' terms; mild and sharp dissonance are Persichetti's (*Twentieth-Century Harmony*, 1961), who sets the tritone apart. Putting it last is this model's doing, not a textbook's or a listener's. In counterpoint and harmony a 4th above the bass is treated as a dissonance: a rule of style about the lowest voice, not about how simple the interval is.

The inversion pairs are set theory's six interval classes; the odd limit puts two of them, the 3rds-and-6ths pairs, together. The tritone, its own inversion, is the mirror between them: fret f and fret 12 − f share a price.

A held note is a link too: a unison, odd limit 1, price 0. So TD₁₂ divided by three is a triad change's average price per note: C to D minor, 4.81 ÷ 3 = 1.60, every note linked by a 4th or a 5th; C to E minor, 4.04 ÷ 3 = 1.35, two unisons and a half step. It prices the interval between each note and the note it is linked to: not a path a hand takes, and not how either chord sounds.

**The antilog.** A fret's price is a weighted mean of t = log₂(odd limit) over the pure ratios near it, so 2 to the price is their weighted geometric mean, an effective odd limit. The group comes back, nearly: 3.04 for 5 frets, 5.17 for 4, 5.48 for 3, 9.01 for 2, 16.4 for 1 (odd limit 15), and 37.7 for 6, between the 25 and 45 that lie near it. A sum of logs is the log of a product, so 2 to the power TD₁₂ is the product of the links' effective odd limits: C to G, 2^4.77 = 27.4 = 1 × 3.04 × 9.01. Between triads, three links each, dividing by three only rescales it: every comparison and color is the same.

## TD₁₂, defined

Let S be the notes the chords X and Y share. Then

TD₁₂(X, Y) = the least Σ p(frets from x up to π(x)), over the ways π of linking each note x of X outside S to its own note of Y outside S.

C to G: G held, 3.17 + 1.60 = 4.77. So TD₁₂ depends on the two chords' notes alone, as the frets name them, and never on where the map draws them.

Holding the shared notes is a rule, not a result. The prices do not obey the triangle rule of a true distance: up 4 frets and then 7 (2.37 + 1.60 = 3.97) costs less than one fret down (4.04). Free to choose, the model would take C to E minor as C to E and E to B, letting the shared E go, instead of C to B with E and G held.

**Pure TD.** The same sum over pure ratios, the smallest over the ways of pairing the notes. C to G: 3.17 + 1.58 = 4.75. Pure TD and TD₁₂ part where a fret can stand for a simpler ratio than the spelling: C to E is 6.97 pure, because C to G♯ is 25/16 (log₂25 = 4.64), and 4.74 on the frets, where 8 frets is priced with 8/5 in view.

## Two D's on the map, one on the frets

C to D minor is 7.92 pure but 4.81 on the frets. On the frets: C to F, E to A and G to D, three links at 1.60, 4.81 in all.

On the map D minor is a pure chord, 10 : 12 : 15. Make C to F and E to A pure 4ths, and its D is 10/9, the lower of the key's two D's ([[comma]]). From G, at 3/2, that D is 40/27, a comma short of a 5th: odd limit 27, t = 4.75. So that pairing costs 1.58 + 1.58 + 4.75 = 7.92. Sending C to F by a 4th and E to D and G to A by whole steps costs 1.58 + 3.17 + 3.17 = 7.92 as well. Pure, the two tie.

On the frets there is one D, and G to it is 7 frets: the comma is gone, and the 4ths-and-5ths links cost 4.81. The whole steps cost 7.95, so TD₁₂ is 4.81. (Until December 2026 the app priced on the frets the pairing that pure TD happened to find first, and gave 7.95.)

C to F minor is the same story. Pure, E to A♭ against a pure F minor is 32/25 (odd limit 25, t = 4.64), not a 3rd, and the cheapest pairing is 7.81. On the frets E to A♭ is 4 frets, priced as the 3rd it sounds (2.37): with C held and G to F (3.17), 5.54.

## Chords of different sizes

A triad and a 7th chord cannot be linked one to one. The rule the model takes (the app uses it for the two distances on a move's card; its colors compare triads only): each note of the larger chord gets one partner in the smaller, a shared note is its own partner, and every note of the smaller chord is used, so a note may double. The least sum is the distance; between equal sizes it is TD₁₂ as above, and it is symmetric. Only the doubling is borrowed from four-part writing, where a complete V7 resolves to a tonic with a tripled root; the routes are the model's own. C to C7: C, E and G held, G to B♭, 2.46. G to C: 4.77. G7 to C: G held, B to E, D to G, F to C, 4.81, where a hand sends F to E and B to C.

The prices' quirk shows again: a major 3rd and a 5th (2.37 + 1.60 = 3.97) cost less than a half step (4.04). So an added note can open a cheaper route. C7 to C minor: B♭ takes E♭ by a 4th and frees E to double C by a 3rd, 3.97 against 4.04 for C to C minor. That is rare and small: of the dominant, major and minor 7th chords against triads lacking the 7th, one pair in eighteen comes out nearer than its triad, by at most 0.41 (C minor 7th to B, 7.20 against 7.61). A mean per move falls in two pairs out of three, and in most of them (384 of the 648) the total did not fall at all: the added note's own cheap link spread the same cost over more moves. So G7 to C would come out nearer than G to C only because the added F links by a cheap 5th. The mean reads what kind of moves a change makes; the sum, how far it goes.

Across sizes it is not a distance in the strict sense: the triangle rule can fail. C to Gmaj7 is 7.95, but C to G to Gmaj7 is 6.38. Between major and minor triads it never does.

Tuned to G's harmonics 4 : 5 : 6 : 7, G7 is harmonics 12 : 15 : 18 : 21 of C, since G is C's harmonic 3. The G chord alone is already there, at 12 : 15 : 18; the 7th adds one more of C's harmonics, the remote 21, which the fret misses by 31¢.

<!-- sources (checked 2026-12-15; moved here from Breakout B on 2026-12-17, F60):
- "The term [limit] was devised by Harry Partch": https://en.wikipedia.org/wiki/Limit_(music) (reached as Odd_limit). The year 1949 for Genesis of a Music is the td article's, checked there.
- Persichetti, *Twentieth-Century Harmony* (1961), chapter 1, p. 14, read 2027-01-01 in a scanned copy's text (https://archive.org/stream/943204/92491743-Vincent-Persichetti-Twentieth-Century-Harmony_djvu.txt): “minor seconds and major sevenths—sharp dissonances”, “major seconds and minor sevenths—mild dissonances”, “tritone … —ambiguous, can be either neutral or restless”. His consonances are “open” (5th, octave) and “soft” (3rds, 6ths): “perfect” and “imperfect” consonance are the textbooks' words, not his.
- The rule for chords of different sizes: that every note of each chord is used is the usual definition of a voice leading, “each pitch of each chord appears in at least one pair” (Tymoczko, “Scale Theory, Serial Theory and Voice Leading”, Music Analysis 27/1, 2008, p. 4, read 2027-01-01). That only the smaller chord's notes double, and the prices, are this model's.
- verify: the same against a printed copy of Twentieth-Century Harmony, ch. 1, before the professional review.
- Every number: computed from src/core/cd.ts (vl, td, td12, etdFret). tests/bookReviewD.test.ts holds this page's numbers to the core.
-->
