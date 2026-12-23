---
id: ch15
title: Being pulled
part: "III · Moving between chords"
order: 15
question: How do I make any chord sound like a destination?
summary: The pull of V7 toward home works on any major or minor chord. Build a dominant 7th a 5th above the chord you want to reach. Inside a key these are the secondary dominants, and each brings in a note or two from outside. The pull sits in the chord's tritone, which two dominant 7ths share, so one can stand in for the other (the tritone substitution).
needs: [ch05, ch11, ch12, ch14]
after:
  - find the dominant 7th that leads into any major or minor chord
  - say which outside note it borrows, and where that note goes
  - swap a dominant 7th for the one a tritone away, and say why that works
terms: [secondary-dominant, tritone-substitution, tritone, tonicization, modulation, pivot-chord, into, toAny]
next: ch16
absorbs: [into@into, toAny@portable, sub@sub, keys@keys]
---

## Passing through, or arriving

Play C, then D minor: D minor is simply the next chord. Now play C, A7, D minor. This time D minor *arrives*: A7 leans, and D minor is where it lands.

But A7 is not a chord of the key of C. So where does it come from, and why does it work?

::listen with-its-dominant "Hear D minor reached two ways"
  > First C, then D minor. Then C, A7, D minor. The last chord is the same both times.

## The pull is portable {#portable}

G7 leans toward C for three reasons ([[ch11]]):

- its root, G, is a 5th above C;
- its 3, B, is one fret under C, and rises to it;
- its ♭7, F, is just above the 3rd of the C chord, and falls to it.

Read that list again. Nothing in it mentions the key. It describes one chord and the chord it leans on.

So you can build it anywhere. Pick the chord you want to reach. Go a 5th above its root. Play a dominant 7th there.

## Worked example

Into D minor, in the key of C.

::figure move-diagram from=A7 to=Dm key=C
  > A7 to D minor. C♯ rises one fret to D. G falls two frets to F. E rises one fret to F. A is held: it is the 5th of D minor.

1. The chord to reach is D minor: D, F, A.
2. A 5th above D is A. The dominant 7th on A is A7: A, C♯, E, G.
3. Its 3 is C♯, one fret under D. It rises to D.
4. Its ♭7 is G, just above F. It falls to F.
5. C♯ is the one note here that the key of C does not have. It is borrowed, for one chord, to make D sound like home.

On open chords, play C, A7, Dm, G7, C: two pulls in a row, A7 into D minor, then G7 into C.

::figure chord-grids chords=C,A7,Dm,G7
  > C (x32010), A7 (x02020), D minor (xx0231) and G7 (320001).

## A dominant for every chord

Do the same for each chord of the key. The standard name for these chords is **secondary dominants**: each is the dominant of a chord other than home.

::figure dominant-of key=C target=Dm
  > The key of C on the map. Pick a chord of the key: the figure draws the dominant 7th a 5th above it, marks the notes it borrows from outside the key, and shows the move underneath.

| To reach | Play first | Its notes | Borrowed from outside C |
|---|---|---|---|
| Dm (ii) | A7 | A C♯ E G | C♯ |
| Em (iii) | B7 | B D♯ F♯ A | D♯ and F♯ |
| F (IV) | C7 | C E G B♭ | B♭ |
| G (V) | D7 | D F♯ A C | F♯ |
| Am (vi) | E7 | E G♯ B D | G♯ |

Four of them borrow one note; the one into E minor borrows two.

Look at the row for F. C7 is the home chord itself with one note added, B♭. Add that note, and home turns into a chord that leans on IV.

{practice} There is no row for B°. In tonal music a diminished chord is not treated as a place to arrive, so textbooks give it no dominant of its own.

:::intermediate Secondary dominants, written | How do you read V7/ii?

Each of these chords is the V7 *of* some chord in the key, and that is how it is written: the numeral V7, a slash, and the numeral of the chord it leads to.

**V7/ii** is read "five-seven of two". In C it is A7, the dominant 7th of D minor. Likewise V7/iii is B7, V7/IV is C7, V7/V is D7 and V7/vi is E7.

Between two numerals, the slash reads "of". The numeral on the left is counted in the key of the chord on the right, not in the home key.

:::

:::intermediate Visiting, or moving in {#keys} | When does a borrowed dominant change the key?

A secondary dominant makes its target sound like home for a moment, and then the music goes on in the old key: a **tonicization**. If the music stays, and the new chord keeps behaving like home, the key has changed: a **modulation**.

The smoothest door between two keys is a chord both of them have, a **pivot chord**. A major chord belongs to three major keys, as I, IV and V: C is I in C, IV in G and V in F. A minor chord belongs to three as ii, iii and vi: D minor is ii in C, iii in B♭ and vi in F.

Each belongs to minor keys too: C is ♭III in A minor, ♭VI in E minor, ♭VII in D minor, and V in F minor (with its raised 7, E); D minor is i in D minor, iv in A minor and v in G minor.

So play D minor as ii of C, follow it with C7, and land on F. You have walked through a door the two keys share.

:::

## Two notes carry the pull {#two-notes}

In every dominant 7th, the two notes that carry the pull are its 3 and its ♭7. They are six frets apart: a tritone.

The tritone is the middle fret of [[ch05]]: six frets, half of twelve. Go up a tritone from B and you reach F; go up another and you are on B again. Turned upside down, a tritone is still a tritone.

That means the same two frets can be the 3 and ♭7 of *two* chords. In G7 they are B and F. Count six frets from G and you reach D♭, and D♭7 is D♭, F, A♭, C♭. Its 3 is F. Its ♭7 is C♭, which is B's fret.

::figure shared-tritone key=C
  > G7 and D♭7, one above the other, with the two frets they share lit: B and F. Step each chord on to C and watch the shared pair close in by one fret each. G7 keeps its root, as the 5th of C; every note of D♭7 moves one fret.

So D♭7 leans on C just as G7 does. Trading one for the other is the **tritone substitution**.

::listen tritone-swap "Hear G7 traded for D♭7"
  > D minor, G7, C. Then D minor, D♭7, C. The two middle chords share B and F. Listen to the lowest note: in the second, it walks down one fret at a time.

On the guitar, take the shape of an open C7, move it up one fret and leave out the top string: x4342x. Play Dm, D♭7, C, and the bass goes D, D♭, C.

:::advanced The tritone substitution {#sub} | Why can D♭7 stand in for G7?

Because the two notes that resolve are the same frets, with their jobs exchanged.

| | In G7 | In D♭7 | Into C |
|---|---|---|---|
| B (C♭) | the 3 | the ♭7 | rises one fret to C |
| F | the ♭7 | the 3 | falls one fret to E |

What differs is the rest. G7's root falls a 5th to C. D♭7's root slides down one fret to C, and its 5th, A♭, slides down one fret to G. Every note of D♭7 moves one fret.

{practice} Analysts write the chord **subV7**, "sub five-seven", and when it leads home, ♭II7. It is a habit of jazz above all: Dm7, D♭7, Cmaj7 puts a bass line of D, D♭, C under a progression that would otherwise jump.

:::

:::advanced The frets make the ambiguity exact | Is the fretted B to F nearer to G7's tuning of it, or to D♭7's?

Neither. Tune G7 pure, as harmonics 4, 5, 6 and 7 of G (Chapter 13). B is harmonic 5 and F is harmonic 7, so B up to F is 7/5: 582.5¢.

Tune D♭7 the same way. Now F is harmonic 5 and C♭ is harmonic 7. From B (C♭) up to F is the other way round the octave: 2 ÷ 7/5 = 10/7, which is 617.5¢.

The fret gives 600¢. That is exactly half way: 600 − 582.5 = 17.5 and 617.5 − 600 = 17.5.

{worked out} So on a guitar the tritone leans toward neither chord. The frets do not tell the two readings apart, and that is what lets one stand in for the other.

:::

:::math Why two dominant 7ths a tritone apart share a tritone | Does it work from every root?

Count in frets above a root r. A dominant 7th has its 3 at r + 4 and its ♭7 at r + 10.

Move the root six frets, to r + 6. The new 3 is at r + 6 + 4 = r + 10. The new ♭7 is at r + 6 + 10 = r + 16, and 16 − 12 = 4: the note r + 4.

So the pair {r + 4, r + 10} belongs to both chords, with 3 and ♭7 exchanged. It works from every root, and only for roots six frets apart, because 6 + 6 = 12: the tritone is the one interval that is its own inversion.

:::

## What leads into a chord {#into}

A chord's own dominant is the strongest way into it, but not the only one. What else leads there depends on the chord's job in the key.

Home is reached by cadences: V7 to I, and IV to I ([[ch11]]). Any other chord is reached by the key's usual flow, from home to IV or ii, on to V and back, and by its own dominant 7th. So G is approached one way in G major, where it is home, another in C major, where it is V, and another in A minor, where it is ♭VII.

In the app, a chord's panel lists what leads there: the chords of the key first, its dominant 7th at the top where the key holds it, then the chords from outside the key, led by the chord's own dominant 7th. At Advanced it adds the tritone substitute.

::show map key=C chord=Dm
  > Opens the map in the key of C with D minor picked. Under "What leads here", open the whole list and click A7, D minor's own dominant 7th. See C♯ drawn outside the key.

## What this changes

Any chord can be made a destination: add one chord in front of it. And the outside notes in a song stop being accidents. A C♯ in the key of C is usually on its way to D.

## Next: color from outside the key

Secondary dominants leave the key in order to point back into it. But some outside chords do not point anywhere. They just color the key. Where do those come from?

## Try it

- **Ear** Play "Hear D minor reached two ways". In which one does D minor sound like a destination?
- **Neck** Play C, A7, Dm, G7, C with open chords. Say aloud the note each 7th chord borrows, if it borrows one. (A7: C♯. G7: none.)
- **Neck** Play it again with D♭7 (x4342x) in place of G7, and sing the bass: D, D♭, C. *(Advanced)*
- **Figure** In the dominant figure, pick each chord of the key in turn and name its dominant 7th before the figure draws it.
- **Figure** For each one, name the note or notes it borrows. *(Intermediate)*
- **Map** Find the dominant 7th of A minor, and follow its G♯. (E7; G♯ rises to A.) *(Intermediate)*
  ::show map key=C chord=Am
    > Opens the map in the key of C with A minor picked.

## In short

{worked out} A dominant 7th a 5th above any major or minor chord leads into it, its 3 rising one fret to the chord's root; in C these secondary dominants borrow C♯, D♯ and F♯, B♭, F♯, and G♯. A dominant 7th's 3 and ♭7 form a tritone, and the dominant 7th six frets away holds the same two frets with their jobs exchanged: the tritone substitution.

{practice} That a dominant 7th resolves down a 5th is tonal music's habit; secondary dominants, tonicization and pivot chords are its standard terms, and the tritone substitution is jazz practice.

<!-- checked 2026-12-15 (review RR3E): "subV7" as the usual written form (Berklee and jazz-theory texts use subV7 or SubV; confirmed from memory of those texts, no source opened). -->
<!-- verify: The outline lists the tritone's "fits two series equally well" as hearing research; no source was checked, so the chapter gives it as arithmetic (582.5¢ and 617.5¢ around 600¢) and claims nothing about what listeners hear. -->
