// Figure 13a, the key with two movable notes: a minor key with one switch for its 6th (♭6 or 6) and one for its 7th
// (♭7 or 7). For the setting chosen: its name and steps; its scale in one box of the app's neck (voicings.ts, boxes and
// scaleInBox), the two movable notes ringed; its seven triads with their numerals in the one count, the chords the
// last switch changed marked. The reader plays the scale up and down, the setting's cadence (v → i or V → i), and any
// chord.
import { H, S } from '../../view/svg';
import { mod } from '../../core/cd';
import { STRING_NAMES, TUNING, pitchName } from '../../models/pitch';
import { boxes, scaleInBox } from '../../models/voicings';
import { pcOf } from '../../models/note';
import { GRIPS, minorSetting, strum, strumGrip, type Setting } from '../keyTheory';
import { bar, choice, frame, playButton, readout, svgBox } from './kit';
import type { BookState } from './state';

/** a chord strummed: its grip where the chapters name one, else close from its root in the octave of C3 */
export function chordStep(name: string, notes: string[], dur: number) {
  if (GRIPS[name]) return strumGrip(name, dur);
  const r = 48 + pcOf(notes[0]), ms = notes.map(n => r + mod(pcOf(n) - pcOf(notes[0]), 12));
  return strum(ms, dur, `${name}: ${ms.map(m => pitchName(m, notes)).join(' ')}`);
}
/** the scale of a setting up an octave from the tonic below middle C, and back down by the same notes */
export function scaleRun(s: Setting) {
  const t = 57 + mod(pcOf(s.notes[0]) - 9, 12), up = [...s.frets.map(f => t + f), t + 12];
  return [...up, ...up.slice(0, -1).reverse()];
}

export function twoSwitches(st: BookState, params: Record<string, string>): HTMLElement {
  const tonic = (params.key ?? 'Am').replace(/m$/, ''), r0 = pcOf(tonic);
  const box = boxes(r0, true).find(b => b.shape === 'E') ?? boxes(r0, true)[0];
  let six = false, seven = false, prev = minorSetting(tonic, false, false), now = prev;
  const out = readout(), name = H('p', { class: 'book-setting' }), row = H('div', { class: 'book-chordrow' });
  const lo = Math.max(1, box.lo - 1), hi = box.hi + 1, X0 = 40, FW = 56, Y0 = 22, SP = 22, W = X0 + (hi - lo + 1) * FW + 16;
  const svg = svgBox(W, Y0 + 5 * SP + 34, `${tonic} minor on the neck, frets ${box.lo} to ${box.hi}`, 'fd book-switchneck');
  const g = S('g'); svg.append(g);
  const x = (f: number) => X0 + (f - lo + 0.5) * FW, y = (s: number) => Y0 + (5 - s) * SP;
  const draw = () => {
    now = minorSetting(tonic, six, seven);
    g.replaceChildren();
    for (let s = 0; s < 6; s++) g.append(S('text', { x: 6, y: y(s) + 4, class: 'fd-pos' }, STRING_NAMES[s]), S('line', { x1: X0, y1: y(s), x2: W - 16, y2: y(s), class: 'fd-str' }));
    for (let f = lo; f <= hi + 1; f++) g.append(S('line', { x1: X0 + (f - lo) * FW, y1: y(5), x2: X0 + (f - lo) * FW, y2: y(0), class: 'fd-fret' }));
    for (let f = lo; f <= hi; f++) g.append(S('text', { x: x(f), y: y(0) + 28, 'text-anchor': 'middle', class: 'fd-num' }, String(f)));
    const pcs = now.notes.map(pcOf), movable = [pcs[5], pcs[6]];
    for (const [s, f] of scaleInBox(pcs, box)) {
      const pc = mod(TUNING[s] + f, 12), nm = now.notes[pcs.indexOf(pc)], root = pc === r0, mv = movable.includes(pc);
      g.append(S('circle', { cx: x(f), cy: y(s), r: 9.5, class: 'book-ndot' + (root ? ' root' : '') }),
        S('text', { x: x(f), y: y(s) + 3.8, 'text-anchor': 'middle', class: 'book-nname' + (root ? ' root' : '') }, nm));
      if (mv) g.append(S('circle', { cx: x(f), cy: y(s), r: 13, class: 'book-movering' }));
    }
    name.replaceChildren(H('b', {}, `${tonic} ${now.name}`), `: ${now.notes.join(' ')}`, H('span', { class: 'book-steps' }, ` · steps in frets ${now.steps.join(' ')}`));
    row.replaceChildren(...now.chords.map((c, i) => {
      const changed = c.name !== prev.chords[i].name;
      const b = H('button', { type: 'button', class: 'book-chordchip' + (changed ? ' changed' : ''), 'data-chord': c.name, 'aria-label': `${c.name}, ${c.numeral}${changed ? ', changed by the last switch' : ''}: play it` },
        H('b', {}, c.name), H('span', {}, c.numeral));
      b.addEventListener('click', () => { st.voice([chordStep(c.name, c.notes, 2.2)]); out.textContent = `${c.name} (${c.numeral}): ${c.notes.join(' ')}.`; });
      return b;
    }));
  };
  const say = () => {
    const ch = now.chords.filter((c, i) => c.name !== prev.chords[i].name);
    out.textContent = ch.length ? `Changed: ${ch.map(c => `${prev.chords[now.chords.indexOf(c)].name} → ${c.name} (${c.numeral})`).join(', ')}.` : '';
  };
  const n6 = minorSetting(tonic, true, false).notes[5], f6 = prev.notes[5], n7 = minorSetting(tonic, false, true).notes[6], f7 = prev.notes[6];
  const s6 = choice('The 6th', [['f', `${f6} (♭6)`], ['r', `${n6} (6)`]], 'f', v => { prev = now; six = v === 'r'; draw(); say(); }, true);
  const s7 = choice('The 7th', [['f', `${f7} (♭7)`], ['r', `${n7} (7)`]], 'f', v => { prev = now; seven = v === 'r'; draw(); say(); }, true);
  let playing: string | null = null;
  const run = (tag: string, steps: Parameters<BookState['voice']>[0], secs: number) => {
    if (playing === tag) { st.quiet(); playing = null; sync(); return; }
    st.voice(steps); playing = tag; sync();
    const t = window.setTimeout(() => { if (playing === tag) { playing = null; sync(); } }, secs * 1000); st.onDispose(() => clearTimeout(t));
  };
  const scaleB = playButton('Scale, up and down', () => { const ms = scaleRun(now); run('scale', ms.map((m, i) => strum([m], i === ms.length - 1 ? 1.2 : 0.4, pitchName(m, now.notes))), 0.4 * (ms.length - 1) + 1.2); }, () => playing === 'scale');
  const cadB = playButton('Cadence', () => {
    const v = now.chords[4], i = now.chords[0];
    run('cad', [chordStep(v.name, v.notes, 1.6), chordStep(i.name, i.notes, 2.4)], 4);
    out.textContent = `${v.name} (${v.numeral}) → ${i.name} (${i.numeral})` + (v.numeral === 'V' ? `: ${v.notes[1]} is the leading tone, a fret under ${tonic}.` : `: no leading tone; ${v.notes[1]} is two frets under ${tonic}.`);
  }, () => playing === 'cad', 'Play the cadence, v → i or V → i');
  const sync = () => { scaleB.sync(); cadB.sync(); };
  draw();
  out.textContent = 'Throw a switch: the chords it changes are marked.';
  return frame('book-fig-twoswitches', bar(s6.el, s7.el), name, svg, row, bar(scaleB.el, cadB.el), out);
}
