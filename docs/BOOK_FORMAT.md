# The book's source format

The chapters are Markdown files in `src/book/` (`chNN-slug.md`, NN the chapter number in docs/BOOK_OUTLINE.md;
breakouts `brA-slug.md`, `brB-slug.md`; the lookup's symbols page `symbols.md`). The writer (Fable) and the page's
code (`src/book/render.ts`) both follow this page; a change to the format changes this page first. Decisions 33–38.

## Front matter

```
---
id: ch03
title: Many strings, one note
part: "I · Why notes agree"
order: 3
question: Why does a strummed chord of six strings sound like one thing?
summary: One or two sentences: the chapter's gist (shown at Advanced).
needs: [ch01, ch02]            # You'll need (chapter ids)
after:                          # After this you can (two to four, things to play, hear or name)
  - hear the open E chord as one note's harmonics
terms: [fusion, virtual-pitch]  # key terms (lookup ids)
next: ch04
absorbs: [harmonics]            # knowledge-base articles this chapter replaces as the reading
---
```

## Body

- `## Heading`: a section of the story. The story is unmarked: every reader reads it, and it never depends on a
  folded section.
- A marked section, in the flow right after the passage it deepens:
  ```
  :::intermediate A pure fifth, in numbers | Why does 3 : 2 sound so settled?
  …text, figures…
  :::
  ```
  `intermediate`, `advanced` or `math`; then the heading; after `|`, the teaser: one true question the section
  answers. It opens by level (Intermediate from Intermediate, Advanced at Advanced); `math` is closed at every
  level until the reader opens one, and stays open in later chapters after that. "Open everything" opens all.
- The three kinds of statement: a paragraph that begins `{worked out}`, `{hearing research}` or `{practice}` shows
  that label. Plain story paragraphs need none; label a claim where the kind matters.
- `::figure <id> key=value …` then a `> caption` line. Figures are drawn by the app's own code; a figure not yet
  built is specified in docs/BOOK_FIGURES.md (its id, what it shows, what the reader does, the numbers it uses).
- `::listen <id> "<label>"`: a play button (synthesized sound, starts on a click).
- `::show map key=C chord=G7`, `::show neck key=C chord=C`, `::show blues key=A`: close the book on that view.
- `## Worked example`: one case carried through.
- `## Try it`: exercises as a list; each begins **Ear**, **Neck**, **Map** or **Figure** (on the chapter's own figure),
  and may end with *(Intermediate)* or *(Advanced)*; one may end with a `::show` line (on the line after it).
- `## In short`: the summary, at most three short paragraphs, each with its kind label.
- `## Key terms`: generated from `terms`; nothing to write.
- Links: `[[ch05]]` to a chapter, `[[ch05#its-section]]` to a section of it (the id its heading ends with), `[[term:slash-chord]]` to the lookup, `[[kb:voicings]]` to an article. Each may
  take its own text: `[[term:node|a node]]`. A link to a chapter not yet written shows its name without a link.
- `draft: true` in the front matter keeps a chapter out of the app. A chapter that asks for a figure or a sound not
  yet built is a draft too, until it is built: the dev server shows it with a quiet placeholder, the build leaves it
  out, and the contents lists it as still to come.

## The lookup

A term (`terms`, `[[term:id]]`) is one entry in one place, never two: a knowledge-base article
(`src/kb/<id>.md`: its title and summary are the term's card, and the card leads to the full entry), or an entry of
`symbols.md`. Where a term is taught is not written: it is the first chapter whose `terms` list it. A term with no
entry yet shows as plain text, and the book's tests list it as still to write.

`symbols.md`, "Reading the symbols", groups the marks as the eye meets them, in tables, shown as written (decision
39). The first column is the symbol; a row whose symbol ends `{#id}` is a term's entry, and its card reads the row's
own "Read it", "What it means" and "Example" cells. A row with no id is shown and is no term.

```
---
title: Reading the symbols
---
One or two sentences of introduction.

## On a note

| Symbol | Read it | What it means | Example | First taught |
|---|---|---|---|---|
| ¢ {#cent} | cents | hundredths of a fret | a pure 5th is 702.0¢ | [[ch04]], Intermediate |

Notes on other conventions, as paragraphs.
```

## Sections and the app's links (decision 39: the knowledge base is the book)

- Every `## Heading` and every marked section has an id: the one written at the heading's end, `## A note you never plucked {#pluck}`, or else the heading made lowercase with its words joined by hyphens. Ids are unique within a chapter. The address of a section is `book:ch01#pluck`.
- `absorbs:` names, for each knowledge-base article the chapter replaces, the section that tells it: `absorbs: [harmonics@pluck, comma@the-comma-named]`. The app's every link to that article (an ⓘ's "More", `[[kb:harmonics]]`) opens the book at that section, opening a folded level section if the section is inside one. A bare article id (no `@`) opens the chapter's top.
- An article no chapter absorbs lives only as its term card in the lookup (and its own entry while it exists); a test lists any link in the app that lands on neither a section nor a card.
- The tour (`tour-*.md`, `id: tour`, `part: "Start here"`, `order: 0`) opens the book, unnumbered, above Part I; `[[tour]]` links to it. A chapter file whose id the contents does not plan is a draft.

## Length (Zahid: "not too wordy … not a wall of text")

- The story: about 900–1300 words a chapter; a marked section at most about 250 words.
- Paragraphs of one to four sentences. A figure, a play button or a "Show me" at least every 300 words.
- Headings that say what the section shows, short enough to scan.
