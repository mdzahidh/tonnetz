// One shape of the guitar, heard as it is held (F230), and the change from one chord to another (F242): their buttons, lit while
// they sound, also through a redraw.
import type { TypedChord } from './chordText';
import { openMenu } from './ctxMenu';
import type { Frets } from './grips';
import { onMenu } from './menu';
import { playChords, playShape, playSong, stopPlaying } from './play';
import { addButton, playIcon } from './progRow';
import { H } from './svg';
import { fretString, TUNING, type Voicing } from './voicings';

/** the chord and the shape that sound */
let ringing = '';
const lit = (b: HTMLElement, name: string, on: boolean) => { b.replaceChildren(playIcon(on)); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Stop' : `Hear ${name}${b.dataset.one ? '' : b.dataset.two ? ' in these shapes' : ' in this shape'}`; b.setAttribute('aria-label', b.title); };
const relight = () => document.querySelectorAll<HTMLElement>('.hear').forEach(x => lit(x, x.dataset.hear!.replace(/ \S+$/, ''), x.dataset.hear === ringing));
export function hearButton(name: string, frets: Frets | null, tip = 'Several shapes are on show, or none: pick one to hear it'): HTMLElement {
  if (!frets) { const b = H('button', { type: 'button', class: 'playb off', title: tip, 'aria-label': tip, 'aria-disabled': 'true' }, playIcon(false)); return b; }
  const g = `${name} ${fretString({ frets } as Voicing)}`, b = H('button', { type: 'button', class: 'playb hear', 'data-hear': g, ...(frets.filter(f => f !== null).length === 1 ? { 'data-one': '1' } : {}) });
  lit(b, name, g === ringing);
  b.addEventListener('click', () => {
    if (ringing === g) { stopPlaying(); return; }
    if (!playShape(frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])), () => { if (ringing === g) { ringing = ''; relight(); } })) return;
    ringing = g; relight();
  });
  return b;
}

const midi = (g: Frets) => g.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));
/** the one shape a chord is drawn in on the neck now, if it is */
let drawnIn: (c: TypedChord) => Frets | null = () => null;
export const hearsBy = (f: typeof drawnIn) => { drawnIn = f; };
/** one chord into the next (F242): in the two shapes on the neck where both are drawn; else voice by voice, as the panel says they move */
export function hearChange(a: TypedChord, b: TypedChord, done: () => void = () => {}, shapes: [Frets | null, Frets | null] = [drawnIn(a), drawnIn(b)]) {
  const [x, y] = shapes;
  if (x && y) return !!playSong([{ notes: midi(x), beats: 2 }, { notes: midi(y), beats: 4 }], { bpm: 96, meter: 4, from: 0, click: () => false, again: () => false, tick: () => false, done });
  return playChords([a, b], i => { if (i === null) done(); });
}
/** the button for it, on the arrow between the two chords on the neck */
export function changeButton(a: TypedChord, b: TypedChord, shapes: [Frets | null, Frets | null]): HTMLElement {
  const code = (f: Frets | null) => (f ? fretString({ frets: f } as Voicing) : '-'), g = `${a.name} → ${b.name} ${shapes.map(code).join('/')}`, el = H('button', { type: 'button', class: 'playb hear', 'data-hear': g, ...(shapes.every(Boolean) ? { 'data-two': '1' } : { 'data-one': '1' }) });
  lit(el, `${a.name} → ${b.name}`, g === ringing);
  el.addEventListener('click', () => { if (ringing === g) { stopPlaying(); return; } if (hearChange(a, b, () => { if (ringing === g) { ringing = ''; relight(); } }, shapes)) { ringing = g; relight(); } });
  return el;
}
/** a move's row in a panel: beside it what puts its two chords in the Composer, and in its menu that and hearing it */
export function changeLine(row: HTMLElement, cs: [TypedChord, TypedChord], take: (cs: TypedChord[]) => void): HTMLElement {
  const name = cs.map(c => c.name).join(' → '), box = H('div', { class: 'mline' }, row, addButton(name, () => take(cs)));
  onMenu(box, at => openMenu(name, [{ name: 'Hear the change', go: () => { hearChange(...cs); } }, { name: 'Add both to the Composer', go: () => take(cs) }], at));
  return box;
}
