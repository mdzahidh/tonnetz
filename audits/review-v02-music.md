# Review before v0.2: the musician's and teacher's read

2026-12-30. An independent read of what was added since the last full review (commit `0202057`, 2026-12-24;
`git diff 0202057..HEAD -- src`), against CLAUDE.md *What counts as correct*. Engineering (file validity, timing code,
state, Safari) is another reviewer's.

**How it was done.** The pure code was run by temporary tests (removed afterwards) and its output compared with my own
derivation: every song in its own key, every "As in …" line for every pair of neighboring chords in every song, "What
else fits here" in 22 settings × 3 levels, the four blues forms in all 12 roots, the Blues view's roles and moves for
about 30 chords × 3 levels, about 95 hand-made grips, about 50 moves between two chords in six keys and modes × 3
levels, ten pairs of shapes, and the key signatures written to files. Facts about recordings were checked on the web
where a source could be found; each finding says how it was confirmed. **No screen was looked at** (see *Not checked*).

**Counts:** 4 High, 3 Medium, 7 Low.

---

## High

### V2M1 · Hey Joe is said to sound a half step lower on the record; it does not

- **Where:** Key tab, a major key, Intermediate and Advanced → Psychedelic rock → Hey Joe.
- **Shown:** "Original key: E major" and under it "On the record it sounds a half step lower."
- **Right:** the 1966 studio single is in standard tuning and sounds in E. Hendrix tuned down a half step on much of
  his later and live work, which is where the idea comes from. A player who tunes down to play along with the record,
  as the line tells them to, is a half step flat.
- **Source:** lesson and tab pages that give the Hendrix recording as standard tuning, key of E (Jon MacLennan's
  lesson; the commonest Ultimate Guitar tab; a Guitar Tricks thread that says so in terms). No session document was
  found, and one tab gives E♭. It agrees with my own memory of the record. **Settle it by ear before changing it:**
  the first chord against a tuner takes ten seconds.
- **File:** `src/view/songs.ts:30` (`low: true`).
- **Fix:** drop `low` from Hey Joe.
- **Confirmed:** what is shown, by running the code; the fact, from secondary sources and memory.

### V2M2 · "As in Johnny B. Goode" is said of V7 → IV7, the one move that song does not make

- **Where:** Key view, any major key, Intermediate and Advanced. Pick V7, then IV7 as where it goes (in B♭: F7 → E♭7;
  in E: B7 → A7). The line appears in the chord panel's row for the move and in the way panel.
- **Shown:** "As in Johnny B. Goode (Chuck Berry) and Pride and Joy (Stevie Ray Vaughan)."
- **Right:** Johnny B. Goode's twelve bars are B♭ ×4, E♭ ×2, B♭ ×2, F ×2, B♭ ×2. Its last line stays on V for two bars
  and goes straight home; there is no IV in bar 10. That is Chuck Berry's usual form, and it is exactly the "small
  change of its own". Pride and Joy does go V–IV. The song's row in the Key tab shows the same thing as chords
  (B♭7 E♭7 B♭7 F7 **E♭7** B♭7); there the note "with small changes of its own" half covers it, but the chord that is
  shown is the change itself.
- **Source:** Jon MacLennan's lesson on the song ("the last 4 bars go F for 2 bars and then B♭ for 2 bars … there is
  no E♭, or IV chord in the last 4 bars"); Hooktheory gives the verse as I–IV–I–V–I. One textbook page (Puget Sound,
  *Music Theory for the 21st-Century Classroom*) prints V IV I I under the song's name, as its template for the basic
  form, not as a transcription.
- **Files:** `src/view/songs.ts:34` (the row it is given), `:60–63` (`songsWith`).
- **Fix:** give the song its own row, `I7 IV7 I7 V7 I7` ("Chuck Berry's form: V for two bars, then home"), so that it
  is credited only with the moves it makes. Also worth a thought: the song is played in 5–6 boogie shapes, not 7th
  chords, so "the same notes, no 7th more or less", the rule `songsWith` states for itself, is not quite met by either
  blues.
- **Confirmed:** the line, by running `songsWith` over every pair; the form, from the sources above and memory.

### V2M3 · The jazz blues is misspelled in F♯ and C♯

- **Where:** Blues view, root F♯ or C♯, Intermediate and Advanced, nothing picked → Other forms → Jazz blues; and in
  the Composer and any file saved from it once the form is added.
- **Shown:** in F♯: `F♯7 | B7 | F♯7 | F♯7 | B7 | B♯°7 | F♯7 | E♭7 | G♯m7 | C♯7 | F♯7 E♭7 | G♯m7 C♯7`.
  In C♯: `… | F♯7 | G°7 | C♯7 | B♭7 | D♯m7 | G♯7 | C♯7 B♭7 | D♯m7 G♯7`.
- **Right:** VI7 is the dominant of ii, so it is built on the 6th degree: **D♯7** in F♯ (D♯ F𝄪 A♯ C♯, to G♯m7) and
  **A♯7** in C♯ (to D♯m7). E♭7 → G♯m7 mixes flats and sharps in one cadence and hides the fall of a 5th. The same
  view's own role line already calls the chord D♯7 ("As VI7, the V of ii").
- **Same cause, older rows (not new, not in the register):** the Key tab's `I III IV iv` (Creep's row) gives
  `B E♭ E Em` in B major and `F♯ B♭ B Bm` in F♯ major: III is D♯ and A♯.
- **File:** `src/view/progressions.ts:186` (`chordAt`), reached from `src/view/bluesForms.ts:13`.
- **Fix:** spell a numeral's root on its own letter (VI of F♯ is a D of some kind); where that needs a double sharp
  inside the chord, that is the app's existing rule to apply (F120-a is the same question).
- **Confirmed:** by running `formChords` in all 12 roots and `chordsOf` for the new rows in all 12 keys.

### V2M4 · The knowledge base names C E G A as "Am/C"

- **Where:** knowledge base → the neck article (`keyNeck`), "A shape of your own", every level.
- **Shown:** "the lowest note is the bass, so C E G with an A on top is Am/C as well as C6."
- **Right:** Am is A C E. With the G it is **Am7/C** (A C E G over C), the same four notes as C6. Am/C is C E A, a
  different chord with no G. The app itself gets it right: x35555 reads "C6, also Am7/C"; x3221x reads "Am/C, also C6"
  (a C6 without its 5th).
- **File:** `src/kb/keyNeck.md:42`.
- **Fix:** "C E G with an A on top is C6, and also Am7/C".
- **Confirmed:** by reading, and by running `nameGrip` on both shapes.

---

## Medium

### V2M5 · A Tout le Monde: the record is a half step lower and the row does not say so; its IV is a chord with no 3rd

- **Where:** Key tab, a minor key, Intermediate and Advanced → Heavy metal → A Tout le Monde.
- **Shown:** `F♯m A B G A`, "Original key: F♯ minor", with no line about the record. About: "IV has the raised 6th and
  ♭II the lowered 2nd, both from outside natural minor. IV is played as a sus4."
- **Right, 1:** *Youthanasia* (1994) was recorded in E♭ tuning, so the song is played in F♯ minor and sounds in F
  minor (Wikipedia's article on the song says so in those words; the 2007 remake is in standard tuning). Sweet Child o'
  Mine, Pride and Joy and the others carry "On the record it sounds a half step lower"; this one needs it too, or the
  "play along" button puts the player a half step sharp.
- **Right, 2:** Bsus4 is B E F♯. It has no D♯, so the raised 6th the sentence points to is never sounded in the song,
  while the row plays and draws B major (B D♯ F♯). Either the song does not show this progression's point, or the
  sentence should not be said of it.
- **Not confirmed:** the second chord. One chord sheet gives the opening as F♯m **E** Bsus4 G A, not F♯m **A** …; I
  could not settle it from a source I trust.
- **File:** `src/view/songs.ts:49`; `src/view/progressions.ts:127`.
- **Fix:** add `low`; check the second chord against a published transcription; then either drop the song from this
  row or reword the row's sentence so it is true with a sus4.
- **Confirmed:** what is shown, by running; the tuning, from the web; the sus4 point, by derivation.

### V2M6 · Two songs are credited to a guitarist who does not play the part shown

- **Where:** Key tab, the line beside the song's title ("each with the guitarist it is known by").
- **Shown:** Nothing Else Matters: "Kirk Hammett and James Hetfield, Metallica". Crazy Little Thing Called Love:
  "Brian May, Queen".
- **Right:** on the studio recording of Nothing Else Matters, James Hetfield plays the guitars, the solo included;
  Kirk Hammett does not play on it (Wikipedia; Rolling Stone's piece on the album). On Crazy Little Thing Called Love
  the rhythm guitar, which is the chords shown, is Freddie Mercury's; Brian May plays the solo and has said "that
  rhythm guitar is Freddie; I don't think I played any of that" (Guitar Player).
- **File:** `src/view/songs.ts:26`, `:43`.
- **Fix:** "James Hetfield"; and "Freddie Mercury and Brian May", or the band alone.
- **Confirmed:** from the web.

### V2M7 · Beginner reads the terms it is not to be shown, in the two new places

- **Where, 1:** Blues view at Beginner, a chord typed in the Chord box (blues in A): B♭7 → "As ♭II7, the **tritone**
  substitute for V7 …"; G → "… the double **plagal** cadence …"; F♯7 → "As VI7, the V of ii: bar 8 of a jazz blues";
  Em7 → "As v7 → I7, the ii–V into IV: bar 4 of a jazz blues". "Tritone" and "plagal" are on the Beginner list in
  `audit.json`; the jazz blues itself is an Intermediate form that Beginner is not shown.
- **Where, 2:** Composer → a chord's menu → What else fits here, at Beginner, where a neighbor's root is six frets
  away: "A **tritone** away".
- **Right:** the app's own rule (GOALS G2, the Beginner list). The older Blues panel already keeps the substitutes
  from Beginner; the new chord panel hides `subs` at Beginner but still prints the role text written for the levels
  above.
- **Files:** `src/view/bluesChords.ts:48–52` (`roleInBlues`, the last branch); `src/view/fits.ts:25` (`rootWay`).
- **Fix:** at Beginner, say of such a chord only what the three chords' branch says, or nothing; "Six frets away" for
  the root's way. Add the two panels to the Beginner word sweep.
- **Confirmed:** by a sweep of `roleInBlues`, `bluesWay` and `fitsIn` at Beginner against the list (19 hits).

---

## Low

- **V2M8 · "Ii–V home".** Blues view, Intermediate and Advanced, Bm7 in a blues in A, and Bm7 → E7: the heading is
  "ii7 → V7 · **Ii**–V home". A numeral's case says minor or major; "Ii" is neither. The capital comes from
  capitalizing the term (`src/view/bluesChords.ts:46`, `:70–73`; `src/view/fits.ts:20`). Fix: do not capitalize a
  term that begins with a numeral. Confirmed by running.
- **V2M9 · The neck article's rule and its example disagree.** `src/kb/keyNeck.md:27`: "a chord from outside them
  changes only what it needs", then "Over Am(maj7) both move, F♯ and G♯: A melodic minor", then "keeping the key's
  for the rest is the usual practice". Am(maj7) needs only G♯; by the rule stated that is A harmonic minor. Melodic
  minor over a m(maj7) is the jazz convention (and the app's panel says so honestly: "the jazz minor … A harmonic
  minor fits too"). Fix: say that this one follows the convention, not the rule. Confirmed by reading and by running
  `chordScale`.
- **V2M10 · "36 songs".** `RELEASES.md:11` and the What's new card say 36; the list has 37 titled songs (18 major,
  19 minor). Confirmed by counting.
- **V2M11 · A higher level shows less, in two places.** (a) What else fits here: between Bm7♭5 and Am in A minor,
  Intermediate offers G♯°7, C, Dm, Em, F, G, and Advanced only G♯°7, C, B♭7 (the key's own chords are added only when
  fewer than three named ones are found; `src/view/fits.ts:71`). (b) Way panel, A minor, Am → D: Intermediate
  "Used in i–IV (rock, soul, folk): Dorian vamp. IV has the raised 6th …", Advanced "Down a 5th: the strongest root
  motion …", and the Dorian reading is gone. `fits.ts:46–48` guards against exactly this; `readWay` does not. Nothing
  said is false. Confirmed by running.
- **V2M12 · ♯iv°7 has two spellings in one view.** Blues in F♯: the jazz blues writes B♯°7, the moves list writes
  C°7 and says "the bass climbs B → C → C♯"; in B: E♯°7 and F°7. B♯ and E♯ are right by the letter, and the sentence
  should read B → B♯ → C♯. Pick one (`src/view/bluesMoves.ts`, older text now beside the new form). Confirmed by
  running.
- **V2M13 · Three small things in What else fits here.** (a) A reason written for a triad is given to its 7th chord:
  Am → Fmaj7 "Leading-tone exchange", but with the 7th the E stays and nothing is exchanged (`fits.ts:54`, the
  `kin` match). (b) At Beginner, after G in C major, F and F7 are both offered with the same words. (c) In a blues, V7
  is offered for bar 4 before IV7 ("Up to the V · Down to the IV"): true by name, and not something players do there.
  Confirmed by running.
- **V2M14 · A simplification worth a word.** Ain't Talkin' 'bout Love is shown as `Am F G Am` with "♭VI only passes:
  the song is mostly i and ♭VII", and is then credited for i → ♭VI ("As in Ain't Talkin' 'bout Love"). A passing
  chord is a thin reason to cite the song for that move. By reading.

---

## Checked and found right

**Songs** (chords, numerals, key, mode; from memory unless a source is named): Sweet Child o' Mine (D C G D, tuned
down); You Shook Me All Night Long; I Love Rock 'n' Roll; Crazy Train (A major verse, F♯ minor riff); Black; Creep;
With or Without You; Purple Rain (B♭ Gm F E♭); Pride and Joy; Key to the Highway (I V IV IV I V I V, eight bars);
Breezin'; Canon in D; Stairway to Heaven (solo); Sultans of Swing; Nothing Else Matters (verse); Paranoid;
Hallowed Be Thy Name; Smells Like Teen Spirit (F5 B♭5 A♭5 D♭5); Comfortably Numb; Oye Como Va (A Dorian, Am7 D7);
The Thrill Is Gone (Gmaj7 F♯7 in bars 9 and 10); Still Got the Blues; Slow Dancing in a Burning Room; Minor Swing;
Blue Bossa (bars 5 to 7); Autumn Leaves (G minor as the usual key). Checked on the web: White Room (D minor:
Hooktheory, Musicnotes); Cemetery Gates (F♯m7 Asus2 E5 D6/9, several chord sheets); The Spirit Carries On (published
key D major, Musicnotes); Always with Me, Always with You (the middle part Bm Em F♯sus: fretjam's analysis); Crazy on
You (Am F G in the chorus; the exact order not confirmed). Power chords and sus chords are rightly kept out of the
"As in" lines.

**The new progressions' sentences**, each derived: "Every root falls a 4th" (♭VI ♭III ♭VII IV I); "II is the dominant
of V: its 3rd, the raised 4th, rises a half step to 5"; "One move, up a 4th, made twice"; "IV has the raised 6th,
which ♭VI takes back"; "With ♭III heard as home, the same three chords are vi–IV–I"; the 8-bar blues' bars; the minor
blues with ♭VImaj7.

**Blues:** the four forms in all 12 roots (apart from V2M3); the bars named for I7, IV7 and V7; every guide-tone
statement in the five moves (A7 → D7: C♯ → C, G → F♯; E7 → D7: both fall a whole step; D7 → A7: both rise a half step,
D → C♯ the 4 → 3); ♯iv°7 as bar 6's passing chord to I over its 5th; v7 → I7 as the ii–V into IV; ♭VI7 → V7; ♭II7 as
the tritone substitute; "What else fits here" in a blues names only what the blues' own lists name.

**What else fits here and the way panel:** every reason in the 22 settings is true of the chord offered, V2M13 aside
(backdoor ♭VII7, minor plagal, tritone substitutes including ♭VI7 → V7 as the substitute of V/V, deceptive
resolutions, "Secondary dominant (no 7th)" for an outside major triad a 5th above, the modes' "V7, from outside the
mode"). Voice reasons are given only where theory gives one (leading tone, 7th to 3rd, suspension). The tritone and
guide-tone lines are right in all 50 moves (Dm7 → G7: F stays as the ♭7, C → B; D♭7 → C: F → E, C♭ → C).

**Rhythm:** every pattern keeps downs on the beat and its halves and ups between (checked position by position, in
4/4 and 3/4, the sixteenths too); "Down, down-up, up-down-up" is the standard first strum; the shuffle is 2 to 1, puts
the "and" at two thirds of the beat, swings the sixteenths of a sixteenth pattern and leaves its eighths even; a push
is half a beat early and lands on the swung "and" in a shuffle; "anticipation" is the standard term.

**Shapes by hand:** about 95 grips named as a player would (C7 without its 5th, Bø7 with Dm6/B, Cmaj7/G, D/F♯, D9/F♯,
E7♯9 without its 5th, G5, sus2 and sus4 with their twins, 6th chords against m7 inversions); what spells no chord is
shown as notes. Finger moves between open shapes are the ones taught (C → Am: 1 and 2 stay, 3 moves; E → Am: all three
move one string). The knowledge base's worked numbers hold: C → Am in three shapes is 2, 5 and 13 half steps; G7 → C
on 353433 → 8-10-10-9-8-8 has F's E only an octave higher.

**Files:** key signatures right in major, minor and the four modes (D Dorian 0, A Mixolydian 2 sharps, G♯ minor 5,
E♭ minor 6 flats); a blues is written in its major key; guitar on a treble clef an octave down; string 6 is the low
E; standard tuning, no capo; notes spelled as the chord spells them; a shuffle written straight with the word. An
opened file with a capo or another tuning names the chords by their shapes and says how far off it sounds.

## Not checked

- **No screen.** Nothing was looked at in a browser (`bin/shot`, `bin/ui-check`): layout, what a Beginner actually
  sees of the Chord box in the Blues view, and how the song rows read on the page are taken from the code.
- **Song facts left at "from memory, unchecked":** Every Breath You Take sounding a half step low; the exact order of
  Crazy on You's chorus; A Tout le Monde's second chord; whether The Spirit Carries On's verse is in D throughout;
  Ain't Talkin' 'bout Love and Sweet Child o' Mine tuned down (well known, not looked up). No source was a publisher's
  transcription; the web sources are lesson pages, chord sheets, Wikipedia and Hooktheory.
- **The book's changed figures** (`src/book/figures/`: twelveBars, gripGrid, twoShapes, the torus) and the articles'
  text beyond the changed lines.
- **The Guitar Pro file's contents** beyond key, tuning and capo; the MIDI file; what MuseScore or Guitar Pro actually
  draw from the files.
- **The fingering editor** (`myFingers.ts`, `gripEdit.ts`) beyond its rules as read; `inReach`'s six-fret limit was
  not tried against real stretches.
- **Tips and the guide** beyond the three changed lines; `neckDock.ts` and `main.ts` wording.
- **Lydian, Phrygian and Mixolydian** got two or three settings each, not a sweep.
