// five-boxes (17b) and neck-box (17a; docs/BOOK_FIGURES-III-V.md): the app's neck in the key, nut to fret 15, with the
// key's five boxes (CAGED, boxes() in src/view/voicings.ts) and in each the home chord's shape the app plays there
// (boxShapes). five-boxes: every box as a band, named, the box at the nut drawn again past the 12th fret; from Advanced
// each shape's roots ringed. A click on a box sounds its home chord, then its notes from the lowest to the highest.
// neck-box: one box picked; the key's notes in it as dots (dim elsewhere), the home chord's shape lit, the red star on
// home; from Intermediate a switch puts the degree on every dot. A click on a dot sounds it; "Play the box" runs it
// from the lowest note to the highest and back down to the nearest home.
import { midiHz } from '../../models/pitch';
import { mod } from '../../core/cd';
import { boxShapes, boxes, scaleInBox, type Box, type Voicing } from '../../models/voicings';
import { shapeNo } from '../../view/neck';
import { pcOf, spellUp, MAJOR } from '../../models/note';
import type { Level } from '../book';
import { type Step, tone } from '../listen';
import { bar, choice, frame, playButton, pressable, readout } from './kit';
import { bookNeck, boxBand, midiAt, neckDot, star } from './neckKit';
import type { BookState } from './state';

const LAST = 15;
/** the key's notes spelled from its tonic, by pitch class */
export const keyNames = (key: string) => new Map(MAJOR.map((f, s) => [mod(pcOf(key) + f, 12), spellUp(key, s, f)]));
/** the degree of a pitch class in the major key: 1 … 7 */
export const degreeIn = (key: string, pc: number) => String(MAJOR.indexOf(mod(pc - pcOf(key), 12)) + 1);
/** the key's five boxes with the home chord's shape in each (the app's first), and the box at the nut again 12 up */
export function boxesOf(key: string) {
  const r = pcOf(key), tones = [r, r + 4, r + 7].map(x => mod(x, 12)), pcs = MAJOR.map(f => mod(r + f, 12));
  const all = boxes(r, false);
  const one = (b: Box) => ({ box: b, shape: boxShapes(tones, r, [], b)[0] as Voicing | undefined, notes: scaleInBox(pcs, b).filter(([, f]) => f <= LAST) });
  const list = all.map(one), copy = all[0].again && all[0].again.hi <= LAST ? one(all[0].again) : null;
  // the copy's shape: the box at the nut's shape moved 12 frets (open strings at the 12th)
  if (copy && list[0].shape) copy.shape = { ...list[0].shape, frets: list[0].shape.frets.map(f => (f === null ? null : f + 12)), midi: list[0].shape.midi.map(m => m + 12), pos: list[0].shape.pos + 12 };
  return { list, copy, pcs, tones };
}
const midiOfShape = (v: Voicing) => v.frets.flatMap((f, s) => (f === null ? [] : [midiAt(s, f)]));
/** a box's sound: its home chord strummed, then its notes from the lowest to the highest */
function boxSteps(v: Voicing | undefined, notes: [number, number][]): Step[] {
  const run = [...new Set(notes.map(([s, f]) => midiAt(s, f)))].sort((a, b) => a - b);
  return [...(v ? [{ amps: [], dur: 1.6, voices: midiOfShape(v).map((m, i) => ({ ...tone(midiHz(m)), at: i * 0.05 })) }] : []),
    ...run.map((m, i) => ({ amps: [], dur: i === run.length - 1 ? 0.9 : 0.28, voices: [tone(midiHz(m))] }))];
}
const playFor = (st: BookState, steps: Step[]) => { st.voice(steps); };
const onShape = (v: Voicing | undefined, s: number, f: number) => !!v && v.frets[s] === f;

export function fiveBoxes(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', B = boxesOf(key), names = keyNames(key), r = pcOf(key);
  const neck = bookNeck(`The neck in ${key}, nut to fret ${LAST}, with the five boxes`, 0, LAST, { fw: 38, top: 62 });
  neck.dots.setAttribute('pointer-events', 'none');   // (a click anywhere on a box picks it)
  let on: number | null = null;
  const out = readout();
  const items = [...B.list.map((x, i) => ({ ...x, i })), ...(B.copy ? [{ ...B.copy, i: 0 }] : [])];
  const draw = () => {
    neck.under.replaceChildren(); neck.dots.replaceChildren(); neck.over.replaceChildren();
    // the bands, their names in two rows so neighbors never touch (sorted up the neck, every other one higher)
    items.forEach((x, k) => {
      const g = boxBand(neck, x.box.lo, x.box.hi, `${x.box.shape} box`, 'press' + (on === x.i ? ' on' : ''), k % 2);
      g.dataset.box = x.box.shape;
      // (the bands overlap: a click on the neck goes to the box whose middle is nearest, below; the name takes its own)
      g.querySelector('rect')!.setAttribute('pointer-events', 'none');
      pressable(g, `The ${x.box.shape} box, frets ${x.box.lo} to ${x.box.hi}: play its ${key} chord, then its notes`, () => choose(k));
    });
    const seen = new Set<string>();
    for (const x of items) for (const [s, f] of x.notes) {
      const id = `${s},${f}`; if (seen.has(id)) continue; seen.add(id);
      const lit = items.some(y => onShape(y.shape, s, f)), root = mod(midiAt(s, f), 12) === r;
      neckDot(neck, s, f, names.get(mod(midiAt(s, f), 12)) ?? '', (lit ? 'on' : '') + (level === 'advanced' && lit && root ? ' ring' : ''), 9.5);
    }
  };
  const choose = (k: number) => { const x = items[k]; on = x.i; draw(); playFor(st, boxSteps(x.shape, x.notes));
    out.textContent = `The ${x.box.shape} box (box ${shapeNo(x.box.shape)}), frets ${x.box.lo} to ${x.box.hi}: ${key} as ${x.shape ? fretText(x.shape) : 'no shape'}.`; };
  neck.svg.addEventListener('click', e => {
    if ((e.target as Element).closest('.book-box')) return;
    const r = neck.svg.getBoundingClientRect(), vb = neck.svg.viewBox.baseVal, px = ((e.clientX - r.left) / r.width) * vb.width;
    const mid = (x: typeof items[number]) => (neck.x(Math.max(x.box.lo, 0.5)) + neck.x(x.box.hi)) / 2;
    choose(items.reduce((b, x, k) => (Math.abs(mid(x) - px) < Math.abs(mid(items[b]) - px) ? k : b), 0));
  });
  neck.svg.classList.add('book-press');
  draw();
  out.textContent = `In ${key}: ` + items.map(x => `${x.box.shape} box ${x.box.lo}–${x.box.hi}`).join(', ') + '. Click a box to hear it.';
  return frame('book-fig-boxes', neck.svg, out);
}
/** a grip as a chart writes it */
export const fretText = (v: Voicing) => { const xs = v.frets.map(f => (f === null ? 'x' : String(f))); return xs.some(x => x.length > 1) ? xs.join('-') : xs.join(''); };

export function neckBox(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', B = boxesOf(key), names = keyNames(key), r = pcOf(key);
  let pick = Math.max(0, B.list.findIndex(x => x.box.shape === (p.box ?? 'C'))), degrees = false;
  const neck = bookNeck(`The neck in ${key} with one box picked`, 0, LAST, { fw: 38 });
  const out = readout();
  let playing = false, t = 0;
  const draw = () => {
    const x = B.list[pick], cp = pick === 0 ? B.copy : null;
    neck.under.replaceChildren(); neck.dots.replaceChildren(); neck.over.replaceChildren();
    boxBand(neck, x.box.lo, x.box.hi, '', 'on'); if (cp) boxBand(neck, cp.box.lo, cp.box.hi, '', 'on');
    // every note of the key on the neck: in the box as dots, elsewhere dim
    const inside = new Set([...x.notes, ...(cp?.notes ?? [])].map(q => q.join()));
    for (let s = 0; s < 6; s++) for (let f = 0; f <= LAST; f++) {
      const pc = mod(midiAt(s, f), 12); if (!B.pcs.includes(pc)) continue;
      const here = inside.has(`${s},${f}`), lit = here && (onShape(x.shape, s, f) || onShape(cp?.shape, s, f));
      const g = neckDot(neck, s, f, here ? (degrees ? degreeIn(key, pc) : names.get(pc)!) : '', here ? (lit ? 'on press' : 'press') : 'dim', here ? 10 : 6);
      if (here) {
        pressable(g, `${names.get(pc)}, string ${6 - s}, fret ${f}: play it`, () => st.voice([{ amps: [], dur: 1.2, voices: [tone(midiHz(midiAt(s, f)))] }]));
        if (pc === r) neck.over.append(star(neck.x(f) + 9, neck.y(s) - 9, 7));
      }
    }
    const homes = x.notes.filter(([s, f]) => mod(midiAt(s, f), 12) === r).map(([s, f]) => `string ${6 - s} fret ${f}`);
    out.textContent = `The ${x.box.shape} box, frets ${x.box.lo} to ${x.box.hi}${cp ? ` (again at ${cp.box.lo} to ${cp.box.hi})` : ''}: ${x.notes.length} notes; ${key} as ${x.shape ? fretText(x.shape) : 'no shape'}. Home: ${homes.join(', ')}.`;
  };
  const run = () => {
    if (playing) { st.quiet(); playing = false; pb.sync(); return; }
    const x = B.list[pick], ms = [...new Set(x.notes.map(([s, f]) => midiAt(s, f)))].sort((a, b) => a - b);
    const top = ms.length - 1, homeDown = [...ms].reverse().findIndex(m => mod(m, 12) === r);
    // up to the top, then back down to the nearest home under it
    const down = ms.slice(top - Math.max(0, homeDown), top).reverse();
    const seq = [...ms, ...down];
    const steps: Step[] = seq.map((m, i) => ({ amps: [], dur: i === seq.length - 1 ? 1 : 0.28, voices: [tone(midiHz(m))] }));
    st.voice(steps); playing = true; pb.sync();
    clearTimeout(t); t = window.setTimeout(() => { playing = false; pb.sync(); }, steps.reduce((a, s2) => a + s2.dur, 0) * 1000);
  };
  st.onDispose(() => clearTimeout(t));
  const pb = playButton('Play the box', run, () => playing);
  const seg = choice('Box', B.list.map(x => [x.box.shape, `${x.box.shape} box`] as [string, string]), B.list[pick].box.shape, v => { pick = B.list.findIndex(x => x.box.shape === v); draw(); }, true);
  const deg = choice('Dots', [['names', 'Names'], ['degrees', 'Degrees']], 'names', v => { degrees = v === 'degrees'; draw(); });
  draw();
  return frame('book-fig-nbox', neck.svg, bar(seg.el, ...(level !== 'beginner' ? [deg.el] : []), pb.el), out);
}
