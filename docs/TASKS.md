# The reviewer release: decisions and tasks

**The aim** (feedback F7, [ROADMAP.md](../ROADMAP.md)): a version Zahid can send, as a link, to a highly
professional guitarist for early review. It must carry **no known technical mistake and nothing misleading**,
and it must look made for people who love music.

This file is the work queue for that release. Any model can take a task from it. Read
[AGENTS.md](../AGENTS.md) first: it says how to take a task, what proves it done, and when to stop.

- **Evidence.** `b §4` means section 4 of [the second audit](../audits/AUDIT-2026-12-13b.md); `a` is
  [the first](../audits/AUDIT-2026-12-13.md). Each finding
  there has what was seen, the derivation, the fix proposed and the place in the code. Read the finding
  before you start; this file only adds what the task must achieve and the test that holds it.
- **Tier.** Who should take the task:
  - `any`: the outcome is fully given. Any capable coding model.
  - `theory`: the change decides what the app says about music, or how a hand plays. Claude Opus 5.5 or a
    stronger model (Fable or Mythos), or another maker's top model. A smaller model (Sonnet, Haiku), or one
    that is not sure which it is, takes `any` tasks only. Every `theory` result gets a second, independent
    read before the release (RR7.1).
  - `with Zahid`: taste or a teaching judgment. Interactive only, never at night.
- **Waits on.** A decision in the table below. The whole task is not started until that line reads
  **agreed**. Only Zahid makes a line read agreed.
- **Status.** `todo` · `done <date> <task id>` · `shelved: <the question it waits on>` · `moved: <why>` (out of this release by Zahid's word, naming his F item or decision; only he moves a task out). Change it in the
  task's own commit. The task id stands for the commit, whose name begins with it (`git log --grep '^RR2.3'`).
- **Where the test goes.** A pure module (no screen) is tested in `tests/<module>.test.ts`; what only the
  screen shows, in a ui-check scenario (`tools/process/uicheck/scenarios.mjs`). Either is linked from its
  requirement's "Verified by". A new test file needs a row in the alias table at the top of REQUIREMENTS.md.
- **Order.** Milestones in order, tasks in order within one. A task that waits is skipped, not guessed.
- **The end of a milestone.** When its last task is done: `bash bin/test`, `bash bin/ui-check --full`,
  `bash bin/audit`, `bash bin/release-check`; the summary at the top of `docs/BATCH_LOG.md`; then stop. Before
  the next milestone starts, a fresh session (the strongest model at hand, given nothing but the rule) reads
  every sentence, name and shape the milestone changed against CLAUDE.md's *What counts as correct*. What it
  finds is a new finding in the register and a new task here.

### Starting a session

Say one of these to the model. It needs nothing else: CLAUDE.md and AGENTS.md carry the rest.

- **A batch (you are away):** "Batch mode. Read AGENTS.md and follow it. Work through docs/TASKS.md from the
  first task that is `todo`, in order, one commit per task, to the end of milestone RR1. Skip tasks marked
  `with Zahid`. Then do the end of the milestone as TASKS.md says, and stop."
- **Interactive (you are there):** "Read AGENTS.md. Take the next `todo` task in docs/TASKS.md and show me
  the result running before you commit."
- **At night:** put task ids in `docs/NIGHT_QUEUE.md`, one bullet each (`- RR1.3`); `bash bin/nightly` builds
  them, each by the model its tier asks for.
- **The milestone's read:** "Read AGENTS.md and CLAUDE.md. Review audit, as AUDIT.md §1 describes, of
  everything changed since the tag `<the milestone's start>`: every sentence, name and shape, by derivation.
  Change no code. New findings go in audits/FINDINGS.md with a task in docs/TASKS.md."

- `bash bin/release-check` prints how far the release is. `tests/process.test.ts` fails if a finding the
  release must close has no task here, or a task names a finding that does not exist.

## Decisions (Zahid's)

A task that **waits on** decision N is not started until its line below reads **agreed**. The recommendation is what
is what is built; the derivation is given so it can be judged. Numbers 1–10 are the audit's (b §2). **Zahid agreed all
15 on 2026-12-13,** and then named the app Tonnetz (decision 14).

| # | Question | Recommended, and why | Status |
|---|---|---|---|
| 1 | K16: ii° → V shows F → G♯, an augmented 2nd, as a voice's move. | Keep the shortest motion (it is the app's own VL measure, which is locked) and add one line from Intermediate: "F → G♯ is an augmented 2nd. In part-writing F falls to E and the leading tone is reached from above." Standard practice avoids the melodic augmented 2nd between ♭6 and the raised 7. | agreed 2026-12-13 |
| 2 | N2: how a minor key's notes are numbered. | One numbering for notes everywhere: against the major scale, 1 2 ♭3 4 5 ♭6 ♭7 (the guitar and jazz convention, and what the Blues view already uses). No carets. Say once, in the note panel: "numbered against the major scale". Chord numerals in a minor key stay i ii° III iv v VI VII (the classical convention), said once to be a convention. Which numerals a working guitarist expects (III or ♭III) is a question for the reviewer. | agreed 2026-12-13 |
| 3 | K33: the "Key role" lines and note roles taken from the private notes ("return engine", "the doorknob"). | Hide them. Show the standard statement instead: the chord's function, and for a note its scale-degree name and tendency (table in RR4.4). The wording goes to Newton as errata; a line returns only once it is restated in standard terms and checked. | agreed 2026-12-13 |
| 4 | K37, K34: a minor key's dominants. | **V** (major, E in A minor): numeral V, the dominant color, "uses the raised 7th, G♯, the leading tone"; the neck names it the key's V, never "Outside". **v** (Em) and **VII** (G): "no leading tone: a weak, modal pull home", and VII is also "V of III". VI is listed as a stand-in for i, which is why V → VI is the deceptive cadence. | agreed 2026-12-13 |
| 5 | S1, B9: the harmonic-series account of the blues. | One explanation, said as one: "One explanation: a dominant 7th is close to harmonics 4 : 5 : 6 : 7 of its root, which is why it can sound settled. The fretted ♭7 is 31¢ above harmonic 7. Singers, slides and bends can reach the lower pitch." (1000¢ − 968.8¢ = 31.2¢.) "The true ♭7" becomes "the 7th harmonic". Blue notes are pitch areas, not fixed ratios: no ratio is printed as a blue note's edge. | agreed 2026-12-13 |
| 6 | S2: tonal distance (TD). | The definition stays as it is (locked). Where TD is introduced: "TD is this app's own measure. For two notes it is log₂ of the interval's odd limit, Harry Partch's measure of an interval's simplicity; for two chords it adds that up over the voices. It is a model, not a standard unit." Nothing says "by ear" or "what the ear hears". From C, TD₁₂ puts E and A♭ (4.74) nearer than F and G (4.77), which no standard account of chord relations does. | agreed 2026-12-13 (the sentence sharpened the same day, F11) |
| 7 | S3: coined terms. | "The three fundamentals" → "the three roots (I, IV, V)"; "fundamental" only for harmonic 1 of a tone; "the shadow tonic" → "the relative minor"; "the Blues Bend" → "a bend from the 6 toward the ♭7"; "kingdoms", "castes", "return engine", "cousins" dropped. "Fits" and "rubs" stay as plain words, with the standard term given once (chord tone or available tension; avoid note). | agreed 2026-12-13 |
| 8 | G15: the scale of a borrowed ♭VII in a major key. | Chord tones plus the key's own notes (the standard chord-scale derivation). B♭ and B♭maj7 in C: B♭ C D E F G A, **B♭ Lydian**. B♭7 in C: B♭ C D E F G A♭, **B♭ Lydian dominant** (Lydian ♭7). Mixolydian would bring E♭, which neither the chord nor the key has. A minor key's own VII stays Mixolydian (G in A minor). The tests that lock Mixolydian change. | agreed 2026-12-13 |
| 9 | G11: grips with one muted inner string. | Yes, from Intermediate: 3x343x (G7), 3x443x (Gmaj7), 3x333x (Gm7), 7x776x (Bø7). They are the standard shell grips; the fretting finger mutes the 5th string. | agreed 2026-12-13 |
| 10 | G16: the string set triads open on. | The top three strings (3–1), where triads are first taught and where players comp. | agreed 2026-12-13 |
| 11 | What the reviewer release leaves out. | No sound, no progression builder, no share link, no compact Advanced view (U10, LVL-4). Each is told to the reviewer as known and not yet built. All are after the review. | agreed 2026-12-13 |
| 12 | The phone, for this release. | The minimum only: no sideways scrolling, what a tap opens is on screen, names readable (RR6.3). The reviewer is told the app is designed for a laptop screen. A full phone layout comes after. | agreed 2026-12-13 |
| 13 | Draft articles (five today). | Hidden until finished: not listed, not linked. Say less. | agreed 2026-12-13 |
| 14 | The name. "Harmonica" is another instrument, and a guitarist sent the link may expect a harmonica app. | **Tonnetz** (Zahid, 2026-12-13, feedback F9): the map's own name, German for "tone network"; Euler drew the first in 1739. With the subtitle "a map of harmony for guitar" wherever the name shows, since most guitarists will not know the word. | agreed 2026-12-13 |
| 15 | The gate for sending the link. | Zero High findings open; zero Medium findings open against a correctness requirement (THEORY, SPELL, MODEL, SAY, NECK, VOIC, BLUES, and INFO-2, KB-2, DEEP-2); every task below done; a fresh review audit that finds none; Zahid's own look in Safari and on a phone. `bin/deploy` keeps refusing while a High is open. | agreed 2026-12-13 |
| 16 | RNB3: borrowed chords other than ♭VII (the fresh read of RR3). | The derivation decision 8 uses for ♭VII, everywhere: the chord's tones plus the key's own notes where they make a scale players use. E♭ and E♭maj7 in C: E♭ Lydian (E♭ F G A B♭ C D), not E♭ Ionian, whose A♭ neither the chord nor the key has; Gm and Gm7 in C: G Dorian (the key's E), not G Phrygian. A♭ (♭VI) and Fm (iv) stay as now: the key's notes make no scale players use there. The other convention takes the source key's notes (C minor: E♭ Ionian, G Phrygian); both are taught, and one should hold throughout. The other convention is in the `chordScale` article, one ⓘ from the panel. Cm, the parallel key's own home chord, keeps C minor's scale. | agreed 2026-12-14 (Zahid: "your recommendation makes sense"; the other convention for further reading in the KB) |
| 17 | RRA1: the figure on screen is TD₁₂, the sentence beside it defines pure TD (C → E: 4.74 shown, 6.97 by the sentence). | Every figure shown is labeled **TD₁₂**; plain "TD" means the pure measure only. The main screen says no more than that it is the app's own measure, on the frets; the definition and the difference (the fret cannot tell G♯ from A♭) are one ⓘ away, in the `td` article. This replaces decision 6's "the sentence wherever TD is introduced": the sentence stays in the article. | agreed 2026-12-14 (Zahid, feedback F12) |
| 18 | RRB6: *Blues basics*, a harmonics account, is offered at Beginner. | Keep it at Beginner (Zahid: the harmonic series is what lifted him out of the beginner phase; it can spark the curiosity that carries a learner on). The finding is declined. The plain statement still comes first (GOALS, principles of G1), and each statement is hedged as RR4.2 and RR4.7 word it. | agreed 2026-12-14 (Zahid, feedback F13) |
| 19 | RSA11: in a minor key Beginner reads "the 3 chord (III)" for a chord whose root the map labels ♭3. | Say "the ♭3 chord (III)", "the ♭6 chord (VI)", "the chord on the ♭7 (VII)" and "the chord on the raised 7th (vii°)", so the words match the map's note numbers (decision 2) and the classical numeral stays in brackets. The other choice keeps the words by the numeral. | agreed 2026-12-14 (Zahid: "go with the proposed wording") |
| 20 | RSB12: at Beginner the map shows P, R and L badges, and the panel's rows no longer carry the letters. | The row shows its letter at Beginner too, beside the plain words ("P · Same root, other mood"): one convention everywhere, and the words explain the letter. The other choice takes the badges off Beginner's map and rewords the tip and the popup. | agreed 2026-12-14 (Zahid) |
| 21 | R7E7: the key's own chords carry a second, enharmonic name on the map at Intermediate ("E♭ / D♯ (I)"), a locked label. | The key's own chords show the key's spelling only; chords outside the key keep both names. | agreed 2026-12-14 |
| 22 | R7E11: the minor key's v and VII are painted "dominant: pulls home". | Full dominant: V (and vii° on the raised 7th). A softer tint, in minor keys only: v (the minor dominant) and VII (the subtonic chord). Legend: Beginner “tension: pulls home” / “a gentler pull home”; Intermediate “dominant (V): tension, pulls home” / “v, VII: a softer pull, no leading tone”; Advanced “dominant (V): leading tone 7̂→1̂” / “minor dominant v, subtonic VII: no leading tone”. C major's legend unchanged | agreed 2026-12-14; rule checked by Fable in the musician’s role |
| 23 | R7D14, R7C12: far chords carry numerals no analyst writes (♭I, ♯i, ♭IV), changing with the key. | A numeral follows the root's pitch class, quality and mode, never a map node's spelling, and is shown only for the standard chords: diatonic, mixture (i ii° ♭III iv v ♭VI ♭VII in major; V vii° IV ii I in minor), ♭II, secondary dominants and leading-tone chords, augmented sixths, subV7, the chromatic mediants of I (III VI ♭III ♭VI; ♭iii ♭vi at Advanced). Anything else has no numeral: a plain name and its relation (the slide, a chromatic mediant, a tritone away; a dominant 7th names its target, never V7/♯i). The raised-6th diminished chord in minor: not shown until a standard source is checked | agreed 2026-12-14; rule checked by Fable in the musician’s role |
| 24 | R7F9: 11th and minor 13th chords get no shape. | Offer the grips players use, the 3rd left out of an 11th, and say so. | agreed 2026-12-14 |
| 25 | R7C11: in minor, Beginner's plain degree (from the major scale, decision 19) and the numeral beside it count from different scales. | Beginner: the plain degree only, on the map and in the panel. Intermediate, minor keys, where the counts differ (III, VI, VII): the numeral then the Beginner's words (“G: VII, the chord on the ♭7”), and one ⓘ line: the classical count and the jazz/pop count (♭III ♭VI ♭VII) are both conventions. Advanced: the numeral alone, the same ⓘ line. (Writing ♭III ♭VI ♭VII in minor everywhere is a separate decision, not taken) | agreed 2026-12-14; rule checked by Fable in the musician’s role |
| 26 | Numerals in minor keys counted the classical way (III VI VII) beside notes counted against the major scale (♭3 ♭6 ♭7), which needed bridge text. | One count on screen, the guitarist's and jazz count against the major scale, for notes and chords: i ii° ♭III iv v ♭VI ♭VII in minor (V, vii° on the raised 7th). The classical count is in the knowledge base. Beginner's map keeps its numerals as marks, as every level shows them. No text bridges two counts or two levels. | agreed 2026-12-14 (Zahid: "stick to one way, the best modern way") |
| 27 | RR2F12: the Blues panel shows numerals (I7 IV7 V7) at Beginner, where decision 25 shows the Key view's plain degree only. | Keep them. "One, four, five" is how the blues is taught from the first lesson, and the counts agree in a blues (no minor-key mismatch). Decision 25 is about the Key view's minor-key degrees; the Blues view is the exception, written down. | agreed 2026-12-15 (Zahid: "agree to all the recommendations") |
| 28 | RR2F16: a minor chord's form is called "E shape", "A shape" (Am 577555 "in its E shape"). | "Em shape", "Am shape", "Dm shape" for a minor chord's form, the players' name; "E box" stays the name of the place. The `boxes` article changes with it. | agreed 2026-12-15 |
| 29 | RR2A4: the root-position diminished triad on string sets 6–4 and 5–3 (B–D–F at 7–5–3, five frets) is not drawn. | Draw it like every other inversion (VOIC-4: every inversion on every set), with a short stretch note: "a five-fret stretch near the nut, easier higher up" (B° at 7–5–3 on strings 6–4, 14–12–10 on 5–3). | agreed 2026-12-15 (Zahid: "I definitely have seen players play with such stretch") |
| 30 | RR2D19: the app's own cadence labels ("Rock cadence", "Pachelbel step", "Aeolian rise") read as textbook terms. | Lower-case the app's own labels, no capital "Cadence" ("rock cadence (V–IV–I)", "Pachelbel step"), and one ⓘ line that "Mixolydian", "subtonic" and "Aeolian cadence" are names from rock and pop analysis, not the common-practice textbooks. The two wording slips in D19 are fixed with it. | agreed 2026-12-15 |
| 31 | RR2D20: a home minor-major 7th (AmMaj7 in A minor) is given harmonic minor only. | Name melodic minor ("jazz minor") first, the jazz player's choice: its 6th is a whole step above the 5th, where harmonic minor's ♭6 is a half step above it and rubs (an avoid note); with melodic minor the 9, 11 and 13 are all available. Harmonic minor stays as the second scale. | agreed 2026-12-15 (Zahid: "I myself would love to learn about" it) |
| 32 | RR2D11 (second half): F/G and Dm7/G in C are read as "In C major" and nothing more. | Read a major triad or m7 over the note a whole step above its root as the sus dominant on the bass: Dm7/G = G C D F A = G9sus4, F/G = G11 (no 5th); "V9sus4 in C major: the dominant without its leading tone, a softer pull home", resolving to I directly or through V7 (Gsus → G7 → C). | agreed 2026-12-15 |
| 33 | F31: how the book shows its levels. | The story unmarked; "Intermediate" and "Advanced" sections in the flow, marked; a section above the reader's level folded to its heading and a one-line teaser, one click to open; "Open everything"; "The math" a strand of its own, closed at every level until opened; a higher level adds, never corrects. | agreed 2026-12-15 (Zahid: "yes to all") |
| 34 | F31: the book's frame and stance. | Each chapter: You'll need, After this you can, the story, one worked example, Ear / Neck / Map exercises with level marks, summary, key terms; a lookup with two doors (A–Z, "Reading the symbols"). Harmonics is the spine; every claim is one of three kinds, labeled "Worked out · Hearing research · Practice"; research names and figures printed only once checked. | agreed 2026-12-15 |
| 35 | F31: chapters added. | 3 "Many strings, one note" (fusion), 12 "The fourth note" (four-note chords), 13 "The key with two movable notes" (minor); 22 chapters and 2 breakouts (docs/BOOK_OUTLINE.md). | agreed 2026-12-15 |
| 36 | F31: numerals in the book. | The book teaches Roman numerals in its story from Chapter 9, at every level: "a good way for Beginners to learn already". The app's Key panel keeps decision 25 for now. | agreed 2026-12-15 (Zahid) |
| 37 | F31: the app's own harmonics text follows the book (decisions 5, 18 worded "One explanation"). | Rewritten to the book's stance, as its own task, each claim of its kind. | agreed 2026-12-15 |
| 38 | The reviewer release. | The whole outline written as the book: readable, illustrated where it helps, never a wall of text; linked both ways with the app's views; with the laptop layout (F33). That is the first release for the reviewer. | agreed 2026-12-15 (Zahid) |
| 39 | The knowledge base and the book: two places to read (the reference list on the left, the book on the start page). | **The knowledge base is the book** (Zahid, F38). The drawer's left panel is the book's explorer: parts, chapters, and each chapter's sections; at its end the lookup (the A–Z of terms, "Reading the symbols", "The intervals at a glance"). Every ⓘ "More" and every link in the app opens the book at the section that tells it (the folded level section opened if that is where it is). A reference article lives on only as its term card in the lookup (its title and summary); its story is the chapter section that absorbs it, named per article. A test fails on any link in the app that does not land on a section or a term. | agreed 2026-12-15 (Zahid: "KB == Book") |
| 40 | The map first appeared in Chapter 8: a player reads seven chapters of physics before the book says what the app shows (Zahid). | A tour opens the book, "Start here · From a string to the map" (one sitting, ~1,200–1,500 words, figures the book has): harmonics, 4 : 5 : 6, the two nearest relatives, the map's two directions, three chords make the scale, reading the map, Try it. Later chapters deepen and never repeat it: "the tour shows; the chapter proves, names and bounds". Step 2, after Zahid reads the tour: the tuning thread (Chapters 4, 6, 7, the fold half of 8, breakout A) moves to a Part "The frets' bargain" before the neck; the harmonics stay up front (F31). | agreed 2026-12-15 (Zahid: "yes", step 1 first) |
| 41 | TD₁₂ between chords of different sizes (a triad and a 7th chord): one-to-one linking is undefined (Fable, F48; Zahid and Claude, 2026-12-17). | The covering rule with the sum: each note of the larger chord gets one partner in the smaller; a shared note is its own partner; every note of the smaller chord is used (a note may double, as in four-part writing; "every note of each chord lies on some voice" is the form of a voice leading between chords of different sizes in Tymoczko: “each pitch of each chord appears in at least one pair”, Scale Theory, Serial Theory and Voice Leading, Music Analysis 27/1, 2008, p. 4, read 2027-01-01; his measure is distance moved, not this one); the least sum. Equal sizes: TD₁₂ unchanged. Symmetric. Adding a note seldom lowers it, and by little (brute force over the dominant, major and minor 7th chords against triads lacking the 7th: 36 of 648 pairs, 1 in 18, at most 0.41; claimed "never" at first, by Claude and Fable, and disproved), where the mean per note falls in 65 % (G7 → C 1.20 against G → C 1.59). Across sizes it is symmetric but not a metric (the triangle rule fails in 960 of 216,000 triples of triads and 7th chords; never between major and minor triads). Holding shared notes stays a stipulation (the prices break the triangle rule: 2.37 + 1.60 < 4.04). Doubling onto held notes allowed (Zahid's question, 2026-12-17; an "exclusive" variant was weighed and dropped: a rule plus an exception, and G7 → C 6.38 against G → C 4.77). Before chords of different sizes are colored, check the bands (5.5, 7.5), set on triad pairs. Built when a feature first needs it. | agreed 2026-12-17 (Zahid: "yes, lets go"; checked by Fable) |

## RR0 · Ground

### RR0.1 · — · Agree the decisions above
**Tier:** with Zahid · **Status:** done 2026-12-13 (all 15 agreed by Zahid in the chat)
- He answers "agree" or names the numbers to change. Each line's Status becomes `agreed <date>`, and the
  finding's status in the register changes from `decision N` to `open`.

### RR0.2 · — · Commit the process and this plan
**Tier:** with Zahid · **Status:** done 2026-12-13 RR0.2
- One commit on `key-story`, made when Zahid asked for the handover.
- Still his, and optional: `chmod +x bin/*` once (until then every script runs as `bash bin/<name>`), and
  `bash bin/nightly --install` to run the night queue at 03:30.

## RR1 · True statements

Text on screen and in the articles that is false today. Mostly wording; the right statement is given.

### RR1.1 · K27, K28 · A chord's resolution lines name only what the chord has
**Tier:** theory · **Status:** done 2026-12-13 RR1.1
- **Wrong today:** "Imaj7 → vi7 … the 7th becomes the new chord's 5th"; the three lines written for a major
  7th are shown for 6, add9 and maj9 chords ("its 7th … is held" of a chord with no 7th).
- **Outcome:** each line is built from the two chords' notes. Cmaj7 → Am7 reads "three notes stay; the 7th
  steps down to the new root" (C E G stay; B falls a whole step to A). A line never names a chord member the
  chord lacks, and "stays" is said only of notes both chords hold.
- **Test:** for every chord type in the resolution table, on all 12 roots: every member a line names is in
  the chord, and every note it says stays is in both chords.
- **Evidence:** b §4.

### RR1.2 · H1, H2, H3 · Three ⓘ facts
**Tier:** theory · **Status:** done 2026-12-13 RR1.2
- **H1:** the two keys named are the chord's own key (where a major triad is I, a minor triad vi) and the
  next key clockwise on the circle of fifths. For Am: C and G (they differ by one note, F and F♯). For C: C
  and G. **Test:** for all 24 triads the two keys named differ by exactly one
  note and both contain the triad.
- **H2:** "In A, all three roots are open bass strings. In E, two are, and B7 is an easy open chord."
- **H3:** in a minor key the arc is the same seven notes, counted from its own tonic: A minor is F C G D A E B,
  four fifths below the tonic to two above. One step clockwise is E minor (one more sharp), one step back is
  D minor. **Test:** in all 12 minor keys the neighbor named is the minor key a fifth above.
- **Evidence:** b §10.

### RR1.3 · KB5 · Key basics: where ii's D comes from
**Tier:** any · **Status:** done 2026-12-13 RR1.3
- **Outcome:** "ii, Dm, needs its D a 5th under A: 10/9" (5/3 ÷ 3/2 = 10/9, 182¢), a comma (81/80) under
  the 9/8 D that V needs. The interval's name is computed from the two ratios, not typed.
- **Test:** the widget's interval name agrees with its ratio in every key.
- **Evidence:** b §9.

### RR1.4 · M1 · The key's diminished chord, spelled from the key
**Tier:** any · **Status:** done 2026-12-13 RR1.4
- **Outcome:** the label's root is the key's own scale note (the 7th of a major key, the 2nd of a minor
  key), which is the first note of the tritone label beside it. E major: D♯°. F♯ major: E♯°.
- **Locked:** the chord name the core returns for this label is compared with `golden/`. Leave it as it is.
  Change only what the map draws: take the root from the tritone's first note, which the core already
  returns spelled right. `npm run check` still agrees 100 %.
- **Test:** in every key the app offers, the label drawn has the tritone label's first note as its root (a
  ui-check scenario over the 24 keys with the scale boundary on, or a unit test if the label is built in a
  pure function).
- **Evidence:** b §5.

### RR1.5 · KB6, KB-bends, KB-upperTriads, KB-voicings, KB-boxes, KB-majorPentatonic, KB-blue3, KB-avoidNote · Guitar facts in the articles
**Tier:** theory · **Status:** done 2026-12-13 RR1.5
- `keyNeck`: in G major's C box (frets 7–10) Bm is 799777, the **E-shape** barre. The A-shape Bm, x24432, is
  in G major's E box. Fix the code comment that repeats the error.
- `bends`: a full bend raises a note a whole step, to the pitch **two frets** up; a half bend, one fret.
- `upperTriads`: Am over **Dm7** adds the 9th (Dm9). Over a bare D bass it has no 3rd (Am/D).
- `voicings`: 355433 is G's **E shape**. G's A shape is the barre at fret 10, x-10-12-12-12-10.
- `boxes`: "one common numbering", not "most guitar methods". Check the frets it gives against the app.
- `majorPentatonic`: "Play the A minor pentatonic shape three frets lower and it is A major pentatonic." The
  notes are those of F♯ minor pentatonic, and the root A now lies under the fourth finger, not the first.
- `blue3`: the major 3rd, 400¢, is fret 4. Fret 3 is the ♭3.
- `avoidNote`: on a dominant 7th the ♭9 and ♭13 are tensions in common use, not avoid notes; its avoid note
  is the 11. The summary names its subject ("An avoid note is …").
- **Test:** a table of the grips the articles name (chord, frets, shape), each checked against the voicing
  code; the wrong phrases above are asserted gone.
- **Evidence:** b §9.

### RR1.6 · KB7, KB-tritone, KB-td, KB-tdNumber, KB-readingMap, KB-circle, KB-harmonics, KB-fit · Numbers and the model in the articles
**Tier:** theory · **Status:** done 2026-12-13 RR1.6
- Every number is **computed from the app's own core** before it is written. Nothing is typed from memory.
- `fit`: the rule the app applies is harmonics 1, 3, 5, 7 and 9 of the chord's root (its root, 5th, 3rd, ♭7
  and 9th). State that rule. Describe the three marks the screen has (✓, ~, X), and say that harmonic 3 is the
  chord's 5th and harmonic 5 its 3rd.
- `tritone`: name the size of the band the map actually draws (find the two lattice points it joins).
- `td`: TD takes its own smallest pairing of the voices, not VL's. Give both values the screen can show (pure
  and 12-TET) for the worked example.
- `readingMap`: an example that is near for the hand and far in the model, by the app's numbers (C → Fm: VL 2).
  Remove "the torus is the fretboard's own shape": a neck that repeats every 12 frets is a circle of 12 notes.
- `circle`: twelve pure fifths **overshoot** seven octaves by the Pythagorean comma (23.5¢). The syntonic
  comma is 21.5¢ wherever it is given.
- `harmonics`: the first overtone is the 2nd harmonic.
- **Test (new, requirement KB-3):** every ratio in an article that has cents beside it agrees with
  1200·log₂(p/q) to the precision printed; every TD and VL quoted is what the core returns.
- **Evidence:** b §9.

### RR1.7 · KB-summaries, KB-readings, S4, H6 · Nothing unsourced or misdirected
**Tier:** theory · **Status:** done 2026-12-13 RR1.7
- No text a user reads cites the book, the private notes or a developer path; the page's description is
  rewritten. `bin/audit`'s `never-shown` check passes with no finding.
- Every article summary (it is the ⓘ's tooltip) is one sentence that names its subject and is true on its
  own. "The minor pentatonic is 1 ♭3 4 5 ♭7: five notes of the minor scale."
- `readings`: "the relative minor", not "the shadow tonic".
- An ⓘ opens the article about the thing it sits beside. Where no article fits, it has no "More" link.
- **Test:** each summary contains its article's subject; each ⓘ's article is the one named for its section.
- **Evidence:** b §9, §10, §11.

### RR1.8 · H7, H8, H9, B10 · Tooltips, facts and tips
**Tier:** theory · **Status:** done 2026-12-13 RR1.8
- P, R, L say what they are: "P: parallel (C → Cm)", "R: relative (C → Am)", "L: leading-tone exchange
  (C → Em)".
- VL: "how many half steps the notes move in all". Not "how far the fingers move". (TD's tooltip is RR4.1.)
- G7 → C in A minor is not "from outside the key": G7 is in A natural minor.
- The comma is 21.5¢ everywhere.
- Tips: "Every movable **major** chord shape is one of five open chords." "Sweet Home Alabama is usually heard
  as D Mixolydian; some hear G major." The Simpsons line is removed (its mode is argued over): say less, and
  do not put another song in its place from memory.
- Blues: the ⓘ and the tip describe the three marks the panel has (✓ fits, ~ the blue note, X rubs).
- **Test:** the wrong phrases asserted gone; the P, R, L tooltip built from the move's own data.
- **Evidence:** b §8, §10.

### RR1.9 · K31 · Wording in the move tables
**Tier:** theory · **Status:** done 2026-12-13 RR1.9
- The tritone-substitute line compares the right notes: "the same tritone as F7's, A and E♭ (written D♯ in
  B7)". It quotes the chord at hand, never G7's as a fixed example.
- Minor, V7 → VI: the leading tone rises to the tonic note as before; it is the bass that goes to ♭6.
- "iv–V": V is the key's dominant, with the raised 7th. It is not borrowed.
- "Leaves the key behind" is said only of a move that lands outside the key.
- "It borrows a note" counts the notes: A♭ in C brings two (A♭ and E♭).
- "V → IV" is never called a way "home": the row lands on IV.
- "Read G7 as its own home" → "G7 on its own, in any key". "Round the circle" → "around".
- **Test:** for the tritone line, the two pitches named are the chord's own 3rd and 7th in every key
  (compared by pitch: E♭ and D♯ are one).
- **Evidence:** b §4 (K31, and "Wording in the move tables" under K36).

### RR1.10 · KB-drafts · Draft articles are hidden
**Tier:** any · **Waits on:** decision 13 · **Status:** done 2026-12-13 RR1.10
- **Outcome (requirement KB-4):** a draft is not listed, not linked from a help card or an ⓘ at any level,
  and not opened by its address.
- **Test:** no draft's id in any list or link the app builds.
- **Evidence:** b §9.

### RR1.11 · — · The name: Tonnetz
**Tier:** any · **Status:** done 2026-12-13 RR1.11
- **Outcome (decision 14):** the header and the page's title read "Tonnetz", with the subtitle "a map of
  harmony for guitar" beside the name in the header and in the page's description. "Harmonica" is shown
  nowhere. The names under which settings are kept in the browser do not change (a user's settings survive).
- One sentence where the app introduces itself (the knowledge base's start, or the map's own article):
  "Tonnetz is German for 'tone network', the name of this kind of map. Leonhard Euler drew the first one in
  1739." Nothing more about its history unless it is checked against a source.
- **Test:** ui-check `first-load` asserts the name and the subtitle; "Harmonica" joins the never-shown list
  in `audit.json`.

## RR2 · No nonsense, and one rule

What the app derives. Each needs a sweep over every key and level as its test.

### RR2.1 · K38 · Notes that spell no named chord get their notes and intervals only
**Tier:** theory · **Status:** done 2026-12-13 RR2.1
- **Outcome (requirement SAY-1):** no numeral, no role, no "where it goes" for a set of notes the app cannot
  name. C D♭ D and E A D G B show their notes and intervals and stop.
- **Test:** ui-check `typed-says-less` passes (it fails today on this finding). A unit sweep: every 3- and
  4-note set on C that has no named type yields no numeral, role or move.
- **Evidence:** b §14.

### RR2.2 · K40, K42 · A role is shown only where its premises hold
**Tier:** theory · **Status:** done 2026-12-13 RR2.2
- **Outcome (requirement SAY-3):** "secondary dominant" needs a major 3rd and no major 7th. A chord whose
  type the panel does not know gets no role from its root's triad. A bass note that is not in the chord
  removes the role and the cadence rows written for the plain chord (G7/C♯ is not "V7 → I, authentic").
- **Absence is shown as absence.** The app never says "no standard role" or "nothing leads here": that is a
  claim too, and it was false of C♯°7. It shows the facts and no role line.
- **Test:** every chord type the Chord box accepts, on 12 roots, in C major and A minor: no role line names
  a quality the chord lacks. SAY-3 gets this as its automated test.
- **Evidence:** b §14.

### RR2.3 · K39 · A diminished 7th is read by where its notes lead
**Tier:** theory · **Status:** done 2026-12-13 RR2.3
- **The theory:** a diminished 7th is four notes a minor 3rd apart, so each of them can be a leading tone:
  the chord is vii°7 of the four chords whose roots lie a half step above its notes. There are only three
  such chords, each with four names: C♯°7 = E°7 = G°7 = B♭°7 (C♯ E G B♭), leading to D, F, A♭ and B.
- **Targets:** the major and minor triads of the home key (in a minor key, V too) whose root is a half step
  above one of the chord's notes. A diminished triad is never a target. In C major, C♯ E G B♭ has two:
  Dm (ii) and F (IV).
- **Outcome:** one row per target, in the key's order, each naming the spelling that leads there: "as
  C♯°7: vii°7 of ii → Dm", "as E°7: vii°7 of IV → F". If the root typed is itself the leading tone of a
  target, that row comes first. The chord's name stays as typed (G°7 stays G°7). A target that is the tonic
  reads plain "vii°7" (B°7 → C in C major; G♯°7 → Am in A minor, where it is the key's own leading-tone
  7th). With no target in the key: no role, no rows, the notes and intervals only.
- Never "Mixolydian v", never "no standard role" (both are in the code today: search for the phrases). The
  common-tone diminished is left out on purpose: say less.
- **Test:** in every key, a diminished 7th typed on each of the 12 roots: the four spellings of one chord
  list the same targets; in C major C♯°7 and G°7 both list Dm and F; in A minor G♯°7 lists Am.
- **Evidence:** b §14.

### RR2.4 · K41 · The spelling typed is the spelling shown
**Tier:** any · **Status:** done 2026-12-13 RR2.4
- **Outcome:** C♭ stays C♭ (IV of G♭ major). Double sharps and flats can be typed as two signs ("F##dim7",
  "Ebb"). C2, C4 and C7+ are refused with a hint ("write Csus2 or Cadd9").
- **Test:** unit tests on the chord reader; ui-check `type-chord` extended.
- **Evidence:** b §14, b §4 (K36).

### RR2.5 · K37, K34 · A minor key's dominants, treated one way
**Tier:** theory · **Waits on:** decision 4 · **Status:** done 2026-12-13 RR2.5
- **Outcome:** as decision 4, the same on the map, in the panel and on the neck. The avoid ring shows over
  V7. V's scale in a minor key is Phrygian dominant (the 5th mode of harmonic minor).
- **Test:** in all 12 minor keys: V has its numeral and the dominant color on the map; the neck never says
  "Outside" of it; the panels of v and VII say "no leading tone"; requirement THEORY-2 gets this test.
- **Evidence:** b §4.

### RR2.6 · N3, N4, N2 · A note is named as it was clicked, and numbered one way
**Tier:** theory · **Waits on:** decision 2 for the numbering · **Status:** done 2026-12-13 RR2.6
- **Outcome:** the note panel's title and chord list use the name shown where the user clicked (C♯ in a
  blues in A, never D♭). The other spelling is the "also" line from Intermediate. The heading's degree and
  the description's degree are the same number.
- **Test:** every note drawn on the map, in every key and in the 12 blues keys: the title equals the label
  clicked, and one degree appears in the heading and the description.
- **Evidence:** b §6.

### RR2.7 · M2 · On the circle of fifths every name picks its own chord
**Tier:** any · **Status:** done 2026-12-13 RR2.7
- **Test (ui-check, new):** in every key, a click on each chord name of the circle opens the panel of that
  chord. Today "G (V)" in C opens Em.
- **Evidence:** b §5.

### RR2.8 · K29, K30, M4, M5 · One spelling rule everywhere
**Tier:** theory · **Status:** done 2026-12-13 RR2.8
- **The rule:** a chord of the key takes its letters from the key's scale. A chord from outside is spelled
  from what it does: a secondary dominant from its target (V of vi in C is E, with G♯), a borrowed chord from
  its degree (♭VI), a tritone substitute a half step above its target. Where that root would be a double
  flat or sharp, or F♭, C♭, E♯ or B♯ outside a key that has it, the player's name is used (A7, not B𝄫7), as
  "What leads here" and the Blues view already do.
- **Outcome:** no section lists one chord twice under two spellings (rows are matched by pitch). A second
  name on the map carries no degree. The Advanced hover measures a note from the key's tonic, and "a comma"
  is said only of 21.5¢.
- **Test:** ui-check `sweep-duplicates` and `sweep-spelling` pass in all 24 keys (both fail today on these
  findings).
- **Evidence:** b §4, §5.

### RR2.9 · K32 · Borrowed ♭VI and ♭II say where they go
**Tier:** theory · **Status:** done 2026-12-13 RR2.9
- **Outcome, from Intermediate:** ♭VI → V; ♭VI → ♭VII (→ I); ♭VI → I; ♭II → V.
- **Test:** in every major key the panels of ♭VI and ♭II list these rows at Intermediate and Advanced.
- **Evidence:** b §4.

### RR2.10 · K16 · The augmented 2nd in ii° → V
**Tier:** theory · **Waits on:** decision 1 · **Status:** done 2026-12-13 RR2.10
- **Outcome:** as decision 1. **Test:** in every minor key the line appears on ii° → V and on no move
  without an augmented 2nd.
- **Evidence:** a; b §2.

### RR2.11 · N5 · Tuning detail at the right level, from the right point
**Tier:** theory · **Status:** done 2026-12-14 RR2.11
- **Outcome:** pure ratios and cents in the note panel are Advanced only. The ratio comes from the lattice
  point clicked, not the pitch class: the D of ii reads 10/9, 182¢.
- **Test:** no "¢" in a Beginner or Intermediate note panel; the two Ds of C major read 10/9 and 9/8.
- **Evidence:** b §6.

### RR2.12 · T1 · Tests that take the book as their authority
**Tier:** theory · **Status:** done 2026-12-14 RR2.12
- **Outcome:** each of the three blocks is derived from standard theory (show the derivation in the test's
  comment), then renamed for what it asserts. Comments that say "the book's rule" go the same way.
  Anything that does not hold is a new finding, not a silent change.
- **Evidence:** b §14, §11 (S4).

### The fresh read of RR2 (2026-12-14)

Two independent passes (Fable 5.2, given the rule and the changed code only): `audits/review-rr2-a.md` (chord
panel, neck) and `audits/review-rr2-b.md` (map, circle, note panel). Each High is fixed at once; the Mediums are
the tasks below; the Lows (RA21, RA22, RA24, RA25, RB7–RB10) wait for after the review.

### RR2.13 · RB1 · A minor key's own double sharp is its first name
**Tier:** any · **Status:** done 2026-12-14 RR2.13
- **Outcome:** C𝄪 (7), the raised 7th of D♯ minor, and F𝄪 (7) of G♯ minor lead, on the map and in the panel; D♯
  minor's Picardy 3rd is F𝄪 (3). A plain name over a lattice detour carries no degree.
- **Test:** homeMap SPELL-1 (the leading tone and the Picardy 3rd in all 12 minor keys); ui-check map-note-names.

### RR2.14 · RA1 · The German 6th only on ♭VI7
**Tier:** theory · **Status:** done 2026-12-14 RR2.14
- **Outcome:** no Ger+6 row on VI7 of a major key (A7 in C is V7/ii); on ♭VI7 the line spells the chord from ♭6.

### RR2.15 · RA2 · No cadence onto a diminished chord on the tonic
**Tier:** theory · **Status:** done 2026-12-14 RR2.15

### RR2.16 · RA3 · A tritone substitute a letter above its target, in minor too
**Tier:** theory · **Status:** done 2026-12-14 RR2.16
- **Outcome:** subV7/III in A minor is A♭7; the raised 7th's letter is taken only by the leading-tone chords.

### RR2.17 · RA4 · "Harmonic minor" only for the harmonic minor scale
**Tier:** theory · **Status:** done 2026-12-14 RR2.17

### RR2.18 · RA5 · No scale with two names on one pitch
**Tier:** theory · **Status:** done 2026-12-14 RR2.18

### RR2.19 · RA6 · A borrowed °7 is not the key's predominant
**Tier:** theory · **Status:** done 2026-12-14 RR2.19

### RR2.20 · RA7 · Half- and fully diminished 7ths: the right keys
**Tier:** theory · **Status:** done 2026-12-14 RR2.20

### RR2.21 · RA8, RA9, RA10, RA13, RA19 · A role, a line or a move only where its premises hold
**Tier:** theory · **Status:** done 2026-12-14 RR2.21
- **Outcome:** lines written for a triad are not given to its 7th, sus or augmented forms (D♭7 in C is not a
  Neapolitan; Csus4 is not home; the ♭VI rows only on a ♭VI triad); a major 7th chord is not a dominant.
- **Test:** a chordRead sweep of every row's premises over the 24 keys and the panel's chord types.

### RR2.22 · RA11, RA18, RA23 · Where it goes: the backdoor, and the order
**Tier:** theory · **Status:** done 2026-12-14 RR2.22

### RR2.23 · RA12, RA14, RA17, RA20 · Numerals, voice lines and words after a respelling
**Tier:** theory · **Status:** done 2026-12-14 RR2.23
- **Outcome:** a respelled chord's numeral, voice line and text use one spelling; an augmented 2nd is named only
  where the spelling the user sees makes one; vii° → I's text matches its voice line.

### RR2.24 · RA15, RA16 · The key's own °7 on another root, and a 7sus4's scale
**Tier:** theory · **Status:** done 2026-12-14 RR2.24

### RR2.25 · RB2, RB3, RB4 · The circle of fifths in minor keys
**Tier:** theory · **Status:** done 2026-12-14 RR2.25
- **Outcome:** the leading tone named as the 7th, the major dominant numbered V, and no pure pitch on the rings
  (they close only in 12-TET), or one line that says so.

### RR2.26 · RB5, RB6 · The Advanced hover and the chords that hold a point
**Tier:** theory · **Status:** done 2026-12-14 RR2.26
- **Outcome:** the hover reads like the panel (ratio folded into the octave); a chord holds the note only as
  spelled at that point.

## RR3 · True on the neck

A professional guitarist checks this first. Every shape is one a hand holds and a player would choose.

### RR3.1 · G4 · Standard open chords are offered
**Tier:** theory · **Status:** done 2026-12-14 RR3.1
- **Outcome:** an open string between fretted notes is not treated as lying under a barre. These grips are
  produced, and lead at the nut: x02020 (A7), 320002 (Gmaj7), xx0202 (D6), 022020 (Em6), 020200 (E7sus4),
  x20202 (Bm7), xx0101 (D°7), 200232 (D/F♯).
- **Test:** each of the eight is the first choice in a box at the nut; no chord type is left with "no shape
  fits" at the nut where a standard open grip exists.
- **Evidence:** b §7.

### RR3.2 · G5 · No fingering a hand cannot hold
**Tier:** theory · **Status:** done 2026-12-14 RR3.2
- **Outcome:** a barre shape with fretted notes two or more frets past the barre on both the bass side and
  the treble side is refused: 875557 for Cmaj7 (a barre at 5, with 8 and 7 below it and 7 above) and 431113
  for A♭maj7. The top-string form is shown in its place.
- **Test:** over every chord of every key (triads and 7ths) in each of the five boxes, and the 21 chord
  types on 12 roots, no shape breaks that rule; requirement VOIC-1 gets this sweep.
- **Evidence:** b §7.

### RR3.3 · G6, G12 · A shape is named from where its roots lie
**Tier:** theory · **Status:** done 2026-12-14 RR3.3
- **The rule (CAGED):** the roots of each shape lie on fixed strings. E: 6, 4, 1. D: 4, 2. C: 5, 2. A: 5, 3.
  G: 6, 3, 1. A partial grip takes the name of the full shape it is part of.
- **Outcome:** xx3211 (F), xx5433 (G) and xx7555 (Am) are the E shape; xx0232 is the D shape. A box label
  always names the shape drawn in it, whatever was picked before.
- **Test:** those four by name; a ui-check walk (new): pick a chord's second shape, then another chord, then
  "All boxes": every label equals the name of the shape drawn.
- **Evidence:** b §7.

### RR3.4 · G7, G14 · The Blues view's scales
**Tier:** theory · **Status:** done 2026-12-14 RR3.4
- **Outcome:** where the Blues view names a chord's own scale it is that chord's Mixolydian (A7: A
  Mixolydian; D7: D Mixolydian; E7: E Mixolydian), the chord-scale convention, shown beside the pentatonic
  and blues scales that players mostly use over all three chords. It is never derived from A minor. The major pentatonic is drawn in its own five boxes (those of the minor
  pentatonic three frets below), two notes on every string.
- **Test:** 12 blues keys × 3 chords: the scale named is the chord root's Mixolydian. In every blues key each
  box of the major pentatonic holds two notes on each string.
- **Evidence:** b §7.

### RR3.5 · G8, G9, G10, G13 · The grips and fingerings players use
**Tier:** theory · **Status:** done 2026-12-14 RR3.5
- **Outcome:** a tension sits above the 3rd and 7th, never next to the bass: Cadd9 is x32030, Asus4 x02230,
  Esus4 022200, C9 x3233x. At the nut the standard grip leads: B7 x21202, E6 022120, A6 x02222. The
  half-diminished chord's first choice is x2323x. Fingerings: Dm7 xx0211 as 2 1 1; A6 x02222 with one
  finger; Dsus4 xx0233 as 1 3 4; Bø7 7877xx as 1 2 1 1.
- **Say less:** a grip not on a list of standard ones is still shown, with no claim that it is "the" shape.
- **Test:** a table of chord → expected first grip and fingering, run against the voicing code.
- **Evidence:** b §7.

### RR3.6 · G11, G15, G16 · Shells, the ♭VII's scale, and where triads open
**Tier:** theory · **Waits on:** decisions 8, 9, 10 · **Status:** done 2026-12-14 RR3.6
- **Outcome:** as decisions 8, 9 and 10. Beginner's neck caption describes the neck it sits under (no
  "Ionian", no "numbered" when no numbers show). D♭7 in C is called a tritone substitute, not "borrowed
  from the parallel key".
- **Test:** the four shell grips are offered from Intermediate; B♭ and B♭maj7 in C give Lydian, B♭7 Lydian
  dominant; the triad control opens on strings 3–1.
- **Evidence:** b §7.

### RR3.7 · B11 · The Blues view's small untruths
**Tier:** any · **Status:** done 2026-12-14 RR3.7
- **Outcome:** "Bend up 2 frets", not "+2". The legend says "A, drawn on A minor's map": a blues in A is not in A minor. No "7th harmonic" tag at
  Beginner. The line to the ♭7 is drawn as the legend says. The neck's footer clears with the move.
- **Evidence:** b §8.

### The fresh read of RR3 (2026-12-14)

Two independent passes (Fable 5.2, given the rule and the changed code only): `audits/review-rr3-a.md` (the neck:
shapes, fingerings, box names) and `audits/review-rr3-b.md` (chord scales, the Blues view). Each High is fixed at
once; the Mediums are the tasks below; the Lows wait for after the review.

### RR3.8 · RNB1, RNB2, RNB5 · The tritone substitute's scale, by pitch, said as one reading
**Tier:** theory · **Status:** done 2026-12-14 RR3.8
- **Outcome:** a dominant 7th a half step above a root of the key, off the key, however spelled (B7 in B♭), takes
  Lydian dominant only where that scale holds the chord (no ♭9 or ♯9: D♭7♭9 in C shows its notes alone), and the
  line says it as one reading: "the usual scale over a dominant 7th off the key, such as a tritone substitute (as
  one, it stands for G7 and resolves a half step down to C)".
- **Test:** chordScale RNB1, RNB2.

### RR3.9 · RNB4, RNB6, RNB7 · The Blues view's scale lines say only what holds
**Tier:** theory · **Status:** done 2026-12-14 RR3.9
- **Outcome:** under a blues chord: "its chord scale, D Mixolydian, the G major scale from D; over all three
  chords players mostly use the minor pentatonic and the blues scale, the major pentatonic over the I". The major
  pentatonic's caption names the 3rds it brings (the I's and the IV's). The article says the open box takes one
  note more on one string.
- **Test:** ui-check blues-scales (the line names the Mixolydian's parent scale and does not say "the pentatonics").

### RR3.10 · RNB3 · One derivation for borrowed chords
**Tier:** theory · **Status:** done 2026-12-14 RR3.10
- **Outcome:** as decision 16; the article's line on borrowed chords says what the code does.
- **Test:** chordScale: E♭, E♭maj7, Gm, Gm7 in C by the convention agreed.

### RR3.11 · RNA1, RNA2, RNA3 · Shape names by the hand's reach; no badly voiced shape offered
**Tier:** theory · **Status:** done 2026-12-14 RR3.11
- **Outcome:** where a grip's roots fit two shapes, the way the hand reaches from its lowest root decides (Em7
  xx2433 the D shape, B7 x24242 and ø7 x2323x the A shape). A shape that breaks the rules of voicing is offered only
  if it is a taught grip; else the box says no shape fits (C13 857556).
- **Test:** voic G6 (the ties), RNA2/RNA3 (the sweep); ui-check neck-box-names (Em7 xx2433 is D).

### RR3.12 · RNA5, RNA6, RNA7, RNA8 · Grips and fingerings, as methods teach them
**Tier:** theory · **Status:** done 2026-12-14 RR3.12
- **Outcome:** the whole six-string G-form barre does not lead (its parts do); 3x333x is 2 x 3 3 3 x (a ring-finger
  barre); the four-note grips with the 5th string muted are called drop-3 voicings, not shells; the E-form 7♭9 is
  1 3 1 2 1 4 and Gmaj9 320202 a fingering methods give.
- **Test:** a table of grips and fingerings in voicings.test.

### RR3.13 · RNA4 · A taught grip is told from a shape that fits, on screen
**Tier:** theory · **Status:** done 2026-12-14 RR3.13
- **Outcome:** the line under the neck names the grip drawn and, where it is on the list, says it is a standard grip;
  a shape off the list is called a shape that fits.
- **Test:** ui-check neck-grips reads it.

## RR4 · Honest labels

The app's own model called its own, one explanation called one explanation, standard terms first.

### RR4.1 · S2 · Tonal distance is labeled as the app's own measure
**Tier:** theory · **Waits on:** decision 6 · **Status:** done 2026-12-14 RR4.1
- **Outcome:** the sentence of decision 6, word for word, wherever TD is introduced (its tooltip, today "how far the harmony
  travels, by ear"; the legend; `td`;
  `readingMap`; the panel's "Close by" line). One name for one number in one panel (TD or TD₁₂, not both).
- The `td` article says where the measure comes from, each number computed in the test: for one interval TD
  is log₂ of the **odd limit** (Harry Partch, *Genesis of a Music*, 1949): 3/2 → log₂3 = 1.58, 5/4 and 6/5 →
  log₂5 = 2.32. Summing it over the voices of two chords, and averaging over the pure ratios near a fret
  (TD₁₂), are the app's own. It is not voice-leading distance (that is VL), not a count of P, L, R steps, and
  not a measure of what listeners report.
- **Test:** `audit.json`'s never-shown list gains "by ear", "to the ear" and "what the ear hears"; requirement
  MODEL-5 gets that audit check.
- **Evidence:** b §11.

### RR4.2 · S1, B9, KB-harmonic7, KB-bluesScale · The blues and the harmonic series
**Tier:** theory · **Waits on:** decision 5 · **Status:** done 2026-12-14 RR4.2
- **Outcome:** the wording of decision 5 in Blues basics, `fundamentals`, `harmonic7`, `bluesScale` and
  `pentatonic`. A root's 7th harmonic and another root **share a fret, not a pitch**: measured from A, the
  7th harmonic of E is 21/16 (471¢) and the root D is 4/3 (498¢). Of the Gs beside A: "16/9 and 9/5 are 27¢ and 49¢ above 7/4", not "every G".
- **Test:** the numbers by the KB number check of RR1.6; "the true ♭7" asserted gone.
- **Evidence:** b §9, §11.

### RR4.3 · S3, KB-kingdoms, U8 · Standard terms, and one name for one thing
**Tier:** theory · **Waits on:** decision 7 · **Status:** done 2026-12-14 RR4.3
- **Outcome:** the renames of decision 7 across the app and the articles (the Blues legend's "the
  fundamentals D A E" becomes "the three roots"). One name per concept: "home"
  (with "tonic" given once from Intermediate); "half step" (never "semitone"; "fret" only for a place on the
  neck or a bend); "outside C major" for a chord and for a note; "the C shape" for a chord's form and "the C
  box" for the position; "rubs" (not "clashes", "grinds"); "a blues in A".
- **Test:** the dropped terms join the never-shown list.
- **Evidence:** b §11, §12 (U8).
- **Batch note (2026-12-14):** "tonic" stays where it is the standard term for a function (tonic,
  subdominant, dominant) and in Advanced part-writing lines; the key's home is "home" everywhere else. The
  chord panel's "Smoothest moves" stays: it lists half-step moves as well as P, R and L. A box with no chord
  is "the C box"; with a chord, its button names the chord's shape. A distance is in half steps.

### RR4.4 · K33, R2, R3 · Private metaphors out, standard statements in
**Tier:** theory · **Waits on:** decision 3 · **Status:** done 2026-12-14 RR4.4
- **Outcome:** the "Key role" line and the note roles from the key-story notes are not shown. A chord shows
  its function (tonic, subdominant, dominant). A note of the key shows its degree's name and tendency:

  | Major key | | Minor key (natural) | |
  |---|---|---|---|
  | 1 tonic | home, at rest | 1 tonic | home, at rest |
  | 2 supertonic | tends to 1 | 2 supertonic | tends to 1 |
  | 3 mediant | stable; makes the key major | ♭3 mediant | stable; makes the key minor |
  | 4 subdominant | tends down a half step to 3 | 4 subdominant | tends down to ♭3 |
  | 5 dominant | stable | 5 dominant | stable |
  | 6 submediant | tends down to 5 | ♭6 submediant | tends down a half step to 5 |
  | 7 leading tone | a half step under the tonic; tends up to 1 | ♭7 subtonic | a whole step under the tonic; no leading-tone pull |

  The raised 7th of a minor key (in V) is its leading tone. A note outside the key shows its interval from
  the tonic and nothing more.
- The wording is logged for Newton in `ERRATA.md`. Sending the round is Zahid's word.
- **Batch note (2026-12-14):** logged as ERRATA E19 (and R5's workaround updated); **not sent**: round 4 waits on
  Zahid. The 50 of the 104 move lines that use a metaphor are hidden until restated; the rest are shown with "half
  step", "whole step" and "color".
- **Test:** none of the metaphors' words in any panel in any key (never-shown list).
- **Evidence:** b §4; a (R2, R3).

### RR4.5 · RRB1 · The harmonic numbers in the bends article
**Tier:** theory · **Status:** done 2026-12-14 RR4.5
- **Outcome:** "The other chord tones sit close to their frets (the 3rd, harmonic 5, 14¢ under; the 5th,
  harmonic 3, 2¢ over)". Derivation: harmonic 3 = 3/2 = 701.96¢, 2¢ over 700; harmonic 5 = 5/4 = 386.31¢,
  13.7¢ under 400.
- **Test:** the KB number check reads "harmonic N … M¢ under/over" in every article and computes it.
- **Evidence:** audits/review-rr4-b.md (RRB1).

### RR4.6 · RRA1, RRA5, RRA6, RRA11 · The figure shown is TD₁₂, and says so; the definition is one ⓘ away
**Tier:** theory · **Waits on:** decision 17 · **Status:** done 2026-12-14 RR4.6
- **Outcome:** every tonal-distance figure on screen is labeled TD₁₂ (panel, Close-by line, ⓘ fact, color key,
  tooltips). The main screen's words: "TD₁₂: this app's own measure of tonal distance, on the frets." No log₂,
  odd limit or Partch outside the article. `td` leads with the two measures and the example where they part
  (C → E: 6.97 pure, 4.74 on the frets, the fret reading G♯ as A♭, 8/5); the odd limit is "a notion from
  Harry Partch", the logarithm and the sums the app's own. The guide tip's edge lengths are called pure TD.
- **Test:** unit: no shown string has "TD " followed by a figure; ui-check `td-words` updated.
- **Evidence:** audits/review-rr4-a.md (RRA1, RRA5, RRA6, RRA11).

### RR4.7 · RRB2, RRB3, RRB4, RRB5, RRB7, RRB8, RRB9, RRB10, RRB11, RRA13 · The blue 7th, and the harmonic account kept as one explanation
**Tier:** theory · **Status:** done 2026-12-14 RR4.7
- **Outcome:** the third blue area and the moves' reason tag read "blue 7th" (the ring stays the one mark for
  7/4, with its hedge); "hold ♭3" over IV carries no between-frets tag. "Each root with its 3rd, 5th and ♭7: a
  dominant 7th", the harmonics following as the one explanation; at Advanced "3 of 5 pentatonic notes fit A7".
  The picture's legend says "blue areas"; the blue 5th is "the ♭5 fret and the pitches around it"; the third
  band fades past the ♭7 fret. `harmonic7` points at the right G (16/9: on the row of the three roots; 9/5: the
  ringed G, where the dotted line lands). The Low wording items of the same articles with them.
- **Test:** unit tests on the tags and the strings in all 12 roots; ui-check `blues-harmonics` updated.
- **Evidence:** audits/review-rr4-b.md.
- **Batch note (2026-12-14):** decision 5's sentence stays word for word where it was agreed; each article now leads up to it instead of opening on it. A chord tone held at its fret (the IV's ♭7) carries no tag. The picture is titled "Blue notes are areas, not frets". Kept as it is: the legend's "home: A, drawn on A minor's map" beside the panel's "the map is C major's" (the same map; the legend's wording was settled in B11).

### RR4.8 · RRA2 · A number belongs to a box, never to a shape
**Tier:** any · **Status:** done 2026-12-14 RR4.8
- **Outcome:** with a chord on the neck a label reads "G shape" with no number; with no chord, "C (3) box".
- **Test:** unit, every chord of C major and A minor; ui-check `one-name`.
- **Evidence:** audits/review-rr4-a.md (RRA2).

### RR4.9 · RRA3 · The three roots in a minor key
**Tier:** theory · **Status:** done 2026-12-14 RR4.9
- **Outcome:** in a minor key the step is headed "Three roots of C major (I, IV, V)" and C is labeled
  "I of C major", not "home"; home stays A minor.
- **Test:** unit, all 12 minor keys.
- **Evidence:** audits/review-rr4-a.md (RRA3).

### RR4.10 · RRA4, RRA10 · Five more move lines hidden; "Departure" renamed
**Tier:** theory · **Status:** done 2026-12-14 RR4.10
- **Outcome:** lines with "backdoor" on the plain triad, "half cadence" for iv → V, "the passing step",
  "widens", "the chain", "hands over" are not shown (the app's own label and reason cover each move). The app's
  own label "Departure" becomes what the move is ("Tonic to subdominant", "Tonic to predominant").
- **Test:** the sweep over all 24 keys.
- **Evidence:** audits/review-rr4-a.md (RRA4, RRA10).

### RR4.11 · RRA8, RRA9, RRA14 · Three small wordings
**Tier:** any · **Status:** done 2026-12-14 RR4.11
- **Outcome:** `vl`: "one or two notes move, a half step or a whole step in all, and the rest are held" (from C, 4 of
  the 7 chords within VL 2 move two voices). `keyFundamentals` names the primary triads. The note panel says the
  7th degree's tendency once.
- **Test:** unit (the count from the core; the strings).
- **Evidence:** audits/review-rr4-a.md.

## RR5 · Each level clean

### RR5.1 · K35 · Beginner's chord panel in plain, true words
**Tier:** theory · **Status:** done 2026-12-14 RR5.1
- **Outcome (requirement LVL-3):** the chord type's line, the half-step rows and the outside-chord headings
  are either in plain words that are still true, or not shown. A plain line that cannot be made true is left
  out. No P, R, L letters with nothing to explain them.
- **Test:** ui-check `sweep-beginner-words` passes: 0 of 768 Beginner panels carry a listed term (444 today).
- **Evidence:** b §4.

### RR5.2 · B8 · Beginner's Blues rows
**Tier:** theory · **Status:** done 2026-12-14 RR5.2
- **Outcome:** a plain line per move: "to the IV: the first change", "back home", "the turnaround".
- **Test:** the Beginner-words sweep extended to the Blues view's rows.
- **Evidence:** b §8.

### RR5.3 · M3, M6 · Beginner's map
**Tier:** theory · **Waits on:** decision 2 · **Status:** done 2026-12-14 RR5.3
- **Outcome:** one name per chord and per note, in the key's own spelling (E♭, never "E♭ / D♯"). No caret
  degrees. With the scale boundary on, the legend explains what it draws, or Beginner does not have the
  control. The key's diminished chord can be clicked on the map like the other six.
- **Test:** the Beginner-words sweep extended to the map's labels and legend; a ui-check click on vii°.
- **Evidence:** b §5.

### RR5.4 · H4, H5 · ⓘ popups and tips by level
**Tier:** theory · **Status:** done 2026-12-14 RR5.4
- **Outcome:** a Beginner popup uses none of the listed terms; a tip is shown only at a level that has the
  control it points at.
- **Test:** the Beginner-words sweep extended to every popup and tip; each tip's control exists at its level.
- **Evidence:** b §10.

### RR5.5 · RSB1, RSA3 · A blues in E♭ or A♭ is spelled in flats everywhere
**Tier:** theory · **Status:** done 2026-12-14 RR5.5
- **Outcome:** in the Blues view every chord name on the map and every note and chord a popup names is spelled
  from the blues' root as the view names it (E♭, A♭): no D♯m, no "E♯" for F, no "the D♯ minor scale, E♯ and B".
- **Test:** unit, all 12 roots: each name a blues popup gives is one the panel gives; no Beginner map name in a
  flat blues carries a sharp.
- **Evidence:** audits/review-rr5-b.md (RSB1).

### RR5.6 · RSB2, RSB3, RSB8 · The popups name chords and keys as the screen does
**Tier:** theory · **Status:** done 2026-12-14 RR5.6
- **Outcome:** "What leads here" at Beginner uses the panel's plain words and the chord names on the map, with no
  slash numeral; at every level a deceptive cadence "leads to" its chord, it does not "pull toward" it. The loop of
  P and L starts and ends on the picked chord's own name. A neighboring key is named in the same spelling family as
  the sentence (D♯ minor's neighbor is A♯ minor; B♭ minor's is E♭ minor), and a key the app lists under another
  name says so once.
- **Test:** unit, 24 keys × 24 chords: no listed term at Beginner; the loop's first and last names are the map's;
  each neighbor key is a fifth away as spelled.
- **Evidence:** audits/review-rr5-b.md.

### RR5.7 · RSB4, RSB5, RSB7, RSB9, RSB10 · The last Beginner popups and tips
**Tier:** theory · **Status:** done 2026-12-14 RR5.7
- **Outcome:** plain answers at Beginner for the blues moves, the lead ("one of the chord's own notes, or its
  9th"), the neck and the bends popups; the "All boxes" sentence is not in Beginner's tip; the open-strings fact is
  said under "Here" only where it is about the root on screen; the red band's tip says "its one diminished chord".
- **Test:** the `beginner-popups` scenario extended (guide tone, harmonic, mode, All boxes); the tips test.
- **Evidence:** audits/review-rr5-b.md.

### RR5.8 · RSB6 · "resolve" only where a note that rubs lands on a chord tone
**Tier:** theory · **Status:** done 2026-12-14 RR5.8
- **Outcome:** a move tagged "resolve" starts on a note that does not fit the chord; a move from one chord tone to
  another is an "arrival" or carries no tag; the definition's examples are moves that start on a rub.
- **Test:** unit, all 12 roots: every "resolve" starts on a note `markOver` does not call a fit.
- **Note:** RSB11 (Low) was taken in part here and in RR5.6 (see its row in the register); what is left of it stays open.
- **Evidence:** audits/review-rr5-b.md.

### RR5.9 · RSA4, RSA17 · One name for a chord at Beginner: on the map, in the panel's head and in its rows
**Tier:** theory · **Status:** done 2026-12-14 RR5.9
- **Outcome:** the name Beginner's map draws is the name the panel opens with (G, notes G B D, never A𝄫), and a
  row names its chord as the map draws it. A chord from outside the key takes the name players write.
- **Test:** unit, every triangle in 24 keys: the panel's head equals the map's label, and every row's chord is
  a label on the map.
- **Evidence:** audits/review-rr5-a.md.

### RR5.10 · RSA1, RSA2 · Only the key's V is "the tension chord"; a major 7th on the 5th is no dominant
**Tier:** theory · **Status:** done 2026-12-14 RR5.10
- **Outcome:** "The run-up to the tension chord" only on a move that lands on the key's V; an applied ii–V has its
  own true name. At every level a chord with a major 7th on the 5th degree takes no dominant move: no cadence
  onto home, no run-up into it (Gmaj7 = G B D F♯ has no tritone, and F♯ is outside C major).
- **Test:** unit, 24 keys: every row named "…the tension chord" lands on V; no cadence starts from a chord
  holding a major 7th.
- **Evidence:** audits/review-rr5-a.md.

### RR5.11 · RSA5, RSA6, RSA7, RSA8, RSA9, RSA10, RSA12, RSA13, RSA14, RSA15, RSA19 · Beginner's move names, each true of the row it is on
**Tier:** theory · **Status:** done 2026-12-14 RR5.11
- **Outcome:** a name that counts notes is shown only where the count holds for the two chords as shown; a name
  reads as a move, true from either end; "step" means a half or a whole step only; a deceptive cadence is "you
  expect home and get Am instead"; a sus chord "settles" only when it resolves; a diminished 7th "leads into",
  it does not "step up"; a minor key's VII7 is the relative major's tension chord; "V of vi" is "the pull chord
  of Am".
- **Test:** unit sweep over 24 keys and every chord type, each name checked by the notes.
- **Evidence:** audits/review-rr5-a.md.

### RR5.12 · RSA11 · Beginner's degree words count as the map does
**Tier:** theory · **Status:** done 2026-12-14 RR5.12
- **Outcome:** as decision 19: in a minor key Beginner reads "the ♭3 chord (III)", "the ♭6 chord (VI)", "the chord
  on the ♭7 (VII)", "the chord on the raised 7th (vii°)"; the words name the root as the map numbers it.
- **Test:** unit, 24 keys × the key's chords: the number in the words is the map's number for the root.
- **Evidence:** audits/review-rr5-a.md.

### RR5.13 · RSB12 · P, R and L on Beginner's rows
**Tier:** theory · **Status:** done 2026-12-14 RR5.13
- **Outcome:** as decision 20: a "Smoothest moves" row shows its letter at Beginner too ("P · Same root, other
  mood"), so the map's badge, the tip and the popup match a row on screen.
- **Test:** ui-check: at Beginner each of a picked triad's three rows carries P, R or L, matching the map's badges.
- **Evidence:** audits/review-rr5-b.md.

## RR6 · The first minute, and the look

Done with Zahid, by day: he converges by reacting to a running build.

### RR6.1 · U1 · The map opens readable
**Tier:** any · **Status:** done 2026-12-14 RR6.1
- **Outcome (requirement LAYOUT-1):** at 1440 × 900 a fresh load shows chord names of 11px or more and note
  names of 9px or more (`audit.json`, `readable`), with the panel open and the neck in view. The map refits
  when the panel or the neck opens or folds. Only zoom and fit change: the geometry is locked.
- **Test:** ui-check `map-readable` passes in both browsers.
- **Evidence:** b §12.

### RR6.2 · U2 · A first step, without a click
**Tier:** with Zahid · **Status:** done 2026-12-14 RR6.2
- **Outcome (requirement DO-4):** a line over the empty map ("The chords of C major. Click one.") and a
  first-visit hint that covers no control. (The name and its subtitle are RR1.11.)
- **Test:** ui-check `first-step` passes. (The phone: RR6.3; the line and the hint fall off a page that is already too wide there.)
- **Evidence:** b §12.

### RR6.3 · U3 · The phone, at the minimum
**Tier:** any · **Waits on:** decision 12 · **Status:** moved: out of this release by Zahid's word (F21, 2026-12-14: the phone is not in this version; U3 stays open)
- **Outcome (requirement LAYOUT-2):** at 390 × 844 the page does not scroll sideways, a tapped chord's panel
  is on screen at once, and names on the map are readable.
- **Also (from RR6.1, RR6.2):** the first-step line and the level hint must show on the phone; the old phone-only
  extra zoom went with RR6.1's fit to the key, so check the map's names there too.
- **Test:** ui-check `phone` passes.
- **Evidence:** b §12, §14.

### RR6.4 · — · A design language, chosen from three studies
**Tier:** with Zahid · **Status:** done 2026-12-15 RR6.4 (Nouveau chosen from five studies, F15, F22; its values are the one token set, the others retired; the colors held by the theme test; sizes stay as written, and the design review is RR7.3)
- **Step 1:** three look studies of the same three screens (the Key view with a chord picked, the Blues
  view, an article), each in light and dark, as real screenshots of the running app. He picks one.
- **Step 2:** one set of design values (type, spacing, the colors of everything around the map), written
  down as requirement ART-1's reference.
- **Step 3:** applied everywhere, with a new audit check that no color or size is set outside that set.
- **Held fixed:** the map's color code (locked); no font or file from another site (PLAT-5); the size budget
  (PERF-6); readability beats ornament (GOALS §3); nothing moves unless the user acted (G10); the rules for
  small controls (CLAUDE.md, global).
- **Test:** the audit check of step 3; the design review with Zahid from screenshots (ART-2).

### RR6.5 · — · Layout and small marks (U4, U6, U7 on the screens the reviewer meets)
**Tier:** any · **Status:** done 2026-12-15 RR6.5
- **Outcome:** the level switch stays in one place across the two views; the legend is not under the neck;
  the zoom and Fit buttons and the home star are drawn icons, 14px or more; the knowledge base opens on a
  start page; one close button, one size.
- **Test:** ui-check `ui-rules` passes; `kb-articles` checks the start page.
- **Evidence:** b §12. (The rest of U4, U6 and U7 stays open, after the review.)

### RR6.18 · RR2A2, RR2C1, RR2C2, RR2C3, RR2C4, RR2C5, RR2C6, RR2C7, RR2D1, RR2D2, RR2D3, RR2D4, RR2D5, RR2D6, RR2D7, RR2D8, RR2D9, RR2D10, RR2D11, RR2D12 · The chord panel, second fresh read
**Tier:** theory · **Status:** done 2026-12-15 RR6.18
- **Outcome:** every statement of the chord panel at every level true of its chord in all 24 keys, as the reports
  (audits/review-rr7r2-c.md, -d.md) derive: one spelling per chord on a row, no "outside" beside "borrows no notes",
  the authentic cadence for V7 with an outside tension, numerals per decisions 23 and 26.
- **Test:** in-process sweeps in `tests/` for each finding, the text snapshot.

### RR6.19 · RR2E1, RR2E2, RR2E3, RR2E4, RR2E6, RR2E7 · The map, the note panel and the ⓘ, second fresh read
**Tier:** theory · **Status:** done 2026-12-15 RR6.19
- **Outcome:** as audits/review-rr7r2-e.md derives: no numerals in Beginner's note panel, one name a fret, no ♭1 or
  𝄫7, F not E♯ at Beginner, TD₁₂ where the figure is TD₁₂, the into popup's numerals per decision 23, the raised 7th's
  pure pitch.
- **Test:** sweeps in `tests/`, the popups snapshot, a note-panel snapshot.

### RR6.20 · RR2F1, RR2F2, RR2F3, RR2F4, RR2F5, RR2F6, RR2F7, RR2F8 · The neck, second fresh read
**Tier:** theory · **Status:** done 2026-12-15 RR6.20
- **Outcome:** as audits/review-rr7r2-f.md derives: a grip named by its form, the chart grips for sus4, 6, 11, 13
  offered, add11 keeps its 3rd, the blues-scale boxes as players learn them, the taught fingers.
- **Test:** voicing and neck tests in `tests/`.

### RR6.21 · RR2A1, RR2A3, RR2A4, RR2B1, RR2B2, RR2B3, RR2E5 · The articles and tips, second fresh read
**Tier:** theory · **Status:** done 2026-12-15 RR6.21
- **Outcome:** as audits/review-rr7r2-a.md and -b.md derive; the app's code changed where an article describes it
  (the blues moves' guide tones, chord naming of symmetric chords).
- **Test:** kb tests, the tips snapshot.

### RR6.22 · RR2D-low, RR2F-low, RR2A4 · Decisions 27–32
**Tier:** theory · **Status:** done 2026-12-15 RR6.22
- **Outcome:** the Blues view's numerals at Beginner written down as decision 25's exception (27); "Em shape" for a
  minor chord's form, and the `boxes` article with it (28); the app's own cadence labels in lower case, with the
  ⓘ line on rock-analysis names, and D19's two wording slips (30); melodic minor first over a home minor-major 7th
  (31); F/G and Dm7/G read as the sus dominant (32); the root-position diminished triad on the low string sets
  drawn, with its stretch said (29).
- **Test:** unit tests for each, the panel and tips snapshots accepted for exactly these changes.

### RR6.17 · — · The knowledge base reads like a book (F30)
**Tier:** with Zahid · **Status:** todo
- **Outcome:** the articles read as short narratives, inviting to a player at the level they are for: a question,
  the idea shown on a figure, a worked example on the guitar, the next step. Figures (map pieces, chord grids, the
  neck, moves) are drawn by the app's own code; examples are in the key on screen (C major as the fallback); a
  reading order in chapters from the start page, the list kept for look-ups. The facts do not change; every claim
  is checked as before.
- **Order:** the outline is docs/BOOK_OUTLINE.md (Fable; decisions 33–38). All 22 chapters, the two breakouts and
  the lookup are written for the reviewer release (decision 38): Part I first (it sets the voice), then Parts II–V;
  the page format (marked sections, frame, lookup) and each part's figures are built as the text lands; then the
  links both ways with the app (ⓘ to the chapter, "Show me" to the view).
- **Test:** the kb unit tests (every figure renders in all 24 keys, every link resolves); the text snapshot of the
  articles; `kb-articles`; the fresh review (RR7.1) reads the new text.

<!-- RR6.6–RR6.13: the fixes of the fresh correctness review (RR7.1 run early, 2026-12-14, at Zahid's word: correctness before UI) -->

### RR6.6 · R7E3, R7E4, R7E5, R7E6, R7E8, R7C10, R7D4, R7D12, R7D13, R7F1, R7F8, R7A11, R7F13, R7E13 · One name for a pitch in a key
**Tier:** theory · **Status:** done 2026-12-14 RR6.6
- **Outcome:** a note or chord in a key has one spelling everywhere it is shown: the chord, its notes, its corners on the map, its rows, its facts, the keys that hold it, the Blues view; a typed enharmonic of a key chord is read as that chord. (The map's two-name labels at Intermediate are locked: R7E7 waits on Zahid.)
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.7 · R7C1, R7D2, R7D3, R7C12, R7D14, R7E12, R7F7, R7E2, R7D6, R7D19, R7D7 · Numerals as analysis writes them
**Tier:** theory · **Status:** done 2026-12-14 RR6.7
- **Outcome:** every numeral shown is one standard analysis writes: the raised 6th in minor as ♮VI/♯VI, never ♭VII; no ♭i, ♭iv, ♭I, ♭IV, ♯♯VI; a borrowed major chord upper case; no "I6" for an added 6th beside figured bass; a far chord without a numeral no one uses.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.8 · R7D1, R7C2, R7C4, R7C9, R7C15, R7D16 · Every move line true of its two chords
**Tier:** theory · **Status:** done 2026-12-14 RR6.8
- **Outcome:** each move line (notes kept, notes moving, which way, the sus lines, the cadence names) is computed from the two chords as shown, not written for a triad and reused; a test checks every row in all 24 keys by arithmetic.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.9 · R7C3, R7D5, R7D10, R7D11 · A chord is named for what it is
**Tier:** theory · **Status:** done 2026-12-14 RR6.9
- **Outcome:** a slash chord whose bass is not a chord tone is read as the chord it makes (F/G a G9sus4 sound, C/A Am7), or shown as notes only; upper-triad results and unnamed sets get standard names or none.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.10 · R7D15, R7C5, R7C6, R7C13, R7D8, R7D9, R7E9, R7E10, R7C7, R7C8 · Borrowed, outside and the chord's scale
**Tier:** theory · **Status:** done 2026-12-15 RR6.10
- **Outcome:** borrowed is said only of a chord of the parallel key; a home chord with a color note is not "outside"; the same borrowed chord gets the same scale in every key; V of ii and V7 of ii agree; the note panel's VII7 in minor; the facts' outside counts.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.11 · R7F2, R7F3, R7F9, R7F10, R7F11, R7F12, R7F15 · The neck: triads, the box at the nut, grips
**Tier:** theory · **Status:** done 2026-12-15 RR6.11
- **Outcome:** a °7 shows its triads; the box at the nut names a shape the home chord can take there; standard grips of 11th and m13 chords (3rd left out) are offered, or the decision says why not.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.12 · R7F5, R7F6 · The Blues note panel agrees with its table
**Tier:** theory · **Status:** done 2026-12-15 RR6.12
- **Outcome:** the count of bars a note fits matches the table above it; the ♭6 and the 7 are described as the lead panel uses them.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.13 · R7E11, R7D17, R7C14, R7D18, R7B14, R7E7 · Conventions said as conventions
**Tier:** with Zahid · **Status:** done 2026-12-15 RR6.13
- **Outcome:** the minor key's function colors, function labels for iii and the minor key's chords, and the app's own measure as a reason, each said as one school's or the app's; the map's two-name labels (locked) decided.
- **Test:** each fix with a unit test over all 24 keys and three levels that would have caught it; the text snapshot's diff is the change.
- **Evidence:** the fresh review, audits/review-rr7-*.md.

### RR6.14 · RA21, RA22, RA24, RA25, RB7, RB8, RB9, RB10, K36, RRA12 · The low theory items (and the theory part of G18)
**Tier:** theory · **Status:** done 2026-12-15 RR6.14
- **Outcome:** the minor v said one way (a weak, modal pull home); an outside chord's moves are where it can go, not what the ear expects; a triad over its own 7th read as the 7th chord inverted (G/F is G7/F); the fret's plain name first on the map; a comma from home said as a comma, and no harmonic past the 15th; test comments that claim no more than the tests; I6 and I⁶ told apart in the knowledge base; a 7♭9 with no mode named the half-whole diminished scale. RA22, RB7 and RRA12 were already settled by decision 26, RR6.6 and R7E8.
- **Test:** a unit test or a panel-sweep test for each, in all 24 keys where the panel is involved; the text snapshot's diff is the change.
- **Evidence:** audits/review-rr2-a.md, review-rr2-b.md, review-rr4-a.md, b §4, b §7.

### RR6.15 · RRA7, N6, RSA16 · A minor key's V in the facts, one name for natural minor, the tritone sub's level
**Tier:** theory · **Status:** done 2026-12-15 RR6.15
- **Outcome:** the ⓘ facts count a minor key's V as its own (decision 22): never "outside the key", never i → V as the far example, listed beside v in the function fact; "natural minor" is the scale's one name; a tritone substitute leads into a chord only at Advanced, as where it goes and its substitutes already were (one level for one idea). The theory parts of RSA18 (the band is the scale's diminished chord) and RSB11 (the blue 5th said as the ♭5) too.
- **Test:** the facts in all 12 minor keys; a source and article scan for "plain minor"; the panel sweep for the tritone substitute's level; the text snapshot's diff is the change.
- **Evidence:** audits/review-rr4-a.md, b §6, audits/review-rr5-a.md, review-rr5-b.md.

### RR6.16 · RNA9, RNA10, RNA11 · Grips and fingers as the charts give them (and G18's upper-triad charts)
**Tier:** theory · **Status:** done 2026-12-15 RR6.16
- **Outcome:** the standard grips the list missed are taught (xx3213 add9, x32033 Cadd9, x32210 C6, x3243x maj9, 8x8-9-10-x 13), so Fadd9 at the nut leads with xx3213; the fingerings charts give where the one-finger-per-fret rule differed (xxx557 1 1 3, the D-form 6 1 3 1 4, Esus4 2 3 4, Dsus2 1 3, Cadd9 2 1 3 4); the ring-finger C9 x32333 has its taught fingering (RNA9's E9 x76787 is E7♯9, no 9th grip; the A-shape barre's two fingerings are in the article). An upper-triad chart that leaves out the chord's 3rd says so (G18).
- **Test:** the fingers and the leading grips in tests/voicings.test.ts; the upper-triad charts in tests/chordShapes.test.ts.
- **Evidence:** audits/review-rr3-a.md (RNA9–RNA11), b §7.

## RR7 · The gate

### RR7.1 · — · A fresh review audit
**Tier:** theory (the strongest model available, with nothing carried over from the fixing) · **Status:** done 2026-12-15 (third round: eight passes over the whole book and the app's panels, audits/review-rr7r3-a.md to -h; 7 High and every Medium fixed the same day, each High with a test; AUDIT.md §4. No fourth pass was run: Zahid asked to fix and deploy)
- As [AUDIT.md](../AUDIT.md) §1: every statement on screen in every key and at every level, every article,
  every shape, against *What counts as correct*. Independent passes, each given the rule and no conclusions.
- Any High or correctness Medium it finds is fixed, with its test, and the pass is run again. The release
  needs a pass that finds none.

### RR7.2 · — · Every check green
**Tier:** any · **Status:** todo
- `bash bin/test`; `bash bin/ui-check --full` in both browsers with nothing failing, and a scenario still
  "known" only for a finding left for after the review (the keyboard, U5); `bash bin/audit` with 0 High;
  `bash bin/release-check` all met.

### RR7.3 · — · Zahid's own look
**Tier:** with Zahid · **Status:** todo
- Safari on a Mac and on a phone (requirement PLAT-2); the design review from screenshots (ART-2).

### RR7.4 · — · The reviewer's note
**Tier:** with Zahid · **Status:** todo
- One page for the guitarist: what the app is, ten minutes of things to try, what is known and not yet built
  (decision 11), how to send notes back, and the questions where his practice decides: the numerals of a
  minor key (III or ♭III), the box numbering and shape names, which grip he expects first for a chord, the
  account of the blues, what each level should show.

### RR7.5 · — · Deploy, and send the link
**Tier:** with Zahid · **Status:** todo
- `bash bin/deploy` on his word. His feedback comes back through `docs/FEEDBACK_INBOX.md`.

## UX · UX sweeps

The feedback review of 2026-12-18 read F62–F86 together: seven rules about how the app should feel to use
(REQUIREMENTS.md, the head of UXC). Until now each was held by one scenario per bug. Each task here is a check
that sweeps the whole kind of thing, so the next instance is caught without a new scenario.

### UX.1 · UXC-3, LAYOUT-12 · One kind, one look: the card sweep
**Tier:** any · **Status:** todo
- Each floating surface declares its kind (`data-kind="card"`, and so for tab sets, toggles, chips, segmented
  controls). A ui-check sweep opens every card in both views and at a laptop and a wide size, and compares their
  computed background, border, shadow, radius and title style, and that each opens closed, closes by its button,
  a click elsewhere and Esc. A rule in `ui-rules` flags any floating element that declares no kind.

### UX.2 · UXC-6 · One result from every way in: the entry-point matrix
**Tier:** any · **Status:** todo
- Every element that opens the book (found in the page by its handler, not listed by hand) × the book closed,
  floating, and pinned with Details in front × two widths: the book is in the same place and its article in
  front. The same for a chord: from the map, the Chord box, a panel row and a Show me, the neck shows it.

### UX.3 · UXC-7, KB-21 · A control does its whole job
**Tier:** any · **Status:** todo
- A unit test over every Show me in the book: no caption leaves a step to the reader ("press", "turn on",
  "pick" naming a control), and each control a caption names is set by an option on its line.
- A rule in `ui-rules`: every visible, enabled button, in each state the sweeps reach, changes something
  visible when pressed; a control that cannot act is dimmed and says why.

### UX.4 · LAYOUT-15 · Nothing moves unless the user moved it
**Tier:** any · **Status:** todo
- A rule in `ui-rules`: for every toggle, chip, tab and card button on the page, its box and its neighbors'
  boxes before and after a press agree within 1px (an allow-list for what is meant to move, the circle of
  fifths and a key's glide). This would have caught F71 and F74 with no scenario of their own.

### UX.5 · LAYOUT-16 · Things sit with what they belong to
**Tier:** any · **Status:** todo
- In the card sweep, each card touches the button that opened it (a gap of a few px). Fold each foldable pane in
  turn (the dock, the right panel, the key's column into its card): every other pane still names its subject.

### UX.6 · FAM-1 · A control shows its state, in every state
**Tier:** any · **Status:** todo
- Run `ui-rules` in every state the sweeps reach (each card open, the book floating and pinned, the three
  levels, a laptop size), not on two pages with cards closed; add a contrast check of each small control
  against its background, and that aria-pressed and aria-expanded match what the control shows.

### UX.7 · UXC-8 · One control per choice, few words on the working surface
**Tier:** with Zahid · **Status:** todo (waits on a decision: the word budget per pane and level)
- For each stateful thing (the book open, a card open, a color code), one visible control sets it. A unit test
  on the text snapshot holds a word budget per pane and level, from `audit.json` (the number is his to set;
  it also bears on the long Advanced panel, GOALS §7a).

### UX.8 · LAYOUT-17 · What gives way when room runs short
**Tier:** any · **Status:** todo
- One sweep over sizes (1280 × 690 to 1920 × 1080) × states (the panel's width, the book pinned) asserting the
  order and the minimums of LAYOUT-17, in place of the overlapping laptop scenarios.

### UX.9 · — · The per-change run covers the book
**Tier:** any · **Status:** done 2026-12-18 (`tests/changes.test.ts`)
- `bin/test --changed` ran no book test when the book's text changed, so three stale lines reached the deploy
  (2026-12-18: Chapter 19's caption, the neck's article, two pinned book tests). A change under `src/book/` or
  `src/kb/` runs the book and knowledge-base tests (`tools/process/changes.mjs`).

## C0 · Nothing false (ROADMAP, *Now*)

The milestones C0 to C6 and why are in [ROADMAP.md](../ROADMAP.md); a milestone's tasks are written here when it is
next, so that they rest on what the one before it taught.

### C0.1 · PRAC1 · Every sentence true of its chord, and no dominant hidden
**Tier:** theory · **Status:** done 2026-12-22 C0.1 (`tests/practice.test.ts`)
- A sentence written for a triad is shown for a 7th chord only where it is true of its notes; else the sentence goes
  and the move stays (ARCH D5, rule 5). A chord's own dominant 7th is under "What leads here" in all 24 keys (G7 → C in A
  minor, F92). F7 in C goes to C; C7 in C and A7 in A minor have what leads to them; Dm7 goes to E7 in A minor.
- Test: over every swept chord, a move in "Where it goes" that is a dominant 7th down a 5th is in the other's "What
  leads here"; a claim of shared or equal notes is checked against the two chords.

## C1 · One map

### C1.1 · — · The torus is the map
**Tier:** any · **Status:** done 2026-12-22 C1.1 (`tests/torus.test.ts`, `ui-check: full-torus`)
- The whole torus by default in the Key and Blues views, and the way to and from the circle of fifths (F97, MAP-18). The
  old window and the switch go. Every ui-check scenario that counts triangles or copies is brought to it.

### C1.2 · — · Quiet at rest
**Tier:** with Zahid · **Status:** done 2026-12-23 C1.2 (`ui-check: map-names`)
- What shows only on the chord picked or pointed at; the names' size at 1440 px; the corner buttons clear of the notes.

### C1.3 · — · The home named on the map
**Tier:** any · **Status:** done 2026-12-22 C1.3 (`ui-check: map-title`)
- The title at its fixed place, at every level and size (MAP-19, the key only until C3); the key's button returns to the
  key's own part and keeps the chord and the move.

### C1.4 · — · Outside the key, still named
**Tier:** theory · **Status:** done 2026-12-23 C1.4 (`tests/outside.test.ts`, `ui-check: outside-named`)
- A note the lit chord names otherwise wears the chord's name, the map's own under it in small type (C♭ over B); in words
  it is C♭ (B) (F91, agreed 2026-12-22).
- Numbers, numerals and the word for why, on whatever is lit outside the key (MAP-20, THEORY-15), in words as well as
  color. Test: the classes of Fm, A♭, B♭7, D7, E7, D♭7, D♭ and F♯m in C, carried to all 12 major keys, and their like in minor.

## C2 to C6 · A place to compose (built in batch, 2026-12-23)

### C2.1 · — · The chord's view in two halves, and the library
**Tier:** theory · **Status:** done 2026-12-23 C2.1 (`tests/progressions.test.ts`, `ui-check: chord-view`)
- In the key and on its own; "Where it goes" and "What leads here" one relation read both ways; progressions and cadences,
  heard; the map slides smoothly (F98, F94, F110).

### C3.1 · — · A mode as home
**Tier:** theory · **Status:** done 2026-12-23 C3.1 (`tests/modes.test.ts`, `ui-check: mode-home`)
- One home, a note and a mode, for every view (F100, ARCH D6).

### C4.1 · — · The key's view, and changing key
**Tier:** theory · **Status:** done 2026-12-23 C4.1 (`tests/keyPanel.test.ts`, `ui-check: key-view`)
- With nothing picked: chords by job, progressions, endings, chords from outside, and a way to any other key and back (F99).

### C5.1 · — · My progression
**Tier:** any · **Status:** done 2026-12-23 C5.1 (`tests/row.test.ts`, `ui-check: my-progression`)
- Built, heard, looped, continued, moved to another key, kept in the address.

### C6.1 · — · The book catches up
**Tier:** theory · **Status:** done 2026-12-23 C6.1 (`tests/bookFigures3.test.ts`, `ui-check: book-figures-3`)
- The tritone, a chapter (F106); going to another key (Chapter 16); the map rolled up in 3-D (F90).

## After the review

Not in this release (decision 11). Sound (DO-5), building and keeping a progression (DO-6), a link that
carries the whole state (DO-7), a compact Advanced view (U10, LVL-4), the keyboard (U5), articles in layers
(KB-layers), a full phone and tablet layout, and the Low findings (K36, M7, N6, H10 (H9's tooltips), U9, KB-low, S4's
code comments, the fresh read's RA21, RA22, RA24, RA25, RB7–RB10, G18 (G16's items RR3.6 left), and RNA9–RNA12).
