// The book's contents (decisions 35, 38): its five parts and every chapter planned, written or not, in reading order,
// as docs/BOOK_OUTLINE.md §2 lists them. A chapter's own file, once written, supplies its title and question; this
// list names the ones still to come, which the contents shows quietly and does not open. No DOM here.
export interface Entry {
  /** the chapter's id, the stem of its file: ch01 … ch24, brA, brB */
  id: string;
  /** its number as printed: 1 … 25, or '' for the one breakout (Two rulers, the app's own) */
  no: string;
  title: string;
  /** the question it answers, short (the written chapter's own replaces it); none yet for the breakouts A and B */
  question: string;
}
export interface Part { no: string; title: string; chapters: Entry[] }

/** an entry: its id is fixed (the file's stem, in links and addresses), its printed number may change as the book
 *  is reordered (F60, 2026-12-17: Breakout A became Chapter 11, Chapter 18 was split, so ch11 is printed 12, …; C6, 2026-12-23: The tritone, ch24, is printed 17) */
const e = (id: string, no: number | string, title: string, question: string): Entry => ({ id, no: String(no), title, question });

/** the unnumbered tour that opens the book, above Part I, under "Start here" (decision 40): src/book/tour-*.md */
export const TOUR: Entry = { id: 'tour', no: '', title: 'The tour', question: '' };
export const START_HERE = 'Start here';

export const CONTENTS: Part[] = [
  { no: 'I', title: 'Why notes agree', chapters: [
    e('ch01', 1, 'One string, many notes', 'Where does the chime over the 12th fret come from?'),
    e('ch02', 2, 'When two notes agree', 'Why do some pairs of notes sound like one thing, and others fight?'),
    e('ch03', 3, 'Many strings, one note', 'Why does a full E chord sound like one huge note?'),
    e('ch04', 4, 'Where the frets go', 'Why do the frets crowd together as they climb?'),
    e('ch05', 5, 'Every interval’s family tie', 'Which of the twelve intervals come from the root’s own harmonics?'),
    e('ch06', 6, 'The bargain in every fret', 'Why isn’t my guitar built to play pure intervals?'),
    e('ch07', 7, 'The grid that never comes home', 'Don’t pure 5ths, far enough, bring you back?'),
    e('ch08', 8, 'The map is a window', 'What am I looking at when I open this app?'),
  ] },
  { no: 'II', title: 'A key', chapters: [
    e('ch09', 9, 'Three chords make a key', 'Why do so many songs get by on three chords?'),
    e('ch10', 10, 'The chords between, and the other home', 'Where do a key’s minor chords come from?'),
    e('brA', 11, 'The circle of fifths is the map rolled up', 'Why is it a circle?'),
    e('ch11', 12, 'Home, away, and the pull back', 'Why does one chord sound like arriving?'),
    e('ch12', 13, 'The fourth note', 'What does the 7 in a chord name add?'),
    e('ch13', 14, 'The key with two movable notes', 'Why does A minor keep borrowing a G♯?'),
  ] },
  { no: 'III', title: 'Moving between chords', chapters: [
    e('ch14', 15, 'The smallest moves', 'How do I change chords with the least motion?'),
    e('ch15', 16, 'Being pulled', 'How do I make any chord sound like a destination?'),
    e('ch24', 17, 'The tritone', 'Why do two notes six frets apart want to move?'),
    e('ch16', 18, 'Color from outside the key', 'Where do the chords that are not in the key come from?'),
    e('brB', '', 'Two rulers', ''),
  ] },
  { no: 'IV', title: 'The neck', chapters: [
    e('ch17', 19, 'The key under your hand', 'How do I see seven notes in a whole neck?'),
    e('ch18', 20, 'Chords you can hold', 'Which strings?'),
    e('ch23', 21, 'Fewer notes, more notes', 'What can I play with two notes of a chord, and what does a six-string grip add?'),
    e('ch19', 22, 'A chord’s own scale', 'Which notes can I add to this chord?'),
  ] },
  { no: 'V', title: 'The blues', chapters: [
    e('ch20', 23, 'Twelve bars, three chords', 'Why does the blues sound settled on a 7th chord?'),
    e('ch21', 24, 'One scale over three chords', 'Why do some of the five notes sting?'),
    e('ch22', 25, 'Beyond three chords', 'What makes a blues change sound like a change?'),
  ] },
];
