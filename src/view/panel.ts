// Moves shown from the right panel: a row that toggles its move on the map (previews), the chord's
// resolutions read from its own root (resolveSection, the chord panel's Advanced "on its own, in any key"), and the
// dominant 7th's tritone diagram. The chord panel itself is chordPanel.ts.
import type { Pt } from '../core/cd';
import { info } from './info';
import { is } from '../models/moves';
import { resolutions, type Resolution } from './resolutions';
import { pcOf } from '../models/note';
import type { TypedChord } from '../models/chordText';
import { voiceMoves, type AnyIn, type VoiceMove } from './transitions';
import type { Quality } from '../models/numerals';
import { H, S } from './svg';
/** a move to show on the map: the other chord, which way it goes, and its voices (note names) */
export interface Preview {
  /** a chord shown by itself beside the pick, not a move to it */
  look?: true; name: string; root: string; quality: Quality; dir: 'in' | 'out'; held: string[]; moves: VoiceMove[];
  /** any other chord (a half-step move's): its tones as lattice steps from its root, in place of the quality's shape */
  shape?: Pt[];
  /** the selected chord, the move's other end (filled in by the panel) */
  here?: { name: string; root: string; quality: Quality } }
/** what a click in the panel presses to show a chord or a move: one at a time (F139) */
export const SHOWN = '[aria-pressed="true"]:is(.move, .irow, .trow, .srow, .mrow, .mchip, .pchip.mv)';
export interface PanelEvents { preview(p: Preview | null): void; close(): void;
  /** go to the move's other chord, as the card's Go does (a double click on its row) */
  go?(p: Preview): void }

/** a row that shows its move on the map: a toggle, one at a time across the panel; the key never changes. A badge
 *  on the map for the same move finds it by data-move */
export function previews(b: HTMLElement, p: Preview, ev: PanelEvents) {
  b.setAttribute('aria-pressed', 'false');
  b.dataset.move = `${p.dir}|${p.name}`;
  if (!b.title) b.title = 'Show this move on the map';
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.closest('.panel, aside, body')!.querySelectorAll(SHOWN).forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on));
    ev.preview(on ? p : null);
  });
  // a double click goes there, as the card's Go does: its two clicks have shown the move and hidden it again, so
  // it is shown once more (Go lands where the move was drawn) and then gone to
  if (ev.go) b.addEventListener('dblclick', e => {
    e.preventDefault();
    b.setAttribute('aria-pressed', 'true');
    ev.preview(p);
    ev.go!(p);
  });
  return b;
}

// no article explains a chord's resolutions read from its own root (toAny is the other direction, what leads into a
// chord), so this ⓘ has its answer and no "More"
const RESOLVES = { title: 'Where it resolves', summary: 'Where a chord goes when it resolves, read from its own root: G7 is read as V7, so G7 → C is V7 → I.' };
/** where the chord goes when it resolves (V7 → I, ii → V7 …), the commonest first: rows that show the move */
/** `pulls`: only where the chord's own notes lean (ARCH D5: a dominant, a leading-tone chord, a suspension, an augmented
 *  triad), not every way it can go on */
export function resolveSection(c: TypedChord, ev: PanelEvents, here?: Preview['here'], home?: [number, '' | 'm'], pulls = false) {
  // the one that lands on the key's home chord comes first, marked
  const landsHome = (r: Resolution) => !!home && pcOf(r.chord.root) === home[0] && r.chord.type?.sym === home[1];
  // (a minor-major 7th is no ii, iv or vi of any key, A C E G♯ holds G♯, which G major's ii lacks: read from its own
  // root it resolves nowhere; in a key it keeps the key's moves, RR2D10)
  const isPull = (r: Resolution) => is(r.term, 'pulls') && (c.notes.length > 3 || !c.formula.includes('5'));
  const mMaj7 = c.formula.includes('♭3') && c.formula.includes('7');
  const rs = (mMaj7 ? [] : resolutions(c)).filter(r => !pulls || isPull(r)).sort((a, b) => +landsHome(b) - +landsHome(a));
  if (!rs.length) return null;
  const rows = rs.map(r => {
    const sym = r.chord.type?.sym, triad = sym === '' || sym === 'm', { held, moves } = voiceMoves(c.notes, r.chord.notes);
    const b = H('button', { type: 'button', class: 'srow res', title: `${r.term}: ${r.about} Click to show the move on the map` },
      H('span', { class: 'snote' }, r.numerals), H('b', {}, r.chord.name),
      H('span', { class: 'stype' }, r.term, ...(landsHome(r) ? [H('span', { class: 'tag home', title: 'It lands on the key’s home chord' }, 'home')] : [])));
    return previews(b, { name: r.chord.name, root: r.chord.root, quality: triad ? sym as Quality : '', ...(triad ? {} : { shape: r.chord.shape }),
      dir: 'out', held, moves, ...(here ? { here } : {}) }, ev);
  });
  const only = rs.every(isPull);
  return H('section', { class: 'psec steps' }, H('h3', {}, only ? 'Where it pulls' : 'Where it can resolve', info(RESOLVES)),
    H('p', { class: 'about' }, only ? 'Where its own notes lead, read from its own root.' : 'Its cadences and strong steps, each in the key that gives it.'),
    H('div', { class: 'srows' }, ...rows));
}


/** the dominant 7th's tritone closing inward onto the target, on a line of half steps (to scale): the
 *  leading tone below rises +1 to the root, the 7th above falls to the 3rd (−2 into minor, −1 into major) */
export function tritoneDiagram(tt: NonNullable<AnyIn['tritone']>) {
  const u = 38, x = (st: number) => 24 + (st + 1) * u, W = x(5) + 24, AX = 44;   // st: half steps from the target's root
  const svg = S('svg', { class: 'ttd', width: W, height: 86, viewBox: `0 0 ${W} 86`, role: 'img',
    'aria-label': `Tritone ${tt.lt}–${tt.sev}: ${tt.lt} rises a half step to ${tt.root}, ${tt.sev} falls ${5 - tt.to3rd} half steps to ${tt.third}` });
  const el = (n: keyof SVGElementTagNameMap, a: Record<string, string | number>, text?: string) => { const e = S(n, a); if (text) e.textContent = text; svg.append(e); return e; };
  // the tritone: a bracket over its six half steps
  el('path', { d: `M${x(-1)} 22 V17 H${x(5)} V22`, class: 'tt-br' });
  el('text', { x: (x(-1) + x(5)) / 2, y: 12, class: 'tt-lbl' }, 'tritone: 6 half steps');
  // the half-step line
  el('line', { x1: x(-1), y1: AX, x2: x(5), y2: AX, class: 'ax' });
  for (let st = -1; st <= 5; st++) el('line', { x1: x(st), y1: AX - 3, x2: x(st), y2: AX + 3, class: 'ax' });
  // the two pulls, as arcs below the line, each ending in an arrowhead at the target note
  const arc = (a: number, b: number, lbl: string) => {
    const x1 = x(a), x2 = x(b), cx = (x1 + x2) / 2, cy = AX + 22, y = AX + 7;
    el('path', { d: `M${x1} ${y} Q${cx} ${cy} ${x2} ${y}`, class: 'pull' });
    const dx = x2 - cx, dy = y - cy, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, h = 6;
    el('path', { d: `M${x2 - h * ux - h * 0.6 * uy} ${y - h * uy + h * 0.6 * ux} L${x2} ${y} L${x2 - h * ux + h * 0.6 * uy} ${y - h * uy - h * 0.6 * ux}`, class: 'pull' });
    el('text', { x: cx, y: AX + 30, class: 'step' }, lbl);
  };
  arc(-1, 0, '+1'); arc(5, tt.to3rd, `−${5 - tt.to3rd}`);
  // notes: the tritone's two (filled), the target's root and 3rd (rings), names above
  for (const [st, n, cls] of [[-1, tt.lt, 'tt'], [5, tt.sev, 'tt'], [0, tt.root, 'tg'], [tt.to3rd, tt.third, 'tg']] as [number, string, string][]) {
    el('circle', { cx: x(st), cy: AX, r: 5, class: cls });
    el('text', { x: x(st), y: AX - 10, class: `nm ${cls}` }, n);
  }
  return svg;
}

