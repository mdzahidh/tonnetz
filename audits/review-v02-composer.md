# Review before v0.2: the Composer in real use (a working musician)

2026-12-31, at `327fc0c` (branch `next`). A guitarist, songwriter, arranger and teacher used the Composer together
with the map and the neck for real work: songs written from nothing, charts typed in, reharmonizing, changing key,
rhythm, chords made by hand, rearranging, keeping and sharing, teaching and practice. Two questions: what goes
wrong, and what is missing that a working musician would reach for.

**How it was done.** The built app was driven like a user in WebKit (Safari's engine) and Chromium, by temporary
ui-check scenarios (`zz-*`, 15 of them), with clicks, right clicks, typing, menus, drags and play. After each step
the three views were compared: the chord on the timeline with its shape, the neck's drawing, the panel, and the
sound that was scheduled (read off the synth's oscillators: every pitch and the moment it starts). 19 charts in
common progressions were opened and read chord by chord. Names, shapes, another key, the schedule and the app's
own files were also swept through the app's pure functions (228 chords by type and root, 350 symbols as charts
write them, 13 songs through Guitar Pro and MusicXML and back). The app's own 40 Composer scenarios were run in
both browsers as well.

Nothing in `src/`, `golden/`, `reference/` or `docs/` was changed, and nothing was fixed. This checkout had no
`node_modules`; the main checkout's installed packages were linked in (no install, no change of permissions).
Findings already in the register's **Open** table are not repeated.

Each finding says how it is known: **reproduced** (seen in the running app, or by running the app's own
functions) or **suspected**. Severities are AUDIT.md §2's.

**Counts: 4 High · 8 Medium · 8 Low. Missing: 17, ranked.**

## Faults

### V2C1 · High · A chord the app has no shape for is left out of the Guitar Pro and MusicXML files (reproduced)

- **Steps:** a song `C | A♭7♯5♯9 | C` (or `C | E7♭9/G♯ | Am`, or `C | Cm11♭5 | F`). Play it: all three bars
  sound. More › Save as a file › Guitar Pro, or MusicXML. Open the file again in an empty Composer.
- **Seen:** the middle bar of the file is a whole-bar rest with no chord name over it. Opened again, the song is
  `C | rest | C`. In a longer song the chord before it grows over the gap (`A♭13sus4` one beat, `A♭7♯5♯9` one beat
  came back as `A♭13sus4` two beats). The MIDI file has the notes.
- **Should:** the file holds what the app plays (COMP-9, "whole"; DO-36 names E7♭9/G♯ as a chord that sounds).
  At the least the chord's name stands over its bar, so it is not lost.
- **Browsers:** both (the files are made by the same code); shown by the app's own writer and reader.
- **Cause:** `strokesOf` in `src/view/score.ts` writes a slot with no shape as silence (`gripOf(s)` is null), and
  the name goes out only with a stroke; the player uses `heardAs`, which has the notes from the bass up.

### V2C2 · High · A blues moved to E♭ or A♭ is written in D♯ and G♯, with B♯7 and E♯m7 (reproduced)

- **Steps:** Blues view, blues in A, add the jazz blues to the Composer. More › Move to another key … › "Blues in
  D♯" (the menu offers C♯, D♯ and G♯ where the view's own roots are C♯, E♭ and A♭).
- **Seen:** `D♯7 G♯7 D♯7 D♯7 | G♯7 A°7 D♯7 B♯7 | E♯m7 A♯7 | D♯7 B♯7 E♯m7 A♯7`, while the map's title and the
  root lit say **Blues in E♭**. "Blues in G♯" gives `G♯7 C♯7 … A♯m7 D♯7` under the title Blues in A♭. In B♭ the
  passing chord is `F♭°7`.
- **Should:** in E♭: I7 IV7 V7 are E♭7 A♭7 B♭7, VI7 is C7, ii7 is Fm7, ♯iv°7 is A°7 (or E°7 in B♭). No chart
  writes B♯7 or E♯m7, and one screen should not call one blues by two names.
- **Browsers:** both.
- **Cause:** the menu names the roots from the sharp list (`src/view/main.ts`, "Blues in ${NAMES[r]}"), and the
  song is moved by those letters; `moveNames` (`src/view/song.ts`) then keeps the letter of each root.

### V2C3 · High · Cdim(maj7) is read as a diminished 7th (reproduced)

- **Steps:** type `Cdim(maj7)` or `C°M7` in the Chord box.
- **Seen:** the panel, the neck and the Composer take it under that name as C E♭ G♭ B𝄫 (1 ♭3 ♭5 𝄫7), "diminished
  7th", played x31212.
- **Should:** a diminished triad with a major 7th is C E♭ G♭ B (1 ♭3 ♭5 7). Typed as its notes, `C Eb Gb B`, the
  app says it has no name for it, which is the safer answer for the symbol too if the chord is not to be
  supported.
- **Browsers:** both.
- **Cause:** `src/view/chordText.ts`, the 7th of a chord marked `dim` is set to 𝄫7 before `maj` is looked at.
- A narrow case (a rare chord), but the name on the screen is wrong for the notes under it.

### V2C4 · High · For a chord with no usual shape, the Composer sounds one voicing and the neck draws and plays another (reproduced)

- **Steps:** a song with `A♭7♯5♯9` (or `E7♭9/G♯`). Click it on the timeline.
- **Seen:** the timeline's tip gives no shape, and "Hear it" sounds A♭2 E3 F♯3 B3 C4. The neck draws 434400, calls
  it "a shape that fits", and its play button sounds A♭2 C3 F♯3 B3 E4. Playing the song gives the first; adding
  from the neck gives the second.
- **Should:** the shape on the neck is the shape that is played and added (GOALS, G12). The Composer should take
  the shape the neck draws, since a hand can hold it.
- **Browsers:** both.
- **Cause:** `usualGrip` (`src/view/song.ts`) finds no shape and falls back to the notes from the bass up; the
  neck has its own search with open strings (VOIC-5) and finds one. Closing this also closes most of V2C1.

### V2C5 · Medium · Slash chords and power chords get thin shapes an octave up; five slash triads are turned into arpeggios (reproduced)

- **Steps:** type a chart with a walking bass, `A | E/G♯ | F♯m`, or `C | E7/G♯ | Am`; or a riff `E5 G5 A5`.
- **Seen:** E/G♯ is xxx100 (G♯3 B3 E4) and is marked "triad", played one note at a time among strummed chords.
  E7/G♯ is xxx130. The bass line under the chords reads A, G♯, F♯ but the G♯ sounds an octave above the A before
  it. G5 is xxx033 (G3 D4 G4) and A♭5 xxx144, between E5 022xxx and A5 x022xx. In a sweep the same happens to
  D♭m/A♭, E♭/B♭ (x110xx), A♭m/E♭ and Bm/F♯ (220xxx), and F♯7/A♯ is xxx352.
- **Should:** a slash chord is written for its bass, so the bass is the low note of the line: E/G♯ with G♯ on the
  6th string's 4th fret (4x2400 or 476454 are usual), G5 as 355xxx. A chord nobody asked to be a triad is
  strummed like its neighbors (G12: only the user changes the music).
- **Browsers:** both.
- **Cause:** `usualGrip` takes the first shape by position, however few strings it has; `isTriad` then calls any
  three notes on three neighboring strings a triad, whether or not the user chose Triads on the neck.

### V2C6 · Medium · Some common chords start far up the neck where a standard shape stands at the nut (reproduced)

- **Steps:** type A9, G9, E13, D13, Dadd9, Amaj9, or F/G in a song of open chords.
- **Seen:** A9 x-12-11-12-12-12, G9 at the 9th fret (x-10-9-10-10-10), E13 12-x-12-13-14-x, D13 at the 10th, Dadd9 x-x-12-11-10-12,
  Amaj9 at the 11th, F/G (read as G9sus4) x-10-10-10-10-x. Of 228 chords swept by type and root, 14 start at fret
  8 or above; for C13 to E♭13 that is the usual place, for the others it is not.
- **Should:** A9 as x02423, E13 as 020120, Amaj9 as x02424, F/G as 3x3211 (VOIC-2: a standard open shape first).
  The neck offers nearer shapes box by box; the fault is the one the Composer gives a typed chord.
- **Browsers:** both.
- **Cause:** `usualGrip` prefers any taught movable grip to a fuller search near the nut.

### V2C7 · Medium · Moving a song to another key writes roots no chart writes (reproduced)

- **Steps:** a bossa in F with the tritone substitute `G♭7` and the passing `A♭°7`. More › Move to another key ›
  E♭ major, then D♭ major. A minor song with `Am/G♯` moved to D♯ minor or G♯ minor.
- **Seen:** in E♭: `F♭7`, `F♭7♭5`; in D♭: `F♭°7`; in D♯ minor `B♯ø7` and `D♯mMaj7/D`; in F♯ major a slash chord
  `A♯/D`. The app's own rule elsewhere (the spelling sweep) is that no chord stands on F♭, C♭, E♯ or B♯ where
  players write E, B, F or C.
- **Should:** ♭II7 in E♭ is F♭7 by its letter and E7 on every chart; the app already does this for double flats
  (D7 in D♭, not E𝄫7). A bass keeps its chord's spelling or both are respelled together (B♭/D, not A♯/D).
- **Browsers:** both.
- **Cause:** `moveNames` (`src/view/song.ts`) respells only double sharps and flats.

### V2C8 · Medium · After a reload the Composer marks its first chord as chosen, and the neck may draw another shape than the song's (reproduced)

- **Steps:** a song `G (320033) | Cadd9 | D (x57775) | Em`. (a) Click D, reload. (b) Click G, reload.
- **Seen:** (a) the timeline marks G, the first chord, while the Chord box, the panel and the neck show D.
  (b) the timeline marks G in 320033; the neck draws and plays 320003, the usual shape.
- **Should:** one chord is chosen, the same everywhere, in the shape it has in the song (DO-15).
- **Browsers:** both.
- **Cause:** the song is read back with the first chord chosen (`take`, `src/view/composer.ts`), and the chord in
  the address is drawn in its usual shape; nothing joins the two again until a click.

### V2C9 · Medium · The altered dominant has no shape, and "alt" is turned away to a chord with a shape nobody plays (reproduced)

- **Steps:** type `C7#5#9` (also on D, F♯, G). Type `C7alt`.
- **Seen:** the neck is empty for C7♯5♯9 and the Composer plays it from the bass up. `C7alt` is refused: "write
  the ones you want, like C7♯9♭13". C7♯9♭13 then gets 866986, with the root on the 6th string's 8th fret above a
  barre at the 6th.
- **Should:** x32344 (C E B♭ D♯ G♯, fingers 2 1 3 4 4, the little finger across two strings) is the grip most
  players mean by C7alt and by C7♯5♯9. Refusing "alt" is a fair choice (it says less); the example it gives should
  be one with a standard shape.
- **Browsers:** both.

### V2C10 · Medium · A triad chosen on the neck comes back from the app's own file as the full chord (reproduced)

- **Steps:** `C | F` with F as the triad xx321x (marked "triad"). Save as Guitar Pro or MusicXML, open it again.
- **Seen:** F comes back as 133211, strummed; the note says "1 bar not strummed, or in triplets, has the song's
  main strum".
- **Should:** the shape is in the file (string and fret of each note), so it comes back, as shapes of full chords
  do (COMP-10).
- **Browsers:** both (pure functions).

### V2C11 · Medium · A song in G♭ shows two spellings of one chord on one screen (reproduced)

- **Steps:** the 24 keys offer F♯ major and D♯ minor, not G♭ major or E♭ minor. In F♯ major open or type
  `G♭ | E♭m | C♭ | D♭7sus4 D♭7`.
- **Seen:** the timeline says G♭, E♭m, C♭; with each chosen, the neck's title says F♯, D♯m, B, but D♭7 and A♭m7
  keep their flats; the panel says of D♭7sus4 "a softer pull home, to F♯ … (C♯7sus4 → C♯7 → F♯)". A chord typed
  A♯ in C major is A♯ on the timeline and B♭ in the Chord box.
- **Should:** one musical thing has one name everywhere (G9). The Composer keeps what was typed; the other views
  spell by the home, triads only. See Missing 6.
- **Browsers:** both.

### V2C12 · Medium · Typing a chart takes many presses, most of all with two chords in a bar (reproduced)

- **Steps:** enter `Dm7 G7 | Cmaj7` with Dm7 and G7 two beats each.
- **Seen:** each chord is typed in the Chord box at the top, then Add a chord, then the one line of its menu
  (Enter in the box does not add). A chord made shorter leaves a rest behind it ("Dm7, 2 beats | a rest, 2
  beats"), which must be deleted or filled before the next chord sits beside it. No number key sets a length, a
  chord's name cannot be typed over, and pasted text is not read. A 32-bar tune with two chords a bar comes to
  some 450 presses by this count.
- **Should:** see Missing 1.
- **Browsers:** both.

### V2C13 · Low · Names change through the app's own files (reproduced)

- E°7 comes back as Edim7, F♯ø7 as F♯m7♭5, AmMaj7/G♯ as Am(maj7)/G♯, D♭6/9 as D♭6add9 (MusicXML), A♭13sus4 as
  A♭13no3add4 (MusicXML). The notes and shapes are the same; the first three are only another way to write the
  chord, the last is a name no chart uses.

### V2C14 · Low · A file does not keep a passage's key, nor a rest that follows a chord in its bar (reproduced)

- A song with passages in G and in A, saved and opened: no strip of keys, one "Make G major home" button. A file
  can hold a change of key signature.
- `G (2 beats) rest (2 beats)` comes back as G for four beats (struck as before); `E7 rest` at the end as E7 for
  the bar.

### V2C15 · Low · The same notes are named in one place and not in another (reproduced)

- `E G# B D G` typed as notes: "notes", with G counted as ♭3. The same shape put on the strings by hand (020103),
  or read from a file, is E7♯9. Guitarists name the top note of that chord G; DO-3 promises one answer however
  the chord comes in.
- C G B D by hand: "No chord the app can name"; after its own MusicXML file it is Cmaj7sus2.

### V2C16 · Low · A slash chord is rewritten as typed, and one quality gets two spellings in a song (reproduced; a convention, decision 32)

- Typed `C/B`, `Am/G`, `Am/F#`, `F/G` become Cmaj7/B, Am7/G, F♯ø7, G9sus4 in the Chord box and on the timeline
  (the panel's head still shows what was typed). The readings are right. But a line cliché, Am – Am/G♯ – Am/G –
  Am/F♯, is written by players that way so that the held chord and the moving bass can be read off the names, and
  that is lost. In the same song `Am(maj7)` (typed) stands beside `AmMaj7/G♯` (made by the app).

### V2C17 · Low · Shapes with open strings are dropped without a word when a song moves key (reproduced)

- G 320033, Cadd9 x32033, Em7 022033, Dsus4 xx0233 moved to A: A x02220, Dadd9 x-x-12-11-10-12, F♯m7 242222,
  Esus4 022200. By design a shape with an open string cannot move; nothing says that the player's voicings are
  gone (Undo brings them back). See Missing 2: this is what a capo is for.

### V2C18 · Low · A click on a chord, and any change to the song, stops the playing (reproduced)

- While it plays: a click on another chord, delete, drag, a chord added from the map, another meter, another key
  each stop it; the tempo, the strum and the loop can be changed and it plays on. A player looping a passage who
  clicks a chord to look at its shape has to start again. Nothing wrong is heard; it is a surprise.

### V2C19 · Low · Sharps and flats stand apart in the panel's headings (reproduced)

- "A ♭ 7 ♯ 5 ♯ 9" in the panel's title and in "… on its own, in any key": the accidentals come from another font
  and are set wide. Seen in both engines on this machine; in the timeline and the neck the same name is tight.

### V2C20 · Low · A classroom projector of 1024 × 768 gets "Tonnetz needs a bigger screen" (reproduced)

- At 1024 × 700 the notice asks for 1280 × 720; "Continue anyway" gives a usable page with the panel under the
  neck. Known and decided (desktop first); noted because teaching on a projector is a named use.

## Missing

Ranked. For each: who needs it and how often, what they do today, whether it is planned, how large, and when.

| # | What | Who, how often | Today | Planned | Size | When |
|---|---|---|---|---|---|---|
| 1 | **Type or paste a chart**: chords typed in a row, straight into the Composer, with bars and lengths (`Dm7 G7 \| Cmaj7 \| %`); at the least Enter in the Chord box adds, and a number sets the beats | Everyone who puts in a song, every time | V2C12 | D6 covers pasting (v0.3, fourth in order); typing in place is not named | Medium (the chord reader is there) | The small form before v0.2; D6 moved to the front of v0.3 |
| 2 | **A capo** for the song: shapes kept, sound and names moved | Acoustic players, singer-songwriters, worship bands: most songs | Write in the sounding key and lose the open shapes (V2C17), or in the shapes' key and hear the wrong pitch | No (a file's capo is already read) | Medium | v0.3 |
| 3 | **Sections and a chart to read**: verse, chorus, bridge named on the timeline; a page to print or read on stage, bars in rows with names, repeats and sections | Songwriters, band leaders, teachers handing a student a sheet: every song that leaves the screen | Print gives the app's screen; save to Guitar Pro and print there | Sections: D8. Print: no | Sections small, the page medium | v0.3, together |
| 4 | **First and second endings**, later D.S. and coda | Jazz standards (AABA), most pop charts | Write the passage out twice | No (a file's endings are read and played out) | Medium | Endings v0.3; D.S. and coda not needed here |
| 5 | **A progression kept in one position**, the smoothest shapes offered for the next chord, a top note held | Jazz and soul players, arrangers, from Intermediate up: often | Chord by chord: a box on the neck, then "Use this shape" (four presses a chord; it works, and the sound follows) | D4 for the shapes; the top note is not named | Large | v0.3 with D4 |
| 6 | **G♭ major and E♭ minor as homes**, and flats for a blues moved | Horn bands, gospel, R&B: whenever the song has six flats | F♯ major with mixed names (V2C11, V2C2) | No | Small to medium | The faults before v0.2, the homes v0.3 |
| 7 | **6/8 and 12/8**, with a strum of six eighths | Ballads, slow blues, folk: often | 6/4 at three times the tempo (the file then says 6/4), or 2/4 with Shuffle, where only four of the six eighths can be struck | No (a 12/8 file is read as 4/4 shuffled) | Medium | v0.3 |
| 8 | **A count-in** before the song starts | Anyone playing along: every practice | None; the first chord sounds at once | No | Small | v0.2 if cheap, else v0.3 |
| 9 | **Several songs kept by name**, and a title for the song | Songwriters: every session | One song a tab; links and files; a file is called "Progression, G major" | No (stored user data is out of scope for now) | Small to medium | v0.3 |
| 10 | **G7alt as a name**, with its standard grip | Jazz players: often | Write the alterations out (V2C9) | No | Small | The shape before v0.2, the name v0.3 |
| 11 | **Other tunings**: drop D, DADGAD, open G, a half step down | Metal, folk and slide players: always for them | Not possible; a drop-D riff cannot be shown | No | Large (every shape assumes standard tuning) | Not in v0.3; say so in the scope |
| 12 | **A picking pattern** for a full chord (an arpeggio, Travis picking) | Folk, classical, ballads: often | Only three-note triads are played a note at a time | Out of scope by GOALS (rhythm within a chord) | Medium to large | Later, a short set, or not at all |
| 13 | **A left-handed neck** | One player in ten; any teacher with such a student | Read the neck mirrored | No | Small to medium | v0.3 or later |
| 14 | **A small window** (1024 × 768) | Teachers with a projector | "Continue anyway" (V2C20) | LAYOUT, open | Medium | v0.3 |
| 15 | **A change of tempo or feel inside a song** (half time, ritardando, a lighter swing) | Arrangers: sometimes | One tempo and one feel a song | No | Medium | Not now |
| 16 | **A numbers chart** (Nashville numbers) for the printed page | Session players: often, for them | The panel reads one chord at a time | No (COMP-7 keeps meaning off the timeline, rightly) | Small, as an option of the page in 3 | With 3, or not at all |
| 17 | **A bass or drums to play over** | Practice | The metronome | No; the app is not a studio | Large | Not at all; 8 answers the need |

**The three wanted most:** 1 (type or paste a chart), 2 (a capo), 3 (sections and a chart to read). The first
decides whether a working player puts a second song in; the other two decide whether the song can be used
outside the app.

## Used and found sound

Walked through in WebKit and Chromium unless said otherwise; the two agreed everywhere.

- **What is heard is what is written.** For 19 charts (pop in 4/4, a ballad in six, a waltz, 32 bars AABA with two
  chords a bar, bossa nova, a minor blues, gospel and neo-soul with altered chords, folk with shapes of its own, a
  modal vamp, the Andalusian cadence, power chords, a line cliché, a chromatic bass with slash chords, passing
  diminished chords, classical cadences in major and minor, songs in six flats and in C♯ minor) every chord's
  shape on the timeline was the shape drawn on the neck and the pitches sounded, except the cases above.
- **Time.** Rests are silent; a chord of one or two beats starts on its beat; a pushed chord comes in half a beat
  early to the millisecond (1875 ms for beat 7½ at 240); Shuffle puts the up-stroke on the third triplet (333 of
  500 ms); a repeat of three plays three times; a loop of a chosen passage goes round; a bar of 3/4 inside 4/4
  keeps its strum; a chord held over a barline is struck through; 30 and 300 beats a minute are kept and anything
  beyond is brought to them; a triad among strummed chords is played up and back in eighths.
- **Shapes from the neck.** A chord of the song given the neck's shape by "Use this shape" (on the neck and in
  the chord's menu); a ii–V–I–VI moved into one position; the bass line and the sound followed.
- **Chords by hand.** Eleven shapes put on the strings (E7♯9, Dadd9add11, Dmaj7/C♯, a G with no 3rd string, sus
  chords, a shape with no name, a barre at the 8th fret): named sensibly, heard as drawn, kept through copy and
  paste, Undo, a reload, a link and a Guitar Pro file; moved to A and to A♭ with all their notes.
- **Reharmonizing.** "What else fits here" between Dm7 and Cmaj7, at each level, with its two reasons and a
  hearing in place; the tritone substitute, secondary dominants (V of ii, IV, V, vi), borrowed iv, ♭III, ♭VI,
  ♭VII, the Neapolitan, iiø7 and the backdoor ♭VII7 are each read correctly in the panel; Fm7 before B♭7 in B♭ is
  read as the ii of a ii–V into IV.
- **Keys.** A passage given a key of its own; home, map and panel follow the chord chosen; both keys move when
  the song is moved; minor songs move to minor keys.
- **The blues.** The 12 bars, the quick change, the minor and the jazz blues in the Composer, each chord read from
  the blues' root (♯iv°7 as the passing chord of bar 6, VI7 as V of ii).
- **Editing while it plays.** Tempo, strum and loop changed in mid-song without a wrong note; every other edit
  stops cleanly.
- **Keeping.** A reload, a second tab (each its own song), a copied link with tempo and feel, Guitar Pro and
  MusicXML there and back for songs whose chords have shapes, MIDI written.
- **Practice.** With the Scale tab open the neck's scale follows the song: E Aeolian through Am7 D7 Gmaj7 Cmaj7
  F♯m7♭5, E harmonic minor over B7, and back.
- **Teaching.** G7 in C at the three levels on windows of 1440 × 900 and 1920 × 1080: one row of tools, nothing
  cut, each level's words true on their own. A song of five minutes (104 chords) in rows.
- **The app's own checks.** Its 40 Composer scenarios (the restless user, the tour, the song to try, files, sync)
  pass in both browsers at this commit.

## Not checked

- **Anything that needs ears.** Whether a strum feels like a hand, whether the shuffle swings, the balance of
  bass and treble strings, the recorded guitars' tone and tuning, clicks or cut-off notes, whether a voicing
  judged thin here is in fact pleasing. Pitches and start times were measured on the synth; the recorded guitar
  only through the app's own timing scenario.
- **Safari itself, a phone, a tablet, touch and a long press, Windows.** WebKit and Chromium on a Mac only.
- **The files in Guitar Pro, MuseScore or a sequencer.** Only the app's own reader opened them.
- **Printing on paper**, and copying a link through the system clipboard in Chromium (it fell back to the
  address bar).
- **The feel of dragging** with a real hand; the tour and the song to try beyond the app's own scenarios; the
  book; keys beyond those named; whether each "common" list is in the commonest order.

## Where the evidence is

Not committed (the folder is ignored): screenshots `.ui-check/shots/zz-*.png` (126), what each scenario measured
`.ui-check/zz/*.txt`, and the temporary scenarios and sweeps as one patch,
`.ui-check/shots/zz-review-v02-composer.patch`.
