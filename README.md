# Tonnetz

**A map of harmony for guitar.** Every major and minor chord is a triangle on one map. A key is a small region of
it, and moving from chord to chord is moving across it. Pick a chord and Tonnetz tells you what it does in your key,
where it wants to go, and where it sits under your hands on the neck. Put chords in a row, and hear them strummed.

**[Open Tonnetz →](https://mdzahidh.github.io/tonnetz/)** It runs in the browser on a laptop or desktop screen, in
Safari or Chrome. Nothing to install, no account.

![The Key view in G major: D7 and the G it goes to, the move drawn voice by voice on the map and told in the panel, D7 in its open shape on the neck](docs/images/key-view.png)

## What it is

The *Tonnetz* ("tone network") is a lattice of notes first drawn by Leonhard Euler in 1739. Perfect fifths run to
the right, major thirds up the slant, minor thirds down it, so every major and minor triad is a small triangle.
Chords that share notes sit side by side, and the smoothest moves between chords are the shortest steps on the map.

Tonnetz turns that lattice into an instrument for guitarists and their teachers:

- **The map.** Click or type any chord (`G7`, `G7/B`, `F#m7b5`), or build one by clicking its notes, to see its
  numeral and job in the key, where it commonly goes next, and what leads into it, with every claim drawn on the map.
  The map goes round: drag it any way, and the same notes and chords come round again.
- **From one chord to another.** Pick two chords and the move is drawn voice by voice on the map; on the neck, which
  finger goes where. From any shape, one press shows the smoothest next shape (the voices move least) or the easiest
  (the fingers travel least): they are not always the same, and which to play is up to you.
- **The Composer.** A progression in beats and bars, over its bass line, each chord in the shape you chose. Pick a strum,
  a tempo and one of three recorded guitars; let a chord come in half a beat early; repeat a passage, move it all to another key, share it as a link. Or save it
  as a file: tab for Guitar Pro, MusicXML for notation programs, MIDI for the rest.
- **The key and its modes.** What a key holds, a few progressions common in rock, folk, jazz and classical music, and
  ways to change to another key. A mode can be home too, D Dorian say, and everything then counts from D.
- **The neck.** The key's scale in its five CAGED boxes, the chord's shapes, and triads on every set of strings, with
  degrees counted the way guitarists count them (1 ♭3 4 5 ♭7).
- **The Blues view.** The 12-bar blues in any root: its three dominant 7ths, any chord you pick beside them, the pentatonic and blues scales in
  their boxes, and which notes fit over which chord.
- **Three levels.** Beginner, Intermediate and Advanced. A higher level adds depth; it never contradicts a lower one.
- **The book.** A short book on why harmony works, built on the harmonic series, with figures you can play with and
  sounds you can hear. It opens beside the map, so you can read a chapter and try it on the neck at the same time.

![The Composer over the neck: a progression in bars with its bass line and a repeated passage; F, chosen, comes in half a beat early](docs/images/composer.png)

![The Blues view in A: A7 going to D7, I7 to IV7, on the map, in the panel and on the neck](docs/images/blues-view.png)

![The book open at Chapter 17, The tritone, over the map and the neck](docs/images/book-view.png)

## Correct first

Tonnetz is meant to be trusted by professional musicians, so **it would rather say less than say something
wrong**. Every name, numeral, cadence, spelling and grip it shows is checked against standard music theory and
playing practice, and where a point is a convention or the app's own measure, it says so. Type a cluster that
spells no chord, and it shows you the notes and their intervals, and claims nothing more.

Found something wrong, or have an idea? Use **Send feedback** in the app.

What is new in each version: [RELEASES.md](RELEASES.md).

## How it is built

- A static web page in TypeScript, built with Vite: no server, no account, no cookies, and nothing you type or play
  leaves your browser. (The published site counts visits anonymously, without cookies.)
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
