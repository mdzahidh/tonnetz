// guide-tones (22, docs/BOOK_FIGURES-III-V.md): the 12-bar strip over the 4th and 3rd strings of the neck, frets 3 to
// 8. With a bar picked, the chord's 3 and ♭7 (its guide tones) are lit, each with its note and its number; arrows
// from the previous bar's two notes show how far each moved, in frets. Play runs the form in guide tones alone over a
// quiet bass on the root (a plain tone); a switch puts B♭7 (the tritone substitute, ♭II7) in bar 12: the two notes
// stay, the bass changes. The notes are found on the two strings, not typed in.
import { midiHz } from '../../models/pitch';
import { S } from '../../view/svg';
import { mod } from '../../core/cd';
import { pcOf, spellUp } from '../../models/note';
import type { Level } from '../book';
import { type Step, tone } from '../listen';
import { bar, choice, frame, readout } from './kit';
import { bookNeck, midiAt, neckDot } from './neckKit';
import { BAR_S, bluesForm, bluesStrip, type BarChord } from './twelveBars';
import type { BookState } from './state';

export const LO = 3, HI = 8, LOWER = 2, UPPER = 3;
/** a chord's 3 and ♭7 on the 4th and 3rd strings, inside frets 3 to 8, the two frets nearest each other */
export function guidePair(c: { tones: string[] }) {
  const g = [{ name: c.tones[1], role: '3' }, { name: c.tones[3], role: '♭7' }];
  const at = (s: number, pc: number) => [...Array(HI - LO + 1).keys()].map(i => LO + i).filter(f => mod(midiAt(s, f), 12) === pc);
  const opts = [[0, 1], [1, 0]].flatMap(([a, b]) => at(LOWER, pcOf(g[a].name)).flatMap(fl => at(UPPER, pcOf(g[b].name)).map(fu => ({ lower: { ...g[a], f: fl }, upper: { ...g[b], f: fu } }))));
  return opts.sort((x, y) => Math.abs(x.lower.f - x.upper.f) - Math.abs(y.lower.f - y.upper.f))[0];
}
/** the tritone substitute for the V7 of a blues: the dominant 7th a half step above home */
export function subOf(root: string): BarChord {
  const r = spellUp(root, 1, 1);
  return { name: r + '7', root: r, numeral: '♭II7', tones: [r, spellUp(r, 2, 4), spellUp(r, 4, 7), spellUp(r, 6, 10)] };
}
/** the bass: the root as a plain tone from E2 up (MIDI 40 to 51) */
export const bassMidi = (root: string) => 40 + mod(pcOf(root) - 4, 12);
/** one bar in guide tones: the two notes and the quiet bass */
export function guideStep(c: BarChord, label: string): Step {
  const p = guidePair(c);
  return { amps: [], dur: BAR_S, label, voices: [tone(midiHz(midiAt(LOWER, p.lower.f))), tone(midiHz(midiAt(UPPER, p.upper.f))), { f: midiHz(bassMidi(c.root)), amps: [0.6] }] };
}

export function guideTones(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const root = p.key ?? 'A', out = readout();
  let form = bluesForm(root);
  const n = bookNeck(`The 4th and 3rd strings, frets ${LO} to ${HI}: the guide tones of the bar picked`, LO, HI, { strings: [LOWER, UPPER], sp: 62, top: 56, fw: 60 });
  const show = (i: number, c: BarChord) => {
    n.dots.replaceChildren(); n.over.replaceChildren();
    const now = guidePair(c), was = guidePair(form[(i + 11) % 12]);
    for (const [s, x, w] of [[LOWER, now.lower, was.lower], [UPPER, now.upper, was.upper]] as const) {
      neckDot(n, s, x.f, x.name, 'on', 13);
      n.over.append(S('text', { x: n.x(x.f) + 18, y: n.y(s) + 4.5, class: 'book-role' }, x.role));
      const d = x.f - w.f;
      if (d) {
        const y = n.y(s) - 17, x1 = n.x(w.f), x2 = n.x(x.f), sgn = Math.sign(d);
        n.over.append(S('path', { d: `M${x1} ${y}Q${(x1 + x2) / 2} ${y - 16} ${x2 - sgn * 4} ${y - 2}`, class: 'book-arrowline' }),
          S('path', { d: `M${x2 - sgn * 10} ${y - 5}L${x2 - sgn * 4} ${y - 2}L${x2 - sgn * 7} ${y - 9}`, class: 'book-arrowline' }),
          S('text', { x: (x1 + x2) / 2, y: y - 14, 'text-anchor': 'middle', class: 'book-arrowtext' }, `${d > 0 ? '+' : '−'}${Math.abs(d)}`));
      }
    }
    const moved = now.lower.f - was.lower.f;
    out.textContent = `Bar ${i + 1}, ${c.name}: ${now.lower.name} (${now.lower.role}) at fret ${now.lower.f} and ${now.upper.name} (${now.upper.role}) at fret ${now.upper.f}`
      + (moved ? `; from bar ${i ? i : 12}, both moved ${Math.abs(moved)} fret${Math.abs(moved) === 1 ? '' : 's'} ${moved > 0 ? 'up' : 'down'}.` : '; the same two notes as the bar before.');
  };
  const strip = bluesStrip(st, level, form, {
    onPick: show, label: 'Play in guide tones',
    barStep: (i, c) => guideStep(c, `bar ${i + 1}: ${c.name}`), tail: () => [guideStep(form[0], 'and home')],
  });
  const sub = choice('Bar 12', [['plain', bluesForm(root)[11].name], ['sub', subOf(root).name]], 'plain', v => {
    form = bluesForm(root); if (v === 'sub') form[11] = subOf(root); strip.setForm(form);
  }, true);
  strip.pick(0);
  return frame('book-fig-guide', strip.el, bar(sub.el), n.svg, out);
}
