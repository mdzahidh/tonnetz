// The figures and sounds of Parts III to V (Chapters 14 to 22) and the breakouts (docs/BOOK_FIGURES-III-V.md): their
// ids, for book.ts's lists. Kept apart so the parts' builders add to the lists without touching each other's lines.

/** the figures (src/book/figures/partThree.ts) */
export const FIGURES_35 = ['flip', 'move-diagram', 'neck-triads', 'dominant-of', 'tritone-pull', 'torus-3d', 'map-on-neck', 'tape-on-neck', 'shared-tritone', 'rings', 'two-rulers',
  'five-boxes', 'neck-box', 'box-grips', 'neck-sixths', 'chord-scale', 'added-note', 'upper-triads', 'twelve-bars', 'blues-box', 'blues-fit',
  'guide-tones', 'two-shapes'] as const;
/** the sounds (src/book/listen35.ts) */
export const LISTENS_35 = ['one-note-moves', 'with-its-dominant', 'tritone-swap', 'key-change', 'two-ways-out', 'four-doors', 'borrowed-loop',
  'borrowed-ending', 'phrase-home', 'three-forms', 'sus-dominant', 'bass-takes-turns', 'inversion-endings', 'sixths-walk', 'bass-walks-down', 'em-then-c-over-e', 'clear-or-rub', 'seventh-pure-fret', 'seven-and-its-fret',
  'curl', 'guide-tones-alone', 'same-shape-two-basses'] as const;
export type Listen35 = typeof LISTENS_35[number];
