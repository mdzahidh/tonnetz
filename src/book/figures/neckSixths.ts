// neck-sixths (18c, F43; docs/BOOK_FIGURES-III-V.md): the app's neck from the nut to fret 12 with the key's scale
// walked in 6ths on the G string and the top string. Each pair's two notes lit and joined, the B string between them
// drawn muted (x). Next and back step along (the pair before stays faintly lit); a click sounds the pair; while the
// chapter's "sixths-walk" plays, the pair sounding is the one lit. Under the neck: the pair's notes and its shape and,
// from Intermediate, major or minor 6th and the chord whose 3rd and root it is.
// Every note comes from the key's scale (spellUp) and the app's TUNING; nothing is typed in.
import { midiHz } from '../../models/pitch';
import { H, S } from '../../view/svg';
import type { Level } from '../book';
import { tone } from '../listen';
import { HIGH, LOW, MUTED, sixthsOf, walkPair, type Sixth } from './sixths';
import { ICON, bar, button, frame, pressable, readout } from './kit';
import { bookNeck, neckDot } from './neckKit';
import type { BookState } from './state';

export function neckSixths(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', pairs = sixthsOf(key), hi = 12;
  let at = 0, shown = '';
  const neck = bookNeck(`The key of ${key} in 6ths on the G string and the top string`, 0, hi, { fw: Math.min(44, 600 / (hi + 1)) });
  const out = readout();
  const sound = (s: Sixth) => st.voice([{ amps: [], dur: 1.6, voices: s.midi.map(m => tone(midiHz(m))) }]);
  const shapeOf = (s: Sixth) => (s.frets[0] === s.frets[1] ? 'both fingers at one fret' : `the G string ${s.frets[0] - s.frets[1] === 1 ? 'one fret' : `${s.frets[0] - s.frets[1]} frets`} higher`);
  const draw = (k: number, sounding: boolean) => {
    neck.under.replaceChildren(); neck.dots.replaceChildren(); neck.over.replaceChildren();
    const s = pairs[k], prev = !sounding && k > 0 ? pairs[k - 1] : null;
    if (prev) prev.frets.forEach((f, j) => neckDot(neck, j ? HIGH : LOW, f, prev.names[j], 'dim'));
    const [xl, xh] = s.frets.map(f => neck.x(f)), yl = neck.y(LOW), yh = neck.y(HIGH), ym = neck.y(MUTED);
    neck.under.append(S('path', { d: `M${xl} ${yl}L${xh} ${yh}`, class: 'book-join' }));
    // the B string, muted where the pair crosses it: a drawn x in the text's color
    const xm = (xl + xh) / 2, r = 6;
    const mute = S('g', { class: 'book-mute' });
    mute.append(S('circle', { cx: xm, cy: ym, r: 9, class: 'book-mute-bg' }), S('path', { d: `M${xm - r} ${ym - r}L${xm + r} ${ym + r}M${xm + r} ${ym - r}L${xm - r} ${ym + r}`, class: 'book-mute-x' }));
    neck.over.append(mute);
    const g = S('g', { class: 'book-shape' });
    s.frets.forEach((f, j) => g.append(neckDot(neck, j ? HIGH : LOW, f, s.names[j], 'on')));
    neck.dots.append(g);
    pressable(g, `Play ${s.names[0]} and ${s.names[1]}, frets ${s.frets.join(' ')}`, () => sound(s));
    const deeper = level !== 'beginner' ? ` A ${s.quality} 6th: the ${s.third} and the root of ${s.chord}, turned over.` : '';
    out.textContent = `${k + 1} of ${pairs.length}. ${s.names[0]} under ${s.names[1]}, frets ${s.frets.join(' ')}: ${shapeOf(s)}.${deeper}`;
    back.disabled = k === 0; next.disabled = k === pairs.length - 1;
  };
  const show = (k: number, sounding: boolean) => { const id = `${k} ${sounding}`; if (id !== shown) { shown = id; draw(k, sounding); } };
  const back = button('Back', ICON.left, () => { at = Math.max(0, at - 1); show(at, false); sound(pairs[at]); }, { label: 'Back a step' });
  const next = button('Next', ICON.right, () => { at = Math.min(pairs.length - 1, at + 1); show(at, false); sound(pairs[at]); }, { label: 'Next step' });
  show(at, false);
  // (the chapter's play button "sixths-walk": the pair sounding is lit as it plays)
  st.add({ el: neck.svg, draw: now => { const s = st.event?.listen === 'sixths-walk' ? st.now(now) : null; show(s ? walkPair(s.i, pairs.length) : at, !!s); } });
  return frame('book-fig-nsix', neck.svg, bar(back, next, H('span', { class: 'book-hint' }, 'Click the pair to hear it.')), out);
}
