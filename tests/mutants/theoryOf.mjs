// What a text says of theory, apart from its wording: its notes and chords, numerals, degrees and numbers, in their order. Two texts with the same say the same theory in
// other words. (The word “A” at the head of a phrase is not the note.)
const CHORD = '[A-G](?:♯♯|♭♭|𝄪|𝄫|♯|♭)?(?:maj|min|dim|aug|sus|add|m(?![a-z])|m(?=aj)|°|ø|\\+|[♯♭]?\\d+|\\([^)\\s]{1,12}\\))*(?:/[A-G][♯♭]?)?(?![a-zA-Z’])', NUMERAL = '[♭♯]?(?:VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(?:°|ø)?\\d*(?![a-zA-Z’])', NUMBER = '[♭♯−-]?\\d+(?:[./]\\d+)?';
const ALL = new RegExp(`(?<![a-zA-Z])(?:${CHORD}|${NUMERAL})|${NUMBER}`, 'gu');
export const theoryOf = text => (text.replace(/(?<![A-Za-z/])A (?=[a-z]{2})(?!(?:and|or|to|is|in|as|on|at|by|with|over|goes|moves|stays|down|up|minor|major|natural|harmonic|melodic)\b)/g, '').match(ALL) ?? []).join(' ');
