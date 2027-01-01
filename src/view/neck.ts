// The neck as a strip, high E on top as in tab, nut to fret 22, with the key's five boxes (CAGED): each box's
// name over its own frets, the picked one shaded. A box that is whole there comes again 12 frets up (F35, F157; for the
// lowest, the 12th fret is its new nut): the same box, its copy shaded with it. Shared by the chord panel (a chord's shape in the box) and the
// Key basics (the scale in the box). One box is picked for the key at a time, everywhere: picking it in either
// place moves both.
import { mod } from '../core/cd';
import { capo, capoSays, stepsOf, tunedTo } from './capo';
import { S } from './svg';
import { LAST_FRET, TUNING, type Box } from './voicings';

export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];
/** the strings' drawn thickness, low E to high E: in step with a light set's gauges (.046 to .010), squeezed so the
 *  high E still reads */
const GAUGE = [3.0, 2.5, 2.05, 1.65, 1.35, 1.15];

// ---------------------------------------------------------------- the box picked, shared
const load = () => { try { return Number(localStorage.getItem('harmonica-box')) || 0; } catch { return 0; } };
let picked = Math.max(0, Math.min(4, load()));     // by its place up the neck, 0 nearest the nut
const listeners: (() => void)[] = [];
export const boxIndex = () => picked;
export function pickBox(i: number) {
  picked = i;
  try { localStorage.setItem('harmonica-box', String(i)); } catch { /* no storage */ }
  for (const f of listeners) f();
}
/** the box turned to by the neck itself, as it draws: nothing else is told */
export function turnBox(i: number) { picked = i; try { localStorage.setItem('harmonica-box', String(i)); } catch { /* no storage */ } }
/** call f whenever the box changes (the views that show it redraw) */
export const onBox = (f: () => void) => { listeners.push(f); };

// ---------------------------------------------------------------- numbering
/** the shapes numbered from the E shape (its root on the 6th string), on in CAGED order: E 1, D 2, C 3, A 4, G 5.
 *  A minor key numbers its minor chord's shapes the same way, which gives the pentatonic box numbers (Am's E
 *  shape, frets 5–8, is box 1) */
export const shapeNo = (shape: string) => 'EDCAG'.indexOf(shape) + 1;

// ---------------------------------------------------------------- the strip
/** where the nut is */
export const X0 = 58, N = LAST_FRET;
/** the fret wires' places: every fret as wide, as chord charts and tab draw them (F179). On a guitar each is 0.944 of the one
 *  before; drawn so, the high frets have no room for two notes side by side */
const FRET_W = 36.5;
export const wire = (f: number) => X0 + FRET_W * f;
/** a box's frets as x coordinates: from the fret wire below it (or left of the nut) to its top fret */
export const bandX = (b: Box) => [b.lo === 0 ? X0 - 28 : wire(b.lo - 1), wire(b.hi)];
/** the picked box's frame: rounded, floating a little clear of the board on every side (F190). y1 and y2 are the outer strings */
export const frameOf = (b: Box, y1: number, y2: number) => { const [x1, x2] = bandX(b); return { x1: x1 - 3, x2: x2 + 3, y1: y1 - 16, y2: y2 + 16 }; };
function band(b: Box, top: number, low: number) {
  const { x1, x2, y1, y2 } = frameOf(b, top, low);
  return S('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 9, class: 'fd-box' });
}
/** the centre of fret f (for an open string, clear of the nut on its left, with room for a label on its own left) */
export const fx = (f: number) => (f === 0 ? X0 - 14 : (wire(f - 1) + wire(f)) / 2);

export interface Frame { svg: SVGSVGElement; x: (f: number) => number; y: (s: number) => number; inBox: (s: number, f: number) => boolean }

/** the bare strip with the key's boxes, the picked one (`bx`) shaded; the caller adds its dots. A click on a box's
 *  name, or on the neck near a box, picks it */
export interface FrameOpts {
  sp?: number; shade?: boolean; onPick?: (i: number, up: boolean) => void;
  /** with a chord's shape in both the box picked and its copy: is the copy's the one chosen (F153)? Without it both are lit */
  up?: boolean;
  /** an "All boxes" pill at the row's right end, after the boxes' names: on when the whole neck is shown */
  all?: { on: boolean; pick: () => void };
  /** a chord on display: each box named by the shape the chord takes there (shapes[i] for all[i]), not the key's;
   *  `again`, the same for the shapes drawn in the boxes' copies, 12 frets up */
  chord?: { name: string; shapes: string[]; minor?: boolean; again?: string[] };
  /** per box: why it has nothing to show (dimmed, not picked by a click), or null */
  none?: (string | null)[];
}
/** the picked box's copy an octave up, where the neck holds it whole (both are lit when it is picked) */
export const copyOf = (bx: Box) => bx.again ?? null;
/** where a box lies, said: "frets 0 to 3, and again frets 12 to 15" (its copy, if it has one) */
const fretsSaid = (b: Box, to: string) => `frets ${b.lo}${to}${b.hi}` + (b.again ? `, and again 12 frets up, ${b.again.lo}${to}${b.again.hi}` : '');
export function neckFrame(bx: Box, all: Box[], keyName: string, minor: boolean, aria: string, o: FrameOpts = {}): Frame {
  const x = fx, shade = o.shade ?? true;
  const pick = (i: number, up = false) => { o.onPick?.(i, up); pickBox(i); };
  // the fret numbers under the low string, clear of its dots (radius 12.5, with the box shading 9 below the string);
  // room past the last fret for a muted string's mark at that end
  // (the top string's notes, and the home star above them, clear of the box names by a few pixels: F18)
  // (a line under the box names for the chord's shape in each box, F19: kept with or without a chord, so the
  // neck keeps its size and place as chords and scales are picked, F20)
  // (over the board's top edge, a row for the position markers, F68: 7 more over the top string, clear of its notes
  // and their stars below and of the box names above; the fret numbers' line under the board as before)
  const Y0 = 46 + 13 + 7 + 6, SP = o.sp ?? 15, END = wire(N), W = Math.ceil(END) + 20, NUM = Y0 + 5 * SP + 26, Ht = NUM + 4;
  const svg = S('svg', { class: 'fd neck boxneck', viewBox: `0 0 ${W} ${Ht}`, role: 'img', 'aria-label': aria }) as SVGSVGElement;
  const y = (s: number) => Y0 + (5 - s) * SP;
  const EDGE = 10;   // the board's edges, this far past the outer strings: clear of the small notes (radius 7), crossed by the large
  const copy = bx.again;
  // (all boxes on: no frames, F68: five overlapping frames beside the frets were a layer of lines over the board;
  // the box names over the neck say where each box lies)
  // the neck drawn as an illustration of a guitar's (F68): the frets as quiet bars, one soft solid tone with no edge,
  // there when looked for; the strings as steel, as thick as their gauges, with a light line along each (and the
  // winding on the three wound ones), clearer than the frets; the notes clearest of all
  // (the board's two long edges in the frets' tone, the frets square between them: the edge is not taken for a string)
  for (let f = 1; f <= N; f++) svg.append(S('line', { x1: wire(f), y1: y(5) - EDGE, x2: wire(f), y2: y(0) + EDGE, class: 'fd-fret' }));
  for (const ey of [y(5) - EDGE, y(0) + EDGE]) svg.append(S('line', { x1: X0, y1: ey, x2: END, y2: ey, class: 'fd-edge' }));
  for (let s = 0; s < 6; s++) svg.append(
    S('text', { x: 2, y: y(s) + 4, class: 'fd-pos' }, STRING_NAMES[s]),
    S('line', { x1: X0, y1: y(s), x2: END, y2: y(s), class: 'fd-str' + (s < 3 ? ' wound' : ''), style: `--g: ${GAUGE[s]}` }),
    // (right after its string: hidden with it when the string is muted)
    S('line', { x1: X0, y1: y(s) - GAUGE[s] * 0.2, x2: END, y2: y(s) - GAUGE[s] * 0.2, class: 'fd-sheen' + (s < 3 ? ' wound' : ''), style: `--g: ${GAUGE[s] * (s < 3 ? 0.55 : 0.35)}` }));
  svg.append(S('line', { x1: X0, y1: y(5) - EDGE, x2: X0, y2: y(0) + EDGE, class: 'fd-nut' }));
  // (the capo stands where the nut is, since every fret is counted from it: F314)
  // (drawn as one, its pad across the strings and its handle standing off, and named under the board, so that one left on by accident is seen: F334. The
  // strings tuned down are no capo: the nut stays, with an arrow down at each string's name)
  const up = capo();
  if (up) { const g = S('g', { class: up > 0 ? 'fd-capo' : 'fd-down' }), a = y(5) - EDGE - 6, z = y(0) + EDGE + 6;
    g.append(S('title', {}, up > 0 ? `Capo at fret ${up}: the frets here are counted from it, and everything sounds ${up} half step${up > 1 ? 's' : ''} higher than its name` : `Every string is tuned down ${stepsOf(-up)} (${tunedTo(up)}): everything sounds that much lower than its name`),
      ...(up > 0 ? [S('path', { class: 'lever', d: `M${X0} ${a + 3}h22` }), S('rect', { class: 'body', x: X0 - 6, y: a, width: 12, height: z - a, rx: 5 }), S('line', { class: 'pad', x1: X0 + 2.5, y1: a + 7, x2: X0 + 2.5, y2: z - 7 })]
        : [0, 1, 2, 3, 4, 5].map(s => S('path', { d: `M17 ${y(s) - 4.5}v9m-3.500 -3.500l3.500 3.500l3.500 -3.500` }))),
      S('text', { x: X0, y: NUM, 'text-anchor': 'middle' }, capoSays(up))); svg.append(g); }
  // (the frame over the board and its strings, under the notes)
  if (shade) for (const b of [bx, ...(copy ? [copy] : [])]) { const r = band(b, y(5), y(0)); if (o.up !== undefined && copy && o.up !== (b === copy)) r.classList.add('away'); svg.append(r); }
  // the fret numbers under the board, counted from the capo; along its top edge the position markers, as on the side of a guitar's neck: one
  // dot at 3, 5, 7, 9, 15, 17, 19 and 21, two at the 12th (the octave)
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21]) svg.append(S('text', { x: x(f), y: NUM, class: 'fd-num', 'text-anchor': 'middle' }, `${f}`));
  // (the markers are in the wood: over a capo the numbers start from it, and the dots stay where the hand finds them)
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21]) { const at = f - Math.max(0, capo()); if (at > 0) svg.append(...(f % 12 ? [0] : [-4, 4]).map(dx => S('circle', { cx: x(at) + dx, cy: y(5) - 21.5, r: 2.4, class: 'fd-inlay' }))); }
  svg.addEventListener('click', e => {
    const r = svg.getBoundingClientRect(), at = (e.clientX - r.left) * (W / r.width);
    // (a box or a copy, whichever has its middle nearest)
    const far = (b?: Box) => (b ? Math.abs((bandX(b)[0] + bandX(b)[1]) / 2 - at) : Infinity), near = (i: number) => Math.min(far(all[i]), far(all[i].again));
    let best = 0;
    all.forEach((_, i) => { if (near(i) < near(best)) best = i; });
    if (all.length && !o.none?.[best]) pick(best, far(all[best].again) < far(all[best]));
  });
  // each box's name over the middle of its box, "A (4) box" in one line (in two on the narrow neck, "A (4)" over
  // "box"), with a scale or a chord alike (F19); with a chord, the shape the chord takes there under it in small type,
  // "E shape" ("Em shape" for a minor chord), with no number: a number is a box's, and the chord's shape in a box is mostly not that box's letter
  // (RRA2). "shape" for a chord's form, "box" for the position (decision 7); never a bare letter, which would read
  // as a note or a chord; where boxes overlap so much that two names would touch (E major's E and D boxes, a fret
  // apart), they part just enough. A box's copy, 12 frets up, has a button of its own over it (F35): the same name and
  // number, picking the same box, so both light together
  const PILL = 70, GAP = 3, TOP = 4, PH = 22, HEAD = 38;   // (the rows' names stand left of them, in the page's own type: neckDock.ts, F166)
  const labs = [...all.map((b, i) => ({ b, i, up: false })), ...all.flatMap((b, i) => (b.again ? [{ b: b.again, i, up: true }] : []))]
    .map(l => ({ ...l, mid: (bandX(l.b)[0] + bandX(l.b)[1]) / 2 })).sort((p, q) => p.mid - q.mid);
  const cxs = labs.map(l => l.mid);
  const D = PILL + GAP, lo = HEAD + PILL / 2, end = W - 2 - PILL / 2, hi = o.all ? end - D : end;
  for (let it = 0; it < 60; it++) {          // touching neighbours part evenly, each pair a half each way
    for (let j = 1; j < cxs.length; j++) {
      const over = cxs[j - 1] + D - cxs[j];
      if (over > 0) { cxs[j - 1] -= over / 2; cxs[j] += over / 2; }
    }
    for (let j = 0; j < cxs.length; j++) cxs[j] = Math.min(hi, Math.max(lo, cxs[j]));
  }
  for (const [k, { b, i, up }] of labs.entries()) {
    const cx = cxs[k], top = TOP, on = shade && all[i] === bx && (o.up === undefined || o.up === up), no = shapeNo(b.shape);
    // a minor chord's form by the players' name, "Em shape", "Am shape" (decision 28); the box keeps its letter
    const shL = (up ? o.chord?.again?.[i] : undefined) ?? o.chord?.shapes[i] ?? b.shape, sh = shL && o.chord?.minor ? `${shL}m` : shL, home = `${b.shape}${minor ? 'm' : ''}`;
    const why = o.none?.[i] ?? null;
    const g = S('g', { class: 'boxlab' + (up ? ' again' : '') + (on ? ' on' : '') + (why ? ' none' : ''), role: 'button', tabindex: '0', 'aria-pressed': String(on),
      ...(why ? { 'aria-disabled': 'true' } : {}),
      'aria-label': up ? (o.chord && sh && !why ? `${o.chord.name} in its ${sh} shape, in the ${b.shape} box (${no}) 12 frets up, frets ${b.lo} to ${b.hi}` : `The ${b.shape} box (${no}) 12 frets up, frets ${b.lo} to ${b.hi}`)
        : o.chord && why ? `The ${b.shape} box (${no}), ${fretsSaid(b, ' to ')}: ${why}`
        : o.chord && sh ? `${o.chord.name} in its ${sh} shape, in the ${b.shape} box (${shapeNo(b.shape)}), ${fretsSaid(b, ' to ')}`
        : `The ${b.shape} box (${no}), ${fretsSaid(b, ' to ')}` });
    // (with a chord: the shape it takes in this box, under the box's name; nothing under a box that offers none, RR2F9)
    if (o.chord && !why && sh) g.append(S('text', { x: cx, y: top + PH + 17, 'text-anchor': 'middle', class: 'sh' }, `${sh} shape`));
    g.append(S('title', {}, up ? `The ${b.shape} box of ${keyName} (box ${no}) 12 frets up, frets ${b.lo}–${b.hi}: the same box moved 12 frets${b.lo === 12 ? ', the 12th fret its new nut' : ''}, the same fingering, an octave higher${o.chord && sh && !why ? `; ${o.chord.name} in its ${sh} shape` : ''}. Click to pick it`
      : why ?? (o.chord && !sh ? `No ${o.chord.name} shape fits ${keyName}’s ${b.shape} box (box ${no}), frets ${b.lo}–${b.hi}`
      : o.chord ? `${o.chord.name} in its ${sh} shape, in ${keyName}’s ${b.shape} box (box ${shapeNo(b.shape)}), ${fretsSaid(b, '–')}`
      : b.up && b.again ? `The ${b.shape} box of ${keyName} at the nut, frets ${b.lo}–${b.hi}: its notes, with open strings; the home chord’s ${home} shape would need frets below the nut, so it is played an octave up, from the 11th fret, by the box’s copy (frets ${b.again.lo}–${b.again.hi}): box ${no}, numbered from the E box (root on the 6th string)`
      : `The ${b.shape} box of ${keyName}, ${fretsSaid(b, '–')}, where its home chord takes the ${home} shape: box ${no}, numbered from the E box (root on the 6th string)`
        + (minor ? `; the same as minor pentatonic box ${no}` : '')) + '. Click to pick it'),
      S('rect', { x: cx - PILL / 2, y: top, width: PILL, height: PH, rx: 8 }));
    const t = S('text', { x: cx, y: top + 13, 'text-anchor': 'middle' }), word = 'box';
    t.append(S('tspan', { class: 'l' }, b.shape), S('tspan', { class: 'n', dx: 2 }, `(${no})`));
    t.append(S('tspan', { class: 'w', dx: 4 }, word)); t.setAttribute('y', String(top + 14)); g.append(t);
    const go = (e: Event) => { e.stopPropagation(); if (!why) pick(i, up); };
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); go(e); } });
    svg.append(g);
  }
  const pill = (g: SVGElement, cx: number, top: number, l: string, w: string, go: (e: Event) => void) => {
    g.append(S('rect', { x: cx - PILL / 2, y: top, width: PILL, height: PH, rx: 8 }));
    const t = S('text', { x: cx, y: top + 14, 'text-anchor': 'middle' });
    t.append(S('tspan', { class: 'l' }, l), S('tspan', { class: 'w', dx: 4 }, w));
    g.append(t);
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); go(e); } });
    svg.append(g);
  };
  if (o.all) {
    const a = o.all;
    const g = S('g', { class: 'boxlab all' + (a.on ? ' on' : ''), role: 'button', tabindex: '0', 'aria-pressed': String(a.on), 'aria-label': 'All boxes: the whole neck' });
    g.append(S('title', {}, 'All five boxes: the whole neck. Click a box’s name to see one box again'));
    pill(g, end, TOP, 'All', 'boxes', e => { e.stopPropagation(); a.pick(); });
  }
  const cp = copyOf(bx);
  const inBox = (_s: number, f: number) => (f === 0 ? bx.lo === 0 : (f >= bx.lo && f <= bx.hi) || (!!cp && f >= cp.lo && f <= cp.hi));
  return { svg, x, y, inBox };
}

/** the pitch class at string s, fret f */
export const pcAt = (s: number, f: number) => mod(TUNING[s] + f, 12);
