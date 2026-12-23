# Tonnetz

**A map of harmony for guitar.** Every major and minor chord is a triangle on one map. A key is a small region of
it, and moving from chord to chord is moving across it. Pick a chord and Tonnetz tells you what it does in your key,
where it wants to go, and where it sits under your hands on the neck.

**[Open Tonnetz →](https://mdzahidh.github.io/tonnetz/)** It runs in the browser on a laptop or desktop screen, in
Safari or Chrome. Nothing to install, no account.

![The Key view in G major: D7 picked, its move to G drawn voice by voice on the map, the chord's panel, and the move's two chords over the neck](docs/images/key-view.png)

## What it is

The *Tonnetz* ("tone network") is a lattice of notes first drawn by Leonhard Euler in 1739. Perfect fifths run to
the right, major thirds up the slant, minor thirds down it, so every major and minor triad is a small triangle.
Chords that share notes sit side by side, and the smoothest moves between chords are the shortest steps on the map.

Tonnetz turns that lattice into an instrument for guitarists and their teachers:

- **The Key view.** Pick a home key and its chords light up as one region of the map. Click or type any chord
  (`G7`, `G7/B`, `F#m7b5`, or just its notes) to see its numeral and job in the key, where it commonly
  goes next, and what leads into it, with every claim drawn on the map.
- **Moves.** Pick where a chord goes and the move is drawn on the map, voice by voice; the neck shows its two
  chords, one tap apart. A chord's details give two numbers from home: VL, the half steps
  the voices move, and TD₁₂, the app's own measure of how simply the notes are related.
- **The neck.** The key's scale in its five CAGED boxes, the chord's grips and triads on every string set, with
  degrees counted the way guitarists count them (1 ♭3 4 5 ♭7). Tabs over it say what it is drawing: the scale, or
  the chord.
- **The Blues view.** The 12-bar blues in any root: its three dominant 7ths, the pentatonic and blues scales in
  their boxes, and which notes fit over which chord.
- **Three levels.** Beginner, Intermediate and Advanced. A higher level adds depth; it never contradicts a lower one.
- **The book.** A short book on why harmony works, built on the harmonic series, with figures you can play with and
  sounds you can hear. It opens beside the map, so you can read a chapter and try it on the neck at the same time.

![The Blues view in A: the three dominant 7ths on the map, the 12-bar form, and the minor pentatonic on the neck](docs/images/blues-view.png)

![The book open at Chapter 3, "Many strings, one note", beside the map and the neck](docs/images/book-view.png)

## Correct first

Tonnetz is meant to be trusted by professional musicians, so **it would rather say less than say something
wrong**. Every name, numeral, cadence, spelling and grip it shows is checked against standard music theory and
playing practice, and where a point is a convention or the app's own measure, it says so. Type a cluster that
spells no chord, and it shows you the notes and their intervals, and claims nothing more.

Found something wrong, or have an idea? Use **Send feedback** in the app.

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
