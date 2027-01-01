# Tonnetz: goals, and how features flow down from them

This is the top of the design. Everything else (the [requirements](REQUIREMENTS.md), the
[features](FEATURES.md), the [architecture](ARCH.md), the [roadmap](../ROADMAP.md), the UI) answers to it:

- **Every feature serves at least one goal.** A feature that serves none, or works against one, is changed or
  removed.
- **Every goal is backed by features.** A goal without enough features is a gap, and the gap goes on the
  roadmap.
- **Every feature is specified as testable requirements**, each linked to the tests that prove it.
  `bin/goal-health` turns the results into a health score per goal and per feature.

Goals given by Zahid on 2026-12-13 (feedback F1); the wording, the
tensions and the points marked *added* are Claude's reading, for him to correct.

---

## 1. What Tonnetz is for, and for whom

**Tonnetz is a creative space for harmony.** Harmony is the ground a song stands on: the lead and the voice play over
it, and it carries the song's story, where it rests, where it turns, where it changes key. Tonnetz is where that
ground is found and shaped, by ear and by hand, before the song is worked out in full elsewhere (Zahid, feedback
F291, 2026-12-30).

It is also a working instrument for understanding harmony: the twelve notes, the chords they make
and the moves between those chords, drawn as one map and read from whichever key the player is in, with every
chord, note, move and shape one click away.

**It writes nothing by itself.** The app composes no song and no progression, and does nothing magical. It is the map and
the tools; every choice is the songwriter's (G12; F292, 2026-12-30).

**What it is not.** It is not a tab or score editor, nor a studio. The detail of a finished song (its lead, its parts, its
engraving) belongs to tools made for that, such as Guitar Pro, and a song goes there from here as a file. A feature
that would make Tonnetz a second one of those is turned down; one that helps find or shape the harmony is welcome.

**Guitar is the first instrument, not the only one.** The map, the moves and the Composer are about harmony; the neck is how
it is played today. Others may follow. Nothing in what the app says of harmony may depend on the guitar without
saying so.

**Who uses it:**
- **Songwriters and composers**, professionals among them: to find the harmony under a tune or a lyric, to try the chord
  they would not have thought of, and to shape how a song turns.
- **Professional music teachers**, to teach with: in a lesson, on a shared screen, as something to send a
  student home with.
- **Musicians, mostly guitarists, at every level**, from a beginner to a highly professional player.

**What is at its center: the harmonic map in its torus form, read together with the instrument.** On a fretted instrument a note is its fret, one
of twelve, so the Tonnetz closes on itself: twelve notes and twenty-four triads, each once, on a torus with no edge. That form is what
makes it a concrete map for harmony in the context a guitarist already knows, the fretboard: which chords are near, what each move keeps and what it
changes, and where each lies under the hand. A search that was guess, trial and error gets a map to go by; the ear still chooses (G12). (Zahid,
feedback F336, 2026-12-31.)

**Why it cannot afford to be wrong, anywhere.** That framing is mathematical, it is powerful, and it is not familiar, even among professional
musicians, largely because the torus form of the map, and what it can do, has not been clearly shown to them. Closing that gap is this app's work, and it
asks a skeptical expert to trust an unfamiliar map. They can test the map only on what they already know: the chord, the cadence, the shape they have played
for years. One wrong statement there, and the map is dismissed with it. So there is **zero tolerance for a technical mistake or an
inconsistency** in anything the app says, draws, names or plays. It is a condition of every release and comes before any feature (G1, SAY-9; F336).

**Why it is needed.** Many tools suggest chords, and many write them down. Tonnetz joins four things that are usually
apart: a map on which near chords are near, the reason a chord works, the shape of it under the hand, and the user's own
ear as the judge. (Others do parts of this, so the app never claims to be the only one.)

**Why it has a book, when anyone can ask an AI.** Most people will learn music theory by asking: a search, a video, a long
chat with an AI. Zahid learned that way, and met its limit: every search and every chat starts fresh, so the context is
lost, and much in music confuses when it is met outside the larger picture. Each answer may be good and still not fit the
last one, in its names, its numbering or its assumptions. So the app carries **one account of harmony**: concise,
complete enough to stand on, and consistent throughout, with the same words and the same signs in the book, the panels,
the map and the neck, tied to what the user is doing (F292).

**What they use it for.** They come back to it regularly to **understand**, to **compose** and to
**experiment** on their own musical journey. Teaching matters, and it happens as **learning by doing**: the
user does something (picks a chord, tries a move, changes the key) and the app answers. The app is not a
course to read through.

**Why it exists.** Meaning moves a learner on. A player who knows only chord shapes and a few songs can stay stuck
for years, and one true reason (that a major chord's 3rd and 5th are close to harmonics of its root, so the three
notes sound as one) can spark the curiosity that carries them on to scales, melody and composing. So the app gives
those reasons in small doses, at every level, at the moment they explain what the user is doing, and never in the
way. This is the app's premise (Zahid, feedback F14, 2026-12-14).

## 2. Top-level goals

| ID | Goal | In one line |
|---|---|---|
| **G1** | **Correct and sound** | Every statement about theory, the instrument and what musicians do holds against established theory and playing practice. Correctness is paramount, **with zero tolerance for a technical mistake or an inconsistency**: the app asks even professionals to trust a map they do not know, and they judge it by what they do know (§1). It is better to say less than to be wrong, to mislead or to confuse. A user may explore past what the knowledge base covers, and the app still never says something false or senseless about what they built. |
| **G2** | **Learning by doing, at every level** | A beginner, an intermediate player and a professional each get an app that is complete and in their own words, and each learns by acting and seeing the answer. A teacher can teach with it. |
| **G3** | **True to the guitar** | Guitar is the first instrument the app plays. What the neck shows is how the guitar is played and taught: shapes a hand can hold, the names guitarists use, the blues as it is played. |
| **G4** | **Doorways to depth** | Whoever wants to learn about a thing can do so inside the app, in the context of what is on screen, through doorways that are easy to find and never in the way. What they find is one account, concise and coherent from end to end: a term means the same in the book, the panels and the map, and each part knows its place in the whole (F292). |
| **G5** | **A clean tool for the working musician** | A player who already knows the terms has a clean, functional tool for trying ideas and looking up progressions, cadences and moves, with no clutter. A move musicians commonly make is there, whether it stays in the key or leaves it: no rule of the app's own stands in the way (F93). |
| **G6** | **Every screen used well** | On each device (desktop first, then phone, then tablet) the layout and sizes make what matters in the context clear and readable: which chord, which note, which string, which box, which intervals, which fingers. What does not matter there is hidden or dimmed. |
| **G7** | **Artful and elegant** | The look and the presentation suit people who love music: the app itself evokes art, and the art serves the function. |
| **G8** | **The maths and physics of music, told truly and well** | The app does not shy away from the deep technical ground when it shows why music works. It is accurate, told with a human voice and a poetic touch where that fits, names the real people behind the ideas, and uses no more jargon than the truth needs. It is built in layers, from what a thing means in music down to the maths and physics beneath. It is offered in small doses, at every level including Beginner, at the moment it explains what the user is doing: one true, plain sentence and a doorway. Meaning is what moves a learner on (F14). |
| **G9** | **Consistent and familiar** | Two similar activities work the same way. A control looks like what it does and works as people expect. One musical thing has one name, one look and one color everywhere, in every common browser. |
| **G10** | **Fast and light** | The app runs fast and smoothly in the browser and uses no more of the user's machine (processor, memory, battery, data) than the task needs. An engineering goal, given by Zahid on 2026-12-13 (feedback F6). |
| **G11** | **A place to compose** | Harmony explored first: wander, listen, keep what you like (F291). Start from any chord, hear what can come next, build a progression, and move to another key. The app offers what musicians do and says why it works; the user makes the music. (Zahid, feedback F95, 2026-12-22.) |
| **G12** | **The musician decides** | The app is here to help, to show and to filter. It never decides for the musician or the composer, and does nothing magical or surprising. It writes no song and no progression of its own: it gives the map and the tools, and the songwriter chooses (F292). (Zahid, feedback F138, 2026-12-23.) |

### The foundation

Two statements carry everything else in the app: **a note is its fret**, and **a move belongs to its chords; the
key says what it means**.

### The bedrock: a note is its fret

On the guitar, the app's first instrument, a note *is* its fret: one of twelve, as on any instrument tuned in twelve equal
steps (Zahid, feedback F87, 2026-12-22). Everything
else in the app stands on this.

- **The key decides a note's spelling, never its identity.** G♯ and A♭ are one note with two names; a chord is the
  same chord wherever it is drawn and however it is spelled.
- **So the map is always a torus:** 12 notes and 24 major and minor triads, each once. The flat map is a window on it,
  drawn at true tonal distance, and wide enough that some notes and chords appear more than once.
- **Copies are one thing.** What is done to one copy (picking it, pointing at it, moving to it) is done to all, and
  near means near on the torus, across the window's edge too.
- **Pure tuning is a separate reading,** shown where it explains something and always labeled as pure. It never makes
  two notes of one fret.

It serves G1 (what is said is true of what is played), G3 (the neck) and G9 (one musical thing, one look). How it
is built is decision D4 in [ARCH.md](ARCH.md); its requirements are MODEL-8 and MAP-16.

### A move belongs to its chords; the key says what it means

(Zahid, feedback F93, 2026-12-22.) G7 → C is the same change of hands in every key: G stays, B rises a fret to C, F
falls a fret to E. No key makes it exist and none can take it away. What a key adds is meaning. The app is built in
that order, and each layer adds to the one under it:

1. **The ground: frets.** Notes and chords, and how far apart they are. No key.
2. **The moves: what the notes of two chords do.** Two different things live here and are not confused. *Smoothness*
   is how little moves, and is the same in both directions. *Pull* is where a chord's notes lean (a tritone closing, a
   note rising a half step onto the next chord's root), and has a direction. Neither needs a key.
3. **The key: what a move means here.** ("The key" is a home note and a scale on it: C major, A minor or G Mixolydian.) It spells the notes, numbers the chords, and says what job the move does. The
   same G → C arrives home in C major and leaves home in G major. A *cadence* is more than a move: it is how a
   phrase ends, and it is heard in a key. G7 → C is the move of the authentic cadence in C; in the middle of a phrase
   it is only a move. In C, D7 → G is V7 of V, a visit inside the key; F♯7 → B reaches a chord C major has no place
   for, so the app names the key it belongs to: V7 → I in B.
4. **Practice: what players do with it.** Which progressions are in common use, and in which style. V → IV is at home
   in rock and the blues and rare in classical harmony; a dominant 7th that leans elsewhere in a jazz standard is home
   itself in a blues. Players think in progressions, not pairs: ii–V–I, ♭VI–♭VII–i and i–♭VII–♭VI–V are each one
   idea, and a move that lives in one is shown as part of it.

The level then decides how much of this is shown.

**What follows:**
- **The key names, explains, adds and orders. It never removes.** A move that comes from a chord's own notes is
  there in all 24 keys.
- **A move is listed for a reason a musician would give:** a pull in its notes, a job in the key, or established use
  in a style. Without one it is not listed (every triad could go to 23 others), and it can still be played on the map.
- **Theory explains what players do and never overrules it.** Where theory has no neat explanation for a move in
  common use, the move is listed all the same, and the app says that it is done and in which style.
- **When a sentence is not true of a move, the sentence goes, not the move.**
- **A move is one fact, read from either end.** If G7 goes to C, then G7 leads to C.
- **Changing key is changing the reading, not the ground.** A pivot chord is one chord with two jobs: Am is vi in C
  and ii in G, and D7 → G is then a way home in G. The app's home key changes only when the user changes it.
- **Moves and progressions are shown apart, and refer to each other.** What a chord does in this key (its role, what comes
  next and before, cadences, progressions) is one half of its view; what it does by itself, in any key, is the other. A
  step of a progression that is also a move of the chord's own carries a mark that says so.
- **One home at a time, everywhere.** The map, the neck, the chord's view and the key's view count from the same home,
  and the map's title names it. Choosing a mode moves home: the seven notes stay, the numbers, roles and progressions
  change. A chord's own scale (G Mixolydian over G7 in C major) moves nothing: it is pointed out, not chosen (F100).
- **Outside the key is still named.** A note or chord from outside has its number, and a word for why it is there:
  borrowed from the parallel key, the dominant of a chord of the key, or outside.
- **What players do, not what listeners hear.** The app says what the notes do and what musicians do with them. It makes
  no claim about what the ear expects (F98).
- **Three kinds of near are kept apart:** near on the map, strong in pull, common in practice. V → I has the strongest
  pull and is not a move between triangles that share an edge.
- **An order is a judgment, and says so.** The app has counted nothing, so it does not say "most used".

It serves G1 (a list that leaves out a common move misleads), G3 (what players play), G5 (the look-up can be
trusted), G9 (one fact, one name) and G11 (composing is choosing the next move). How it is built is decisions D5 and
D6 in [ARCH.md](ARCH.md); its requirements are THEORY-10 to THEORY-16. The milestones are in
[ROADMAP.md](../ROADMAP.md).

### Principles that follow from G12

- **Only the user changes the music.** Nothing enters, leaves or changes in a progression, and the home key and the
  chosen chord do not move, unless the user did it.
- **Options, not answers.** What the app offers comes with its reason and its alternatives, and the user can filter it.
  It says what an option does, and never that it is the one to choose.
- **An order says what it orders by.** Something has to come first in a list; the reader can tell why it does.
- **A default is seen, and easily changed.** The shape on the neck is the shape that is played and added.

### Principles that follow from G1

These bind every change, and CLAUDE.md's *What counts as correct* states the standard they are checked against.

- **Say less rather than be wrong.** When the app cannot state something with confidence it shows the facts it
  has (the notes, the intervals) and stops.
- **Exploration is free; nonsense is not.** A user can build any chord, in any key, however impractical. The
  app may say that a chord has no usual name or cannot be played. It never dresses such a chord in a numeral,
  a role or a resolution that makes no sense.
- **The plain statement comes first** (*added*). A poetic line may follow a true plain one and never replaces
  it. History and attributions are facts too: an idea is credited to who found it, and a legend is told as a
  legend.
- **The app's own model is called its own.** Tonal distance, its bands and any coined term are labeled as the
  app's, with the standard term given first.
- **Every request is weighed first.** A request or a piece of feedback is judged as a musician and teacher
  would judge it before it is built, and is declined, with the reason, when it is unsound
  (CLAUDE.md, *Feedback*).

### Ahead: your own AI, with the app as its instrument (v0.3)

(Zahid, feedback F292, 2026-12-30.) A user brings the AI they already use, and it works through the app: it sees what
the user sees (the key, the song, the chord chosen), and answers with what the app has: a chord lit on the map, a move
played, a shape on the neck, the page of the book that explains it. The app is the harness: it holds the context a fresh
chat lacks, and the facts, so that the conversation stays on one account of harmony. It is a means to G2, G4 and G11, not
a goal of its own, and the two tensions below bind it: it proposes, and the musician decides. An AI that writes the song for the user is
not what it is for.

### Scope

- **In:** harmony as a guitarist meets it: keys, chords, their functions and moves, scales and modes, the
  neck and its shapes, the blues, tuning and the harmonic series as the ground beneath them.
- **In since 2026-12-23 (the Composer):** a progression in time: beats, bars, tempo and rests, each chord with its shape.
- **Out, for now:** rhythm within a chord (strumming, picking), notation and tab editing, ear training as drills, other instruments'
  fingerings, accounts, and anything of the user's stored on a server. (Since v0.2 the user's songs are kept by name in
  their own browser, DO-40: Zahid, 2026-12-31.) (Sound, and building a progression, are *in*:
  see §7b.)

## 3. Tensions, and how they are resolved

| Tension | Resolution |
|---|---|
| **G4 (everything can be learned here) vs G5 (no clutter).** | Depth is one click away and never on screen by default: an ⓘ beside the term, "More" into the knowledge base. The working surface carries names and numbers, not explanations. |
| **G2 (levels add) vs G5 (the professional wants the cleanest view).** | A higher level adds *vocabulary and reach* (more chords, more moves, the standard terms), not more prose. Explanations written for a learner belong to the lower levels and to the knowledge base. Today Advanced is the longest panel, which works against G5: see §7a. |
| **G1 (say less) vs G2 (a beginner needs a plain answer).** | Plain words must still be true words. If the true statement cannot be made plain, the Beginner level leaves it out and the knowledge base carries it. A simplification that is false is not shown. |
| **G1 (say less) vs G5 (a common move is there).** | Saying less is about claims, not about moves. A list of where a chord goes claims to hold what matters, so leaving out a common move is itself misleading. The move stays, with only what is true said of it. |
| **G5 (a common move is there) vs G2 (a beginner's short list).** | The level limits how many moves show and in what words. It is the level that shortens a list, never the key, and the first ones shown are the ones to learn first. |
| **G1 (exploration without nonsense) vs G5 (try anything).** | The app accepts any input and scales its claims to what it can derive: a named chord gets its full panel, an unnamed set of notes gets its notes and intervals. |
| **G8 (the why, at every level) vs G2 and LVL-3 (Beginner's plain words).** | At Beginner the dose is one plain, true sentence with no term the level has not got; the numbers and the maths stay behind the doorway (F14, decision 18). |
| **G8 (a poetic touch, real people) vs G1.** | The plain statement comes first; names, dates and stories are checked like any other fact. |
| **G8 (the app's own beautiful model) vs G1 (standard theory).** | The locked map and its distances stay as they are, labeled as the app's own, with the standard idea each one models named beside it. |
| **G7 (artful) vs G6 (readable).** | Readability wins where they meet: no ornament may cost legibility of a name, a number or a finger position. |
| **G6 (desktop first) vs phone and tablet.** | One layout idea, three arrangements. The desktop is designed first and fully; the phone must at least never hide what a tap opened. |
| **G3 (how players really play) vs G1 (one right answer).** | Where practice varies (fingerings, box numbering, names of shapes) the app shows the commonest form and says it is a convention. |
| **G7 (artful) vs G10 (light).** | Motion is allowed only as the answer to an action, and it ends. Nothing animates, redraws or runs on a timer while the user is not acting. |
| **G4, G8 and what comes next (a growing knowledge base, sound) vs G10 (a small, quick first load).** | What the first view does not need is loaded when it is asked for. The first load has a size budget (`audit.json`, `budgets`). |
| **G11 (offer what comes next) vs G1 (no rule of the app's own).** | A library can hide what it lacks. So a chord's own pulls are always shown, whatever the library holds; a row says its style and never how common it is; and progressions can be added. |
| **G11 (compose) vs G5 (no clutter) and the scope.** | The app helps choose chords. It does not write songs, reharmonize by itself, or edit strumming, tab or notation. The Composer holds chords in time and has a tab of its own, out of the way until it is opened. |
| **G12 (the musician decides) vs G2 (a beginner needs a place to start).** | A short list with the simplest option first is help, not a decision: its reason is given, the rest is a click away, and nothing happens until the user picks. |
| **The user's own AI (ahead, v0.3) vs G1 (correct) and G12 (the musician decides).** | What the AI says is shown as the AI's, never as the app's; what can be computed (a name, a number, a job, a shape, a distance) it asks of the app. It acts only when asked, and what it would change is offered, heard and taken or left, one step to undo. |
| **The user's own AI (ahead, v0.3) vs the app with no server, and privacy.** | It is off until the user connects it. Then the user's words and song go to the AI they chose, by their own account, and the app says so before the first time. Without it the app is whole, and nothing leaves the computer. |
| **A pure browser app (ARCH §7) vs G10.** | With no server, every computation runs on the user's device, so the budgets are also held on a processor four times slower than the desktop's. |

## 4. Terms

- **Goal:** an outcome the app exists for (G1 to G12).
- **Capability:** a group of features that together serve a goal (for example *NECK, the neck and its
  boxes*). The headings in REQUIREMENTS.md.
- **Feature:** something a user can use (for example `info-popup`), named in [FEATURES.md](FEATURES.md) under
  its capability, with the requirements that specify it.
- **Requirement:** one testable statement a feature must meet, with an ID (`SPELL-2`), its goals, a priority
  (**M**ust / **S**hould / **C**ould), a status and how it is verified.
- **Test:** what verifies a requirement. Automated: a unit test (vitest), a ui-check scenario that walks the
  feature in a browser like a user, or an automated audit check. A stated manual check can be added and does
  not replace an automated one.
- **Target:** a browser that ui-check runs in. WebKit (Safari's engine) and Chromium (Chrome's) are required.
  Safari itself and a real phone are checked by hand before a release.
- **Finding:** something a review audit found wrong, kept in [audits/FINDINGS.md](../audits/FINDINGS.md) until
  it is fixed, with the requirement it breaks.
- **Level:** Beginner, Intermediate or Advanced, set by one switch for the whole app.
- **Locked:** a definition of the app's own model that does not change without Zahid's explicit OK (CLAUDE.md,
  *Locked*). Locked means "do not change", not "standard theory".

## 5. The flowdown

Goals → capabilities. The features under each capability are in [FEATURES.md](FEATURES.md), the requirements
in [REQUIREMENTS.md](REQUIREMENTS.md), and the dashboard shows the whole tree with its scores.

```
G1 Correct and sound
├── THEORY  What the app says about harmony holds
├── SPELL   One spelling rule
├── MODEL   The app's own model, locked and labeled
└── SAY     It says less rather than something wrong
G2 Learning by doing, at every level
├── LVL     Three levels
└── DO      Learning by doing
G3 True to the guitar
├── NECK    The neck and its boxes
├── VOIC    Voicings a hand can play
└── BLUES   The blues
G4 Doorways to depth
├── INFO    Quick answers where you are
└── KB      The knowledge base
G5 A clean tool for the working musician
├── PANEL   The chord look-up
├── NOTE    The note look-up
└── MAP     The map and the circle
G6 Every screen used well
└── LAYOUT  Layout and readability
G7 Artful and elegant
└── ART     The look
G8 The maths and physics of music, told truly and well
└── DEEP    Depth in layers
G9 Consistent and familiar
├── UXC     Consistent
├── FAM     Familiar
└── PLAT    Every browser
G10 Fast and light
└── PERF    Speed and weight
G11 A place to compose
└── COMP    Progressions, keys and the row
G12 The musician decides
└── USER    Show and filter, never decide
```

## 6. Health score

`bin/goal-health` reads REQUIREMENTS.md, FEATURES.md and the register of findings, runs every linked unit
test, reads the last ui-check result of each scenario in each browser and the last automated audit, and rolls
the results up:

- **A requirement's score:**
  - **1.0:** built (✅), every linked test passes in every required browser, and no finding is open against
    it;
  - **0.5:** built with no automated test, built with a test not yet run, partly built (🟡), or built with an
    open Medium or Low finding;
  - **0:** a gap (⬜), a linked test fails, or a High finding is open against it.
- **Weights by priority:** Must 3, Should 2, Could 1.
- **A goal's health** is the weighted average over the requirements that name it; **a feature's**, over its
  requirements.
- It also lists the built requirements with no automated test, and any problem in the map: a requirement in
  no feature, a feature with none, a link to a test or scenario that does not exist, a scenario that verifies
  nothing, a finding that names no requirement. A problem in the map fails a unit test too
  (`tests/process.test.ts`).

The dashboard, `.goal-health/index.html`, shows the same at every level (goal → capability → requirement →
test), with the ui-check scenarios per browser, the last audit and the open findings.

The score answers "how well are we meeting each goal?" and points at the gaps that cost the most. It measures
what is specified and tested, so it can only be as honest as the requirements are complete: the review audit
(§7, AUDIT.md) is what finds a missing requirement.

## 7. The goal audit

Done at each milestone, and whenever feedback has been taken in ([AUDIT.md](../AUDIT.md) §3): features that
work against a goal, goals not yet backed, and feedback that points at a goal or requirement we lack.

### 7a. Features that work against a goal (change or remove)

| # | What | Against | Proposed action |
|---|---|---|---|
| A1 | Advanced shows the most prose of the three levels (a median of 3,192 characters a panel, against 592 at Beginner). | G5 | Decide what a level adds (finding U10, LVL-4): terms and reach, not explanation. |
| A2 | A chord the app has no name for still gets a numeral, a role and resolutions. | G1 | Scale the panel to what can be derived (findings K38, K39, K40; SAY-1, SAY-3). |
| A3 | Tonal distance is presented as what the ear hears. | G1, G8 | Label it as the app's own model (finding S2, decision 6). |
| A4 | The map opens too small to read, with the details folded away. | G6, G2 | Findings U1, U2. |
| A5 | Beginner text carries theory jargon. | G2 | Findings K35, B8, M3, H4 (LVL-3). |

### 7b. Gaps (goals not yet fully backed)

| Gap | Goal | Requirement |
|---|---|---|
| Sound: a chord, a move or a progression cannot be heard. "Understand, compose, experiment" without hearing is half the instrument, and a teacher needs it most. | G2, G5 | DO-5 |
| Choosing another key takes away a chord picked on the map, though not a typed one; "common chords" lists do not say their order (`audits/musician-decides.md`). | G12 | USER-1, USER-2 |
| A link that carries the whole state, for a teacher to share or project. | G2 | DO-7 |
| A compact Advanced view for the professional. | G5 | LVL-4 |
| Tablet layout; a usable phone layout. | G6 | LAYOUT-2, LAYOUT-3 |
| A stated design language and a design review. | G7 | ART-1, ART-2 |
| Articles in layers, from the music down to the maths; people and history. | G8 | DEEP-1, DEEP-3, DEEP-4 |
| Numbers in the articles checked by code. | G1 | KB-3 |
| Safari itself and a real phone, checked before a release. | G9 | PLAT-2 |
