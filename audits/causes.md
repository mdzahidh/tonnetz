# Why the serious faults happened

Asked by Zahid, 2026-12-31 (F316): as serious faults are fixed one at a time, understand why each was there, and whether
something is wrong at a deeper level. Read for this: the 94 High findings closed since 2026-12-13
([FINDINGS.md](FINDINGS.md)) and the faults he found himself since the Composer came (D3).

**The answer.** Yes: five causes (a sixth, *by the letter*, was found with F335) stand behind nearly all of them. Three were in how the app was built, two in how it was
checked. Each has a name here, and a High finding, or a serious fault he finds, is now closed with its cause
([AUDIT.md](../AUDIT.md) §2).

| Cause | What it looked like | What closes it |
|---|---|---|
| **two owners** | The same thing decided in two places. Most of the 13 High findings of spelling: one pitch named by the map, by the panel and by the key, each by its own rule (E on F♭ A♭ C♭; a blues in D♯ for E♭). Also a chord that sounded one way in the Composer and was drawn another on the neck (V2C4), and views out of step (F318) | One owner for each thing, and one way down: the map names, the instrument holds, the Composer puts in time (ARCH D6, D8; UXC-9). `tests/layers.test.ts` keeps the modules to it, and every scenario compares the map, the neck, the panel and the song after each step |
| **said of the family** | A sentence true of one chord, shown for all of its kind: a triad's line over its 7th chord, where it is false (PRAC1, K28); "two notes stay" where one does (R7D1). The largest group: 36 High findings of theory and of what is said | What is said of a chord is worked out from its own notes, and the panel sweep reads every line in all 24 keys at three levels |
| **by the letter** | A fact decided by how a note is written, so that the same music was told differently in another key: real moves missing in D♭ major, D♯ minor and G♯ minor, a mode's own note called outside (V2T20, V2T21) | Facts count half steps from home and never see a letter; spelling comes after, for the eye only (ARCH D9). `tests/truthFacts.test.ts` compares every list across all keys |
| **from memory** | A fact or a number written and not derived, or a fact about the world not looked up: 26 High findings in the articles, the book and the ⓘ marks, and two about songs (V2M1, V2M2) | A number in an article has a test that computes it; a fact about a record or a player has a source, looked up. What can be neither is not said |
| **checked against itself** | Our own files read back by our own reader, our own sound compared with our own plan: both halves share the mistake. A chord with no shape left a saved file as a rest (V2C1); strokes of a real file were lost (F285) | The other half comes from elsewhere: another program's reader, the sound as it is rendered, a file another program wrote |
| **checked on what we thought of** | Each feature was tried in the cases it was made for. What a musician does next was not: an odd chord, a long song, a file with two guitars, sound that the browser took away (F275, F285, F299, F309) | The review as a working musician, with whole songs and real tasks, before each release and not only after a feature |

**The same question, a day later** (Zahid, F332: every thorough look finds serious faults, so something in the architecture is not yet solid). Measured
on the seven High findings of [review-v02-truth.md](review-v02-truth.md): five were two weeks old, older than v0.1, and two came with a new feature. So two things:

1. **Mostly not drift, but chords nobody had looked at.** Each look went somewhere new and found what had always been there. A list of
   chords to check is a guess at where faults are; the whole space is small enough to walk. `tests/truth.test.ts` now walks it, every chord type on every root,
   inverted, in every key and mode, and reckons each claim a second time by arithmetic of its own. Its first run found faults the
   review had not.
2. **The architecture's own part.** Naming has one owner (D8), and its faults have nearly stopped. What is *said* of a chord, its job, its cadence, its
   scale, its way home, is still decided in several places (`chordRead`, `transitions`, `resolutions`, `chordScale`, `progressions`), by tables
   written for a kind of chord. That is where the seven stood. The cure is the same as for names, one owner: ARCH D9, built the same day (F335).

**What is still open.** The first cause can come back wherever a new view is added, so a second instrument (D14) takes the
guitar's place in the same row and gets no naming of its own. The last one has no automatic check: it needs someone who
plays, and it is the one by which Zahid has found most of what the checks did not.
