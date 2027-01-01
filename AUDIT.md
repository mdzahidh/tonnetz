# Audit policy and log

How Tonnetz is audited: for wrong statements, for shapes no hand can play, for anything that fails a student
or a working musician, and for gaps between what is built and the goals. Any AI or person working on the code
follows it. [CLAUDE.md](CLAUDE.md) points here.

The thing an audit must never let through is **a wrong statement shown to a user**. The app is used to teach
and by professionals, so correctness comes before everything else ([GOALS.md](docs/GOALS.md), G1).

## 1. Two kinds of audit

| | What it looks for | How | Where it is written |
|---|---|---|---|
| **Automated** (`bin/audit`) | A locked file changed; the locked numbers off golden; a failing type check or test; a malformed article or a dead link; theory kept outside the models (SAY-12); text the app must never show (the book as a source, a developer path); British spelling; any network use; a problem in the map from goals to tests; a built Must requirement with no automated test; an open High finding; a first load over its size budget; a ui-check scenario (a feature walked, or a speed and weight budget measured) that fails in a browser with no finding to explain it | The checks in [tools/process/audit.mjs](tools/process/audit.mjs); [audit.json](audit.json) says what they look at (the word lists, the sizes, the swept keys) | `.audit/audit.json`; the dashboard's **Audit** section |
| **Review** (a musician and teacher reads and plays the app) | What a script cannot judge: whether each statement holds against standard theory and playing practice, whether each shape is what a guitarist would play, whether each level gets what it needs and nothing that confuses it, whether the text is honest about convention and about the app's own model, whether built features still serve their goals | The role in CLAUDE.md, with the standard in its *What counts as correct*: every claim checked by derivation, in every key and at every level, in the running app. Then the goal audit ([GOALS.md §7](docs/GOALS.md)) | A dated report in [audits/](audits/); each finding in the register, [audits/FINDINGS.md](audits/FINDINGS.md); one line in §4 below |

The two feed each other. A review finding that a script could have caught becomes an automated check or a
ui-check scenario with its fix, so the same mistake cannot return unseen.

## 2. Severity, and what happens next

- **High:** a wrong statement shown to a user (a name, numeral, function, cadence, spelling, interval, number
  or historical fact); a shape or fingering no hand can play, or a standard one refused; a feature broken in
  some key or at some level; something that stops a first-time user; a locked file or number changed; a build
  that fails. **Fixed before any other work, even if its area is slated for a later milestone.** The fix
  ships with a test that would have caught it, moves the finding to Closed in the register, and adds a line
  in §4. **It is closed with its cause** (Zahid, 2026-12-31, F316), and so is a serious fault he finds: why it was
  there, as one of the causes in [audits/causes.md](audits/causes.md) or a new one added to them (`Cause: two owners` in
  the finding's status), with a look for more of the same. The cause is what gets fixed, not only the case.
  `bin/deploy` refuses to deploy while one is open.
- **Medium:** misleading, nonstandard or at the wrong level; teaches a habit a teacher would correct; the
  app's own model passed off as theory; a failing test; a built Must requirement with no automated test; a
  problem in the map. Fixed in the current milestone, or put on the [roadmap](ROADMAP.md) with its step.
- **Low:** wording, style, cosmetics, and things worth knowing. Reviewed, no deadline.

Rules that go with them:
- **A finding needs evidence:** seen in the running app, run through the app's own functions, or derived from
  the code, and the report says which. A statement is judged against standard theory by derivation, never
  against the book or the app's earlier text.
- **A fix that needs a decision only Zahid can make** (a teaching judgment, a locked item, a convention to
  choose) waits as `decision N` in the register. It still counts as open.
- **A false alarm is fixed in the check itself**, with a test showing the sound form stays quiet. A check is
  never silenced by deleting it.
- **A ui-check scenario that fails because of an open finding** names that finding and is reported as *known*.
  When the finding is fixed the scenario must pass; a known scenario that passes while its finding is still
  open is reported too.

## 3. When it runs

- **Every development session, at the start:** `bin/audit --quick`, and a look at the feedback inbox. Any new
  High finding is dealt with before anything else.
- **After a change to what the app says** (`src/view/` text, `src/kb/`, the theory modules): the unit tests it
  touches, and the review standard applied to the changed text itself before it is called done.
- **After a change to `src/core/`:** `npm run check` (golden, 100 %) and `npm run check:story`.
- **Every deploy:** `bin/deploy` runs the tests, the full ui-check and the audit; a High finding stops it.
- **Every night that something changed** (`bin/nightly`): the full audit, every test, the full ui-check in
  both browsers, the dashboard.
- **After feedback has been taken in:** the feedback review (CLAUDE.md, *Feedback*): does what was asked and
  built still fit the goals and requirements, or does it show a goal or requirement we lack?
- **At each milestone, and at least monthly while work goes on:** the review audit of §1 over everything
  changed since the last one, then the goal audit. The result goes in `audits/` and in §4.
- **The G12 audit (asked for by Zahid, 2026-12-23; first run 2026-12-26, `audits/musician-decides.md`):** the whole app once against *the musician decides*
  (GOALS, *Principles that follow from G12*): every default, order and suggestion, and anything that changes without
  the user. Its findings go in the register under USER-1 to USER-3; after that, part of every review audit.

## 4. Audit log

Newest first. One line per audit or High finding: date, what ran, result.

| Date | Audit | Result |
|---|---|---|
| 2026-12-31 | Before v0.2, the book, the articles and the blues (F337, F339): two fresh readings by Fable 5.2, every finding derived again, and the blues worked out a second time in all 12 keys ([audits/review-v02-book.md](audits/review-v02-book.md)) | 1 High, 11 Medium, 8 Low, all fixed the same day. The blues' theory moved into the shared models; its panels' words are now held by a snapshot |
| 2026-12-31 | Before v0.2, one owner for what is said of a chord (F335): every list compared in all keys, every readable sentence checked a second time, and Fable 5.2 on the design ([audits/review-v02-facts.md](audits/review-v02-facts.md)) | 1 High, 7 Medium, 4 Low, all fixed the same day. The cause was one: facts decided by letters. The lists that differed between keys went from 1,551 of 5,184 to none. |
| 2026-12-31 | Before v0.2, is what is said true, and every name the same in every view (F332): a fresh reader, and a sweep of every chord in every key and mode ([audits/review-v02-truth.md](audits/review-v02-truth.md)) | 7 High, 6 Medium, 10 Low. All High and Medium fixed the same day, held by the truth sweep and by a check of every note's name after every press; five Low open. |
| 2026-12-31 | Before v0.2, the Composer in real use with the map and the neck: Fable 5.2 as a working musician, 19 charts and ten kinds of work in both browsers ([audits/review-v02-composer.md](audits/review-v02-composer.md)) | 4 High, 8 Medium, 8 Low; 17 things missing, ranked. The 4 High, 6 Medium and 1 Low fixed the same day (F312), each with a test; the rest in the register. |
| 2026-12-30 | Before v0.2, everything since 2026-12-24: two independent passes by Fable 5.2, the music ([audits/review-v02-music.md](audits/review-v02-music.md)) and the workings ([audits/review-v02-workings.md](audits/review-v02-workings.md)) | 4 High (two song facts, a spelling in the jazz blues, a chord’s name in one article), 9 Medium, 15 Low. All High and Medium fixed the same day with tests, and most Low; V2M11, V2M12 and V2M13 are open; V2W14 is a note. |
| 2026-12-15 | RR7.1, fresh review, third round: eight independent passes ([audits/review-rr7r3-a.md](audits/review-rr7r3-a.md) to `-h`): the whole book (22 chapters, two breakouts, the tour, the symbols) and the app's panels in 24 keys at three levels | 7 High (RR3A1, RR3B1, RR3C2, RR3D1, RR3E1, RR3F1, RR3G1: each a wrong sentence or label in the book, none in the app's panels), about 45 Medium, about 110 Low. All High and Medium fixed the same day, each High with a test that fails without its fix; the register's Closed rows name the commits. Left, Low: RR3F8 and RR3F16 (two sus-dominant grips the app does not offer; Dm/G read from D), RR3H4, H5, H9, H14, H15, H17, H18, RR3B23, RR3C20 (lookup entries). |
| 2026-12-13 | Process set up (feedback F1); first automated audit and first full ui-check (24 keys, WebKit and Chromium) | 29 High, all review findings in the register (26 from the second review, 3 new: K38, K39, K40, found while probing typed chords for the goal "exploration without nonsense"). Automated checks themselves: 0 High; Medium: the book cited in three articles and a developer path in one, 10 built Must requirements with no automated test. ui-check: 13 scenarios pass in both browsers, 9 fail on findings already registered, none unexplained. |
| 2026-12-13 | Second review audit ([audits/AUDIT-2026-12-13b.md](audits/AUDIT-2026-12-13b.md)): every key at every level, the live UI, every tooltip and ⓘ, every shape in every box, the knowledge base | 26 High. The first audit's code fixes hold; most of its knowledge-base items were still in the text. Fix plan in its section 1. |
| 2026-12-13 | First review audit ([audits/AUDIT-2026-12-13.md](audits/AUDIT-2026-12-13.md)) | Its Key view, note panel and Blues fixes were made the same day and re-tested by the second. |
