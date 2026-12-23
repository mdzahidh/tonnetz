# The book inside Tonnetz: outline

**Status:** revised 2026-12-15 for feedback F31 (the book's stance and its shape), on the outline first written
for F30 (task RR6.17). Chapter 1 is written (`src/book/ch01-one-string.md`) in the earlier two-layer shape, and
is to be re-laid in the shape of section 1 (see section 4). No other chapter is written. What waits on Zahid is
in section 7.
**Written:** 2026-12-15, in the role of AGENTS.md *Your role* (musician, guitarist and teacher; first principles
in the mathematics and physics of sound; a writer for every level), with docs/MUSICIAN_BRIEF.md.

**What it proposes, in short.** Twenty-two short chapters in five parts, and two one-page breakouts. Part I is
the foundation: from one vibrating string, through the two things the ear does with harmonics (it hears
near-misses rub, and it binds what fits one series into one note), to the frets, the grid and the map. Parts II
to V retell what the articles already hold (a key, moving between chords, the neck, the blues) as chapters that
lean on Part I. Three chapters are new since the first outline: the platform (Chapter 3), four-note chords
(Chapter 12, proposed, for Zahid to confirm) and the minor key (Chapter 13). Eight new interactive figures in
Part I and one small one in Chapter 13; everything else reuses drawings the app already makes.

**Decided (Zahid, 2026-12-15).**
- **Harmonics is the book's spine** (F31): said with confidence, each idea named once, not offered as "one
  reason". The stance is the first part of section 1.
- **The book's figures make sound,** synthesized in the browser, for illustration in the book. So sound is
  planned as a first-class part of each figure (what is heard is listed with each chapter, and the rules are in
  section 5). Every sound is started by the reader, never by the page, and is quiet by default.
- **Spectrograms are computed** by the app from the harmonic series, as the working figures; at most one
  recorded plate, labeled as a recording, in Chapter 1 (section 4).

**Conventions used below.**
- Cents are given as *pure minus fret*: the 5th is **+2.0¢** (the pure 5th is above its fret), the major 3rd
  **−13.7¢** (under its fret). Every number in this outline was recomputed from the ratios; the derivations are
  with each chapter so a reviewer can check them.
- Notes and chords are counted one way (decision 26): 1 ♭3 4 5 ♭7, and i ii° ♭III iv v ♭VI ♭VII in minor.
- "The app's own" marks the measures that are this app's model and not textbook theory: TD, TD₁₂, VL, the bands.
- **[I]**, **[A]** and **[M]** mark a section for Intermediate, a section for Advanced, and a section of the
  strand "The math" (section 1). After each mark come the section's heading and its teaser: the one line a
  reader sees while the section is folded.
- **Three kinds** says, chapter by chapter, which claims are derived, which are hearing research and which are
  practice (section 1). Names and dates of the hearing research are *to verify*, like the history.
- **Heard** lists what a chapter's figures sound when the reader presses play. Each is also drawn, so a chapter
  read with the sound off loses nothing it claims.
- Open strings at A4 = 440 Hz (the usual convention): E2 82.41, A2 110.00, D3 146.83, G3 196.00, B3 246.94,
  E4 329.63 Hz.
- History (names, dates) is listed as *to verify against a standard source before the chapter is written*
  (requirement DEEP-3). Nothing historical in this outline is yet checked to that standard.

---

## 1. The stance, the voice, and the shape of a chapter

### The stance: harmonics is the spine

This is not a guitar method with some physics in front of it. The book starts from the harmonics inside one
note and follows them, with simple arithmetic and the reader's own ears, to the chord, the scale, the minor key,
the dominant and the blues. Its aim (Zahid, F31) is a working model a player can carry: what makes notes agree,
what makes them rub, and so what to reach for and what to pass through quickly.

The model has two halves. Both are established in hearing research. The book names each once, says it plainly,
and then uses it.

- **Fusion, and the virtual root.** Tones whose harmonics all fit one harmonic series tend to be heard as one
  sound, and the ear gives that sound the pitch of the series' lowest member, even when nothing is sounding
  there. The standard names are **fusion** and **virtual pitch** (the "missing fundamental"). The account of a
  chord's root as a virtual pitch is Terhardt's, refined by Parncutt. The book calls a chord's virtual pitch its
  **virtual root**, and says once that this is its own short form of the standard term.
- **Roughness.** Two components close in pitch beat. Past a few beats a second the beating turns into a
  harshness, which is strongest when the two are a small fraction of a critical band apart (in the middle of
  the guitar's range, around a half step) and is gone when they are well separated. The account is
  Helmholtz's; Plomp and Levelt measured it. Roughness is one part of what listeners call dissonance, not all
  of it: fit to one series (fusion) and familiarity count too, so the book never ranks "dissonance" by the
  roughness model alone, and gives the textbooks' sorting (perfect and imperfect consonances; sharp and mild
  dissonances) as practice.

From these, in order, the spine. Each step is derived in its chapter and checked there.

| | The step | Where |
|---|---|---|
| 1 | A note is a whole series: 1, 2, 3 … times its fundamental. | Ch. 1 |
| 2 | Two notes are smooth where their harmonics coincide and rough where they nearly do. | Ch. 2 |
| 3 | A note that sits on harmonic n of a bass has every one of its own harmonics on the bass's series: m·(n·f) = (m·n)·f. | Ch. 3 |
| 4 | The major chord is a root with its harmonics 3 and 5 (4 : 5 : 6). All of it lies on one series, so it fuses, "as if a single note was strummed". | Ch. 3 |
| 5 | The major scale is three such chords on roots a 5th apart, F, C and G, each root the harmonic 3 of the one before. Their harmonics 5 give A, E and B; their harmonics 3 give C and G again, and D. | Ch. 9 |
| 6 | In a minor chord the ♭3 is off the root's series. A C E is 10 : 12 : 15: the one series that holds all three belongs to F, a note outside the chord. | Ch. 3, 10, 13 |
| 7 | The diminished chord B D F is harmonics 5, 6 and 7 of G: V7 without its root. | Ch. 10, 11 |
| 8 | The dominant 7th chord is 4 : 5 : 6 : 7. | Ch. 12, 20 |
| 9 | The augmented chord is 16 : 20 : 25: no perfect 5th, and far up its series. | Ch. 12, 13 |
| 10 | A note a half step from a chord tone rubs: the avoid note, and the blue 3rd against the chord's 3rd. | Ch. 19, 21 |
| 11 | The pure scale's own 5th from D to A is 40/27, 21.5¢ narrow: even one pure key does not close. Followed outward, that crack is the comma, the frets and the map. | Ch. 6, 7, 8 |

**Three kinds of statement, and the reader can always tell which.**

- **Derived.** Arithmetic on the harmonic series, the string and the frets. Said flat. The sum is in "The math",
  and a figure or an experiment lets the reader check it.
- **Hearing research.** What ears have been measured to do: fusion, virtual pitch, roughness. Said with
  confidence, named and credited once, never as "one reason".
- **Practice.** What the key and the style decide: which chord is home, what resolves, what a tradition avoids
  or prizes. Said just as plainly, with its owner: "in tonal music", "in the blues", "by convention".

On the page the wording carries it in the story, as just described, and each chapter's summary is sorted under
the three heads in plain words (*Worked out · Hearing research · Practice*), so a reader sees at a glance what
rests on what. No sentence leans on physics for something the key or the style decides, and none hides a
measured fact behind "some say".

**Where the physics stops** is said in the same breath as the claim it bounds. The first five are agreed with
Zahid (F31); the last three come out of the derivations and are marked *added*.

| The claim | Its boundary |
|---|---|
| A fused chord sounds stable. | Stable is not the same as home. Resolution also needs the key: Am → F is vi → IV in C, not an arrival, and a piece can end on Am. The Picardy third is the historical witness that minor was felt as less final. |
| 4 : 5 : 6 : 7 fuses. | When it is tuned pure. On the frets the ♭7 is 31.2¢ above harmonic 7, and in tonal music V7's tritone is what pulls. The blues' I7 is where fusion wins. |
| The tritone is tense. | It is not the roughest interval: the half step is (on the lowest strings the whole step matches it). The major 7th's rub is against the lower note's harmonic 2: in the model about half the half step's, near the tritone's, though harmony teaching calls it, with the half step, a sharp dissonance (practice). Its power is ambiguity: it is its own inversion, and it belongs to two dominant 7ths (the tritone substitution). |
| The augmented chord sounds unmoored. | Not because of a filtered spectrum. It has no perfect 5th; its notes are harmonics 16, 20 and 25, four octaves up their series; and on the frets it cuts the octave in three equal parts, so any of its notes can be the root. |
| The pure scale is three pure chords. | It still holds one sour 5th: D–A is 40/27, 21.5¢ narrow. |
| *Added.* A minor chord's series belongs to a note outside the chord. | That is the arithmetic. What listeners take as the root of A C E is still, mostly, A (A and E are 2 : 3). The research says the minor chord's root is *less certain* than the major chord's, with C and F as rivals. So the book says "less firmly one note", never "its root is F". |
| *Added.* B D F is harmonics 5, 6 and 7 of G. | With F at harmonic 7. The key's own F (the 4 of C) is 27.3¢ above that, and the fret's is 31.2¢ above. |
| *Added.* Roughness is why avoid notes rub. | It explains the rub, not the rule: the same rub is prized in a major 7th chord and in a dominant's ♭9, and a whole step (the 9 over the root) rubs too, in the chapter's grips about as much in the model. What gets avoided is practice. |

### The voice

The book speaks as a teacher sitting beside a player who has a guitar on their knee and the app open: second
person, present tense, short sentences, one idea to a paragraph, and nothing claimed that the reader cannot
see on the figure or hear on their own instrument a moment later. It starts from what a player has already
noticed (the chime over the 12th fret, the G string that is never quite in tune, the chord that sounds like
home) and gives the reason for it, plainly first; an image or a turn of phrase may follow a true plain
sentence and never stands in for it. A term arrives when it is needed, standard name first, in bold once, and is
then simply used; a symbol arrives the same way, read aloud once where it first appears (section 3). Numbers are
few in the story and complete in the strand under it. Where there are two schools, the book gives the commonest
and says it is a convention. Where it rests on hearing research it says so by name and does not hedge; where the
key and the style decide, it says that as plainly.

### The frame of a chapter

Every chapter has the same frame, and inside it the same six movements, so that the story reads in five to
eight minutes.

*At the head.*
- **You'll need.** The chapters, and the few chords or skills, this one builds on, each a link. Often one line.
- **After this you can.** Two or three things the reader will be able to do, hear or explain: abilities, not
  topics.

*The story, in six movements.*
1. **The question.** One thing a player would really ask, in their words. It is the chapter's first line.
2. **See it.** The idea on one figure, which the reader works where working it teaches more than looking. It
   holds the chapter's **one worked example**: a single case carried through with every step shown, in the key
   on screen.
3. **Try it on your guitar.** One experiment, two minutes, no equipment. It is the proof: the book never asks
   to be believed.
4. **Why it matters.** What this changes in what you play or hear: a chord, a habit, a mistake explained.
5. **In the app.** One button, "Show me on the map" (or the neck, or the blues): it closes the book on the app
   in exactly the state the chapter was describing. The book points into the instrument; it does not replace
   it (goal G2, learning by doing).
6. **Where next.** One sentence that makes the next chapter's question feel necessary.

*At the foot.*
- **Exercises,** of three kinds: **Ear** (with the book's sound), **Neck** (on the reader's guitar) and **Map**
  (in the app; until the map arrives in Chapter 8, on the chapter's own figure). An unmarked exercise is for
  everyone; the others carry the same Intermediate and Advanced marks as the sections. Each can be checked: a
  button plays or shows the answer.
- **Summary.** A few lines, sorted into the three kinds.
- **Key terms.** The chapter's terms and symbols, each a link into the lookup (section 3).

### Levels in the flow

**One story, unmarked, with the deeper sections where their subject comes up.** The narrative is written so
that every sentence is true and a Beginner can read all of it (the premise, G8 and DEEP-5: meaning is for
everyone). It carries no level mark. A deeper section sits in the flow at the point where a curious reader
would ask for it, and its heading is marked **Intermediate** or **Advanced**; the contents page shows the same
marks under each chapter. All levels are visible in one book, clearly marked, because seeing what lies a level
up is what draws a reader on (Zahid, F31).

- **Folded, never hidden.** A section above the reader's level shows its heading, its mark and one teaser line,
  and opens with one click. The teaser is a true question that the section answers ("Is a half step rough
  because of its ratio, or because of how the ear is built?"); it is never a claim, and never a question with
  nothing behind it. The level switch decides only what starts open.
- **Open everything.** One control, at the head of every chapter and of the contents, remembered: every section
  of every level, and the math, open.
- **The math is a separate strand, not a level.** Sections marked **The math** hold the derivation, the proof,
  the edge cases and the sources. They sit in the flow like the others, and they have their own switch ("Show
  the math", remembered), off until asked for at every level. A reader with the mathematics and without the
  vocabulary can follow the derivations from Chapter 1 on; an Advanced player who wants none sees none.

Three rules keep it true, and each can be tested.

1. **The story never depends on a folded part.** Read with everything folded, a chapter is complete and correct,
   and nothing in it points at a section the reader cannot see open. (Test: each chapter's story-only text in
   the snapshot; no link from the story into a marked section.)
2. **A higher level adds depth and never corrects a lower one.** No "strictly speaking" that takes the story
   back. So the story's own sentences are already exact, in plain words: "close to", "as good as", "a little
   high".
3. **No text bridges two levels or two conventions** (decision 26). A marked section is written at its own level
   and does not re-say the story in other terms.

This is requirement DEEP-1 (layers; a reader can stop after any one and has been told nothing false) made into a
page shape.

**Examples follow the reader.** Figures are drawn for the key on screen, C major as the fallback (for a minor
key, Part I builds on the relative major's tonic, as *Key basics* does today). The guitar experiments of Part I
are the exception and say so: they use the open strings, because that is where a string rings free. The blues
chapters follow the blues root on screen, with A as the fallback (the key the blues articles use now).

---

## 2. The parts and chapters, in reading order

| Part | Chapters | What it is | For the reviewer's release |
|---|---|---|---|
| **I. Why notes agree** | 1–8 | string → harmonics → two notes (roughness) → many notes (fusion) → frets → intervals → 12-TET → the grid → the map | **Core. All eight.** |
| **II. A key** | 9–13, breakout A | 9 to 11 retold from *Key basics* and its articles; 12 (four-note chords, proposed) and 13 (the minor key) new | **Core:** 9 and 10. Then 11, 12 and 13. |
| **III. Moving between chords** | 14–16, breakout B | Retold from the moves articles | Second wave |
| **IV. The neck** | 17–19 | Retold from the neck articles | Second wave (19 can come later) |
| **V. The blues** | 20–22 | Retold from the blues articles | Second wave (22 can come later) |

**The chapters.** Reordered on 2026-12-17 (F60): Breakout A became Chapter 11, Chapter 7 lost its "Breakout" label,
and Chapter 18 was split, its second half becoming Chapter 20. The printed numbers changed; the ids (the files'
stems, in links and addresses) did not, so the id column differs from the number from Chapter 11 on. On 2026-12-23
(F106) *The tritone* became a chapter of its own, 17, and the numbers after it moved by one.

| No. | Id | Chapter | Its question |
|---|---|---|---|
| 1 | ch01 | One string, many notes | Where does the chime over the 12th fret come from? |
| 2 | ch02 | When two notes agree | Why do some pairs of notes sound like one thing, and others fight? |
| 3 | ch03 | Many strings, one note | Why does a full E chord sound like one huge note? |
| 4 | ch04 | Where the frets go | Why do the frets crowd together as they climb? |
| 5 | ch05 | Every interval's family tie | Which of the twelve intervals come from the root's own harmonics? |
| 6 | ch06 | The bargain in every fret | Why isn't my guitar built to play pure intervals? |
| 7 | ch07 | The grid that never comes home | Don't pure 5ths, far enough, bring you back? |
| 8 | ch08 | The map is a window | What am I looking at when I open this app? |
| 9 | ch09 | Three chords make a key | Why do so many songs get by on three chords? |
| 10 | ch10 | The chords between, and the other home | Where do a key's minor chords come from? |
| 11 | brA | The circle of fifths is the map rolled up | Why is it a circle? |
| 12 | ch11 | Home, away, and the pull back | Why does one chord sound like arriving? |
| 13 | ch12 | The fourth note | What does the 7 in a chord name add? |
| 14 | ch13 | The key with two movable notes | Why does A minor keep borrowing a G♯? |
| 15 | ch14 | The smallest moves | How do I change chords with the least motion? |
| 16 | ch15 | Being pulled | How do I make any chord sound like a destination? |
| 17 | ch24 | The tritone | Why do two notes six frets apart want to move? |
| 18 | ch16 | Color from outside the key | Where do the chords that are not in the key come from? |
| Breakout | brB | Two rulers (the app's own) | |
| 19 | ch17 | The key under your hand | How do I see seven notes in a whole neck? |
| 20 | ch18 | Chords you can hold | Which strings? |
| 21 | ch23 | Fewer notes, more notes | What can I play with two notes of a chord, and what does a six-string grip add? |
| 22 | ch19 | A chord's own scale | Which notes can I add to this chord? |
| 23 | ch20 | Twelve bars, three chords | Why does the blues sound settled on a 7th chord? |
| 24 | ch21 | One scale over three chords | Why do some of the five notes sting? |
| 25 | ch22 | Beyond three chords | What makes a blues change sound like a change? |

**Where fusion and the virtual root enter: their own chapter, Chapter 3.** Chapter 2 is about two notes and
already carries two ideas and both of the book's measurements; fusion is about many notes and one pitch, seven
later chapters lean on it (9 to 13, 18 and 20), and it has to come while the pure ratios are still in view,
before the frets disturb them.

A chapter not yet finished is a draft and is hidden (decision 13); the articles it would absorb stay as they are
until it is. So the book can go out at any size from ten chapters up without a dead link.

---

### Part I · Why notes agree

*The foundation. One string, then two, then a whole chord heard as one note; then twelve frets, the endless
grid, and the window onto it that is this app's map. Eight chapters, each resting on the one before.*

#### Chapter 1 · One string, many notes

*Written, in the earlier two-layer shape; to be re-laid in the shape of section 1 (section 4 lists what moves).*

**The question.** "When I touch the string over the 12th fret and it chimes, where does that note come from?
I only plucked one string."

**The arc.**
1. A plucked string does not make one note. It swings as a whole, and at the same moment in halves, in thirds,
   in quarters: every way that keeps both ends still.
2. Each of those ways sings its own pitch: 2, 3, 4, 5 … times the frequency of the whole. These are the
   **harmonics**; the lowest, harmonic 1, is the **fundamental**, and it is the note you name.
3. The ear binds them into one tone. Their mix is the tone's color (**timbre**): pluck near the bridge and the
   high ones grow; pluck over the 12th fret and every even one vanishes.
4. A light touch at the right place silences every way of swinging that moves there, and leaves the ones that
   were already still at that point. That is the chime: you did not add a note, you removed the others.
5. Read off the first six: root, octave, a 5th above that, the next octave, a major 3rd, a 5th again. A major
   chord, inside one string. (The reader is left holding that; Chapter 3 opens it.)

**Figures.**
- **1a · The string (interactive; the book's flagship).** A string drawn end to end. The reader drags to pluck
  it anywhere and lets go: it moves as a real plucked string does and dies away in a few seconds. Beside it,
  the same motion taken apart into its first eight harmonics, each a small string of its own with a bar for its
  strength. The reader can switch any harmonic off and on, and can rest a "finger" lightly anywhere along the
  string to see which ones survive. *Why interactive:* the whole idea is that one motion is many at once, and
  that cannot be seen in a still; dragging the pluck point and watching the even bars drop to zero at the
  middle is the lesson. It moves only when plucked, and stops (goal G10's rule on motion; it is also the
  physics).
- **1b · The note's fingerprint (interactive, driven by 1a).** The same eight strengths as a row of bars on a
  pitch line, named by note for the root on screen: the first sight of a **spectrum**. It also
  draws the spectrum over time as the note decays (the computed spectrogram), and one real spectrogram plate
  sits beside it, labeled as a recording.

**Heard.** The pluck itself, with the color changing as the pluck point moves. Then the tone built up: harmonic
1 alone (a plain, flute-like hum), then 2, 3, 4 … added one by one, until at about eight the hum has become a
string. Any one harmonic alone, to hear that the chime at the 7th fret really was inside the note. The light
touch: the full note, then what is left.

**Try it on your guitar.** On the A string: touch lightly, directly over the 12th fret wire, pluck, lift: the
octave (harmonic 2). Over the 7th fret: an octave and a 5th (harmonic 3, E). Over the 5th: two octaves
(harmonic 4). Now the hard one: just on the nut side of the 4th fret: two octaves and a major 3rd (harmonic 5,
C♯). Then pluck the open string normally at the 12th fret, and again an inch from the bridge, and hear the
color change.

**Why it matters.** Every note you have ever played was already a chord of sorts. The rest of the book is what
follows from that.

**Absorbs / links.** Absorbs `harmonics` (which stays as the look-up entry). Links `cents`.

**You'll need.** A guitar, in tune, and the names of its open strings. No theory and no earlier chapter.

**After this you can.** Play the chimes of harmonics 2, 3, 4 and 5 on an open string and name them; say what a
harmonic, the fundamental and timbre are; change a note's color with the picking hand and say why it changes.

**Worked example.** The open A string, 110 Hz: its first six harmonics named (A, A, E, A, C♯, E), then found as
chimes over frets 12, 7 and 5 and just short of fret 4.

**Exercises.** *Ear:* the full note, and the note with harmonic 3 switched off: which is which? [I] Hum harmonic
3 of a ringing open string, then check it against the chime. *Neck:* the four chimes on the low E string, named
(E, B, E, G♯). [I] Harmonic 3 at its other still point (fret 19); harmonic 5 short of frets 9 and 16. [A]
Harmonic 7, two thirds of the way from fret 2 to fret 3. *Figure:* pluck where bar 3 vanishes. [I] Before
plucking at a quarter of the string, say which bars will be missing (4 and 8).

**Marked sections.**
- [I] *The first eight harmonics, named.* "Which note is each harmonic, and does each one have a fret?" The
  table over the root on screen: note, interval, ratio, cents against its fret. It carries the warning the app
  already gives: harmonic 3 is the chord's 5th and harmonic 5 its 3rd.
- [I] *Harmonic, overtone, partial.* "Is the first overtone harmonic 1 or harmonic 2?"
- [I] *More places to find each chime.* "Where else along the string does harmonic 5 ring?"
- [I] *Who worked this out.* "Who gave harmonics and nodes their names?"
- [M] The modes of an ideal string; strengths for a pluck at a point; where each node lies in frets; what the
  model leaves out (real strings).

**Three kinds.** *Derived:* the modes and their frequencies, the nodes, the strengths for a pluck at a point,
what a light touch leaves. *Hearing research:* the ear binds a string's harmonics into one note at the
fundamental's pitch and hears their mix as timbre. (This is fusion in its simplest case; it gets its name in
Chapter 3.) *Practice:* where players pluck for tone; chimes ("natural harmonics") as a technique.

**Key terms.** harmonic, fundamental, timbre, spectrum, node; [I] overtone, partial, cent; [M] mode,
inharmonicity.

**Key facts and derivations.**
- Ideal string of length L fixed at both ends: mode n has n half-waves, nodes at k·L/n, frequency n·f₁, with
  f₁ = (1/2L)·√(T/μ) (tension T, mass per length μ). *History to verify:* Mersenne, 1636, for the laws;
  Sauveur, about 1701, for "harmonic" and "node".
- Plucked at a fraction p of the length, mode n starts with strength proportional to sin(nπp)/n². At p = ½,
  sin(nπ/2) = 0 for every even n: the even harmonics are absent. Nearer the bridge the 1/n² fall is offset for
  longer, so the tone is brighter.
- A light touch at L/n leaves modes n, 2n, 3n …; the lowest, n·f₁, is the pitch heard.
- Where the nodes are, in frets from the nut (a point at fraction x of the string is at 12·log₂(1/(1−x)) frets):
  1/2 → 12.00; 1/3 → 7.02; 1/4 → 4.98; 1/5 → 3.86; 1/6 → 3.16; 1/7 → 2.67. So harmonics 2, 3 and 4 ring over a
  fret wire, and harmonic 5 a seventh of a fret short of the 4th (Chapter 4 explains why).
- On the A string (110 Hz): harmonics 2–7 = 220, 330, 440, 550, 660, 770 Hz = A3, E4, A4, C♯5, E5, and a G5
  31¢ low.
- Real strings are slightly stiff, so their upper harmonics run a little sharp of whole multiples
  (inharmonicity). On a guitar it is small; the book says so once, in *The math*, and calls the figure a model.

---

#### Chapter 2 · When two notes agree

**The question.** "Why do some pairs of notes sound like one thing, and others fight?"

**The arc.**
1. Play two notes and you have two whole families of harmonics in the air at once.
2. Put the second note a pure 5th above the first and every second harmonic of the upper lands exactly on every
   third of the lower. They agree, over and over, all the way up.
3. A pure major 3rd agrees too, a little later: its 4th harmonic meets the lower note's 5th.
4. Move the upper note slightly and the meeting places split into near-misses. Two pitches that nearly agree
   **beat**: a slow swell you can count. Agreement is not a matter of taste; you can time it with a watch.
5. Pull the two further apart and the swell quickens to a flutter, then to a harshness too fast to count:
   **roughness**. Further still it clears, and there are two smooth pitches. The ear is at its roughest for
   pitches about a half step apart.
6. So two notes sound smooth when their harmonics either land together or keep well clear of each other, and
   rough when many of them nearly meet. The simple ratios are the ones where they land together. The half step
   is the roughest of the twelve intervals: every harmonic of one note sits a half step from its partner in the
   other.
7. That is half of agreement: not rubbing. The other half is stranger. Notes can agree so well that the ear
   stops hearing them as separate at all. (Chapter 3.)

**Figures.**
- **2a · Two families (interactive).** Two rows of harmonics on one pitch line: the root on screen, and a second
  note the reader slides from the root up to its octave. Wherever a harmonic of one meets a harmonic of the
  other the pair lights up; a near-miss shows a small gap, and the swell of the beat is drawn under it at its
  true rate. The slider clicks gently into the pure intervals and shows the fret marks beside them. *Why
  interactive:* sweeping through an octave and watching the rows lock at the 5th, the 4th and the 3rds and
  shatter between them is the whole theory of consonance in ten seconds; a still can show one interval, never
  the landscape. This is also the computed form of the picture Zahid describes in his spectrograms (two single
  notes whose harmonics overlap). One more switch, *one harmonic each*, strips both notes to plain tones, for
  beat 5: the experiment in which roughness was measured.
- **2b · How rough is each interval (still, computed; inside an [A] section).** One curve across the octave: the
  roughness of two string tones as the upper one rises, summed over their pairs of harmonics with Plomp and
  Levelt's curve. It is expected to dip at the simple ratios (the 5th, the 4th, the 3rds and 6ths) and to peak
  beside the unison (the half step) and, lower, beside the octave (the major 7th, about half as rough as the half step),
  with the middle of the octave a hill and not the summit; the chapter prints what the computed curve shows. It is a model and is labeled as
  one: how deep each dip is depends on the tone's mix of harmonics.

**Heard.** The two notes of 2a together as the slider moves: the wobble slowing to stillness as it reaches a pure
5th, and quickening on either side. With *one harmonic each* on, two plain tones drawn apart from a unison:
swell, flutter, roughness, then two smooth pitches. The one comparison the whole book rests on, as two buttons
side by side: a pure major 3rd (still) and the fretted major 3rd (beating, about ten times a second on middle
C). The meeting pair of harmonics can be soloed, so the reader hears *where* in the sound the beat lives.

**Try it on your guitar.** Two chimes against two fretted notes, guitar tuned with a tuner. (a) The A string's
7th-fret chime (E, 330.0 Hz) against the open high E string (329.6 Hz): all but still, one slow swell every
two or three seconds. (b) The A string's chime just short of the 4th fret (C♯, 550.0 Hz) against the high E
string fretted at the 9th fret (C♯, 554.4 Hz): a clear wobble, four or five times a second. The A string is
telling you where it thinks its major 3rd is, and the fret is disagreeing.

**Why it matters.** Beats are how you tune. Roughness is why a half step stings, and why a 3rd on the two lowest
strings growls where the same 3rd high on the neck is sweet. Every "rub" later in the book (the avoid note, the
blue 3rd against the chord's 3rd) is this chapter.

**Absorbs / links.** New. Links `cents`, `tuning`, `harmonics`, `avoidNote`.

**You'll need.** Chapter 1. A tuner.

**After this you can.** Say which harmonics of two notes meet, for any simple interval; hear a beat and count
it; tune two strings by making a beat stop; tell beating from roughness.

**Worked example.** A and the E above it, over A = 110 Hz: A's harmonics 3, 6, 9 … and the pure E's harmonics
2, 4, 6 … are the same pitches (330, 660, 990 Hz).

**Exercises.** *Ear:* two pairs of notes, one pure and one a little off: which one beats? [I] Count the beats
in ten seconds and say how many hertz apart the two pitches are. [A] Two plain tones drawn apart: say where the
roughness is worst and where it is gone. *Neck:* the two chimes of "Try it". [I] F and A on the two lowest
strings (fret 1 and open), then the same two notes two octaves up on the top two strings (frets 6 and 5):
which pair growls? *Figure:* slide to the 4th and read which harmonics meet (the upper note's 3rd, the lower
note's 4th).

**Marked sections.**
- [I] *Which harmonic meets which.* "A 5th's harmonics first meet at 2 and 3. Where do a minor 3rd's?" The rule
  for a ratio p/q; **consonance** and **dissonance** as the standard terms.
- [I] *Counting beats.* "How many times a second does the fretted major 3rd on middle C wobble?"
- [A] *Roughness, measured.* "Is a half step rough because of its ratio, or because of how the ear is built?"
  The critical band; Plomp and Levelt's curve; figure 2b; why one interval is rougher low on the neck than high.
- [M] Two sines as one beating tone; the beat rate; the model behind figure 2b and its limits.

**Three kinds.** *Derived:* which harmonics coincide for a ratio p/q; every beat rate; every value in cents.
*Hearing research:* slow beats are heard as a swell and fast ones as roughness; roughness depends on how far
apart two components are as a fraction of the critical band (Helmholtz, 1863; Plomp and Levelt, 1965); for
tones with harmonics, that makes the simple ratios the smooth ones. *Practice:* where a style draws the line
between consonance and dissonance. It has moved over the centuries (the 3rd was once counted a dissonance, and
counterpoint still treats a 4th above the bass as one): acoustics ranks the roughness, a style decides what to
do with it. *History to verify.*

**Key terms.** beat, roughness; [I] consonance, dissonance, ratio; [A] critical band.

**Key facts and derivations.**
- Upper note at p/q times the lower (lowest terms): q·(p/q)·f = p·f, so harmonic q of the upper coincides with
  harmonic p of the lower, and again at every multiple. 5th, 3/2: 2nd meets 3rd. 4th, 4/3: 3rd meets 4th.
  Major 3rd, 5/4: 4th meets 5th. Minor 3rd, 6/5: 5th meets 6th. Half step, 16/15: not until the 15th and 16th.
  The simpler the ratio, the sooner and the more often they meet.
- Over A2 = 110 Hz: pure E3 = 165 → 330, 660 shared; pure C♯3 = 137.5 → 550 shared.
- Beats: two pitches f and f′ swell |f − f′| times a second.
  - Try-it (a): 3 × 110 = 330.00 against E4 = 440·2^(−5/12) = 329.63 → 0.37 a second. In cents: 1.96.
  - Try-it (b): 5 × 110 = 550.00 against C♯5 = 440·2^(4/12) = 554.37 → 4.4 a second. In cents: 13.69.
- The figure's two buttons, on C4 = 261.63 Hz: 5 × 261.63 = 1308.13 against 4 × E4 (329.63) = 1318.51 → 10.4
  beats a second on the frets, none pure. The 5th: 3 × 261.63 = 784.88 against 2 × G4 (392.00) = 783.99 → 0.9 a
  second.
- Roughness inside one octave. Half step (16/15): harmonic k of one note is 111.7¢ from harmonic k of the
  other, for every k. Major 7th (15/8): the upper note is 111.7¢ under the lower note's harmonic 2, and the
  pattern repeats upward. Tritone: its first rubbing pair is the lower note's harmonic 3 against the upper
  note's harmonic 2 (3 against 2 × 45/32 = 2.8125, a ratio of 16/15), higher and weaker than those. So the
  tritone is rough, and less rough than the half step; about as rough as the major 7th, whose harmonics rub
  against only every second harmonic of the lower note.
- The same 3rd, low and high (the [I] exercise): F2 and A2 are 87.31 and 110.00 Hz, 22.7 Hz apart; F4 and A4
  are 349.23 and 440.00 Hz, 90.8 Hz apart. Below about 500 Hz the critical band is roughly 100 Hz wide whatever
  the pitch (*figure to verify*), so the low pair sits deep inside one band and the high pair near its edge.
- Where roughness peaks: at about a quarter of a critical band (Plomp and Levelt). In the middle of the guitar's
  range that is a little under a half step; in the bass it is a wider interval. (*Figures to verify before the
  story's "about a half step" is printed.*)
- Two accounts, both standard, and the book uses both. **Roughness** (this chapter; Helmholtz, 1863, measured by
  Plomp and Levelt, 1965) says what rubs. **Fusion** (Chapter 3) says what becomes one. They measure different
  things: a minor chord is smooth and less fused; a major 7th chord is fused and has a rub in it. Neither says
  what a piece of music does next: that is the key and the style. *History to verify.*

---

#### Chapter 3 · Many strings, one note

*New (F31). Fusion and the virtual root, as one central picture: the platform with holes.*

**The question.** "When I strum a full E chord I am playing six strings. Why does it sound like one huge note?"

**The arc.**
1. Chapter 1 said the ear binds a string's harmonics into one note. Test how. Take a note and silence its
   harmonic 1: the pitch does not move. (A phone's small speaker does this to every bass note, and you still
   hear the bass line.) The ear is not reading the lowest thing in the air. It finds the series that fits what
   is there, and hears that series' bottom note, sounding or not.
2. Picture a series as a platform: planks at 1, 2, 3, 4 … times a low note, and nothing between them. A sound
   may have holes in it. What it may not do, if it is to be heard as one note, is put anything between the
   planks.
3. One line of arithmetic. A note that sits on plank n has its own harmonics at 2n, 3n, 4n …: planks, every
   one.
4. So put three notes on planks 4, 5 and 6. Those are a root, its major 3rd and its 5th: the major chord, the
   same A, C♯ and E you read off one string in Chapter 1. Everything the three strings sound lies on one
   platform. The ear does what it did in beat 1: it hears one thing, and gives it the platform's bottom note,
   which is the chord's own root, two octaves down. This is **fusion**, and that bottom note is the chord's
   **virtual root**.
5. Your open E chord is exactly this. Its six strings are planks 2, 3, 4, 5, 6 and 8 of an E one octave below
   your lowest string: a platform with two holes, at 1 and 7, and nothing between the planks.
6. Now lift one finger: E minor. Nothing rubs; Chapter 2 has no complaint. But the G is not on E's platform, and
   nearly all of its harmonics fall between the planks. A platform that holds E, G and B does exist. It belongs
   to a low C, a note that is not in the chord. The chord is as good as ever. It is no longer one note: it is
   three notes that get on well.
7. The footnote, in the story itself: the frets do not put the strings exactly on the planks. The 5th is as good
   as on. The major 3rd is a little high. The ear's plank-finding is forgiving, so the chord still fuses, and
   the small miss is heard as Chapter 2's slow beat. (Chapter 6 is why.)

**Figures.**
- **3a · The platform (interactive).** A low note's series drawn as a row of planks, on the pitch line of 2a.
  The reader stands notes on it (the chord on screen, to begin with), and each note lights its own harmonics:
  on a plank, or between two. One button, *find the platform*, draws the lowest series that holds every note
  sounding, and plays its bottom note. Presets: a note with harmonic 1 removed; 4 : 5 : 6; the open E chord;
  the same chord with its 3rd a fret lower. *Why interactive:* fusion is the claim that many sources collapse
  into one pattern. The reader has to build the pattern, knock one note off it and watch the platform jump
  away, to believe that a chord's root is something found and not something agreed.
- **3b · Three notes, one family (interactive, small).** The major triad on the root on screen as three rows,
  and above them the one low family they all fit, harmonics 4, 5 and 6 marked. One switch: *pure / on the
  frets*. On the frets the 3rd's row slides 13.7¢ and its meetings open into beats.

**Heard.** A note; the same note with harmonic 1 removed; then with 1 and 2 removed: thinner each time, the same
pitch every time. One low note's harmonics 4, 5, 6, 8, 10, 12 … switched on by themselves, and then the major
chord played as three notes: the same sound, reached from both sides. The chord with its virtual root sounded
underneath: heavier, and nothing else changes. The minor chord with *its* platform's bottom note underneath: the
chord changes its name. The triad of 3b, pure and on the frets.

**Try it on your guitar.** (a) Strum an open E chord and let it ring. Hum the one note you hear it as, then
pluck the low E string alone: the same note, in whatever octave your voice chose. (b) Lift the finger from the
G string's 1st fret: E minor. Listen for the chord coming apart into notes. (c) Put the finger back. Sound the
low E string's chime just short of the 4th fret (harmonic 5, a G♯) against the G string fretted at the 1st fret
(G♯): a wobble about three times a second. The low string is saying where plank 5 is, and the fret is a little
above it.

**Why it matters.** This is the app's premise: a major chord's 3rd and 5th are close to harmonics of its root,
so the three notes sound as one, and on the map that chord is one triangle. It is also what a **root** is: not
a naming rule, but the note your ear supplies. And the book now has both its measures, rough or smooth
(Chapter 2) and one or many (this chapter). Chords, the minor key, the dominant and the blues are each read with
the two together.

**Absorbs / links.** Absorbs the draft `harmonicsChords` (never published; this chapter is it). Links
`keyTriads`, `harmonics`, `fundamentals`, `tuning`.

**You'll need.** Chapters 1 and 2. The open E and E minor chords.

**After this you can.** Say why a major chord sounds like one note, and which note; find the series a set of
notes belongs to, by arithmetic or with the figure; tell "smooth" from "fused", and name a chord that is one
and not the other.

**Worked example.** The open E chord, 022100 (the six strings from low to high; 0 is an open string), against
E1 = 41.20 Hz, one octave below the low E string:

| String | Note | Hz | Plank | The plank's Hz | Pure minus fret |
|---|---|---|---|---|---|
| 6 | E2 | 82.41 | 2 | 82.41 | 0 |
| 5 | B2 | 123.47 | 3 | 123.61 | +2.0¢ |
| 4 | E3 | 164.81 | 4 | 164.81 | 0 |
| 3 | G♯3 | 207.65 | 5 | 206.02 | −13.7¢ |
| 2 | B3 | 246.94 | 6 | 247.22 | +2.0¢ |
| 1 | E4 | 329.63 | 8 | 329.63 | 0 |

**Exercises.** *Ear:* a note with and without its harmonic 1: the same pitch, or not? One sound, played twice:
was it a chord, or one low note's harmonics? [I] A chord, then three low notes: which is its virtual root?
*Neck:* E, E minor, E; then A, A minor, A. [I] A C chord three ways, with C, with E and with G as its lowest
note: hum the root each time. It does not move. *Figure:* stand notes on planks 3, 4 and 5: what chord is it?
(The same major chord, its 5th lowest.) [A] Find the platform of A C E by arithmetic, then check it with the
button.

**Marked sections.**
- [I] *The ratios: 4 : 5 : 6.* "The root's harmonics 3 and 5 make the chord. Why is it written 4 : 5 : 6?"
  Brought into one octave, root, 3rd and 5th are 1, 5/4 and 3/2 of the root: harmonics 4, 5 and 6 of the note
  two octaves below.
- [I] *Root, bass and virtual root.* "Does the root move when a different note of the chord is lowest?"
  4 : 5 : 6, 5 : 6 : 8 and 3 : 4 : 5 are planks of one platform, which is why an inversion is the same chord.
  The word **root** in theory (*history to verify:* Rameau's fundamental bass, 1722).
- [I] *The minor chord: 10 : 12 : 15.* "E, G and B all lie on one series. Whose?" The ♭3 is off the root's
  series; the series that holds all three starts a major 3rd below the root, and the chord is the top three
  notes of that note's major 7th chord.
- [A] *Where every chord's series lies.* "Which three-note chord is harmonics 16, 20 and 25?" The table below:
  major, minor, diminished, augmented, and how far down each one's platform starts.
- [A] *How sure is the root?* "Do listeners take the root of A C E to be A, or F?" The models of Terhardt and
  Parncutt: nothing rivals the root of a major chord; a minor chord's root is still the likeliest candidate,
  and it has rivals. "Less firmly one note", with the boundary set in section 1.
- [A] *Fusion on the frets.* "How far can a string be from its plank and still belong?"
- [M] The lemma; the bottom note of a set of ratios; why the summed wave repeats at the bottom note's period;
  difference tones (5 − 4 and 6 − 5 fall on plank 1, 6 − 4 on plank 2: a separate effect, said as separate);
  sources.

**Three kinds.** *Derived:* the lemma; 4 : 5 : 6 and 10 : 12 : 15, and where their series start; the open E
chord as planks 2, 3, 4, 5, 6 and 8; that an inversion keeps its series. *Hearing research:* a note's pitch
survives the loss of its fundamental (virtual pitch; *to verify:* Seebeck, 1841; Schouten, 1938; Terhardt,
1974); tones that fit one series tend to fuse (*to verify:* Stumpf, 1890; harmonicity as a cue for grouping,
Bregman, 1990); a chord's root as a virtual pitch, and its ambiguity in minor (*to verify:* Terhardt, 1974 and
1982; Parncutt, 1988); the ear's tolerance of small mistunings (*to verify:* Moore, Glasberg and Peters,
1985–86). *Practice:* which note goes in the bass, and how a chord is spread over the strings. And "less fused"
is a description, not a verdict: half of all music is in minor.

**Key terms.** virtual pitch (the missing fundamental), fusion, root, virtual root; [I] inversion; [A]
harmonicity.

**Key facts and derivations.**
- The lemma: a note at n·f has harmonics m·n·f, which are harmonics m·n of f.
- A pure major triad is 4 : 5 : 6 (1 : 5/4 : 3/2 multiplied by 4). On A: 220, 275, 330 Hz = 4, 5, 6 × 55 Hz;
  every harmonic of each is a multiple of 55. Together they fill planks 4, 5, 6, 8, 10, 12, 15, 16, 18, 20,
  24 …; below 12 the holes are 1, 2, 3, 7, 9 and 11.
- For notes in the ratios a : b : c (lowest terms), the series' bottom note is the lowest note divided by a.
  Major, 4 : 5 : 6: two octaves under the root. Its inversions are 5 : 6 : 8 (3rd lowest) and 3 : 4 : 5 (5th
  lowest): the same series.
- The minor triad is 10 : 12 : 15 (1 : 6/5 : 3/2 multiplied by 10). Its series starts three octaves and a major
  3rd under the root: for E G B a C, for A C E an F (A3 = 220 Hz gives 22 Hz). With that note sounded, the
  chord is the top of a major 7th chord, 8 : 10 : 12 : 15 (C E G B; F A C E). The root's own harmonic 5 (the
  major 3rd) lies a half step from the chord's ♭3. The book says this plainly rather than forcing the minor
  chord into the major chord's story; it does not use the "undertone" account, which is contested.
- The table of the [A] section:

| Chord | Ratios | The series starts | |
|---|---|---|---|
| Major (C E G) | 4 : 5 : 6 | two octaves under the root (C) | the root with its harmonics 3 and 5 |
| Minor (A C E) | 10 : 12 : 15 | three octaves and a major 3rd under the root (F) | on a note outside the chord |
| Diminished (B D F) | 5 : 6 : 7 | two octaves and a major 3rd under its lowest note (G) | with F at harmonic 7; in the key's own tuning 45 : 54 : 64, the F 27.3¢ higher (64/63) |
| Augmented (C E G♯) | 16 : 20 : 25 | four octaves under the root (C) | no perfect 5th; on the frets three equal 3rds, three possible roots |

- Parncutt's model adds up the support each candidate root gets from chord notes that lie an octave, a 5th, a
  major 3rd, a minor 7th or a major 2nd above it. For C E G the root C has no rival. For A C E it gives A first,
  then C, then F and D. (*To verify against the source before the chapter is written; no weights are printed
  until then.*)
- Try-it (c): 5 × 82.41 = 412.03 Hz against 2 × G♯3 (207.65) = 415.30 Hz → 3.3 a second.
- Removing harmonic 1: A2 without it is 220, 330, 440 … Hz; the spacing, and the pitch, is still 110.
- How far off their planks the frets put the strings: 13.7¢ is 0.8 % in frequency, 31.2¢ is 1.8 %. A small
  mistuning is absorbed into the note and a larger one is heard out as a separate tone; the threshold is of the
  order of 1 to 3 % (*figures to verify*). That was measured on single harmonics of one tone; applying it to the
  notes of a chord is an extension, and the [A] section says so. The fretted major 3rd is well inside it; the
  fretted ♭7 against harmonic 7 is at its edge.

---

#### Chapter 4 · Where the frets go

**The question.** "Why do the frets crowd together as they climb, and why is the 12th exactly in the middle?"

**The arc.**
1. A shorter string sings higher: half the length, twice the frequency, the octave. So the 12th fret is the
   string's midpoint.
2. The ear measures pitch by proportion, not by distance. To raise a note by the same step from anywhere, you
   must take off the same *fraction* of what is left, not the same length.
3. So each fret removes about one eighteenth of the remaining string, twelve times over, to reach the half.
   The spaces shrink because the string they are a fraction of has shrunk.
4. Lay Chapter 1's still points over the fretboard. The halfway point is fret 12. The third-way point is at
   fret 7, the quarter-way at fret 5: almost exactly. The fifth-way point is not on a fret: it falls short of
   the 4th, by a gap you can see.
5. That small visible gap is the subject of the next three chapters.

**Figures.**
- **4a · The ruler (interactive).** One string drawn to scale with its frets, and under it the still points of
  Chapter 1 (1/2, 1/3, 1/4, 1/5 …). The reader slides a finger along it; the figure shows the length left, the
  ratio, the note for the string chosen, and the distance to the nearest fret in cents. A second switch lays
  out "frets" by taking off a fixed length each time, so the reader sees why that fails (the octave lands
  nowhere near the middle). *Why interactive:* the claim is a relation between two rulers, one of fractions and
  one of frets, and the reader needs to slide between them to feel that they nearly, but not quite, coincide.
- **4b · Six strings (still, drawn by the app's neck).** The open strings and the frets between them: 5, 5, 5,
  4, 5, which add to 24 frets, the two octaves from the low E to the high E.

**Heard.** The note under the sliding finger, continuously, like a slide on one string; a click at each fret.
In the "equal lengths" mode, the scale it produces, audibly wrong.

**Try it on your guitar.** With a tape measure: nut to 12th fret, and 12th fret to saddle (they match, but for a
millimeter or two of compensation at the saddle). Then find the chime of harmonic 5 near the 4th fret by ear,
and look where your finger is: about 4 mm on the nut side of the wire on a full-scale guitar.

**Why it matters.** Any shape moved up the neck keeps its sound, because every fret is the same proportion.
That one design choice is what makes barre chords, boxes and this app's map possible, and it has a price.

**Absorbs / links.** New. Links `cents`, `tuning`, `harmonics`, `keyNeck`.

**You'll need.** Chapter 1 (the chimes and their still points). A tape measure helps.

**After this you can.** Say why the frets crowd together; work out where any fret lies from the length of the
string; say, in cents, how far a chime is from its fret.

**Worked example.** A 648 mm string: fret 1 is 36.4 mm from the nut and fret 12 is at 324.0 mm; one fifth of the
string is 129.6 mm, and fret 4 is at 133.7 mm, 4.1 mm further on.

**Exercises.** *Ear:* the sliding finger on one string: stop where you hear the octave, and look where you are.
*Neck:* measure nut to 12th fret, and 12th fret to saddle. Find the chime of harmonic 5 by ear and look where
your finger is. [I] Measure to the 7th fret and compare it with a third of the string. *Figure:* slide to a
third of the string and read the distance to fret 7 (2.0¢). [I] With "frets" of equal length, between which two
does the octave fall? (The 8th and the 9th.) [A] Read the gap at a fifth of the string, and say the same gap as
a pure major 3rd against its fret.

**Marked sections.**
- [I] *The half step as a number.* "By what number does one fret multiply a note's frequency?"
- [I] *Cents.* "How do you measure a gap smaller than a fret?" (Cents first appear in Chapter 1's table; this is
  where they are defined.)
- [I] *Frets against simple fractions.* "Which frets lie almost exactly on a simple fraction of the string?"
- [A] *One fact, seen twice.* "Why does the chime fall short of the 4th fret by just the amount by which the
  4th fret is sharp?"
- [M] The formula; the "rule of 18"; saddle compensation.

**Three kinds.** *Derived:* everything about where the frets and the still points lie. *Hearing research:* pitch
is heard by ratio, so equal steps of pitch are equal ratios of frequency (said in one line; close to exact over
the guitar's range). *Practice:* twelve equal frets as the chosen layout (Chapter 6 is why); compensation at the
saddle; scale lengths.

**Key terms.** fret, half step, octave, scale length; [I] cent, ratio; [M] rule of 18, compensation.

**Key facts and derivations.**
- Fretting at fraction x from the nut leaves (1 − x) of the string: frequency × 1/(1 − x). Fret k of twelve
  equal steps is at x = 1 − 2^(−k/12). Each fret multiplies the frequency by 2^(1/12) = 1.05946 and leaves
  0.94387 of the string: it removes 1/17.817 of what remains. *History to verify:* the lute makers' "rule of
  18", usually credited to Vincenzo Galilei, 1581.
- Positions as a fraction of the string: fret 4 → 0.2063; fret 5 → 0.2508; fret 7 → 0.3326; fret 12 → 0.5000;
  fret 19 → 0.6663; fret 24 → 0.7500.
- Against the simple fractions: 1/3 = 0.3333 against fret 7 at 0.3326; 1/4 = 0.2500 against fret 5 at 0.2508;
  1/5 = 0.2000 against fret 4 at 0.2063.
- A neat coincidence worth one sentence: the point 1/n along the string is both where harmonic n chimes
  (Chapter 1) and where a fret would give the ratio n/(n − 1): at 1/3 the fretted note is 3/2, a pure 5th; at
  1/4 it is 4/3, a pure 4th; at 1/5 it is 5/4, a pure major 3rd. So "the chime falls short of the 4th fret" and
  "the 4th fret is sharper than a pure major 3rd" are the same fact.
- On a 648 mm (25.5 inch) scale: fret 1 is 36.4 mm from the nut; fret 4 is at 133.7 mm; one fifth of the string
  is 129.6 mm; the gap is 4.1 mm.
- Cents: an interval of ratio r is 1200·log₂ r cents; a fret is exactly 100.
- Open strings: 5 + 5 + 5 + 4 + 5 = 24 frets.

---

#### Chapter 5 · Every interval's family tie

**The question.** "Twelve frets, twelve intervals. Which of them come from the root's own harmonics, and where
do the others come from?"

**The arc.**
1. Fold the root's harmonics down into one octave and see which frets they land near. Harmonic 3 gives the
   5th. Harmonic 5 gives the major 3rd. These two are the root's own children.
2. Two more come in two steps: the 2 is the 5th's 5th (harmonic 9 = 3 × 3) and the 7 is the 5th's major 3rd
   (harmonic 15 = 3 × 5).
3. Some intervals are the same ties read upside down. The 4th is not in the root's family; the root is in *its*
   family (the root is the 4th's harmonic 3). The ♭6 likewise: the root is its harmonic 5.
4. Some are siblings: neither is the other's harmonic, but both stand on a third note's platform (Chapter 3).
   The ♭3 and the root are harmonics 6 and 5 of one parent; the 6 and the root are harmonics 5 and 3 of another.
5. Two frets have no close tie at all, the ♭2 and the one in the middle of the octave, and they are tense in two
   different ways. The half step is the roughest interval there is (Chapter 2). The middle one is less rough and
   more lost: it sits exactly half way, so it reads the same from either end. And one harmonic has no fret:
   harmonic 7 falls a third of a fret under the ♭7 (the blues will want it back).
6. Draw these ties as steps, a 5th one way and a major 3rd the other, and a small grid appears around the root.
   The reader has just drawn the middle of the map.

**Figures.**
- **5a · The twelve frets and their ties (interactive).** A ring of the twelve frets above the root on screen.
  Click one and the figure draws its tie: the root's harmonic it comes from, or the note whose harmonic the root
  is, or the shared parent, as harmonic rows in the style of 2a, with the gap in cents between the pure interval
  and the fret. A filter shows the four kinds one at a time. *Why interactive:* twelve cases in one still is a
  table to memorize; twelve clicks each answered with the same kind of picture is a pattern discovered.
- **5b · The ties as steps (animated on request, then still).** The same twelve notes re-drawn with each "child"
  tie as a step to the right (×3) or up the slant (×5) and each "parent" tie the same step backward. It settles
  into a piece of the map, drawn by the map's own code in its real geometry.

**Heard.** Each of the twelve intervals against a held root, pure and on the frets; and for the upside-down and
sibling ties, the parent note sounded under the pair, so the reader hears the two notes fall into one family.
Harmonic 7 against the ♭7 fret.

**Try it on your guitar.** Let the low E ring and walk up the high E string one fret at a time, holding each
note against the drone. (The high string is two octaves up, so fret k is interval k.) Listen for the still
ones (frets 5, 7, 12), the sweet ones (3, 4, 8, 9), and the two that grind (1, 6).

**Why it matters.** "Major 3rd" and "perfect 5th" stop being names to memorize; they are the root's two nearest
relatives. And the chords and keys ahead are built from nothing else.

**Absorbs / links.** Takes over the story half of `intervals` and `inversion` (interval inversion: a tie read
upside down); both stay as look-ups. Links `harmonics`, `tritone`, `harmonic7`, `fit`, `readingMap`.

**You'll need.** Chapters 1 to 4: harmonics, where they meet, the platform, the frets.

**After this you can.** Name each of the twelve intervals by its degree (1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7); say for
each how it is tied to the root; hear which are still, which are sweet and which grind.

**Worked example.** C and the A above it. Neither is a harmonic of the other. Their ratio is 5/3, so they are
harmonics 3 and 5 of F. Sound F underneath and the two fall into one family.

**Exercises.** *Ear:* an interval over a drone: still, sweet or grinding? [I] Name it. [A] Harmonic 7 and the
♭7 fret, one after the other: which is lower? *Neck:* the walk of "Try it". [I] Play a 6 over its root, then
add the parent they share underneath (in C: C and A, then F below). *Figure:* draw the ties as steps and find
the 6 (one step left, one step up). [A] Find the two places the 2 can be.

**Marked sections.**
- [I] *The twelve, named and measured.* "How far is each fret from its pure interval?" The table below, with the
  standard interval names.
- [I] *A tie read upside down.* "Why do a 5th and a 4th share one tie?" Interval inversion.
- [A] *The middle fret.* "Is the tritone the roughest interval?" It is not: the half step is (on the lowest strings the whole step matches it).
  Its three readings (45/32, 64/45, 7/5); its own inversion; the ambiguity that Chapter 15 puts to use.
- [A] *The honest limit.* "Go high enough and every fret lies near some harmonic. Why do only the low ones
  count?"
- [M] The harmonics folded into the octave; each tie as a platform (the parent of p/q); why the table stops at
  small numbers.

**Three kinds.** *Derived:* every ratio and every value in cents; the tie of each interval, and its parent.
*Hearing research:* low harmonics are the strong ones, so only simple ties bind (fusion); the half step is the
roughest interval (on the lowest strings the whole step matches it), and the tritone is less rough, about as rough as the major 7th (roughness). *Practice:* the degree names and
the one way of counting; which pure ratio is taken as "the" reading of a fret (the usual just scale, a
convention).

**Key terms.** interval, degree, the twelve interval names, tritone; [I] inversion (of an interval); [A] just
intonation.

**Key facts and derivations** (pure, in cents, and pure minus fret).

| Fret | Degree | Pure ratio | Cents | Against the fret | The tie |
|---|---|---|---|---|---|
| 0 | 1 | 1/1 | 0 | 0 | the root |
| 1 | ♭2 | 16/15 | 111.7 | +11.7 | remote: the root is its harmonic 15 |
| 2 | 2 | 9/8 | 203.9 | +3.9 | harmonic 9 (3 × 3); also 10/9, 182.4, −17.6 |
| 3 | ♭3 | 6/5 | 315.6 | +15.6 | siblings: harmonics 5 and 6 of a parent a major 3rd below the root |
| 4 | 3 | 5/4 | 386.3 | −13.7 | harmonic 5 |
| 5 | 4 | 4/3 | 498.0 | −2.0 | upside down: the root is its harmonic 3 |
| 6 | ♭5 / ♯4 | 45/32 or 64/45 | 590.2 or 609.8 | −9.8 or +9.8 | remote |
| 7 | 5 | 3/2 | 702.0 | +2.0 | harmonic 3 |
| 8 | ♭6 | 8/5 | 813.7 | +13.7 | upside down: the root is its harmonic 5 |
| 9 | 6 | 5/3 | 884.4 | −15.6 | siblings: harmonics 3 and 5 of the 4th |
| 10 | ♭7 | 16/9 or 9/5 | 996.1 or 1017.6 | −3.9 or +17.6 | the root is its harmonic 9; or siblings. Harmonic 7 (7/4, 968.8) is 31.2 under the fret |
| 11 | 7 | 15/8 | 1088.3 | −11.7 | harmonic 15 (3 × 5): the 5th's major 3rd |

- Harmonics folded into the octave: 3 → 702.0; 5 → 386.3; 7 → 968.8; 9 → 203.9; 11 → 551.3 (between two frets,
  49 from the nearer); 13 → 840.5 (41 from the nearer); 15 → 1088.3.
- **The honest limit, which reshapes one phrase of the brief.** Strictly, no fret is "not among the root's
  harmonics": go high enough and every fret lies near one (harmonic 17 is 5.0¢ above the ♭2 fret, harmonic 19
  is 2.5¢ under the ♭3 fret). Those harmonics are far too high and faint to tie anything to anything. The true
  statement, and the one the chapter makes, is about *simple* ties: small numbers, low harmonics. The app's
  `fit` article already draws the same line. This is why the chapter sorts intervals into four kinds of tie
  instead of "in" and "out".
- The ratios named here are the simplest pure reading of each fret, the usual just-intonation scale. Where a
  fret has two (the 2, the ♭7, the tritone) both are given: that is not an untidiness, it is Chapter 7 arriving.
- Each tie is a platform (Chapter 3). Two notes in the ratio p/q, lowest terms, are harmonics q and p of a
  parent: the lower note divided by q. 5th, 2 : 3: the parent is the root, an octave down. 4th, 3 : 4: the
  parent is the 4th, two octaves below itself. Major 3rd, 4 : 5: the root, two octaves down. Minor 3rd, 5 : 6: a
  major 3rd below the root. Major 6th, 3 : 5: the 4th. Minor 6th, 5 : 8: the ♭6 itself.
- The middle fret has a third reading, one the map has no place for: 7/5 (582.5¢, 17.5¢ under the fret),
  harmonics 5 and 7 of one parent, the tritone inside a dominant 7th chord tuned 4 : 5 : 6 : 7. Its mirror is
  10/7 (617.5¢, 17.5¢ over the fret). The fret lies exactly half way between the two.

---

#### Chapter 6 · The bargain in every fret

**The question.** "If pure intervals are the ones that agree, why isn't my guitar built to play them?"

**The arc.**
1. Try to build it. Tune the notes of one key pure and play four chords everyone knows (in C: C, Am, Dm, G),
   keeping each shared note where it is. You come home lower than you left. Play it again: lower still.
2. The culprit is one note, the 2 (in C, the D). G's chord wants it a pure 5th above the G; D minor wants it a
   pure 5th below the A. Those are two different pitches, a hair apart. One fret cannot be both. So even the
   seven pure notes of a single key hold one sour 5th, from the 2 to the 6 (D to A), a fifth of a fret narrow.
   One pure key, and already it does not close.
3. And a guitar has a second problem a piano has not: a fret is one straight wire across six strings, so the
   same wire has to serve as a 3rd on one string and a 5th on the next.
4. The way out is a bargain: make all twelve half steps the same size. Now nothing drifts, every shape works
   at every fret, and every key is equally good. This is **12-tone equal temperament (12-TET)**.
5. The price list: the octave is exact; 5ths and 4ths are off by a whisker; 3rds and 6ths by about a seventh of
   a fret. Nobody plays out of tune by fretting cleanly: this is the instrument working as designed.
6. And players put some of it back by ear: singers, slide, bends, a little pressure on a held chord.

**Figures.**
- **6a · The drifting chord loop (interactive).** I → vi → ii → V → I in the key on screen, drawn as the chord
  shapes of Chapter 5's grid with a pitch needle for home. *Pure* mode: each chord is tuned pure and shared
  notes are held; every lap the needle sinks 21.5¢, and after five laps home is more than a fret low. *Frets*
  mode: the needle does not move, and the small gaps of the price list show on the 3rds instead. *Why
  interactive:* the drift is cumulative; it has to be run to be believed, and (with sound) heard.
- **6b · The price list (still).** The twelve intervals as bars, pure against fret, to one scale, the bars drawn
  by code from the ratios.

**Heard.** The loop of 5a, played. In *pure* every chord is still and home sinks lap by lap; after each lap a
button sounds the new home against the first one. In *frets* the loop holds its pitch and the chords shimmer
slightly. This is the chapter's argument, and it is far stronger heard than drawn.

**Try it on your guitar.** Play an open E chord and lower the G string a touch until the chord goes still (you
are lowering its 3rd, G♯, toward the low E string's own 5th harmonic). Now play an open C chord: the same open
G string is that chord's 5th, and it now sounds sour. Retune. No setting of that string is right for both, and
that is the bargain made audible. (Every guitarist has fought this string; here is why.)

**Why it matters.** It ends a worry (the guitar is not "wrong") and explains a skill (why good players bend,
shade and sweeten). It also says exactly what the app's map and the app's neck are to each other.

**Absorbs / links.** Absorbs the story of `tuning` and of `keyScale`; both stay as look-ups. Links `cents`,
`comma`, `keyChords`, `bends`.

**You'll need.** Chapter 2 (beats), Chapter 3 (the pure chord) and Chapter 5 (the pure intervals). The open C,
Am, Dm, G and E chords. The story names chords by letter; numerals come in Chapter 9.

**After this you can.** Say why no fretted guitar plays pure chords in every key, and that this is a design and
not a fault; say what each interval pays for it; hear the price on your own G string.

**Worked example.** The loop C → Am → Dm → G → C in ratios, every shared note held: home comes back at 80/81,
21.5¢ low.

**Exercises.** *Ear:* the loop pure, and on the frets: in which does home sink? [I] The pure scale's D–A beside
a pure 5th: which one beats? *Neck:* the G-string experiment of "Try it". [I] Check your tuning with the
5th-fret and 7th-fret chimes, knowing that on a well-tuned guitar they swell slowly and do not stand still. [A]
With a slide, or a bend from the fret below, find the pure major 3rd over an open string by ear. *Figure:* run
five laps and read the needle (107.5¢).

**Marked sections.**
- [I] *Just intonation and equal temperament.* "What does each interval pay for twelve equal frets?" The price
  list in cents; **just intonation** and **12-TET** as terms.
- [I] *The comma, named.* "How big is the gap between the two 2s?"
- [A] *The loop, step by step.* "After one lap of I–vi–ii–V–I with every chord pure, how far has home moved?"
- [A] *The sour 5th in the pure scale.* "Are all six perfect 5ths of a pure major scale pure?"
- [M] The loop computed; the tempering as a share of each comma (a fret's 5th is narrow by a twelfth of the
  Pythagorean comma, 1.955¢; its major 3rd is wide by the syntonic comma less four of those, 21.506 − 7.820 =
  13.686¢).

**Three kinds.** *Derived:* the sinking loop, the two 2s, the sour 5th, the price list. *Hearing research:*
nothing new: the beats are Chapter 2's, and Chapter 3's tolerance is why the bargain is bearable. *Practice:*
twelve equal frets as the bargain struck; sweetening by ear, on instruments and with techniques that can; the
older temperaments. *History to verify.*

**Key terms.** just intonation, equal temperament (12-TET), comma, syntonic comma; [M] temperament.

**Key facts and derivations.**
- The loop, in ratios from the first home (1/1). I = 1, 5/4, 3/2. To vi: hold 1 and 5/4, the 6 is 5/3. To ii:
  hold 5/3; its 5th below is 5/3 ÷ 3/2 = **10/9**; the 4 is 4/3. To V: hold 10/9 as V's 5th; V's root is
  10/9 × 4/3 = 40/27 (680.4¢, not 3/2 = 702.0¢). Home again: 40/27 ÷ 3/2 = **80/81**: one syntonic comma,
  21.5¢, lower. Five laps: 107.5¢. (The "comma pump"; *history to verify:* Benedetti, 16th century.)
- The two 2s: 9/8 (203.9¢) as V's 5th, 10/9 (182.4¢) as ii's root; 9/8 ÷ 10/9 = 81/80 = 21.5¢. With the higher
  one, ii's minor 3rd would be 4/3 ÷ 9/8 = 32/27 = 294.1¢ instead of 6/5 = 315.6¢.
- 12-TET: every half step 2^(1/12), 100¢. The price, pure minus fret: 5th +1.96; 4th −1.96; major 3rd −13.69;
  minor 3rd +15.64; major 6th −15.64; minor 6th +13.69; harmonic 7th −31.17.
- The pure scale's 5ths (the scale is in Chapter 9: 1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8). Of its six perfect 5ths
  five are pure (F–C, C–G, G–D, A–E, E–B) and one is not: D–A = 5/3 ÷ 9/8 = **40/27**, 680.4¢, narrower than
  3/2 by 81/80, 21.5¢. On D3 = 146.83 Hz that 5th beats 5.4 times a second (3 × 146.83 = 440.49 against
  2 × 217.53 = 435.05). The seventh, B–F, is the key's tritone. This is the loop's fault seen standing still,
  and it is the step into Chapter 7: even one pure key does not close.
- Try-it: lowering the G string 13.7¢ makes the E chord's 3rd pure; the C chord's 5th (C on the B string to
  the open G) is then 1.96 + 13.69 = 15.6¢ narrow.
- What players do about it is a statement of practice, hedged as such: unfretted instruments and voices tend
  toward pure intervals on held chords; a fretted chord cannot, except by bending or pressure.
- *History to verify:* fretted instruments were tuned close to equal semitones long before keyboards, for the
  reason in beat 3; the twelfth root of two was worked out by Zhu Zaiyu (1584) and Simon Stevin (about 1585).

---

#### Chapter 7 · Breakout: the grid that never comes home

**The question.** "Go up by pure 5ths, or by pure 3rds, far enough. Don't you get back to the note you started
on?"

**The arc.**
1. Chapter 6 found a crack inside one key: a 5th that would not come out pure. Follow it outward. Chapter 5's
   little grid goes on forever: a 5th to the right, a major 3rd up the slant, as far as you like.
2. Walk right twelve times. On the neck that is home again, seven octaves up. On the pure grid it overshoots
   home by about a quarter of a fret.
3. Walk up three times. On the neck, home again, an octave up. On the pure grid it falls short, by nearly half
   a fret.
4. Try any route at all. It never lands. The reason fits in one line: every step multiplies by 3 or by 5, so
   wherever you stand the number is odd; an octave of home is a doubling, so it is even. An odd number is never
   an even one.
5. So the pure grid is infinite, and every note name on it (every C, every E) is really a whole family of
   slightly different pitches. The small gaps between them have names: **commas**.
6. Twelve equal frets are the decision to treat certain near-misses as hits. Which ones, and what that does to
   the grid, is the map.

**Figures.**
- **7a · The walk (interactive).** The endless grid, home in the middle, drawn in the map's geometry. The reader
  steps with four arrow buttons (or clicks any point). A readout names the point, gives its exact ratio, and
  shows a dial: how far this pitch is from the nearest octave of home, in cents. Three marked walks play
  themselves on request: twelve 5ths, three major 3rds, and four 5ths against one 3rd. The dial never reads
  zero except at home. *Why interactive:* "never" is only convincing after the reader has tried to beat it.
  A still can show three near-misses; the walk lets them hunt for a fourth.

**Heard.** Each step of the walk as its note (folded into a comfortable octave), over a quiet drone of home.
The three preset walks end by sounding where they arrived against home: twelve pure 5ths, a clear slow beat
(23.5¢ over); three pure major 3rds, a rough near-octave (41.1¢ short). Then the same walks on the frets,
arriving exactly.

**Try it on your guitar.** Tune the open strings to each other by chimes only, the old way: each string's
5th-fret chime against the next string's 7th-fret chime (and for G to B, the G string's chime short of the 4th
fret against the B string's 5th-fret chime). Every pair is now pure. Play the two E strings together: the high
one is flat by a fifth of a fret. The comma was hiding between your outer strings all along. (Then retune with
a tuner.)

**Why it matters.** It is the single idea that connects tuning, the frets and the map. And it is beautiful: a
fact about odd and even numbers that a guitarist can hear.

**Absorbs / links.** Absorbs `comma` (stays as a look-up). Links `tuning`, `cents`, `circle`.

**You'll need.** Chapter 5 (the ties as steps) and Chapter 6 (the comma).

**After this you can.** Say why no walk on the pure grid comes home, and prove it in one line; name three commas
and say how big each is; hear a comma between your own outer strings.

**Worked example.** Twelve 5ths against seven octaves: 3¹² against 2¹⁹, 531441 against 524288, 23.5¢ over.

**Exercises.** *Ear:* twelve pure 5ths arriving beside home: above it or below? *Neck:* the chime tuning of
"Try it". [A] Before playing the two E strings together, predict the beat (about four a second). *Figure:* hunt
for a walk that lands within two cents of home. (Eight 5ths and one major 3rd.)

**Marked sections.**
- [I] *The commas, named and sized.* "By how much do twelve pure 5ths overshoot seven octaves?"
- [A] *The closest misses.* "Is there a walk that lands within two cents of home?"
- [M] The proof in full; the other near-misses; a pointer outward.

**Three kinds.** *Derived:* all of it; this chapter is a theorem, and the story's odd-and-even line is its
whole proof. *Hearing research:* none. *Practice:* the names of the commas; tuning by chimes, and why tuners
replaced it.

**Key terms.** comma, Pythagorean comma, syntonic comma; [I] diesis; [A] schisma.

**Key facts and derivations.**
- A point a steps right and b steps up is 3ᵃ·5ᵇ times home (octaves ignored). It is an octave of home only if
  3ᵃ·5ᵇ = 2ᶜ. By unique factorization that needs a = b = c = 0. In plain words: a product of 3s and 5s is odd,
  a power of 2 is even; and a power of 3 is never a power of 5 (every power of 5 ends in 5; no power of 3
  does).
- Twelve 5ths against seven octaves: 3¹²/2¹⁹ = 531441/524288 = 1.01364, the **Pythagorean comma, 23.46¢**
  over. (12 × 701.955 = 8423.46; 7 × 1200 = 8400.)
- Three major 3rds against one octave: (5/4)³ = 125/64; 128/125 = **41.06¢** short, the **lesser diesis**.
- Four 5ths against a major 3rd and two octaves: 81/64 against 5/4 = 81/80, the **syntonic comma, 21.51¢**.
- Four minor 3rds against one octave: (6/5)⁴ = 1296/625; 648/625 = 62.57¢ over, the greater diesis.
- The closest miss nearby: eight 5ths and one major 3rd, 3⁸·5/2¹⁵ = 32805/32768, the schisma, 1.95¢.
- What is heard, with home at A3 = 220 Hz: twelve 5ths arrive at 220 × 1.01364 = 223.0 Hz, 3.0 beats a second
  against home; three major 3rds arrive at 220 × 125/64 = 429.7 Hz against the octave 440, 10.3 a second.
- Try-it: four pure 4ths and a pure major 3rd are (4/3)⁴ × 5/4 = 320/81 = 3.9506, against two octaves = 4:
  short by 81/80, 21.5¢. (4 × 498.04 + 386.31 = 2378.49; 2400 − 2378.49 = 21.51.)
- The [A] exercise: after the chime tuning the high E string is 21.5¢ flat, at 329.63 × 80/81 = 325.56 Hz,
  against the low E string's harmonic 4 at 329.63 Hz: 4.1 beats a second.
- The names Pythagorean and syntonic are the standard ones; the story of Pythagoras and the hammers, if it is
  told at all, is told as a legend.

---

#### Chapter 8 · The map is a window

**The question.** "So what am I looking at when I open this app?"

**The arc.**
1. You are looking at the grid of Chapter 7: 5ths to the right, major 3rds up the slant. Every edge joins a
   note to one of its two nearest relatives.
2. Triangles are chords. Point up: a root with its harmonics 3 and 5, the 4 : 5 : 6 of Chapter 3, a major chord.
   The chord that fuses is one shape. Point down: a minor chord. Two triangles that share an edge share two
   notes.
3. The grid is endless; the screen is a window onto it, centered on your key.
4. The guitar's twelve frets fold the endless grid up: go four 5ths right and one 3rd down, or three 3rds up,
   and the fret is the one you started on. So some notes and chords appear in the window twice. They are drawn
   faded at the edges: click one, and an arrow takes you to its twin. On the pure grid they are a comma apart;
   under your fingers they are one place.
5. That is the agreement the app keeps: it draws the pure grid, so you can see *why* chords are related, and it
   names and counts everything by the frets, so what you see is what you play.
6. From here the book reads the map: first a key (Part II), then moving around it (Part III).

**Figures.**
- **8a · The window (interactive).** The endless grid with the app's window as a frame on it. One switch, *pure
  pitches / frets*. In *pure*, each point shows how far it has drifted from its fret, growing as you move away
  from home; in *frets*, points that share a fret take one color and the twins link up. The reader can drag the
  frame to another key and see that the window is the same shape everywhere. *Why interactive:* the chapter's
  one idea is the relation of a finite window to an infinite sheet, and of two labelings of the same points;
  flipping the switch is that idea.
- **8b · Reading a triangle (still, drawn by the map).** I, IV and V of the key on screen, and the two notes
  each pair shares.

**Heard.** Click a point to hear it; click a triangle to hear the chord. On a pair of twins in *pure*, the two
pitches a comma apart, one after the other and then together; in *frets*, one note.

**Try it in the app (the guitar's turn comes back in Part II).** Press "Show me on the map". Find a faded chord
at the edge and click it; follow the arrow to its twin. Then switch the map to the circle of fifths and back.

**Why it matters.** Every later chapter is read off this picture.

**Absorbs / links.** Absorbs `readingMap` (it stays as the short how-to: the edges, the triangles, the colors).
Links `comma`, `tuning`, `circle`, `scale`, `color`, `td`, `harmonic7`.

**You'll need.** Chapter 3 (the fused chord), Chapter 5 (the ties as steps), Chapters 6 and 7 (the comma, the
endless grid).

**After this you can.** Read a note, an edge and a triangle on the map; find a faded chord's twin and say why
there are two; say what the map draws (the pure grid) and what it counts by (the frets).

**Worked example.** The three major triangles in a row around home, in the key on screen (in C: F, C, G), and
the note each pair shares (figure 8b).

**Exercises.** *Map:* find the major chord on a given note. Find two triangles that share an edge and name the
two notes they share. [I] Follow a faded chord to its twin. [A] Work out the drift of the point four 5ths right
and one 3rd down (21.5¢). *Ear:* a triangle's three corners one by one, then the triangle: three notes, then one
chord. *Neck:* the corners of A's triangle as chimes on the A string (over frets 12 and 7, and short of 4).

**Marked sections.**
- [I] *The edges.* "Why is the minor-3rd edge drawn dotted?" The edge table (5th 3/2, major 3rd 5/4, the dotted
  minor 3rd 6/5 as a 5th up and a 3rd back).
- [I] *The word Tonnetz.* "Who first drew the notes as a net?" (*History to verify.*)
- [A] *No place for harmonic 7.* "Where on this map is the 7th harmonic?" Nowhere: the map is made of 3s and 5s.
- [M] The fold, the twelve points, the drift formula, and the map's own geometry, called the app's own.

**Three kinds.** *Derived:* the point (a, b) as 3ᵃ·5ᵇ; the folds; the twelve points; the drift. *Hearing
research:* a point-up triangle is Chapter 3's fused chord. *Practice, and the app's own:* naming and counting by
the frets; the window; and the lengths and the angle of the drawing, which are this app's model (TD) and not
what the ear measures.

**Key terms.** Tonnetz (the map), edge, triangle, twin; [M] syntonic comma, lesser diesis, torus.

**Key facts and derivations.**
- The point (a, b) is 3ᵃ·5ᵇ times home; on the frets it is 7a + 4b half steps above home, modulo 12 (a 5th is 7
  frets, a major 3rd 4).
- The two folds: (4, −1) → 28 − 4 = 24 half steps, two octaves (pure: the syntonic comma, 21.5¢); (0, 3) → 12
  half steps (pure: the lesser diesis, 41.1¢). Folding along both leaves 4 × 3 − (−1) × 0 = 12 distinct
  points: the twelve notes, on a torus.
- Drift of a point from its fret, pure minus fret: 1.955·a − 13.686·b cents. Check: (4, −1) → 7.82 + 13.69 =
  21.51; (0, 3) → −41.06; (12, 0) → 23.46.
- The minor-3rd edge is not a third kind of step: 6/5 = 3/2 ÷ 5/4.
- **The app's own, said as such.** The lengths of the map's edges are set by this app's measure of tonal
  distance (log₂ of an interval's odd limit: 1.585 for the 5th, 2.322 for both 3rds), which fixes the angle
  between the axes at 70.04° (cos θ = log₂3 / (2·log₂5)). That is the app's model, locked, and not a textbook
  convention; other Tonnetz drawings use other angles. The chapter says this in *The math* and nowhere claims
  the lengths are what the ear measures (decisions 6 and 17).
- *History to verify:* Euler, 1739, for the first such net of tones (the app already says so).

---

### Part II · A key

*Chapters 9 to 11 are retold from* Key basics *and its articles, which already hold the facts and the live
drawings; the work there is the narration, and cutting the existing step-by-step drawing into the chapters'
figures. Chapters 12 and 13 are new writing, on drawings the app already makes.*

*Sound from here to the end of the book is one simple thing, the same everywhere: a figure that shows a chord, a
scale or a move has a play button that sounds it (a chord strummed low to high, a move as its two chords with
the moving notes brought out, a scale note by note), on the frets' tuning, since these chapters are about what
the guitar plays. Chapters 11, 13, 14, 21 and 22 gain the most: the tritone closing into home, the leading tone
switched in and out under a minor key, one finger moving between two chords, a held ♭3 curled up over the home
chord, the guide tones alone through twelve bars.*

#### Chapter 9 · Three chords make a key

**The question.** "Why do so many songs get by on three chords, and why those three?"

**The arc.** (1) Take the home note and its two nearest relatives by the 5th: one above, one below. Three roots
in a row on the map, each the harmonic 3 of the one before (in C: F, C, G). (2) Give each root its own harmonics
3 and 5: its major chord, the 4 : 5 : 6 of Chapter 3. Three chords, and each one fuses. (3) Count the notes. The
harmonics 5 bring three new ones (A, E, B). The harmonics 3 bring C and G, which were there already, and one new
one, D. Seven: the major scale, found, not decreed. (4) Put them in order and the pattern of whole and half
steps falls out. (5) Home is the middle one: it is the only root with a relative on each side. (6) Musicians
number a key's chords by the scale note each stands on, in Roman numerals: I, IV and V. The map already marks
them so.

**Figures.** *9a (stepped, the reader presses Next):* the three roots, then their three triangles, then the
seven notes, on a piece of the map for the key on screen (today's *Key basics* drawing, in steps). *9b (still):*
the seven notes on one string of the app's neck, whole and half steps marked. *9c (still):* the three chords as
chord grids from the app's own shapes.

**On the guitar.** Play IV, I, V in the key on screen (F, C, G in C) and pick the scale out of the chords, one
chord's notes at a time. Then a 12-bar or a three-chord song the reader knows.

**Absorbs / links.** Absorbs `keyBasics`, `keyFundamentals`, `keyTriads`, `keyScale`, and the draft
`scaleBuilt`. Links `function`, `fundamentals`.

**You'll need.** Chapter 3 (the fused chord) and Chapter 8 (reading the map). The open C, F and G chords.

**After this you can.** Build any major key from three chords; pick its scale out of them; say which of the
three is the middle one, and find it on the map.

**Worked example.** F A C + C E G + G B D = C D E F G A B.

**Exercises.** *Ear:* F, C and G played in turn, stopping on each: which stop sounds finished? *Neck:* pick the
scale out of the three chords. [I] The same in G: C, G and D give G A B C D E F♯. *Map:* find the three
triangles of the key on screen. [I] Move the key one step to the right: which one note changes? (From C to G: F
becomes F♯.)

**Marked sections.**
- [I] *Why numerals.* "Why number a key's chords instead of naming them?" A song written in numerals is the same
  song in every key. The names **tonic**, **subdominant** and **dominant** for I, IV and V.
- [I] *W W H W W W H.* "Where do the major scale's two half steps come from?" Each is the gap from one chord's
  3rd to the next chord's root: E to F and B to C, 16/15 each.
- [A] *Two sizes of whole step.* "Are the whole steps of a pure major scale all one size?"
- [A] *Which came first.* "Did the scale come from the three chords, or the chords from the scale?" The seven
  notes are older than chords, as a chain of 5ths (F C G D A E B); reading them as three chords came with
  harmony (*history to verify:* Rameau and after). On the frets the two give the same seven notes. Pure, the
  chain of 5ths puts A, E and B a comma higher (the Pythagorean scale).
- [M] The pure scale and its steps.

**Three kinds.** *Derived:* seven notes from three chords; the ratios; the steps; that the middle root is the
one with both its neighbors in the set. *Hearing research:* each of the three chords fuses (Chapter 3).
*Practice:* what makes one of them *sound* like home in a song is where the music comes to rest (Chapter 11);
and the scale's history.

**Key terms.** key, major scale, whole step, half step, Roman numerals (I, IV, V); [I] tonic, subdominant,
dominant.

**Key facts.** F A C + C E G + G B D = C D E F G A B. Roots at 2/3, 1 and 3/2 of home. Pure scale: 1, 9/8,
5/4, 4/3, 3/2, 5/3, 15/8, 2; steps 9/8 (203.9¢), 10/9 (182.4¢), 16/15 (111.7¢), 9/8, 10/9, 9/8, 16/15, whose
product is 2. Against the frets (pure minus fret): 2 +3.9; 3 −13.7; 4 −2.0; 5 +2.0; 6 −15.6; 7 −11.7. The half
steps: 4/3 ÷ 5/4 = 16/15 and 2 ÷ 15/8 = 16/15. The short form "F, C and G, plus the 5th harmonic of each" (F31)
counts six notes, F C G A E B; the seventh, D, is G's harmonic 3, as C is F's and G is C's. The chapter gives
the full form: three roots, each with its harmonics 3 and 5. The Pythagorean A, E and B: 27/16, 81/64 and
243/128, each 81/80 above the pure one.

#### Chapter 10 · The chords between, and the other home

**The question.** "Where do the minor chords of a key come from, and how can a minor key have the same notes
as a major one?"

**The arc.** (1) Between the three major triangles lie point-down triangles that use the same seven notes: the
key's minor chords, numbered in lower case: ii, iii and vi. Two share an edge with home. (2) The third, ii,
needs the 2 a comma lower than V has it:
Chapter 6's two 2s, now visible as two points on the map and one fret on the neck. (3) One chord is left, a
stack of two minor 3rds: the key's diminished chord, whose outer notes are the key's one tritone. Its three
notes are close to harmonics 5, 6 and 7 of the key's 5 (in C: B, D and F, over G), so it leans the way that
note's chord leans (Chapter 11). (4) Move the star to vi and nothing on the map moves but the star: the relative
minor. (5) A minor key usually borrows one note from outside. Chapter 13 is about that note.

**Figures.** *10a (stepped):* the six triangles filling in, then the diminished chain, with the scale boundary
drawn as the app draws it. *10b (interactive, tiny):* one switch moves the star between I and vi, and the
numerals re-count. *10c (still):* the seven chords as grids.

**On the guitar.** Play the key's chords up the scale (C Dm Em F G Am in C). Then play the same six with the
relative minor as the resting place (Am … ) and hear home move.

**Absorbs / links.** Absorbs `keyChords`, `keyRelative`, `scale`, and the draft `kingdoms`. Links `tritone`,
`comma`, `modes`, `intervals`.

**You'll need.** Chapter 9, and Chapter 3 (the minor chord on its platform). The open Am, Dm and Em chords.

**After this you can.** Name the seven chords of any major key; find its relative minor; [I] say why ii needs
the lower 2.

**Worked example.** C major: C, Dm, Em, F, G, Am, B°.

**Exercises.** *Ear:* one triangle played: point up or point down? The same six chords resting on C, then on
Am: which is home each time? *Neck:* the chords up the scale. [I] The same in G (G Am Bm C D Em F♯°). *Map:* fill
in the six triangles; move the star to vi. [A] Find ii's 2 and V's 2: two points on the map, one fret.

**Marked sections.**
- [I] *The numerals from the other home.* "With the star on vi, how are the same seven chords numbered?" The one
  count: i ii° ♭III iv v ♭VI ♭VII. (The classical count is in the lookup, as the other convention.)
- [I] *Relative and parallel.* "A minor and C minor are both called 'the minor of C'. In which two senses?"
- [A] *Whose series?* "A, C and E are all harmonics of one note of the key. Which?" vi is the top of IV's major
  7th chord (F A C E, 8 : 10 : 12 : 15) and iii is the top of I's; ii's series starts outside the key, on B♭.
- [A] *The diminished chord, read two ways.* "Is B D F 5 : 6 : 7, or 45 : 54 : 64?" Both. With F at G's
  harmonic 7 it is 5 : 6 : 7, on G's series. With the key's own F it is 45 : 54 : 64, the F 27.3¢ higher. The
  fret's F is 31.2¢ above harmonic 7.
- [M] The ratios.

**Three kinds.** *Derived:* the seven chords and the notes they share; the two 2s; that the relative minor has
the same seven notes; both readings of B D F. *Hearing research:* a minor chord is smooth, and less firmly one
note than a major chord (Chapter 3); the diminished chord has the least certain root of the seven. *Practice:*
which of the two homes a piece takes; reading vii° as V7 without its root (the standard textbook reading); how
the numerals are written.

**Key terms.** minor chord, diminished chord, tritone, relative minor, ii, iii, vi, vii°; [I] parallel minor,
the numerals in minor.

**Key facts.** vi and iii each share two notes with I. ii = 10/9 : 4/3 : 5/3 (10 : 12 : 15), with 10/9 a
syntonic comma (81/80) under V's 9/8. The tritone: the 4 above the 7 is 64/45 (609.8¢), the 7 above the 4 is
45/32 (590.2¢); on the frets both are 600¢, the only interval that is its own inversion. B D F as 5 : 6 : 7 is
315.6¢, 266.9¢ and, across, 582.5¢; as 45 : 54 : 64 it is 315.6¢, 294.1¢ and 609.8¢; on the frets 300, 300 and
600. Natural minor from its tonic: 1, 9/8, 6/5, 4/3, 3/2, 8/5, 9/5: three minor chords, on 1, 4 and 5, and its 4
is the major key's lower 2 (10/9). The raised 7th (G♯ in A minor, for V and V7) is Chapter 13's.

#### Breakout A · The circle of fifths is the map rolled up

One page. Roll the key's row of the map until its ends meet (they do, on the frets: Chapter 7's twelve 5ths) and
the map becomes the circle of fifths players already know: one step clockwise, one more sharp. **Figure
(interactive):** the app's own flat map and circle with a slider between them. **Absorbs** the story of
`circle`. **Key facts:** 12 fifths = 84 frets = 7 octaves on the frets; pure, 23.5¢ over. A key's seven notes
are seven neighbors on the circle, and its two end notes sit opposite each other: the tritone.

#### Chapter 11 · Home, away, and the pull back

**The question.** "Why does one chord sound like arriving, and another like it cannot stay?"

**The arc.** (1) A key's chords do three jobs: rest (**tonic**), move away (**subdominant**), pull back
(**dominant**). (2) On the map each job is a cluster of neighboring triangles: chords that share an edge can
stand in for each other. (3) Rest is where fusion and the key agree: the home chord is a fused chord on the
key's middle root. Fusion alone is not rest. The chords on either side fuse just as well and do not sound like
home: the key decides which fused chord is home. (4) The pull is strongest in V7: its 3 and ♭7 are the key's
tritone, and they close inward by a half step each onto home. (5) The endings players know are named: V → I,
IV → I, and V → vi, the one that swerves. (6) In a minor key the same three jobs, with one borrowed note doing
the pulling (Chapter 13).

**Figures.** *11a (still, the map's function colors):* the three clusters in the key on screen. *11b
(interactive, the app's move diagram):* V7 → I, the two tritone notes closing; the reader swaps in IV → I and
V → vi. *11c (still):* the grids for V7 and I with the two moving fingers marked.

**On the guitar.** G7 → C, playing only the B and the F, then their landing notes, C and E. Then the whole
chords.

**Absorbs / links.** Absorbs the story of `function`, `v7`, `tritone`. Links `into`, `sub`, `keys`.

**You'll need.** Chapters 9 and 10. The open G7 chord.

**After this you can.** Hear and name rest, away and pull in a key; play V7 → I with the two moving notes on
their own; [I] name three cadences.

**Worked example.** G7 → C: B rises to C and F falls to E, a half step each, and G stays.

**Exercises.** *Ear:* two endings, G → C and F → C: which is which? [I] Spot the ending that swerves. *Neck:* B
and F alone, then C and E. [I] The same in G: D7 → G, with F♯ → G and C → B. *Map:* the three clusters in the
key on screen. [I] Swap IV for ii and hear what stays.

**Marked sections.**
- [I] *Tonic, subdominant, dominant.* "Which chord of the key can stand in for IV?"
- [I] *The cadences, named.* "What is the ending V → vi called?" Authentic, plagal and deceptive cadences.
- [A] *One school's labels.* "Is the textbook word 'subdominant' or 'predominant'?" Both are in use: the three
  labels are one school's (Riemann's), and "predominant" is the commoner word in English-language textbooks. A
  convention, said as one.
- [A] *Why vi has a foot in two camps.* "Is vi a tonic chord or a subdominant one?" It shares two notes with I,
  and it lies on IV's series (Chapter 10). The schools differ, and both readings are standard.
- [A] *One chord, still or pulling.* "A dominant 7th tuned 4 : 5 : 6 : 7 fuses. So why does V7 pull?" Section
  1's boundary: on the frets it is not tuned there; in a key its tritone is the key's own 7 and 4, each a half
  step from a note of home; and tonal music has taught the ear where those go. Chapter 20 is the same chord's
  other life.
- [M] Why a tritone splits the octave (6 + 6 = 12 frets; a ratio of √2).

**Three kinds.** *Derived:* V7's 3 and ♭7 are the key's 7 and 4; where each moves, and how far; which chords
share which notes; vii° as V7 without its root. *Hearing research:* I fuses, and so do IV and V, which is why
fusion is not the whole of "home"; the tritone is the chord's most ambiguous interval, and only moderately
rough. *Practice:* function itself; the cadences and their names; that V7 → I is the ending of tonal music;
where vi and iii belong.

**Key terms.** tonic, subdominant, dominant, dominant 7th, leading tone, cadence; [I] authentic, plagal,
deceptive; [A] predominant.

**Key facts.** T: I, vi, iii. S: IV, ii. D: V, vii°. Where vi and iii belong is a convention (the `function`
article has it; the chapter keeps it). V7 = 1 3 5 ♭7 on the 5: its 3 is the key's 7, its ♭7 the key's 4; 7 → 1
up a half step, 4 → 3 down a half step (into a minor home, 4 → ♭3, a whole step). vii° is V7 without its root
(B D F inside G B D F). I, IV and V are each 4 : 5 : 6: equally fused.

#### Chapter 12 · The fourth note *(new; proposed, for Zahid to confirm)*

*Why it is proposed: Chapter 13's payoff is a four-note chord, and Chapters 15, 19, 20 and 22 work in 7th chords
throughout. Without this chapter they would be met piecemeal, V7 in Chapter 11 and the rest in passing. With
it, every chord name the app shows is taught once, in one place.*

**The question.** "What does the 7 in a chord name add, and why are there so many kinds?"

**The arc.** (1) A three-note chord takes every other note of the scale: 1, 3, 5. Take one more, the 7, and you
have a **seventh chord**. The key has seven, one on each note. (2) They come in four kinds, by the chord
underneath and how far the new note is from the root: the major 7th (on I and IV), the minor 7th (on ii, iii
and vi), the dominant 7th (on V alone) and the half-diminished (on vii). Only one note of the key gets the
dominant kind, which is why a plain "7" points at a key. (3) On the map each is two triangles that share an
edge: Cmaj7 is C and Em; Am7 is Am and C; G7 is G and the diminished chord beside it. (4) What the fourth note
does, by the book's two measures. In the major 7th the new note is on the root's series, and it is a half step
under the root's octave: fused, with a rub in it. That is its bittersweet sound. In the minor 7th nothing is a
half step from anything: it is the smoothest of the four, and it is a major chord sitting on a bass a 3rd
below it. In the dominant 7th the new note makes the tritone. (5) Not every four-note chord adds a 7. The 6
chord adds the 6 (and is a minor 7th chord with its notes in another order). A sus chord does not add: it
swaps the 3rd for the 4 or the 2, and so is neither major nor minor. (6) On the guitar a seventh chord rarely
has all four notes in order; players keep the root, the 3 and the 7 and let the 5 go.

**Figures.** *12a (interactive, a piece of the map):* the chord on screen with one switch that adds its 7; the
second triangle lights, and both versions can be played. *12b (still):* the key's seven seventh chords as chord
grids. *12c (reuse of 3a, the platform):* the four kinds on their series, the fourth note's plank marked, and
any pair a half step apart marked as a rub.

**On the guitar.** Cmaj7 (x32000), then C7 (x32310), then back: one finger, B to B♭, and the chord's job
changes. Am (x02210) to Am7 (x02010): lift one finger, and hear a C chord appear inside it.

**Absorbs / links.** New. Links `v7`, `voicings`, `chordText`, `tensions`, `keyChords`.

**You'll need.** Chapters 9 to 11. The open C, Am and G7 chords.

**After this you can.** Build the seventh chord on any note of a key and say which kind it is; read maj7, m7, 7
and ø7; find each on the map as two triangles; say what the fourth note adds to each.

**Worked example.** The seven in C: Cmaj7, Dm7, Em7, Fmaj7, G7, Am7, Bø7.

**Exercises.** *Ear:* one root, three chords, maj7, 7 and m7: which is which? *Neck:* the two one-finger changes
of "On the guitar". [I] Dm7, G7, Cmaj7 with the app's three-note grips: follow the 3 and the 7 from chord to
chord. *Map:* find the two triangles of each seventh chord of the key. [A] Which two of the key's seventh
chords share three notes with Imaj7? (iii7 and vi7.)

**Marked sections.**
- [I] *The four kinds, named.* "Why is V the only chord of the key that takes a plain 7?" It is the only place
  where a major chord meets a 7th a whole step under its root: the key's 7 and 4, the tritone.
- [I] *6, sus2, sus4.* "What does a sus chord suspend?" Its 3rd. (*History to verify:* the suspension of
  counterpoint.)
- [I] *Three-note grips.* "Which note of a seventh chord can you leave out first?" The 5th: it is the root's
  harmonic 3, and is already sounding inside the root. **Shell** grips (decision 9).
- [A] *Each kind on its series.* "Which seventh chord is fused and rough at once?" The major 7th,
  8 : 10 : 12 : 15. The table below.
- [A] *One set of notes, two roots.* "Is A C E G an A minor 7th, or a C 6th?" The same four notes; the bass and
  the key decide, and the virtual root is as divided as the name.
- [A] *The half-diminished.* "What is Bø7 missing, to be a G9?" Its root: B D F A is harmonics 5, 6, 7 and 9 of
  G.
- [M] The ratios.

**Three kinds.** *Derived:* the seven chords and their kinds; each as two triangles; the ratios; the notes
shared. *Hearing research:* the major 7th chord is fused and holds one rough pair; the minor 7th has no rough
pair and an uncertain root; the dominant 7th fuses only when its 7th is tuned to harmonic 7. *Practice:* the
names and their spellings (maj7, M7, Δ; m7, −7; ø7, m7♭5), the commonest first, said as conventions; whether
four notes are called a 6th chord or a minor 7th; which notes a grip leaves out; and which styles live in
three-note chords and which in sevenths.

**Key terms.** seventh chord, major 7th chord, minor 7th chord, dominant 7th chord, half-diminished chord;
[I] 6 chord, sus chord, shell; [A] m7♭5.

**Key facts.**

| Kind | In C | Ratios | The fourth note |
|---|---|---|---|
| Major 7th | Cmaj7 = C E G B; Fmaj7 | 8 : 10 : 12 : 15 | the root's harmonic 15, a half step (16/15) under its octave |
| Minor 7th | Dm7, Em7, Am7 = A C E G | 10 : 12 : 15 : 18 | no half step in the chord; the same notes as the 6 chord a 3rd up (C6 = C E G A, 12 : 15 : 18 : 20) |
| Dominant 7th | G7 = G B D F | 4 : 5 : 6 : 7, or 36 : 45 : 54 : 64 with the key's own F | makes the tritone with the 3; the key's F is 27.3¢, the fret's 31.2¢, above harmonic 7 |
| Half-diminished | Bø7 = B D F A | 5 : 6 : 7 : 9 of G, or 45 : 54 : 64 : 80 in the key | G9 without its root |

On the map: Cmaj7 = C + Em (sharing E–G); Am7 = Am + C (sharing C–E); G7 = G + B° (sharing B–D); Bø7 = B° + Dm
(sharing D–F). Sus chords: Csus4 = C F G = 6 : 8 : 9; Csus2 = C D G = 8 : 9 : 12, which is Gsus4 with its notes
in another order. Grips: x32000 = C E G B E; x32310 = C E B♭ C E (no 5th); x02010 = A E G C E. The diminished 7th
and the minor-major 7th need a note from outside the major key: Chapter 13.

#### Chapter 13 · The key with two movable notes *(new)*

*The minor key (F31). It closes Part II, because it needs all of it: the relative minor (10), the pull (11), the
seventh chords (12), and the platform (3).*

**The question.** "Why does A minor keep borrowing a G♯?"

**The arc.**
1. Chapter 10 found A minor inside C major: the same seven notes, resting on A. Play its three main chords, Am,
   Dm, Em. All three are minor. Now end a phrase: Em → Am. It arrives, softly. The G climbs to A by a whole
   step, and nothing in Em is asking to move.
2. Tonal music fixes that in one way: raise the G to G♯ where the music heads home. Em becomes E, and E7 has
   what G7 had in the major key: a note a half step under home, and a tritone that closes onto it. That is the
   borrowed G♯, the **leading tone**. A minor with G♯ is called **harmonic minor**.
3. It costs a gap. From F to G♯ is three frets, an awkward step for a melody. So tunes on their way up raise the
   F as well: F♯, G♯, A. That is **melodic minor**. (Classical teaching: raised going up, plain coming down.
   Jazz keeps it raised both ways, and calls it **jazz minor**.)
4. Raise only the F, and leave the G alone: **Dorian**, a brighter minor with no leading tone and a major chord
   on its 4. Much rock, funk and modal jazz lives there.
5. So the minor key is not four scales to memorize. It is one key with two movable notes, the 6 and the 7, and
   four ways to set them. The ♭3 is what makes it minor, and it never moves.
6. Why does minor have these choices when major did not? Major has its leading tone built in: its 7 is already
   a half step under home. Minor's 7 is a whole step under, so the style borrows. That is practice. The
   platform says something separate: a major home chord is its root's own harmonics, and a minor home chord is
   not. The one series that holds A, C and E belongs to F. A minor home is less firmly one note: firm enough to
   end on, and for some centuries composers often ended minor pieces on a major chord all the same (the
   **Picardy third**).
7. That is why F after Am feels like a settling: the bass arrives on the note whose series holds the chord. But
   settling is not arriving. In C those two chords are on their way somewhere; in A minor they are leaving home;
   only in F are they an ending. The platform says how stable a chord is. The key says where home is.
8. The payoff. Put the leading tone into the home chord itself: A C E G♯, **Am(maj7)**. A minor 3rd at the
   bottom, a major 7th at the top, and inside it C E G♯, a chord with no perfect 5th at all. Now let one voice
   walk down, A, G♯, G, F♯, under a held A minor: Am, Am(maj7), Am7, Am6. One finger has just visited both
   movable notes, in both of their positions.

**Figures.**
- **13a · Two switches (interactive; the book's one new figure outside Part I, built on the app's map, neck and
  chord row).** The minor key on screen with two switches, one for the 6 (♭6 or 6) and one for the 7 (♭7 or 7).
  Each of the four settings shows its name, redraws the scale on the neck and the key's chords in the one
  count, and plays. *Why interactive:* the claim is that four scales are one key with two switches; working the
  switches is the claim.
- *13b (interactive, the app's move diagram):* v → i, V → i and V7 → i side by side: the leading tone, then the
  tritone, closing onto home.
- *13c (reuse of 3a, the platform):* A C E on F's series; F added underneath; then A C E G♯, and where its
  series has gone.
- *13d (still):* the four grids of the walking line.

**Heard.** The three endings of 13b. The four settings as scales and as their home cadence. A minor alone, then
with F sounded under it. Am → F three times, each time carried on in a different key (on to G and C; back to
Am; stopping on F). Am(maj7), and the walking line.

**On the guitar.** Em → Am, then E → Am, then E7 → Am: the same ending, pulling harder each time. Then the
walking line: Am (x02210), Am(maj7) (x02110), Am7 (x02010), Am6 (x02212; or x04210, which keeps the line in one octave).

**Absorbs / links.** New. Takes over the minor-key halves of `keyRelative`, `keyChords` and `function`, which
stay as look-ups. Links `modes`, `v7`, `tritone`, `chordScale`, `avoidNote`.

**You'll need.** Chapter 10 (the relative minor), Chapter 11 (V7 and the pull), Chapter 12 (seventh chords) and
Chapter 3 (the platform). The open Am, Dm, Em, E and E7 chords.

**After this you can.** Play a minor key in its four settings and say which note moved; say why the 7 is raised
at an ending; name the chords of a minor key in the one count; play and name the minor-major 7th chord.

**Worked example.** A minor, the two switches:

| | ♭7 (G) | 7 (G♯) |
|---|---|---|
| **♭6 (F)** | natural minor: A B C D E F G | harmonic minor: A B C D E F G♯ |
| **6 (F♯)** | Dorian: A B C D E F♯ G | melodic (jazz) minor: A B C D E F♯ G♯ |

**Exercises.** *Ear:* an ending into A minor: was the chord before it Em or E? [I] One of the four settings,
played as a scale: which? [A] Am(maj7), then three notes of it: can you hear the chord with no 5th inside?
*Neck:* one box of A minor, played with each switch thrown in turn. The walking line. [I] The same line in E
minor (Em, Em(maj7), Em7, Em6). *Map:* with the star on i, throw the 7 switch and watch v turn into V: one
note moves, a move Chapter 14 will name. [I] Find ♭VI and i, and the two notes they share.

**Marked sections.**
- [I] *The four settings, named.* "Natural, harmonic, melodic, Dorian: which notes differ?" The table above, and
  the steps of each.
- [I] *The chords of each.* "Which settings of the minor key have a major chord on the 4?" In the one count;
  the table below.
- [I] *How real music mixes them.* "Does a piece in A minor stay in one of the four?" It does not: i, iv, ♭III,
  ♭VI and ♭VII come from the natural setting and V and vii° from the harmonic one, often in the same phrase.
- [A] *Whose series?* "Why does F under an A minor chord sound like a floor arriving?"
- [A] *Stable is not home.* "Is Am → F a resolution?" In C it is vi → IV; in A minor, i → ♭VI; in F, iii → I.
  Fusion rises all three times; only the last is an arrival. The Picardy third as the historical witness.
- [A] *The diminished 7th.* "Which chord cuts the octave into four equal parts?" vii°7 of harmonic minor, the
  dominant 7th's ♭9 chord without its root; four notes, any of which can act as a leading tone.
- [A] *The augmented chord.* "Which chord has no perfect 5th and three possible roots?" ♭III+ of harmonic minor,
  inside the minor-major 7th.
- [A] *Which scale over Am(maj7).* "Over the home minor-major 7th: harmonic minor, or melodic?" Melodic first
  (decision 31): its 6 is a whole step above the 5, where harmonic minor's ♭6 is a half step above it and rubs.
- [M] The ratios.

**Three kinds.** *Derived:* the four settings and their chords; the tritone inside E7 and where its notes go;
the three-fret step; the series of A C E and of A C E G♯; the augmented chord's ratios. *Hearing research:* a
minor chord is less firmly one note than a major one, its root still the likeliest candidate (Chapter 3); F
under A minor completes a series, so the sound becomes more fused; the ♭6 against the 5 is a rough pair.
*Practice:* raising the 7 at an ending; melodic minor's two directions, and jazz's one; where Dorian is at home,
and that textbooks file it as a mode and not as a form of the minor key (the chapter says so); the Picardy
third; that pieces end perfectly well on a minor chord; the choice of scale over a chord.

**Key terms.** natural minor, harmonic minor, melodic minor (jazz minor), Dorian, leading tone; [I] augmented
2nd, minor-major 7th chord; [A] diminished 7th chord, augmented chord, Picardy third.

**Key facts.**
- Steps in frets: natural 2 1 2 2 1 2 2; harmonic 2 1 2 2 1 3 1; melodic 2 1 2 2 2 2 1; Dorian 2 1 2 2 2 1 2.
  Each adds to 12. Melodic minor is the major scale on the same note with one note lowered, the 3.
- The chords, in the one count:

| Setting | Chords | In A |
|---|---|---|
| Natural | i ii° ♭III iv v ♭VI ♭VII | Am B° C Dm Em F G |
| Harmonic | i ii° ♭III+ iv V ♭VI vii° | Am B° C+ Dm E F G♯° |
| Melodic (jazz) | i ii ♭III+ IV V vi° vii° | Am Bm C+ D E F♯° G♯° |
| Dorian | i ii ♭III IV v vi° ♭VII | Am Bm C D Em F♯° G |

- E7 → Am: G♯ → A (a half step up), D → C (a whole step down), E → A. E7's tritone is G♯–D.
- F to G♯ is an augmented 2nd, 3 frets; pure, 15/8 ÷ 8/5 = 75/64, 274.6¢.
- A C E = 10 : 12 : 15, on F's series (Chapter 3); with F, 8 : 10 : 12 : 15, an F major 7th chord.
- Am(maj7) = A C E G♯ = 1 : 6/5 : 3/2 : 15/8 = 40 : 48 : 60 : 75. Its series starts five octaves and a major 3rd
  under the root. G♯ is a half step (16/15) under A. Inside it, C E G♯ = 48 : 60 : 75 = 16 : 20 : 25.
- The augmented chord, 16 : 20 : 25 (1 : 5/4 : 25/16): two pure major 3rds reach 772.6¢, 27.4¢ under the fret;
  the third 3rd that would close the octave is 32/25, 427.4¢, too wide by Chapter 7's 41.1¢. On the frets,
  4 + 4 + 4 = 12: the same shape from each of its notes.
- vii°7 in A minor: G♯ B D F, the notes of E7♭9 without E. On the frets, 3 + 3 + 3 + 3 = 12.
- Harmonic minor's seventh chords: Am(maj7), Bø7, C+maj7, Dm7, E7, Fmaj7, G♯°7.
- Pure natural minor (Chapter 10): three minor chords, on 1, 4 and 5.
- The walking line: A, G♯, G, F♯ are the 1, the 7, the ♭7 and the 6. Am6 = A C E F♯.
- *History to verify:* the raised 7th at cadences (older than the major and minor keys); the term Picardy third
  (Rousseau, 1768) and the centuries in which the practice was common.

---

### Part III · Moving between chords

#### Chapter 14 · The smallest moves

**The question.** "How do I get from one chord to another with the least motion?"

**The arc.** (1) Flip a triangle over one of its edges: two notes stay, one moves a step. There are three ways,
and each has a name: P, R, L. (2) Each changes major to minor or back. (3) Loosen the rule: move any one note a
half step and see what chord you get. (4) Count the frets the notes travel in all: the app's voice-leading
count, VL. (5) Small VL is why some changes feel like nothing and others like a jump.

**Figures.** *14a (interactive, on a piece of the map):* click an edge of the chord on screen to flip it; the
move diagram under it shows which note moved and how far. *14b (still):* each move on three adjacent strings,
from the app's triads.

**On the guitar.** C → Am → F → Dm on the top three strings, moving one finger at a time.

**Absorbs / links.** Absorbs the story of `moves`, `halfSteps`, `vl`, `readings`. Links `inversion`,
`closeTriads`.

**You'll need.** Chapter 8 (triangles and edges) and Chapter 10 (the key's chords). The open C, Am, F, Dm and Em
chords.

**After this you can.** Get from any three-note chord to three neighbors by moving one note; name the three
flips; count how far a change moves the hand.

**Worked example.** C → Am: C and E stay, and G rises two frets to A.

**Exercises.** *Ear:* two chords one note apart: did the top, the middle or the bottom note move? *Neck:* C → Am
→ F → Dm on the top three strings, one finger at a time. [I] From C, flip P, then L, then R, and name where you
are (Cm, A♭, Fm). *Map:* flip the chord on screen over each of its edges. [A] Which flip moves its note two
frets, and why only that one?

**Marked sections.**
- [I] *The three flips, named.* "What do the letters P, R and L stand for?" Parallel, relative, leading-tone
  exchange. (The letters themselves are in the story, with their plain words: decision 20.)
- [A] *Where the names come from.* "Who named these moves?" The neo-Riemannian names and their authors (*to
  verify*).
- [M] VL defined (the app's own count).

**Three kinds.** *Derived:* which note moves in each flip, and how far; the five half-step moves; every VL
count. *Hearing research:* none new; what P does to fusion is Chapter 3's (the 3rd leaves the root's series).
*Practice:* voice leading as a craft; the names. *The app's own:* VL.

**Key terms.** common tone, voice leading, P, R, L; [I] parallel, relative, leading-tone exchange; VL (the
app's own).

**Key facts.** P: C ↔ Cm (E ↔ E♭, 1 fret). R: C ↔ Am (G ↔ A, 2 frets). L: C ↔ Em (C ↔ B, 1 fret). VL is the
app's count: the fewest frets the notes move in all, each to a different note; C → F is 3 (C held, E → F, G →
A), C → G is 3. A triad has five half-step moves, two of them P and L.
P takes the 3rd off the root's series and back: C E G is 4 : 5 : 6, C E♭ G is 10 : 12 : 15.

#### Chapter 15 · Being pulled

**The question.** "How do I make any chord sound like a destination?"

**The arc.** (1) Chapter 11's pull is portable: put a dominant 7th a 5th above *any* chord and it leads there.
(2) Inside a key these are the **secondary dominants**; they borrow one note from outside. (3) The pull lives
in the tritone, and the tritone is the one interval that reads the same from either end (Chapter 5). So it
belongs to two dominant 7ths, roots a tritone apart: the **tritone substitution**. (4) What leads into a chord
depends on its job in the key; the app lists the ways, strongest first.

**Figures.** *15a (interactive):* pick any chord of the key on screen; the figure draws its dominant 7th on the
map and the move diagram. *15b (interactive):* G7 and D♭7 over C, the shared pair of frets highlighted.

**On the guitar.** C → A7 → Dm → G7 → C; then replace G7 by D♭7 and listen to the bass step down.

**Absorbs / links.** Absorbs the story of `into`, `toAny`, `sub`, `keys`. Links `v7`, `tritone`, `bluesSubs`.

**You'll need.** Chapter 11 (V7 and the pull) and Chapter 12 (seventh chords). The open A7 and D7 chords.

**After this you can.** Find the dominant 7th that leads into any chord; say which outside note it borrows; [A]
swap a dominant 7th for the one a tritone away, and say why that works.

**Worked example.** Into Dm, in C: A7 = A C♯ E G. The C♯ is the borrowed note; C♯ → D and G → F.

**Exercises.** *Ear:* C → Dm, then C → A7 → Dm: in which does Dm sound like a destination? *Neck:* C → A7 → Dm →
G7 → C. [A] The same with D♭7 in place of G7; follow the bass. *Map:* pick each chord of the key in turn and
find its dominant 7th. [I] Which note does each one borrow?

**Marked sections.**
- [I] *Secondary dominants, written.* "How do you read V7/ii?" "Five-seven of two": between two numerals the
  slash reads "of" (the lookup sets the slashes side by side).
- [A] *The tritone substitution.* "Why can D♭7 stand in for G7?" subV7.
- [A] *The frets make the ambiguity exact.* "Is the fretted B–F nearer to G7's tuning of it, or to D♭7's?"
  Neither: 7/5 is 582.5¢, its mirror 10/7 is 617.5¢, and the fret's 600¢ is half way.
- [M] Why two dominant 7ths a tritone apart share a tritone (6 + 6 = 12: the interval is its own inversion).

**Three kinds.** *Derived:* each secondary dominant's notes and where they move; the shared tritone; 6 + 6 = 12.
*Hearing research:* the tritone's ambiguity: it fits two series equally well (section 1). *Practice:* secondary
dominants and the tritone substitution, as habits of tonal music and of jazz. *The app's own:* the order
"strongest first", which is the app's ranking and is said to be.

**Key terms.** secondary dominant, tritone substitution; [I] V7/ii ("of"); [A] subV7.

**Key facts.** A7 = A C♯ E G → Dm: C♯ → D, G → F. D♭7 = D♭ F A♭ C♭; F and C♭ are the frets of G7's F and B.

#### Chapter 16 · Color from outside the key

**The question.** "Some chords are not in the key and still sound right. Where do they come from?"

**The arc.** (1) The nearest outside chords are one flip away: borrowed from the minor key on the same home
note. (2) One ring further: chords a 3rd away that keep a single note, the **chromatic mediants**, the sound of
film music. (3) Stranger moves still that keep the hand almost still. (4) On the map, near and far are
something you can see.

**Figures.** *16a (interactive, the app's map with the scale boundary on):* step outward ring by ring from the
key on screen. *16b (still):* move diagrams for one borrowed chord and one mediant.

**On the guitar.** C → A♭ → B♭ → C; then C → E → F.

**Absorbs / links.** Absorbs the story of `chromatic`. Links `moves`, `color`, `td`, `chordScale`.

**You'll need.** Chapter 13 (the minor key on the same home note) and Chapter 14 (the flips).

**After this you can.** Borrow a chord from the minor key on the same home note and say which note it brings;
find a chord a 3rd away that keeps one note; see near and far on the map.

**Worked example.** In C, borrow Fm from C minor: F A♭ C. One note is new, the A♭, and it falls a half step to
the G of the home chord.

**Exercises.** *Ear:* F → C, then Fm → C: which ending has the borrowed chord? *Neck:* C → A♭ → B♭ → C; then C →
E → F. [I] Name the first three by numeral (I, ♭VI, ♭VII). *Map:* step outward ring by ring from the key on
screen. [A] Find the chord that keeps no note of the home chord and moves every voice a half step.

**Marked sections.**
- [I] *Modal mixture.* "Where do ♭III, ♭VI and ♭VII come from?" The minor key on the same home note, in
  Chapter 13's natural setting; **modal mixture**, or borrowing, as the standard term.
- [I] *Chromatic mediants.* "Which chords a 3rd away keep exactly one note of the home chord?"
- [A] *The slide and the hexatonic pole.* "Which major and minor chord share only their 3rd?"
- [M] The distances.

**Three kinds.** *Derived:* which notes each outside chord keeps, and how far the others move. *Hearing
research:* none claimed. *Practice:* mixture and mediants, as colors of song and film music. *The app's own:*
near and far on the map (TD₁₂ and VL), a model and said to be one.

**Key terms.** borrowed chord; [I] modal mixture, chromatic mediant; [A] slide, hexatonic pole.

**Key facts.** From C minor into C major: E♭, A♭, B♭, Fm. Chromatic mediants of C: E, A, E♭, A♭ (one note kept
each). C → A♭m: no note kept, every voice a half step.

#### Breakout B · Two rulers (the app's own)

One page, plainly labeled as about this app's model. The map colors chords by distance from home, and it has two
rulers: **VL**, frets moved, and **TD₁₂**, the app's own measure of how simple the ratios between two chords
are, priced on the frets. They can disagree, and the disagreement is interesting (a change can be near for the
hand and far in the model). **Absorbs** the story of `td`, `vl`, `color`. **Key facts:** t = log₂ of the odd
limit: 5th 1.58, both 3rds 2.32, half step 3.91; the examples and band edges as the `td` article gives them,
which the number check already holds. Never "what the ear hears" (decisions 6 and 17).

---

### Part IV · The neck

#### Chapter 17 · The key under your hand

**The question.** "The key has seven notes; the neck has a hundred and thirty-odd places. How do I see the one
in the other?"

**The arc.** (1) The key's notes repeat every twelve frets, and across the strings by the tuning of Chapter 4.
(2) Players learn them in five overlapping hand positions, each named for the open-chord shape home takes
there: **CAGED**. (3) The home chord is the landmark in each box. (4) The same five boxes, read from the 6,
hold the relative minor; a different starting note gives each **mode**.

**Figures.** *17a (interactive, the app's neck):* the key on screen, one box at a time, home's chord shape lit.
*17b (still):* the five boxes side by side.

**On the guitar.** One box, up and down, ending on home each time; then the next box, linked by the notes they
share.

**Absorbs / links.** Absorbs the story of `boxes`, `keyNeck`, `modes`, `intervals`. **Key facts.** Box numbering
from the E box is one common convention, said as one. In C: C box frets 0–3, A box 2–6, G 4–8, E 7–10, D 9–13.

**You'll need.** Chapter 4 (the frets and the open strings), and Chapters 9 and 10 (the key and its relative
minor).

**After this you can.** Play the key's notes in each of five positions; find the home chord's shape in each;
start the same notes from the 6 for the relative minor.

**Worked example.** C major in the box around the open C chord, frets 0 to 3, with the C chord's notes marked.

**Exercises.** *Neck:* one box up and down, ending on home; then the next, joined by the notes they share. [I]
The same box from the 6: A minor. [A] One box in two modes, saying which note makes the difference. *Ear:* a
phrase that ends on home and one that does not: which is which? *Map:* the key's seven notes on the map, then
the same seven on the neck.

**Marked sections.**
- [I] *A degree on every dot.* "Which dot in this box is the 3?"
- [I] *The modes, by name.* "The same seven notes with a different home: what is each one called?" (Dorian was
  met in Chapter 13.)
- [A] *Why five, and how they are numbered.* "Why are there five boxes and not seven?" The five open-chord
  shapes; where the numbering conventions differ; "Em shape" for a minor chord's form (decision 28).
- [M] None needed.

**Three kinds.** *Derived:* where the key's notes fall on six strings tuned 5, 5, 5, 4 and 5 frets apart.
*Hearing research:* none. *Practice:* CAGED and the boxes, their names and their numbering; the modes as a way
of naming.

**Key terms.** box, position, CAGED; [I] mode, the mode names.

#### Chapter 18 · Chords you can hold

**The question.** "The map says three notes. My hand needs to know which strings."

**The arc.** (1) A triad is three notes; on three neighboring strings it has three forms, by which note is
lowest: the **inversions**. (2) They chain up the neck. (3) Fuller chords double notes and sometimes leave one
out; the shapes players are taught are the ones a hand can hold. (4) Type any chord and the app finds it.

**Figures.** *18a (interactive, the app's neck):* the chord on screen as triads on a chosen string set, stepping
through the inversions. *18b (still):* the taught grips in one box.

**On the guitar.** One chord, three inversions, top three strings (decision 10); then I–IV–V without leaving
five frets.

**Absorbs / links.** Absorbs the story of `closeTriads`, `inversion`, `voicings`, `chordText`. **Key facts.**
Root position 1 3 5, first inversion 3 5 1, second 5 1 3. Shell grips with a muted inner string (3x343x for G7)
are standard from Intermediate (decision 9).

**You'll need.** Chapter 3 (an inversion keeps its series), Chapter 12 (seventh chords and three-note grips) and
Chapter 17 (the boxes).

**After this you can.** Play any three-note chord in its three forms on one set of strings; chain them up the
neck; read a slash chord.

**Worked example.** C on the top three strings: G C E (frets 0 1 0), C E G (5 5 3), E G C (9 8 8).

**Exercises.** *Neck:* one chord, three forms, top three strings; then I, IV and V without leaving five frets.
[I] Name each form by its lowest note. *Ear:* the three forms of one chord: the same chord, or not? Which note
is lowest? *Map:* the triangle on screen and its three forms on the neck: the triangle does not change.

**Marked sections.**
- [I] *Inversions, named.* "What is a chord called when its 3rd is the lowest note?" Root position, first and
  second inversion.
- [I] *Slash chords.* "How do you read C/E?" "C over E": after a chord's letter the slash reads "over" (the
  lookup sets the slashes side by side).
- [A] *A chord over another bass.* "What chord is F over G?" F/G and Dm7/G as the sus dominant on the bass
  (decision 32): V9sus4 in C, the dominant without its leading tone.
- [M] How the app ranks shapes (its own rule, said as such).

**Three kinds.** *Derived:* the three forms as planks of one series (4 : 5 : 6, 5 : 6 : 8, 3 : 4 : 5); which
notes a full grip doubles. *Hearing research:* the virtual root does not move when the bass does (Chapter 3).
*Practice:* the grips players are taught; three-note grips; how slash chords are spelled. *The app's own:* how
shapes are ranked.

**Key terms.** inversion, root position, string set; [I] first and second inversion, slash chord; [A] sus
dominant.

#### Chapter 19 · A chord's own scale *(can come later)*

**The question.** "Which notes can I add to this chord, and which should I pass through quickly?"

**The arc.** (1) Fill a chord's gaps with the key's other notes: its **chord scale**. (2) The added notes are
**tensions**: 9, 11, 13. (3) One kind rubs: a note a half step above a chord tone. Put it an octave higher and
it is still a half step from that chord tone's second harmonic: Chapter 2's roughest spacing, sitting on a note
the chord needs. That is the **avoid note**: passed through, not held. (4) The notes a whole step above a chord
tone ring clear; those are the tensions players add. (5) The key's other triads, over this root, are ready-made
colors: **upper triads**.

**Figures.** The app's chord-scale strip and neck for the chord on screen (interactive by picking a chord).
**On the guitar.** Cmaj7 with D, then with F, held: hear the difference. **Absorbs** the story of `chordScale`,
`tensions`, `avoidNote`, `upperTriads`.

**You'll need.** Chapter 2 (roughness), Chapter 12 (seventh chords) and Chapter 17 (the key on the neck).

**After this you can.** Find a chord's scale; say which added notes ring and which rub, and why; add a 9 to a
chord you know.

**Worked example.** Cmaj7 in C: D is a whole step above C (the 9, clear); F is a half step above E (the avoid
note); A is a whole step above G (the 13, clear).

**Exercises.** *Ear:* Cmaj7 with one added note: clear, or rubbing? *Neck:* Cmaj7 with D, then with F. [I] G7
with each of the key's other notes in turn. *Map:* the upper triads of the chord on screen.

**Marked sections.** In substance this chapter opens at Intermediate; its story is one page.
- [I] *Tensions, numbered.* "Why is a D added over C called a 9 and not a 2?"
- [I] *The avoid note.* "Which note of the key rubs against a C major 7th chord?"
- [A] *The rub explains; the style rules.* "A major 7th chord has a half step in it, and so has a dominant's ♭9.
  Why are those prized, and the 4 over a major chord avoided?" Section 1's boundary: the rub is of one kind
  (a half step from a chord note's harmonic 2), the practice differs. The reason usually given for the 4: it contradicts the 3rd that names the chord.
- [A] *Two schools.* "Which scale does a borrowed chord take?" A convention with two schools (decisions 8 and
  16), said as one.
- [M] The half step an octave up: 32/15, 1311.7¢.

**Three kinds.** *Derived:* which notes are a half step, and which a whole step, above a chord tone; the rough
pair inside a minor 9th. *Hearing research:* roughness (Chapter 2). *Practice:* what is "avoided" and what is
prized; chord-scale theory itself, which is the jazz teaching tradition; the two schools.

**Key terms.** chord scale, tension, avoid note; [I] 9, 11, 13; [A] upper triad.

**Key facts.** Over Cmaj7, F is a half step above E (avoid); over G7 only the 11 (C, above B). Which scale a
borrowed chord takes is a convention with two schools (decisions 8 and 16), said as one. F an octave above E is
32/15 (1311.7¢) from it; E's harmonic 2 and that F are 16/15 apart. D above C and A above G are whole steps
(9/8 and 10/9).

---

### Part V · The blues

#### Chapter 20 · Twelve bars, three chords

**The question.** "Why does the blues sound settled on a chord that 'should' want to resolve?"

**The arc.** (1) The same three roots as Chapter 9, a 5th apart. (2) But each wears a dominant 7th, home
included. (3) How can home be a 7th chord? Chapter 3 again. Harmonics 4, 5, 6 and 7 of a root are a dominant
7th chord. Tuned there, it is a major chord with one more plank filled: one rich note, and nothing in it asking
to move. (4) The ♭7 fret is a third of a fret above that harmonic, and it is the one harmonic the map has no
place for. So blues singers, slides and bent strings reach under the fret for it. (5) One chord, two lives. As
V7 in a key its tritone pulls home (Chapter 11). As I7 in a blues it *is* home. The notes are the same; the
style decides which one you hear. (6) The form: twelve bars, and where each change falls.

**Figures.** *20a (interactive, the app's 12-bar strip):* click a bar, see its chord on the map and the neck.
*20b (reuse of 3a, the platform):* four notes on one series, planks 4, 5, 6 and 7, with the 7th harmonic's gap
to its fret shown.

**On the guitar.** The 12-bar in A with open-position A7, D7, E7. Then, on the A string, the chime between
frets 2 and 3 (harmonic 7): compare with the G at the high E string's 15th fret.

**Absorbs / links.** Absorbs the story of `bluesBasics`, `twelveBar`, `fundamentals`, `harmonic7`.

**You'll need.** Chapter 3 (the platform), Chapter 9 (three chords), Chapter 11 (V7) and Chapter 12 (the
dominant 7th chord). The open A7, D7 and E7 chords.

**After this you can.** Play a 12-bar blues in A and say where each change falls; say how a dominant 7th can be
home; find harmonic 7 on your A string and hear how far its fret is from it.

**Worked example.** A7 over A = 110 Hz: 440, 550, 660 and 770 Hz are harmonics 4, 5, 6 and 7. The fretted G is
783.99 Hz, 31.2¢ above 770.

**Exercises.** *Ear:* the chord tuned 4 : 5 : 6 : 7, and on the frets: which is still? The same A7 twice, once
followed by D and once left as the last chord of a blues: does it pull, or rest? *Neck:* the twelve bars. The
chime of harmonic 7 against the fretted G. [A] With a slide over A7, find the low 7th by ear. *Map:* the three
chords on the map and on the 12-bar strip.

**Marked sections.** The story keeps I7, IV7 and V7 ("one, four, five" is how the blues is taught from the first
lesson: decision 27), and it keeps the harmonics (decision 18).
- [I] *Twelve bars, counted.* "In which bar does the first change come?"
- [A] *One chord, two lives.* "The same four notes pull in one style and rest in another. What changed?"
- [A] *The low 7th.* "How far under its fret is the 7th harmonic?" 31.2¢; and the key's other ♭7s, 16/9 and
  9/5.
- [M] 4 : 5 : 6 : 7.

**Three kinds.** *Derived:* 4 : 5 : 6 : 7; the 31.2¢; the chord's tritone as 7/5. *Hearing research:* tuned
pure, the chord fuses, like a major chord with one more plank filled. *Practice:* the blues takes that chord as
home; where its singers and players pitch the 7th and the 3rd (*to verify against a standard source on blues
intonation before the chapter is written*); the form.

**Key terms.** twelve-bar blues, I7, IV7, V7, harmonic 7.

**Key facts.** A7 A7 A7 A7 | D7 D7 A7 A7 | E7 D7 A7 E7. On A = 110 Hz: 440, 550, 660, 770 Hz. 7/4 = 968.8¢,
31.2¢ under the fret. The chord's tritone, tuned pure, is 7/5 (582.5¢). Section 1's boundary holds here in
full: the chord fuses when it is tuned pure, the frets do not tune it there, and that it is *home* is the
blues' own choice. The app's own text still calls this account "one explanation" (decisions 5 and 18); whether
it follows the book is Zahid's to decide (section 7).

#### Chapter 21 · One scale over three chords

**The question.** "How can I play the same five notes over all three chords, and why do some of them sting?"

**The arc.** (1) The minor pentatonic is the three roots plus their chords' ♭7s. (2) The chords change under it,
so each note changes meaning: over each chord some notes fit and some rub. (3) Count them: that count is the
form's tension and release. (4) The ♭3 against home's major 3rd is the blues' signature: the two are a half
step apart, Chapter 2's roughest spacing, used on purpose. It is not one note but an area between two, reached
by a curl. (5) Bends are how a guitar reaches between the frets, and most land on a note that fits.

**Figures.** *21a (interactive, the app's Blues view marks):* pick a bar, see each scale note marked fits / blue
/ rubs. *21b (still, the neck):* box 1 with the three staple bends.

**On the guitar.** Box 1 in A at the 5th fret; hold C over A7, then curl it a quarter tone; bend D to E.

**Absorbs / links.** Absorbs the story of `pentatonic`, `majorPentatonic`, `bluesScale`, `fit`, `blue3`,
`bends`, and the draft `bluesLeads`.

**You'll need.** Chapter 20, and Chapter 2 (roughness). Box 1 of the minor pentatonic in A (Chapter 17 has the
boxes).

**After this you can.** Play one scale over all three chords and say which of its notes fit each; curl the ♭3;
bend to a note that fits.

**Worked example.** Over A7, of A C D E G: A, E and G fit; C is the blue 3rd, a half step under the chord's C♯;
D rubs against that C♯ from above.

**Exercises.** *Ear:* a note held over A7: does it fit, is it blue, or does it rub? *Neck:* box 1; hold C over
A7, then curl it; bend D to E. [I] Over D7, find the four notes that fit. *Blues view:* pick a bar and read the
marks.

**Marked sections.**
- [I] *Chord tone and tension.* "Why does the same C sting over A7 and sit still over D7?"
- [I] *The blues scale.* "What is the sixth note players add to the five?" The ♭5.
- [A] *The blue 3rd is an area.* "What pitch is a blue 3rd?" No single one: an area between the ♭3 and the 3,
  with no fixed edges. No ratio is printed for it (decision 5).
- [M] The fit rule (the app's own rule, said as such).

**Three kinds.** *Derived:* the scale as three roots and their ♭7s; which notes are chord tones of which chord.
*Hearing research:* the half-step rub of the ♭3 against the 3 (roughness). *Practice:* the blue 3rd as a pitch
area; bends; the scale itself. *The app's own:* the fit rule and its counts.

**Key terms.** minor pentatonic, blue note, bend; [I] chord tone, blues scale.

**Key facts.** A C D E G = roots A, D, E + ♭7s G, C, D. Fits (frets of harmonics 1, 3, 5, 7, 9 of the chord's
root): over A7, A E G: 3 of 5; over D7, D A C E: 4 of 5; over E7, E D: 2 of 5. No ratio is printed as a blue
note's edge (decision 5).

#### Chapter 22 · Beyond three chords *(can come later)*

**The question.** "What are the two notes that make a blues change sound like a change, and what else can I slip
in?" **The arc.** (1) Each chord's 3 and ♭7, its **guide tones**, are a tritone. (2) From chord to chord they
move by a fret or two: play only them and the whole form is audible. (3) The usual substitutes are each a pull
into I7, IV7 or V7. **Figures.** The app's move diagrams along the 12 bars (interactive by bar). **On the
guitar.** Guide tones only, on the D and G strings, through the 12 bars. **Absorbs** the story of `bluesMoves`,
`bluesSubs`, `bluesChords`. **Key facts.** A7 → D7: G → F♯, C♯ → C. E7 → A7: G♯ → G, D → C♯.

**You'll need.** Chapters 20 and 21; Chapter 12 (three-note grips) and Chapter 15 (the pull into any chord).
**After this you can.** Play a blues with two notes a chord and hear every change; slip one substitute into the
form and say what it pulls toward. **Worked example.** A7 → D7 on the D and G strings: G and C♯ become F♯ and C,
one fret down each. **Exercises.** *Ear:* guide tones alone: which bar are we in? *Neck:* the twelve bars in
guide tones. [I] Add the roots back, one string lower. [A] One substitute in bar 4, and what it leads to.
**Marked sections.** [I] *Guide tones.* "Which two notes of a 7th chord say the most?" [A] *The usual
substitutes.* "What does a chord slipped into bar 4 pull toward?" **Three kinds.** *Derived:* each chord's 3
and ♭7 and where they move. *Hearing research:* none new. *Practice:* guide tones as the jazz and blues
player's craft; the substitutes. **Key terms.** guide tone; [A] substitute.

*Not in this outline:* the draft `bluesGreats`. What named players did must be sourced player by player
(DEEP-3); it is a chapter for after the review, or never, rather than one written from memory.

---

## 3. The lookup, and how it lives with the book

**One store, two doors.** Everything the book defines (a term, a symbol, a way of writing a chord) lives once,
as an entry, in one store: today's alphabetical reference, kept. It has two doors.

- **A–Z of terms.** The alphabetical list, for the player who wants one answer and wants it now (goal G5). Every
  ⓘ in the app keeps opening the same short entry it opens today: a quick look-up must not land someone in the
  middle of a story.
- **Reading the symbols.** The same entries, reached by what is on the page and not by a name. A reader who
  meets "V7/ii", "C/E", "ø", "♭VII" or "4 : 5 : 6" and does not know what to call it finds it here by its look.
  It is grouped as the eye meets things: on a note (♯ ♭, the degree numbers); on a chord (m, 7, maj7, ø, °, +,
  sus, 6); on a numeral (upper and lower case, ♭, °, the slash); on the map (▲ ▼, a faded twin, P R L); in
  numbers (a : b, a/b, ¢, Hz); on the neck (a grip written x32010, the box names).

**Notation arrives twice, on purpose** (Zahid, F31): in the story, where each symbol is read aloud once at the
moment it is first needed, and in the lookup, where it can be found again. The table at the end of this section
is the contract between the two. The story does not use a symbol before the place named there, and the check is
mechanical: the first occurrence of each symbol in the chapters' text, against the table.

**The slashes.** Music writes one mark for three things, and so does the book. The lookup sets them side by
side; each is read aloud where it is first taught.

| Where the slash stands | Read it | Example | Meaning |
|---|---|---|---|
| Between two numerals | "of" | V/IV, V7/ii | the dominant *of* that chord: in C, V7/ii is A7, which leads to Dm |
| After a chord's letter name | "over" | C/E, F/G | that chord *over* that bass note: C/E is a C chord with E lowest |
| Between two numbers | "to" | 3/2 | a ratio of frequencies: the upper note swings 3 times to the lower note's 2 |

The two are never mixed: the book does not write a numeral over a bass note, and says a numeral's inversion in
words.

**How the two live together.**

- **The book** is the reading order: the start page of the knowledge base becomes its contents page (five parts,
  the chapters under each, the marked sections under each chapter with their Intermediate, Advanced and math
  marks, the reader's place remembered), with "Start at the beginning" and "Start from what is on screen" as
  the two ways in, and "Open everything" at its head.
- **An entry gets shorter, not longer.** When a chapter absorbs an article, the entry keeps its definition, its
  one table or figure, and its live sentence about what is on screen, and ends with one line: "The story:
  Chapter 6, The bargain in every fret." The narrative lives only in the chapter. The addresses of the entries
  do not change, so nothing that links to them breaks.
- **A chapter links down, an entry links up.** A bold term in a chapter, and each of a chapter's key terms,
  opens its entry in place (a small card, not a page change), so the reader does not lose the thread.
- **One source for every number.** A figure's numbers and a sentence's numbers come from the same code, and the
  test that already checks every computable number in an article against the app (KB-3) covers the chapters. A
  chapter's words are in the text snapshot like the articles'.
- **Other conventions live here and only here.** The classical count of a minor key's chords (III, VI, VII), a
  second spelling of a chord name, another school's word: each is one line in its entry, as the other
  convention. The story and the app's screens keep to the one count (decision 26).
- **Entries with no chapter stay as they are** (for example `cents`, `tensions` until Chapter 19 exists). An
  unfinished chapter is hidden; its entries simply have no "The story" line yet.
- **The help cards and tips** point at chapters where today they point at the long articles ("Reading the map"
  → Chapter 8), and at entries for terms.

One layout need follows: today the knowledge base is a drawer over the app. A chapter with a figure the reader
works needs a wider page (a reading column and a figure beside or within it). The "Show me on the map" button is
what makes that safe: the book can cover the app, because one click returns to the app in the right state.

**Where each symbol is first taught.** "Story" means the unmarked narrative; a mark means the section of that
level in that chapter.

| Symbol | Read it | First taught | In |
|---|---|---|---|
| ♯ | sharp | Ch. 1 (C♯, the chime short of the 4th fret) | story |
| ♭ | flat | Ch. 5, with the degrees (in Ch. 1 only inside an [I] table, where it is read aloud) | story |
| harmonic 1, 2, 3 … | the string's ways of swinging, counted from the fundamental | Ch. 1 | story |
| Hz | swings a second | Ch. 1 | [I] |
| ¢ | cents: hundredths of a fret | Ch. 1 (its table); defined in Ch. 4 | [I] |
| 3/2 | a ratio, "three to two" | Ch. 2 | [I] |
| 4 : 5 : 6 | planks of one series | Ch. 3 | story, as "planks 4, 5 and 6"; [I] as ratios |
| 022100 | a grip, low string to high; 0 open, x not played | Ch. 3 | story |
| 1 ♭3 4 5 ♭7 | degrees, counted against the major scale | Ch. 5 | story |
| C, G, Dm, Am | a chord by its letter; m for minor | Ch. 6 | story |
| ▲ ▼ | a major chord, a minor chord, on the map | Ch. 8 | story |
| (a, b), 3ᵃ·5ᵇ | a point of the grid | Ch. 7 | [M] |
| I, IV, V | a key's chords by number; upper case, major | Ch. 9 | story |
| ii, iii, vi, vii° | lower case, minor; ° diminished | Ch. 10 | story |
| i ii° ♭III iv v ♭VI ♭VII | the one count, from a minor home | Ch. 10 | [I] |
| G7, V7 | a dominant 7th chord | Ch. 11 | story |
| maj7, m7, ø7 | major 7th, minor 7th, half-diminished | Ch. 12 | story |
| 6, sus2, sus4 | | Ch. 12 | [I] |
| m(maj7) | minor-major 7th | Ch. 13 | story |
| +, °7 | augmented; diminished 7th | Ch. 13 | [A] |
| P, R, L | the three flips | Ch. 14 | story (decision 20) |
| VL | frets moved, the app's own count | Ch. 14 | story, as the app's own |
| V7/ii | "of" | Ch. 15 | [I] |
| subV7 | the tritone substitute | Ch. 15 | [A] |
| TD, TD₁₂ | the app's own measure of distance | Breakout B | as the app's own |
| E box, Em shape | a position on the neck; a chord's form | Ch. 17 | story |
| C/E; F/G | "over" | Ch. 18 | [I]; [A] |
| 9, 11, 13 | tensions | Ch. 19 | [I] |
| I7, IV7, V7 | the blues' three chords | Ch. 20 | story (decision 27) |

---

## 4. The sample chapter, and re-laying it

**Chapter 1, "One string, many notes", is written** and is in the app with its figures and its sound (F30). It
was chosen over *Reading the map* (which task RR6.17 first named) for three reasons that still hold.

1. *Reading the map* is now Chapter 8, and it leans on the seven before it. As a sample it would have had to be
   written twice.
2. The sample should test what is new and uncertain: the interactive figure, the narrated voice and the levels.
   A restyled existing article would test none of them.
3. It is the book's front door, the chapter a reviewer opens first, and it is self-contained.

**Chapter 1 is to be re-laid in the new shape.** It was written as a story followed by two folded blocks, "A
closer look" and "The math". Its facts do not change and none is wrong. What moves:

- *Head.* "You'll need" and "After this you can" are added (Chapter 1 in section 2 has them).
- *"A closer look" is taken apart* into four [I] sections, each placed where its subject comes up and each with
  its teaser: the table of eight harmonics after the fingerprint; "Harmonic, overtone, partial" after the
  harmonics are named; "More places to find each chime" inside "Now on your own A string"; "Who worked this out"
  before the chapter's close.
- *"The math" is taken apart* the same way into [M] sections beside their subjects: the ways of swinging; a
  pluck at a point; a light touch; where the nodes are, in frets; what the model leaves out.
- *Foot.* The exercises, the summary sorted into three kinds, and the key terms are added.
- *Three small changes of wording.* The ♯ is read aloud at its first use. "Chapter 3 is about why" (the nodes
  and the frets) becomes Chapter 4. The closing "Next" stands as it is: Chapter 2 is still two notes at once.
  The sentence "Your ear binds them into one sound with one pitch" stays as written; fusion gets its name in
  Chapter 3.
- The text snapshot changes by exactly these moves. No number changes.

**What the new shape needs built** (component N1, section 5).
- Marks on section headings and in the contents; a section above the reader's level folded to its heading and
  teaser; "Open everything"; "Show the math"; the frame's head and foot.
- Tests: with everything folded the story is whole and holds no link into a marked section; each level's text
  contains the level below it, unchanged (a higher level only adds); every marked section has a teaser, and it
  ends in a question mark; the first use of each symbol agrees with the table in section 3; the figure's
  numbers as before (nodes at 12.00, 7.02, 4.98, 3.86 frets; even harmonics zero for a pluck at the middle);
  one walk in both browsers (pluck, touch at the 12th fret, switch level, open everything, "Show me").

**Next after the re-lay: Chapters 2 and 3 together.** They carry the two halves of the book's model, roughness
and fusion, the app's premise, and two of the new figures; with Chapter 1 they are already a satisfying short
read, and they are where Zahid's own account (F31) first appears in full.

**Sound and spectrograms are decided** (Zahid, 2026-12-15). The figures sound: the string is heard as it moves,
beats are heard and not only drawn, and the drifting loop of Chapter 6 is heard sinking; a click starts every
sound and nothing plays by itself. The "Try it on your guitar" experiments stay in every chapter all the same:
the reader's own instrument is still the proof. Spectrograms are computed as the working figures (figures 1b
and 2a: exact, live for any root, testable, and drawn from the same numbers that are played), with one recorded
plate in Chapter 1, labeled as a recording, for an honest reason: a real string shows what the model leaves out
(the noisy attack, the high harmonics dying first, a slight sharpness in the upper ones), and saying so is truer
than pretending the model is the string.

---

## 5. The interactive components, for planning

**New (all in Part I but N10; N1 and N11 serve every chapter).**

| # | Component | Chapters | One line |
|---|---|---|---|
| N1 | **Chapter page** | all | The frame (You'll need, After this you can, exercises, a summary in three kinds, key terms); the six-movement story; sections marked Intermediate, Advanced and The math, each folded to its heading and teaser when above the reader's level; "Open everything" and "Show the math", both remembered; "Try it" box; "Show me on the map / neck / blues" button that sets the app's state and closes the book; previous / next; contents page with the marks and the reader's place. |
| N2 | **The string** | 1 | A string summed from its first 8–12 modes; drag to pluck at any point; damped, runs only after a pluck and stops; per-harmonic on/off; a light-touch finger that leaves only the modes with a node there. |
| N3 | **Harmonic rows** | 1, 2, 3, 5 | One or more notes as rows of harmonics on a shared pitch line, named for the root on screen; coincidences lit, near-misses shown with their beat drawn at its true rate; a slider for the second note with stops at the pure intervals and the frets; a pure / frets switch; a "one harmonic each" switch; an optional time axis (the computed spectrogram). |
| N4 | **The ruler** | 4 | A string to scale with frets and the simple-fraction points; a sliding finger reading length left, ratio, note and cents from the nearest fret; an "equal lengths" mode that shows why it fails. |
| N5 | **The twelve ties** | 5 | The twelve frets above the root; a click draws that interval's tie with N3's rows; a second view lays the ties out as map steps using the map's own geometry. |
| N6 | **The drifting loop** | 6 | A chord loop played pure with shared notes held, home's pitch on a needle that sinks 21.5¢ a lap; the same loop on the frets, still. |
| N7 | **The walk and the window** | 7, 8, breakout A | The unbounded grid in the map's geometry; step by 5ths and 3rds; a dial of cents from the nearest octave of home; three preset walks; the app's window as a draggable frame; a pure / frets switch that links the twins. |
| N8 | **Tone** | every figure | The book's one sound source, built on the browser's own Web Audio, nothing loaded from elsewhere. It sounds a note as a sum of harmonics at exact frequencies (pure ratios or 12-TET), each harmonic with its own level so one can be soloed, added or removed; a plucked-string decay; several notes at once (a chord, a drone under a walk); short sequences (a loop, a scale, a move). |
| N9 | **The platform** | 3, 12, 13, 20 | Built on N3: a low note's series as a row of planks; notes stood on it, each lighting its own harmonics on a plank or between two; "find the platform", which draws the lowest series that holds every note sounding (exactly for pure ratios, within a stated tolerance on the frets) and plays its bottom note; presets. One tested function finds the series, and the text's ratios are checked against it. |
| N10 | **Two switches** | 13 | The minor key on screen, on the app's own map, neck and chord row, with the 6 and the 7 each switchable; names the setting, re-counts the chords in the one count, plays. |
| N11 | **Exercise** | all | One small box for every exercise: the task, its level mark, and a button that plays or shows the answer. Ear exercises use N8; Neck ones show a grid or the neck; Map ones open the app in the right state. |

**Sound: the rules every figure keeps.**
- **Started by the reader, always.** A play button or a pluck; nothing sounds when a page opens, a figure scrolls
  into view or a level changes. (Browsers, Safari most strictly, allow sound only after a click; the design
  agrees with them.)
- **Quiet by default, and gentle.** A modest starting volume, a soft start and end to every sound (no clicks),
  a limit on the total level when many harmonics or notes add up, and nothing above the range where a pure tone
  turns piercing: walks and stacks are folded into a comfortable octave.
- **It ends.** Plucks decay; a held tone or drone has a visible stop button, stops when the reader leaves the
  figure, the chapter or the tab, and never runs past about half a minute untouched.
- **One volume and one mute for the whole book,** remembered, in the same place on every page.
- **Never the only carrier.** Whatever is heard is also drawn (the beat as a swell, the drift on a needle), and
  the text does not depend on having heard it: for a silent room, a deaf reader, a lesson on a muted projector.
- **Seen and heard from the same numbers.** The frequencies a figure draws are the ones it plays, from the same
  tested functions; a test compares them, so a figure cannot show a pure 3rd and play a fretted one.
- **Honest about what it is.** The tone is a model of a string (whole-number harmonics, a simple decay), said
  once in Chapter 1. It is there to make an interval's behavior audible, not to imitate a guitar; the reader's
  own guitar does that.
- **Light.** Nothing of the sound is loaded until a figure is first played.

**Sounds worth planning by name** (each one a button in its chapter): harmonics added one by one (1); one
harmonic alone (1); pure against fretted major 3rd (2); the sweep through the octave (2); two plain tones drawn
apart, from swell to roughness to clear (2); a note without its fundamental (3); one low note's harmonics
turning into a chord (3); the triad pure and fretted (3); a chord with its virtual root underneath (3, 13); an
interval with its parent underneath (5); harmonic 7 against the ♭7 fret (5, 20); the sinking loop (6); twelve
5ths and three 3rds missing home (7); twins a comma apart (8); the three endings into a minor home (13); and
from Part II on, play this chord, this move, this scale.

**Reused, already drawn by the app** (needed as figures inside a chapter, for the key on screen, some in steps):
a piece of the map with chosen notes and triangles (from *Key basics*); the *Key basics* build, cut into steps;
the map with scale boundary and function colors; the flat-map-to-circle roll; the move diagram for two chords;
the neck with a box, a chord shape or triads on a string set; a chord grid; the chord-scale strip; the 12-bar
strip with its fits / rubs marks.

**Constraints every component keeps.** Drawn by the app's own code, no images or libraries from elsewhere;
numbers from tested pure functions, the same ones the text is checked against; motion only as the answer to an
action, and it ends (G10); nothing loaded until a chapter is opened (the first-load budget); works in Safari and
Chrome, with keyboard and with touch; controls at the size and contrast the app's rules for small controls set.

---

## 6. Where the brief is adjusted, and why

1. **The string comes before the chord.** The brief's order is harmonics → the chord → the string simulation.
   The outline opens with the string (Chapter 1) and reaches the chord in Chapter 3: the string is the cause and
   the spectrum its read-out, and the moving string is the book's best first impression.
2. **"Intervals that are not among the root's harmonics" becomes four kinds of tie.** Taken literally the phrase
   leads to a false statement, since every fret lies near some high harmonic. The true and more useful picture
   is: the root's children (5th, major 3rd), ties read upside down (4th, ♭6), siblings under a shared parent
   (♭3, 6), and the remote ones (♭2, the tritone). It is also, exactly, the map. (Chapter 5.)
3. **The "inevitable error" has two halves, and neither is a defect.** One is arithmetic (the pure grid never
   closes: Chapter 7). The other is practical and comes first for a guitarist: even inside one key, pure tuning
   needs two versions of one note, and a fret is one wire across six strings (Chapter 6). The book calls 12-TET
   a bargain, and never tells a student their guitar is out of tune.
4. **"One reason" is withdrawn (F31).** The first outline offered the harmonics account as "one reason" among
   several, and as fitting the major chord better than the minor. That hedge was wider than the research
   requires. Fusion, virtual pitch and roughness are established, and the minor chord has its own derived place
   in the account (10 : 12 : 15, on a series that starts outside the chord). The book now states them, each
   named once, and puts its care where care is owed: on the boundaries listed in section 1.
5. **The sample chapter changed** from *Reading the map* to Chapter 1, and Chapter 1 is to be re-laid (section
   4).
6. **Scope before the review.** Twenty-two chapters at the quality the brief asks for is more than should be
   rushed. Proposed: Part I and Chapters 9 and 10 (ten chapters, all eight of Part I's new figures) before the
   reviewer's link; then 11, 12 and 13, which close Part II with the minor key; the other nine after, each
   hidden until done. Two are marked "can come later" outright (19 and 22), with the players' chapter.
7. **Sound in the book meets decision 11** (no sound in this release, and the reviewer told so). Now that the
   book has sound, the reviewer's note should say that the book's figures sound and the app's own chords, moves
   and neck do not yet; a guitarist who has just heard a chord in Chapter 9 will click one on the map and expect
   the same. It is also a reason to give the book's play buttons the tuning of the frets from Part II on: that
   is the sound the app itself will make when it gets one.
8. **Recorded spectrograms meet the rule that figures are drawn by the app's own code** (F30, point 1). One
   plate, clearly a recording, is an honest exception worth making; more than that works against the rule and
   against examples in the key on screen.
9. **History and hearing research need their own check.** The names and dates in this outline (Mersenne,
   Sauveur, Helmholtz, Plomp and Levelt, Galilei, Zhu Zaiyu, Stevin, Benedetti, Euler, Rameau, Rousseau; and
   Seebeck, Schouten, Stumpf, Terhardt, Parncutt, Bregman, Moore) are the standard attributions as I know them;
   each is verified against a source before its chapter is written, and dropped if it cannot be. The same goes
   for every measured figure (the width of the critical band, the tolerance for a mistuned harmonic, where
   blues players pitch the 7th): the ideas are established, the numbers are printed only once checked.
10. **Zahid's own account (F31) is kept, and made exact in three places.** (a) "F, C and G, plus the 5th
    harmonic of each" counts six notes; the seventh, D, is G's harmonic 3 (Chapter 9). (b) The series of
    A C E is F's, by arithmetic; but what listeners take as the chord's root is still mostly A, held less
    surely than a major chord's (Chapter 3). So the book says "less firmly one note", and keeps "F after Am
    settles" as a fact about fusion, not about arrival (Chapter 13). (c) B D F is harmonics 5, 6 and 7 of G
    with its F at harmonic 7, which lies 27.3¢ under the key's own F and 31.2¢ under the fret (Chapters 10 and
    12). None of these changes the stance; each keeps it true.
11. **"Virtual root" is the book's short form.** The standard terms are *virtual pitch* and *root*; the book
    gives them first and says once that "virtual root" is its own short way of saying "the root, heard as a
    virtual pitch".
12. **Dorian sits in the minor chapter** as the fourth setting of its two switches, because that is where a
    guitarist meets it and where it explains itself. Textbooks file it as a mode, not as a form of the minor
    key, and the chapter says so.
13. **Numerals enter the story in Chapter 9** (I, IV, V) and Chapter 10 (ii, iii, vi, vii°), in one plain
    sentence each, because the map shows them as marks at every level (decision 26) and Parts III to V cannot be
    told without them. Decision 25 keeps numerals out of the Key view's panel at Beginner; it is not changed,
    but the book is where a Beginner learns to read those marks. (For Zahid: section 7.)

---

## 7. For Zahid to decide

1. **Chapter 12, four-note chords.** Proposed, not yet agreed. Recommended: yes. Chapter 13's payoff is a
   four-note chord, and five later chapters work in 7th chords.
2. **Should the app's own text follow the book's stance?** Decisions 5 and 18 word the harmonics account in the
   Blues view and its articles as "One explanation", hedged. The book now says it with confidence and with its
   boundary (section 1). Recommended: yes, as its own task, since it changes an agreed decision; the wording
   would be the three kinds in one line each. Until then the two differ, and Chapter 20 notes it.
3. **The math as a strand with its own switch,** off until asked for at every level. The first outline opened
   it by default at Advanced. Recommended as written in section 1: a level is about musical vocabulary, and the
   wish for a derivation does not follow it.
4. **Numerals in the book's story from Chapter 9** (section 6, point 13). Recommended: yes.
5. **What goes out before the reviewer's link.** Recommended: Part I with Chapters 9 and 10, then 11 to 13. The
   other choice is to bring Chapter 13 forward, since the minor key was asked for by name; it would have to
   bring 11 and 12 with it.
6. **The go-ahead to re-lay Chapter 1** (section 4). It moves text and adds the frame; the text snapshot changes
   by those moves and by nothing else.
7. **The plain labels for the three kinds** in each chapter's summary: *Worked out · Hearing research ·
   Practice*. Any other three words will do, as long as they are the same three everywhere.
