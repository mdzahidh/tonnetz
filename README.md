# Tonnetz

### Where songs find their harmony.

A map where chords that share notes are neighbors, wired live to a **fretboard** and a **composer**. Touch a chord and it
lights up in all three. Hear it, see why it works, and find the one that comes next.

**[▶ Open Tonnetz](https://mdzahidh.github.io/tonnetz/)** Free, in your browser. Nothing to install, no account, no server.

![Fm6 chosen in a song in C major: lit in the Composer, on the map as a chord borrowed from C minor, explained in the panel, and shown under the hand on the neck](docs/images/connected.webp)

*One chord, everywhere at once: in the song, on the map, under your fingers, and in plain words. Fm6 in C major is borrowed from
C minor, and its ♭6 sinks to the 5.*

## 1 · Find the chord you were looking for

**Why does G7 pull toward C?** Pick any two chords and watch what each note does: B rises, F falls, G stays. On the map, in
words, and finger by finger on the neck.

![G7 to C: the move drawn note by note on the map, told in the panel as an authentic cadence with its tritone resolving, and shown finger by finger on the neck](docs/images/transition.webp)

| You are | Try this |
|---|---|
| **Just starting** | Press **Demo**: a song you know has a chord missing. Find it on the map. |
| **Writing** | Wander, listen, keep what you like. Chords go straight into the Composer, strummed on a recorded guitar. |
| **Playing for a living** | Type `G7/B` or `F#m7b5`. See the smoothest next shape, and the easiest. They are not always the same. |

Or start from music you already play:

| The chords of 36 songs, from Chuck Berry to Metallica | The blues, in any root |
|---|---|
| ![Songs in A minor with their chords and numerals, the first of them in the Composer](docs/images/songs.webp) | ![A 12-bar blues in A in the Composer, and A7 going to D7 on the map, in the panel and on the neck](docs/images/blues-view.webp) |

It writes nothing for you. Every choice stays yours.

## 2 · Plays well with the tools you already use

**Find the harmony here. Finish the song anywhere.**

![The Composer and its menu: open a Guitar Pro or MusicXML file, copy a link, print a chord chart, or save the song for Guitar Pro, as MusicXML or as MIDI](docs/images/composer.webp)

| Bring in | Take out |
|---|---|
| **Guitar Pro**, versions 3 to 8<br>**MusicXML**, from a notation program | **Guitar Pro** 7 and 8, as tab<br>**MusicXML**, for MuseScore, Sibelius, Dorico<br>**MIDI**, for any music program<br>**A link**, or a chord chart to print |

Drop a file on the page and its chords appear on the map and the neck. The file is read in your browser and sent nowhere: there
is no server to send it to. [Your privacy](#your-privacy)

## 3 · Understand it once, instead of memorizing it

Scales, chords, keys, the fretboard: usually four subjects. Here they are one story, and you can play with every step of it.

**It starts with a string.** Pluck one and it sounds many notes at once. The first six already spell a major chord.

<p align="center"><a href="https://mdzahidh.github.io/tonnetz/?kb=book:ch01"><img src="docs/images/string.webp" width="560" alt="A string is pulled aside and let go; under it, its first eight ways of swinging, each with its strength"></a></p>

**Notes that agree make a map.** Perfect 5ths one way, major 3rds the other, and every triangle is a major or a minor chord.
Leonhard Euler drew it in 1739. Give it twelve frets, and it has no edge.

<p align="center"><a href="https://mdzahidh.github.io/tonnetz/?kb=book:ch08"><img src="docs/images/torus.webp" width="640" alt="The map rolls up: its top and bottom rows meet and it is a tube, then the tube's ends meet and it is a torus"></a></p>

**And the map is already on your guitar.** Turn it over, and it goes on the neck like tape. Only one thing bends, between strings
3 and 2, and that is why your chord shapes change there.

<p align="center"><a href="https://mdzahidh.github.io/tonnetz/?kb=book:ch08"><img src="docs/images/map-on-neck.webp" width="640" alt="The map turns over and a strip of it is taped onto a guitar neck tuned in 4ths, fret by fret; the map turns back, and arrows go up the strings by 4ths, by major 3rds and by 5ths; strings 1 and 2 are tuned to E and B, and the arrows go again, each one fret further between strings 3 and 2"></a></p>

All of it is in a short book that opens beside the map, with figures you can move and sounds you can hear.

### For teachers

- **Show it.** A 7th resolving, a borrowed chord, a CAGED box: on the map and the neck, in any key, as you talk.
- **Send it.** A link opens the song you were working on.
- **Meet each student.** Beginner, Intermediate and Advanced. A higher level adds depth, and never contradicts a lower one.
- **Trust it.** Names, numerals, cadences and grips are checked against standard theory and playing practice. What is convention
  is called convention. It would rather say less than say something wrong.

## Version 0.2 (beta)

Ready to use, and still growing. What is new is in the [release log](RELEASES.md).

**Coming next:** arpeggios and picking patterns, melodies and leads over your chords, lessons a teacher can send as a file,
lyrics and song sections, a left-handed neck, and a piano. Which would you use first?
[Tell us](https://github.com/mdzahidh/tonnetz/issues), or press **Send feedback** in the app.

**Screen size:** This version is made for a larger screen: ideally 1920 × 1080, at least 1280 × 720. An iPad should fit too, 10.9-inch or larger, held sideways. It is not made for phones yet.

## Known issues

- **Sound may stop in Safari.** This is a Safari issue. Quit Safari and open it again.
- **Safari may clear your songs** after seven days of use without a visit here. Save them in a file, from Your songs.

## Your privacy

**Tonnetz has no server: it runs fully locally, in your browser.** Your songs and settings are stored there too. The only thing it sends is an anonymous usage count (Umami, no cookies), never your music.

- **Counted:** visits, and how often the book, a view or a level is opened. Nothing you type, pick or play.
- **Shared only by you:** a link you copy holds its song. **Send feedback** opens a form at Google with a link to what you were
  looking at already filled in; nothing reaches us until you press Submit.
- **Keep a copy:** a browser may clear what it keeps, so save all your songs in one file now and then, from **Your songs**.

<details>
<summary><b>For developers:</b> how it is built, and how to run it</summary>

### How it is built

- A static web page in TypeScript, built with Vite, with no server of its own.
- The map's geometry and its numbers are fixed by a specification (`SPEC.md`) and pinned by golden data: every
  value for all 24 keys is checked on every change.
- Hundreds of unit tests check what the app says in every key at every level; a browser walk-through
  (`bin/ui-check`) uses every feature as a user would, in both WebKit (Safari's engine) and Chromium.
- Developed with Claude (Anthropic's AI). The process it follows (goals, requirements, audits, and how a change is
  tested) is written down in `AGENTS.md`, `CLAUDE.md` and `docs/`.

### Run it locally

Requires Node.js 20.19 or later.

```sh
npm install
bin/run          # the development server, opened in your browser
bin/run build    # the production build, served locally
bin/test         # type check, unit tests, golden data
```

The browser walk-through needs Playwright's browsers once: `npx playwright install webkit chromium`, then
`bin/ui-check`.

### Where things are

| Path | What it holds |
|---|---|
| `src/core/` | The music and the maths: the lattice, the distances, chords and keys. Pure TypeScript, no DOM. |
| `src/view/` | The map, the panels and the neck, drawn in SVG. |
| `src/book/`, `src/kb/` | The book and its look-up entries. |
| `tests/`, `golden/` | Unit tests and the locked reference values. |
| `docs/` | Goals, features, requirements and architecture. |
| `SPEC.md` | The map's specification. |

</details>

## Contributing

Every kind of help is welcome, from musicians and teachers as much as from programmers.

- **A mistake, a bug or an idea:** open an [issue](https://github.com/mdzahidh/tonnetz/issues), or press **Send feedback** in the app, which needs no
  account. For a point of theory, say what the app shows and what it should show, and why.
- **A change to the code:** open an issue first, so that we agree on it before you build it. Then fork the project, make the change
  with a test for it, run `bin/test`, and open a pull request.

What the app says about music is held to standard theory and to how the guitar is played, and is checked before it goes in.

## License

The code is released under the MIT License. The book, the knowledge base and the reference material are
© Zahid Hossain, all rights reserved. See [LICENSE](LICENSE).
