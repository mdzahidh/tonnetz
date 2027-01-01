// A move between two chords as a line diagram: two pitch lines on one scale of half steps, the moving
// chord above and the chord it lands on below, an arrow from each voice to its new note, labeled in frets
// as in the panel. The scale is to scale, so a +1 is visibly half a −2. Shown on the map, next to the move
// it draws there, when a row in the panel is picked.
import { H, S, closeButton } from './svg';
import { halfStepsUp } from '../models/note';
import type { Quality } from '../models/numerals';
import type { VoiceMove } from './transitions';

export interface LineMove {
  src: { name: string; root: string; quality?: Quality };
  dst: { name: string; root: string };
  held: string[]; moves: VoiceMove[];
  /** a note the target adds that no voice moves to (C → Cadd9: D), and one the source drops that goes nowhere
   *  (Cadd9 → C: D): drawn on its own line alone, with no arrow */
  added?: string[]; dropped?: string[];
}

const FULL = { U: 24, PADL: 64, PADR: 18, TOP: 40, GAP: 62, FOOT: 32, R: 6, UP: 12, DOWN: 22 },
  SMALL = { U: 18, PADL: 50, PADR: 8, TOP: 27, GAP: 46, FOOT: 22, R: 5, UP: 10, DOWN: 18 };
const TT = ['#c53030', '#7c3aed'];

/** `small`: the card on the map, drawn closer together (F150); the book's figures have the page's width */
export function lineDiagram(m: LineMove, small = false) {
  const { U, PADL: pad, PADR, TOP, GAP, FOOT, R, UP, DOWN } = small ? SMALL : FULL;
  // (a long name, D F♯ G E A, has the room it needs before its line)
  const PADL = Math.max(pad, (small ? 8 : 16) + 8.4 * Math.max(m.src.name.length, m.dst.name.length));
  // the target chord in close position from its root (0 … 11 half steps); each source voice sits where its
  // move starts, the target note minus the move (a held note on the target note itself)
  const at = (n: string) => halfStepsUp(m.dst.root, n);
  const voices = [...m.held.map(n => ({ from: n, to: n, a: at(n), b: at(n), frets: 0 })),
    ...m.moves.map(v => ({ from: v.from, to: v.to, a: at(v.to) - v.frets, b: at(v.to), frets: v.frets }))];
  // an added or dropped note: in close position over the target's root, as the others
  const added = (m.added ?? []).map(n => ({ n, b: at(n) })), dropped = (m.dropped ?? []).map(n => ({ n, a: at(n) }));
  const xs = [...voices.flatMap(v => [v.a, v.b]), ...added.map(v => v.b), ...dropped.map(v => v.a)], lo = Math.min(...xs) - 1, hi = Math.max(...xs) + 1;
  // every tritone in the moving chord (a dominant 7th has one, its 3rd and 7th; a diminished 7th two), each
  // bracketed over the top line in its own color, its two notes' names in that color: these are what pull
  const tts: [typeof voices[number], typeof voices[number]][] = [];
  voices.forEach((u, i) => voices.slice(i + 1).forEach(w => { if (halfStepsUp(w.from, u.from) === 6) tts.push(u.a < w.a ? [u, w] : [w, u]); }));
  const Y1 = TOP + 16 * tts.length, Y2 = Y1 + GAP, H_ = Y2 + FOOT;
  const ttOf = (v: typeof voices[number]) => tts.findIndex(p => p.includes(v));
  const x = (st: number) => PADL + (st - lo) * U, W = x(hi) + PADR;
  const svg = S('svg', { class: 'line-diagram', width: W, height: H_, viewBox: `0 0 ${W} ${H_}`, role: 'img',
    'aria-label': `${m.src.name} to ${m.dst.name}: ` + [...voices.map(v => v.frets ? `${v.from} to ${v.to}, ${v.frets > 0 ? 'up' : 'down'} ${Math.abs(v.frets)}` : `${v.from} held`),
      ...added.map(v => `${v.n} added`), ...dropped.map(v => `${v.n} dropped`)].join('; ') });
  const el = (n: keyof SVGElementTagNameMap, a: Record<string, string | number>, text?: string) => { const e = S(n, a); if (text) e.textContent = text; svg.append(e); return e; };

  // the two pitch lines, a tick on every half step, the chords' names at the left
  for (const [y, name, cls] of [[Y1, m.src.name, 'src'], [Y2, m.dst.name, 'dst']] as [number, string, string][]) {
    el('line', { x1: x(lo), y1: y, x2: x(hi), y2: y, class: 'ax' });
    for (let st = lo; st <= hi; st++) el('line', { x1: x(st), y1: y - 3, x2: x(st), y2: y + 3, class: 'ax' });
    el('text', { x: small ? 0 : 8, y: y + 5, class: `cn ${cls}` }, name);
  }
  tts.forEach(([u, w], i) => {
    const y = Y1 - UP - 14 - 16 * i, c = TT[i % 2];
    el('path', { d: `M${x(u.a)} ${y + 5} V${y} H${x(w.a)} V${y + 5}`, class: 'ttb', style: `stroke:${c}` });
    // one tritone: its label over the middle; two interlock (one's middle is the other's end), so each is
    // labeled just left of its bracket
    if (tts.length === 1) el('text', { x: (x(u.a) + x(w.a)) / 2, y: y - 3, class: 'ttl', style: `fill:${c}` }, 'tritone');
    else el('text', { x: x(u.a) - 5, y: y + 4, class: 'ttl', 'text-anchor': 'end', style: `fill:${c}; text-anchor:end` }, `tritone ${u.from}–${w.from}`);
  });
  // (the label a third of the way down: on the inner side of two arrows that meet, which keeps theirs apart; where two arrows part from neighboring notes
  //  that side is one and the same place, so there each goes to the outside)
  const spot = (v: typeof voices[number]) => { const d = v.b - v.a; return { d, lx: x(v.a) + d * U * 0.36 + (d > 0 ? -7 : 7) }; }, W2 = 17;
  const parted = (v: typeof voices[number]) => voices.some(w => w !== v && w.frets && v.frets && Math.sign(w.frets) !== Math.sign(v.frets) && (v.frets > 0 ? w.a < v.a : w.a > v.a)
    && Math.abs(spot(v).lx - spot(w).lx) < 2 * W2);
  // each voice: a held note as a dashed line straight down; a moving one as an arrow, its frets beside it
  for (const v of voices) {
    const x1 = x(v.a), x2 = x(v.b), ti = ttOf(v), red = ti >= 0;
    if (v.frets === 0) el('line', { x1, y1: Y1 + 7, x2, y2: Y2 - 7, class: 'held' });
    else {
      const dx = x2 - x1, dy = Y2 - 8 - (Y1 + 7), l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, h = 7;
      const ex = x2, ey = Y2 - 8;
      el('line', { x1, y1: Y1 + 7, x2: ex, y2: ey, class: 'mv' });
      el('path', { d: `M${ex - h * ux - h * 0.55 * uy} ${ey - h * uy + h * 0.55 * ux} L${ex} ${ey} L${ex - h * ux + h * 0.55 * uy} ${ey - h * uy - h * 0.55 * ux}`, class: 'mv' });
      const k = 0.36, lx = x1 + dx * k, ly = Y1 + 7 + dy * k, left = dx > 0 !== parted(v);
      el('text', { x: lx + (left ? -7 : 7), y: ly + 4, class: 'fr', 'text-anchor': left ? 'end' : 'start' },
        `${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)}`);
    }
    el('circle', { cx: x1, cy: Y1, r: R, class: 'n src' });
    el('text', { x: x1, y: Y1 - UP, class: 'nm', ...(red ? { style: `fill:${TT[ti % 2]}` } : {}) }, v.from);
  }
  for (const b of new Set(voices.map(v => v.b))) {
    el('circle', { cx: x(b), cy: Y2, r: R, class: 'n dst' });
    el('text', { x: x(b), y: Y2 + DOWN, class: 'nm' }, voices.find(v => v.b === b)!.to);
  }
  // a note added (no arrow comes to it) or dropped (no arrow leaves it): the note alone on its line
  for (const v of added) if (!voices.some(u => u.b === v.b)) {
    el('circle', { cx: x(v.b), cy: Y2, r: R, class: 'n dst' });
    el('text', { x: x(v.b), y: Y2 + DOWN, class: 'nm' }, v.n);
  }
  for (const v of dropped) if (!voices.some(u => u.a === v.a)) {
    el('circle', { cx: x(v.a), cy: Y1, r: R, class: 'n src' });
    el('text', { x: x(v.a), y: Y1 - UP, class: 'nm' }, v.n);
  }
  return svg;
}

/** the card on the map that holds the diagram: a grip to drag it by, a title, the diagram, a close button */
export function lineCard(m: LineMove | { alone: string }, close: (() => void) | null, go?: { name: string; act: () => void }, say?: string, keep?: () => void) {
  const x = closeButton('Close');
  if (close) x.addEventListener('click', close);
  // a grip: the head drags the card around the map
  const g = S('svg', { viewBox: '0 0 10 16', width: 10, height: 16, class: 'lc-grip', 'aria-hidden': 'true' });
  for (const cx of [2.5, 7.5]) for (const cy of [3, 8, 13]) g.append(S('circle', { cx, cy, r: 1.5, fill: 'currentColor' }));
  // going there: the move was only shown; this makes its other chord the one picked (Back returns)
  const goB = go ? H('button', { type: 'button', class: 'lc-go', title: `Make ${go.name} the chord on display` }, `Go to ${go.name}`) : null;
  goB?.addEventListener('click', go!.act);
  // keeping it: the two chords looked at become the user's own two, and the panel tells their whole way (F189)
  const keepB = keep ? H('button', { type: 'button', class: 'lc-keep', title: 'Put these two chords in the boxes, and read their way in the panel' }, 'Keep') : null;
  keepB?.addEventListener('click', keep!);
  return H('div', { class: 'line-card' }, H('div', { class: 'lc-head', title: 'Drag to move' }, g, H('b', {}, ...('alone' in m ? [H('span', { class: 'mv-to' }, m.alone)] : [H('span', { class: 'mv-from' }, m.src.name), ' → ', H('span', { class: 'mv-to' }, m.dst.name)])), ...(close ? [x] : [])),
    ...('alone' in m ? [] : [lineDiagram(m, true)]), ...(say ? [H('p', { class: 'lc-say' }, say)] : []),
    ...(goB || keepB ? [H('div', { class: 'lc-foot' }, ...[keepB, goB].filter((x): x is HTMLButtonElement => !!x))] : []));
}
