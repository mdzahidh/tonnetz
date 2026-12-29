# Tonnetz

**A map of harmony for guitar.** Every major and minor chord is a triangle on one map. A key is a small region of
it, and moving from chord to chord is moving across it. Pick a chord and Tonnetz tells you what it does in your key,
where it wants to go, and where it sits under your hands on the neck. Put chords in a row, hear them strummed, and
take the song with you.

**[Open Tonnetz →](https://mdzahidh.github.io/tonnetz/)** It runs in the browser on a laptop or desktop screen, in
Safari or Chrome. Nothing to install, no account.

> **It runs entirely in your browser.** There is no Tonnetz server, no account and no cookies. Your songs and settings
> are kept in your own browser, and nobody collects them. [What is counted, exactly](#your-privacy)

![The Key view in C major: a song in the Composer with G7 chosen, its move to C drawn note by note on the map, told in the panel, and finger by finger on the neck](docs/images/key-view.png)

## New in 0.2

Version 0.1 showed you the harmony. With 0.2 you make music with it.

- **A Composer** under the map: chords in beats and bars, strummed on a recorded guitar.
- **Your song goes with you**, as a link or as a file for Guitar Pro, notation programs (MusicXML) or MIDI.
- **Any chord to any chord**, drawn note by note on the map and finger by finger on the neck.
- **A map with no edge**: drag it any way, or roll it up into a torus.
- **36 songs guitarists know**, in any key.
- **The Blues view does all of this too.**

Everything that changed is in the [release log](RELEASES.md).

## What you can do with it

The *Tonnetz* ("tone network") is a lattice of notes first drawn by Leonhard Euler in 1739. Perfect fifths run to
the right, major thirds up the slant, minor thirds down it, so every major and minor triad is a small triangle.
Chords that share notes sit side by side, and the smoothest moves between chords are the shortest steps on the map.
Tonnetz turns that lattice into an instrument for guitarists and their teachers.

### Write a song

Add chords from the map, the neck or the panel, each in the shape you chose, over its bass line. Pick a strum, a
tempo and one of three recorded guitars, straight or as a shuffle. Let a chord come in half a beat early, repeat a
passage, move it all to another key. Then share it as a link, or save it: tab for Guitar Pro, MusicXML for notation
programs, MIDI for the rest.

![The Composer: eight bars with a repeated passage, G7 coming in half a beat early, and the menu that saves the song for Guitar Pro, as MusicXML or as MIDI](docs/images/composer.png)

### See where a chord goes

Click or type any chord (`G7`, `G7/B`, `F#m7b5`), or build one from its notes, on the map or on the neck. You see its
numeral and job in the key, where it commonly goes next, and what leads into it. Pick a second chord and the move is
drawn: which notes stay, which move and how far, and which finger goes where. From any shape, one press shows the
smoothest next shape (the voices move least) or the easiest (the fingers travel least). They are not always the
same, and which to play is up to you.

### Follow the map all the way round

Go far enough in any direction and the same notes and chords come round again. The map is really the surface of a
torus, and in the book you can roll it up and turn it in your hands.

![The map rolling up: its top and bottom rows meet and it is a tube, then the tube's ends meet and it is a torus](docs/images/torus.gif)

### Start from songs you know

The Key tab shows what a key holds, ways to change to another key, and the chords of 36 songs, from Chuck Berry and
B.B. King to Metallica: hear them, see why they work, and put them in the Composer. A mode can be home too, D Dorian say,
and everything then counts from D.

![Songs in A minor: Stairway to Heaven, Sultans of Swing, Ain't Talkin' 'bout Love and Crazy on You, with their chords and numerals; the first is in the Composer](docs/images/songs.png)

### Play the blues

The 12-bar blues in any root: its three dominant 7ths, any chord you pick beside them, the pentatonic and blues
scales in their boxes, and which notes fit over which chord. It has the same Composer.

![The Blues view in A: a 12-bar blues in the Composer, and A7 going to D7, I7 to IV7, on the map, in the panel and on the neck](docs/images/blues-view.png)

### Know the neck

The key's scale in its five CAGED boxes, the chord's shapes, and triads on every set of strings, with degrees
counted the way guitarists count them (1 ♭3 4 5 ♭7).

### Read why it works

A short book on why harmony works, built on the harmonic series, with figures you can play with and sounds you can
hear. It opens beside the map, so you can read a chapter and try it on the neck at the same time.

![The book open at The tritone: a figure of the two notes G7 and D♭7 share, beside the map and the neck](docs/images/book-view.png)

**At your level.** Beginner, Intermediate and Advanced. A higher level adds depth; it never contradicts a lower one.

## Correct first

Tonnetz is meant to be trusted by professional musicians, so **it would rather say less than say something
wrong**. Every name, numeral, cadence, spelling and grip it shows is checked against standard music theory and
playing practice, and where a point is a convention or the app's own measure, it says so. Type a cluster that
spells no chord, and it shows you the notes and their intervals, and claims nothing more.

Found something wrong, or have an idea? Use **Send feedback** in the app.

## Your privacy

- **Your music stays yours.** The chords, the sound and the files you save are all made in your browser. There is no
  database behind the app.
- **What is counted.** The published site uses [Umami](https://umami.is), a counter without cookies. It counts page
  views, and how often the book is opened, the Key or Blues view is chosen, and a level is picked. With each count
  come the usual general facts, such as the type of browser and the country. The chords, keys and songs are never
  sent with it.
- **A link holds its song.** The page's address carries the key and the chords, so that you can share it. Whoever you
  give the link to can see them, and opening or reloading it sends that address to GitHub, which hosts the page.
- **Send feedback** opens a Google form with what you were looking at and your browser filled in. You can read and
  change it, and it is submitted only when you press Submit.

## How it is built

- A static web page in TypeScript, built with Vite, with no server of its own.
- The map's geometry and its numbers are fixed by a specification (`SPEC.md`) and pinned by golden data: every
  value for all 24 keys is checked on every change.
- Hundreds of unit tests check what the app says in every key at every level; a browser walk-through
  (`bin/ui-check`) uses every feature as a user would, in both WebKit (Safari's engine) and Chromium.
- Developed with Claude (Anthropic's AI). The process it follows (goals, requirements, audits, and how a change is
  tested) is written down in `AGENTS.md`, `CLAUDE.md` and `docs/`.

## Run it locally

Requires Node.js 20.19 or later.

```sh
npm install
bin/run          # the development server, opened in your browser
bin/run build    # the production build, served locally
bin/test         # type check, unit tests, golden data
```

The browser walk-through needs Playwright's browsers once: `npx playwright install webkit chromium`, then
`bin/ui-check`.

## Where things are

| Path | What it holds |
|---|---|
| `src/core/` | The music and the maths: the lattice, the distances, chords and keys. Pure TypeScript, no DOM. |
| `src/view/` | The map, the panels and the neck, drawn in SVG. |
| `src/book/`, `src/kb/` | The book and its look-up entries. |
| `tests/`, `golden/` | Unit tests and the locked reference values. |
| `docs/` | Goals, features, requirements and architecture. |
| `SPEC.md` | The map's specification. |

## License

The code is released under the MIT License. The book, the knowledge base and the reference material are
© Zahid Hossain, all rights reserved. See [LICENSE](LICENSE).
