# Tonnetz: features (the map)

How each capability is made of features, and which requirements specify each feature:

**goal → capability → feature → requirement → test**

- **Goals** and the capabilities that serve them are in [GOALS.md](GOALS.md).
- **Requirements**, with their goals, priority, status and tests, are in [REQUIREMENTS.md](REQUIREMENTS.md).
- **This file** says which features each capability has and which requirements belong to each feature. A
  feature's status and tests come from its requirements, so they are not repeated here.

`bin/goal-health --features` prints this map with each feature's score and test results per browser. It reads
these tables, so keep the format exactly.

**Rules:**
- Every requirement belongs to at least one feature. A requirement can belong to more than one.
- Every feature has at least one requirement. A feature with none is not specified: it gets requirements or
  is removed.
- Feature names are unique across the file: short, lower case, with hyphens.
- The headings are the capabilities in REQUIREMENTS.md, by the same code.
- "Where" names the code that carries the feature today ([ARCH.md](ARCH.md)).

---

### THEORY — What the app says about harmony holds

| Feature | What you can use | Requirements |
|---|---|---|
| numerals | Every chord's numeral in the home key (`transitions.ts`, `chordPanel.ts`) | THEORY-1 |
| function-and-role | A chord's function in the key, and a note's scale-degree name and tendency (`chordPanel.ts`, `notes.ts`); the notes' private roles are not shown | THEORY-2 |
| resolutions | "Where it goes": cadences and resolutions, the commonest first (`resolutions.ts`) | THEORY-3 |
| voice-moves | The line under each move: which notes stay, which move and how far (`transitions.ts`, `lineDiagram.ts`) | THEORY-4 |
| chord-types | The chord types on a root: notes, intervals, a one-line description (`notes.ts`) | THEORY-5 |
| one-step-moves | Parallel, relative and leading-tone moves, and the chromatic moves (`theory.ts`, `resolutions.ts`) | THEORY-6 |
| keys-with-chord | "Keys with this chord", relative and parallel keys (`theory.ts`) | THEORY-7 |
| chord-scale | A chord's scale in the key, its tensions, avoid notes and upper triads (`chordScale.ts`) | THEORY-8 |
| note-facts | What a note is in the home key (`notes.ts`) | THEORY-9 |
| moves-any-key | The moves of a chord, the same in every key, with what the home key and practice say of them (agreed, not yet built: ARCH D5) | THEORY-10, THEORY-11, THEORY-12, THEORY-13, THEORY-14 |
| outside-words | The word that says why a chord from outside the key is there (not yet built) | THEORY-15 |
| one-home | A key or a mode as home, one for the whole screen (not yet built: ARCH D6) | THEORY-16 |

### SPELL — One spelling rule

| Feature | What you can use | Requirements |
|---|---|---|
| spelling | Notes and chords spelled by letter and interval, and shown as typed or clicked (`theory.ts`, `chordText.ts`); the one key of two names, F♯ and G♭ major, by the song's own (`scales.ts`, `homeMap.ts`) | SPELL-1, SPELL-4 |
| players-spelling | Chord names as players write them, one name per chord (`transitions.ts`, `halfSteps.ts`) | SPELL-2 |
| how-to-spell | How to spell a triad: the letters, then the frets (Chapter 10, `#spelling`) | SPELL-3 |

### MODEL — The app's own model, locked and labeled

| Feature | What you can use | Requirements |
|---|---|---|
| locked-map | The map's geometry, numbers and labels (`src/core/`, SPEC.md, `golden/`); TD₁₂, the distance on the frets | MODEL-1, MODEL-2, MODEL-6, MODEL-7 |
| fret-identity | A note is its fret, so the map is a torus: the bedrock every view stands on (ARCH D4, `copies.ts`) | MODEL-8, MODEL-6 |
| physics-port | The key-story physics (`src/core/physics.ts`) | MODEL-3 |
| read-only-sources | `reference/` and `golden/`, bundled at build time and never edited | MODEL-4 |
| own-model-labels | TD, TD₁₂, the bands and coined names said to be the app's own | MODEL-5 |

### SAY — It says less rather than something wrong

| Feature | What you can use | Requirements |
|---|---|---|
| unnamed-chords | Notes that spell no named chord: shown, and nothing claimed (`chordText.ts`, `chordPanel.ts`) | SAY-1 |
| unreadable-input | Text that is not a chord: refused with the reason (`chordText.ts`) | SAY-2 |
| statements-in-scope | Each line shown only for the chords it is true of: worked out from the notes in one place (`facts.ts`), each name of a move with its condition (`moves.ts`), and held against a second reckoning for every chord, key and mode | SAY-3, SAY-7, SAY-8, SAY-9 |
| one-set-of-models | The same name, spelling, numeral, scale and pitch for a thing wherever it appears, in the keys, in the blues and in the book (`src/models/`, `bin/ask`) | SAY-10, SAY-11, SAY-12, SAY-13, SAY-14 |
| convention-said | Conventions and competing explanations marked as such | SAY-4 |
| clean-sources | No book, private notes or developer path in the app's text; quoted notes checked first; no claims about hearing or frequency | SAY-5, SAY-6 |

### LVL — Three levels

| Feature | What you can use | Requirements |
|---|---|---|
| level-switch | The Beginner / Intermediate / Advanced switch in the header (`main.ts`) | LVL-1, LVL-2, LVL-5, LVL-6 |
| beginner-words | Beginner in plain words everywhere | LVL-3 |
| advanced-terse | Advanced as the professional's compact view | LVL-4 |

### DO — Learning by doing

| Feature | What you can use | Requirements |
|---|---|---|
| click-to-ask | Click a chord or a note and read the answer in the home key (`mapView.ts`, `chordPanel.ts`, `notePanel.ts`) | DO-1 |
| move-preview | A move drawn on the map and the neck (`panel.ts`, `lineDiagram.ts`, `neckDock.ts`) | DO-2 |
| chord-box | The box that reads a typed chord symbol or note list, a slash chord as the chord it makes on its bass (F/G as G9sus4) (`chordText.ts`) | DO-3 |
| click-shows | A quick look: one click shows, a double click or Go goes, in every tab (`panel.ts`, `progRow.ts`) | DO-9 |
| build-chord | A chord from clicked notes, and its other name (`chordBuild.ts`) | DO-10 |
| any-move | A second chord in "To": the move there from the chord on display, and swapped (`chordBuild.ts`) | DO-11 |
| move-distances | How far a move goes, by VL and TD₁₂, on its card (`cd.ts`, `main.ts`) | DO-17 |
| chord-boxes | The chord on display and the one to go to, each in its box, typed, clicked or built (`main.ts`) | DO-13 |
| bass-note | The chord's lowest note chosen over the neck, and its inversion in the panel (`neckDock.ts`, `chordPanel.ts`) | DO-12 |
| first-step | What a first-time visitor sees | DO-4 |
| sound | Hearing a chord, a move, a progression; in the book, sound the reader starts | DO-5, DO-8, DO-31 |
| composer | The user's own progression in time: a timeline of chords, shapes and bass line to build, hear, loop, move to another key and keep (`song.ts`, `composer.ts`, `play.ts`, `strum.ts`) | DO-6, DO-14, DO-20, DO-21, DO-32, DO-33, DO-34, DO-35, DO-36, COMP-4, COMP-7 |
| guitar-sound | The Composer and the progressions on a recorded guitar: nylon, clean electric, jazz electric (`guitars.ts`, `play.ts`, `chuck.ts`) | DO-8, DO-5, DO-42 |
| composer-song | A whole song: passages repeated a set number of times, and rows as on a page (`song.ts`, `composer.ts`) | DO-18 |
| composer-type | Chords typed in a row, with bars and beats, as a chart is written (`typed.ts`, `composer.ts`) | DO-37 |
| composer-passage | Several chords in a row chosen and worked on as one (`song.ts`, `composer.ts`) | DO-24 |
| hear-change | The change from one chord to another, heard (`hear.ts`) | DO-26 |
| chord-stays-key | The chord chosen heard from another home; any chord made home (`main.ts`) | DO-27 |
| capo | A capo on the guitar, or its strings tuned down: the same shapes sounding higher or lower, or the same sound from easier shapes (`capo.ts`, `composer.ts`, `play.ts`, `neck.ts`) | DO-38 |
| chart-page | The song as a chord chart, to print or read (`chart.ts`, `chartPage.ts`) | DO-39 |
| songs-kept | The user's songs kept by name in this browser: a title, a new song, the others to open again (`shelf.ts`, `composer.ts`) | DO-40 |
| songs-file | All the songs in one file of the user’s own, and back from it in any browser (`shelf.ts`, `download.ts`) | DO-41 |
| composer-save | The song as a file for Guitar Pro, notation programs and any music program (`files.ts`, `score.ts`, `guitarpro.ts`, `musicxml.ts`, `midi.ts`) | COMP-9 |
| composer-open | A song from Guitar Pro or a notation program opened in the Composer: its chords (`openFile.ts`, `sheet.ts`, `sheetXml.ts`, `sheetGp.ts`) | COMP-10 |
| composer-keys | A song that changes key: each passage read from its own home, set by the user or offered from a file's chords (`songKeys.ts`, `song.ts`, `composer.ts`) | COMP-11 |
| try-a-song | A song guitarists know, put in the Composer by one press, to hear and see the app at work (`demo.ts`, `composer.ts`, `main.ts`) | COMP-12 |
| tour | The demo: a song with a chord missing, to find, hear and change, and from there into the panel, the move and the neck (`tour.ts`) | USER-4 |
| composer-push | A chord comes in half a beat early, on the “and” (`song.ts`, `composer.ts`, `play.ts`) | DO-30 |
| let-go | The chord or note chosen, clicked again, is let go: map, circle, Composer (`main.ts`, `composer.ts`) | DO-29 |
| what-fits | What else fits between two chords of the timeline, each with its reasons, heard in place (`fits.ts`, `composer.ts`) | COMP-8 |
| composer-chord-menu | The chord chosen in the Composer: a menu on it with its length, moving, splitting, repeating (`ctxMenu.ts`, `composer.ts`, `song.ts`) | DO-25 |
| right-click | A menu where the pointer is, on the map's chords and notes and the Composer's chords (`ctxMenu.ts`, `menu.ts`, `main.ts`, `composer.ts`); the browser's own stays away (`systemMenu.ts`) | DO-23, DO-28 |
| dock-stack | The Composer over the neck, each folding by itself (`main.ts`) | DO-16 |
| space-plays | Space plays and pauses the Composer from anywhere (`spaceKey.ts`, `main.ts`) | DO-19 |
| add-anywhere | A + on the map's picked chord and on the neck's shape; the chord chosen on the timeline chosen everywhere | DO-15 |
| whats-new | The release log, what is new shown once to someone coming back, the known issues, and the user's privacy (`RELEASES.md`, `releases.ts`) | DO-22, PLAT-6 |
| share-link | An address that opens exactly this state | DO-7 |

### NECK — The neck and its boxes

| Feature | What you can use | Requirements |
|---|---|---|
| neck-dock | The fretboard under the map, drawn as a guitar's (its fret markers, strings and frets): the scale, its modes, the chord (`neckDock.ts`, `neck.ts`); beside it, what it shows: Scale and Chord as tabs, each with its controls and its words | NECK-1, NECK-3, NECK-5, NECK-6, NECK-9, NECK-7, NECK-8 |
| box-shapes | The five boxes, each naming the shape of the chord in it, "Em shape" for a minor chord (`voicings.ts`, `neck.ts`) | NECK-2 |
| key-strip | The modes, grouped, beside the key's button in the header, and the notes and intervals of any key, mode or scale on pointing at it; in the Blues, its scales (`neckDock.ts`, `scaleTip.ts`, `main.ts`) | MAP-29 |
| box-repeat | A 22-fret neck whose boxes come again 12 frets up wherever they are whole, each with its own button (same name and number) (`voicings.ts`, `neck.ts`, `neckDock.ts`) | NECK-4 |

### VOIC — Voicings a hand can play

| Feature | What you can use | Requirements |
|---|---|---|
| neck-pentatonic | The scale on the neck full, or the pentatonic in it, marked on the map too (`neckDock.ts`, `mapView.ts`) | NECK-10 |
| neck-minor | The scale on the neck following the chord (harmonic minor over V7), the raised 7th ringed on neck and map, and a chord's own scale (`neckDock.ts`, `voicings.ts`, `mapView.ts`) | NECK-11 |
| neck-compare | Two chords, each in its own voicing, full or as triads, or two scales, any key or mode, side by side on the neck, and only what changes; what is only looked at has a ✕ (`neckDock.ts`, `main.ts`) | NECK-12, NECK-13, NECK-19 |
| neck-transition | Two chords' shapes on the neck at once, which finger goes where, and what the voices do (`neckDock.ts`, `shapeMoves.ts`) | NECK-14 |
| neck-card | Each chord on the neck: a card with its bass, shapes and notes, by its arrow or a right click, and a button that plays the shape shown (`neckDock.ts`, `menu.ts`, `play.ts`) | NECK-15, NECK-16 |
| neck-grip | A chord put on the strings by hand, or a shape changed, named as it changes, with the player's own fingers (`gripEdit.ts`, `gripRead.ts`, `myFingers.ts`) | NECK-17, NECK-18 |
| chord-shapes | A chord's shapes in each box, the standard one first (`voicings.ts`, `chordShapes.ts`) | VOIC-1, VOIC-2 |
| fingerings | Which finger goes where (`voicings.ts`) | VOIC-3, VOIC-5 |
| close-triads | A chord's triads on every string set (`voicings.ts`, `neckDock.ts`) | VOIC-4 |

### BLUES — The blues

| Feature | What you can use | Requirements |
|---|---|---|
| twelve-bar | The Blues view: 12 bars, three dominant 7ths, any root (`bluesPanel.ts`) | BLUES-1, BLUES-5 |
| blues-forms | The 12-bar form and its variants, heard and put in the Composer; the moves with an add button (`bluesForms.ts`) | BLUES-6 |
| blues-boxes | The Chord and To boxes, building a chord, Back and Forward in the Blues, told in its own terms (`bluesChords.ts`, `main.ts`) | BLUES-7 |
| blues-notes | A note or chord clicked in the Blues view, counted from the root (`bluesContext.ts`) | BLUES-2 |
| blues-licks | Bends, curls and slides over each chord (`models/blues.ts`) | BLUES-3 |
| guide-tones | The guide tones' moves between the three chords (`bluesMoves.ts`) | BLUES-4 |

### INFO — Quick answers where you are

| Feature | What you can use | Requirements |
|---|---|---|
| info-popup | The ⓘ beside a term: answer, fact, "More" (`info.ts`) | INFO-1, INFO-2, INFO-3 |
| help-cards | The help mark on the map and on the neck: articles and a tip, and in Safari what to do when it loses its sound (`guide.ts`) | INFO-4, DO-8 |
| tooltips | What a hover says before a click | INFO-5 |

### KB — The knowledge base

| Feature | What you can use | Requirements |
|---|---|---|
| kb-drawer | The knowledge base is the book (decision 39), a tab of the right panel, always there (F225), with Reading and Contents tabs, its text at the panel's size; a drawer over the app, from an icon on the map, only in a window with no side panel; opening where the reader left it (F61; first time, on the book's own start page), with the book's explorer on the left (chapters, the open chapter's sections, the lookup) and a search of the book's text, sections and terms (`kb.ts`, `sections.ts`) | KB-1, KB-5, KB-13, KB-16, KB-17, KB-18, KB-19, LAYOUT-18 |
| kb-links | Every link in the app (ⓘ "More", help cards, panel terms, `[[kb:]]`) lands on the section of the book that tells it, or the term's entry in the lookup (`kb.ts` `resolve`, `sections.ts`) | KB-12 |
| kb-articles | The articles themselves (`src/kb/*.md`) | KB-2, KB-3 |
| learner-path | The articles each level is led to (`guide.ts`) | KB-4 |
| book | The book: its contents, and chapters with interactive figures and sound, read in the drawer; "Show me" on the map, the neck or the Blues view (`src/book/`) | KB-6, KB-10, KB-20, KB-21 |
| book-levels | The book's levels in the flow: marked sections folded to a teaser above the reader's level, the math on request, "Open everything" (`render.ts`, `prefs.ts`) | KB-7 |
| book-frame | A chapter's frame: You'll need, After this you can, kind labels, the worked example, Try it, key terms (`book.ts`, `render.ts`) | KB-8 |
| book-lookup | The lookup: a term's card in place, "Reading the symbols" (its tables), the A–Z of terms, "The intervals at a glance" (`lookup.ts`, `card.ts`) | KB-9 |
| book-figures | Part I's figures and sounds, Chapters 2 to 8: two notes and their beats, the roughness curve, the platform, the triad's family, the 2s folded out, the ruler, the open strings, the twelve ties and their steps, the comma loop, the price list, the walk, the window, pieces of the map and the intervals at a glance (also the lookup's entry); sounds of several notes, a glide, a held drone with its stop (`figures/`, `tuning.ts`, `listen.ts`, `sound.ts`) | KB-6, KB-11 |
| book-figures-2 | Part II's figures and sounds, Chapters 9 to 13 and Breakout A: the key built from three chords, the scale on one string, chord grids with marked notes, the key's chords and its diminished chain, two homes, the functions, a move and the minor key's three endings, a chord with its 7th, the minor key's two switches, the platform's Part II presets, the ring of 5ths; chords strummed on the frets (`figures/partTwo.ts` and its figures, `keyTheory.ts`, `listenTwo.ts`) | KB-6, KB-14 |
| book-figures-3 | The figures and sounds of Parts III to V and the breakouts (Chapters 14 to 22, A, B): the flip of a chord's triangle, the move diagram, the triads on a string set, the dominant of each chord, the shared tritone, the chords by notes kept, the two rulers, the five boxes and one box, the chord in each box, the chord scale, the added note, the upper triads, the 12 bars, the blues box (built, bends), the fit of each note, the guide tones; the platform's forms of C and its A7; fifteen play buttons, a held note ringing while another moves and the curl's late glide (`figures/partThree.ts`, `partFive.ts`, `listen35.ts`) | KB-15 |
| book-torus | The whole map rolling up into a tube and then a torus, in 3D, turned by hand (`figures/torus3d.ts`, `sheet3d.ts`), offered by the ⓘ of the circle of fifths | KB-22 |
| book-tape-on-neck | A strip of the map torn out and taped onto a maple neck in 3D, one fret at a time, then the two top strings tuned, and each triangle's inversion (`figures/tapeNeck.ts`, `neckShape.ts`, `neckPaint.ts`, `turning.ts`, `models/mapNeck.ts`) | KB-23, KB-24 |
| book-neck-moves | The moves on that neck: an arrow up the strings by 4ths, by major 3rds and by 5ths, seen on the neck and the map and heard, before and after the tuning, with a link to how to tell a 4th from a 5th (`figures/tapeNeck.ts`) | KB-26, KB-27 |
| book-space-view | The book's 3D drawings turned, zoomed, moved along and reset, by mouse, touch, trackpad and keys (`figures/turning.ts`) | KB-25 |

### PANEL — The chord look-up

| Feature | What you can use | Requirements |
|---|---|---|
| chord-panel | The panel for any chord: what it is, its job, where it goes, what leads here, smoothest moves, stands in for, color it, keys (`chordPanel.ts`) | PANEL-1, PANEL-2, PANEL-3 |
| key-story-data | The moves' lines from the bundled key-story data (`transitions.ts`, `keyStory.ts`) | PANEL-4 |
| your-pair | The user's two chords in the panel: the first, the way between them by level, the second; Keep on a look's card (`wayPanel.ts`) | PANEL-10, DO-9 |
| chord-view | The chord's view in two halves: in the key (next, before, stand-ins, cadences, keys), and on its own (`chordPanel.ts`) | PANEL-5, PANEL-9 |
| key-view | The key's view, in its own tab | PANEL-6 |
| panel-tabs | The right panel's tabs: Chord/Note, Key or Blues, and the book; one scale of headings in all of them | PANEL-7, PANEL-8 |

### NOTE — The note look-up

| Feature | What you can use | Requirements |
|---|---|---|
| note-panel | The panel for a clicked note (`notePanel.ts`, `notes.ts`) | NOTE-1 |

### MAP — The map and the circle

| Feature | What you can use | Requirements |
|---|---|---|
| key-map | The key's map, shared with its relative minor (`mapView.ts`, `homeMap.ts`) | MAP-1, MAP-2, MAP-7 |
| map-copies | Every copy of a note or chord picked, pointed at or moved to as one; a move's other chord drawn next to the one picked; whatever is lit is named, past the map's edge too (`copies.ts`, `mapView.ts`) | MAP-16, MAP-17, MODEL-8 |
| full-torus | The map is the whole torus laid flat, in the Key and Blues views, going round as it is dragged (`torus.ts`) | MAP-18 |
| move-card | A move's card: floats, drags, folds to its name (`lineDiagram.ts`, `main.ts`); its two ends in their colors, here and everywhere a move is drawn | MAP-21, MAP-27, MAP-24, MAP-25 |
| key-panel | With nothing picked, the key itself: its chords by job, a short set of progressions by genre and ways to end a phrase to play, chords from outside, and the way to another key and back (`keyPanel.ts`, `changeKey.ts`) | PANEL-6, COMP-3 |
| mode-home | A mode as home: the star, the numbers, the numerals, the progressions and the title all count from it (`modes.ts`) | THEORY-16, MAP-19 |
| map-title | The map's top row: the home it counts from, named, and what acts on the map | MAP-19, MAP-20, MAP-22, MAP-30, MAP-31, MAP-32 |
| outside-labels | Numbers and numerals on what is lit outside the key (not yet built) | MAP-20 |
| circle-of-fifths | The whole map bent into the circle of fifths, all of it as one piece, till its two ends meet, what is chosen going along (`rings.ts`, `bendWith.ts`) | MAP-2, MAP-5 |
| map-halo | The lattice going on past the map's window, fading out: the window is a view on an endless plane (`mapView.ts`, F32) | MAP-10 |
| key-slide | A new key slides the window across the plane to its home, the old map fading out as the new one comes in; on the circle of fifths, the circle turns (`panzoom.ts` slide, `fadeOver.ts`, `main.ts` fitOnce, `rings.ts` turnedRings, F34, F39) | MAP-11 |
| zoom-pan | Zoom, pan and Back; the zoom kept when the key changes; one button centers the view on the pick or the key, another shows the whole map round it (`panzoom.ts`) | MAP-3, MAP-6, MAP-8, MAP-9, MAP-12, MAP-13, MAP-23, LAYOUT-19, LAYOUT-20 |
| layers-legend | Layers to show or hide, the names on one line with a second spelling under them, the color code (Distances with its TD₁₂ or VL menu), and the legend of what is shown, kept above the neck (`main.ts`) | MAP-4, LAYOUT-7, MAP-14, MAP-15, MAP-26 |

### LAYOUT — Layout and readability

| Feature | What you can use | Requirements |
|---|---|---|
| desktop-layout | Map, panel and neck on one desktop screen, each readable, the same however its files arrive (`main.ts`, `style.css`, `vite.config.ts`) | LAYOUT-1, LAYOUT-4, LAYOUT-22, LAYOUT-23 |
| laptop-layout | The same on a laptop's window down to 1280 × 690 and 1366 × 650 (and, on a screen or window too small, a notice that says what it needs: F86): one header row, one toolbar row over the map and the panel, the neck's controls beside it, the dock sized so the map keeps the key's region readable, the legend a card from its button, closed at first, as the help mark's (F66); the height shared so the neck's picked notes read as large as the map's smallest names, each legend's button next to its help mark (F62) (`main.ts`, `style.css`, `neckDock.ts`) | LAYOUT-8, LAYOUT-9, LAYOUT-10, LAYOUT-11, LAYOUT-21, LAYOUT-12, LAYOUT-13, LAYOUT-14, PLAT-8, LAYOUT-15, LAYOUT-16, LAYOUT-17 |
| phone-layout | The same on a phone | LAYOUT-2 |
| tablet-layout | The same on a tablet | LAYOUT-3 |
| neck-readability | Chord, notes, strings, box, intervals and fingers readable together on the neck | LAYOUT-5, LAYOUT-6 |

### ART — The look

| Feature | What you can use | Requirements |
|---|---|---|
| visual-language | One set of colors, type and spacing (`style.css`, `svg.ts`); one type scale | ART-1, ART-4 |
| design-review | The look reviewed from screenshots at each milestone | ART-2 |
| themes | One look, Nouveau, on one set of design tokens; the candidates and their switcher retired once it was chosen (`style.css`) | ART-3 |

### DEEP — Depth in layers

| Feature | What you can use | Requirements |
|---|---|---|
| layered-articles | Articles that go from the music down to the maths, a layer at a time | DEEP-1, DEEP-4 |
| tuning-and-harmonics | Ratios, cents, harmonics and commas, in the articles and the Key basics (`keyBasics.ts`, `physics.ts`) | DEEP-2 |
| people-and-history | Who found or played what, told truly; recordings checked by ear before they are shown | DEEP-3, DEEP-6 |
| the-why | The reason behind what the user is doing, in small doses at every level: a "Did you know?" tip or a popup fact, one plain true sentence and a doorway (`tips.ts`; F14) | DEEP-5 |

### UXC — Consistent

| Feature | What you can use | Requirements |
|---|---|---|
| one-name | One name per concept | UXC-1 |
| one-chord | One chord, one shape and one home, the same on the map, the neck, in the panel and in the song (`main.ts`, `composer.ts`) | UXC-9 |
| one-color | One color per meaning | UXC-2 |
| one-control | One look and behavior per kind of control, one result from every way in, a control that does its whole job, one control per choice: one close button (`svg.ts`), drawn icons for the zoom; one spinner; seldom-changed settings remembered one way | UXC-3, UXC-4, UXC-5, UXC-6, UXC-7, UXC-8 |

### FAM — Familiar

| Feature | What you can use | Requirements |
|---|---|---|
| small-controls | Visible, hittable controls with the right cursor | FAM-1 |
| keyboard | Tab, focus and Esc | FAM-2 |
| name | The app's name, Tonnetz, and what it is, "where songs find their harmony" | FAM-3 |

### PLAT — Every browser

| Feature | What you can use | Requirements |
|---|---|---|
| browsers | Safari's and Chrome's engines, then Safari itself and a phone | PLAT-1, PLAT-2 |
| us-spelling | American spelling in the app's text | PLAT-3 |
| static-app | One static page, no server, nothing sent anywhere but an anonymous visit count | PLAT-5 |
| visit-count | Anonymous, cookieless visit and use counts on the published site, for Zahid | PLAT-6 |
| feedback | A Feedback link to a short form (no account; email optional), filled in with what the user was looking at, private to Zahid | PLAT-7 |
| late-parts | One line when a part of the app did not arrive, with a button to load the page again (`lateParts.ts`) | PLAT-10, PLAT-11 |
| contribute | A Contribute link beside it to the project on GitHub, at how to contribute (`feedback.ts`, `README.md`) | PLAT-9 |
| process-map | This map, kept sound by a test and an audit check | PLAT-4 |

### PERF — Speed and weight

| Feature | What you can use | Requirements |
|---|---|---|
| quick-start | The first view, drawn at once | PERF-1, PERF-6 |
| instant-answers | Every action answered within a tenth of a second | PERF-2 |
| quiet-idle | No work while the user is not acting | PERF-3 |
| smooth-map | Smooth dragging and zooming, and a glide when the map is let go | PERF-4, MAP-28 |
| steady-memory | No growth with use | PERF-5 |

### COMP — Progressions, keys and the row

| Feature | What you can use | Requirements |
|---|---|---|
| progression-library | The progressions and cadences every view reads (`progressions.ts`) | COMP-1 |
| play-progression | A click plays a progression, on the map and the neck too (`play.ts`, `progRow.ts`) | COMP-2 |
| change-key | The way from one key to another and back | COMP-3 |
| compose-next | What can come next after a chord of the timeline, stock progressions, another key | COMP-4 |
| short-set | Songs players know, by genre and guitarist, in the Key tab, and beside the 12-bar forms (`songs.ts`, `keyPanel.ts`, `bluesForms.ts`) | COMP-6 |
| add-to-row | A + beside every move, progression and cadence | COMP-5 |

### USER — Show and filter, never decide

| Feature | What you can use | Requirements |
|---|---|---|
| your-choice | Options with their reasons, to filter and pick from; nothing chosen or changed for you | USER-1, USER-2, USER-3 |
