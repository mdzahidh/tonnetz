# Adoption before v0.2: what stops each kind of user from coming back every week

2026-12-31, at `d33d56a`. The question (Zahid): is there a missing feature that stops a particular type of user
from adopting the app as a serious regular tool? Not a wish list and not a bug hunt. Typing chords in a row, a
capo and a printable chart are counted as there (being built for v0.2); D4 to D12 are counted as planned.

A **blocker** means they try it, like it, and still do not come back. An **annoyance** means they grumble and stay.

## The answer in five lines

1. **Can adopt it now:** the intermediate guitarist stuck on shapes; the blues and rock lead player; the guitar
   teacher inside the lesson room; the reader who comes for the maths (as a book, which is not a weekly thing).
2. **One thing away:** the songwriter (songs kept by name: the app holds one song); the jazz player (shapes along
   the neck, D4); the teacher's homework and the beginner (a phone that can open a linked song); the left-handed
   player (a mirrored neck); the low-vision user (browser zoom is met with "needs a bigger screen").
3. **Cannot, and one larger thing would change it:** the pianist, the songwriter at a piano, the arranger at a
   desk and the producer all lack the same thing, a keyboard to see and hear a chord on.
4. **Honestly not for them:** the band leader's stage charts and set lists; the classical theory classroom
   (staff, four parts, III where the app writes ♭III); a plug-in inside a DAW; bass, ukulele and other tunings.
5. **The blocker shared by most:** the Composer keeps one song, with no name. Everyone who composes has several.

## The table

| User | Weekly as it stands | The blocker (one, at most two) | Uses today | GOALS | Size | When |
|---|---|---|---|---|---|---|
| 1 Songwriter, guitar and voice | nearly | **Songs kept by name.** Then words over the chords (D8) | Voice memos, a notes app, paper, chord sites (judgment) | Fits G11. "Stored user data" is out *for now*: this needs the browser's storage only, no account | Small to medium | A title before v0.2 (the printed chart needs one); the shelf first in v0.3 |
| 2 Composer or arranger at a desk | no | Harmony shown only as guitar shapes: no keyboard, no line above the chords | Dorico, Sibelius, MuseScore, a DAW, a piano (judgment) | A keyboard fits ("others may follow"); a melody staff leans toward "not a score editor" | Medium (keyboard) | Later. Until then: a place to look something up when stuck, not a weekly tool |
| 3 Guitar teacher, 20 students | yes in the room; no for homework | **The student's phone gets "needs a bigger screen"** | Guitar Pro, Soundslice (lessons assigned to students [5]), handwritten charts | Fits G2 and G6 (phone second) | Medium for a read-and-play page; large for the whole app | v0.3 |
| 4 Classroom or college theory teacher | no (classical); a few lectures a term (pop, jazz) | No staff or keyboard; the count is the jazz one (♭III), by decision 26 | The board, a piano, notation software (judgment) | The count is settled; a staff is against "not a score editor" | Large | Never for the classical course: say so. A keyboard later helps the other |
| 5 Beginner, first year | no alone; yes with a teacher | **Phone.** And it is not a course, by design | Video lessons and chord sites on a phone (judgment) | Phone fits G6. A course is against §1 | Medium to large | v0.3 for the phone page; a course never |
| 6 Intermediate, stuck on shapes | **yes** | None. Annoyances: no count-in; four presses a chord to keep a song in one position | Videos, box diagrams, fretboard apps (judgment) | | | D4 makes it better |
| 7 Jazz player, standards | nearly | **Shapes along the neck (D4)**: comping a tune in one place, voices led | iReal Pro: backing trio, any key, thousands of charts [1]; a real book | D4 fits G3. A rhythm section is against "not a studio" | Large | D4 earlier in v0.3 |
| 8 Blues and rock lead | yes | None the app should build. Annoyance: tuned a half step down, the app sounds a half step above the guitar | Backing tracks, video lessons (judgment) | A band and a tab of licks are against §1 | The half step down: small, the capo turned the other way | With the capo |
| 9 Worship, wedding, cover-band leader | no | Lyric charts, set lists, a tablet on stage, a team to share with | OnSong: transpose, capo, sets, sharing, pedals [2] | A second chart manager: against §1 | Large | Never for the stage. D6 and D9 serve the hour they arrange in |
| 10 Producer in a DAW | no | It is not in the DAW; the notes are a guitar's | Scaler (a plug-in: detects, suggests, MIDI out) [3], the piano roll | A plug-in is against ARCH D1 | | Never as a plug-in. The MIDI file is the bridge, and it is there |
| 11 Pianist, keyboard player, singer | no | **A keyboard under the map** (and a piano's sound) | A piano; Hookpad (melody and chords, songs kept in an account) [4] | Fits: "guitar is the first instrument, not the only one" | Medium | After v0.3, unless reach matters more than depth |
| 12 Left-handed; bass; ukulele; other tunings | left-handed nearly; the rest no | **A mirrored neck.** For the rest, the neck is not their instrument | Mirrored charts; their own instrument's apps | Left-handed fits G3. Tunings are large | Small to medium (mirror) | Mirror in v0.3; the rest not now: say so in the scope |
| 13 Reader who comes for the maths | yes, as a book | None | Books, videos, an AI chat | | | |
| 14 Low vision, color blind, keyboard, screen reader | low vision no; color blind and keyboard nearly; screen reader no | **Browser zoom is refused**; the map's chords cannot be reached by Tab or named (U5, open) | | Fits G6, G9, FAM-2 | Zoom: small. The map by keyboard: medium | Zoom before v0.2; U5 in v0.3 |

## Each type, with the evidence

**1. Songwriter (guitar, voice).** Monday: carry on with last week's song, or start a new one. The Composer's More
menu holds: Open a file, A song to try, Move to another key, Copy a link, Save as a file (Guitar Pro, MusicXML,
MIDI), Take everything out. There is no title and no list of songs (read from the menu, and from how the song is
kept: one song in the browser's storage, plus one "song from before this one"). A link or a file does keep a
song, so this can be worked around; but the user has to invent the habit, and nothing warns before a song is
cleared. A writer with five songs in progress keeps them where they have names. Words come second: a songwriter
finds a place in a song by its lyric, not by "bar 17", and D8 is rightly first in v0.3. Not blockers: a melody
line (they sing it over the playback), a recorder, rhymes.

**2. Composer or arranger at a desk.** What they would come for is here and sound: what else fits between two
chords, the way to another key, passages in keys of their own, MusicXML and MIDI out. But every chord is shown
and heard as a guitar shape; the neck's controls are Scale, Chord, Full, Triads, Fingers and four guitar sounds,
with no keyboard anywhere. An arranger thinks in lines for voices, strings or horns. They will open it when
stuck, not each week. A keyboard would move them to "nearly"; a staff would start a second notation program.

**3. Guitar teacher.** In the room, on a laptop or a big screen, it works today: three levels, a chord's reasons,
two chords compared on the neck, a link that opens the exact state. GOALS names "something to send a student
home with". At 390 × 844 the link opens on "Tonnetz needs a bigger screen: open it on a laptop or desktop";
after "Continue anyway" the header fills the first screen and the Composer and the neck are far below. Whether
students open homework on a phone I cannot measure here (see the last section); my judgment is that most do.
The teacher's own material for 20 students is the same gap as the songwriter's: links kept somewhere else.

**4. Theory teacher.** For a pop, jazz or guitar course the map on a projector is a fine demonstration of
secondary dominants, borrowed chords and a change of key, a few times a term. A classical course is examined on
the staff, in four parts, with III, VI and VII in minor. The app's one count is a settled decision and a good
one for its named users; so this classroom is not served, and the app should not bend to it.

**5. Beginner.** At Beginner the words are plain and true ("Home chord of A minor: where the music rests"), and
the song to try explains itself. But a first-year player practices with the guitar on the knee and a phone in
front of them (judgment), and wants to be told what to do next, which the app, by design, does not. With a
teacher they come back because the teacher sends them. Alone, the door is their own song: once a page of chords
can be pasted (D6), "why do these four chords belong together" is one paste away. That is the beginner's reason
to return, more than any tour.

**6. Intermediate player.** This is who the app fits best: five boxes, the chord's shape in each, triads on
string sets, the scale following the chord, two chords side by side with which finger goes where, a loop and a
metronome. With chords typed in a row, their own song goes in quickly. Nothing missing makes them leave. A
count-in (Missing 8) is an annoyance: the loop comes round.

**7. Jazz player.** iReal Pro gives a rhythm section, any key and a library [1]; the app should not try to.
What it adds is the reason for each chord and where to play it. A chart is nearer than the review thought:
iReal Pro exports MusicXML with chord symbols, repeats and endings [6], and a hand-made chart of that kind
(chord symbols over slashes or over rests, a repeat with first and second endings) opened in the Composer as its
11 chords, endings played out. A real export was not at hand. The blocker is what happens next: the player wants
the tune comped in one position with the voices led, and today that is a box on the neck and "Use this shape",
chord by chord. D4 is their feature. C7alt as a name and endings on the timeline are annoyances.

**8. Blues and rock lead.** The Blues view, the boxes, "Lead over the chord", bends, and four 12-bar forms that
go into the Composer to loop with a shuffle: a practice map they can come back to. A band to play over and tab
for licks are loudly wished for and are not this app's to build. One small real thing: many of these players
tune a half step down (judgment), and then the app sounds a half step above the guitar in their hands. The
capo's own mechanism, set to minus one, answers it.

**9. Band leader.** Their week is five songs with lyrics, each in a singer's key, sent to a team and read from a
tablet on stage. OnSong does exactly that [2]. Building it would make a second chart manager. What the app
honestly offers them is the hour of arranging: a song moved to another key, a capo, the way from one song's key
to the next. D6 (paste the chart in) and D9 (the chord that opens the door) are what that hour needs.

**10. Producer.** They want chords inside the session; Scaler is a plug-in that detects, suggests and sends MIDI
[3]. A browser page cannot be that. The MIDI file is there (tempo, meter, key, chord names), and "Once a chord"
gives one stroke a chord. The notes are a guitar's voicing, which is right for a guitar part and odd for a pad.

**11. Pianist, keyboard player, singer.** The map, the panel and the Composer are about harmony and would serve
them; the bottom third of the screen is a guitar neck they cannot read, and every sound is a guitar. One
keyboard strip that lights the chord's notes (and later a piano's sound) is the single thing. GOALS already
leaves the door open. A singer who plays nothing can sing over the Composer and move the key; nothing more is
needed for them than the keyboard gives.

**12. Left-handed, bass, ukulele, other tunings.** No mirrored neck, no other instrument, no other tuning
(searched in the code and in every menu). Fender puts left-handed players at about one guitarist in ten, and
other estimates differ [7]: so a teacher with 20 students probably has one or two. Many left-handed players
already read right-handed charts, so for some it is an annoyance; for the app it is a small change with a clear
gain. A drop-D or DADGAD player is shown a neck that is false for their guitar and should be told so up front.

**13. The mathematically minded reader.** A book of 24 chapters with live figures and sound, the torus in 3-D,
ratios and cents. Nothing is missing. They read it once and return if they also play; that is what a book is.

**14. Access.** Measured on the C major screen with a four-chord song: no control on the page lacks a name, and
the first 90 presses of Tab walk them in order (header, toolbar, map buttons, panel, Composer, neck); the Composer works by arrow keys, Delete and Undo and speaks each change; the panel
speaks when it changes. Against that: none of the map's 72 chords can be reached by Tab or is named for a screen
reader (finding U5, open; the Chord box is the way round, so a keyboard user stays). 148 pieces of text are 7 to
8 px tall at 1440 × 900. A low-vision user's first move is the browser's zoom, and at 150 % on that laptop
(960 px wide) the app shows the bigger-screen notice; so does 175 % on a 1920 × 1080 screen. That is the one
access blocker, and it is small: let a zoomed window in. Color is never the only sign (a function also has its
numeral, major and minor their triangle and name); not checked with a simulator.

## Blockers shared by several types, ranked

By how many types they stop, and whether those are the app's named users (songwriters, teachers, guitarists).

| # | Blocker | Stops | Named users | Planned | Size |
|---|---|---|---|---|---|
| 1 | **Songs kept by name**: a title, a shelf of songs in this browser, "new song" that keeps the old one | 1, 3, 5, 7, 9 and anyone at 6 or 8 with more than one song | All three | No (the review's Missing 9) | Small to medium |
| 2 | **A linked song opened on a phone**: read it, play it, see the shapes. Not the whole app | 3 (homework), 5, 1 away from the desk | Teachers, guitarists | Phone is "second" in G6, with no date | Medium |
| 3 | **Words, sections and pasting a chart** (D8, D6) | 1, 9, 5, 3 (handouts) | Songwriters, teachers | Yes | As planned |
| 4 | **Shapes along the neck** (D4) | 7, 6 (better, not blocked), the arranger who plays | Guitarists | Yes | Large |
| 5 | **A keyboard to see and hear a chord on** | 11, 2, 10, 4, and songwriters at a piano | Songwriters and composers, in part | No | Medium |
| 6 | **Zoom and large text let in**, which also serves a projector and a shared screen in a lesson | 14, 3, 4 | Teachers | LAYOUT, open | Small |
| 7 | **A left-handed neck** | 12, and 3 with such a student | Guitarists | No | Small to medium |

**Loudly wished for, and not blockers:** a bass and drums to play over (the loop and the metronome hold the
practice; iReal Pro and backing tracks do the rest); other tunings (a blocker for those players only, and large);
a numbers chart; a count-in; 6/8 and 12/8 (a blocker for one song, not for a user); a plug-in; the user's own AI
(D10: nobody on this list leaves for the lack of it). Several tracks (D11) and pivot chords (D9) add depth for
people who have already stayed.

## What this says about the order of v0.3

Today: D8 and D9, then D6 and D4, then plucked parts with D11, and D10. Proposed:

1. **Songs kept by name** (new; a title already before v0.2, since a printed chart needs one).
2. **D8 with D6**: words, sections and pasting are one piece of work on the same data. A pasted page of chords
   over lyrics should keep its section names and a line of its words, where D6 now says "never its lyrics".
3. **D4**, shapes along the neck, with the left-handed neck beside it (both change how the neck is drawn).
4. **A linked song on a phone**, read and play only (new).
5. **D9**, then plucked parts with D11, then D10.

The reason: 1 to 4 each turn a "nearly" into a "yes" for a named user. D9, D11 and D10 block nobody.
**Before v0.2**, only two small things: let a zoomed window in, and say in the README who the app is not yet
for (a phone, left-handed, other tunings, other instruments), so that those visitors leave informed, not let down.

## What I could not judge, and the cheapest way to find out

- **Whether a kept song survives in Safari.** WebKit deletes a site's stored data after seven days of Safari use
  without a visit to it [8]. If that holds for this app, a songwriter back from two weeks away finds the song
  gone, which would make blocker 1 urgent. Check: put a song in Safari, stay away eight days while using Safari.
- **What students and beginners open links on.** The visit count (PLAT-6) could tell, if it counts them: the share
  of visits that get the small-screen notice, and how many press "Continue anyway".
- **Who comes back at all.** No real users were asked. Cheapest: five people, one each of types 1, 3, 6, 7 and 11,
  given one task ("put in a song of yours, come back in a week and carry on"), and Zahid watching the second visit.
- **Ears:** whether the Composer's guitar is pleasant enough to practice over for half an hour (types 6, 7, 8).
- **Safari itself, a real phone and a tablet, VoiceOver, a color-blindness simulator, a projector, paper.** WebKit
  and Chromium on a Mac only. A real iReal Pro export, and the app's files in a DAW, were not opened.
- **What each kind of user uses today** is marked (judgment) where no source was found.

## How it was done

The app was driven in WebKit and Chromium with `bin/shot` (11 states: first screen, a jazz turnaround at
Advanced, a phone, 960 × 600 as 150 % zoom, both after "Continue anyway", the Blues view, the three color codes,
Beginner with the song to try, the book) and two temporary ui-check scenarios, removed afterwards (the Tab order,
names, live regions, contrast, text sizes, every Composer menu; a chord-symbols-only MusicXML file opened). The
code was searched for each thing said to be missing. No app code changed. This checkout had no `node_modules`;
the main checkout's were linked in, and the link is left untracked.

**Sources:** [1] iReal Pro, App Store listing and help, apps.apple.com/app/id298206806 ·
[2] OnSong, App Store listing, apps.apple.com/app/id1330350343 · [3] Scaler 3, pluginboutique.com (vendor page) ·
[4] Hookpad, hooktheory.com/Hookpad · [5] Soundslice for teachers, soundslice.com/teachers ·
[6] iReal Pro help, "Exporting to MIDI and MusicXML", technimo.helpshift.com (faq 329) ·
[7] Fender's figure as reported, and musicnerdshq.com/are-left-handed-guitarists-rare ("we do not know for sure") ·
[8] WebKit bug 209501 and 276998; itnews.com.au, "Apple cops flak for deleting local browser storage after 7 days".
