// blues-fit (21a, docs/BOOK_FIGURES-III-V.md): the 12-bar strip and, under it, the five notes of the blues in box 1.
// With a bar picked each note carries the Blues view's mark for that bar's chord (theory.ts markOver): fits (a green
// check), blue (the chord's ♭3, a blue tilde), rubs (an orange X); and the line "3 of 5 fit". From Intermediate each
// dot also shows its number from the chord's root. A click on a note holds it over the bar's chord. The rule is the
// app's own: a note fits when it is harmonic 1, 3, 5, 7 or 9 of the chord's root, on the frets.
import { midiHz } from '../../models/pitch';
import { S } from '../../view/svg';
import { blues, markOf, type Mark } from '../../view/theory';
import { pcOf } from '../../models/note';
import type { Level } from '../book';
import { tone } from '../listen';
import { frame, readout } from './kit';
import { midiAt } from './neckKit';
import { boxNeck } from './bluesBox';
import { BAR_S, bluesForm, bluesStrip, openGrip, strum, type BarChord } from './twelveBars';
import type { BookState } from './state';

/** each of the five notes over a chord: its mark */
export function fitsOver(root: string, chordRoot: string) {
  const b = blues(root);
  return (['1', '♭3', '4', '5', '♭7'] as const).map(d => { const n = b.note(d); return { name: n.name, mark: markOf(n.pc - pcOf(chordRoot)) }; });
}
const GLYPH: Record<Mark, string> = { fit: 'M-4.5 0l3 3.2 6-7', blue: 'M-5 1.5c1.6-3 3.4-3 5 0s3.4 3 5 0', rub: 'M-4 -4l8 8M4 -4l-8 8', color: 'M-4 0h8' };
const SAY: Record<Mark, string> = { fit: 'fits', blue: 'blue', rub: 'rubs', color: 'a color note' };

export function bluesFit(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const root = p.key ?? 'A', out = readout();
  let chord: BarChord = bluesForm(root)[0];
  const bx = boxNeck(st, root, level, `The five notes of the blues in ${root} in box 1, each marked over the bar's chord`, (s, f) => {
    const m = markOf(midiAt(s, f) - pcOf(chord.root));
    st.voice([{ ...strum(openGrip(chord), 2.5, chord.name), voices: [...strum(openGrip(chord), 2.5, chord.name).voices!, { ...tone(midiHz(midiAt(s, f))), at: 0.1 }] }]);
    out.textContent = `Over ${chord.name}, the note at string ${6 - s}, fret ${f} ${SAY[m]}.`;
  });
  const marks = S('g'); bx.n.over.append(marks);
  const show = (i: number, c: BarChord) => {
    chord = c; marks.replaceChildren();
    for (const d of bx.dots) {
      const m = markOf(midiAt(d.s, d.f) - pcOf(c.root)), x = bx.n.x(d.f) + 16, y = bx.n.y(d.s) - 8;
      d.g.classList.toggle('on', m === 'fit'); d.g.dataset.mark = m;
      marks.append(S('circle', { cx: x, cy: y, r: 7.5, class: `book-mark ${m}` }), S('path', { d: GLYPH[m], transform: `translate(${x} ${y})`, class: `book-markg ${m}` }));
    }
    bx.nums(pcOf(c.root));
    const fs = fitsOver(root, c.root), n = fs.filter(x => x.mark === 'fit').length;
    out.textContent = `Bar ${i + 1}, ${c.name}: ${fs.map(x => `${x.name} ${SAY[x.mark]}`).join(', ')}. ${n} of 5 fit.`;
  };
  const strip = bluesStrip(st, level, bluesForm(root), { onPick: show, barStep: (i, c) => strum(openGrip(c), BAR_S, `bar ${i + 1}: ${c.name}`) });
  strip.pick(0);
  return frame('book-fig-bluesfit', strip.el, bx.n.svg, out);
}
