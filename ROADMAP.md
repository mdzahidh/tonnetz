# Roadmap

## Now: a place to compose, on one map (feedback F87–F100, agreed with Zahid 2026-12-22)

**Why.** The app hid moves musicians use, counted the map and the neck from different homes, and had nowhere to put
chords in a row. The foundation that answers this is written first: [GOALS](docs/GOALS.md) (*The foundation*, G11),
[ARCH](docs/ARCH.md) D4 to D6, and the requirements named below. Each milestone can be used and judged by itself, leaves
the app coherent. Nothing is deployed until all of them are built (Zahid, 2026-12-22).
**All built 2026-12-23;** they wait for Zahid's look.

**Next, from his first look (feedback F116 to F138, 2026-12-23):**

| | Milestone | What you can do then | State |
|---|---|---|---|
| D1 | **Find your way** | The panel in tabs (Chord/Note, Key, Book), Change key near the top, clear headings, lists in a musician's order, clearer map buttons, two ways to center the view | built 2026-12-23 |
| D2 | **Any chord, any move** | Build a chord by clicking its notes, choose its bass, see the move between any two chords, add anything from the chord's view to the progression | built 2026-12-23 |
| D3 | **The Composer** | Over the neck, in the Key and Blues views: bars, meter, tempo, full editing and playback, a guitar's sound, the bass line; a mock-up first | built 2026-12-23; three guitars to choose from; strumming (F212) 2026-12-26 |
| D4 | **Shapes along the neck** | The shapes there are for the next chord, to filter and choose from; discussed first | |
| D5 | **In from and out to other software** | Open a Guitar Pro or MusicXML file for its chords and its strumming; save a song as a Guitar Pro, MusicXML or MIDI file | built 2026-12-28; strumming 2026-12-30 |
| D6 | **Paste chords** | Paste a page of chords over lyrics, or a ChordPro song, into the Composer: its chords and sections, never its lyrics | |
| D8 | **Words and sections** | Write a line of lyrics over the chords; mark a verse, a chorus, a bridge | |
| D9 | **Pivot chords** | Where a song changes key, the chord that opens the door is shown, with its job in both keys | |
| D10 | **Your own AI** | Connect the AI you use: it sees the song and the map, answers with them (a chord lit, a move played, a page of the book), and proposes; you decide. Off until connected (`docs/GOALS.md`, *Ahead*) | to be designed with Zahid first |
| D11 | **Several tracks** | Open a file with all its tracks, one under another in the same bars: hear them together, turn any one down, off or up alone, and choose the one the map and the neck follow. Until then a file opens one track at a time, the user's choice | v0.3, agreed 2026-12-30 |
| D12 | **Open strings up the neck** | The best shapes that let open strings ring among notes up the neck, offered beside the usual ones from Intermediate: a short list, not all that is possible, played through by Zahid first. In v0.2 one is offered only where a box holds no other shape of the chord | v0.3, agreed 2026-12-31 |
| D13 | **A left-handed neck** | One switch mirrors every neck and every chord shape: the dock, the shapes of the Composer and the printed page, the grip put on by hand, and the book's figures and its words for left and right. Not one of them without the others (`audits/adoption-v02.md`, blocker 7) | v0.3, agreed 2026-12-31; beside D4, which redraws the neck |
| D14 | **A keyboard** | A second instrument beside the neck, for those who do not play guitar: the chord and the scale on keys, in voicings a keyboard player uses, with a piano's sound inside the size budget (`audits/adoption-v02.md`, blocker 5) | v0.3, agreed 2026-12-31; to be designed with Zahid first |
| D15 | **Where the app and its songs live** | A decision first, then its work: in the browser only, or also installed as an app of its own; songs kept on the user's device, or also on a server. Weighed by what each gives a user (songs that are never cleared, on every device, without a connection) and what it costs them and us (an account, private data to guard, upkeep). It reopens D1 in `docs/ARCH.md` | v0.3, asked for 2026-12-31; to be decided with Zahid first |
| D16 | **A lesson at a distance** | A teacher and a student on the same song from two places: what one chooses, changes or plays is seen by the other at once, each hearing it from their own computer, and they talk over the call they already have. With no server of ours that keeps or sees a song: it is small (256 chords with their shapes are about 3.5 KB) and goes straight from one to the other. To settle first: how the two find each other, what is done on a network that lets no two browsers meet, who leads, and what each keeps afterwards | v0.3, asked for 2026-12-31; designed with Zahid first, together with D15 |
| D17 | **Notes one at a time** | Two things, each with its own way in. **A picking pattern:** a chord's shape played string by string, arpeggios and fingerpicking, chosen or made as a strum is; with it, a chord’s **triads** from the neck into the song (taken out of v0.2 on 2027-01-01: they need the picking pattern to make sense there). **A line:** a melody, a riff or a lead over the chords, each note put in by a click on the neck or the map, with its place on the strings and its length; while it sounds the map, the neck and the panel say what the note is in its chord and in the key. A file's plucked parts come in the same way. It stays a place to see how notes and chords belong together, not a tab editor | v0.3, asked for 2026-12-31; to be designed with Zahid first, with a mock-up |
| D18 | **A lesson in a file** | What a teacher hands a student: the song, its loop and its tempo, and the teacher's words at the bars they are about, in one file or link, sent any way at all. The student opens it, plays with it, and sends it back. No account, no server, nothing to set up | v0.3, asked for 2026-12-31; words and sections (D8) are its first half |
| D7 | **A passage in another key** | A passage of a song can have a home of its own, chosen by the user or offered from a file's chords, and is numbered and explained from it, on the map too. A strummed shape with no name, opened from a file, keeps its shape and its sound instead of a rest | built 2026-12-30 |

D1 to D3, D5 and D7 are v0.2, with the Blues view's own way to pick, build and compare chords, and chords that come in half a
beat early: finished on the branch `next`. v0.2 is the next public release, on Zahid's word (2026-12-27); the published
version is tagged v0.1. v0.2 also has chords typed in a row, a
capo, a page to print and songs kept by name (Zahid, 2026-12-31). v0.2 is not released before what is said of a chord has one owner ([ARCH](docs/ARCH.md) D9; Zahid, 2026-12-31). v0.3 is, in this order (Zahid, 2026-12-31): D6, pasting chords, then D8 and D9, then D4, then notes one at a time (D17), a file's plucked parts and leads among them,
and with them D11, since most second tracks are a lead or a bass, which are plucked; and D10, its place in the order to be settled when it is designed. D12 stands on its own and can come at any point among them. D13 goes with D4; D14 waits for its design. D15 is a decision to take early, before more is built on where songs are kept, and D16 with it. (Zahid, 2026-12-31: no server, neither for a teacher or a student to set up nor for us to keep, so D15 is now only whether the app is also installed. D17 and D18 make v0.3 a teacher's release; an order that puts them first is proposed, not yet agreed.)

| | Milestone | What you can do then | How you judge it | Requirements |
|---|---|---|---|---|
| C0 | **Nothing false** | Trust today's lists: no sentence false of its chord, and no dominant hidden (G7 → C in A minor) | Pick C in A minor; F7, C7 and Dm7 in their keys | THEORY-3, THEORY-10, SAY-3 |
| C1 | **One map** | Use the whole torus as the map, in the Key and Blues views, with the home named on it; anything lit outside the key has its number, numeral and word | Pick any chord anywhere, drag any way: you always know the key, the note and why the chord is there | MAP-18, MAP-19, MAP-20, THEORY-15 |
| C2 | **The chord's view** | See a chord in the key and on its own; play its progressions; see its scale pointed out on the neck | Your own progressions are there, both ways, at each level | COMP-1, COMP-2, PANEL-5, THEORY-10 to 14 |
| C3 | **A mode as home** | Choose G Mixolydian: map, neck, numerals and progressions all count from G; the key's button brings C back | No two numbers for one note anywhere; the chord and the move stay | THEORY-16, MAP-19 |
| C4 | **The key's view** | With nothing picked, see what a key holds, play its progressions, and go to another key and back | Any two keys give a route you would play | PANEL-6, COMP-3 |
| C5 | **The row** | Build a progression, hear it, loop it, move it to another key, keep it | Write eight bars without leaving the app | DO-6, COMP-4 |
| C6 | **The book catches up** | Read what a cadence, a progression and a move are; the tritone, a chapter of its own (F106); upper triads; the torus in 3-D; changing key | Each level reads as one story | KB, DEEP |

**What must come before what**
- C0 first: a false statement is fixed before other work (CLAUDE.md, *Audits*).
- The title (C1) before modes (C3): a home that moves must be named.
- The library (C2) before modes, the key's view and the row: each reads it. It carries modes from the start.
- Sound comes with C2, not later: a progression, and a mode's home above all, is judged by playing it.
- Modes (C3) before the key's view (C4), so that the key's view is built once.

**Tasks inside each**
- **C0:** the false sentences on 7th chords; the hidden dominants; F7, C7 and A7's missing neighbors; a test for each.
- **C1:** the torus as the default, the old window removed; fewer marks at rest; the Blues view and the circle of fifths
  on it; names readable at 1440 px; the title; numbers, numerals and words outside the key; the note with two names (F91,
  agreed).
- **C2:** a smooth drag of the map, with a glide after it, measured first (F110);
  the library; the stock-progression test, kept apart from it; the key-free moves; the two halves; the marks and
  styles; play; the chord's scale outlined on the neck; the upper triads taken out.
- **C3:** one home for all views; A minor and A Aeolian made one; the modes' chords and progressions; the title for a mode.
- **C4:** chords by role; progressions; ways to end a phrase; chords from outside; Change key.
- **C5:** the row; what comes next; drop in, loop, transpose, keep (in the address, with no server: ARCH D1).
- **C6:** Chapter 11's passage on cadences (F94) ships with C2, whose words it explains; the rest here.

**Each milestone ends** with the full checks in both browsers, a musician's read of what changed at every level (Fable, not
the author), and a build for Zahid to try.

**Not in this plan:** a song generator, editing a strum or a tab, automatic reharmonizing, notation, phones.

## The reviewer release

**The aim** (feedback F7, 2026-12-13): a version Zahid sends, as a link, to a highly professional guitarist
for early review. It carries no known technical mistake and nothing misleading, it says less wherever it is
not sure, and it looks made for people who love music. Goals G1 and G3 first, then G2, G6 and G7.

No audit can promise that nothing is wrong: finding what we cannot see is what the reviewer is for. What this
release promises is that everything we know to be wrong is fixed and held by a test, that unfinished parts are
hidden, not shown rough, and that a fresh, independent review found nothing more.

| | Milestone | What a user gets | Closes | Tasks |
|---|---|---|---|---|
| RR0 | Ground | (Zahid) the 15 decisions agreed (done 2026-12-13); the process committed | | 2 |
| RR1 | **True statements** | Every sentence in the panels, the ⓘ popups, the tips and the 57 articles holds; drafts and the book's citations are gone; the articles' numbers are checked by code; the app is named Tonnetz | 14 High, 15 Medium, 4 Low | 11 |
| RR2 | **No nonsense, and one rule** | Whatever is typed, the app claims only what it can derive; a minor key's dominants, a note's name and number, and chord spelling follow one rule on the map, in the panel and on the neck | 6 High, 13 Medium | 12 |
| RR3 | **True on the neck** | Every shape is one a hand holds and a player would choose; shapes and boxes are named as guitarists name them; the blues' scales are the blues' | 4 High, 8 Medium, 2 Low | 7 |
| RR4 | **Honest labels** | The app's own measure is called its own; the harmonic-series account of the blues is one explanation; coined terms give way to standard ones | 2 High, 8 Medium | 4 |
| RR5 | **Each level clean** | Beginner reads in plain words that are still true, on the map, in the panel, the Blues view, the popups and the tips | 6 Medium | 4 |
| RR6 | **The first minute, and the look** | The map opens readable with a first step in view; a phone shows what was tapped; one design language, chosen by Zahid from three studies | 3 High | 5 |
| RR7 | **The gate** | A fresh review audit that finds nothing; every check green; Zahid's own look in Safari and on a phone; a one-page note for the reviewer; deploy on his word | | 5 |

- **The tasks,** each with its outcome, its test and the model tier it needs, and **the decisions** they wait
  on, are in [docs/TASKS.md](docs/TASKS.md). `bash bin/release-check` prints how far the release is.
- **Order.** RR1 to RR5 in order; they can run at night from the queue (`docs/NIGHT_QUEUE.md`). RR6 is done
  with Zahid by day and can start at once, alongside.
- **The gate** (decision 15): zero High findings open; zero Medium findings open against a correctness
  requirement; every task done; the fresh review; Zahid's look. `bin/deploy` refuses while a High is open.
- **Left out on purpose** (decision 11), and told to the reviewer: sound, building a progression, a share
  link, a compact Advanced view, a full phone layout. They are the milestone after the review, shaped by
  what he says.

## Done: a learning level for the chord panel (2026-12-12)

A global Beginner / Intermediate / Advanced switch in the top bar (default Intermediate). For now it shapes only the
chord panel (`src/view/chordPanel.ts`). Each level is a superset of the one below; the sections never move:
what it is, its job in the key, where it goes, what leads here, smoothest moves, stands in for, color it, keys.
Beginner uses plain names with the Roman numeral in grey.

## Later: the ring view (shared notes)

Discussed with Zahid on 2026-12-12. Around any triad, the 23 others fall in three rings by shared notes: 3 share an
edge (2 notes: P, R, L), 9 a corner (1 note: the fifths F G Fm Gm, the chromatic mediants E A A♭ E♭, the slide
C♯m), and 11 share none (among them IV → V, the deceptive V → vi, the tritone sub, the backdoor ♭VII → I, the
hexatonic pole). Function and shared notes are different axes: V → I keeps one note, IV → V none.

- **Map:** when a chord is selected, tint its 3 edge and 9 corner neighbors (two strengths); the rest stays plain.
- **Panel:** each move row carries a small "2 / 1 / 0 shared" mark, so the rings can be read beside function.
- **Teaching:** a KB article on the rings, with the counting (3 notes × 6 triads, less overlaps = 12), and why a
  7th can move a pair inward (ii → V shares one note, ii7 → V7 two).

## Later: moves to review

Not in the app yet; to review with Zahid before adding (2026-12-12):

- **Italian and French sixths → V:** the German sixth's close variants (in C: A♭–C–F♯ and A♭–C–D–F♯).
- **Double plagal ♭VII → IV → I:** the rock cadence of two plagal steps (in C: B♭ → F → C).
- **Cadential 6/4:** I in second inversion over the bass's 5, resolving to V. Needs inversions, which the app does
  not model yet.

## Done: the level across the app (2026-12-13)

Decided with Zahid on 2026-12-12 (function coloring as Beginner's default: his OK; faded repeats as ghosts: OK; order
map, neck, note panel, Blues). A level hides controls; it never changes what the others are set to.

- **Map:** color by function (a fourth Color option, Beginner's default). Beginner: no VL/TD, faded repeats as blank
  ghosts, one name per note, no fret counts on a move's arrows, no half-step badges, a shorter legend, how-to tips and
  first articles only, the key's chords offered in the Chord box. Advanced: rare half-step badges, a note's pure
  ratio and cents on hover, the move's VL in its card.
- **Neck:** Beginner: the key's notes, names only, the chord's shape and fingers. Advanced: inversions named, avoid
  notes ringed (Key view only).
- **Note panel:** the home key first. Beginner: "the 4th note of A minor" and the key's chords that hold it.
  Advanced: its pure pitch where the notes do not already give it.
- **Blues:** Beginner: the minor pentatonic, three moves each way, ✓ / X, the top bends. Advanced: harmonic numbers,
  substitutes.
- A first visit's hint by the switch: "New to theory? Try Beginner."

## Later: levels, still to do

(Decided 2026-12-13: the Beginner neck keeps all five boxes.)

- **Neck, Advanced:** modes of melodic and harmonic minor; voicing names (drop 2, drop 3).
- **Knowledge base:** by level, when Zahid wants it.
- Check every level in Safari.

## Done: a full audit by the musician and teacher (2026-12-13)

First pass done 2026-12-13: the findings are in `audits/AUDIT-2026-12-13.md`, to fix together with Zahid.
Second pass, the same day, after those fixes: `audits/AUDIT-2026-12-13b.md` (every key and level, the live UI, every tooltip
and ⓘ, every chord shape), with a fix plan in priority order and the decisions it needs.

Since 2026-12-13 (feedback F3) the work runs under a written process: the goals are `docs/GOALS.md`, every open
finding is a row in `audits/FINDINGS.md` naming the requirement it breaks, and the fix plan below is worked
through it (CLAUDE.md, *Modes of development*, *Audits*, *Feedback*). Each fix closes its finding and adds
the test that would have caught it. The gaps the goals show (sound, building a progression, a compact
Advanced view, phone and tablet layouts, layered articles) are listed in `docs/GOALS.md` §7b.

A thorough pass over the whole app and the knowledge base, as a musician, guitarist and teacher at every level.
Prompted by the fixes of 2026-12-13 (cadence names read with the wrong home, V7 of a diminished chord, a fourth
"subtonic" function), which had shipped unnoticed. Findings are listed first and agreed with Zahid before fixing.

- **Theory:** every name, numeral, function, cadence and move term in the panels and tables (`transitions.ts`,
  `resolutions.ts`, `notes.ts`, `chordText.ts`, `chordScale.ts`, the blues tables), checked in major and minor
  keys, on every key chord and the common outside ones; spelling (enharmonics, double accidentals).
- **Guitar:** chord shapes, fingerings, the CAGED boxes and their numbering, triads and inversions, avoid notes,
  bends, the blues neck; are they how players actually play and teach them?
- **Teaching, by level:** what each of Beginner, Intermediate and Advanced sees; whether each level is a true
  superset, whether Beginner wording is plain and still right, and what is missing or would only confuse.
- **Knowledge base:** every article in `src/kb/` for correctness, standard terms, level, and
  consistency with what the app shows; dead or missing links.
- **Consistency:** one convention everywhere (numerals, "V7 of V" vs "V7/V", colors, edge code, the 1 ♭3 4 5 ♭7
  degree numbering), and the same thing named the same way in the map, panels, neck and KB.
- **Method:** sweep the app in the browser per key and level (as the checks this session did), read every table
  and article, and record each finding with the evidence and the proposed fix. Issues in `reference/key-story/` are fixed
  in the app (CLAUDE.md, "reference/ is read-only"). The book is no longer a reference (CLAUDE.md, "What counts as correct"): a claim the app
  took from it is checked against standard theory like any other, and reported as an app finding.

