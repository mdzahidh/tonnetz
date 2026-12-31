// The help cards' tips (no DOM): one thing worth trying, or a fact about music and its players, each with the article
// that says more. Which tips a level is offered, and in which words, is decided here (requirement INFO-4, finding H5):
// a tip is shown only at a level that has the control it points at.
export type Lv = 'beginner' | 'intermediate' | 'advanced';
export const RANK: Record<Lv, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/** a tip: one sentence, the article that says more, the view it belongs to, and its kind: how to use the app
 *  ('app'), or a fact about music or its players ('lore'). The cards show one at a time, the kinds in turn */
export interface Tip { text: string; kb?: string; view: 'key' | 'blues'; kind: 'app' | 'lore';     // kb: its article, where one fits
  /** the lowest level that has the control the tip points at (none: every level has it); finding H5 */
  min?: Lv;
  /** the same tip in a beginner's words, where the standard wording uses a term Beginner has not got */
  plain?: string }
type Pool = Omit<Tip, 'view' | 'kind'>[];
const pool = (view: Tip['view'], kind: Tip['kind'], ts: Pool): Tip[] => ts.map(t => ({ ...t, view, kind }));

// each tip lives in one card and one view only: nothing is said twice
export const MAP_TIPS: Tip[] = [
  ...pool('key', 'app', [
    { text: 'Click a chord on the map to see its role in the key: at rest, moving away, or pulling home.', kb: 'function' },
    { text: 'Click a chord, then a P, R or L badge on one of its edges, to step to the neighbor across that edge.', kb: 'moves' },
    { text: 'Type a chord, like G7 or Fmaj7, into the Chord box: the map marks its notes and its triangle.', kb: 'chordText' },
    { text: '⌘ or Ctrl + click notes on the map to build a chord from them; click one again to take it out. The first note is the bass.', kb: 'chordText' },
    { text: 'With a chord chosen, ⌘ or Ctrl + click another, on the map, in the panel or in the Composer: it goes in the box marked “to”, and you see how each note moves.', kb: 'chordText' },
    { text: 'One click in the panel is a quick look: it shows a chord or a move and changes nothing. A double-click goes there.', kb: 'chordText' },
    { text: 'Turn on VL: every chord shows how many half steps its notes move, in all, to reach it from home.', kb: 'vl' },
    { text: 'Turn on TD₁₂: every chord shows its tonal distance from home on the frets, the app’s own measure.', kb: 'td' },
    { text: 'Color by TD₁₂ or VL to paint every chord by its distance from home: dark blue is close, yellow is far.', kb: 'color' },
    { text: 'Scale boundary rings the key’s six chords; the red band inside is the key’s tritone.', kb: 'scale',
      plain: 'Scale boundary rings the key’s six chords; the red band marks the one left over, its diminished chord: click its name.' },
    { text: 'Circle of 5ths folds the map into the familiar circle: the key’s chords gather together at the top.', kb: 'circle' },
    // (F87: Zahid's three wordings, one per level; the wrap is the comma's, not the neck's octave every 12 frets)
    { text: 'Four fifths up land on the same fret as a major third up, so the map comes round to the same notes: drag it sideways, or up or down, and it never ends.', kb: 'readingMap',
      plain: 'A faded chord is one you already have, drawn again beside its neighbors: the same frets.' },
    { text: 'On the frets the commas 81/80 and 128/125 vanish, so the map closes into a torus of 12 notes and 24 triads; in pure tuning the copies stay a comma apart.', kb: 'readingMap', min: 'advanced' },
    { text: 'Scroll to move the map; ⌘ or Ctrl + scroll, or a pinch, zooms where you point. + and − zoom toward the chord you picked.', kb: 'readingMap' },
  ]),
  ...pool('key', 'lore', [
    // (F14: the premise. The C chord's notes are near harmonics 3 and 5 of C: G is 2¢ off, E 14¢; the fretted notes
    // are not the harmonics themselves, so the tip says "very close to", decision 5)
    { text: 'One reason a major chord sounds like one thing: pluck a low C and the string also sounds, faintly, a G and a note very close to E above it (its harmonics 3 and 5). The C chord’s notes are already inside its one note.', kb: 'harmonics' },
    { text: 'Leonhard Euler drew the first version of this map in 1739: notes laid out by fifths one way and major thirds the other.', kb: 'readingMap' },
    { text: 'P, R and L go back to the 19th-century theorist Hugo Riemann; theorists revived them in the 1980s and 90s as “neo-Riemannian” theory.', kb: 'moves' },
    { text: 'Radiohead’s “Creep” runs G → B → C → Cm. The last step, C → Cm, is a single P move: one note drops a half step.', kb: 'moves' },
    { text: 'Film scores love C major → E major: two steps on the map, one note kept, and a sound of wonder.', kb: 'moves' },
    { text: 'Twelve pure fifths overshoot seven octaves by about a quarter of a half step (23.5¢). The frets narrow each fifth by about 2¢, and the circle closes.', kb: 'comma' },
    { text: 'A fretted major third is about 14¢ wider than the pure one (5/4); unaccompanied singers, barbershop quartets above all, often tune it lower.', kb: 'tuning' },
    { text: 'Each edge of the map is drawn to the size of its pure interval: C–G, one edge, is 3/2 (1.58); C–F♯, three edges, is 45/32 (5.49).', kb: 'td' },
  ]),
  ...pool('blues', 'app', [
    { text: 'Click a bar of the 12-bar blues to see how the lead notes change meaning under its chord.', kb: 'twelveBar' },
    { text: 'Lead over the chord marks every pentatonic note: ✓ fits the chord (at Advanced, its harmonic number), ~ is the blue note, X rubs.', kb: 'fit', min: 'intermediate' },
    { text: 'Turn on both pentatonics to see where the minor and the major one overlap, and where they part.', kb: 'majorPentatonic', min: 'intermediate' },
    { text: 'Pick the blues’ root above the map: the whole map moves to that key.', kb: 'bluesBasics' },
  ]),
  ...pool('blues', 'lore', [
    { text: 'The 7th harmonic lies about 31¢ below the ♭7 fret: one explanation of why singers often place the blues ♭7 low.', kb: 'harmonic7',
      plain: 'One explanation of why blues singers often place the ♭7 a little low: a low A string also sounds, faintly, a note just under G, its 7th harmonic.' },
    { text: 'The “quick change”: many blues go to IV in bar 2 and back to I for bars 3 and 4.', kb: 'twelveBar' },
    { text: 'The “Hendrix chord”, E7♯9, holds both G♯ (the 3rd) and the ♯9, the note players call G (F𝄪 by letter): the blue third’s two sides at once.', kb: 'blue3', min: 'intermediate' },
    { text: 'Over the IV chord, four of the five pentatonic notes fit, more than over I or V.', kb: 'fit' },
  ]),
];
export const NECK_TIPS: Tip[] = [
  ...pool('key', 'app', [
    { text: 'Every number on the neck counts from the 1 of what is shown, filled red; a red star marks the key’s home.', kb: 'keyNeck',
      plain: 'On the neck a red star marks the key’s home note, wherever it falls.' },
    { text: 'Drag the neck’s top edge to make it taller or shorter; double-click it for the height it needs.', kb: 'keyNeck' },
    { text: 'Click a box’s name over the neck to see the key, and the chord, under the hand there. All boxes shows the whole neck.', kb: 'boxes',
      plain: 'Click a box’s name over the neck to see the key, and the chord, under the hand there.' },
    { text: 'Triads on strings 6–4 puts the chord on the three thickest strings; 5–3, 4–2 and 3–1 move it up the string sets.', kb: 'closeTriads', min: 'intermediate' },
    { text: 'Where a box holds more than one shape of the chord, the numbers beside Shape switch between them.', kb: 'voicings' },
    { text: 'Fingers shows how players finger the shape: 1 is the index, 4 the little finger; a bar is one finger across strings, most often the index.', kb: 'voicings' },
    { text: 'The chord’s scale, written beside the neck, is a button: it puts that scale beside the home’s, to compare.', kb: 'chordScale', min: 'intermediate' },
    { text: 'Pick another mode beside the key’s button: the same seven notes, counted from a new home, on the map and in the panel too. The key’s button brings the key back.', kb: 'modes', min: 'intermediate' },
  ]),
  ...pool('key', 'lore', [
    { text: 'The strings are tuned a 4th apart, except G to B, a major 3rd: that is why every shape bends out of line on the B string.', kb: 'boxes' },
    { text: 'Every movable major chord shape on the guitar is one of five open chords, C A G E D, slid up the neck.', kb: 'boxes' },
    { text: 'Santana’s “Oye Como Va” vamps Am7 to D9: A Dorian, the minor mode with a major 6th.', kb: 'modes', min: 'intermediate' },
    { text: '“Scarborough Fair” is a classic Dorian tune: minor, with a major 6th that brightens it.', kb: 'modes', min: 'intermediate' },
    { text: '“Sweet Home Alabama” circles D, C and G: it is usually heard as D Mixolydian, the major mode with a ♭7; some hear it in G major.', kb: 'modes', min: 'intermediate' },
    { text: 'Soul and funk rhythm players comp with small triads on the top strings: they cut through a band where a full barre chord would muddy it.', kb: 'closeTriads' },
    { text: 'In an inversion the lowest note is not the root but the 3rd or the 5th (in a 7th chord, the 7th too): the same chord, lighter on its feet.', kb: 'inversion' },
  ]),
  ...pool('blues', 'app', [
    { text: 'Pick a scale beside the key: minor pentatonic, blues scale or major pentatonic. The dim backdrop holds all of them at once.', kb: 'pentatonic', min: 'intermediate' },
    { text: 'Pick a chord of the twelve bars, and the neck shows its shape in the box.', kb: 'voicings' },
  ]),
  ...pool('blues', 'lore', [
    { text: 'B.B. King said he could never play slide, so he shook his finger on the string to sound like one: his famous vibrato.', kb: 'bends' },
    { text: 'Albert King played a right-handed guitar flipped over, left-handed, so he bent strings by pulling them down, and bent them farther than almost anyone.', kb: 'bends' },
    { text: 'Stevie Ray Vaughan and Jimi Hendrix often tuned down a half step, to E♭: easier bends and a darker tone (Vaughan’s very heavy strings needed it most).', kb: 'bends' },
    { text: 'B.B. King named his guitars Lucille, after the woman two men fought over the night he ran back into a burning dance hall to save his guitar.' },
    { text: 'The first box of the minor pentatonic is likely the most played shape in rock and blues: the blues scale adds just one note to it, the ♭5.', kb: 'bluesScale' },
  ]),
];

/** articles a Beginner's tips should not lead to yet */
const LATER = new Set(['vl', 'td', 'color', 'comma', 'tuning']);
/** whether a tip is offered at a level: one whose control the level has. Beginner gets the "Did you know?" tips too,
 *  in small doses, where they say a true thing in its words (goal G8, F14); none leads to an article it has not got */
export const tipFits = (t: Tip, level: Lv) => RANK[t.min ?? 'beginner'] <= RANK[level] && (level !== 'beginner' || !LATER.has(t.kb ?? ''));
/** the tip as a level reads it */
export const tipText = (t: Tip, level: Lv) => (level === 'beginner' && t.plain) || t.text;
