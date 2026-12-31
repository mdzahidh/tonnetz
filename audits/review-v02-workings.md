# Review before v0.2: the workings (engineer and interaction designer)

2026-12-30. An independent read of what was added since the last full review (`0202057`, 2026-12-24), as
`git diff 0202057..HEAD -- src vite.config.ts tools` shows it, at `0f047ef`. The music theory and the songs are
another reviewer's. Severities are AUDIT.md §2's. Nothing in `src`, `tools`, `reference/`, `golden/` or the docs
was changed; the temporary tests (`tests/zz-eng-*.test.ts`) are removed again.

Each finding says how it is known: **run** (reproduced through the app's own functions or in the browser) or
**read** (derived from the code, not reproduced).

**Counts: 0 High · 6 Medium · 8 Low.**

## Findings

### V2W1 · Medium · The MIDI file puts a pushed chord's strokes off the beat in a shuffle (run)

- **Steps:** a song with a chord that comes in on the "and" (`C.3h_F.4h`: C for 3½ beats, F pushed), the strum
  "Down on every beat", Feel: Shuffle. Play it, then More › Save as a file › MIDI.
- **What happens:** the app strikes at beats `0 1 2 3 3.667 4 5 6 7`. The file has
  `0 1 2 3 3.667 4.167 5.167 6.167 7.167`: every stroke of the pushed chord after its first is a sixth of a beat
  late, until the next chord. In a sweep of 700 generated songs this was the only way the file and the playing
  differed: in shuffled songs with a chord starting on a half beat (eighth-note shuffles; the sixteenth
  shuffle lays the song out the same way in both, and agreed).
- **Should:** the file sounds as the app does (its own header says so).
- **Where:** `src/view/midi.ts:19` lays the song out with `passes(slots)`, the written timeline; the Composer
  (`src/view/composer.ts`, `play()`) uses `passes(swungSlots(slots))` when the eighths are swung, so each chord's
  `start` is where the shuffle puts it. `strummed` then counts the bar's strokes from the wrong start.
- **Fix:** one function gives the order for both (in `timed.ts`: the swung slots where the feel swings eighths),
  used by `composer.ts` and `midi.ts`.
- **The check that should have caught it** asserts the wrong thing: `tests/export.test.ts:52` compares the file
  with `schedule(timed(x.slots, passes(x.slots), …))`, the same mistaken layout, not with what the Composer
  plays. It cannot fail on this.

### V2W2 · Medium · A MusicXML file with a nonsense length freezes the page and exhausts its memory (run)

- **Input:** a `.musicxml` whose second measure has `<beat-type>0</beat-type>`, or any note or `<forward>` with a
  huge `<duration>` (1e11). 300 bytes are enough; made in `$TMPDIR`, not from anyone's files.
- **What happens:** the bar's length becomes infinite (or 1e11 quarter notes) and `songFrom` writes one slot a
  bar until memory is gone: Node aborts with "heap out of memory" at a 300 MB limit in under a second, where
  the same test with a sane file passes. In a browser that is a frozen tab, then a reload by the browser. The
  cap of 480 chords is applied only after the whole list is built. (4 million beats take 56 ms, so it is
  linear: about a minute and a billion slots at 4e9.)
- **Should:** "could not be read", as every other damaged file gets (see what was found right, below).
- **Where:** `src/view/sheetXml.ts:57` (`whole = time[0] * 4 / time[1]`, and `far` from the durations, neither
  bounded; `divisions` 0 at `:36` gives NaN lengths, see V2W9); `src/view/sheet.ts:141` (the loop that cuts a
  span at each barline, with no end when `s.to` is not finite, and no stop at `MOST`).
- **Fix:** in `sheetOfXml`, refuse a bar whose length is not a finite number within reason (say over 64 quarter
  notes) and a `beat-type` or `divisions` that is not positive; in `songFrom`, stop adding once `slots.length`
  passes `MOST`. With it: a size limit on the file read and on what `unpack` inflates (`sheetXml.ts:77` inflates
  a packed `.mxl` without a limit, so a small file can ask for gigabytes; read, not run).

### V2W3 · Medium · After the system has stopped the sound, the first click can still be silent (run, with a stand-in for the browser's audio)

- **Steps:** play something; within the same minute the output is taken away some seconds after the last click
  (headphones changed, the lid shut briefly), leaving the context "running" with its clock standing still, which is
  the case F275 names. Click Play.
- **What happens:** `audioOut` compares the clock with what it was *at the last click*. The clock ran on after
  that click before it stopped, so the two differ, the dead context is kept, and the click is silent (a song gives
  up after 3 s by its own watch; a progression row plays through in silence). Only the second click, half a
  second or more later, replaces it. Run: last click, clock runs 5 s, stands 20 s, click: the same context comes
  back; the next click gets a new one.
- **Should:** DO-31 says the *next* click that asks for sound is heard.
- **Where:** `src/view/audioOut.ts:12`. The test that covers it, `tests/audioOut.test.ts:26`, lets no time pass
  on the audio clock between the last click and the stop, which a real interruption never does; so it passes.
- **Fix:** judge by whether the clock kept up with the wall clock since the last look: if it advanced by clearly
  less than the time gone by (and under the minute), replace. Better still, look when the page comes back
  (`visibilitychange`, the context's `statechange`, `devicechange`) so the verdict is ready before the click.
- **Not known from here:** a context that says "running", whose clock runs, and is silent all the same (reported
  of WebKit after a change of output). Only the minute's rule catches that one.

### V2W4 · Medium · A play can wait for ever on the recorded guitar, in silence (read)

- **What:** every sound of the app (Composer, progression rows, Hear it) first waits for the recording chosen,
  and the nylon guitar is chosen for every new visitor. The wait has no limit: `whenReady`
  (`src/view/play.ts:62`) starts the notes only when `load` (`src/view/guitars.ts:36-43`) settles. A fetch that
  fails falls back to the synth and says so; one that *stalls*, or a decode that never answers, leaves Play
  showing Pause with nothing heard, and every later Play joins the same wait until the page is loaded again. The
  only sign is the small "Loading" beside the sound's name.
- **Why it matters for Safari:** the decode is done by `new OfflineAudioContext(1, 1, RATE).decodeAudioData(b)`
  on a context nothing holds on to. Whether WebKit keeps such a context alive until its decode answers could not
  be checked here; if it does not, this is exactly "no sound in Safari, sometimes, until reload", for the app
  and not for the book (which loads nothing). The `guitar-sound` scenario passes in the WebKit the checks use
  (run today), so the plain path works; that build has no real audio device and no memory pressure.
- **Fix (cheap, and right whatever the cause):** keep the offline context in a variable until the decode has
  settled; give the wait a limit (2 s, say) after which the synth plays this time and the recording takes over
  when it has come; show the wait on the Play button itself (the one spinner, with "Loading the guitar").

### V2W5 · Medium · A file opened takes the place of the user's song for good, once the page is left (read)

- **Steps:** with a song in the Composer, drop a Guitar Pro or MusicXML file anywhere on the page (or More ›
  Open a file). Close or reload the tab.
- **What happens:** the file's chords replace the song at once, without a question, and are written over the
  song kept in the browser. Undo brings the user's song back, but only in that visit; nothing on the line under
  the toolbar says so. A link is treated more carefully: the user's own song is kept aside and offered as "Your
  own, from before the link".
- **Should:** the same protection for the same event (another song taking the place of the user's), by the
  rule that one kind of thing behaves one way.
- **Where:** `src/view/composer.ts:214` (`bring`), `:225` (the drop anywhere), and `keep()`, which stores the
  new song at once.
- **Fix:** keep the song from before a file exactly as the one from before a link (the same `-before` copy and
  the same line in More), and say on the file's line that Undo brings the old one back.

### V2W6 · Medium · Parts that come late and do not arrive fail in silence (read)

- **When:** the connection drops, or a new version is published while a tab is open (each deploy replaces the
  files' names, so a part not yet fetched is gone).
- **What happens:** More › Save as a file › any of the three does nothing and says nothing
  (`src/view/composer.ts:191`: `void making.then(…)`, no catch). The same for editing a shape by hand
  (`src/view/neckDock.ts:319`), the Blues view's panel, which stays empty (`src/view/main.ts:1067`), "What else
  fits here", the tips and the ⓘ facts. The book and opening a file do it right: they say so and can be tried
  again (`kbLink.ts:56`, `composer.ts:211`).
- **Fix:** one small helper for a late part: on failure it says what could not be loaded and lets the next
  click try again.

### V2W7 · Low · "Come in on the beat" can make a chord 16½ beats long, and the saved song then loses it (run)

- `Am.0h_C.16_G`, G chosen, its menu › Come in on the beat: C becomes 16½ beats. The address and the browser's
  copy write `C.16h`, which the reader refuses as longer than the longest chord: after a reload the song is
  `Am.0h_G.3h`, the C gone. `canPush` checks the length for coming in early, not for going back
  (`src/view/song.ts:175`). Fix: `'back'` only where the chord before is shorter than `LONGEST`.

### V2W8 · Low · Undo can bring an old tempo, meter and feel back with it (read)

- Open a file (the song before it remembers its count), Undo, change the tempo, edit, Undo again: the tempo
  jumps back to what it was before the file, and the file's line is hidden again. The count kept with a song
  (`feels`, `src/view/composer.ts:348`) is never forgotten once the file's step has been undone. Fix: forget it
  when it has been used, or keep it only on the step that the file made.

### V2W9 · Low · A file whose chords all fall away empties the Composer (run)

- A MusicXML file with `<divisions>0</divisions>`: it is offered as "1 chord", and taking it gives no slots; the
  Composer is then set to an empty song with a chord "chosen" at place 0 (`bring` uses `at: 0`, where every
  other empty song has -1). Undo brings the old one back. Fix: with V2W2's refusal of such a file; and `bring`
  should say "nothing could be taken" and leave the song alone when a part gives no slots.

### V2W10 · Low · A file cut short is read as if it were whole (run in the test DOM; browsers differ)

- 60 % of one of our own MusicXML files opens as 3 of its 4 bars, with nothing said. Chrome and Safari keep
  what stands before an XML error; Firefox gives an error document. Fix: where the parsed document holds a
  `parsererror`, say that the file is damaged (and whether its first part was taken).

### V2W11 · Low · On a Mac, the sound's session is declared "playback" too (read; unverified)

- `src/view/audioOut.ts:17` sets `navigator.audioSession.type = 'playback'` wherever the browser has it, to get
  past an iPhone's silent switch. Desktop Safari has the same object. Nothing here could show what that does on
  a Mac, and the unit test only checks that the word is set. Until it has been heard on a real Mac, set it only
  on a touch device.

### V2W12 · Low · After a minute's quiet every sound starts on a new audio context (read)

- By design since F275 (`IDLE`). Its cost: the first chord of a progression row after any pause is shortened by
  the time the new context takes to start (the notes wait for the audio clock, the next chord for a timer), as
  was true before only of the very first play. If `new AudioContext()` throws (Safari refuses one when too many
  are alive), the click handler dies without a word. Fix: schedule the row's chords on the audio clock, as
  `playSong` does; catch the constructor.

### V2W13 · Low · No check keeps the built page's styles before its script (read, and the build run)

- The `stylesFirst` plugin works today: a build into a temporary folder has the style sheet, then
  `<script>0</script>`, then the module. But it finds the sheet by the exact text Vite writes
  (`<link rel="stylesheet"` followed by a line end); if a later Vite writes the tag otherwise the plugin does
  nothing and says nothing. `late-styles` walks the dev server or the build as it then is, so it would catch the
  effect only where the timing shows it. Fix: let the plugin fail the build when it moved no sheet; or a line in
  the audit that reads the built `index.html`. (`dist/` in the working tree is from before the plugin and is not
  what would be published; the deploy builds anew.)

### V2W14 · Low · Loose ends in the checks (read)

- `tests/audioOut.test.ts` stands in for the browser's audio throughout, so DO-31 is held by nothing that makes
  a sound; the requirement honestly says so (🟡, "manual"). Worth writing down what the manual check is and
  when it was last done, on which machine.
- The Guitar Pro file is a zip of stored, uncompressed XML: about 0.8 MB for 32 bars of a busy strum, 12 MB for the longest song the
  Composer holds (480 bars), 48 MB at the far end (480 chords of 16 beats). It opens; it is only large.

## Safari's silence: my view

The cause cannot be found by reading; three things can be said.

1. **The ordinary path is by the book.** Every sound is asked for inside a click or a key press (all callers
   of `playSong`, `playChords`, `playShape` and the book's `play`, `hold`, `tick` were read), the context is made
   and woken there, and nothing is scheduled on a clock that may not start. The recorded guitar loads and plays
   in the WebKit build the checks use.
2. **Commit `0f047ef` is a sound idea, not yet complete, and unproven.** Sound: one way out for the app and the
   book, woken on every click, replaced when dead; what hangs on the old context (the wave, the bus, the
   book's master) is rebuilt; the app stops what plays before it asks for a context, so no play under way is cut
   off by a replacement; the book and the app keep separate contexts and do not disturb each other; a first
   play still waiting for a recording keeps the context it was given. Incomplete: V2W3 (the first click after a
   short interruption is still silent). Unproven: it rests on a guess at the cause, and no check makes a sound.
   New risks: V2W11, V2W12.
3. **Two causes it does not touch, to rule out on the laptop itself:** the wait on the recording (V2W4), which
   would silence the app and not the book; and the book's own mute, which is remembered per browser
   (`tonnetz-book-mute`), so it can be on in Safari and off in Chrome on the same machine.

A five-minute test on the laptop tells them apart: choose **Synth** and play (sound: V2W4's family); play a
figure in the book (sound there but not in the app: the recording again; neither: the context or the system);
then look at the picker for "Loading" that never ends.

## Checked and found right

- **Bars add up.** 700 generated songs (3/4 and 4/4, every strum, straight and shuffled, strummed and broken
  triads, rests, half-beat and one-beat chords, pushes, chords of 16 beats, repeats starting and ending inside
  bars): every bar of the page is full and gapless, every written value matches its length, every triplet is
  whole, and the page's length covers the song's. No exception anywhere.
- **The formats agree with the page.** The same 700, written as MusicXML and as Guitar Pro and read back by
  alphaTab: every bar full, every note at the same time, pitch and length as on our page, ties included.
- **The page agrees with the playing** when played out with its repeats (straight feel): the same strokes at
  the same beats. The MIDI file agrees with the playing in every case but V2W1: no note left on, none empty,
  none struck while sounding, the file as long as the song.
- **Very long songs:** the longest the Composer holds are laid out for playing in 10 ms (275 ms with every
  repeat at 32 times), and each file is written in under a second, the MIDI file of the extreme case in 3 s.
- **The address.** 120,000 mangled `row` values: none throws (so no link can stop the app from starting), every
  length read is between ½ and 16 beats, and what is read writes back the same (one odd spelling apart,
  `F#♯99`, which no control of the app can make). 494 chord names on 26 root spellings (double sharps and flats, ø, °, +, slash chords) all come back
  from a link unchanged. Chords moved through all 264 pairs of keys keep their roots and read back.
- **Song edits.** About 16,000 random edits (put, clear, remove, lengths from either end, split, push, move, passages,
  repeats, another key): the count of chords, the lengths, the place chosen and the repeats (each in one piece,
  2 to 32 times) stay valid, and the song's length is kept by every edit that should keep it; V2W7 is the one
  exception.
- **Files in.** Empty, not XML, HTML, the wrong ending, a zip with no score, a zip with broken offsets, four
  bytes of a zip, a Guitar Pro file named `.xml` and the reverse, an entity bomb, negative lengths, a repeat
  played a billion times, 7/8 and 5/4: each is either read sensibly or refused in plain words naming the file.
  400 of our own files with random bytes changed or cut off: read or refused, none slower than 10 ms, no other
  error. Markup in a title or a part's name is shown as text (the element helper appends text nodes); in the
  files written it is escaped, and `]]>` is taken out of Guitar Pro's.
- **Settings kept by v0.1** (the published version has no Composer and no `row`): each is read by its type, so
  an older shape cannot break the start; v0.1's addresses (`?view`, `?chord`, `?note`, `?kb`, `#7m`) are still
  read.
- **The page:** the build puts styles first (V2W13); at 1100 × 650 with a song of pushed, half-bar, one-beat,
  repeated and triad chords, the Composer's tools stand in one row and every name is readable, in WebKit and
  Chromium.

## Not checked

- Sound in a real Safari, on a real device, and anything after a real sleep, call or change of output.
- `neckDock.ts`, `main.ts`, `mapView.ts`, `rings.ts`, `bendWith.ts`, `gripEdit.ts`: read only for listeners left
  behind, the address and what is kept (nothing found: the drags read take their listeners off again; the app only
  ever replaces the address, so Back leaves it). Their states (a key or level changed in mid-action, the circle
  bending with things on it, the editor of a shape) were not walked.
- The Composer's dragging, keyboard and menus in the browser: read, not driven, beyond what the sweeps of the
  pure functions cover. Focus order, labels and the size of small controls: one picture only.
- Layout between 1100 and 1920 px beyond that one size; touch; the small-screen notice on a tablet.
- Files written by Guitar Pro itself, MuseScore, Sibelius or Dorico: only our own and alphaTab's were used, by
  the rule against using anyone's own files.
- Of the 74 scenarios added to the ui-check, two were read closely (`guitar-sound`, `late-styles`: both can
  fail, and assert what they say); `guitar-sound` was run and passes in both browsers. The rest were only
  scanned for empty assertions.
- Four pictures of mine are left in `.ui-check/shots/` (`eng-1100-*.png`), the working folder that is not in
  the repository.
