// twelve-bars (20a, docs/BOOK_FIGURES-III-V.md): the twelve bars of the blues on the root named, as the Blues view's
// strip, three lines of four, each bar its chord and, from Intermediate, its numeral; beside it the bar's chord as its
// three roots on a piece of the map (IV ← I → V, one row of 5ths) and as a chord grid. A click on a bar sounds its
// chord; play runs one chorus, one strum a bar, the bar sounding lit; a switch offers the quick change (IV7 in bar 2).
// The strip itself (bluesStrip) is shared by blues-fit and guide-tones. The form and the chords are blues() (theory.ts).
import { midiHz } from '../../models/pitch';
import { H, S } from '../../view/svg';
import { POS, fret, mod, type Pt } from '../../core/cd';
import { blues, type BluesChord } from '../../models/blues';
import { pcOf } from '../../models/note';
import { voicings, fretString, type Voicing } from '../../models/voicings';
import type { Level } from '../book';
import { type Step, type Voice, tone } from '../listen';
import { bar, choice, frame, playButton, readout } from './kit';
import { at, lattice } from './lattice';
import { gripGrid } from './gripGrid';
import type { BookState } from './state';

/** one bar's chord: a blues chord, or one slipped in (B♭7 in bar 12) */
export interface BarChord { name: string; root: string; numeral: string; tones: string[] }
const asBar = (c: BluesChord): BarChord => ({ name: c.name, root: c.root, numeral: c.numeral, tones: c.tones });
/** the form on a root: the plain twelve bars, or with the quick change (IV7 in bar 2) */
export function bluesForm(root: string, quick = false): BarChord[] {
  const b = blues(root), form = b.form.map(asBar);
  if (quick) form[1] = asBar(b.chords[1]);
  return form;
}
/** a chord's grip in the open position, as the neck's voicings offer it nearest the nut */
export function openGrip(c: { tones: string[] }): Voicing {
  const pcs = c.tones.map(pcOf), vs = voicings(pcs, pcs[0]);
  return vs.reduce((a, b) => (b.pos < a.pos ? b : a));
}
/** one strum of a grip, low string first, 20 ms apart, held for dur seconds */
export const strum = (v: Voicing, dur: number, label: string): Step =>
  ({ amps: [], dur, voices: v.midi.map((m, i): Voice => ({ ...tone(midiHz(m)), at: i * 0.02 })), label });
export const BAR_S = 1.2;

export interface Strip { el: HTMLElement; pick(i: number): void; setForm(f: BarChord[]): void; picked(): number; stop(): void }
/** the twelve bars as buttons (`.book-bar`), three lines of four; play runs the steps barStep gives, one a bar, the bar
 *  sounding lit, and ends after one chorus */
export function bluesStrip(st: BookState, level: Level, form0: BarChord[], o: { onPick(i: number, c: BarChord): void; barStep(i: number, c: BarChord): Step; tail?: () => Step[]; label?: string }): Strip {
  let form = form0, cur = 0, playing = false, timers: number[] = [];
  const grid = H('div', { class: 'book-bars', role: 'group', 'aria-label': 'The twelve bars' });
  const bs: HTMLButtonElement[] = [];
  const draw = () => {
    grid.replaceChildren(); bs.length = 0;
    form.forEach((c, i) => {
      const b = H('button', { type: 'button', class: 'book-bar', 'data-bar': i + 1, 'aria-pressed': String(i === cur), 'aria-label': `Bar ${i + 1}: ${c.name}` },
        H('span', { class: 'book-bar-n' }, String(i + 1)), H('b', {}, c.name), ...(level !== 'beginner' ? [H('span', { class: 'book-bar-num' }, c.numeral)] : [])) as HTMLButtonElement;
      b.addEventListener('click', () => { stopRun(); pick(i); st.voice([o.barStep(i, form[i])]); });
      bs.push(b); grid.append(b);
    });
  };
  const light = (i: number | null) => bs.forEach((b, k) => b.classList.toggle('now', k === i));
  const pick = (i: number) => { cur = i; bs.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); o.onPick(i, form[i]); };
  const stopRun = () => { timers.forEach(t => clearTimeout(t)); timers = []; if (playing) { st.quiet(); playing = false; light(null); pb.sync(); } };
  st.onDispose(() => { timers.forEach(t => clearTimeout(t)); });
  const pb = playButton(o.label ?? 'Play the twelve bars', () => {
    if (playing) { stopRun(); return; }
    const steps = [...form.map((c, i) => o.barStep(i, c)), ...(o.tail?.() ?? [])];
    st.voice(steps); playing = true; pb.sync();
    let t = 0;
    steps.forEach((s, i) => { timers.push(window.setTimeout(() => { if (i < 12) { light(i); pick(i); } else light(null); }, t * 1000)); t += s.dur; });
    timers.push(window.setTimeout(() => { playing = false; light(null); pb.sync(); }, t * 1000 + 30));
  }, () => playing, 'Play the whole form: one chorus');
  draw();
  return { el: H('div', { class: 'book-strip12' }, grid, bar(pb.el)), pick, picked: () => cur, stop: stopRun,
    setForm(f) { stopRun(); form = f; draw(); pick(Math.min(cur, 11)); } };
}

/** the bar's chord as a small grid, lying as the app's neck does (F203), its grip written under it */
export function gripSvg(v: Voicing, name: string) {
  return H('div', { class: 'book-gridsvg' }, gripGrid(v.frets, { title: name }), H('span', { class: 'book-grid-frets' }, fretString(v)));
}

export function twelveBars(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const root = p.key ?? 'A', b = blues(root), out = readout();
  // the three roots on one row of the map: IV ← I → V, each a 5th from the next (the chords' 7ths have no point on
  // the map, so the piece shows the roots alone)
  const r0 = pcOf(root), I: Pt = [POS[r0], 0], roots: Pt[] = [[I[0] - 1, 0], I, [I[0] + 1, 0]];
  const lat = lattice(`The three roots of a blues in ${root} on one row of the map: ${b.chords[1].root}, ${root}, ${b.chords[2].root}`, mod(r0, 12), I, level);
  lat.draw(roots, { onNote: q => { const c = b.chords.find(x => pcOf(x.root) === fret(q)) ?? b.chords[0]; st.voice([strum(openGrip(c), 2, c.name)]); } });
  lat.fit(roots, 0.6, 3.6);
  lat.svg.classList.add('book-rootrow');
  const ring = S('circle', { r: 0.42, class: 'book-here' }); lat.over.append(ring);
  const gridBox = H('div', { class: 'book-gridbox' });
  const show = (c: BarChord) => {
    const k = b.chords.findIndex(x => x.name === c.name), [x, y] = at(roots[[1, 0, 2][k]]);
    ring.setAttribute('cx', String(x)); ring.setAttribute('cy', String(y));
    gridBox.replaceChildren(gripSvg(openGrip(c), c.name));
  };
  const strip = bluesStrip(st, level, bluesForm(root), {
    onPick: (i, c) => { show(c); out.textContent = `Bar ${i + 1}: ${c.name}, ${c.tones.join(' ')} (${fretString(openGrip(c))}).`; },
    barStep: (i, c) => strum(openGrip(c), BAR_S, `bar ${i + 1}: ${c.name}`),
  });
  const quick = choice('The form', [['plain', 'Plain'], ['quick', 'Quick change']], 'plain', v => strip.setForm(bluesForm(root, v === 'quick')));
  strip.pick(0); out.textContent = 'Click a bar to hear its chord.';
  return frame('book-fig-12', strip.el, bar(quick.el), H('div', { class: 'book-12side' }, lat.svg, gridBox), out);
}
