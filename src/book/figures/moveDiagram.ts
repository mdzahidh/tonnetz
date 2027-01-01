// move-diagram (Chapters 14, 15, 16, 22; docs/BOOK_FIGURES-III-V.md): one chord change as the app's line diagram, the
// first chord's notes above and the second's below on one scale of half steps, a level line for each held note and an
// arrow for each note that moves, labeled in frets; VL's pairing (transitions.ts voiceMoves). With key=, the two
// numerals, from Intermediate. A click, or the play button, sounds the two chords close above the first one's root,
// the held notes ringing through.
import { midiHz } from '../../models/pitch';
import { H } from '../../view/svg';
import { lineDiagram, type LineMove } from '../../view/lineDiagram';
import type { Level } from '../book';
import { type Step, tone } from '../listen';
import { moveOf, movedMidi, numeralIn } from './chords35';
import { frame, playButton, readout, bar } from './kit';
import type { BookState } from './state';

/** the two chords as one step: held voices ring 3 s, a moving voice sounds its first note 1.5 s, then its second */
export function moveStep(m: LineMove, low = 55): Step {
  const { from, to } = movedMidi(m, low);
  const voices = from.flatMap((a, i) => (a === to[i] ? [tone(midiHz(a))] : [{ ...tone(midiHz(a)), until: 1.5 }, { ...tone(midiHz(to[i])), at: 1.5 }]));
  return { amps: [], dur: 3, voices, label: `${m.src.name} → ${m.dst.name}` };
}
/** the move said in words: "G → A, up 2; C and E held. 2 frets in all." */
export function moveWords(m: LineMove & { total: number }) {
  const mv = m.moves.map(v => `${v.from} → ${v.to}, ${v.frets > 0 ? 'up' : 'down'} ${Math.abs(v.frets)}`).join('; ');
  const held = m.held.length ? `; ${m.held.join(' and ')} held` : '';
  return `${mv || 'nothing moves'}${held}. ${m.total} fret${m.total === 1 ? '' : 's'} in all.`;
}

/** a playable move, for any figure that shows one under its own drawing */
export function movePanel(st: BookState, m: LineMove & { total: number }, note = '') {
  const box = H('div', { class: 'book-move', role: 'button', tabindex: '0', 'aria-label': `Play ${m.src.name}, then ${m.dst.name}` }, lineDiagram(m));
  let on = false, t = 0;
  const play = () => {
    if (on) { st.quiet(); on = false; pb.sync(); return; }
    st.voice([moveStep(m)]); on = true; pb.sync(); clearTimeout(t);
    t = window.setTimeout(() => { on = false; pb.sync(); }, 3000);
  };
  st.onDispose(() => clearTimeout(t));
  box.addEventListener('click', play);
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
  const pb = playButton(`${m.src.name} → ${m.dst.name}`, play, () => on, `Play ${m.src.name}, then ${m.dst.name}`);
  const out = readout(); out.textContent = (note ? note + ' ' : '') + moveWords(m);
  return { el: H('div', { class: 'book-movebox' }, box, bar(pb.el), out), play };
}

export function moveDiagram(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const m = moveOf(p.from ?? 'C', p.to ?? 'Am');
  const key = p.key ? { tonic: p.key.replace(/m$/, ''), kind: (/m$/.test(p.key) ? 'm' : '') as '' | 'm' } : null;
  const nums = key && level !== 'beginner' ? [numeralIn(key, m.src.name, m.dst.name), numeralIn(key, m.dst.name)] : null;
  const note = nums && nums[0] && nums[1] ? `In ${p.key}: ${nums[0]} → ${nums[1]}.` : '';
  return frame('book-fig-move', movePanel(st, m, note).el);
}
