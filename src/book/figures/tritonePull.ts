// tritone-pull (The tritone, ch24; F106): the drawing the app shows with a dominant 7th's move, the very same function,
// for a chord the reader picks: the tritone's two notes on a line of half steps and where each goes. Play sounds the pair,
// then the two notes it lands on.
import { midiHz } from '../../models/pitch';
import { mod } from '../../core/cd';
import { tritoneDiagram } from '../../view/panel';
import { pcOf, spellUp } from '../../models/note';
import type { Level } from '../book';
import { tone } from '../listen';
import { bar, button, choice, frame, readout } from './kit';
import type { BookState } from './state';

/** the dominant 7th of a chord, its tritone, and the two notes it closes onto */
export function pullOf(to: string) {
  const minor = to.endsWith('m'), root = minor ? to.slice(0, -1) : to, V = spellUp(root, 4, 7);
  return { V: V + '7', lt: spellUp(V, 2, 4), sev: spellUp(V, 6, 10), root, third: spellUp(root, 2, minor ? 3 : 4), to3rd: minor ? 3 : 4 };
}
export function tritonePull(st: BookState, _p: Record<string, string>, _level: Level): HTMLElement {
  let to = 'C';
  const slot = document.createElement('div'), out = readout();
  const draw = () => { const t = pullOf(to); slot.replaceChildren(tritoneDiagram(t));
    out.textContent = `${t.V} to ${to}: ${t.lt} rises one fret to ${t.root}, ${t.sev} falls ${t.to3rd === 4 ? 'one fret' : 'two frets'} to ${t.third}.`; };
  const play = () => { const t = pullOf(to), low = 52 + mod(pcOf(t.lt) - 4, 12);      // (the leading tone from E3 up)
    st.voice([{ amps: [], dur: 3, voices: [{ ...tone(midiHz(low)), until: 1.5 }, { ...tone(midiHz(low + 6)), until: 1.5 }, { ...tone(midiHz(low + 1)), at: 1.5 }, { ...tone(midiHz(low + 1 + t.to3rd)), at: 1.5 }] }]); };
  const seg = choice('Into', ['C', 'Cm', 'F', 'Am', 'D'].map((x): [string, string] => [x, `${pullOf(x).V} → ${x}`]), to, v => { to = v; draw(); });
  draw();
  return frame('book-fig-pull', slot, bar(button('Play', null, play, { cls: 'book-btn-main' }), seg.el), out);
}
