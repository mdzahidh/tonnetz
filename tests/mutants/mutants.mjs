// The model made wrong on purpose (SAY-13, F344): each entry is one fact of src/models changed to a false one. Every part of the app is then asked what it was
// asked before. A part that still says the old thing holds a copy of its own, or a kept answer, or a sentence written by hand.
//   at: the file and the text replaced (in `all`, wherever the models have it);  old: what nobody may say any more, in the part's words;
//   stops: the models refuse the false fact themselves (an error is then no fault);  of: which questions must be answered otherwise (for what shows in no words: a shape, a pitch, a color)
// The notes are written here by hand, and not taken from the models: they are the old answer.
const list = (...xs) => xs.map(x => x.split(' ').join('(?:,? and |, ?| · | – |–| | / | \\| )')).join('|'), alone = '(?<![A-G][♯♭]?(?: · | |, ))(?<![A-G♯♭])';
export const MUTANTS = [
  { id: 'maj7', stops: true, says: 'a major 7th chord has a ♭7 (the models contradict themselves, and stop)', at: [['chordText.ts', "'7': [6, 11]", "'7': [6, 10]"], ['chordTypes.ts', "'7': ['7', 6, 11, [1, 1]]", "'7': ['7', 6, 10, [2, -1]]"]],
    old: new RegExp(`${alone}(?:${list('C E G B', 'F A C E', 'B♭ D F A', 'E♭ G B♭ D', 'D F♯ A C♯', 'A C♯ E G♯')})(?![♯♭\\w])`, 'u'), of: q => /maj7/.test(q) && !/^key of/.test(q) },
  { id: 'sus4', says: 'a sus4 chord has a ♯4', at: [['chordText.ts', "'4': [3, 5]", "'4': [3, 6]"], ['chordTypes.ts', "'4': ['4', 3, 5, [-1, 0]]", "'4': ['4', 3, 6, [-1, 0]]"]], of: q => /^(Csus4( in .*)?|usual Csus4)$/.test(q), only: ['the chord panel', 'the two-chord page', 'the neck', 'half-step moves', 'the Composer’s own shape'] },
  { id: 'dominant', says: 'a dominant 7th is called “zominant 7th”', at: [['chordTypes.ts', "ct('7', 'dominant 7th'", "ct('7', 'zominant 7th'"]], old: /(?:^|\n)dominant 7th(?:\n|$)|dominant 7th · /u },
  { id: 'half-dim', says: 'a half-diminished chord is called “zalf-diminished”', at: [['chordTypes.ts', "'half-diminished 7th (m7♭5)'", "'zalf-diminished 7th (m7♭5)'"]], old: /half-diminished 7th/iu },
  { id: 'minor-6', says: 'natural minor has a major 6th', at: [['scales.ts', 'MINOR = from(5)', 'MINOR = raised(from(5), 6)']], old: new RegExp(`A (?:natural )?minor[^.\\n]{0,40}(?<![A-G♯♭])(?:${list('A B C D E F G')})(?![♯♭\\w])`, 'u'), of: q => / in Am$|^key Am$/.test(q) && /^(Dm|F|Fmaj7|Dm7|key)/.test(q) },
  { id: 'job-iii', says: 'iii is a dominant', at: [['facts.ts', "[0, 4, 9], S = kind", "[0, 9], S = kind"], ['facts.ts', "[7, 10, 11] : [7, 11]", "[7, 10, 11] : [4, 7, 11]"]], of: q => /^Em in C$/.test(q), only: ['the map', 'the chord panel', 'the key panel'] },
  { id: 'lydian', says: 'Lydian is called “Zydian”', at: [['all', /Lydian/g, 'Zydian']], old: /Lydian/u },
  { id: 'd-flat', says: 'the key on D♭ is written C♯', at: [['scales.ts', "MAJOR_TONICS = ['C', 'D♭'", "MAJOR_TONICS = ['C', 'C♯'"]], old: /D♭ major/u },
  { id: 'numeral-vi', stops: true, says: 'the minor chord on the 6th of a major key is numbered “xvi”', at: [['numerals.ts', "9: { '': 'VI', m: 'vi' }", "9: { '': 'VI', m: 'xvi' }"]], old: /(?<![A-Za-z♭♯/])vi7?(?= in [A-G])|(?<![A-Za-z])Am7?(?: \(| = | · )vi(?![a-z])/u, of: q => /^Am in C$/.test(q), only: ['the map', 'the chord panel'] },
  { id: 'tuning', says: 'the low E string is tuned to D', at: [['pitch.ts', 'TUNING = [40,', 'TUNING = [38,']], of: q => /^song |^shape 320001/.test(q) },
  { id: 'a440', says: 'A4 is 432 Hz', at: [['pitch.ts', 'A4 = 440', 'A4 = 432']], old: /(?<![\d.])(?:440|220|110|82\.41|329\.63|261\.63|130\.81|146\.83|196(?:\.00)?) Hz/u },
  { id: 'open-c', says: 'the open C chord is x35553', at: [['grips.ts', "['x32010'], ['x02220']", "['x35553'], ['x02220']"]], of: q => /^(song C_Am_F_G7|usual C)$/.test(q) },
  { id: 'twelve-bars', says: 'bar 10 of the 12-bar blues is V', at: [['blues.ts', 'FORM = [0, 0, 0, 0, 1, 1, 0, 0, 2, 1, 0, 2]', 'FORM = [0, 0, 0, 0, 1, 1, 0, 0, 2, 2, 0, 2]']], old: /I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7|A7 A7 A7 A7 D7 D7 A7 A7 E7 D7/u },
  { id: 'blues-scale', says: 'the blues scale has a 2 and no 4', at: [['blues.ts', "BLUES_SCALE: BluesDegree[] = ['1', '♭3', '4',", "BLUES_SCALE: BluesDegree[] = ['1', '2', '♭3',"]], old: new RegExp(`(?<![A-G♯♭])(?:${list('A C D E♭ E G', '1 ♭3 4 ♭5 5 ♭7')})(?![♯♭\\w])`, 'u'), of: q => /^blues scale/.test(q) },
  { id: 'plagal', says: 'the plagal cadence falls home from ♭VII', at: [['moves.ts', "'Plagal cadence': { when: e => e.home && e.from === 5,", "'Plagal cadence': { when: e => e.home && e.from === 10,"]], of: q => /^F in C$/.test(q), only: ['the two-chord page', 'the chord panel'] },
  { id: 'authentic', says: 'V7 to home is at Beginner “a zurprise”', at: [['moves.ts', /'Home: the strongest ending'/g, "'Zome: the strongest ending'"]], old: /(?<!Z)Home: the strongest ending/u },
];
