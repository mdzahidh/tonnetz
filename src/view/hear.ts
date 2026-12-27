// One shape of the guitar, heard as it is held (F230): the button, lit while its shape sounds, also through a redraw.
import type { Frets } from './grips';
import { playShape, stopPlaying } from './play';
import { playIcon } from './progRow';
import { H } from './svg';
import { fretString, TUNING, type Voicing } from './voicings';

/** the chord and the shape that sound */
let ringing = '';
const lit = (b: HTMLElement, name: string, on: boolean) => { b.replaceChildren(playIcon(on)); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Stop' : `Hear ${name}${b.dataset.one ? '' : ' in this shape'}`; b.setAttribute('aria-label', b.title); };
export function hearButton(name: string, frets: Frets | null, tip = 'Several shapes are on show, or none: pick one to hear it'): HTMLElement {
  if (!frets) { const b = H('button', { type: 'button', class: 'playb off', title: tip, 'aria-label': tip, 'aria-disabled': 'true' }, playIcon(false)); return b; }
  const g = `${name} ${fretString({ frets } as Voicing)}`, b = H('button', { type: 'button', class: 'playb hear', 'data-hear': g, ...(frets.filter(f => f !== null).length === 1 ? { 'data-one': '1' } : {}) });
  const all = () => document.querySelectorAll<HTMLElement>('.hear').forEach(x => lit(x, x.dataset.hear!.replace(/ \S+$/, ''), x.dataset.hear === ringing));
  lit(b, name, g === ringing);
  b.addEventListener('click', () => {
    if (ringing === g) { stopPlaying(); return; }
    if (!playShape(frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])), () => { if (ringing === g) { ringing = ''; all(); } })) return;
    ringing = g; all();
  });
  return b;
}
