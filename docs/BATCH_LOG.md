# Batch log

What each batch-mode run did, newest first (CLAUDE.md *Modes of development*): tasks done with their commits,
decisions taken on your behalf and why, tasks shelved and the question each waits on, anything declined on
musical grounds with the reason, and the test results. Review it when you are back; a decision you would have
made differently becomes a feedback item.

## 2026-12-28 · v0.2 finished (Claude Opus 5.6)

**Tasks done** (F269). F267 (b0359aa): a click on what is chosen lets it go. F268 (37a74a2): what is chosen bends with the map into the
circle of fifths. F213 and F265 (7a9ada7): the Blues view has the Chord and "To" boxes, building, Back and Forward; a move names
a song that makes it. Half beats (3af74b2): a chord can come in half a beat early. F122 (3578e18): a song saved as a file for
Guitar Pro 7 and 8, as MusicXML, or as MIDI. Release notes, roadmap, README with new pictures (28a007c, 7fdbeb8; taken again 2026-12-28 for the release). Nothing pushed or deployed.

**Decisions taken.**
- A chord comes in early by one row in its menu, Push, or by its edge with ⌥ (Alt) held; an edge dragged plainly still goes by whole beats, so
  nobody makes half beats by accident. Its name stays at the barline.
- In a shuffle a push is struck a third of a beat before the next, where the strum's upstroke falls. With the sixteenths strum the
  shuffle is one of sixteenths: eighths stay even, and so does a push. This changed how triads sound with that one strum.
- MusicXML is standard notation, each note marked with its string and fret; tab is the Guitar Pro file's. The two together in one
  file would play every note twice in some programs.
- MIDI plays repeats out and holds the shuffle as it sounds; the other two write the repeat signs and the word, as print does.
- A repeat that starts inside a bar cuts that bar in two in the file, each part with its own count.
- To stay within the first-load budget (it had grown to 258 KB, of 250), the Blues panel and the tips' texts now come a moment after the page: 249 KB.

**Not tested.** The Guitar Pro file has not been opened in Guitar Pro: the format is not published, ours follows an open-source reader
(alphaTab), which reads every note of it back. Nor were the files opened in MuseScore, Sibelius or Dorico; the MusicXML passes the
format's official schema. Nothing was tried by ear.

**To look at later.** Opened from a link with a chord far outside the key (D7 in D♭ major), the neck can show a box that has no shape
of it; its other boxes do.

**Waits on you.** The word to publish and to set the tag v0.2; opening one Guitar Pro file; a listen to a pushed chord, straight and shuffled.

**Tests.** bin/test: 1197 passed, golden and story whole. Complete walk, both browsers: five scenarios failed at first, none the app's fault (three
expected what this batch changed on purpose; the 3D torus and one more were slowed by the others beside them, and the torus is now timed
alone); all pass now. Audit: 0 High, and the first load brought back under its budget.

## 2026-12-27 · The menus, hearing a change, what fits, and the torus (Claude Opus 5.6)

**Tasks done.** F240, F241, F243, F244 (f1adacc): the chord's own menu in the Composer, a passage played and looped, a chord
split in two, fewer add buttons. F242, F245 (d58a817): a change is heard; the chord chosen stays when the key changes, and any
major or minor chord can be made home. F246 (f618d1f): what else fits here. F247 (3758e28): the circle of fifths grows out of
the whole map. F248 (1fc38ee): the map rolls up into a torus in 3D, in the book, offered by the circle's ⓘ. F249: decided, no.
Where they apply, all of these work in the Blues too. Nothing pushed or deployed.

**Decisions taken** (the starred ones with Fable 5.2).
- * The main map stays SVG, not WebGL (`docs/ARCH.md` D7): sharp names, every chord and note a real element; what made it
  stutter was redrawing, not SVG.
- * The 3D map is the app's own, with every note in its three places, as on the map. The rows slide one and a half 5ths as they roll, because
  that is where the top row's notes stand on the bottom one.
- The 3D figure replaces the small line drawing of the same thing in "The map is a window", and also stands in the circle's chapter.
- * What fits gives only moves the app already names on both sides, and never says which is best (G12).
- A change of key keeps the panel's page: "Make G major home" leaves you in the Key tab.

**Found by the batch's walk, and fixed.** With two long shapes the ✕ of a move lay under the "?" by the neck (from F242); the Key
tab was left on "Make … home" (from F245); the circle's button answered in 207 ms on a slow computer, over its 200; the first load
was 253 KB, over its 250, now 248.

**Not tested.** This computer's sound output stood still during the final runs, so in Safari's engine nothing that plays could be checked at the
end (four scenarios); in Chromium it was checked without a sound device. Nothing was tried by ear.

**Still open from F213, for v0.3.** The Chord and "To" boxes, building a chord, Back and Forward in the Blues view.

**To look at later.** At Advanced some moves are called only "Down a 5th" where Intermediate gives the name of their job, and "Descending
fifth" and "Down a 5th" are both used; the Blues at Beginner says "the IV" where the Key view says "the 4 chord".

**Tests.** bin/test: 1157 passed, golden and story whole. Complete walk in Chromium: 15 failed at first; seven for the silent sound output, five
because they looked for controls moved on purpose, three real (above; the audit found the first load); each passes alone now. WebKit: the smoke set and every scenario changed pass. Audit: 0 High.

## 2026-12-26 · v0.2 finished, but for its songs (Claude Opus 5.6)

**Tasks done.** F212 strumming (41c38fe); F140 the release log and what is new (32d19ed); F138 the whole app read against
*the musician decides*, seven faults fixed, one of them High (ed97650, `audits/musician-decides.md`); the README and its
pictures. Nothing pushed or deployed: the next public release comes after v0.3.

**Decisions taken.**
- The strum belongs to the whole song, and songs made before it open with the default one too (down, down-up, up-down-up).
- Triads: a note at a time, or strummed, is one choice for the song, in the Strum menu, and not a switch on each triad.
- The version stands under the app's name; the card of what is new does not open over a link that shows a chord or a song.
- An address without a view is the Key view's; the Blues view writes itself into the address.
- The tag v0.2 is not set: it waits for the songs and Zahid's look.

**Waits on Zahid.** The songs (F142): the list is in the log. Whether a chord picked on the map stays when the key changes
(recommended: yes). How the strums, the three guitars and the triads sound.

**Tests.** bin/test: 1119 passed (one timed out beside the browser walk, and passed alone in 17 s); golden and story whole.
ui-check, both browsers: everything passes but the two known ones (U3, U5). In the full walk key-view and key-turn failed in
WebKit under load and passed alone, twice flaky; guitar-sound and composer-sync counted one strike a chord, and now ask for it.
Not tried: by ear.

## 2026-12-24 (night) · On guitar, the Composer in time, and a review by Fable 5.2 (Claude Opus 5.6)

**Tasks done.** F156 to F169 but F162 (68110ef, 3128a94); F170 sound and sight together (256cbde); F171 full or pentatonic
(1f083b0); the review of everything since D3 and its fixes (0202057). Nothing pushed or deployed.

**The review.** One High: the blues scale's copy drew a ♭5 on fret 23 of a 22-fret neck, in A and in E. Four Medium: a link
wrote over the user's own progression; Move to another key named a mode's home as a minor key; the More menu opened past the
dock; a link could carry a shape no hand can hold. The rest Low. Every one traced in the code and fixed, but one:
- Not changed: in Distances a 7th chord's box has its triad's color, as its triangle on the map has. The card of a move gives
  the 7th chord's own distance. It is what F164 says; whether the legend should say so is Zahid's to judge.

**Decisions taken.**
- A link's progression is kept in the browser only once it is worked on; the user's own then waits in the More menu.
- Undoing a move to another key moves the key back too.
- Sound taken away by the system (a call, in Safari) ends the play rather than showing it run in silence.

**Waits on Zahid.** F162: a whole song opens with one row with shapes (recommended), or several rows of names. F132: which
guitar sound. U6 can be closed: its check passes in both browsers.

**Tests (on 0202057).** bin/test: 1063 passed; golden 38832/38832; story 657/657. ui-check: 119 passed in WebKit and in
Chromium, 2 known (U3, U5). Audit: 0 High. Not tried: a real Bluetooth device.

## 2026-12-23 (night) · C2 to C6, a place to compose (Claude Opus 5.6; one Fable read)

**Tasks done.** C2 the chord's view and the library (fc42156); C3 a mode as home (80bb542); C4 the key's view and Change
key (e1600b7); C5 My progression (3f8c16a); C6 the book: The tritone, Going to another key, the map rolled up (979ae08);
fixes after Fable's read (4f66d3d) and after the browser walk (5373e77). Nothing pushed or deployed.

**Decisions taken.**
- Modes: from Intermediate, in the Key view; they wait at Beginner and in the Blues. Locrian is a scale on the neck, not a
  home (its chord is diminished). In a mode nothing is said of tonic or dominant, borrowing or changing key, and the ⓘ
  facts are silent. A move that is none of the chord's in the new home goes; the chord stays.
- The key's view does not open by itself at the start (the map keeps its room): the key's name over the map opens it.
- Change key: first a chord both keys have, else a borrowed one, else the new key's ♭II; the new V7 straight away is always
  there too. Beginner is offered only the closely related keys.
- My progression is kept in the address and in the browser; moving it to another key moves home with it. No rhythm.
- A chord's lists: rows with a named reason come before those known only from a progression. Upper triads left the panel.
- The tritone is printed as Chapter 17; the chapters after it moved up by one (their addresses did not change).
- "Phrygian close" for ♭II → i, since "Phrygian cadence" means iv6 → V in the textbooks.
- The speed check times an ⓘ three times and counts the middle reading, as it does the other actions; the budget is unchanged.

**Shelved.** The public README and its screenshots: rewritten before the next push, as asked. No ⓘ on the tritone drawing
inside a move's row yet: the row is itself a button.

**Tests (on 5373e77).** bin/test: 1009 passed; golden 38832/38832; story 657/657. ui-check --full: 99 passed in WebKit and in
Chromium, 2 known (open findings), 0 failed. Audit (on 4f66d3d and the fix after it): 0 High, 3 Medium, 4 Low; its one new
Medium was the ⓘ's speed, which passes in the full walk.

## 2026-12-17 (evening) · Pre-release review (Claude Opus 5.5; one Fable read)

**Tasks done.**
- **F65 coherence** (1e1ab90): a new test walks every chapter as a Beginner and as an Intermediate reader sees it, and flags any link into a section that level hides. It found four. ch08 no longer sends a Beginner to the Tonnetz history. ch19 says in place why a seventh chord drops its 5. ch22 points the tritone substitute to the ch15 section every level reads.
- **The Beginner's book, reviewed** (b7d19c3): one Fable read of the tour and chapters 1–9, as a Beginner now sees them. No statement of theory was false, and every number and grip re-derived. Twelve fixes, each checked again here:
  - a misplaced figure caption (ch04);
  - a pointer to a warning Chapter 1 never gave (ch05);
  - the ♭2 is tied to the root (the 7 upside down) and is tense for its roughness, so only the tritone is "remote" (ch05);
  - the cent defined where a Beginner first meets it (ch06), with a test that a Beginner never meets "¢" unexplained;
  - bends and extra pressure only raise a note, so they help a low ♭3, not a sharp major 3rd (ch06);
  - twelve 5ths spell B♯, not C (ch07);
  - terms used before the Beginner had them: tonic/subdominant/dominant, the commas' names, compensation, the 4th, the 5th-fret chime (ch09, ch07, ch04, ch02, ch01).
- Earlier today, same batch: articles drop authors' notes (7893923); NECK-3 has its automated test (131a39b); the audit's size check measures the first load (7280f32).

**UI pass.** Laptop 1440×900, 1920×1080, phone; Key and Blues; WebKit and Chromium. Nothing critical.
- At Beginner, a repeat note on the map is an empty circle with no name. That was a deliberate earlier choice (RR6.19), so it is left as is.
- The phone layout is still open finding U3.

**For your decision (D2, yours).** The audit's size check had been adding the book, which loads only when opened, to the first load. It now measures the first load itself: **171 KB against the 250 KB budget**, with 369 KB in all once the book is opened. Say if the budget was meant for the total.

**Left open.**
- Findings U3 (phone), U5 (keyboard), U6 (partly covered), U10, KB-layers: Medium, unchanged.
- LAYOUT-4 and LAYOUT-5 are judgment items, checked by eye, not by a script.
- The whole-book Fable read after the weekly reset (chapters 10–23 at Beginner, and every level); Persichetti's terms.

**Tests (on f0ddc1e).** bin/test: 47 files, 914 tests; golden 38832/38832; story 657/657. ui-check --full: 76 passed in WebKit and in Chromium, 2 known (U3 phone, U5 keyboard), 0 failed. Audit: 0 High, 2 Medium (above), 4 Low. Goal health: G1 79 %, G2 83 %, G3 76 %, G4 87 %, G5 80 %, G6 75 %, G7 74 %, G8 87 %, G9 72 %, G10 100 %. Not deployed: about 80 commits wait for your word (main = 0f18ad4).

## 2026-12-17 · F60: the book trimmed and reordered (Claude Opus 5.5, five agents for the chapter trims)

**Tasks done.** Breakout B to one page, its derivations to a new lookup entry "The app's measures" (6c07eab); Chapters 19–22 (f54514e), 14–17 (1ad1251), 4–8 (d140c0a), 1–3 (d8ede90), 9–13 and Breakout A (bb84240) trimmed to one style guide, each idea given one home; the reorder: Breakout A a chapter, Chapter 18 split into 19 and 20, 24 chapters, ids kept (abb71e2); the line-length check adjusted to the shorter paragraphs (f0d80ec).

**Decisions taken.** Ids stay fixed and only printed numbers change, so links and saved addresses survive the reorder (docs/ARCH.md, contents.ts). The one remaining breakout is unnumbered ("Breakout"). Typing a chord and how the app chooses shapes are reference, not story: they open as their lookup entries; the shapes entry's leave-out rule made as exact as the book's was. Homes for the repeated ideas as in F60.

**Found and fixed.** The symbols page said D minor is remote from C (it is near, 4.81); Ch15 said a chord's own V7 is often last in what leads there (it is first); Ch19 labeled model scores as hearing research.

**Shelved.** Nothing. Left for later: one Fable read of the whole after the weekly reset (2026-12-20); Persichetti's terms to verify (now on the reference page).

**Tests.** bin/test: 46 files, 906 tests, golden 38832/38832, story 657/657. ui-check (WebKit and Chromium): kb-articles, kb-is-book, book-ch1, book-levels, book-figures, -2, -3 pass. Not deployed.

## 2026-12-14 · The fresh read of RR5 (review on Fable 5.2; fixes by Claude Fable 5.2, the last task by Claude Opus 5.5)

Two independent passes read RR5's changes without seeing our logs: 31 findings, **6 High, 13 Medium, 12 Low**
([review-rr5-a.md](../audits/review-rr5-a.md), [review-rr5-b.md](../audits/review-rr5-b.md); registered in 98676c8).
All 6 Highs and 11 of the 13 Mediums are fixed; the other 2 Mediums wait on your decisions 19 and 20.

| Task | Commit | What a user now reads |
|---|---|---|
| RR5.5 RSB1, RSA3 (**High**, found by both passes) | 03aa7b6 | A blues in E♭ or A♭ is spelled in flats everywhere: the map's chords (no "E♯", D♯m, G♯m) and every popup ("Leave out F and C♭", "over E♭7"). The view now names its key from the blues' root, not from the minor-key table. |
| RR5.10 RSA1, RSA2 (**High**) | e29f243 | "The run-up to the tension chord" is said only of moves that reach the key's V. A major 7th on the 5th degree (Gmaj7 in C) is not read as the dominant: it takes no "home" or "tension" move, at any level. |
| RR5.9 RSA4 (**High**), RSA17 | 5cc59e0 | At Beginner a chord has one name on the map, in the panel's heading and in every row (E♭ in E♭ major; C♯m, not D♭m; B♭m, not A♯m). A name the user **typed** is kept as typed, at every level. |
| RR5.6 RSB2 (**High**), RSB3, RSB8 | 5d783a1 | "What leads here" at Beginner repeats the panel's first row in its words and names, with no numeral: "In C major, the first chord that leads into Am is G7. Surprise: you expect home and get Am instead." At every level a move "leads to" its chord (G7 does not "pull toward" Am). The P–L loop starts and ends on the picked chord's own name (D♭, not C♯). A neighboring key is a 5th away as spelled: from D♯ minor "A♯ minor (listed here as B♭ minor)", from B♭ minor "E♭ minor (listed here as D♯ minor)". |
| RR5.7 RSB4, RSB5, RSB7, RSB9, RSB10 | e4a9080 | Plain answers at Beginner for the blues moves, the lead ("one of the chord's own notes … or its 9th"), the neck and the Chord box: no guide tones, harmonic numbers, modes, All boxes or triads. The ♭3 curl "lives in the half step between the ♭3 and the chord's 3rd" (every level). The open-strings fact is said of the root on screen ("In D, two of the three roots (D and A) are open bass strings"), and not at all where none is. The red band's tip: "the one left over, its diminished chord". |
| RR5.8 RSB6 (+ part of RSB11) | bd74fe7 | A lead move is tagged "resolve" only when it starts on a note that rubs. The ♭7 up to the root (over I and V) and the IV's root up to its 9th have no tag: they move between two notes that fit. Beginner's circle popup says "home", not "tonic". |
| RR5.11 RSA5–RSA10, RSA12–RSA15, RSA19 | 3fdcef5 | Each Beginner move name is now checked against the two chords on its row. **Counts:** "A close neighbor: three notes shared" for Am → Fmaj7; "Swap one note" and "most notes shared" only where true; "borrowed from the minor" only where the minor key has every note. **Steps:** "step" means a half or a whole step only ("Up a half step", "Down a whole step"); other moves are "a strong, natural move" etc. **Direction:** C7 → C7sus4 "The 3rd lifts: a note left hanging"; Csus4 → C "A held note settles". **Deceptive cadence:** "you expect home and get Am instead". **Diminished 7th:** "Every note moves a step: it leads into home". **Named moves, not chords:** "Home to a stand-in for it", "On to a passing chord", "C7 is F's own pull chord". G7 in A minor: "The tension chord of C, the relative major: it pulls there, not home." E in C major: "The pull chord of Am" (was "V of vi"). Am7 in A minor is the home chord, as Cmaj7 is in C. |

**Decisions taken on your behalf (please check):**
- *A typed name is kept at Beginner* (RR5.9). The one-name rule applies to chords picked on the map; a chord you type keeps your spelling. That keeps SPELL-1 ("the name a user typed is the name shown") and "a higher level only adds" (the sweep that checks it found the clash).
- *A key the list names the other way is named once, in brackets* (RR5.6): "C♯ major (listed here as D♭ major)". The sentence stays in one spelling family, so the 5th is visible as spelled.
- *No tag rather than a new "arrival" tag* (RR5.8) for the moves between two chord tones: their lines already say where they land, and one tag fewer is less to learn.
- *The wording in RR5.11* is mine where the review gave none: "The 3rd lifts: a note left hanging", "Down through the key, to a tense chord" (a fall of six frets, VI → ii° and IV → vii°), "Home to a stand-in for it", "On to a passing chord", "The back way home, from a step below" (♭VII7 → I, the backdoor), "Pulls home, with one note pushed up" (V+ → I), "Down to the 4 chord, the rock way". Each is held true by a test over every chord type on every root in all 24 keys (5,000+ rows).
- *Changed at every level:* the bends fact (the curl lies between the ♭3 and the chord's 3rd, not "between the two pentatonics"); "leads to" for the move into a chord; a sus chord's resolution is listed once, under "Where it goes"; a half-step row keeps the chord's own root spelling (D♭7 → D♭7sus4, not C♯7sus4).

**Shelved, for you:** **decision 19** (RSA11: a minor key's chord numbers against the map's note numbers) and **decision 20** (RSB12: show the P, R, L letters on Beginner's rows so they match the map's badges). Still waiting from before: **decision 16** (RR3.10) and **F14** (your premise, proposed as a goal).

**Left open (Low):** RSA16 (tritone substitutes at Beginner), RSA18 (the legend and the panel in minor keys), and what remains of RSB11 (a bold F → F♯ pair with D7 picked; "blue 5th" unexplained in one row; the legend of kinds over IV7; the blank faded triangle in a tip).

**End checks:** `bin/test`: 452 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 42 passed, 5 known, 0 failed in WebKit and in Chromium (the five known are RR6's U1–U3 and U5, U6). `bin/audit`: 3 High (U1–U3, RR6's, with you), 2 Medium (8 open Medium findings: RR6's U4–U7, U10, KB-layers, and RNB3, RSA11 waiting on decisions 16 and 19; NECK-3, LAYOUT-4, LAYOUT-5 untested), 4 Low. `bin/release-check`: RR4 and RR5 11 of 11 each; what remains is RR6 (with you), RR7 (the gate) and decisions 16, 19, 20. **The batch stops here, before RR6.**

## 2026-12-14 · RR5, Each level clean (batch, Claude Fable 5.2)

**Done, one commit each, each with unit tests over every key and a ui-check scenario:**

| Task | Commit | What a Beginner now reads |
|---|---|---|
| RR5.1 K35 | 63514ea | The chord panel in plain, true words. A chord type's line has no term the level lacks: G7 is "Restless: it wants to move on, most often to the chord a 5th below. The three chords of a blues."; B° "Tense and unstable: it does not rest, it leads on to another chord"; m7♭5 is called "minor 7th flat 5 (m7♭5)". A half-step row reads "One note moves a half step" (true of every such row: one note, one fret). A chord from outside is headed by what it is: "Borrowed from C minor", "Home, turned major", "A half step above home". No P, R, L letters in the rows; a tritone substitute keeps its plain name and loses its "subV7 of III" numeral. **0 of 768 Beginner panels carry a listed term (444 before), in both browsers.** One line changed at every level: a major chord was "the I, IV and V of every song"; it is now "home in a major key, and its I, IV and V". |
| RR5.2 B8 | abcf1a1 | The five chord changes of the blues, each as what it is in the 12 bars: "to the IV: the first change", "back home", "up to the V" (it opens the last line and, at the end, is the turnaround), "down to the IV", "home from the V". No guide tones, plagal return, retrogression or leading tone. |
| RR5.3 M3, M6 | 70783b3 | The map gives each chord one name: the key's own spelling for the key's chords (E♭, never "E♭ / D♯"), the name players write for the others (E, not F♭). With Scale boundary on, the legend says what the red band is ("D°, the key's one diminished chord: tense and unstable") and the map no longer says "tritone" at Beginner. The diminished chord can be clicked by its name, at every level. |
| RR5.4 H4, H5 | ff101eb | An ⓘ popup uses no listed term and no TD or VL at Beginner (four had: the scale boundary, the color code, the one-step moves, the minor pentatonic; each now has a plain answer). A tip is offered only at a level that has the control it points at: six tips wait for Intermediate (the lead marks, both pentatonics, the triads, the chord's scale button, the modes, the scale choice), and two have a Beginner wording. |

**Decisions taken on your behalf (please check):**
- *The list of terms a Beginner must not meet is unchanged* (`audit.json`; it is yours). The Blues rows are also held clear of "guide tone", "retrogression" and "leading tone" by their own test.
- *A tritone substitute stays in Beginner's rows* where it is among the first three, as "A jazz pull from a half step above", without its numeral. Dropping the row was the other choice; it is true as it stands and the higher levels explain it.
- *Beginner's popup for the color code gives no "Here" fact:* the fact is about tonal distance, which Beginner does not see.
- *Beginner's tips stay how-to tips only* (no "Did you know?"). Your premise (F14) may want a few of those facts at Beginner; that is part of the question F14 asks, so nothing was changed.

**Shelved, for you:** nothing new. Still waiting: **decision 16** (RR3.10, borrowed chords other than ♭VII) and **F14** (the premise, as a goal).

**End checks:** `bin/test`: 439 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 42 passed, 5 known, 0 failed in WebKit and in Chromium (the five known are RR6's and U5, U6). `bin/audit`: 3 High (U1–U3, RR6's, with you), 2 Medium (7 open Medium findings, 13 before; NECK-3, LAYOUT-4, LAYOUT-5 untested), 4 Low. `bin/release-check`: RR0–RR5 done but for RR3.10; what remains is RR6 (with you) and RR7 (the gate).


## 2026-12-14 · The fresh read of RR4 (review on Fable 5.2; fixes by Claude Fable 5.2)

Two independent passes read RR4's changes without seeing our logs: 25 findings, **1 High, 10 Medium, 14 Low**
([review-rr4-a.md](../audits/review-rr4-a.md), [review-rr4-b.md](../audits/review-rr4-b.md)). 22 are fixed, 1 is
declined by your decision, 2 Lows stay open.

| Task | Commit | What a user now reads |
|---|---|---|
| RR4.5 RRB1 (**High**) | 964d446 | The bends article had the harmonic numbers crossed. Now: "the 3rd, harmonic 5, 14¢ under; the 5th, harmonic 3, 2¢ over" (5/4 = 386.3¢, 3/2 = 702.0¢). A test recomputes every "harmonic N, M¢ under/over" in every article. |
| RR4.6 RRA1, RRA5, RRA6, RRA11 (your decision 17, F12) | 9a6c418 | Every tonal-distance figure on screen is labeled **TD₁₂** (buttons, color key, panel, Close-by line, ⓘ fact). The screen says only "TD₁₂ is tonal distance on the frets: this app's own measure, a model and not a standard unit"; log₂, the odd limit and Partch are in the article, which now opens with the two measures and where they part (C → E: TD 6.97, TD₁₂ 4.74). The odd limit is "a notion from Harry Partch"; the logarithm and the sums are called the app's own. |
| RR4.7 RRB2–RRB5, RRB7–RRB11, RRA13 | 3cd5cf7 | The third blue area and its tag are the **blue 7th** (the standard name); the 7th harmonic is its one explanation and keeps the ring. A chord tone held at its fret has no tag. "Each root with its 3rd, 5th and ♭7: a dominant 7th", with the nearest harmonic on its own row of the table. Advanced: "3 of 5 pentatonic notes fit A7". The picture is "Blue notes are areas, not frets"; the blue 5th is "the ♭5 fret and the pitches around it". The article on the 7th harmonic points at the right G. The pentatonic is "the three roots and the ♭7s of their chords" (a fact), the harmonic reading following as the explanation. |
| RR4.8 RRA2 | cfad14b | With a chord on the neck a label reads "G shape", no number: a number is a box's. |
| RR4.9 RRA3 | 10b0780 | In a minor key, Key basics heads step 1 "Three roots of C major (I, IV, V)" and calls C "C major's home". |
| RR4.10 RRA4, RRA10 | 18ca3af | Five more of the notes' move lines are hidden ("the backdoor" for the plain ♭VII triad, "the minor half cadence", "the passing step", "widens", "the chain"); the app's label "Departure" reads "Tonic to subdominant", "Tonic to predominant", "Tonic to minor dominant" (Beginner still reads "Leaving home"). |
| RR4.11 RRA8, RRA9, RRA14 | ce7c257 | A smooth move is "one or two notes", not "one finger"; the primary triads are named once; the 7th degree's tendency is said once. |

**Your decisions, recorded:** 17 (TD₁₂ on screen, the definition in the knowledge base; F12) and 18 (Beginner keeps
Blues basics with its harmonics; F13; finding RRB6 declined). Your premise for the app is logged as **F14**, open: it
reads as a top-level goal, so I have proposed wording and not edited the goals.

**Decisions taken on your behalf (please check):**
- *Decision 5's sentence is unchanged* where you agreed it; the articles now lead up to it instead of opening on it.
- *"Blue notes are areas, not frets"* replaces the picture's title "The blues lives between the frets", which the
  blue 5th (played at its fret) contradicted.
- *The legend's "home: A, drawn on A minor's map"* stays beside the panel's "the map is C major's" (one map, two true
  names; the legend's wording was settled earlier).
- *The guide tip* on edge lengths now says "pure tonal distance (TD)", since its figures (1.58, 5.49) are the pure ones.

**Left open (Low):** RRA7 (the TD fact's example in a minor key is i → V), RRA12 (double accidentals in the VL fact).
Still waiting from RR3: **decision 16** (task RR3.10).

**End checks:** `bin/test`: 422 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 38 passed,
6 known, 0 failed in WebKit and in Chromium. `bin/audit`: 3 High (U1–U3, RR6's, with you), 2 Medium (13 open Medium
findings; NECK-3, LAYOUT-4, LAYOUT-5 untested), 4 Low.


## 2026-12-14 · RR4, Honest labels (batch, Claude Opus 5.5)

**Done, one commit each, each with tests that fail on the old code and a ui-check scenario:**

| Task | Commit | What a user now reads |
|---|---|---|
| RR4.1 S2 | 697c407 | Tonal distance is introduced, word for word, as decision 6 says: "TD is this app's own measure. For two notes it is log₂ of the interval's odd limit, Harry Partch's measure of an interval's simplicity; for two chords it adds that up over the voices. It is a model, not a standard unit." (tooltips, legend, the TD and Reading-the-map articles, the panel's Close-by line, which now names one number, TD). The TD article gives Partch's source and computes 3/2 → 1.58, 5/4 and 6/5 → 2.32, and says what TD is not. No text says what "the ear" hears. |
| RR4.2 S1, B9, KB-harmonic7, KB-bluesScale (two High) | ec7cd0b | Decision 5's wording: the harmonic series is *one explanation* of the dominant 7th's settled sound; "The fretted ♭7 is 31¢ above harmonic 7. Singers, slides and bends can reach the lower pitch." "The true ♭7" is gone. A root's 7th harmonic and another root share a fret, not a pitch (21/16, 471¢, against 4/3, 498¢). Of the Gs beside A, 16/9 and 9/5 are 27¢ and 49¢ above 7/4 (no more "every grid G"). The blue areas between the frets fade at both ends and print no ratio; the blue third's article gives no edges. |
| RR4.3 S3, KB-kingdoms, U8 | 3798d84 | Decision 7: "the three roots (I, IV, V)" for "the three fundamentals"; no parent and child; "a bend from the 6 toward the ♭7"; no kingdoms, cousins. One name each: "rubs" (not clashes, grinds), a note "Outside C major", a distance in half steps (a fret is a place on the neck or a bend), "a blues in A", and on the neck "the C box" for a place against "the C shape" for a chord's form: the box labels read "C (3) box", and "E (1) shape" once a chord is on the neck. |
| RR4.4 K33, R2, R3 | fdd57fa | Decision 3: no "Key role" line and no note roles from the notes. A note of the key shows its degree name and tendency ("Subdominant: tends down a half step to 3."; in a minor key "Subtonic: a whole step under the tonic; no leading-tone pull."). The 50 of the notes' 104 move lines that use their metaphors (the engine, the parent, the sibling, the house, the shadow tonic) are hidden; the rest say half step, whole step, color. |

**Decisions taken on your behalf (please check):**
- *"Tonic" stays where it is the standard term:* the function names (tonic, subdominant, dominant) and the Advanced part-writing lines. The key's home is "home" everywhere else. Removing "tonic" from the function names would have made the app less standard, not more.
- *The chord panel's "Smoothest moves" heading stays:* it lists half-step moves as well as P, R and L. The help card's link now uses the article's own title, "One-step moves: P, R and L".
- *A box versus a shape:* a box with no chord is "the C box"; the same box with a chord on the neck names the chord's shape there. That follows decision 7 to the letter and is how CAGED is usually taught (the C-shape position, the E-shape barre).
- *The notes' move lines:* rather than rewrite quoted lines myself, a line that uses one of the metaphors is not shown (the move keeps its standard name and explanation), and the plain ones are said in the app's words. They come back when Newton restates them.

**Shelved, for you:** the **errata round** with the wording of RR4.4: logged as ERRATA **E19** (and R5's workaround updated), not sent. When you want it to go: "send the errata round", and I copy ERRATA.md to the shared folder as round 4. Still waiting from RR3: **decision 16** (RNB3, borrowed chords other than ♭VII), task RR3.10.

**End checks:** `bin/test`: 415 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 38 passed, 6 known, 0 failed in WebKit and in Chromium. `bin/audit`: 3 High (U1–U3, RR6's, with you), 2 Medium (13 open Medium findings; NECK-3, LAYOUT-4, LAYOUT-5 untested), 4 Low. `bin/release-check`: RR4 4 of 4.


## 2026-12-14 · The fresh read of RR3 (batch; review on Fable 5.2, fixes by Claude Opus 5.5)

**The review.** Two independent passes on Fable 5.2, each given only CLAUDE.md's rule and the code RR3 changed:
`audits/review-rr3-a.md` (the neck: 60,283 shapes swept; 2 High, 6 Medium, 4 Low) and `audits/review-rr3-b.md`
(chord scales and the Blues view; 2 High, 3 Medium, 2 Low). I checked each High by derivation; all four held, and
three of them came from my own RR3 code. Registered as RNA1–RNA12 and RNB1–RNB7.

| Task | Commit | Fixed |
|---|---|---|
| RR3.8 RNB1, RNB2, RNB5 (High) | c9a7e60 | D♭7♭9 in C no longer lists a B♭ "from C major" (its notes alone); the tritone substitute is found by pitch (B7 in B♭ now Lydian dominant, matching the panel); its line is one reading among others. |
| RR3.9 RNB4, RNB6, RNB7 | e4d2363 | The Blues chord line names the Mixolydian's parent scale and offers only the minor pentatonic and the blues scale over all three chords; the major pentatonic's caption and the article corrected. |
| RR3.11 RNA1, RNA2, RNA3 (High) | ccddba5 | Shape names decided by the hand's reach where roots fit two shapes (Em7 xx2433 D, B7 x24242 A, ø7 x2323x A); a badly voiced shape is offered only if it is a taught grip (C13 857556 gone). |
| RR3.12 RNA5–RNA8, RNA12 | aa98c29 | The whole G-form barre comes after its parts; taught fingerings for movable grips (Gm7 3x333x 2 x 3 3 3; E-form 7♭9 1 3 1 2 1 4); "drop-3 voicings", not "shells"; articles in step. |
| RR3.13 RNA4 | 32df956 | The line under the neck: "B7 · x21202, a standard grip", or "a shape that fits". |

**Shelved, for you:** **decision 16** (RNB3): borrowed chords other than ♭VII. Since decision 8, ♭VII takes the chord's
notes plus the key's (B♭ Lydian), but E♭ in C still takes C minor's (E♭ Ionian) and Gm in C G Phrygian. I recommend
decision 8's derivation everywhere (E♭ Lydian, G Dorian; A♭ and Fm unchanged); both conventions are taught, so it is
yours. Task RR3.10 waits on it; the article meanwhile says what the code does.

**After the review (Lows):** RNA9 (ring-finger barres like x32333 listed but not offered), RNA10, RNA11.

## 2026-12-14 · RR3, True on the neck (batch, overnight, Claude Opus 5.5)

**Done, one commit each, each with tests that fail on the old code and a ui-check scenario:**

| Task | Commit | What a player now sees on the neck |
|---|---|---|
| RR3.1 G4 (High) | e275b47 | The standard open grips are offered and lead at the nut: A7 x02020, Gmaj7 320002, D6 xx0202, Em6 022020, E7sus4 020200, Bm7 x20202, D°7 xx0101, D/F♯ 200232. An open string may ring between fretted notes; never under a barre. In place of the old blanket rule: the fingers may not cross (x10331), nor arch over an open string and a higher note between two notes on the index's fret (F 10321x). |
| RR3.2 G5 (High) | a71df05 | No barre with notes two frets past it on both sides: Cmaj7 875557 and A♭maj7 431113 are gone; C major's box at frets 4–8 gives xxx557. Swept over 21 chord types × 12 roots in every box. |
| RR3.3 G6, G12 (High) | 540c6ba | A shape is named from the strings its roots lie on (CAGED: E 6 4 1, D 4 2, C 5 2, A 5 3, G 6 3 1): xx3211, xx5433 and xx7555 are the E shape. Each box label names the shape drawn in it; a pick no longer leaks to the next chord or to All boxes. |
| RR3.4 G7, G14 (High) | ccede98 | In the Blues view the chord's own scale is its Mixolydian (A7: A Mixolydian), named beside the pentatonics and the blues scale, never one read from A minor. The major pentatonic has its own five boxes, two notes on every string. |
| RR3.5 G8, G9, G10, G13 | c8914e1 | Voicing rules: an added note is not the note above the bass, a tension sits above the 3rd and 7th (Cadd9 x32030, C9 x3233x). A list of taught grips leads where it fits (B7 x21202 at the nut, E6 022120, A6 x02222, ø7 x2323x); any other shape is offered as one that fits, not as "the" shape. A barre counts as one finger: A6 one finger, Dm7 2 1 1, Bø7 1 2 1 1; Dsus4 1 3 4 as taught. |
| RR3.6 G11, G15, G16 | 6937c63 | Decisions 8, 9, 10: B♭ and B♭maj7 in C are B♭ Lydian, B♭7 Lydian dominant; D♭7 in C is named a tritone substitute (Lydian dominant), not "borrowed". Shells (3x343x, 3x443x, 3x333x, 7x776x) from Intermediate. Triads open on strings 3–1. At Beginner the neck's caption reads "The C major scale". |
| RR3.7 B11 | 3cd9b1a | Blues view: "home: A, drawn on A minor's map"; "bend up 2 frets"; no "7th harmonic" tag at Beginner; the ♭7 line's legend matches the line; a move's two chords clear from under the neck when a note is picked. |

**Decisions taken on your behalf (theory, by derivation; please check):**
- *What makes a fingering unplayable.* The old rule (no open string between two notes on the index's fret) refused A7 x02020. I replaced it with three narrower ones, each from a grip players use and one they don't: fingers may not cross (a finger two frets behind two higher fingers on lower strings: x10331, Gm7 310031); no open string *and* a higher note between two notes on the index's fret (F 10321x, Fmaj7 102210); four fingers on one fret only with no open string between (Gm7 shell 3x333x yes, F9 101011 no). Swept over every diatonic chord in every box: only the intended grips changed.
- *The tritone substitute's scale.* RR3.6 asked only that D♭7 in C not be called "borrowed". I applied the standard jazz rule to every dominant 7th a half step above a root of the key and off the key (D♭7, E♭7, G♭7, A♭7 in C; B♭7 in A minor): Lydian dominant, "the scale players use over a tritone substitute (for G7, resolving a half step down to C)".
- *G16's other items* (scale names for 7♭9 and 7♯5, avoid marks on V in minor, the 13 over ii, upper-triad charts over the bare root, box naming wording) were not in RR3.6's outcome; rather than close them unseen I re-filed them as **G18 (Low)**, after the review.
- *Where the standard list leaves a box empty of standard grips* (e.g. G♯m at the nut, 42110x), the computed shape is still offered, with no claim that it is the standard one (RR3.5's "say less").

**Noted, not changed:** Fmaj7 in a box at the nut now leads with xx3210 (open grip) where RR3.1's sweep had briefly shown 102210; before RR3 it was 132211.

**End of RR3:** `bin/test` 395 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 34 passed, 6 known, 0 failed in WebKit and in Chromium (seven new scenarios: neck-open-grips, neck-held, neck-box-names, blues-scales, neck-grips, neck-choices, blues-words). Audit: 5 High, all for RR4 (KB-harmonic7, KB-bluesScale) and RR5 (U1–U3). RR3: 7 of 7 tasks done.

## 2026-12-14 · RR2's six Medium tasks from the fresh read (batch, overnight, Claude Opus 5.5)

**Done, one commit each, each with a test that fails on the old code:**

| Task | Commit | What a user now sees |
|---|---|---|
| RR2.21 RA8, RA9, RA10, RA13, RA19 | 4d5f3ff | Lines written for a triad (Neapolitan, Picardy, borrowed ♭III/♭VI, the minor key's dominant, "home") no longer appear on that chord's 7th, sus or augmented form; the ♭VI rows use the chord's own notes; a smooth move explains its common tones only for a triad. |
| RR2.22 RA11, RA18, RA23 | eacd7e1 | ♭VII7 → I in a major key is named the backdoor cadence; the key's home comes first, before a parallel-mode tonic; a minor key's IV gets "Dorian IV back to i". |
| RR2.23 RA12, RA14, RA17, RA20 | 1c16fdf | After a respelling: the tritone substitute is numbered by its target (subV7/x, a letter above it); the voice lines and words follow the chord as spelled; a suspension's resolution comes first. |
| RR2.24 RA15, RA16 | 285daf9 | A respelled leading-tone 7th says it is the key's own vii°7 (spelled from the leading tone) and leads home as that chord does; a dominant 7sus4 takes Mixolydian. |
| RR2.25 RB2, RB3, RB4 | 94f34e1 | The circle of fifths in minor keys: its triangles carry the flat map's numerals, its notes the key's own spellings; no pure pitch (cents) on its rings, which close only in equal temperament. |
| RR2.26 RB5, RB6 | 06faa81 | The map's Advanced hover reads like the note panel: the ratio folded into the octave (G♯ in E: 5/4, 386.3¢, −13.7¢ from its fret), one tooltip per note. "The key's chords that hold" a note is by spelling: A♭ in A minor is no tone of E (V); G♯ is. |

**Decisions taken:** none needed beyond the derivations in the reports (each Medium was a plain error).

**End of RR2:** `bin/test` 311 unit tests, golden 38832/38832, story 657/657. `bin/ui-check --full`: 27 passed, 6
known, 0 failed in WebKit and in Chromium. Audit: 9 High, all for later milestones (G4–G7 in RR3, the two KB
articles in RR4, U1–U3 in RR5). RR2: 26 of 26 tasks done. The fresh read's Lows (RA21, RA22, RA24, RA25, RB7–RB10)
stay for after the review, as TASKS.md lists them.

## 2026-12-14 · The fresh read of RR2 (batch, overnight; review on Fable 5.2, fixes by Claude Opus 5.5)

**The review.** Two independent passes on Fable 5.2, as you asked, each given only CLAUDE.md's rule and the code
RR2 changed (not the batch log, the register or the commit messages): `audits/review-rr2-a.md` (chord panel and
neck: 7 High, 11 Medium, 7 Low) and `audits/review-rr2-b.md` (map, circle, note panel: 1 High, 5 Medium, 4 Low).
They swept all 24 keys and three levels and took screenshots. I checked each High by derivation before fixing it;
all eight held. Registered as RA1–RA25 and RB1–RB10; tasks RR2.13–RR2.26 in TASKS.md.

**The eight Highs, fixed, one commit each, each with a test that fails on the old code:**

| Task | Commit | What was wrong, and what a user now sees |
|---|---|---|
| RR2.13 RB1 | efd45c4 | D♯ minor's raised 7th was drawn "D (♭1)" and called off the scale (it is C𝄪, 15/8; "D" names 48/25); G♯ minor's F𝄪 and D♯ minor's Picardy F𝄪 the same. The key's own double sharp now leads; a plain name over a lattice detour carries no degree. |
| RR2.14 RA1 | a782d42 | A7 in C (V7/ii) was called a German augmented 6th in every major key. Ger+6 now only on ♭6, spelled from it (D♭ major: "spelled B𝄫 D♭ F♭ G"). |
| RR2.15 RA2 | cf71d05 | "V7 → i°7, Authentic cadence" onto a diminished chord on the tonic. No cadence closes on a diminished or augmented chord now. |
| RR2.16 RA3 | 1544099 | My RR2.9 rule gave the raised 7th's letter to any root on its pitch: subV7/VII in A minor read G♯7 (it is A♭7), in 9 of 12 minor keys. Now only the leading-tone chords take it. |
| RR2.17 RA4 | d3d0cd9 | My RR2.5 harmonic-minor reading compared by pitch: B°7 in A minor (with A♭) read "the A harmonic minor scale from B" and lost its Outside mark (93 cases). Now by spelling. |
| RR2.18 RA5 | 2dcec14 | A "scale" with two names on one fret (C°7 in C: … A B𝄫). Now: "not a scale of C major: its notes alone (the diminished scale, whole–half, fits any °7)". |
| RR2.19 RA6 | 334ceb1 | B°7 (with A♭) in A minor was "Home to the predominant". A °7 the key does not hold gets nothing from the key's table. |
| RR2.20 RA7 | a506946 | "vii in natural and in harmonic minor" on the half/fully diminished rows (predates RR2): natural minor's vii is a major 7th chord. Now: ø7 is vii of major (ii of minor), °7 vii of harmonic minor. |

Three of the eight were mine from RR2 (RB1's ordering made visible by RR2.6, RA3, RA4); the rest were older.

**Left as tasks, todo (the Mediums, which the release must close):** RR2.21 (RA8, RA9, RA10, RA13, RA19: lines
written for a triad shown on its 7th, sus or + forms), RR2.22 (RA11, RA18, RA23: the backdoor row, the order),
RR2.23 (RA12, RA14, RA17, RA20: numerals, voice lines and words after a respelling), RR2.24 (RA15, RA16), RR2.25
(RB2, RB3, RB4: the circle of fifths in minor keys, and no pure pitch on its 12-TET rings), RR2.26 (RB5, RB6: the
Advanced hover; "the chords that hold" a point). All `theory` tier, no decision needed; they can go in the next batch.
**After the review (Lows):** RA21, RA22, RA24, RA25, RB7–RB10, added to TASKS.md's list.

**Convention questions the reviewers raised (not errors; yours, or the guitarist's in RR7.4):**
- Gm7 in C gets G Phrygian (Dorian is the usual choice); A (V of ii) gets A Ionian where A7 gets Mixolydian ♭13.
- B♭7 in C: Mixolydian today, Lydian dominant by decision 8 (already RR3.6).
- VII in a minor key labelled "dominant" (many textbooks: subtonic). Applied chords also carry by-root numerals (II7).
- Note degrees ♭3 ♭6 ♭7 beside chord numerals III VI VII (decision 2); the reviewer suggests also calling the
  note numbering "a convention" in the panel, as the numerals sentence is.
- A key's own chords carry a second name that is not a chord of the key (G♯m / A♭m (ii) in F♯ major).

**Decisions taken on your behalf:** each fix took the narrowest change that makes the statement true (say less where a
true statement was not at hand: RA5's scale line, RA6's empty "What leads here"). RA7 predates RR2 but is High, so it
was fixed now rather than queued. The review findings were named RA/RB (by pass), not by area, to keep their source.

**Housekeeping:** pass B ran one Playwright script from the scratchpad outside the sandbox to click on the circle
(bin/shot takes one click); its files are in the scratchpad, not the repo. Both reports are committed in `audits/`.

**Tests (the end of the round):**
- `bin/test`: types ✓; 294 unit tests (277 before the round); golden 38832/38832; story 657/657.
- `bin/ui-check --full`: WebKit and Chromium each 27 passed, 6 known (U1, U2, U3, U5, U6, K35), 0 failed.
- `bin/audit`: every check ✓ but the findings: 9 High open, the same nine as before the round (G4–G7,
  KB-harmonic7, KB-bluesScale, U1–U3, all planned for RR3–RR6); the review's 8 are closed. 45 Medium open (29 + 16).
- `bin/release-check`: RR2 20 of 26 (the six Medium tasks); the plan has no problem. Not ready, as expected.

**Next:** the six Medium tasks RR2.21–RR2.26 (a batch, no decisions needed), then RR3.

## 2026-12-14 · Milestone RR2, Says less where it should, and one spelling (batch, Claude Opus 5.5)

**Done, in order, one commit each (all 12 tasks of RR2; none was `with Zahid`):**

| Task | Commit | What a user now sees |
|---|---|---|
| RR2.1 K38 | a0491c4 | Notes that spell no chord the app can name (C D♭ D; the open strings E A D G B) get their notes and intervals only, at every level: no numeral, role, move or scale. 186 of the 220 three- and four-note sets on C are such. |
| RR2.2 K40, K42 | 622aca4 | A role, a numeral or a key move is shown only where its premises hold: a chord type the panel knows, holding the triad it is read from; a slash chord over a note outside the chord (G7/C♯) gets no numeral. The "No standard role…" line is gone. |
| RR2.3 K39 | 50adf80 | A diminished 7th is read by where its notes lead: the vii°7 of each chord a half step above one of its notes (G♯°7 in A minor: vii°7 → i, and the same notes as vii°7/III, /iv, /VI). |
| RR2.4 K41 | 8fe5a92 | The spelling typed is the spelling shown (C♭ stays C♭, F𝄪°7 stays F𝄪°7); "Cmadd9" reads as minor add9; C2, C4 and C7+ get a hint about what they can mean. |
| RR2.5 K37, K34 | 9e090f6 | A minor key's dominants, as decision 4: V with its raised 7th, the leading tone, a half step under the tonic; v and VII "no leading tone: a weak, modal pull home", VII also V of III; VI listed as a stand-in for i (why V → VI is deceptive); the neck calls E7 in A minor "the A harmonic minor scale from E". |
| RR2.6 N3, N4, N2 | ea0c4d6 | A note is titled by the name clicked (C♯ in a blues in A, never D♭); one numbering against the major scale, no carets (decision 2), said once in the note panel. |
| RR2.7 M2 | 0336cdd | On the circle of fifths every chord name picks its own chord. The cause was not the seam: WebKit hit-tests small scaled SVG text by a box larger than its letters, so a neighbor's name took the click (37 names over the 24 keys, Safari only). The names now take no clicks; the triangle under them does. |
| RR2.8 K29, K30, M4, M5 | 4af61ca, 11f0e52 | One spelling rule: a chord from outside the key is spelled from what it does, and a root players do not write (B𝄫, F♭, a double sharp) takes the player's name (the tritone sub of E♭7 in A♭ is A7, numbered ♭II7). Each section lists a chord once, matched by pitch. On the map a second name has no degree, and the Advanced hover measures from the key's tonic (E major: G♯ is 5 above E, 386.3¢, −13.7¢ from its fret). |
| RR2.9 K32 | 4984e49 | From Intermediate, a major key's ♭VI goes to V (every voice down a half step), to ♭VII (the Aeolian cadence ♭VI–♭VII–I) and home (a chromatic mediant, the tonic held); ♭II → V comes down from Advanced. |
| RR2.10 K16 | 4bac503 | ii° → V in a minor key says, from Intermediate: "F → G♯ is an augmented 2nd. In part-writing F falls to E and the leading tone is reached from above." (decision 1). The motion itself is unchanged. |
| RR2.11 N5 | 9c03322, 41a11c0 | Pure ratios and cents only at Advanced, from the lattice point clicked: the D of V 9/8, 203.9¢; the D of ii 10/9, 182.4¢. The pitch-class lines ("In just intonation…", "Its family tree…") are gone. |
| RR2.12 T1 | 6989a30 | (No change on screen.) The three test blocks that cited the book now carry their derivation from standard theory and are named for what they assert; all held. Code comments that cited the book for a theory claim now give the standard reason. |
| G17 (new) | 799bc55 | The neck no longer calls G°7 in C "borrowed from the parallel key" (its D♭ and F♭ are in neither key); "borrowed" is said only when the parallel key holds every note of the chord. |

**Findings closed:** 19 planned (K38, K40, K42, K39, K41, K37, K34, N3, N4, N2, M2, K29, K30, M4, M5, K32, K16, N5, T1), and **G17**, new, found while building RR2.3: a wrong statement shown, so rated High and fixed at once, with a test that fails on the old code. Requirements now met: SAY-1, SAY-3, THEORY-2, THEORY-3, THEORY-4, UXC-2, SPELL-1, SPELL-2.

**Decisions taken on your behalf, and why** (each is in its commit):
- **RR2.5:** v and VII keep the dominant color on the map (their function is dominant, if weak); decision 4 named only V's. Two tests changed because decisions changed what they lock: E7 in A minor's scale is now "E Phrygian dominant, the A harmonic minor scale from E" (decision 4), and three degree tests now read ♭6, ♭7 and 1 (decision 2).
- **RR2.7:** the audit guessed the ring's seam; the measured cause was WebKit's text hit-box. The fix makes every chord name on the map and the circle click-through to its triangle.
- **RR2.8:** the ui-check sweep now types chords from outside the key as players write them (A in D♭, not B𝄫): since RR2.4 a typed B𝄫 keeps its spelling, so its own color chips (B𝄫6) were the sweep's input, not a fault. `sweep-spelling` was widened to the whole rule (F♭, C♭, E♯, B♯ outside a key that has them). On the map the second name drops its degree also for notes outside the key: F♯ under G♭ in C no longer reads ♯4 (the first name keeps ♭5). The double-spelling tooltip no longer says "a comma" (the gaps were 20¢ and 41¢).
- **RR2.9:** the rule's player names needed their numerals: a chord typed A in D♭ was "♯V". It now reads ♭VI, as it functions, for the borrowed degrees only (♭II ♭III ♭VI ♭VII); G in D♭ stays ♯IV, as spelled (♯IV against ♭V is a convention I left alone). A row whose root sits on a pitch of the key's scale takes the scale's letter (in D♭, B up a whole step lands on D♭m, i, not C♯m, ♯vii). The three new rows' terms: "Borrowed ♭VI to the dominant", "Aeolian cadence (♭VI–♭VII–I)", "Borrowed ♭VI home (chromatic mediant)".
- **RR2.10:** decision 1's line for ♭6 → raised 7; the reverse move gets "the leading tone rises to the tonic", and any other augmented 2nd only the fact. A test checks the line appears exactly where a voice moves by one, in all 24 keys.
- **RR2.11:** "Its family tree" went with the ratio line: it is chosen by pitch class too, and Advanced's pure pitch already says which harmonic a point is.
- **RR2.12:** V7 → I's table takes D → E where four-part textbooks prefer D → C (equal in frets). The table is not drawn anywhere in the app, so this is noted in the test, not a finding.

**Shelved:** none. **Recommended for declining:** none.

**For the reviewer or the next milestones (noticed, not changed):**
- ♯IV or ♭V for the chord a tritone above the tonic (G in D♭) is one more numeral question for the reviewer's note (RR7.4).
- `.ui-check/results.json` keeps each scenario's last result, so after a run with `--only` the summary counts can include stale entries (a "1 failed" that was a deliberate fail-without-fix check). A full run refreshes it; the audit read a full run here.
- RR3.6's D♭7 in C no longer says "borrowed" (G17's fix); it still has to be named a tritone substitute.
- New ui-check scenarios this milestone: circle-names, map-note-names, borrowed-goes, aug-second, note-pure-pitch, note-names, and the type-chord and typed-says-less extensions.

**Tests (the end of the milestone):**
- `bin/test`: types ✓; 277 unit tests pass (241 at the start); golden 38832/38832; story 657/657.
- `bin/ui-check --full`: WebKit and Chromium each 27 passed, 6 known, 0 failed (18 / 9 / 0 at the start). The 6 known
  are open findings of later milestones (U1, U2, U3, U5, U6, K35). 2 UI-rule findings (the Fit button's "⤢", U6).
- `bin/audit` (full): locked, golden, story, types, tests, kb, never-shown, spelling, offline, ui, size, packages ✓.
  High findings open: 9 (15 at the start), all planned for RR3–RR6 (G4–G7, KB-harmonic7, KB-bluesScale, U1–U3).
  The map check lists 5 built Must requirements without an automated test (8 at the start). 29 Medium open.
- `bin/release-check`: RR2 12 of 12 done; decisions all agreed; the plan has no problem. Not ready, as expected:
  RR3–RR7 remain.

**Next:** before RR3 starts, the milestone's fresh read: a new session with the strongest model reads every
sentence, name and shape RR2 changed, by derivation, since tag `rr2-start` (fdf6060).

## 2026-12-13 · Milestone RR1, True statements (batch, Claude Opus 5.5)

**Done, in order, one commit each (all 11 tasks of RR1; none was `with Zahid`):**

| Task | Commit | What a user now sees |
|---|---|---|
| RR1.1 K27, K28 | 1acc155 | A resting major chord's resolution lines are built from the two chords' notes: Cmaj7 → Am7 reads "three notes stay; the 7th steps down to the new root"; C6, Cadd9 and maj9 no longer get lines about a 7th or a 6th they lack. |
| RR1.2 H1, H2, H3 | 42077c4 | ⓘ facts: Am "is in C major and G major" (they differ by one note); "In A, all three roots are open bass strings. In E, two are, and B7 is an easy open chord"; a minor key's arc counted from its own tonic, with its minor neighbors. |
| RR1.3 KB5 | 310c0cc | Key basics: "ii, Dm, needs its D a perfect 5th under A: 10/9, 182¢, a comma (81/80, 21.5¢) under the 9/8 D that V needs (204¢)", the interval named from the ratios. |
| RR1.4 M1 | 6ac9630 | The key's diminished chord on the map is spelled from the key in all 24 keys (D♯° in E major, E♯° in F♯ major). Golden still agrees 100 %. |
| RR1.5 (8 findings) | d107f2e | Eight articles' guitar facts corrected, each grip and box checked against the voicing code (Bm 799777 is the E shape in G major's C box; a full bend is two frets; A minor box 1 at frets 4–8 …). |
| RR1.6 (8 findings) | faa85b8 | The articles' numbers come from the core: fit's real rule (harmonics 1, 3, 5, 7, 9) and its three marks; the tritone band the map draws (36/25, 631¢); TD's own pairing and both values for C → G (4.75 pure, 4.77 TD₁₂); C → Fm as near for the hand, far in the model; twelve fifths overshoot; the first overtone is harmonic 2. New check KB-3. |
| RR1.7 (4 findings) | 9aed688 | No book, notes or developer path in anything a user reads, the page's description included; all article summaries rewritten as one sentence that names its subject; two ⓘ point at the right thing. |
| RR1.8 H7, H8, H9, B10 | f8a8801 | P, R, L badges say what they are ("P: parallel (C → Cm)"); VL is "how many half steps the notes move"; G7 → C in A minor is not "outside the key"; the comma is 21.5¢; four doubtful tips fixed or removed; the blue note's marks (✓ ~ X) named. |
| RR1.9 K31 | 45a9ebe | The tritone-substitute line names the right notes ("the same tritone as F7's, A and E♭ (E♭ written D♯ in B7)"); minor V7 → VI, iv–V, V → IV, "leaves the key" and "borrows a note" said truly. |
| RR1.10 KB-drafts | 15ecd63 | The five draft articles are hidden: not listed, linked or opened by their address. |
| RR1.11 | d1ddd19 | The app is named Tonnetz, "a map of harmony for guitar", in the header, the title and the description; one sentence on the name in Reading the map. |

**Findings closed:** 33, as the roadmap planned for RR1 (14 High: K27, K28, H1, H2, H3, KB5, M1, KB6, KB-bends, KB-upperTriads, KB7, KB-tritone, KB-td, KB-readingMap; 15 Medium; 4 Low). **New finding:** H10 (Low), split from H9 (below).

**Decisions taken on your behalf, and why** (each is in its commit):
- **RR1.1:** the I → vi line's lead now reads "To its relative minor", not "Home to …": the line is also shown where the chord is not home (C → Am in A minor, III → i).
- **RR1.2:** the ⓘ facts moved into their own module so each can be tested in every key (no change on screen). H1's fact now says the chord "can be the pivot of a move from one key to the other" (pivot-chord modulation, the standard term).
- **RR1.5:** besides the eight findings, two details of the Low finding KB-low were fixed in passing (A minor's box 1 is at frets 4–8; the A, G and D boxes each span five frets). KB-low stays open for its other items.
- **RR1.7:** in the rewritten summaries I used decision 7's standard terms ("the three roots", not "fundamentals") ahead of RR4.3; the articles' titles still say "fundamentals" until RR4.3 renames them. "Resolves to" has no article that fits (toAny is the opposite direction), so its ⓘ now gives a one-line answer and no "More", as the task asks; the ⓘ code gained that form. The audit's never-shown check now also reads the page's title and description.
- **RR1.8:** H9's four tips are fixed, but the tooltips listed under it in the audit were left for after the review (TASKS.md). The process requires a done task's findings to be closed, so I closed H9 and registered those tooltips as **H10 (Low, INFO-5)**; TASKS.md's after-review list now names H10.
- **RR1.9:** the resolution table's tritone-substitute line names the dominant in players' names (F7, not E♯7; B♭7, not A♯7 with its C𝄪). The *target* of B7 read as ♭II7 is still shown as A♯, not B♭: that is RR2.8's one spelling rule.
- **RR1.10:** the Lucille tip fits no finished article, so it keeps its text and has no "More" (a tip's article became optional); the tuning-down tip links to Bends. **Requirement KB-4 was restated** to the outcome the task gives it (a draft not listed, linked or opened by its address), the scope decision 13 agreed; its old wording covered the help cards only. Please confirm the wording.
- **RR1.11:** **new requirement FAM-3** and feature "name" (no requirement covered the app's name). The subtitle sits under the name in the header, in grey, to keep the header's width; the old name is never-shown case-sensitively, so "harmonica players" in two articles still passes.

**Shelved:** none. **Recommended for declining:** none.

**For the next milestones (noticed, not changed):**
- RR4.1 will add "by ear" to the never-shown list; one tip says barbershop singers "tune it lower by ear", a true use of the phrase, so that pattern needs to be narrower than the words alone.
- The app has no dark theme (the stylesheet sets `color-scheme: light` only), so the dark screenshots equal the light ones; ART-1 asks for both.
- The Blues basics section "Their 7th chords" opens the 7th-harmonic article; RR4.2 rewrites that article and may want a better match.

**Tests (the end of the milestone):**
- `bin/test`: types ✓; 241 unit tests pass (205 at the start); golden 38832/38832; story 657/657.
- `bin/ui-check --full`: WebKit and Chromium each 18 passed, 9 known, 0 failed. The 9 known are open findings of later
  milestones (U1, U2, U3, U5, U6, K29, K30, K35, K38). 2 UI-rule findings (the Fit button's "⤢" glyph, U6).
- `bin/audit` (full): locked, golden, story, types, tests, kb, never-shown, spelling, offline, ui, size, packages ✓.
  High findings open: 15 (29 at the start). The map check lists 8 built Must requirements still without an automated
  test (10 at the start). 42 Medium findings open.
- `bin/release-check`: RR1 11 of 11 done; decisions all agreed; the plan has no problem. Not ready, as expected:
  RR2–RR7 remain.

**Next:** before RR2 starts, the milestone's fresh read (TASKS.md, *The end of a milestone*): a new session with the
strongest model reads every sentence, name and shape RR1 changed, by derivation, since commit 8db57dd.

