# Tonnetz: architecture

The living description of how the app and its tooling are built. Any change to the structure, the modules,
the data that is bundled, the address format or the process tools updates this file in the same change.
What the app must *do* is in [REQUIREMENTS.md](REQUIREMENTS.md); the locked map is specified in
[SPEC.md](../SPEC.md); the rules that bind every change are in [CLAUDE.md](../CLAUDE.md).

## 1. Shape

One static page: TypeScript, built by Vite, no server, no runtime dependency, no network use but an anonymous visit counter on the published site (decisions D1, D3, §7). Everything it
shows is computed in the browser from the modules below and from data bundled at build time.

```
index.html → src/view/main.ts
               ├── src/core/      the locked model: pure TypeScript, no DOM
               ├── src/models/    what a note, a key, a chord, a move, a pitch and a shape are: pure, asked by all
               ├── src/view/*.ts  theory read in a home key (pure), and the SVG UI
               ├── src/kb/*.md    the knowledge base, bundled as text
               └── src/book/      the book's chapters (Markdown, bundled), their figures and sound
reference/     source material, read-only, never read at run time (bundled where needed)
golden/        the locked numbers, read-only
```

### The architecture at a glance

Read it from the bottom up: each layer leans only on those below it.

![The architecture: the harmonic map at the bottom, locked; the models on it, the only place a name, a spelling or a fact is worked out; what you see and hear on top, which asks the models and decides no fact; and beside all three an independent check](images/architecture.png)

(Its source is [architecture.html](images/architecture.html); `bash bin/shot "/docs/images/architecture.html" --name architecture --size 980x730` draws it again.)

**The bedrock: a note is its fret, one of twelve, so the map is a torus** (decision D4, §7). Every module that compares,
picks, places or measures notes and chords does it by fret; spelling is only how they are written.

**On it, a move belongs to its chords; the key says what it means** (decision D5, §7): moves are
worked out from the chords' notes with no key in hand, and the key then names, explains, adds and orders them.

Three rules hold the structure together:
1. **`src/core/` is locked** (CLAUDE.md, *Locked*). `npm run check` compares its output with `golden/` value
   by value; `npm run check:story` runs the reference's own check on the physics port.
2. **Theory lives in the core and the models, and nowhere else** (D9, SAY-10, SAY-11). A view, the book and its figures ask; what they add
   is words, drawing and sound, in pure modules where they can be, so that they can be unit-tested and audited by script.
3. **Text is data.** A statement the app shows is either computed from the notes or written in one place
   (a module's strings, an article), where the audit can read it.

## 2. Modules

**The locked model (`src/core/`)**

| File | What it holds |
|---|---|
| `cd.ts` | Chord distance: the lattice (a, b) = 3ᵃ·5ᵇ, spelling, VL, TD, TD₁₂, neighborhoods. A port of `CD` in `reference/book_widgets.js`, except TD₁₂, redefined 2026-12-16 (SPEC §4): a function of the pitch classes alone, shared notes held, the rest linked at the least fret price (`tests/td12.test.ts` against a brute force); golden/ follows it |
| `map.ts` | The drawn map for a home chord (SPEC §6), without the DOM |
| `colour.ts`, `palette.ts` | The color code (SPEC §7) and its locked defaults |
| `physics.ts` | The key-story maths, a port of `reference/key-story/physics.mjs` |
| `keyStory.ts` | The key-story data's shapes and helpers |

**The models (`src/models/`, D9): what everything else asks**

Pure, each leaning only on the core and on those above it in this table. The views, the Composer, the book and its figures, and whoever writes a sentence (`bin/ask`) go by them; none keeps a
table of notes, a scale, a numeral or a tuning of its own (`tests/layers.test.ts`), and `tests/models.test.ts` works each out a second time on the line of 5ths.

| File | What it holds |
|---|---|
| `fixed.ts` | Makes a table, or an answer kept for next time, unchangeable (SAY-11) |
| `note.ts` | The written note: a letter and its accidentals, the fret it is, and the two counts between notes, letters and half steps. The tables of the twelve names, a plain name for an odd one, a note's degree above a root |
| `scales.ts` | The scales and the key: its name, its notes each on its letter, its signature, its pitches; the minor scales; the four modes that can be home besides major and minor: degree, home chord, scale, the note that makes each |
| `numerals.ts` | Roman numerals in the one count, written (`numeralFor`, `numeralAt`) and read (`partsOfNumeral`) |
| `pitch.ts` | Register: a note at its octave, by its MIDI number, its name (C♭4 and B3 are one fret), its hertz; the strings of the guitar |
| `chordTypes.ts` | The chord types by name: symbol, formula, notes by letter and half steps, place on the lattice |
| `chordText.ts` | A typed chord symbol or note list, read and placed on the lattice; notes that spell no named chord are marked `unnamed`, a slash bass that is not a chord tone `foreignBass` |
| `keyChords.ts` | The chords a key or a mode makes of its own notes, triads and 7ths, by stacking 3rds on its scale |
| `facts.ts` | What is true of a chord in a home, worked out from the notes alone, counted from home (D9): in the key or not, its job, home, a dominant, why it is there. The only place any of it is decided |
| `moves.ts` | The register of moves' names (D9): each once, with the condition that makes it true, its Beginner wording and its kind; and `shown`, the one door a row's name passes |
| `naming.ts` | The one namer (D8), of notes too (`noteIn`, `calledIn`, a degree by letter): a chord's name in a key (`nameIn`, by the map's rule), a note's (`noteIn`), names moved to another key (`moveNames`), and Guitar Pro's plain letters read back (`fromPlain`). A chord built on the map, put on the strings by hand or read from a file gets its name here |
| `grips.ts` | The grips guitar methods teach: the open chords and the movable E, A and D forms, offered first where they fit, and the fingerings taught for open and movable grips where they differ from the rule (a barre by the ring finger included) |
| `voicings.ts` | Guitar voicings in standard tuning: the boxes, the shapes, the fingerings, the rules of voicing (an added note off the bass, a tension above the 3rd and 7th; a suspended note is neither), the CAGED name of a grip from where its roots lie and the open form it lies nearest, and a scale's notes in a box (the blues scale's boxes as players learn them); the lowest box carries its copy (`again`), the box at the nut moved 12 frets; the neck's last fret, 22 (`LAST_FRET`) |
| `instrument.ts` | The guitar between a chord and the song (D8), pure: the shape a chord gets when none is asked for (`usualGrip`, `shapeFor`), whether a shape plays a chord (`plays`), the notes a shape gives (`pitches`), a shape as text, and how far a hand slides |
| `chordScale.ts` | A chord's scale, tensions, avoid notes and upper triads; in a minor key a chord whose only note off natural minor is the raised 7th (V, V7, vii°7) takes harmonic minor's scale and is the key's own |
| `blues.ts`, `bluesContext.ts`, `bluesMoves.ts` | The blues, which is no key of the 24 (F339): its home's name, its three dominant 7ths, its scale, the 12 bars, which note fits, is the blue note or rubs over which chord, the bends and slides; a note or any chord in it; the changes of the form with their guide tones, and the substitutes. `tests/bluesTruth.test.ts` works it out a second time in all 12 keys |

**What is said, built on them (pure, in `src/view/`)**

| File | What it holds |
|---|---|
| `theory.ts` | Spelling by letter and interval; the one-step moves; the dominant 7th and its tritone substitute; keys that hold a triad; a chord's function |
| `transitions.ts` | Moves out of and into a chord, named and ranked in the home key; numerals (by letter; a root that is the player's name for a borrowed degree, A in D♭ for B𝄫, is numbered as that degree, ♭VI); the lines from the bundled key-story data, shown only when free of the notes' metaphors and said in the app's words (`METAPHOR`, `standardLine`; decision 3, ERRATA E19); the roles of the key's chords ("Key role") are not shown |
| `resolutions.ts` | Where a chord goes: cadences and resolutions, the commonest first; how the notes of two chords move, note by note |
| `lateParts.ts` | Says it when a part loaded after the first view did not arrive (Vite's `vite:preloadError`, for every one of them) |
| `smallScreen.ts` | The small-screen notice (F86): over the app on a screen or window clearly too small for this version, with what it needs (a tablet turned, a bigger window or a bigger screen) and "Continue anyway" for the visit |
| `halfSteps.ts` | Moves that change one note by a half step |
| `chordBuild.ts` | Pure: a chord built note by note, its bass and inversion, the same notes under another name, and the move between any two chords |
| `tagPlace.ts` | Pure: where the tag that says why a chord is there stands, outside its triangle, covering least |
| `chordRead.ts` | Everything the chord panel claims about a chord in the home key, as data: its job (numeral, function, role, why it is outside), where it goes, what leads here, its smoothest and chromatic moves, what it stands in for, its colors. Swept by the unit tests; `chordPanel.ts` only draws it. Notes the app cannot name get nothing (`saysLess`), and the neck gives them no scale. A role needs its premises (`jobIn`): the chord is a kind the panel knows (`knownKind`) and holds the triad the role is read from (`triadQ`); a bass outside the chord (`foreignBass`, G7/C♯) gets no numeral, role or key move. One spelling rule (SPELL-2) on every row: a chord from outside the key is spelled from what it does, and a root players do not write (a double flat or sharp; F♭ C♭ E♯ B♯ the key lacks) takes the player's name, its notes respelled from it (`asPlayed`); a section lists a chord once, matched by pitch (`byPitch`); a root on a pitch of the key's scale takes the scale's letter, and the row's numeral is read again. A major key's borrowed ♭VI goes to V, ♭VII and I, and ♭II to V, from Intermediate. A row whose shortest motion moves a voice by an augmented 2nd says so, from Intermediate (`augSecond`, decision 1) |
| `changeKey.ts` | Pure: the notes two keys differ by, the chords they share, and the ways from one to the other (a pivot chord, a borrowed one, the new dominant) |
| `song.ts` | Pure: the Composer's timeline, its edits (each gives a new one, so undo is the one before), its repeats (the slots of one share an object; `passes` writes them out as they are played), its form in an address, another key; the shapes are the instrument's (`instrument.ts`: a chord's usual one hangs on the chord alone, never the key or the box on show; the taught grips of `grips.ts` first, then what the neck itself can draw), and `writtenOn`, where its notes lie on the strings, the one thing the sound and every file are made from |
| `typed.ts` | Pure: chords typed in a row, as a chart is written, read into the Composer's slots or refused with the reason (F313) |
| `capo.ts` | The one capo (F314): its fret, read by the player, the neck and the files. The song keeps it; names and frets are the shapes' everywhere, and what sounds is worked out in one place each: `play.ts` for the ear, `overCapo` in `score.ts` for the files |
| `shelf.ts` | The songs kept by name (DO-40): the list in the browser's storage (`tonnetz-songs`: each song's row, count, tempo, strum, capo, title, the home it is read from as the address writes one, and when it was last worked on), a song put on it and taken off, what an untitled song is called; all of them as one file's text and back, each value checked, the later of two versions kept (DO-41; `download.ts` hands any file to the browser). Pure but for the storage handed in. The Composer's one stored song (`tonnetz-row`) is still the song open in this tab, and now says which of the list it is; the one song once kept "from before" is moved onto the list on a first visit |
| `chart.ts`, `chartPage.ts` | The song as a chord chart (F315): what stands in each bar, pure; and the page it is drawn on, over the app and alone on paper. Loaded when it is asked for |
| `composer.ts` | The Composer, over the neck in the dock in both views, each folding by itself: tools, timeline, keys, drag. A chord’s shape is kept with it and drawn by the neck. It tells `main.ts` which chord is chosen and is told nothing back but what to add. The neck shows a chosen chord's own shape by `askShape` (`neckDock.ts`) |
| `keyPanel.ts` | The key's view, shown while nothing is picked: chords by job, progressions, endings, chords from outside, Change key |
| `progressions.ts` | The library: progressions and cadences in common use, by numerals, with mode, name, styles and level; a new one is a new row. `chordRead.ts` reads its links into the chord's lists, so a change inside a listed progression is a move at both its ends |
| `songs.ts` | The songs of the Key tab (F142): title, guitarist, part, own key and genre, each on a row of `progressions.ts`; the chords' sources are in the feedback log |
| `version.ts`, `releases.ts` | The version beside the app's name; and the release log (`RELEASES.md`, bundled at build time) with its card, fetched after the page: the short lines of its newest entry, its known issues, what comes next and the user's privacy, shown once to someone coming back |
| `songKeys.ts` | Pure: the keys a song is in, read from its chords (F286): shown in the strip with a broken edge, and home follows them; made the song's own only by a press (F367) |
| `demo.ts` | The song to try (F288), as an opened file gives one; fetched when its button is pressed |
| `tour.ts` | The demo (F290, F357): a list of steps, each with its words, how things stand as it begins (put so one by one, from either side: F361), what stands in the light, what to press and how it is known to be done, all through the app’s own controls; fetched after the page, on a first visit, or when asked for. Its card is on the page's body, over every pane; the dimmed screen (F355) is one drawing with a mask of soft holes, measured each frame while it runs, and nothing to a click |
| `strumMenu.ts` | The Strum menu and the boxes a strum of one's own is made in (F276); comes when it is first opened |
| `bars.ts` | The bars a song is counted in (F296): all of one length, or each its own; pure. What counts in bars takes either a number or these (`Count`). A slot says the length of the bars that begin in it (`Slot.meter`), `barsOf` in `song.ts` lays them out |
| `strum.ts` | The strums a song is played with (F212), or a passage of it (F276, `Slot.strum`): the standard patterns, and one's own, whose name is its bar (`D-DU-UDU`; `d` `u` muted; `8:…` a bar of eight beats), a bar long, and what each stroke of a chord sounds; pure, drawn by the Composer and laid out in time by `schedule`, straight or shuffled. The Composer decides every stroke; a guitar (`guitars.ts`) only sounds the notes it is given |
| `audioOut.ts` | The way out to the speakers, for the app and the book: made on a click, woken by each one, replaced when its clock fell behind or it lay unused for a minute (F275) |
| `chuck.ts` | A muted stroke (F340): the chord's recorded strings raked and choked; `choked` is the plan of it, pure |
| `play.ts`, `progRow.ts` | Chords heard (Web Audio; `voicing` moves each voice as the voice line says), the Composer's timeline in time (`playSong`, laid out on the audio clock from the pure `schedule`, its notes a few seconds ahead), one shape of the neck struck once (`playShape`), and a progression as the panels show it, with its play button |
| `menu.ts` | The right click, or a long press, as a second way to what a control in sight does (`onMenu`, F228) |
| `ctxMenu.ts` | The menu of what can be done with the thing under the pointer, or by its button (`openMenu`, F233, F240): rows, rows of steps that keep it open, dividers; on the map, the neck, the panel's moves and the Composer |
| `fits.ts` | The chords that connect a chord's neighbors on the timeline, each with the moves the app names (F246, COMP-8) |
| `gripEdit.ts`, `gripRead.ts`, `myFingers.ts`, `hear.ts` | A shape put on the neck by hand (F229): the editor, fetched when it is first opened, which draws in the neck's place until it is done (`GripHost`: how `main.ts` spells its notes, looks along and takes it); the pure reader of a grip as a chord (`nameGrip`, over the map's `toggleNote` and `readNotes`); the fingers of a shape, the player's own (kept in the browser) before the usual ones (`heldBy`); and the button that plays a shape, or a change from one chord to another (F242; also the panel rows' right click) |
| `guitars.ts` | The instrument's sound (F132): the synth, or one of three recorded guitars in `src/assets/sound/` (made by `scripts/make_sounds.py` from FreePats sets, CC0), fetched from the app's own files when wanted (the Composer opened, one chosen, the first Play), never with the page; the nylon-string is the default; and its picker beside the neck |
| `tools/sound-check.html` | Not in the build: a page `bin/run` serves, where a person presses Space at each sound, so that a delay between the browser and the speakers can be measured (F281) |
| `systemMenu.ts` | Keeps the browser's own right-click menu away, except in a text box, on selected text and on a link out of the app (F261) |
| `keys.ts` | The keys held with a click or another key, on every system: ⌘ or Ctrl, and what each is called on the user's keyboard. The only file that asks which system it is on for a shortcut |
| `spaceKey.ts` | Space for the whole page: plays and pauses the Composer, except in a text box and on a control reached with the keyboard |
| `notes.ts` | A note on its own: the chords built on it, what it is in the key (a note of the key: its scale-degree name and tendency, `DEGREE`, standard terms, decision 3); a note off the scale is described by its own reading first (♯1 or ♭2), as its heading numbers it; its pure pitch (`purePitch`, Advanced only) is read from the lattice point clicked, never from the pitch class |
| `homeMap.ts` | A minor key drawn on its relative major's map; its major V, which core (natural minor) leaves unnumbered, numbered V there (decision 4). A note's degree (`keyDegree`), numbered against the major scale in either mode with no caret (decision 2); a label as drawn (`drawn`: core's locked labels lose their caret only on screen) and a note's names in the order the map draws them (`shownNames`). A point's names carry the key's spelling where its fret is one of the key's notes, and a name with a degree players use where the lattice's has none (`keyNamed`, RR6.19); what the map draws for a note at a level (`noteLines`) and the note panel's title (`noteTitle`, which main.ts calls) come from here, so the two agree |
| `infoFacts.ts` | The ⓘ popups' facts: a sentence about the key or the chord on screen, for each term |

**The UI (`src/view/`)**

| File | What it draws |
|---|---|
| `main.ts` | The shell: header (view, key, level), the toolbar (layers, the Chord box, the color code: one row over the map and the panel), the stage, settings kept in the browser, the address. Its `fitPanels` sizes the stage to the window: on a laptop the map comes first (F33), the dock taking only what leaves the map the key's region at the readable size (`mapNeed`, from `readableMost`, which tries the map at one size after another as LAYOUT-1 measures names on screen), down to a neck 480px wide and its controls' height; the legend opens by itself only where the map has room for it |
| `torus.ts` | The whole torus as a map model for the same renderer (F89, F97), what the Key and Blues views draw: 12 fifths by 3 bands round the view's center; `main.ts` moves the seam as the view moves, and draws the key's own part alone (`homeMap.ts`) only on the way to and from the circle of fifths |
| `copies.ts` | The torus on the drawing (D4): the other copies of a note or chord, and the copy of a move's other chord nearest the one picked, past the window's edge too. Pure; `mapView.ts` selects, lights and draws moves with it |
| `mapView.ts`, `rings.ts`, `panzoom.ts`, `fadeOver.ts`, `bendWith.ts`, `lineDiagram.ts` | The map, the circle of fifths, zoom and pan, a move drawn as lines. What lies on the map while it bends (what is chosen, a move, the scale's marks) is carried along part by part by `bendWith.ts` (F268). The way to the circle (F23, F251): `rings.ts`'s `bentGeometry` is the whole torus bent by one number, 0 the flat map … 1 the circle; main draws the torus (`torusModel`, the window a key opens in) once and `growTo` moves the shapes already drawn (`handle.bend`), in a still view that holds every shape (`wayBox`), then eases in once (`cameraTo`; panzoom's hold and tween); the circle in place is the same model on the same geometry, each row's thirteenth note, its first again, left out (`ringModel`). Under the flat map, mapView draws the halo (F32, `haloLattice`): the lattice past the window, fading out, one path per step of fade, outside the fit; panzoom sets every hairline's width (`line.hair`, `path.hair`). A new key (F34): main's fitOnce has panzoom `slide` the view by the key's offset on the one plane (the svg carries `sliding` meanwhile; its end is `shift`'s), with the halo widened over the old window and drawn under both (`handle.halo`), while `fadeOver.ts` keeps the old map's drawing (`handle.layers()`) on the plane over the new one, both clipped to a window that moves with the view (panzoom's `slide` gives each frame's eased progress; per frame only the clip's transform and the old map's opacity change, F39); on the rings it turns the circle instead, redrawing each frame with `turnedRings` |
| `tips.ts` | The help cards' tips, no DOM: each with its article, the lowest level that has the control it points at (`min`), and a Beginner wording where the standard one uses a term Beginner has not got (`plain`). `tipFits` and `tipText` decide what a level is offered; `guide.ts` only draws the cards. A Beginner's ⓘ popup takes its answer the same way, from `plain` in `infoFacts.ts` |
| `plainWords.ts` | The chord panel's Beginner wording, no DOM: a chord type, a chord's job, a move's name and an outside chord's heading in words a first-year student has, each still true. Swept over every chord type, root and key by `tests/plainWords.test.ts` against `audit.json`'s `beginner_jargon` |
| `shapeMoves.ts` | Between two shapes on the neck, with no DOM (F201): each finger's way, the voices paired low to high, whether the pulls are answered, and the words for it |
| `chordPanel.ts`, `wayPanel.ts`, `panel.ts`, `notePanel.ts` | (`wayPanel.ts`, F189: the way between the user's two chords, read from the same rows as the chord's panel; the card's one line is its first line. `main.ts` holds which of the three parts is open, and draws a look from the second chord with that chord as the map's pick.) The right panel for a chord or a note, in its Chord/Note tab; `main.ts` holds the tabs (two panes of one panel, home’s drawn only while on show, and the book, which `kb.ts` lays in the panel's box) (`chordChart.ts`: the chord chart, shared with the book's chord grids) |
| `bluesForms.ts` | The 12-bar blues in its usual forms, bar by bar, by numeral; pure |
| `timed.ts`, `score.ts`, `files.ts` | What the Composer plays, as data (`timed.ts`: the player and the MIDI file both take it), and the same song as a page of music (`score.ts`: bars, written values, ties, repeats). `guitarpro.ts`, `musicxml.ts` and `midi.ts` write a file from them; `files.ts` hands it to the browser. Loaded when the Composer’s More menu opens. Guitar Pro’s format is not published: ours follows what alphaTab, an open-source reader, reads and writes; it is a development dependency only, and reads our files back in `tests/export.test.ts` |
| `openFile.ts`, `sheet.ts` | A file of another program into the Composer (F272). `sheetStrum.ts` (the strums), `sheetXml.ts` (MusicXML, our own: alphaTab drops a symbol’s bass and altered notes) and `sheetGp.ts` (Guitar Pro 3 to 8, by alphaTab’s reader, MPL-2.0) read it into one form, a sheet of bars, repeats and parts; `sheet.ts`, pure, takes the chords from it. Loaded when a file is opened, alphaTab (about 300 KB packed) only for a Guitar Pro file. |
| `bluesPanel.ts`, `tips.ts` | The Blues view’s own panel, and the words of the help cards’ tips: fetched right after the page (the panel with it, where the address opens the Blues), to keep the first load in its budget |
| `bluesChords.ts` | Any chord in the Blues view, and the way between two, in the blues' own terms: the panel's parts there (the boxes, the trail and building are the Key view's, `main.ts`) |
| `scaleTip.ts` | The card that says a key's, a mode's or a scale's notes and intervals when its button is pointed at |
| `neckDock.ts`, `neck.ts` | The instrument's part of the dock, today a guitar ("On guitar", F160): the fretboard with its controls in a column beside it; and the strip of the key's modes, which it draws into the header beside the key's button (`DockInput.strip`). **The instrument's boundary:** what knows about strings, frets, boxes and grips is here and in `voicings.ts`, `grips.ts`, `gripDraw.ts`; the Composer still keeps a chord's shape as frets, and its bass line and the sound come from that shape. Another instrument (a piano) needs the timeline to keep pitches, and its own shapes, drawing and view behind the same calls. The map, the key, the panels, VL and TD₁₂ need only twelve equal steps |
| `info.ts`, `guide.ts` | The ⓘ popups (their facts are `infoFacts.ts`); the help cards and tips |
| `kbLink.ts`, `kb.ts`, `kbData.ts`, `kbBodies.ts`, `keyBasics.ts` | The knowledge base, which is the book (decision 39). The page has the articles' heads alone, their titles and summaries (`kbData.ts`); their words come with the book (`kbBodies.ts`). `kbLink.ts` is all the main screen loads: a term linked to its article, the book's pictures, `open`, and what the app registers for the book (its live widgets, the facts about the screen, the level and "show me"), handed over when the book arrives. `kb.ts` and everything under `src/book/` are a chunk of their own (F47, PERF-6), loaded by a dynamic import in the background once the first view is drawn (`preloadBook`, on idle); a click before it has arrived shows the app's spinner (`.busy`, one spinning ring with a label) until it has. `kb.ts`: the drawer (the book's explorer on the left, the page on the right, a search of the book), `resolve` (where a link to an article lands), the reference articles (now the lookup's entries); `keyBasics.ts`: the live Key basics |

| `svg.ts`, `style.css` | Shared SVG helpers (among them the one close button and the drawn home star) and the one stylesheet. Its first block is the design tokens (colors, type, corners, shadow), the app's one look, Nouveau (F22); the SVG helper sets a `var(--…)` value as a style, so the map's neutral marks follow them. Colors with meaning (the colour code, the major/minor and function fills, home's red, the warnings) are not tokens (F15, ART-3) |

**The book (`src/book/`, F30, F31; the source format is docs/BOOK_FORMAT.md, decisions 33–38)**

| File | What it holds |
|---|---|
| `tour-*.md`, `ch*.md`, `br*.md` | The tour (`id: tour`, unnumbered, under Start here, decision 40), the chapters and breakouts (a file whose id the contents does not plan is a draft): front matter (`id`, `title`, `part`, `order`, `question`, `summary`, `needs`, `after`, `terms`, `next`, `absorbs`, optionally `draft`), the story in Markdown, marked sections in the flow (`:::intermediate\|advanced\|math Heading \| Teaser` … `:::`), labeled paragraphs (`{worked out}`, `{hearing research}`, `{practice}`), directive lines (`::figure <id> key=value`, `::listen`, `::show map\|neck\|blues`, each with an indented `> caption`), `## Worked example`, `## Try it`, and links `[[ch05]]`, `[[term:id]]`, `[[kb:id]]` |
| `symbols.md` | "Reading the symbols": `## Group`, then Markdown tables whose first column is the symbol; a row whose symbol ends `{#id}` is a term's entry (its card reads the row's "Read it", "What it means" and "Example") |
| `sections.ts` | Pure: a chapter's sections (its `##` headings, marked sections, worked example, Try it), each with its id (`{#id}` or the heading's slug); `storyAt` (the chapter and section that absorb an article, `absorbs: [article@section]`), `readAddress` (`book:ch01#id`), the plain text the search reads |
| `contents.ts` | Pure: the five parts, the 25 chapters and the one breakout (docs/BOOK_OUTLINE.md §2), each with its fixed id, its printed number, its title and short question; a written chapter's own title and question replace them. The id (the file's stem, used in `[[links]]` and in `book:` addresses) never changes; the printed number follows the reading order, so a reorder renumbers the contents and the text's plain "Chapter N" mentions, never the ids (F60: from Chapter 11 on, id and number differ) |
| `book.ts` | Pure: bundles the chapters and reads them into blocks; a directive or section it does not know is an error in the tests; at load (`loadChapter`) such a file becomes a draft holding its error, so a chapter in progress never stops the app. A chapter that asks for a figure or sound not built yet (or says `draft: true`) is a **draft** (decision 13): `CHAPTERS` holds only the finished ones, which the build shows; the dev server also opens drafts, with a quiet placeholder for each missing figure or sound. `startsOpen` decides what a section shows on arrival; `linksOf` lists every link a chapter makes (the tests resolve each); `storyOf` finds the chapter that absorbs an article |
| `lookup.ts` | Pure: the lookup. **One source of truth for a term:** its id names either a knowledge-base article (`src/kb/<id>.md`; the card shows its title and summary, and leads to the full entry) or an entry of `symbols.md` (the card shows the symbol and its first paragraph), never both (a test). Where a term is taught is not written anywhere: it is the first chapter in reading order whose `terms` list it. A term with no entry yet is shown as plain text |
| `prefs.ts` | What the book remembers, as the mute is remembered (local storage): the math shown (`tonnetz-book-math`: set by opening a math section, cleared by closing one) and "Open everything" (`tonnetz-book-open-all`) |
| `modes.ts` | Pure: the ideal string of Chapter 1: pluck strengths aₙ = 2·sin(nπp)/(n²π²p(1−p)), the light touch (only modes with a node there survive), nodes in frets, the harmonics' notes; one decay rate for every harmonic (the model, as the chapter says) |
| `listen.ts` | Pure: what each play button sounds: notes as harmonic strengths over the open A, or (Chapters 2 to 8) steps of several voices, each a fundamental with its harmonics' strengths, a glide's end, an entry time, a label and a beat rate; and the one loudness curve both the sound and the spectrogram use (a held step barely falls) |
| `keyTheory.ts`, `listenTwo.ts` | Pure: Part II's numbers: the grips the chapters name and the notes they sound, a chord's numeral in a key (the app's `numeralFor`, shown in the one count), a move's voices and the notes that pull, a minor key's four settings (scale, steps, triads, numerals), a chord strummed as a step of voices; and Part II's play buttons (`listen.ts` adds them to its programs) |
| `tuning.ts` | Pure: Part I's numbers: intervals as ratios and cents, fretted pitches, harmonics that meet or nearly meet and their beats, the roughness model (Sethares's fit, its constants marked "verify" in the spec), a chord's platform and its 2s folded out (on exact ratios, never fretted frequencies), the string's frets, still points and equal wires, the twelve ties, the pure grid (3ᵃ·5ᵇ, the dial, the drift from the fret), the comma loop and the price list |
| `sound.ts` | Web Audio, made on the first click that asks for sound: additive sines, every partial of every voice of a step scaled to sum to at most 1 (to a share of it under a drone), master −18 dBFS and a limiter; a glide as a linear frequency ramp; a held tone (`hold`) with a stop, a smooth retune and an end after 30 s; a soft tick; every note ends by itself; the book's one mute, remembered |
| `render.ts`, `book.css` | Draws a chapter in the drawer's page: the head (part and number, title, question; You'll need, After this you can; "Open everything"), the story, the marked sections (folded to heading, level tag and italic teaser above the reader's level), kind labels, figures, play buttons, "Show me", the worked example, Try it (Ear, Neck, Map drawn), the key terms; returns the function that stops its sound and motion. `book.css` holds the page's own rules (the reading measure, about 70 characters) |
| `card.ts` | A term's card: a `[[term:id]]` opens it in place over the page (definition, "Taught in", the full entry); one at a time; ✕, Esc or a click elsewhere closes it |
| `figures/state.ts` | What a chapter's figures share (pluck point, switches, touch, what is sounding) and the one animation loop, which runs only while something sounds and only for figures on screen |
| `figures/string.ts`, `harmonicRows.ts`, `spectrogram.ts`, `plate.ts` | The string (drag to pluck, eight modes with bars and switches, the light touch), the fingerprint on a pitch line, the computed spectrogram (canvas), and the recorded plate, shown only if `src/book/plates/<chapter>.<png/jpg/webp>` exists |
| `figures/partOne.ts` | Chapters 2 to 8's figures by id (render.ts asks it for any figure Chapter 1's four are not) |
| `figures/partTwo.ts`, `figuresTwo.css` | Chapters 9 to 13's figures by id, asked before `partOne.ts` (so that a Part II preset of the platform is drawn by `platformTwo.ts`); a figure line with no `key=` takes its chapter's key (C, A minor in Chapter 13) |
| `figures/keyMaps.ts`, `scaleString.ts`, `chordGrids.ts`, `moveFigure.ts`, `twoSwitches.ts`, `platformTwo.ts`, `circleStrip.ts` | Part II's figures: the key's patch of the map (key-build, key-chords, two-homes, functions, add-seventh: `lattice.ts` with the scale boundary, the diminished chain, the function colors and a minor home); the scale on one string; the chord grids (the panel's chart, `src/view/chordChart.ts`); a move (the Key view's `lineDiagram.ts`, paired by `voiceMoves`); the two switches (the neck's boxes, `scaleInBox`); the platform's presets as exact ratios; and the ring of 5ths drawn under Breakout A's play button in place of the strip |
| `figures/kit.ts`, `pitchRows.ts`, `lattice.ts`, `strip.ts`, `figures.css` | What they share: drawn controls (play/stop, a switch of choices, a drone with its stop), the readout, labels placed in lanes so none overlaps, a log pitch line, a beat's swell, reduced motion; rows of harmonics on one pitch line with their meetings and beats (two-notes, triad-family, twelve-ties); the map's own renderer (`renderMap`) given a model cut to the points and triangles a figure asks for (tie-steps, comma-loop, walk, window, map-piece); a play button's strip (time across, pitch up, each step's beat as its swell) |
| `figures/twoNotes.ts`, `roughness.ts`, `platform.ts`, `triadFamily.ts`, `foldTwos.ts`, `ruler.ts`, `openStrings.ts`, `twelveTies.ts`, `tieSteps.ts`, `commaLoop.ts`, `priceList.ts`, `walk.ts`, `window.ts`, `mapPiece.ts`, `intervalTable.ts` | One figure each, as docs/BOOK_FIGURES.md specifies it (`intervalTable.ts` is also the knowledge base's block `{{intervalTable}}`, registered in `kb.ts` so that it comes with the book: one table in the chapter and in the lookup). Each plays through the page's `BookState` (`voice`, `drone`: one sound at a time; every timer, observer and drone ended by the page's stop) |
| `ids35.ts`, `listen35.ts` | Parts III to V and the breakouts: the ids of their figures and sounds (book.ts spreads them into its lists, so the parts' builders add lines apart), and what their play buttons sound: grips read string by string (standard tuning, A4 = 440), a note that stops early (`until`) while held notes ring unstruck, a late glide then held (`bend`), each step labeled for its strip; pure, spread into `listen.ts`'s programs |
| `figures/partThree.ts`, `partFive.ts`, `figures35.css`, `figures5.css` | Chapters 14 to 22's figures by id (render.ts asks after `partOne`); Part V's, the blues, in `partFive.ts` |
| `figures/chords35.ts`, `neckKit.ts`, `gripGrid.ts`, `moveDiagram.ts` | What they share: a chord's name read into its spelled notes, the move as the app pairs it (`voiceMoves`), a numeral in a key (V7/x for a secondary dominant); a stretch of the neck drawn on its own (never moving the app's picked box), its dots, star and box bands; a small chord grid; the line diagram made playable (`movePanel`) |
| `figures/flip.ts`, `neckTriads.ts`, `dominantOf.ts`, `sharedTritone.ts`, `tritonePull.ts` (the app's own drawing), `mapNeck.ts` (the map's rows of 5ths laid on a neck, fret by fret; where each point falls is `models/mapNeck.ts`), `tapeNeck.ts` (strips of the map taped onto a neck, in 3D: `sceneAt` says what is there at any time, by the same model; `neckShape.ts` makes the neck's solids in millimeters, `neckPaint.ts` draws the scene with WebGL 2 by hand, in plain SVG where there is none; `turning.ts`, shared with the torus, is the reader's drag, throw, zoom and keys, and the view's own buttons), `torus3d.ts` and `sheet3d.ts` (the map rolled up in 3D: `torusModel` on a surface, drawn with WebGL 2 by hand, in plain SVG where there is none; also the lookup's block `{{torus}}`), `rings.ts`, `twoRulers.ts`, `boxesFig.ts`, `gripsFig.ts`, `chordScaleFig.ts`, `addedNote.ts`, `twelveBars.ts`, `bluesBox.ts`, `bluesFit.ts`, `guideTones.ts` | One figure each (two in `boxesFig.ts`, `gripsFig.ts`), as docs/BOOK_FIGURES-III-V.md specifies it, each from the app's own code: `theory.ts` moves and dominants, `transitions.ts` pairing and numerals, `cd.ts` `vl`/`td12`, `voicings.ts` boxes, shapes and close triads, `chordScale.ts`, the blues in `theory.ts`; the platform's two new presets live in `tuning.ts` (`base`, `planks`, `forms`) |

The drawer (`kb.ts`) is the book (decision 39). Its addresses, in its history and in `?kb=`: `book:<chapter>` and
`book:<chapter>#<section>`, `book:symbols[#id]`, `book:terms[#id]` (the A–Z of terms, each article as its card),
`entry:<article>` (an article's own page), or an article's id, which `resolve` turns into the section of the chapter
that absorbs it (that chapter's top if the section is missing), or else its entry. Every link in the app (ⓘ "More",
help cards, panel terms, `[[kb:id]]`) goes through `open(id)`, so through `resolve`. Opening a section opens the
folded sections it is in, scrolls it to the top and lights it briefly; the explorer lights the section being read as
the page scrolls, and Back returns to it. The start page is the book's own opening: the contents and places to
begin. Its Markdown makes the book's links live; a heading's `{#id}` becomes its `data-sec`. `main.ts` gives the
book the level and `showIn(view, key, chord)` (`setBook`): the Key view with the chord picked (a triad on the map, any
other chord as if typed), with the neck dock opened for `neck`, or the Blues view in that root. The book is the only
part of the app that makes sound.

## 3. State and the address

- **Level, view, layers, panel sizes**, and the book's mute, math and "Open everything", are kept in the browser's
  local storage. Nothing leaves the browser.
- **The address** carries the key as `#<root 0–11><m for minor>`, with a mode of it as home after a dash (`#0-mixolydian`: G Mixolydian, the notes of C major), and a `b` after the root where the key of two names is home in flats (`#6b` G♭ major, `#3bm` E♭ minor; `#6` and `#3m` are F♯ major and D♯ minor: F371), and accepts `?view=blues`, `?chord=G`, `?row=Dm7.2_G7.2.353433_x3_C_r.4_end` (with `meter`, `bpm`, `strum=eighths`, `feel=shuffle`, `capo=2` and `title=…`; a passage with its own strum stands between `s.eighths` and `s` in the row where they are not the usual ones; from `k.Gm` on the key is G minor, in a song that changes key) (`x3` to `end`: played three times) (the Composer's timeline, as "Copy a link to it" writes it; the app keeps the song in session and local storage, `tonnetz-row`, and takes it out of the address once it is worked on (F284): each chord, its beats where not a whole bar, its shape where one was chosen; `r` a rest) with `?meter=3` and `?bpm=120` where they are not 4 and 92,
  `?note=C♯` and `?kb=<article>` (or `?kb=book:<chapter>`). It does not yet carry the level (requirement DO-7).

## 4. The knowledge base

One Markdown file per article in `src/kb/`, with front matter: `title`, `summary` (one line, shown as the
ⓘ's tooltip), `group`, and optionally `see`, `order`, `draft`. A draft is left out of the app's article map
(`kbData.ts`), so nothing lists, links or opens it until it is finished. `[[id]]` links to another article. The app
keeps its own text short and links here. An ⓘ opens its article's summary and "More"; where no article fits what it
sits beside, it carries its own title and one line, and no "More" (`info.ts`, `InlineInfo`).

## 5. The process tools (`tools/process/`, run through `bin/`)

| Script | What it does | Reads | Writes |
|---|---|---|---|
| `bin/test` | Type check, unit tests, golden check, story check; `--changed [ref]` runs only what the change since ref needs (`changes.mjs`, `test-changed.mjs`) | | |
| `bin/mutants` | The models made wrong on purpose, one fact at a time: does every part follow, and with `--checks`, do our checks notice (SAY-13) | `tests/mutants/`, `audits/theory-kept.json` | `.goal-health/mutants/` |
| `bin/noop [commit]` | Has a change left the theory alone: the models and every part asked before and after, and what they now say otherwise (SAY-14); without a commit, against the last one | `tests/mutants/ask.ts`, `tests/mutants/theoryOf.mjs` | `$TMPDIR` |
| `bin/audit` | The automated audit (AUDIT.md) | `audit.json`, the docs, the last ui-check | `.audit/audit.json` |
| `bin/ui-check` | Builds the app as a deploy would, serves that build, and walks its features in WebKit and Chromium like a user; times its speed and weight (`--dev` walks the dev server instead; `--changed [ref]` walks only the smoke set a change to the page's wiring or drawing needs; `--bisect <scenario> <ref>` finds the commit that broke a scenario, walking each with today's tools) | `tools/process/uicheck/scenarios.mjs`, `audit.json` | `.ui-check/results.json` |
| `bin/goal-health` | Scores each goal and feature; builds the dashboard | `docs/`, `audits/FINDINGS.md`, the three results above | `.goal-health/index.html` |
| `bin/release-check` | Says how far the current release is: its decisions, its tasks, the findings it must close, the last results | `docs/TASKS.md`, `audits/FINDINGS.md`, the results above | |
| `bin/shot --readme` | Takes the README's pictures anew into `docs/images/` (`readme-pictures.mjs`): the screens, and the torus rolling up as a short animation (needs ffmpeg). Run it when a release changes what they show. |
| `bin/shot` | Opens an address of the app in WebKit and Chromium, light and dark (`--type` types a chord in the Chord box first; `--click a,b,…` clicks in turn, each followed by `--wait` ms), and saves the four pictures | | `.ui-check/shots/` |
| `bin/nightly` | The night: inbox, night queue, full checks, fixes, docs review, report, tag; each model step's prompt (`tools/process/nightly_prompts/`) opens with the role and starts its judgments from `docs/MUSICIAN_BRIEF.md` (tested) | `docs/NIGHT_QUEUE.md`, `docs/FEEDBACK_INBOX.md` | `docs/NIGHTLY_LOG.md`, `reports/` |
| `bin/deploy` | Checks everything (`--quick`: the ui-check's smoke set), then fast-forwards `main` and pushes; GitHub Actions publishes `main`. A check that passed on exactly this code is not run again (`tools/process/passed.mjs`: bin/test, bin/ui-check and bin/audit note each pass, on committed code only, in `.passed.json`) | | |
| `bin/run` | The dev server, or the production build served locally | | |
| `bin/tidy` | Removes the temporary files an agent names (`tests/zz-*`, `./zz-*`), in place of `rm`, which always asks for permission | | |
| `changes.mjs` | Not a `bin/` script: sorts changed files into pure code, wiring, drawing, articles, and picks the checks each needs | `audit.json` (`ui_smoke`) | |
| `caught.mjs` | Counts the commits' `Caught-by:` lines: what caught each fix | git log | |
| `guard-bash.mjs` | Not a `bin/` script: the PreToolUse hook on Bash (`.claude/settings.json`). It refuses, with the reason, a command that would stop a batch run to ask Zahid: the sandbox turned off, `rm`, a browser tool chained to another command (CLAUDE.md, *Running commands*). Tested in `tests/guard.test.ts` | | |

`tools/process/lib.mjs` defines the docs' table formats in one place: the audit, the health score and the
unit test of the map (`tests/process.test.ts`) all read the docs through it. The result folders
(`.audit/`, `.ui-check/`, `.goal-health/`, `.nightly/`, `reports/`) are rebuilt by the tools and not kept in
git.

**The in-process checks.** What the app says is checked without a browser: `tests/panels.test.ts` renders the real chord panel (happy-dom, a dev dependency) for every swept chord of all 24 keys at three levels and runs the sweep checks (`sweepList.mjs`, shared with the browser sweep); `tests/notePanel.test.ts` does the same for the note panel (every note drawn, 24 keys, three levels) and the map drawn with Scale boundary on; `tests/panels.test.ts`, `tests/notePanel.test.ts` and `tests/textsnap.test.ts` keep the text snapshot (`snapshots/`, in git): what the chord and note panels, popups and tips say in sample keys, which a change to the words must update on purpose.

**The agreement check** (`uicheck/agree.mjs`, UXC-9) runs in the page of every scenario: before each press and key, and at the end, it
compares what the map, the neck, the panel, the Chord box and the timeline say they drew, and a scenario in which two of them part
fails, whatever it is about.

**A ui-check scenario** is a few lines in `scenarios.mjs`: its name, what a user does and sees in plain
words, the finding it is known to fail on (if any), and the walk itself. The sweep scenarios open every chord
of every swept key at the three levels once and then read that one pass: all 24 keys with `--full`, the
sample in `audit.json` otherwise. Four scenarios run at once by default (`--jobs N`), each in its own browser
context; the timed ones (`speed-*`, `idle-quiet`, `smooth-pan-zoom`, `no-growth`) run after them, alone, so their
timings are not shared with other work.

## 6. Branches and deploy

Work happens on the working branch (`next`; `key-story` until v0.1). A published version is tagged on `main` (v0.1: 2026-12-19). `main` is what is published:
`.github/workflows/deploy.yml` runs the golden check, the tests and the build on every push to `main`, and
publishes `dist/` to GitHub Pages. `bin/deploy` is the only way `main` moves.

## 7. Decisions

Each decision: what was decided, why, and what would reopen it.

### D1. A pure browser app, with no backend server (2026-12-13, feedback F5)

**Decided:** the app stays one static page. Everything is computed in the browser, nothing is fetched at run
time, and no server stands behind it. GitHub Pages hosts it as it is.

**Why:**
- **It is what the goals ask for.** Every answer is computed on the spot with no network round trip (G10:
  the slowest action takes about 50 ms today). It works offline once loaded, which a teacher in a classroom
  with poor Wi-Fi needs (G2). Nothing a user does leaves their device.
- **Nothing the app does needs a server.** The whole model is arithmetic on twelve pitch classes and a small
  lattice; the slowest whole action measured, typing a chord (which reads it, ranks its moves, finds its
  guitar voicings and draws the panel), takes about 50 ms.
- **Nothing to run.** No hosting cost, no uptime to watch, no accounts or personal data to protect, no attack
  surface. GitHub Pages serves static files only, so a backend would mean a second host, whatever else is
  chosen.
- **What comes next does not need one either:** sound (the browser's own audio engine, synthesized, or
  samples loaded on demand), building and keeping a progression (kept in the browser, shared as a link,
  exported as a file), a link that carries the whole state for a teacher, installing the app for offline use.

**What a backend would add, and what it would cost:**

| A backend would allow | It would cost |
|---|---|
| Accounts, and a user's progressions on every device they own | Sign-in, stored personal data and the duties that come with it |
| A shared library: a teacher's lessons for their students | Hosting, uptime, backups, moderation |
| A live classroom: the teacher's screen followed by the students' | A second host beside GitHub Pages, and a network round trip where it is used |
| An AI tutor (its key must stay on a server) | A bill per use, and a path for a user's words to leave their device |
| Knowing how the app is used | Tracking, and telling users about it |

**What would reopen it:** a goal that needs one of the rows above. Then the backend is added for that feature
alone, as a small service beside the static page, and the app must still work in full without it.

**To be looked at again for v0.3 (Zahid, 2026-12-31):** whether the app is also installed, as an app of its own, and whether
songs are kept on a server as well as in the browser (D15 in the roadmap). On the server he has decided: none, neither
for a teacher or a student to set up nor for us to keep; a song or a lesson is a file or a link, sent any way at all (D18). So D1
stands. Open: whether the app is also installed, and how a live lesson (D16) finds its two sides without one.

**What keeps the door open at no cost today:** state stays serializable (a key, a view, a chord, a level and,
later, a progression can be written as an address or a file), and the theory stays in pure modules with no
DOM, which a server could run unchanged.

**Held by:** requirement PLAT-5, the audit's `offline` check and ui-check's count of requests to other sites.

### D2. Speed and weight are budgeted and measured on the production build (2026-12-13, feedback F6)

**Decided:** the limits are numbers in `audit.json` (`budgets`), measured by ui-check on the same build a
deploy publishes, in both browsers, and again on a processor four times slower. Measured that day: first view
in under 0.2 s (0.25 s slowed), the slowest action 51 ms (117 ms slowed), nothing running at idle, 131 KB
shipped compressed, about 5 MB of memory and 1,730 page elements, both steady over three walks of all keys.

**Why budgets and not "as fast as possible":** a budget can fail a build. Each new feature (sound, a larger
knowledge base, a progression editor) has to fit, or load on demand.

The first load's budget is 275 KB compressed since 2026-12-30 (250 before), on Zahid's word (F290).

### D3. Anonymous visit counts (2026-12-17, Zahid)

**Decided:** the published site counts its visits with Umami Cloud, a cookieless counter: one page view per visit
and three kinds of named action (opening the book, switching to the Key or Blues view, changing the level). It sends nothing personal and nothing a user
typed, picked or played, and sets no cookie, so no consent banner is needed. The app's address holds the key, the chord and the progression, so it is
not sent: the count carries the page's bare path. It is the one exception to D1's "no
network use": `src/view/analytics.ts` loads it only when the page is served from the published host, so local
runs, tests and the ui-check send nothing; the audit's `offline` check allows that host in that file alone
(`audit.json` `allowed_hosts`). Google Analytics was considered and set aside: it sets cookies, which in the EU
and UK need a consent banner, and its script is many times larger.

**Styles before the start (2026-12-30, LAYOUT-22):** Safari runs a module without waiting for a style sheet that comes late. The
build (`vite.config.ts`) puts the sheets first in the page and a plain script after them, which every browser holds until
they are in, and with it the app. Not an `await` in the app: that cuts it into twenty files, 8 KB more on first load.

**Feedback (2026-12-18, F76):** the Feedback link (`src/view/feedback.ts`) opens Zahid's Google Form in a new tab,
filled in by its address with what the user is looking at and the app's version (`__BUILD__`, the package version and
commit, set in `vite.config.ts`) and browser. It is a link the user follows, not network use by the app: nothing
reaches the form until the user submits it. The audit's `offline` check allows `docs.google.com` in that file alone, and `github.com`, for the Contribute link beside it (F273).

### D4. A note is its fret, so the map is a torus (2026-12-22, Zahid, feedback F87)

**Decided:** the identity of a note, everywhere in the app, is its fret: one of twelve. A lattice point (a, b) is the
note (7a + 4b) mod 12 (SPEC §2). The key corrects the spelling and never the identity.

**What follows, by arithmetic:** two points are one note exactly when they differ by a combination of (4, −1), four
fifths against a major third (81/80 in pure tuning), and (0, 3), three major thirds against an octave (128/125). Their
determinant is 4·3 − (−1)·0 = 12, so the plane folded along both is a torus of 12 notes and 24 major and minor triads.
The map draws the whole of it, laid flat (F97): each chord at its three places, the key's own part bright.

**Rules:**
1. Notes and chords are compared by fret (and a chord's root and kind), never by lattice point or by name.
2. A copy is the chord itself: any of them can be picked, and the pick, its badges and its moves are drawn there, once. A
   drag brings any part round, so marking the others would only repeat it (F96, F97). On the circle of fifths, which
   does not go round, both places of a chord are marked.
3. Near is near on the torus: a move's other chord is drawn next to the one picked, at its nearest copy, faded or past the
   edge drawn (the view slides just enough to show it). What is lit past the edge is drawn and named like the rest.
4. Every number on the main screen is counted on the frets (VL, TD₁₂), so it is the same for every copy.
5. Pure tuning (pure TD, a point's pure pitch, the lengths the map is drawn at) is a separate reading of the point,
   labeled as pure. There, and only there, two copies differ, by a comma.

**What would reopen it:** an instrument or a tuning with more than twelve notes to the octave.

**Held by:** requirements MODEL-6, MODEL-8, MAP-16 and MAP-18.

### D5. A move belongs to its chords; the key says what it means (2026-12-22, Zahid, feedback F93)

**Status:** built 2026-12-23 (C2). `readIn` (`chordRead.ts`) reads "Where it goes" and "What leads here" from one
relation, made once per key and level: every chord's own reading (the tables in `transitions.ts`, its notes' pulls), and
the links of the library's progressions. `tests/progressions.test.ts` holds it both ways in 24 keys, and against
`tests/stock-moves.txt`, a list of the changes players make that is kept apart from the library.

**Decided:** what the app says about moves is built in layers, each reading only the ones under it.

| Layer | Holds | Knows the key? |
|---|---|---|
| Ground | Notes as frets, chords (a root, a set of notes and a bass), distances (VL, TD₁₂) | no |
| Moves | From the notes of two chords: what is held, what moves; smoothness (P, L, R, half-step moves, mediants); pull, a closed set of kinds: a dominant (triad, 7th or sus) down a 5th, its tritone substitute, a leading-tone chord (°, °7, ø7), an augmented triad (each of its notes up a half step to a root: C+ to F, A, D♭), a suspension to its own chord, a common-tone °7 (C°7 → C) | no |
| Key | For a move in a key: numerals, spelling, job, name, order; the moves that have a job only in a key (ii → V, V → vi), by mode and numerals | yes |
| Practice | A catalog of progressions in common use, each once, as a chain of numerals with its mode, name, style and level (ii–V–I, V–IV–I, i–♭VII–♭VI–V, the i–IV vamp, iv–♭VII7–I). Its moves are read off the chain, link by link | yes |
| Level | How many are shown, and in what words | reads the rest |

**Rules:**
1. **The moves layer takes no key.** Its functions have no key among their arguments, so no key can hide what they find.
2. **The key and practice layers add and annotate; they return every move they were given.** A move with no job in the
   home key keeps its plain name, or is named in the key it belongs to.
3. **Two halves, one set of facts.** A chord's view has what it does *in the key* (role, next, before, stand-ins, progressions,
   cadences, the keys that hold it), read from the key and practice layers and from the pulls that land on a chord
   of the key; and what it does *on its own, in any key* (pulls, smoothest moves, the same root), read from the moves
   layer alone and the same in all keys. "Next" and "Before" are one relation read from either end. A step in the first
   half that is also in the second carries its mark. Neither half has rows or filters of its own.
4. **Every move carries its reason as data** (pull, job or use), and one that is there by use names its progression
   (C → A7 opens I–VI7–ii–V). Root motion alone, or both chords being in the key, is no reason.
5. **A sentence carries the condition it is true under.** Where that fails the sentence is dropped and the move stays.
   A 7th chord takes its triad's moves where its job is the same (Am7 → D7 is the Dorian vamp as Am → D is); where the
   7th changes the job it does not (Gmaj7 has no tritone, so it takes none of G's cadences).
6. **A chord is a root, its notes and its bass.** C6 and Am7 have the same frets, so their notes move alike; their jobs
   differ. Where a move is defined by its bass (the Neapolitan 6th, a passing °7), the move says so.
7. **The order is one stated rule, in tiers.** For a chord of the key: the key's own V7 into its home, and a dominant 7th
   that is in the key; the key's other moves; secondary dominants and borrowed chords; moves of one style; moves to
   other keys. For a chord from outside: its way back into the key first (B♭7 → C before B♭7 → E♭; F7 → C before
   F7 → B♭), then its own pull; it may have no way back, and then says none. The order within a tier is written once,
   in the data. (This replaces "a chord's own dominant 7th first", F46.) Among the key's own moves (F120): one with a
   name of its own, in use in a progression or a cadence, then the other named ones; then the way that surprises; then
   those known only from a progression; a diminished or augmented triad last. "In use" is read off the whole library, so
   a list keeps its order from level to level.
8. **A pull can go unused.** In the blues C7 is home. The Blues view reads the same layers with the blues' progressions
   first; the Key view keeps the order of rule 7 and tags them.
9. **Smoothness alone puts no move in "Next" or "Before".** A move that is both smooth and has a job (C → Am) shows in both
   halves, under one name.
10. **A level takes whole tiers, never a count,** so the two lists agree at every level. A long list shows its first rows
    and opens on a click.
11. **The home key is the user's.** Following a move out of the key changes no setting; the app says which key it leads to.
12. **What is heard is what is said.** When a move is played (DO-5), each voice moves as its line says.

**Moves toward another key,** by level. Beginner: a chord from outside shows where it pulls and its way back to the
key. Intermediate: also one line for the chord's job in a nearby key (one accidental away at most, the closely related
keys): "Am is also ii in G: Am → D7 → G". Advanced: also every move of the chord's own, and the chords that turn
(a °7's four homes, the German 6th as a V7).

**Modes:** the catalog's progressions carry their mode from the start, so that a mode can be home (D6) without a second
catalog.

**What would reopen it:** a move players use that has none of the three reasons, or a list so long that no order helps.

**Held by:** requirements THEORY-10 to THEORY-15, PANEL-5.

### D6. One home, a note and a mode, for the whole screen (2026-12-22, Zahid, feedback F100)

**Status:** built 2026-12-23 (milestone C3): `modes.ts`, and `Key.mode` / `Home` read by every view. The setting waits, kept,
while Beginner or the Blues view is shown.

**Decided:** the app has one home: a note and a mode, one of six (major is Ionian, minor is Aeolian). The map, the
neck, the chord's view, the key's view and the title read it; no view holds a mode of its own.

| | A chord's scale (G7 picked in C major) | A mode as home (G Mixolydian chosen) |
|---|---|---|
| Home, the star | C | G |
| The seven notes and their spelling | C major's | the same |
| Numbers on the map and the neck | from C; the neck's chord from its root, as now | from G: 1 2 3 4 5 6 ♭7 |
| Numerals, roles, progressions, cadences | C major's | the mode's: G is I, F is ♭VII, Dm is v |
| Distances "from home" | from C | from G; between any two chords, unchanged |
| The mode's button | outlined: this chord's scale | pressed |
| The map's title | C major | G Mixolydian, the notes of C major |
| Tonal facts in popups | C major's | none: they are written for major and minor |

**Rules:**
1. Picking a chord never moves home. Choosing a mode does, and keeps the chord picked and the move shown (a move that is none of the chord's in the new home
   goes: its name would not hold there).
2. The key's button brings its own major or minor back, and keeps them too.
3. A Aeolian and A minor are one state, and C Ionian and C major.
4. A mode's progressions use the chords that hold its own note (Dorian i–IV, Mixolydian I–♭VII–IV, Lydian I–II, Phrygian
   i–♭II). Locrian's home chord is diminished: it is a scale on the neck, not a home, and a line there says why.
5. Modes are from Intermediate, as now.
6. The locked geometry and distances do not change: a home is one of the 24 the numbers already exist for.

**What would reopen it:** scales that are no mode of the major scale as home (harmonic minor's modes).

**Held by:** requirements THEORY-16, MAP-19.

### D7. The map on the main screen stays SVG; WebGL is for what needs a third dimension (2026-12-27, feedback F249)

**Asked:** whether the main map should be drawn with WebGL too, for smoother movement, now that every current browser has it.

**Decided:** no. WebGL 2 can be relied on, but the main map would lose more than it gains:
- **Text.** The map is mostly names. SVG draws them as sharp as the page's own at every zoom; a WebGL map has to carry its
  own letters as pictures, softer when zoomed.
- **Reach.** Each chord and note is a real element: a click, the keyboard, a screen reader, the browser's own search and
  the tests all find it. In WebGL each of these is built again by hand.
- **Size of the job.** 72 triangles and 52 notes are little for either. What made movement stutter was drawing the map
  again at each frame, not SVG: moving what is already drawn (`handle.bend`, the view box) keeps even frames, on a
  processor four times slower too (`ui-check: circle`, `key-slide`).

The 3D torus is the other case: it bends in space, is turned by hand, and is looked at more than read. It is WebGL, in the
book, written by hand (no library), fetched with the book.

**What would reopen it:** a map of thousands of shapes, or a movement of it that cannot keep even frames.

**Held by:** requirements MAP-5, MAP-11, KB-22.

### D8. One owner for each thing, and one way down: map, instrument, Composer (2026-12-31, Zahid, feedback F319)

**Why:** most of the serious faults found in the Composer had one cause: two parts of the app each decided the same thing, and
then differed. The song went on calling a chord chosen after another was chosen on the map; a C chord put on the strings by
hand in F♯ major was B♯; a file and the neck named one shape two ways. Mending each case left the next one open.

**Decided:** music's own order. What a chord is, then how it is held, then when it is played.

| Layer | It alone decides | It takes from above |
|---|---|---|
| **Home** (D6) | the key or mode every view counts from | nothing |
| **The map** | what a chord is: its notes and its one name in the key (`chordText.ts`, `naming.ts`); which chord is at hand (`hold` in `main.ts`), and which it goes to | home |
| **The instrument** (the guitar, `instrument.ts`, `capo.ts`, the neck) | the shape a chord is held in, and with the capo what sounds | the chord |
| **The Composer** (`song.ts`, `composer.ts`) | order, bars, beats, repeats, strum, tempo | the chord by its name, and its shape |

**Rules:**
1. A change goes down: first the chord, then its shape, then the song. The song takes a chord; it never makes one.
2. A change that begins lower is asked of the layer above and comes back down. A finger moved on the neck gives other notes: the
   map names them, and the neck draws the chord so named. A file's notes are named by the same reader.
3. A view keeps no copy of what another owns. The mark on the song's chord is read off the chord at hand at each change; while
   another chord is at hand the song marks its place quietly and claims nothing.
4. A song has many chords, some in keys of their own. What it keeps of each is a record, name, shape and key, as the layers above
   gave it. Chosen or played, it goes back up: home to its key, the map to its chord, the neck to its shape.
5. What the user types keeps its letters (SPELL-1): the name is theirs.

A second instrument (a keyboard, D14 in the roadmap) takes the guitar's place in the third row, and nothing else changes.

**What would reopen it:** several parts at once (D11 in the roadmap), where more than one instrument holds the chord.

**Held by:** UXC-9; `tests/layers.test.ts` (on the code: who may lean on whom, one setter, one namer), `tests/naming.test.ts`, and the
agreement check in every ui-check scenario.

### D9. One set of models, and one owner for what is said of a chord (2026-12-31, Zahid, feedback F335, F337; before v0.2)

**Why:** five tables each knew a part of what a chord does in a key (its job, its cadence, its scale, its way home), each written for kinds of chord, and a
new home, a mode, or a new kind of chord had to be taught to every one. Measured before the change: whether a chord is in the key was decided by the
letters it is written with, so what was said changed with the key's spelling. Of 5,184 lists of moves compared between keys, 1,551 differed
(D♭ major, D♯ minor and G♯ minor lost real moves). After it, none does.

The layer under it had the same fault in small: about twenty files held a table of the twelve note names, and the tables disagreed (G♯ here, A♭ there); 24 wrote out the major or
the minor scale; 11 listed the numerals; the book had its own tuning, octaves and numerals.

**How it works,** pure, and each step leans only on the one before:
0. **The models under it** (`note.ts`, `scales.ts`, `numerals.ts`, `pitch.ts`, `chordTypes.ts`, `chordText.ts`): a name, a spelling in a key, a scale, a register, a chord. With `naming.ts`, `voicings.ts`,
   `grips.ts` and `instrument.ts` they answer: what is this called here, how is it written, where does it lie, what does it sound.
1. **Facts** (`facts.ts`): every note is counted in half steps from home. From that alone: whether a chord lies in the key, its job, whether it is home, whether it
   acts as a dominant, and why an outside chord is there (borrowed, a dominant of something, a tritone substitute …). No fact asks how a key is spelled.
2. **Names of moves** (`moves.ts`): a register. Each name stands once, with the condition on the two chords that makes it true, its plain wording for a Beginner, and what kind
   of move it is (it closes, it pulls, it is a substitute). A view asks the register what a move is; it never reads the words of a name.
3. **One door** (`shown`): every row of moves passes it on the way to the screen. A name whose condition fails for these two chords is replaced by what is true of them, the motion of the
   roots.
4. **Words:** the panel, the map's tags, the neck, the two-chord page, the Composer and the Blues put the facts in sentences at the reader's level, and decide nothing.

**Asked by writers too:** `bin/ask Fm6 in C` (a chord, a move, a note, a shape, a key) prints what the models say, and an article, a chapter or a tip is written from that, not from memory.
`tests/truthBook.test.ts` then reads the book and the articles back: each claim a machine can settle is worked out again.

**Held by:** SAY-10 (`tests/layers.test.ts`, `tests/models.test.ts`, `tests/truthBook.test.ts`), SAY-8 (`tests/layers.test.ts`: each fact in one place, no view that matches the words of a name, one door) and SAY-7 (`tests/truth.test.ts`, `truthFacts.test.ts`,
`truthWay.test.ts`), which work out each claim a second time by arithmetic of their own, whoever decided it. A short sample runs each time; `TRUTH=full` walks everything.

**Nothing in the models changes while the app runs** (SAY-11; as the app is developed they change freely): every table and every kept answer is frozen (`fixed.ts`), and a caller that tried to change one would stop with an error. What is
kept is only an answer already worked out (a chord's usual shape), which hangs on the question alone. So any number of views can ask, in any order, and there is no lock and no queue: a model is a
function in the page, not a service. Measured 2026-12-31: a chord read in 13 µs, named in a key in 36, its job in 2, its scale in 37; its usual shape in 0.7 ms the first time (2.5 at worst), then
at once. An action has 100 ms (PERF-2).

**What this guarantees for what is added later, and what it does not** (F342, 2026-12-31):

| | Held how |
|---|---|
| A name, a spelling, a numeral, a fact, a pitch or a shape asked of the models is the same wherever it appears | By construction: one function answers |
| No code keeps a copy of its own, in any folder of the app (SAY-12, a hard rule) | By `tools/process/theoryCopies.mjs`, run by `tests/theoryCopies.test.ts` and `bin/audit`: it reads the code's structure and finds every table, list, set of rows or pattern made of notes, degrees, numerals, chord types, modes or half steps. Each is gone, or on record with its reason (`audits/theory-in-code.json`); one that must be written out (a shape, the notes a sound plays) names its chord and is held to the models. A single fact worked out in a line of arithmetic is not a table: `tests/layers.test.ts` knows the usual ones, and a reader the rest |
| Every part follows the models, in fact and not only by reading its code (SAY-13) | By trial: `bin/mutants` makes one fact of the models false at a time (`tests/mutants/mutants.mjs`), builds the app with it, and asks every part what it was asked before. What goes on saying the old thing is a copy, or is on record with its reason (`audits/theory-kept.json`, with the number of answers, so that one more is a new fault). With `--checks` it also runs our own tests on each false model: one of them must fail. Not asked there: the Composer's own page, which a browser walk covers |
| A change not meant to touch the theory touches none (SAY-14) | `tests/noop.test.ts` holds a fingerprint of the theory in some 3,000 answers (`snapshots/theory.txt`), apart from their wording; one that is meant is accepted with its reason, and `audits/theory-changes.json` keeps which parts it touched. The text snapshots hold the wording; this holds what is claimed |
| The models can change as the app is developed, and nothing goes on saying the old thing | Code asks at run time. Sentences written by hand: `snapshots/models.txt` holds what the models answered about each chord, key and blues when they were written; when an answer changes, the test lists it and every sentence that names it, to be read again |
| What the models say is true | By the second reckoning (`tests/truth*`, `models`, `bluesTruth`), for every chord type, root, key, mode and blues they walk. A new kind of chord or fact needs its own check added |
| A hand-written sentence, in the book or an article, was checked when it was written | By `tests/statements.test.ts`: every chord and scale it spells has the models' letters; a sentence new or changed, by a person or a model, fails until its basis is recorded (`audits/statements.json`), and one the models contradict cannot be recorded |
| A hand-written sentence is true | By machine, only its claims in a form the reader knows (notes of a chord, a numeral, a ratio, a grip). The figures' numbers have tests of their own. Of the book's and the articles' sentences most have no such claim, and stand on derivation, a looked-up source and a person's read |
| The progressions, the songs, what a style uses | Data and practice, looked up; each listed once |
