// blues-box (21, docs/BOOK_FIGURES-III-V.md): the minor pentatonic of the blues on the root named, in box 1 (the E box
// of the minor key, where the home minor chord takes its Em shape), each dot its letter and, from Intermediate, its
// number from the root. marks=build: a stepper through I7, IV7, V7, each lighting its root and ♭7 in the box, until
// every dot is lit. marks=bends: the three staple bends over I7 (the app's bendsOver), each an arc from its note to
// the pitch it reaches, the end green where it fits the chord; the ♭3's is drawn as the curl, a bend that stops about
// a quarter tone up (a teaching convention: no ratio is printed). A click sounds a dot, or a bend over the chord.
import { MINOR_PENTA } from '../../models/scales';
import { midiHz } from '../../models/pitch';
import { H, S } from '../../view/svg';
import { mod } from '../../core/cd';
import { INTERVALS, pcOf } from '../../models/note';
import { PENTA_DEGREES, bendsOver, blues, harmonicOf, type BluesChord } from '../../models/blues';
import { boxes, scaleInBox } from '../../models/voicings';
import type { Level } from '../book';
import { tone } from '../listen';
import { ICON, bar, button, frame, pressable, readout } from './kit';
import { bookNeck, midiAt, nameAt, neckDot, type BookNeck } from './neckKit';
import { openGrip, strum } from './twelveBars';
import type { BookState } from './state';

/** box 1 of the blues on a root: the E box of the minor key (box 1, numbered from the E box), and the minor
 *  pentatonic's notes in it, [string, fret] */
export function boxOne(root: string) {
  const r = pcOf(root), b = boxes(r, true).find(x => x.shape === 'E')!;
  return { box: b, notes: scaleInBox(MINOR_PENTA.map(i => mod(r + i, 12)), b) };
}
/** the box on a neck a fret wider each side (room for the bends' ends), the dots drawn; each dot's degree from the
 *  root under it from Intermediate */
export function boxNeck(st: BookState, root: string, level: Level, label: string, onDot?: (s: number, f: number) => void) {
  const { box, notes } = boxOne(root);
  const n = bookNeck(label, Math.max(1, box.lo - 1), box.hi + 2, { sp: 44, top: 40, fw: 52, marks: [] });
  // (the fret numbers lower than the kit's, below the numbers under the low string's dots)
  const [vx, vy, vw, vh] = n.svg.getAttribute('viewBox')!.split(' ').map(Number);
  n.svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh + 22}`);
  for (const f of [3, 5, 7, 9, 12, 15]) if (f >= n.lo && f <= n.hi) n.over.append(S('text', { x: n.x(f), y: n.bottom + 50, 'text-anchor': 'middle', class: 'book-neck-num' }, String(f)));
  const dots = notes.map(([s, f]) => {
    const g = neckDot(n, s, f, nameAt(s, f), 'press', 12);
    pressable(g, `${nameAt(s, f)}, string ${6 - s}, fret ${f}`, () => { st.voice([{ amps: [], dur: 1.6, voices: [tone(midiHz(midiAt(s, f)))] }]); onDot?.(s, f); });
    return { s, f, g };
  });
  const nums = (rootPc: number, show = level !== 'beginner') => {
    n.over.querySelectorAll('.book-dnum').forEach(e => e.remove());
    if (show) for (const d of dots) n.over.append(S('text', { x: n.x(d.f), y: n.y(d.s) + 25, 'text-anchor': 'middle', class: 'book-dnum' }, degreeOf(midiAt(d.s, d.f) - rootPc)));
  };
  return { n, box, dots, nums };
}
/** a note's number from a chord's root: 1 ♭3 4 5 ♭7 …; the whole step above the root is the 9 (it fits as harmonic 9) */
export const degreeOf = (frets: number) => (harmonicOf(frets) === 9 ? '9' : INTERVALS[mod(frets, 12)]);

/** where a bend is played in the box: its note on the lowest of the top three strings that has it there */
export function bendPlace(notes: [number, number][], pc: number) {
  return notes.filter(([s, f]) => s >= 3 && mod(midiAt(s, f), 12) === pc).sort((a, b) => a[0] - b[0])[0];
}
/** the bends drawn over I7: [string, fret, frets up (½ for the curl), the note reached, fits] */
export function bendsDrawn(root: string) {
  const b = blues(root), I = b.chords[0], pent = PENTA_DEGREES.map(d => b.note(d)), { notes } = boxOne(root);
  return bendsOver(I, pent).map(x => {
    const [s, f] = bendPlace(notes, x.from.pc), curl = x.from.degree === '♭3';
    return { s, f, up: curl ? 0.5 : x.frets, from: x.from.name, to: x.to, curl, fits: !curl && harmonicOf(x.toPc - pcOf(I.root)) !== null };
  });
}

/** where the box is, in words: the lowest fret its notes use, as the chapter names it ("the 5th fret" in A; the
 *  box's own lower edge is a fret under that, where no note of the five lies) */
export function boxFret(root: string) {
  const n = Math.min(...boxOne(root).notes.map(x => x[1]));
  return n === 0 ? 'nut' : `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'} fret`;
}

export function bluesBox(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const root = p.key ?? 'A', b = blues(root), out = readout(), bends = p.marks === 'bends';
  const bx = boxNeck(st, root, level, bends ? `The box at the ${boxFret(root)} with the bends over ${b.chords[0].name}` : `The minor pentatonic of the blues in ${root} in box 1`);
  bx.nums(pcOf(root));
  if (bends) return frame('book-fig-bluesbox', bx.n.svg, bendLayer(st, root, bx.n, out), out);
  // build: each chord lights its root and its ♭7; they stay lit
  let k = 0;
  const lit = (c: BluesChord) => [pcOf(c.root), pcOf(c.tones[3])];
  const draw = () => {
    const on = new Set(b.chords.slice(0, k).flatMap(lit)), now = k ? lit(b.chords[k - 1]) : [];
    for (const d of bx.dots) { const pc = mod(midiAt(d.s, d.f), 12); d.g.classList.toggle('on', on.has(pc)); d.g.classList.toggle('ring', now.includes(pc)); }
    const c = b.chords[k - 1];
    out.textContent = !k ? `Step through ${b.chords.map(x => x.name).join(', ')}: each lights its root and its ♭7.`
      : `${c.name}: root ${c.root}, ♭7 ${c.tones[3]}.` + (k === 3 ? ` Together: ${[...new Set(b.chords.flatMap(x => [x.root, x.tones[3]]))].join(' ')}, every dot.` : '');
    back.disabled = k === 0; next.disabled = k === 3;
  };
  const go = (d: number) => { k = Math.max(0, Math.min(3, k + d)); draw(); if (k) st.voice([strum(openGrip(b.chords[k - 1]), 2, b.chords[k - 1].name)]); };
  const back = button('', ICON.left, () => go(-1), { label: 'Back a chord' });
  const next = button('Next chord', ICON.right, () => go(1), { label: 'Next chord' });
  draw();
  return frame('book-fig-bluesbox', bx.n.svg, bar(back, next), out);
}

/** the bends as arcs on the neck, each pressable: the note, its glide over 0.4 s, the end held, over I7 */
function bendLayer(st: BookState, root: string, n: BookNeck, out: HTMLElement) {
  const I = blues(root).chords[0], grip = openGrip(I);
  for (const d of bendsDrawn(root)) {
    const x1 = n.x(d.f), x2 = n.x(d.f + d.up), y = n.y(d.s), g = S('g', { class: 'book-bend' + (d.fits ? ' fits' : '') + (d.curl ? ' curl' : '') });
    const top = y - 30, end = y - (d.curl ? 10 : 8), path = `M${x1} ${y - 12}Q${(x1 + x2) / 2} ${top} ${x2} ${end}`;
    g.append(S('path', { d: path, class: 'book-bend-hit' }), S('path', { d: path, class: 'book-bend-arc' }),
      S('path', { d: `M${x2 - 5} ${end - 7}L${x2} ${end}L${x2 + 3} ${end - 8}`, class: 'book-bend-arc' }));
    if (d.curl) g.append(S('line', { x1: x2, y1: y - 6, x2: x2, y2: y + 6, class: 'book-bend-stop' }),
      S('text', { x: x2 + 8, y: y - 12, class: 'book-bend-t' }, 'about'));
    else g.append(S('circle', { cx: x2, cy: y, r: 7, class: 'book-bend-end' }), S('text', { x: x2 + 11, y: y + 4.5, class: 'book-bend-t' }, d.to));
    const f0 = midiHz(midiAt(d.s, d.f)), f1 = f0 * 2 ** ((d.up * 100) / 1200);
    const say = d.curl ? `${d.from} curled up about a quarter tone, toward ${d.to}: the blue 3rd, between the frets` : `${d.from} bent up ${d.up === 2 ? 'a whole step' : 'a half step'} to ${d.to}${d.fits ? `, which fits ${I.name}` : ''}`;
    pressable(g, `${say}: string ${6 - d.s}, fret ${d.f}`, () => {
      st.voice([{ ...strum(grip, 3, I.name), voices: [...strum(grip, 3, I.name).voices!, { ...tone(f0), to: f1, bend: { at: 0.6, dur: 0.4 } }] }]);
      out.textContent = `Over ${I.name}: ${say}.`;
    });
    n.over.append(g);
  }
  out.textContent = `Three bends over ${I.name}. Click one to hear it.`;
  return H('span', { hidden: '' });
}
