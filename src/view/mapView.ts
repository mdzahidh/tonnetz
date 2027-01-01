// Draws the neighborhood map (SPEC §6) from the core's MapModel. Same layers, sizes and inks as
// neighbourMap() in reference/book_widgets.js. A click on a chord is reported; select() then draws the
// chord's outline and the P/R/L badge on each edge; a move picked in the panel is drawn over it.
import { onMenu, type At } from './menu';
import { placeTag, type Block } from './tagPlace';
import { distances, fret, spell, tri, xy, type Pt, type TriKind } from '../core/cd';
import { colourOf, inkOf, level, relLum, type Encoding } from '../core/colour';
import type { MapModel, MapNote, MapTriangle } from '../core/map';
import { dimLabel, noteLines } from './homeMap';
import { bender, placeOf } from './bendWith';
import { mapBox, type RingGeo } from './rings';
import { copiesOf, nearestCopy, onTritone, travel } from './copies';
import { ADD_HEAD, ADD_LINES, S, HOME_STAR, rimStar, starMark } from './svg';
import { triadQ } from './chordRead';
import type { TypedChord } from '../models/chordText';
import type { Home } from '../models/scales';
import { drawn, keyDegree, keyNameIn, oneNoteName, ordered } from '../models/naming';
import { standardDegree, pcOf, isTheoretical, rootIn } from '../models/note';
import { pureHover } from './notes';
import { functionAt, stepOf } from '../models/facts';
import type { Mark } from '../models/blues';
/** a map note a figure names itself (the book): drawn by the names it carries */
export type NamedNote = MapNote & { asNamed?: boolean };

/** A triangle's two names, the fret's plain one first: a root spelled with a double sharp or flat, or as E♯, B♯,
 *  F♭ or C♭, comes second, as the notes' do (RB8). */
export const plainFirst = (names: string[]): string[] =>
  names.length === 2 && isTheoretical(rootIn(names[0])) && !isTheoretical(rootIn(names[1])) ? [names[1], names[0]] : names;

/** what is drawn on top of the bare lattice; each is a show/hide layer */
export interface Layers {
  scale: boolean;      // the key's outline, continued along its tritone
  color: 'off' | 'mm' | 'td' | 'vl' | 'fn';   // off: bare (the blues view); mm: major / minor; td, vl: the book's Parula code; fn: function in the key
  /** what a lit chord is in the key (F91, F100): its notes as it spells them, its numeral, and from outside the key the word why */
  tell?: (name: string) => { notes: string[]; /** its notes as the key writes the chord, where that differs (C♭ E♭ G♭ for B in B♭ minor) */ written: string[] | null; num: string; word: string } | null;
  /** what lies over the map, on screen (F141) */
  over?: () => DOMRect[];
  /** the learner's level: how much the map says (Beginner: no faded names, one spelling per note, no fret counts) */
  level?: 'beginner' | 'intermediate' | 'advanced';
  /** Beginner: the one name a chord is drawn with (the key's own spelling; `oneChordName`) */
  oneName?: (names: string[]) => string;
  /** the key's home (root, mode): its own spellings name its notes and chords (RR6.6) */
  home?: Home;
  /** the numeral as this view counts it (the Blues view: ♭III ♭VI ♭VII, against the major scale, as its notes do: R7F7) */
  numeralAs?: (n: string) => string;
  /** the key's diminished chord, clicked on its label (it has no triangle: finding M6) */
  pickDim?: (click?: MouseEvent) => void;
  /** the picked chord put in the Composer (DO-14): a small + beside its name */
  add?: (name: string) => void;
  /** a right click or a long press on a chord, a note or the diminished chord's label (F233); `pick`: what a click there does */
  menu?: (at: At, what: MapTriangle | Pt | 'dim', pick: () => void) => void;
  /** the whole torus (torus.ts, F89), as the map is but on the way to the circle of fifths: copies are named at every level and picked where they are, and each carries the
   *  whole interaction, its badges and its arrows too */
  torus?: boolean;
}
/** function in the key, Riemann's three: home (and its stand-ins) at rest, away, the tension that pulls home */
export const FN_FILL: Record<string, string> = { tonic: '#d7efe2', subdominant: '#fcebc8', dominant: '#f9d4d4', softer: '#fdeaea' };
/** a minor key's v and VII: dominants with no leading tone, a softer tint of the dominant's (decision 22) */
export const fnFill = (numeral: string, minor: boolean) => minor && (numeral === 'v' || numeral === 'VII') ? FN_FILL.softer : FN_FILL[functionAt(minor ? 'm' : '', stepOf(minor ? 'm' : '', numeral))];
// (one colon a row, after the function's name: "tonic: home, at rest", RR2E16)
export const FN_WORD: Record<string, string> = { tonic: 'home, at rest', subdominant: 'away from home', dominant: 'tension, pulls home' };
export const BARE_FILL = '#f1f3f6';
/** major / minor: a light red ▲, a light blue ▼ */
export const MAJOR_FILL = '#fbe0de', MINOR_FILL = '#dce8fb';
/** the scale boundary's ink: its own color, apart from a picked chord's outline and a move's two ends */
export const SCALE_INK = '#0f766e';
/** a triangle's color in the color code picked */
export function triFill(t: MapTriangle, L: Pick<Layers, 'color' | 'home'>, enc: Encoding): string {
  if (L.color === 'td' || L.color === 'vl') return t.home ? colourOf(0, 0, enc) : colourOf(t.row.vl, t.row.td12, enc);
  if (L.color === 'mm') return t.place[0] === 'up' ? MAJOR_FILL : MINOR_FILL;
  if (L.color !== 'fn' || !t.numeral) return BARE_FILL;
  return (L.home?.[2] ? (t.home ? FN_FILL.tonic : undefined) : fnFill(t.numeral, L.home?.[1] === 'm')) ?? BARE_FILL;
}
/** a chord's color anywhere but on the map (the Composer's boxes, F164, F173). By distance, its own: from home's triad to
 *  all its notes, as the card of a move counts it; for a triad, its triangle's. Else its triad's triangle's, a 7th chord's
 *  too: none for a chord with no major or minor triad; none by function for one with a note from outside the key, whose job
 *  is not its triad's (C7 in C is V7/IV, not home) */
export function chordFill(c: TypedChord, m: MapModel, L: Pick<Layers, 'color' | 'home'>, enc: Encoding, keyNotes: number[]): string | null {
  if (L.color === 'td' || L.color === 'vl') {
    const h = m.triangles.find(t => t.home); if (!h) return null;
    const r = h.row.root, d = distances([r, r + (h.place[0] === 'dn' ? 3 : 4), r + 7].map(n => n % 12), [...new Set(c.notes.map(pcOf))]);
    return colourOf(d.vl, d.td12, enc);
  }
  const q = triadQ(c); if (q !== '' && q !== 'm') return null;
  if (L.color === 'fn' && !c.notes.every(n => keyNotes.includes(pcOf(n)))) return null;
  const its = m.triangles.filter(t => t.row.root === pcOf(c.root) && (t.place[0] === 'dn') === (q === 'm')), t = its.find(x => !x.faded) ?? its[0], f = t ? triFill(t, L, enc) : BARE_FILL;
  return f === BARE_FILL ? null : f;
}
/** the ink a name is written in over a fill */
export const inkOver = (fill: string) => (inkOf(fill).startsWith('rgba(255') ? '#ffffff' : 'var(--map-ink)');
/** the one watcher of each map's zoom, for its tags' size (F141) */
const tagWatch = new WeakMap<SVGSVGElement, MutationObserver>();
const FS = 0.2, NR = 0.4;                       // font size and note radius, lattice units
/** a chord's or note's name on the map (F103, F348): the name, large, and under it, in brackets, its number in the key (the interval from home, or the numeral); under
 *  that, small, its other spelling, if it has one. `y` is the middle of it all; the name is smaller only where it would not fit in `room`. (The
 *  space between the two is there for whoever reads the page aloud, and takes no room) */
function nameLines(g: SVGElement, x: number, y: number, name: string, num: string, other: string, size: number, room: number, ink: Record<string, string>, ink2: Record<string, string>, room2 = Infinity) {
  const fs = size * Math.min(1, room / ([...name].length * 0.64 * size)), small = Math.min(size * 0.68, room / (([...num].length + 1) * 0.6)), less = Math.min(size * 0.68, room2 / ([...other].length * 0.53));
  const tall = 0.72 * fs + (num ? small : 0) + (other ? less : 0), y0 = y - tall / 2 + 0.72 * fs, y1 = y0 + (num ? small : 0);
  const t = S('text', { x, y: y0, 'font-size': fs, 'font-weight': 700, ...ink }, name);
  if (num) t.append(S('tspan', { 'font-size': 0 }, ' '), S('tspan', { x, y: y1, 'font-size': small, 'font-weight': 600 }, `(${num})`));
  g.append(t);
  if (other) g.append(S('text', { x, y: y1 + less, 'font-size': less, 'font-weight': 500, ...ink2, class: 'sub' }, other));
}
export const Pflat = (p: Pt): Pt => { const [x, y] = xy(p); return [x, -y]; };   // screen: y down
const idf = (p: Pt) => p[0] + ',' + p[1];

/** the halo (F32): how far the lattice runs on past the drawn window before it has faded out, in fifths (→) and
 *  in rows (major thirds ↗); and the edge ink's opacity where it starts, at the window's edge */
export const HALO_FIFTHS = 3.5, HALO_ROWS = 2.5, HALO_INK = 0.5;
export interface Halo {
  /** the lattice points beyond the window, each with its fade (1 at the window's edge … 0 at the outer limit) */
  dots: { p: Pt; o: number }[];
  /** the edges that touch them: → fifths, ↗ major thirds, ↖ minor thirds (kind 3), each faded at its middle */
  lines: { from: Pt; to: Pt; kind: 5 | 4 | 3; o: number }[];
}
/** The lattice beyond the map's window (F32): the plane goes on past the notes drawn, at its true geometry, fading
 *  smoothly to nothing (1 − smoothstep of the distance from the window, measured in the halo's own reach across and
 *  up), so the window reads as a view on an endless plane. Nothing the window draws is repeated: the halo's points
 *  are the ones outside it, and its edges each touch at least one of them. */
export function haloLattice(window: Pt[], cover: Pt[] = [], under = false): Halo {
  if (!window.length) return { dots: [], lines: [] };
  const fl = (p: Pt): Pt => { const [x, y] = xy(p); return [x, -y]; };
  // (cover: another window the halo spans whole, the fade measured from both: the old key's on a slide, F34. under:
  // the plane is drawn under the windows too, at full strength, for a window gliding over it: F39)
  const ws = [...window, ...cover].map(fl), has = new Set(under ? [] : window.map(idf));
  const x0 = Math.min(...ws.map(p => p[0])), x1 = Math.max(...ws.map(p => p[0]));
  const y0 = Math.min(...ws.map(p => p[1])), y1 = Math.max(...ws.map(p => p[1]));
  const rowH = Math.abs(fl([0, 1])[1]), HX = HALO_FIFTHS * Math.log2(3), HY = HALO_ROWS * rowH;
  // the reach: 0 on the window's edge … 1 at the outer limit (an ellipse's measure, so the corners round off)
  const reach = ([x, y]: Pt) => Math.hypot(Math.max(0, x0 - x, x - x1) / HX, Math.max(0, y0 - y, y - y1) / HY);
  const fade = (t: number) => { const u = Math.max(0, Math.min(1, t)); return 1 - u * u * (3 - 2 * u); };
  const bs = [...window, ...cover].map(p => p[1]), b0 = Math.min(...bs) - Math.ceil(HALO_ROWS), b1 = Math.max(...bs) + Math.ceil(HALO_ROWS);
  const all = new Set<string>(), dots: Halo['dots'] = [];
  for (let b = b0; b <= b1; b++) {
    // the columns whose x lies within the reach: a = (x − b·(the ↗ step's x)) / log₂3
    const sx = fl([0, b])[0], f = Math.log2(3);
    for (let a = Math.floor((x0 - HX - sx) / f); a <= Math.ceil((x1 + HX - sx) / f); a++) {
      const p: Pt = [a, b], k = idf(p), t = reach(fl(p));
      if (has.has(k)) { all.add(k); continue; }
      if (t >= 1) continue;
      all.add(k); if (fade(t) > 0.01) dots.push({ p, o: fade(t) });
    }
  }
  const lines: Halo['lines'] = [];
  for (const k of all) {
    const [a, b] = k.split(',').map(Number);
    for (const [da, db, kind] of [[1, 0, 5], [0, 1, 4], [-1, 1, 3]] as const) {
      const q: Pt = [a + da, b + db], kq = idf(q);
      if (!all.has(kq) || (has.has(k) && has.has(kq))) continue;      // the window draws its own
      const [ax, ay] = fl([a, b]), [bx, by] = fl(q), o = fade(reach([(ax + bx) / 2, (ay + by) / 2]));
      if (o > 0.01) lines.push({ from: [a, b], to: q, kind, o });
    }
  }
  return { dots, lines };
}
let patSeq = 0;
/** a link to draw once the map is redrawn (a click on a repeat can redraw it, in the Blues view) */
let nextLink: [Pt[], Pt[], 'tri' | 'note'] | null = null;   // each end: a note, or a triangle's corners

function patternDefs(svg: SVGSVGElement, unit: number) {
  const defs = S('defs'), ids = new Map<string, string>();
  for (let lv = 1; lv <= 6; lv++) for (const ink of ['rgba(0,0,0,0.42)', 'rgba(255,255,255,0.62)']) {
    const pid = `pat-${++patSeq}`, u = unit * 1.7 / Math.sqrt(lv), r = unit * 0.075;   // dots per area ∝ level
    const pat = S('pattern', { id: pid, width: u, height: u, patternUnits: 'userSpaceOnUse' });
    pat.append(S('circle', { cx: u / 2, cy: u / 2, r, fill: ink }));
    defs.append(pat); ids.set(`${lv}|${ink}`, `url(#${pid})`);
  }
  svg.append(defs);
  return (lv: number, fill: string) => ids.get(`${lv}|${inkOf(fill)}`)!;
}

/** what a selected chord shows on the map: its outline and a P/R/L badge on each edge */
export interface Selection {
  place: [TriKind, number, number];
  /** each edge's move: a click shows it (as its row in the panel does), a double click goes there */
  edges: { edge: [Pt, Pt]; label: string; tip?: string; show?(): void; go(): void }[];
  /** the chord's name, as its panel writes it */
  name?: string;
}
/** the blues view: the three fundamentals' dominant 7ths, and the minor pentatonic as a layer */
export interface BluesOverlay {
  chords: { root: Pt; name: string; numeral: string; current: boolean }[];
  /** the pentatonic's points: the runs of fifths to band (fundamentals, and the ♭7s) */
  pentatonic: Pt[][] | null;
  /** the major pentatonic's points, as runs of fifths (the I and V's 5ths; the IV and I's 3rds) */
  major: Pt[][] | null;
  /** the lead over the current chord: each pentatonic point's harmonic number, or X */
  lead: { pt: Pt; label: string; mark: Mark }[] | null;
  /** what the view must hold, shown or not: the chords, their ♭7s and both pentatonics' notes (F16) */
  fit: Pt[];
}
/** a move between the selected chord and another, shown on the map: the other chord's shape and an arrow
 *  for each voice that moves (pitch classes; the view places the other chord next to the selected one) */
export interface TransitionView {
  name: string; root: number;
  /** the chord's tones as lattice steps from its root, in order root, 3rd, 5th (, 7th) */
  shape: Pt[];
  /** 'in': the other chord moves into the selected one; 'out': the selected one moves to it */
  dir: 'in' | 'out';
  moves: { from: number; to: number; frets: number }[];
  held: number[];
  /** any chord, not one of the panel's six shapes: drawn by its lattice edges, as a picked chord is */
  free?: boolean;
  /** its notes as the chord spells them: what a note past the map's edge is called (F88) */
  notes?: string[];
}
export interface MapHandle {
  /** the content's bounds in lattice units (x, y, w, h) */
  box: [number, number, number, number];
  /** the key's own region (its chords and its diminished chord, with their notes): where the map opens (U1) */
  keyBox: [number, number, number, number];
  select(s: Selection | null): void;
  transition(t: TransitionView | null): void;
  /** a selected note (its lattice point), instead of a chord */
  selectNote(p: Pt | null): void;
  /** a chord built from the selected note (or holding it), drawn on the map: its tones as lattice steps from its root */
  /** at: a picked chord's place on the lattice (where a move showed it), in place of the one the map would choose */
  /** notes: as the chord spells them, for a note past the map's edge (F88) */
  chord(c: { name: string; root: number; shape: Pt[]; notes?: string[]; dir?: 'in' | 'out' } | null, look?: 'pick' | 'move', at?: Pt[] | null): void;
  /** where a chord written in the box is drawn */
  pickAt(): Pt[] | null;
  /** the chord picked is drawn over this triangle (E7 over that E) */
  holds(t: MapTriangle): boolean;
  /** where the move shown last drew its other chord (lattice points, in the shape's order), null with none */
  moveAt(): Pt[] | null;
  /** something over the map came, went or changed size: a tag under it is placed again (F141) */
  retag(): void;
  /** what the move on show draws, in map units: its two chords' notes, its arrows and their numbers */
  moveBoxes(): DOMRect[];
  /** draw the blues over the map; returns the region to fit: its chords, their ♭7s and both pentatonics' notes */
  blues(b: BluesOverlay | null): [number, number, number, number] | null;
  /** what the guitar's scale marks, marked here too (F223): the pentatonic's notes in the key's own part, as the Blues view
   *  marks them, and the raised 7th of a minor key's V */
  scale(s: { five: number[]; major: boolean; raised: number | null }): void;
  /** the two bands on their way to the rings (F23, F247), drawn once and moved to another moment of it: every shape goes where
   *  the geometry has it now, and nothing is drawn afresh, so a frame costs little */
  bend(g: RingGeo): void;
  /** where a zoom by the buttons centers (map units): the chord drawn from the toolbar or the panel, else the
   *  chord or note selected; null with nothing picked */
  focus(): [number, number] | null;
  /** the halo past the window (F32), widened to span `cover` too (lattice points: the old key's window on a slide,
   *  F34); null: back to the window's own */
  halo(cover: Pt[] | null): void;
  /** the drawing's parts, for a key's window gliding over the plane (F39): the whole, its patterns, the halo and the
   *  layers over it */
  layers(): MapLayers;
}
export interface MapLayers { root: SVGGElement; defs: SVGDefsElement; halo: SVGGElement; content: SVGGElement[] }

export function renderMap(svg: SVGSVGElement, m: MapModel, enc: Encoding, L: Layers, onPick: (t: MapTriangle, click?: MouseEvent) => void,
  onPickNote?: (p: Pt, click?: MouseEvent) => void, geo?: RingGeo): MapHandle {
  svg.replaceChildren(); svg.dataset.on = '';
  // the geometry: the flat lattice, or the circle's four rings (src/view/rings.ts), where a point's id is its copy in the
  // drawn window (twelve fifths along is the same place), and notes and names scale with the room they have
  // Every row, the faded lowest one too, is drawn at its true distances: each lowest note then lies on both of its
  // lines up the map, the minor thirds (↖) and the major thirds (↗), each running straight to the same note on the
  // top row, so the map is seen to continue from bottom to top (F25)
  const Pmap = Pflat;
  // (the ground's holes are where the lit chords are now: on the way, on the bent map)
  let bent: RingGeo | null = null;
  const P = geo ? geo.P : Pmap, id = geo ? (p: Pt) => idf(geo.wrap(p)) : idf;
  const pts = (q: Pt[]) => q.map(p => P(p).join(',')).join(' ');
  const nr = (p: Pt) => NR * (geo ? geo.noteScale(geo.wrap(p)) : 1);
  // the rings round a note (F388): each stands outside the circle on a track of its own, whatever put it there, a light gap between one and the next;
  // from the note out: the scale's own (0), the minor pentatonic (1), the major (2), a move's second chord (3), what is picked (4). Two of one color
  // are one ring. So a pick stands outside what was there, and moves none of it
  const RING_IN = 1.08, RING_GAP = 0.07; let stacking = false;
  const restack = () => { if (!stacking) { stacking = true; queueMicrotask(stack); } };      // (before the page is drawn, once all that changed has)
  const ring = (p: Pt, track: number, stroke: string, w = 0.16, cls = '', size = nr(p)) => { const [x, y] = P(p); restack();
    return S('circle', { cx: x, cy: y, r: size * (RING_IN + w / 2), fill: 'none', stroke, 'stroke-width': size * w, 'data-ring': track, 'data-of': id(p), 'data-size': size, 'data-w': w, ...(cls ? { class: cls } : {}) }); };
  function stack() {
    stacking = false; const by = new Map<string, SVGElement[]>(); for (const e of root.querySelectorAll<SVGElement>('[data-ring]')) by.set(e.dataset.of!, [...(by.get(e.dataset.of!) ?? []), e]);
    for (const es of by.values()) { let out = RING_IN; const at = new Map<string, number>();
      for (const e of es.sort((a, b) => Number(a.dataset.ring) - Number(b.dataset.ring))) { const w = Number(e.dataset.w), c = getComputedStyle(e).stroke || e.getAttribute('stroke')!; if (!at.has(c)) { at.set(c, out + w / 2); out += w + RING_GAP; } e.setAttribute('r', String(Number(e.dataset.size) * at.get(c)!)); } }
  }
  // (on the way to the rings, F23: nothing takes a click till they are in place)
  const rolling = !!geo && geo.bend !== undefined;
  svg.classList.toggle('circling', rolling);
  if (rolling) svg.dataset.way = 'bend'; else delete svg.dataset.way;
  const pat = patternDefs(svg, 0.17);
  const root = S('g'), layer = (cls: string) => { const g = S('g', { class: cls }); root.append(g); return g; };
  const gHalo = layer('halo'), gTris = layer('tris'), gEdges = layer('edges'), gKey = layer('key'), gTt = layer('tritone'), gBluesBase = layer('blues-base'),
    gSel = layer('sel'), gPick = layer('pick'), gMoveBase = layer('trans-base'), gNotes = layer('notes'), gDim = layer('dim'), gMoveRing = layer('trans'), gBluesRing = layer('blues'), gHome = layer('home'), gMove = layer('trans'), gBadge = layer('badges'), gTag = layer('tags'), gBlues = layer('blues'),   // (the rings, over them home's star, and over it what is said: arrows, numbers, badges: F388)
   
    gLink = layer('links');
  // while a chord is picked, or a move shows, all but its chords steps back one notch (F115, F217): the map's ground laid thinly over it, once
  // under what the pick and the move draw (chords, lines, the scale boundary), once over the notes. What the scale
  // boundary has already set back goes back twice. Holes are left where the lit chords lie: relight()
  const gBack = S('g', { class: 'back', 'pointer-events': 'none' }), gBackNotes = S('g', { class: 'back', 'pointer-events': 'none' });
  gSel.before(gBack); gNotes.after(gBackNotes);      // (vii°'s label, over the notes, goes back by itself)
  gLink.setAttribute('pointer-events', 'none'); gTag.setAttribute('pointer-events', 'none');
  gMoveBase.setAttribute('pointer-events', 'none'); gMove.setAttribute('pointer-events', 'none'); gPick.setAttribute('pointer-events', 'none');
  gBluesBase.setAttribute('pointer-events', 'none'); gBlues.setAttribute('pointer-events', 'none'); [gHome, gMoveRing, gBluesRing].forEach(g => g.setAttribute('pointer-events', 'none'));
  gHalo.setAttribute('pointer-events', 'none'); gHalo.setAttribute('aria-hidden', 'true');
  svg.append(root);
  const home = m.notes.find(n => n.root);
  const has = new Set(m.notes.map(n => id([n.a, n.b])));
  // the map's own notes: not its faded repeats. A chord is drawn on these where it can be
  const ownNotes = new Set(m.notes.filter(n => n.used).map(n => id([n.a, n.b])));

  // the scale boundary steps everything outside the key back one shade: chords not among the key's own
  // places, and notes off the scale (the key's triangles and the tritone's chain). Whatever an interaction
  // uses (the selected chord, a move picked in the panel) comes forward again while it lasts: relight().
  const inKey = new Set(m.keyPlaces.map(p => p.join())), vkey = (q: Pt[]) => q.map(id).sort().join('|');
  // (a minor key's V, on the raised 7th, is the key's own dominant (decision 4): outside the outline, which is the natural
  // minor's, but never dimmed as outside the key, nor its notes)
  const ownV = L.home?.[1] === 'm' ? m.triangles.filter(t => t.numeral === 'V' && !t.faded).map(t => t.place.join()) : [];
  // on the circle of fifths, the key's tritone as every circle of fifths shows it (F391): six 5ths are half the way round, so on the key's own ring of 5ths its
  // 4 and its 7 face each other through the center. (The band along vii° joins other places of the same two.) From Intermediate: "tritone" is a later word
  const [c0] = m.tritone.chain, across: Pt[] = geo && !rolling && L.scale && L.level !== 'beginner' ? [[c0[0] - 2, c0[1] - 1], [c0[0] + 4, c0[1] - 1]] : [], facing = new Set(across.map(id));
  const scaleNotes = new Set([...facing, ...m.keyPlaces.flatMap(p => tri(...p).map(id)), ...m.tritone.chain.map(id),
    ...m.triangles.filter(t => ownV.includes(t.place.join())).flatMap(t => tri(...t.place).map(id))]);
  const dimTri = new Map<string, SVGElement>(), dimNote = new Map<string, SVGElement>(), dimEdge: [SVGElement, string, string][] = [];
  let litSel: string[] = [], litMove: string[] = [];
  function relight() {
    restack(); const lit = new Set([...litSel, ...litMove]), sel = new Set(litSel), mv = new Set(litMove);
    dimTri.forEach((o, k) => { o.style.display = lit.has(k) ? 'none' : ''; });
    dimNote.forEach((g, k) => { g.style.opacity = lit.has(k) ? '' : '0.4'; });
    // a line comes forward with the chord it belongs to: both its notes in the same lit chord
    // whatever is lit has its name (F88): a faded copy's comes forward, and Beginner's blank ones show theirs
    for (const t of triEls) if (t.faded) t.g.classList.toggle('lit', lit.has(vkey(tri(...t.place))));
    for (const n of noteEls) if (!n.used) n.g.classList.toggle('lit', lit.has(id([n.a, n.b])));
    for (const n of noteEls) n.g.toggleAttribute('data-sel', sel.has(id([n.a, n.b])));      // (said on the view itself, for the check that its names are the other views': F332)
    for (const [e, a, b] of dimEdge) e.style.opacity = (sel.has(a) && sel.has(b)) || (mv.has(a) && mv.has(b)) ? '' : '0.3';
    stepBack(sel, mv);
  }
  /** the blues' ♭7 rings and tags lie over the notes: they go back with their note */
  const marksBack = (back: (n: string) => boolean) => gBlues.querySelectorAll<SVGElement>('[data-at]').forEach(e => { e.style.opacity = back(e.dataset.at!) ? '0.5' : ''; });
  /** the notes of the scales the blues has switched on: asked for, so a chord picked does not set them back */
  let asked = new Set<string>();
  const dimBack = (on: boolean) => { const e = gDim.querySelector<SVGElement>('.dimlab'); if (e) e.style.opacity = on ? '0.5' : ''; };
  let holes = () => {};
  function stepBack(sel: Set<string>, mv: Set<string>) {
    gBack.replaceChildren(); gBackNotes.replaceChildren(); holes = () => {};
    svg.classList.toggle('moving', !!litMove.length);
    marksBack(() => false); dimBack(false);
    if (!litMove.length && !selPlace && !pickQ) return;      // (a note picked sets nothing back: it is the way to the chords round it)
    const of = (q: Pt[]) => [sel, mv].some(s => q.every(p => s.has(id(p))));
    const lit = triEls.map(t => tri(...t.place)).filter(of), far = 1e3, look = { fill: 'var(--map-bg)', 'fill-opacity': 0.5 }, ground = S('path', { 'fill-rule': 'evenodd', ...look });
    holes = () => ground.setAttribute('d', `M${-far} ${-far}H${far}V${far}H${-far}Z${lit.map(q => `M${q.map(p => (bent ?? { P }).P(p).join(' ')).join('L')}Z`).join('')}`);
    holes(); gBack.append(ground);
    const fore = (p: string) => sel.has(p) || mv.has(p) || !mv.size && asked.has(p);
    dimBack(!of(m.tritone.chain));
    for (const n of noteEls) { const p: Pt = [n.a, n.b]; if (fore(id(p))) continue;
      const [x, y] = P(p); gBackNotes.append(S('circle', { cx: x, cy: y, r: nr(p) * (L.scale && n.tritoneEnd ? 1.24 : 1.04), ...look })); }
    marksBack(p => !fore(p));
  }

  // ---- what is lit wears its own names (F91, F100, MAP-20): the triangle of a chord picked, or of a move's other chord,
  // its name with its numeral, and from outside the key why it is there; each of its notes the chord's name for it, the
  // map's own small under one that differs (C♭ over B). A note of both chords goes by the picked one's
  interface Worn { q: Pt[]; name: string; ink?: string }
  let wornSel: Worn | null = null, wornMove: Worn | null = null;
  const hiddenBy: SVGElement[] = [];
  /** a chord's first triangle on the lattice, if it has one */
  const firstTri = (c: Pt[]) => { const by = (u: Pt, w: Pt) => { const da = w[0] - u[0], db = w[1] - u[1]; return Math.abs(da) + Math.abs(db) === 1 || da * db === -1 && Math.abs(da) === 1; };
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) for (let k = j + 1; k < c.length; k++) if (by(c[i], c[j]) && by(c[j], c[k]) && by(c[i], c[k])) return [c[i], c[j], c[k]]; return null; };
  /** a note as a chord names it: its number in the key beside that name where players count it so (D♭, the ♭2), else
   *  beside the map's own name under it (C♭ over B (7)). Where the key writes the chord by other names, the number stands with
   *  those, under the chord's own: B over C♭ (♭2), the root of ♭II in B♭ minor, never B (♯1) (F386) */
  function noteWorn(nm: string, n: MapNote, at: string, alt: string, written?: string[] | null) {
    const w = written?.find(x => pcOf(x) === pcOf(nm)); if (w && drawn(w) !== drawn(nm)) { const d = keyDegree(w, ...L.home!); if (standardDegree(d)) return { num: '', other: `${drawn(w)} (${d})` }; }
    const f = fret([n.a, n.b]), deg = keyDegree(nm, ...L.home!), one = drawn(oneNoteName(n.names, f, ...L.home!)).match(/\((.*)\)$/)?.[1] ?? '', same = at === drawn(nm);
    const std = standardDegree(deg);
    return { num: std ? deg : same ? one : '', other: same ? alt : at + (std || !one ? '' : ` (${one})`) };
  }
  /** the word on the map, where there is little room: the panel has it whole */
  const short = (w: string) => w.replace(/^tritone substitute.*/, 'tritone sub').replace('dominant of', 'V of').replace('leading-tone chord of', 'vii° of');
  /** one of the blues' own three chords, where the blues draws it with its name */
  const bluesNames = (q: Pt[], name: string) => !!gBluesBase.querySelector(`[data-chord="${CSS.escape(`${vkey(q.slice(0, 3))} ${name}`)}"]`);
  /** the chord's name is written in its first triangle, on the map or past its edge */
  const named = (q: Pt[]) => !!(L.torus && L.tell && L.home && firstTri(q));
  const wears = (q: Pt[]) => { const t = L.torus && L.tell ? firstTri(q) : null, k = t && vkey(t); return k ? triEls.find(e => vkey(tri(...e.place)) === k) ?? null : null; };
  function dress() {
    dressed();
    if (!L.add) return;
    // (the Blues wears no names of its own, L.tell: its three chords are written over the map's triangles, the others on them)
    const at = (w: Worn | null) => { const t = w && !L.tell && L.torus ? firstTri(w.q) : null, k = t && vkey(t); return k ? triEls.find(e => vkey(tri(...e.place)) === k) ?? null : w ? wears(w.q) : null; }, sel = at(wornSel), other = at(wornMove);
    for (const [w, e, end] of [[wornSel, sel, 'sel'], [wornMove, other === sel ? null : other, 'move']] as const) {
      const over = w && e && !L.tell ? gBluesBase.querySelector(`[data-chord^="${CSS.escape(vkey(tri(...e.place)))} "]`) : null, texts = (over ? [...gBluesBase.querySelectorAll<SVGTextElement>(`[data-name="${CSS.escape(over.getAttribute('data-chord')!)}"]`)] : w && e ? [...e.g.querySelectorAll<SVGTextElement>('text')] : []);
      const t = texts.find(x => x.style.display !== 'none' && !/^[★\s]*$/.test(x.textContent ?? '')), b = t && t.getBBox();
      if (w && b?.width) addMark(w.name, b.x + b.width + FS * 0.2, b.y + b.height * 0.52, end);
    }
  }
  function dressed() {
    root.querySelectorAll('.tris .worn, .notes .worn').forEach(e => e.remove()); hiddenBy.splice(0).forEach(e => { e.style.display = ''; });
    if (!L.torus || !L.tell || !L.home) return;
    const own = (g: SVGElement) => [...g.querySelectorAll<SVGElement>('text')].filter(e => !/^[★\s]*$/.test(e.textContent ?? ''));
    const put = (g: SVGElement, draw: (into: SVGElement, fill: string) => void) => { const old = own(g), fill = old[0]?.getAttribute('fill') ?? 'var(--map-ink)';
      old.forEach(e => { e.style.display = 'none'; hiddenBy.push(e); }); const w = S('g', { class: 'worn', 'pointer-events': 'none' }); draw(w, fill); g.append(w); };
    const seen = new Set<SVGElement>();
    gBadge.querySelectorAll('.addb').forEach(e => e.remove());
    for (const w of [wornMove, wornSel]) {
      const e = w && wears(w.q), is = e && L.tell(w!.name);
      if (!w || !e || !is || seen.has(e.g)) continue;
      seen.add(e.g);
      if (!e.faded && w.q.length === 3 && own(e.g)[0]?.textContent === drawn(w.name) + (is.num ? ` (${is.num})` : '')) continue;    // the map's own says it
      const q = tri(...e.place), k = geo ? geo.triScale(q) : 1, [x, y] = centroidPt(q.map(P) as Pt[]);
      put(e.g, (into, fill) => nameLines(into, x, y + FS * (e.place[0] === 'up' ? 0.25 : -0.1) * k, drawn(w.name), is.num, '',
        FS * 1.5 * k, 0.8 * k, { fill, 'text-anchor': 'middle' }, { fill, 'text-anchor': 'middle' }));
    }
    for (const w of [wornSel, wornMove]) { const told = w && L.tell(w.name); for (const nm of told?.notes ?? []) for (const p of w!.q.filter(p => fret(p) === pcOf(nm))) {
      const at0 = id(p), e = noteEls.find(n => id([n.a, n.b]) === at0), n = m.notes.find(n => id([n.a, n.b]) === at0);
      if (!e || !n || seen.has(e.g)) continue;
      seen.add(e.g);
      const at = own(e.g)[0]?.firstChild?.textContent ?? '', name = drawn(nm);
      if (e.used && at === name && !told!.written) continue;
      const { num, other } = noteWorn(nm, n, at, own(e.g)[1]?.textContent ?? '', told!.written), [x, y] = P(p);
      put(e.g, into => nameLines(into, x, y, name, num, other, FS * (other ? 1.25 : 1.5), NR * 1.8,
        { fill: 'var(--map-ink)', 'text-anchor': 'middle' }, { fill: 'var(--mute)', 'text-anchor': 'middle' }));
    } }
  }

  // why a lit chord from outside the key is there (F100), on a tag just outside its triangle (F141), in the color of its end
  // of the move; never under its size on screen however far out the map is zoomed
  let tagSize = 0, tagBoxes: Block[] = [];
  /** what lies over the map (the neck, a move's card, the book), and the page past its edges, in the map's units */
  const over = (): Block[] => {
    const m = svg.getScreenCTM?.()?.inverse(), r = svg.getBoundingClientRect?.(); if (!m || !r?.width) return [];
    return [...(L.over?.() ?? []), new DOMRect(r.left - 2000, r.top - 2000, 2000, r.height + 4000), new DOMRect(r.right, r.top - 2000, 2000, r.height + 4000), new DOMRect(r.left - 2000, r.top - 2000, r.width + 4000, 2000), new DOMRect(r.left - 2000, r.bottom, r.width + 4000, 2000)]
      .filter(b => b.width && b.height).map(b => ({ x: m.a * b.left + m.e, y: m.d * b.top + m.f, w: m.a * b.width, h: m.d * b.height, cost: 14 }));
  };
  /** a tag that something now covers, or gone small, is placed again; else it stays where it is */
  function retag() {
    if (!tagSize || bent?.bend) return;      // (on the way it goes with its chord, and is placed anew at the end)
    const o = over(), hid = tagBoxes.some(t => o.some(b => Math.min(t.x + t.w, b.x + b.w) - Math.max(t.x, b.x) > 0.02 && Math.min(t.y + t.h, b.y + b.h) - Math.max(t.y, b.y) > 0.02));
    if (hid || Math.abs(sizeNow() / tagSize - 1) >= 0.04) tags();
  }
  const perPx = () => { const v = svg.getAttribute('viewBox')?.split(' ').map(Number), r = svg.getBoundingClientRect?.(); return v && r?.width && r.height ? Math.max(v[2] / r.width, v[3] / r.height) : 0; };
  const sizeNow = () => Math.min(Math.max(FS * 0.95, 13 * perPx()), FS * 2.2);
  function tags() {
    gTag.replaceChildren(); tagSize = 0; tagBoxes = [];
    if (!L.torus || !L.tell) return;
    const said = new Set<string>(), jobs = [wornMove, wornSel].flatMap(w => { const t = w && firstTri(w.q), word = t && L.tell!(w!.name)?.word, k = t && vkey(t); if (!w || !t || !word || said.has(k!)) return []; said.add(k!); return [{ w, t: t.map(P) as Pt[], word: short(word) }]; });
    if (!jobs.length) return;
    const fs = tagSize = sizeNow(), h = fs * 1.5, blocks: Block[] = over(), lit = new Set([...litSel, ...litMove]);
    const near = (x: number, y: number) => jobs.some(j => { const [a, b] = j.t.reduce(([u, v], p) => [u + p[0] / 3, v + p[1] / 3], [0, 0]); return Math.hypot(x - a, y - b) < 5.5; });
    const box = (e: SVGElement, cost: number) => { const b = (e as SVGGraphicsElement).getBBox?.(); if (b && b.width) blocks.push({ x: b.x, y: b.y, w: b.width, h: b.height, cost }); };
    for (const n of noteEls) { const [x, y] = P([n.a, n.b]), r = nr([n.a, n.b]) * (lit.has(id([n.a, n.b])) ? 1.25 : 1); if (near(x, y)) blocks.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, cost: 12 }); }
    for (const t of triEls) { const q = tri(...t.place), [x, y] = centroidPt(q); const [cx, cy] = P([x, y]); if (near(cx, cy)) t.g.querySelectorAll<SVGElement>('text').forEach(e => { if (e.style.display !== 'none') box(e, lit.has(vkey(q)) ? 8 : e.classList.contains('sub') || t.faded ? 1.5 : 3); }); }
    [gPick, gMove, gMoveRing].forEach(l => l.querySelectorAll<SVGElement>('text, rect, circle').forEach(e => { if (e.tagName !== 'circle' || !e.closest('.body')) box(e, 6); })); gBadge.querySelectorAll<SVGElement>('circle').forEach(e => box(e, 8));
    gMove.querySelectorAll<SVGPathElement>('path').forEach(e => { const l = e.getTotalLength?.() ?? 0; for (let i = 0; l && i <= 24; i++) { const p = e.getPointAtLength(l * i / 24); blocks.push({ x: p.x - 0.04, y: p.y - 0.04, w: 0.08, h: 0.08, cost: 1.2 }); } });
    [gSel, gPick, gMoveBase].forEach(l => l.querySelectorAll<SVGElement>('line').forEach(e => { const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => Number(e.getAttribute(k))); for (let i = 1; i < 12; i++) blocks.push({ x: x1 + (x2 - x1) * i / 12 - 0.03, y: y1 + (y2 - y1) * i / 12 - 0.03, w: 0.06, h: 0.06, cost: 1 }); }));
    for (const j of jobs) {
      const w = [...j.word].length * fs * 0.54 + fs * 0.9, s = placeTag(j.t, w, h, blocks, NR * 1.25), ink = j.w.ink ?? PICK, g = S('g', { class: 'why' });
      g.append(S('line', { x1: s.from[0], y1: s.from[1], x2: s.x, y2: s.y, stroke: ink, 'stroke-width': fs * 0.22 }),
        S('rect', { x: s.x - w / 2, y: s.y - h / 2, width: w, height: h, rx: h * 0.28, fill: ink, stroke: 'var(--map-bg)', 'stroke-width': fs * 0.12 }),
        S('text', { x: s.x, y: s.y + fs * 0.34, 'font-size': fs, 'font-weight': 600, fill: 'var(--map-bg)', 'text-anchor': 'middle' }, j.word));
      const at = { x: s.x - w / 2, y: s.y - h / 2, w, h, cost: 9 }; gTag.append(g); blocks.push(at); tagBoxes.push(at);
    }
  }
  tagWatch.get(svg)?.disconnect();
  if (L.torus && typeof MutationObserver !== 'undefined') { let wait = 0;
    const o = new MutationObserver(() => { if (!tagSize) return; clearTimeout(wait); wait = window.setTimeout(retag, 120); }); o.observe(svg, { attributeFilter: ['viewBox'] }); tagWatch.set(svg, o); }
  const tagged = <A extends unknown[]>(f: (...a: A) => void) => (...a: A) => { f(...a); tags(); follow(); }, along = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A): R => { const r = f(...a); follow(); return r; };

  const beginner = L.level === 'beginner', advanced = L.level === 'advanced';
  // a minor 3rd on the lattice: the ↘ step (+1, −1) either way
  const isThird = (u: Pt, w: Pt) => Math.abs(w[0] - u[0]) === 1 && w[1] - u[1] === -(w[0] - u[0]);
  // pointing at one copy of a chord or note lights every copy: they are one (F87, D4)
  const pointed = new Map<string, SVGElement[]>();
  const pointAt = (g: SVGElement, what: string) => {
    const l = pointed.get(what); if (l) l.push(g); else pointed.set(what, [g]);
    for (const [ev, on] of [['pointerenter', true], ['pointerleave', false]] as const) g.addEventListener(ev, () => (L.torus ? [g] : pointed.get(what)!).forEach(x => x.classList.toggle('hov', on)));
  };
  // 1. triangles: fill, dots, star, name, VL | TD, then the fade overlay for copies outside the tile
  const triEls: { g: SVGElement; place: [TriKind, number, number]; faded: boolean }[] = [];
  for (const t of m.triangles) {
    const r = t.row, q = tri(...t.place), c = q.map(P), ts = geo ? geo.triScale(q) : 1;
    const cx = (c[0][0] + c[1][0] + c[2][0]) / 3, cy = (c[0][1] + c[1][1] + c[2][1]) / 3;
    const g = S('g', { class: 'tri' });
    pointAt(g, `${r.root}|${t.place[0]}`);
    // (by a click: said so, since a click on the chord chosen lets it go, F267; a menu's row only ever chooses)
    const pick = (click?: MouseEvent) => {
      // a repeat (faded, there for continuity) picks the chord where the map has it, and an arrow shows the way
      const o = t.faded && !L.torus ? original(t) : null;
      if (!o) { onPick(t, click); return; }
      linkTo([tri(...t.place), tri(...o.place), 'tri'], () => onPick(o));
    };
    g.addEventListener('click', pick); if (L.menu) onMenu(g, at => L.menu!(at, t, () => pick()));
    const v = t.home ? 0 : r.vl, d = t.home ? 0 : r.td12, on = L.color === 'td' || L.color === 'vl', fill = triFill(t, L, enc), lv = on ? level(v, d, enc) : 0;
    g.append(S('polygon', { points: pts(q), fill: fill === BARE_FILL ? 'var(--map-bare)' : fill, class: fill === BARE_FILL ? 'fill bare' : 'fill' }));   // (the bare gray is the theme's: F15)
    if (lv) g.append(S('polygon', { points: pts(q), fill: pat(lv, fill), 'pointer-events': 'none' }));
    // (the texts take no clicks: the triangle under them does. WebKit hit-tests small scaled SVG text by a box
    // larger than its glyphs, so on the circle a neighbor's name, drawn later, caught a click on this one: finding M2)
    const lab = { fill: inkOver(fill), 'text-anchor': 'middle', 'pointer-events': 'none' };
    // (where the name's line lies; on the circle, higher in the chord right over the home note, which leaves room for that note's star: F388)
    const H = home && geo && !rolling ? P([home.a, home.b]) : null, over = !!H && cy < H[1] && Math.abs(cx - H[0]) < NR * 0.6 && c.some(([u, v]) => Math.hypot(u - H[0], v - H[1]) < 1e-6);
    const rise = ts * FS * (t.place[0] === 'up' ? 0.25 : over ? -0.5 : -0.1);
    // (on the circle the rows are low: a smaller star, close over the name)
    if (t.star && !(L.torus && !L.tell)) g.append(geo && !rolling ? starMark(cx, cy + rise - FS * 1.5 * ts, FS * 0.52 * ts) : starMark(cx, cy - FS * (L.torus ? 2.4 : 1.6) * ts, HOME_STAR * FS * ts));
    // (a root spelled with a double sharp or flat, or as E♯, B♯, F♭ or C♭, comes second, after the fret's plain name, as the notes' do: RB8)
    // (a key's own chord: the key's spelling alone, at every level: decision 21, R7E7)
    const ownName = L.home && t.numeral && !t.faded ? keyNameIn(t.names, ...L.home) : null;
    const cn = (beginner && L.oneName ? [L.oneName(t.names)] : ownName ? [ownName] : plainFirst(t.names)).join(' / ').replace(/♯♯/g, '𝄪').replace(/♭♭/g, '𝄫');
    // a repeat shows only its name: its place in the key is read on the chord it repeats
    const txt = cn + (t.numeral && !t.faded ? ` (${L.numeralAs ? L.numeralAs(t.numeral) : t.numeral})` : '');
    // the reference's size, shrunk only when the name would spill out of the triangle (≈ 1.0 wide at the centroid)
    const fsName = Math.min(cn.includes('/') ? FS * 0.9 : FS, 1.0 / (0.62 * [...txt].length)) * ts;
    if (L.torus) {
      // (F103) the name and its numeral on one line; where the chord has two spellings, the other one small under it
      const lead = ownName ?? (L.oneName ? L.oneName(t.names) : t.names[0]), other = beginner || ownName ? '' : plainFirst(t.names).find(n => n !== lead) ?? '';
      const num = t.numeral && !t.faded ? (L.numeralAs ? L.numeralAs(t.numeral) : t.numeral) : '';
      const y0 = cy + rise;
      nameLines(g, cx, y0, drawn(lead), num, drawn(other), FS * 1.5 * ts, ts, lab, lab);
    } else {
      // (Beginner: a repeat is a blank ghost, named while it is lit: F88; a click still shows where the map has it)
      g.append(S('text', { x: cx, y: cy + FS * 0.35 * ts, 'font-size': fsName, 'font-weight': 700, ...lab, ...(t.faded && beginner ? { class: 'when-lit' } : {}) }, txt));
    }
    if (t.faded) g.append(S('polygon', { points: pts(q), fill: 'var(--map-bg)', 'fill-opacity': L.torus ? 0.55 : 0.8, 'pointer-events': 'none', class: 'veil' }));   // repeats, there for continuity: well back
    if (L.scale && !inKey.has(t.place.join()) && !ownV.includes(t.place.join())) {        // outside the scale boundary: one shade further back
      const o = S('polygon', { points: pts(q), fill: 'var(--map-bg)', 'fill-opacity': 0.6, 'pointer-events': 'none' });
      g.append(o); dimTri.set(vkey(q), o);
    }
    if (t.faded) g.classList.add('rep');
    gTris.append(g); triEls.push({ g, place: t.place, faded: !!t.faded });
  }

  // a hairline's width at the present zoom (panZoom keeps it 1.3 screen px as the zoom changes)
  const hair = 1.3 * (parseFloat(svg.style.getPropertyValue('--upx')) || 0.01);
  // 2. every lattice edge in the window: → (5th / 4th) and ↗ (major 3rd / minor 6th) solid,
  //    ↘ (minor 3rd / major 6th) dotted: round dots, as wide as a bold line is thick, so they read at any zoom
  //    (Beginner: all solid; intervals, and so the minor 3rd's dots, come at Intermediate)
  const edgeEls: { g: SVGElement; p: Pt; q: Pt }[] = [];
  for (const n of m.notes) for (const [da, db, d3] of [[1, 0, 0], [0, 1, 0], [1, -1, 1]]) {
    const dot = d3 && !beginner;
    if (!has.has(id([n.a + da, n.b + db]))) continue;
    const [x1, y1] = P([n.a, n.b]), [x2, y2] = P([n.a + da, n.b + db]);
    // the solid edges are hairlines a fixed 1.3 screen px wide: in map units they fell under a pixel when
    // zoomed out or on a phone, and faded or vanished (Safari drops them sooner). The width comes from CSS
    // (.hair, scaled by --upx from panZoom), not vector-effect: non-scaling-stroke, which Chrome and Safari
    // sometimes repaint only in part after a zoom or pan, leaving an edge cut off.
    const ln = S('line', { x1, y1, x2, y2, stroke: '#2d3748', 'stroke-opacity': 0.8, 'stroke-linecap': 'round',
      ...(dot ? { 'stroke-width': FS * 0.18, 'stroke-dasharray': `0 ${FS * 0.45}` } : { class: 'hair', 'stroke-width': hair }) });
    gEdges.append(ln); edgeEls.push({ g: ln, p: [n.a, n.b], q: [n.a + da, n.b + db] });
    // the scale boundary: a line between two scale notes stays; any other steps back with the chords
    const ia = id([n.a, n.b]), ib = id([n.a + da, n.b + db]);
    if (L.scale && !(scaleNotes.has(ia) && scaleNotes.has(ib))) { ln.style.opacity = '0.3'; dimEdge.push([ln, ia, ib]); }
  }

  // 2b. the halo (F32): the plane going on past the window, fading out. Flat map only (the rings close the plane up).
  //     Lines and small dots in the edge ink, nothing named or filled, nothing to click; one path per step of fade
  //     (twelve steps, below what the eye tells apart), so pan and zoom stay as fast as without it
  function drawHalo(cover: Pt[] = []) {
    gHalo.replaceChildren();
    const halo = haloLattice(m.notes.map(n => [n.a, n.b] as Pt), cover, cover.length > 0), STEPS = 12;
    const q = (o: number) => Math.max(1, Math.round(o * STEPS));
    const paths = new Map<string, string[]>(), add = (k: string, d: string) => { const l = paths.get(k); if (l) l.push(d); else paths.set(k, [d]); };
    for (const l of halo.lines) {
      const [x1, y1] = Pflat(l.from), [x2, y2] = Pflat(l.to);
      add(`${l.kind === 3 && !beginner ? 'd' : 'l'}${q(l.o)}`, `M${x1.toFixed(3)} ${y1.toFixed(3)}L${x2.toFixed(3)} ${y2.toFixed(3)}`);
    }
    for (const d of halo.dots) { const [x, y] = Pflat(d.p); add(`p${q(d.o)}`, `M${x.toFixed(3)} ${y.toFixed(3)}h0.001`); }
    for (const [k, ds] of paths) {
      const kind = k[0], o = (+k.slice(1) / STEPS) * HALO_INK;
      gHalo.append(S('path', { d: ds.join(''), fill: 'none', stroke: '#2d3748', 'stroke-opacity': o, 'stroke-linecap': 'round',
        ...(kind === 'l' ? { class: 'hair', 'stroke-width': 1.3 * (parseFloat(svg.style.getPropertyValue('--upx')) || 0.01) } : kind === 'd' ? { 'stroke-width': FS * 0.18, 'stroke-dasharray': `0 ${FS * 0.45}` } : { 'stroke-width': FS * 0.4 }) }));
    }
  }
  if (!geo) drawHalo();

  // 3. the key outline: edges that belong to exactly one key triangle, continued along the tritone's
  //    minor thirds where they leave the strip (B–D lies on it; D–F runs out to the F beyond)
  //    The boundary keeps the edge code: its minor thirds are bold dots.
  const cnt = new Map<string, Pt[][]>(), bold = (e: Pt[]) => {
    const [[x1, y1], [x2, y2]] = e.map(P), dot = !beginner && Math.abs(e[1][0] - e[0][0]) === 1 && e[1][1] - e[0][1] === -(e[1][0] - e[0][0]);
    gKey.append(S('line', { x1, y1, x2, y2, stroke: SCALE_INK, 'stroke-width': FS * 0.34, 'stroke-linecap': 'round',
      'stroke-dasharray': dot ? `0 ${FS * 0.8}` : 'none' }));
  };
  for (const pl of m.keyPlaces) {
    const q = tri(...pl);
    for (const e of [[q[0], q[1]], [q[1], q[2]], [q[2], q[0]]]) { const k = e.map(id).sort().join('|'); cnt.set(k, [...(cnt.get(k) || []), e]); }
  }
  const ch = m.tritone.chain;
  if (L.scale) {
    cnt.forEach(es => { if (es.length === 1) bold(es[0]); });
    for (let i = 0; i < ch.length - 1; i++) if (!cnt.has([ch[i], ch[i + 1]].map(id).sort().join('|'))) bold([ch[i], ch[i + 1]]);
  }

  // 4. the tritone: broad red band along vii° (ii° in minor), rings on its ends, a label beside the outer one
  const cp = ch.map(P);
  const dimLines = ([[dimLabel(m.tritone), FS, 700, 'var(--map-ink)'], ...(beginner ? [] : [[`tritone ${m.tritone.ends[0]}–${m.tritone.ends[1]}`, FS * 0.72, 700, '#c53030'] as const])] as const);
  // the label's width, from its lines (bold sans: about 0.6 of the type size a character)
  const dimW = Math.max(...dimLines.map(([t, f]) => [...t].length * f * 0.6));
  const dimAt = (c: number[][]): [number, number] => geo ? [c[2][0] - NR * 0.9 - dimW, c[2][1] + FS * 0.2] : [c[2][0] + NR * 1.3 + FS * 0.3, c[2][1] - FS * 0.3];
  if (L.scale) {
  gTt.append(S('polyline', { points: cp.map(p => p.join(',')).join(' '), fill: 'none', stroke: '#e53e3e', 'stroke-opacity': 0.32,
    'stroke-width': FS * 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  if (across.length) { const [[x1, y1], [x2, y2]] = across.map(P); gTt.append(S('line', { class: 'tt-across', x1, y1, x2, y2, stroke: '#e53e3e', 'stroke-opacity': 0.75, 'stroke-width': FS * 0.22 })); }
  const [lx, ly] = dimAt(cp);   // beside the ring at the outer end, where the map has width to spare
  // the label is the chord's handle: it has no triangle of its own, so the name takes the click (M6). Beginner
  // reads the chord's name only: "tritone" is a term for later, and the legend says what the band is
  const dimG = S('g', { class: 'dimlab', ...(L.pickDim ? { role: 'button', tabindex: '0', 'aria-label': `${dimLabel(m.tritone)}: read this chord`, cursor: 'pointer', 'pointer-events': 'all' } : {}) });
  if (L.pickDim) dimG.append(S('title', {}, 'Click to read this chord'),
    S('rect', { x: lx - FS * 0.3, y: ly - FS * 1.15, width: dimW + FS * 0.6, height: FS * (dimLines.length * 0.95 + 0.5), fill: 'transparent' }));
  dimLines.forEach(([txt, f, w, col], i) => dimG.append(S('text', { x: lx, y: ly + FS * (i * 0.95 - 0.2), 'font-size': f, 'font-weight': w, fill: col }, txt)));
  if (L.pickDim) { const go = (e: Event) => { e.stopPropagation(); L.pickDim!(e instanceof MouseEvent ? e : undefined); };
    dimG.addEventListener('click', go); if (L.menu) onMenu(dimG, at => L.menu!(at, 'dim', () => L.pickDim!()));
    dimG.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') { e.preventDefault(); go(e); } }); }
  gDim.append(dimG);   // above the notes: a faded repeat's circle beside the band would take the click
  }

  let homeTo: (at: Pt, k: number) => void = () => {};
  const noteEls: { g: SVGElement; a: number; b: number; used: boolean; root: boolean; tritoneEnd: boolean }[] = [];
  // 5. notes: white circle (or colored), name (degree) per name, VL | TD from the home root
  for (const n of m.notes) {
    const [x, y] = P([n.a, n.b]), on = n.used, g = S('g', { 'pointer-events': 'none', 'data-n': id([n.a, n.b]) }), tips: string[] = [];
    // a click on a note selects it (the Key view): the circle takes the click, its text does not
    if (onPickNote) {
      g.setAttribute('class', n.used ? 'note' : 'note rep');   // rep: a faded repeat
      // (its stroke, though never drawn, takes clicks too, a whole unit wide by default: a hair past the disc is enough)
      const hit = S('circle', { cx: x, cy: y, r: NR, fill: 'transparent', 'pointer-events': 'all', 'stroke-width': NR * 0.2 });
      pointAt(g, `n${fret([n.a, n.b])}`);
      // Advanced: the point's pure pitch, 3ᵃ·5ᵇ above C, against its fret (12-TET): the comma made audible
      // measured from the key's tonic, as the note panel measures it (finding M5: it was measured from C in every key)
      // (as the note panel words it: the ratio folded into the octave, then its cents; one tooltip with the lattice line
      // below, where there is one: RB5)
      if (advanced && home && !geo) tips.push(pureHover([n.a - home.a, n.b - home.b], drawn(home.names[0].replace(/ \(.*\)$/, '')), drawn(n.names[0].replace(/ \(.*\)$/, ''))));   // (not on the rings: they close only in 12-TET, RB4)
      const pick = (click?: MouseEvent) => {
        // a repeat picks the note where the map uses it, and an arrow shows the way
        const o = n.used || L.torus ? null : originalNote(n.a, n.b);
        if (!o) { onPickNote([n.a, n.b], click); return; }
        linkTo([[[n.a, n.b]], [o], 'note'], () => onPickNote(o));
      };
      hit.addEventListener('click', e => { e.stopPropagation(); pick(e); }); if (L.menu) onMenu(hit, at => L.menu!(at, [n.a, n.b], () => pick()));
      g.append(hit);
    }
    const paint = (L.color === 'td' || L.color === 'vl') && enc.note_colour && on;
    let fillN = '#fff';
    if (paint) {
      fillN = colourOf(n.vl, n.td12, enc);
      g.append(S('circle', { cx: x, cy: y, r: NR, fill: fillN, stroke: 'var(--map-bg)', 'stroke-width': NR * 0.08 }));
      const lv = level(n.vl, n.td12, enc);
      if (lv) g.append(S('circle', { cx: x, cy: y, r: NR, fill: pat(lv, fillN), 'pointer-events': 'none' }));
    } else g.append(S('circle', { cx: x, cy: y, r: NR, fill: 'var(--map-note)', stroke: on ? 'var(--faint)' : 'var(--line-strong)', 'stroke-width': NR * 0.06 }));
    const ink = paint ? (relLum(fillN) < 0.3 ? '#ffffff' : '#111827') : on ? 'var(--map-ink)' : 'var(--faint)';
    const mute = paint ? ink : on ? 'var(--mute)' : 'var(--line-strong)';
    // a repeat (a note no chord of the map's own uses) shows only its name
    const one = n.names.length === 1 || beginner || !!(L.home && n.used && keyNameIn(n.names, ...L.home));
    const y0 = one ? 0.08 : -0.16;
    // (the names drawn, a level's: homeMap's noteLines, which the note panel's title follows)
    // (a note a figure names itself, asNamed: its names as given, no level's or key's renaming; the book's flips)
    const f = fret([n.a, n.b]), { lines, swapped } = (n as NamedNote).asNamed ? { lines: n.names, swapped: false } : noteLines(n.names, f, n.used, L.level ?? 'intermediate', L.home);
    if (L.torus) {
      // (F103) the name and its number on one line; a note with two spellings has the other small under it. A repeat has
      // its name alone; the Blues view's names are its own
      const split = (x: string) => x.match(/^(.*?) \((.*)\)$/)?.slice(1) ?? [x, ''], all = n.names.map(x => split(drawn(x)));
      const own = L.home ? keyNameIn(n.names, ...L.home) : null, single = L.home && (own || beginner || !n.used) ? split(drawn(oneNoteName(n.names, f, ...L.home))) : null;
      const [top, num] = single ?? split(lines[0] ?? all[0][0]);
      const other = beginner || own ? '' : all.map(a => a[0]).find(x => x !== top && !/𝄪|𝄫/.test(x)) ?? '';
      nameLines(g, x, y, top, n.used ? num : '', other, FS * (other ? 1.25 : 1.5), NR * 1.8,
        { fill: n.used ? ink : 'var(--mute)', 'text-anchor': 'middle' }, { fill: mute, 'text-anchor': 'middle' });
    } else lines.forEach((txt, i) => {
      const lattice = swapped && i === 1 && !beginner;
      g.append(S('text', { x, y: y + NR * (y0 + i * 0.4), 'font-size': FS * 0.8, 'font-weight': lattice ? 500 : 600, 'font-style': lattice ? 'italic' : 'normal',
        fill: lattice ? mute : ink, 'text-anchor': 'middle' }, txt));
    });
    if (!lines.length && L.home && !L.torus) g.append(S('text', { x, y: y + NR * 0.1, 'font-size': FS * 0.8, 'font-weight': 600, 'text-anchor': 'middle', class: 'when-lit' },
      drawn(oneNoteName(n.names, f, ...L.home).replace(/ \(.*\)$/, ''))));
    // the name drawn first is not the lattice's (D over C𝄪; the key's G♯ over the lower A♭ in A minor, 48/25, where the
    // leading tone's own point is 15/8): said before the pure pitch, which is the lattice point's (RR2E7)
    const first = drawn((lines[0] ?? ordered(n.names)[0]).replace(/ \(.*\)$/, '')), spelled = drawn(n.names[0].replace(/ \(.*\)$/, ''));
    if (first !== spelled && (swapped || n.used && !beginner)) tips.unshift(`${first} on the guitar. On the lattice this point is ${spelled}, reached by another chain of 5ths and 3rds than ${first}`);
    if (tips.length) g.querySelector('circle')?.append(S('title', {}, tips.join('. ')));
    if (L.scale && !scaleNotes.has(id([n.a, n.b]))) { g.style.opacity = '0.4'; dimNote.set(id([n.a, n.b]), g); }
    if (L.scale && (n.tritoneEnd || facing.has(id([n.a, n.b])))) g.append(ring([n.a, n.b], 0, '#e53e3e', 0.16, '', NR));
    if (geo) { const k = geo.noteScale([n.a, n.b]); g.setAttribute('transform', `translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`); }
    // home: a star on the top of its circle, whatever is picked, over the rings, under a move's arrows and numbers (F388). It goes with its note, and never as small as the smallest notes
    if (n.root) { const star = rimStar(0, 0, 0, FS * HOME_STAR); gHome.append(star); homeTo = ([u, v], k) => star.setAttribute('transform', `translate(${u} ${v - NR * k * (k < 1 ? 1 : 1.08)}) scale(${k < 1 ? Math.max(k * 0.85, 0.7) : 1})`); homeTo([x, y], geo ? geo.noteScale([n.a, n.b]) : 1); }
    gNotes.append(g); noteEls.push({ g, a: n.a, b: n.b, used: n.used, root: !!n.root, tritoneEnd: !!n.tritoneEnd });
  }

  // ---- repeats: a faded chord or note links to the one it repeats, the nearest of the map's own
  function centroidPt(q: Pt[]): Pt { return [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3]; }
  const dist2 = (u: Pt, v: Pt) => { const [x1, y1] = P(u), [x2, y2] = P(v); return (x1 - x2) ** 2 + (y1 - y2) ** 2; };
  function original(t: MapTriangle) {
    const c = centroidPt(tri(...t.place));
    return m.triangles.filter(u => !u.faded && u.chord === t.chord && u.place[0] === t.place[0])
      .sort((u, w) => dist2(centroidPt(tri(...u.place)), c) - dist2(centroidPt(tri(...w.place)), c))[0] ?? null;
  }
  function originalNote(a: number, b: number): Pt | null {
    // the same fret on the map's own notes (the torus's same point); the same spelling first, then the nearest. A
    // repeat's label has no numeral or distance, so labels are compared by the note's name alone
    const base = (n: MapNote) => n.names[0].replace(/ \(.*\)$/, ''), me = m.notes.find(n => n.a === a && n.b === b)!, f = fret([a, b]);
    const o = m.notes.filter(n => n.used && fret([n.a, n.b]) === f)
      .sort((u, w) => +(base(w) === base(me)) - +(base(u) === base(me)) || dist2([u.a, u.b], [a, b]) - dist2([w.a, w.b], [a, b]))[0];
    return o ? [o.a, o.b] : null;
  }
  // pick the original, then draw the arrow (on this map, or on the one the pick draws anew)
  function linkTo(l: [Pt[], Pt[], 'tri' | 'note'], pick: () => void) {
    nextLink = l; pick();
    if (nextLink && gLink.isConnected) { drawLink(...nextLink); nextLink = null; }
  }
  // a curved arrow from the repeat to the original: bowed away from the map's middle, drawn in as it appears
  function drawLink(from: Pt[], to: Pt[], kind: 'tri' | 'note') {
    gLink.replaceChildren();
    // each end at its shape's middle on screen
    const mid = (ps: Pt[]) => ps.map(P).reduce(([x, y], [u, v]) => [x + u / ps.length, y + v / ps.length], [0, 0]);
    const [x1, y1] = mid(from), [x2, y2] = mid(to), dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 1e-6) return;
    const [bx, by, bw, bh] = box, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    let nx = -dy / len, ny = dx / len;
    if ((mx + nx - (bx + bw / 2)) ** 2 + (my + ny - (by + bh / 2)) ** 2 < (mx - nx - (bx + bw / 2)) ** 2 + (my - ny - (by + bh / 2)) ** 2) { nx = -nx; ny = -ny; }
    const bow = Math.min(1.6, 0.28 * len), qx = mx + nx * bow, qy = my + ny * bow;
    // clear of the shapes at both ends: a note's ring, or a little way into the triangle
    const gap = kind === 'note' ? NR * 1.25 : 0.12;
    const unit = (ax: number, ay: number) => { const l = Math.hypot(ax, ay); return [ax / l, ay / l]; };
    const [sx, sy] = unit(qx - x1, qy - y1), [ex, ey] = unit(x2 - qx, y2 - qy);
    const ax = x1 + sx * gap, ay = y1 + sy * gap, zx = x2 - ex * (gap + FS * 0.3), zy = y2 - ey * (gap + FS * 0.3);
    const ink = '#1d4ed8', w = FS * 0.2, h = FS * 0.75;
    gLink.append(
      S('title', {}, kind === 'note' ? 'One note, drawn twice: the same fret' : 'One chord, drawn twice: the same frets'),
      S('circle', { cx: ax, cy: ay, r: w * 1.1, fill: ink }),
      S('path', { d: `M${ax} ${ay} Q${qx} ${qy} ${zx} ${zy}`, fill: 'none', stroke: ink, 'stroke-width': w, 'stroke-linecap': 'round', class: 'map-link', pathLength: 1 }),
      S('path', { d: `M${zx + ex * h} ${zy + ey * h} L${zx - ey * h * 0.55} ${zy + ex * h * 0.55} L${zx + ey * h * 0.55} ${zy - ex * h * 0.55} Z`, fill: ink, class: 'map-link-head' }));
  }

  // bounds, as in the reference's viewBox
  const box: [number, number, number, number] = geo ? geo.box : mapBox(m);

  // ---- the selected chord
  const defs = svg.querySelector('defs')!;
  const PICK = 'var(--pick, var(--mv-from))';          // what is picked: where a move sets out (F112); shown a move into it, that move's end (F107)
  /** a picked chord's body, as a move's end has (F112): its triangles tinted and its notes ringed, so a chord with no
   *  triangle (F♯°7, a line of minor 3rds) stands out as well as a triad. While a move shows, the move draws it */
  function body(layer: SVGElement, q: Pt[]) {
    const g = S('g', { class: 'body', 'pointer-events': 'none' }), by = (u: Pt, w: Pt) => { const da = w[0] - u[0], db = w[1] - u[1]; return Math.abs(da) + Math.abs(db) === 1 || da * db === -1 && Math.abs(da) === 1; };
    q.forEach((u, i) => q.slice(i + 1).forEach((w, j) => q.slice(i + j + 2).forEach(z => { if (by(u, w) && by(w, z) && by(u, z))
      g.append(S('polygon', { points: [u, w, z].map(p => P(p).join(',')).join(' '), fill: PICK, 'fill-opacity': 0.14 })); })));
    for (const p of q.filter(p => has.has(id(p)))) g.append(ring(p, 4, PICK));
    layer.append(g);
  }
  /** the name of a chord with no triangle, on a plate of its color halfway along its line, between the two rows of names
   *  the map has there (F112). A sus chord lies along a row of fifths: its plate goes
   *  between the rows of names beside it. `not`: a line already named */
  function plate(layer: SVGElement, q: Pt[], text: string, color: string, not?: Pt[] | null): boolean {
    const es: [Pt, Pt][] = q.flatMap((u, i) => q.slice(i + 1).map(w => [u, w] as [Pt, Pt])).filter(([u, w]) => has.has(id(u)) && has.has(id(w)) && Math.abs(u[1] - w[1]) === 1 && (isThird(u, w) || u[0] === w[0]));
    const taken = (e: [Pt, Pt]) => !!not && e.every(p => not.some(n => id(n) === id(p)));
    const mid = (es.length - 1) / 2, e = es.map((e, i) => ({ e, d: Math.abs(i - mid) + (taken(e) ? 9 : 0) })).sort((a, b) => a.d - b.d)[0]?.e;
    const onMap = q.filter(p => has.has(id(p)));
    if (!onMap.length) return false;
    const below = Math.abs(P([0, 1])[1] - P([0, 0])[1]) / 2 * (has.has(id([onMap[0][0] + 1, onMap[0][1] - 1])) ? 1 : -1);
    const ends = (e ?? onMap).map(P), x = ends.reduce((v, p) => v + p[0] / ends.length, 0), y = ends.reduce((v, p) => v + p[1] / ends.length, 0) + (e ? 0 : below), fs = FS * 1.1, w = text.length * fs * 0.6 + fs * 0.9, h = fs * 1.45;
    const g = S('g', { class: 'pname plate', 'pointer-events': 'none' });
    g.append(S('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: h / 2, fill: color, stroke: 'var(--map-bg)', 'stroke-width': FS * 0.12 }),
      S('text', { x, y: y + fs * 0.35, 'font-size': fs, 'font-weight': 700, fill: 'var(--map-bg)', 'text-anchor': 'middle' }, text));
    layer.append(g);
    return true;
  }
  /** the add mark beside the name of a chord on show, the one picked or a move's other end, its left edge at x (DO-15) */
  function addMark(name: string, x: number, y: number, end: 'sel' | 'move') {
    gBadge.querySelector(`.addb.${end}`)?.remove();
    if (!L.add || !L.torus) return;
    const w = FS * 1.75, ink = 'var(--add)', g = S('g', { class: `addb ${end}`, role: 'button', tabindex: '0', 'aria-label': `Add ${name} to the Composer`, cursor: 'pointer', color: ink }), go = (e: Event) => { e.stopPropagation(); e.preventDefault(); L.add!(name); };
    const sign = S('g', { transform: `translate(${x + w * 0.1} ${y - w * 0.4}) scale(${w * 0.8 / 16})` }); sign.append(S('ellipse', { ...ADD_HEAD, fill: 'currentColor' }), S('path', { d: ADD_LINES, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    g.append(S('title', {}, `Add ${name} to the Composer`), S('rect', { x, y: y - w / 2, width: w, height: w, rx: w * 0.24, fill: 'var(--card)', stroke: 'currentColor', 'stroke-width': FS * 0.1 }), sign);
    g.addEventListener('click', go); g.addEventListener('dblclick', e => e.stopPropagation()); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    gBadge.append(g);
  }
  /** the same for a chord named on a plate */
  function markPlate(layer: SVGElement, name: string, end: 'sel' | 'move') { const b = [...layer.querySelectorAll<SVGRectElement>('.pname.plate rect')].pop()?.getBBox(); if (b?.width) addMark(name, b.x + b.width + FS * 0.2, b.y + b.height / 2, end); }
  const bodies = (on: boolean) => [gSel, gPick].forEach(l => l.querySelectorAll<SVGElement>('.body').forEach(g => { g.style.display = on ? '' : 'none'; }));
  let selPlace: [TriKind, number, number] | null = null, selPoint: Pt | null = null;
  let chordAt: [number, number] | null = null;
  let moveQ: Pt[] | null = null;                     // where the move shown draws its other chord: Go goes there
  let pickQ: Pt[] | null = null;                     // a picked chord's notes, where it is drawn: a move's anchor      // the drawn chord's centroid, for focus()
  const centroid = (q: Pt[]): [number, number] => { const ps = q.map(P); return [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length]; };
  // a move's badge: a click shows the move (the other chord, the voices' arrows, the card); a double click goes
  // there. (Without a show, a click goes.) A double click's first click shows it on the way
  function badgeActs(b: SVGElement, show: (() => void) | undefined, go: () => void, label?: string) {   // label: what the badge is
    b.addEventListener('click', e => { e.stopPropagation(); (show ?? go)(); });
    b.addEventListener('dblclick', e => { e.stopPropagation(); if (show) go(); });
    if (show && !b.querySelector('title')) b.append(S('title', {}, `${label ? label + '. Click' : 'Click'} to show the move, double-click to go there`));
  }
  // (F87, D4: a note is its fret, so a pick is every copy of it on the map, all drawn alike; its badges sit on one)
  // (on the whole torus, flat or as the circle, one copy, the one picked: the others would only repeat it, F96, F251)
  const twins = (q: Pt[]) => L.torus ? [] : copiesOf(q, m.notes, id);
  function selectNote(p: Pt | null) {
    gLink.replaceChildren(); gSel.replaceChildren(); gBadge.replaceChildren(); transition(null); chord(null); says();
    selPlace = null; selPoint = p;
    svg.classList.toggle('selecting', !!p);
    const all = p ? [[p], ...twins([p])].flat() : [];
    litSel = all.map(id); relight(); wornSel = null; dress();
    for (const u of all) gSel.append(ring(u, 4, PICK));
  }
  /** the chord drawn as the one chosen, said on the map itself: each view says what it drew, and the checks compare (UXC-9) */
  const says = (name = '') => { svg.dataset.on = name; };
  function select(sel: Selection | null) {
    gLink.replaceChildren(); gSel.replaceChildren(); gBadge.replaceChildren(); transition(null); chord(null); selPoint = null;
    svg.classList.toggle('selecting', !!sel); says(sel?.name);
    selPlace = sel?.place ?? null;
    const all = sel ? [tri(...sel.place), ...twins(tri(...sel.place))] : [];
    litSel = all.flatMap(q => [vkey(q), ...q.map(id)]);
    relight(); wornSel = sel?.name ? { q: all[0], name: sel.name } : null; dress();
    if (!sel) return;
    all.forEach(q => body(gSel, q));
    // its outline keeps the map's edge code: the minor 3rd dotted (Beginner: solid, as every edge is there)
    for (const q of all) for (const [u, w] of [[q[0], q[1]], [q[1], q[2]], [q[2], q[0]]]) {
      const [[x1, y1], [x2, y2]] = [P(u), P(w)], dot = !beginner && isThird(u, w);
      gSel.append(S('line', { x1, y1, x2, y2, stroke: PICK, 'stroke-linecap': 'round',
        ...(dot ? { 'stroke-width': FS * 0.4, 'stroke-dasharray': `0 ${FS * 0.75}` } : { 'stroke-width': FS * 0.3 }) }));
    }
    // a badge on each edge: the move that flips the chord across it
    for (const { edge, label, tip, show, go } of sel.edges) {
      const [[x1, y1], [x2, y2]] = edge.map(P), cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, r = FS * 0.95;
      const b = S('g', { class: 'badge' });
      badgeActs(b, show, go, tip ?? label);
      gBadge.append(b);
      b.append(S('circle', { cx, cy, r, fill: 'var(--map-ink)', stroke: 'var(--map-bg)', 'stroke-width': FS * 0.12 }),
        S('text', { x: cx, y: cy + FS * 0.36, 'font-size': FS * 1.05, 'font-weight': 700, fill: 'var(--on-ink)', 'text-anchor': 'middle', 'pointer-events': 'none' }, label));
    }
  }
  // ---- past the map's edge (F88): a chord can reach past what the map draws. Its notes there, and any triangle they
  // make that the map does not draw, are drawn while it is lit: named and colored as the map's own (spelled as the chord
  // spells them), their lines dashed
  const PAST = { 'stroke-width': FS * 0.3, 'stroke-dasharray': `${FS * 0.45} ${FS * 0.4}`, 'stroke-opacity': 0.7 };
  const drawnTris = new Set(m.triangles.map(t => vkey(tri(...t.place))));
  const calledAs = (p: Pt, notes?: string[]) => drawn(notes?.find(n => pcOf(n) === fret(p)) ?? spell(p[0], p[1]));
  function pastTris(layer: SVGElement, q: Pt[], notes?: string[], name = '') {
    const f3 = name && named(q) ? vkey(firstTri(q)!) : '', is = f3 ? L.tell!(name) : null;
    for (const r of q) for (const kind of ['up', 'dn'] as const) {
      // (a triangle's root is one of its corners: ▲ is its lower left, ▼ its upper left)
      const c = kind === 'up' ? tri('up', r[0], r[1]) : [r, [r[0] + 1, r[1]], [r[0] + 1, r[1] - 1]] as Pt[];
      if (!c.every(p => q.some(u => id(u) === id(p))) || drawnTris.has(vkey(c))) continue;
      const like = m.triangles.find(t => !t.faded && t.place[0] === kind && t.row.root === fret(r));
      const fill = like && triEls.find(e => e.place === like.place)?.g.querySelector('.fill')?.getAttribute('fill');
      const [x, y] = centroid(c), txt = calledAs(r, notes) + (kind === 'dn' ? 'm' : '');
      if (is && vkey(c) === f3) {      // (the lit chord's own name, numeral and word, as on the map: F100)
        layer.append(S('polygon', { points: pts(c), fill: fill ?? 'var(--map-bare)', 'fill-opacity': 0.6, class: 'past' }));
        const g = S('g', { class: 'worn' }), ink = { fill: 'var(--map-ink)', 'text-anchor': 'middle' }; layer.append(g);
        nameLines(g, x, y + FS * (kind === 'up' ? 0.25 : -0.1), drawn(name), is.num, '', FS * 1.5, 1, ink, ink);
        continue;
      }
      layer.append(S('polygon', { points: pts(c), fill: fill ?? 'var(--map-bare)', 'fill-opacity': 0.6, class: 'past' }),
        S('text', { x, y: y + FS * 0.35, 'font-size': FS, 'font-weight': 700, fill: 'var(--map-ink)', 'text-anchor': 'middle', class: 'past' }, txt));
    }
  }
  function pastNotes(layer: SVGElement, q: Pt[], ink: string, notes?: string[], name = '') {
    const written = name ? L.tell?.(name)?.written : null;
    for (const p of q) if (!has.has(id(p))) {
      const [x, y] = P(p);
      layer.append(S('circle', { cx: x, cy: y, r: NR, fill: 'var(--map-note)', stroke: ink, 'stroke-width': FS * 0.12, 'stroke-dasharray': `${FS * 0.3} ${FS * 0.25}`, class: 'past' }));
      // (named and numbered as on the map: C♭ over B (7), F91)
      const nm = calledAs(p, notes), like = L.torus && L.home ? m.notes.find(n => n.used && fret([n.a, n.b]) === fret(p)) : undefined, g = S('g', { class: 'past' });
      if (like) { layer.append(g); const at = drawn(oneNoteName(like.names, fret(p), ...L.home!)).replace(/ \(.*\)$/, ''), w = noteWorn(nm, like, at, '', written);
        nameLines(g, x, y, nm, w.num, w.other, FS * (w.other ? 1.25 : 1.5), NR * 1.8, { fill: 'var(--map-ink)', 'text-anchor': 'middle' }, { fill: 'var(--mute)', 'text-anchor': 'middle' }); }
      else layer.append(S('text', { x, y: y + NR * 0.08, 'font-size': FS * 0.8, 'font-weight': 600, fill: 'var(--map-ink)', 'text-anchor': 'middle', class: 'past' }, nm));
    }
  }
  // ---- a transition between the selected chord and another
  // (F107: a move's two ends in two colors by direction, the same on the map, in its card, on the neck and in the
  // book: the chord it leaves in --mv-from, the one it lands on, and the voices' arrows, in --mv-to)
  const FROM = 'var(--mv-from)', MV = 'var(--mv-to)';
  const mkMv = S('marker', { id: 'arr-mv', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto' });
  mkMv.append(S('path', { d: 'M0,0 L10,5 L0,10 z', fill: MV }));
  defs.append(mkMv);
  /** the other chord of a move, in its end's color, drawn after (over) the selection: its triangles tinted, its
   *  edges in the map's code (5ths and major 3rds solid, minor 3rds dotted; Beginner all solid), a tone with no
   *  lattice neighbor in it on a thin line from the root, and every note of it on the map ringed, a note it adds
   *  (C → Cadd9: D) as much as one an arrow reaches */
  function drawOther(q: Pt[], ink: string, notes?: string[], name?: string) {
    pastTris(gMoveBase, q, notes, name); pastNotes(gMove, q, ink, notes, name);
    const on = (p: Pt) => has.has(id(p));
    const adj = (u: Pt, w: Pt) => { const da = w[0] - u[0], db = w[1] - u[1];
      return (Math.abs(da) + Math.abs(db) === 1 || (da === 1 && db === -1) || (da === -1 && db === 1)); };
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) for (let k = j + 1; k < q.length; k++)
      if (adj(q[i], q[j]) && adj(q[j], q[k]) && adj(q[i], q[k]))
        gMoveBase.append(S('polygon', { points: [q[i], q[j], q[k]].map(p => P(p).join(',')).join(' '), fill: ink, 'fill-opacity': 0.14 }));
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) if (adj(q[i], q[j])) {
      const [[x1, y1], [x2, y2]] = [P(q[i]), P(q[j])], dot = !beginner && isThird(q[i], q[j]);
      gMoveBase.append(S('line', { x1, y1, x2, y2, stroke: ink, 'stroke-linecap': 'round',
        ...(!(on(q[i]) && on(q[j])) ? PAST : dot ? { 'stroke-width': FS * 0.4, 'stroke-dasharray': `0 ${FS * 0.75}` } : { 'stroke-width': FS * 0.3 }) }));
    }
    const alone = (p: Pt) => !q.some(o => o !== p && adj(o, p));
    for (const p of q.slice(1)) if (alone(p)) {
      const [[x1, y1], [x2, y2]] = [P(q[0]), P(p)];
      gMoveBase.append(S('line', { x1, y1, x2, y2, stroke: ink, 'stroke-width': FS * 0.12, 'stroke-dasharray': `${FS * 0.4} ${FS * 0.3}` }));
    }
    for (const p of q.filter(on)) {
      const [x, y] = P(p);
      gMoveRing.append(ring(p, 3, ink));
    }
  }
  function transition(t: TransitionView | null) {
    gMoveBase.replaceChildren(); gMove.replaceChildren(); gMoveRing.replaceChildren();
    litMove = []; relight(); moveQ = null; svg.style.removeProperty('--pick'); bodies(true); gPick.querySelectorAll<SVGElement>('.pname').forEach(e => { e.style.display = ''; });
    if (wornMove) { wornMove = null; dress(); }
    if (!t || !(selPlace || pickQ)) return;
    // from the selected triangle, or from a picked chord (typed in) where it is drawn
    const here = selPlace ? tri(...selPlace) : pickQ!;
    // the other chord next to the one picked, as on the torus (F87, F88, D4): its nearest copy, faded or past the edge
    const at = (q: Pt[], pc: number) => q.find(p => fret(p) === pc);
    let other: Pt[] | undefined;
    const sub = L.torus && !geo ? onTritone(here, t.root, t.shape, t.dir) : null;
    if (sub) other = sub;
    else other = nearestCopy(here, t.root, t.shape, t, p => has.has(id(p)));
    if (!other) return;
    moveQ = other; wornMove = { q: other, name: t.name, ink: t.dir === 'in' ? 'var(--mv-from)' : 'var(--mv-to)' }; dress();
    const others: Pt[][] = [other, ...twins(other)];
    // the substitute's tritone, two minor 3rds on one line; its dominant's, the next two, only where that dominant is
    // the move's other chord (G7 → D♭7), never in a move it is not part of (F96, F108)
    if (sub) { const from = other[0][1] > here[0][1] ? other[0] : here[0];
      gMoveBase.append(S('polyline', { points: (fret(other[0]) === (fret(here[0]) + 6) % 12 ? [0, 1, 2, 3, 4] : [0, 1, 2]).map(i => P([from[0] + i, from[1] + 1 - i]).join(',')).join(' '), class: 'tt-line', fill: 'none', stroke: '#e53e3e', 'stroke-opacity': 0.28, 'stroke-width': FS * 0.9, 'stroke-linecap': 'round' })); }
    litMove = others.flatMap(q => [vkey(q.slice(0, 3)), ...q.map(id)]); relight();   // its triangles (if drawn) and notes come forward
    // its shape, drawn over the selection (C → C6): the map's edge code in its end's color
    const [mine, theirs] = t.dir === 'in' ? [MV, FROM] : [FROM, MV];
    others.forEach(q => drawOther(q, theirs, t.notes, t.name));
    // the chord picked is the move's other end: its outline takes that color while the move shows, its triangles are
    // tinted and its notes ringed as the other's are, outside the ring of a note the two share
    svg.style.setProperty('--pick', mine); bodies(false);
    const near1 = (u: Pt, w: Pt) => { const da = w[0] - u[0], db = w[1] - u[1]; return Math.abs(da) + Math.abs(db) === 1 || da * db === -1; };
    here.forEach((u, i) => here.slice(i + 1).forEach((w, j) => here.slice(i + j + 2).forEach(z => { if (near1(u, w) && near1(w, z) && near1(u, z))
      gMoveBase.append(S('polygon', { points: [u, w, z].map(p => P(p).join(',')).join(' '), fill: mine, 'fill-opacity': 0.14 })); })));
    for (const p of here.filter(p => has.has(id(p)))) {
      gMoveRing.append(ring(p, 4, mine));
    }
    const dim = t.shape.length >= 3 && t.shape[2][0] === 2 && t.shape[2][1] === -2;
    // its name, where the map's own label would not say it (a 7th or diminished chord)
    if ((t.shape.length > 3 || dim || t.free) && !named(other)) for (const q of others) {
      if (bluesNames(q, t.name)) continue;
      // in its first triangle, clear of the map's own names there and of the picked chord's (G7 → Gmaj7, G13); with no
      // triangle, at its middle, under any note there
      const tr = firstTri(q), mine3 = firstTri(here), at0 = (tr ?? q).map(P), lx = at0.reduce((v, p) => v + p[0] / at0.length, 0);
      let ly = at0.reduce((v, p) => v + p[1] / at0.length, 0) + FS * (tr ? 2.4 : 1.9);
      if (!tr) { const ns = m.notes.map(u => P([u.a, u.b])).filter(([x, y]) => Math.hypot(x - lx, y - ly) < NR * 1.5); if (ns.length) ly = ns[0][1] + NR * 1.9; }
      // (both in one triangle, G7 → G13: there is room for one name, the other chord's; the card and the neck say both)
      if (!tr && plate(gMove, q, t.name, theirs, here)) { markPlate(gMove, t.name, 'move'); continue; }
      const said = gPick.querySelector<SVGElement>('.pname');
      if (said && tr && mine3 && vkey(tr) === vkey(mine3)) said.style.display = 'none';
      gMove.append(S('text', { x: lx, y: ly, 'font-size': FS * 1.05, 'font-weight': 700, fill: theirs, 'text-anchor': 'middle',
        stroke: 'var(--map-bg)', 'stroke-width': FS * 0.22, 'paint-order': 'stroke' }, t.name));
    }
    // each voice: from its note in one chord to its note in the other, labeled in frets
    for (const mv of t.moves) {
      const [src, dst] = t.dir === 'in' ? [other, here] : [here, other];
      const a = at(src, mv.from), b = at(dst, mv.to);
      if (!a || !b) continue;
      // a gentle arc, so an arrow never runs along a lattice line through the notes between; its label outside
      const [x1, y1] = P(a), [x2, y2] = P(b), Ln = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / Ln, uy = (y2 - y1) / Ln;
      const bend = Math.min(0.22 * Ln, FS * 2.2), nx = uy, ny = -ux;                    // to the left of the direction of travel
      const cx = (x1 + x2) / 2 + nx * bend, cy = (y1 + y2) / 2 + ny * bend;
      const trim = (x: number, y: number, r: number) => { const l = Math.hypot(cx - x, cy - y); return [x + (cx - x) / l * r, y + (cy - y) / l * r]; };
      const [sx, sy] = trim(x1, y1, nr(a) * 1.2), [ex, ey] = trim(x2, y2, nr(b) * 1.3);
      gMove.append(S('path', { d: `M${sx} ${sy} Q${cx} ${cy} ${ex} ${ey}`, fill: 'none', stroke: MV, 'stroke-width': FS * 0.16, 'stroke-linecap': 'round', 'marker-end': 'url(#arr-mv)' }));
      // the label a third of the way along, nearer the source: the middle often falls on a badge or a chord's name
      // (further along where a lit chord's name is written there)
      const on = (k: number) => [(1 - k) ** 2 * x1 + 2 * k * (1 - k) * cx + k * k * x2, (1 - k) ** 2 * y1 + 2 * k * (1 - k) * cy + k * k * y2];
      const names = [here, other].filter(named).map(q => centroid(firstTri(q)!)), clear = (k: number) => { const [u, v] = on(k); return names.every(([a, b]) => Math.abs(u + nx * FS * 0.9 - a) > 0.62 || v + ny * FS * 0.9 < b - 0.3 || v + ny * FS * 0.9 > b + 0.55); };
      const [mx, my] = on([0.35, 0.45, 0.55, 0.65, 0.25].find(clear) ?? 0.35);
      if (!beginner) gMove.append(S('text', { x: mx + nx * FS * 0.9, y: my + ny * FS * 0.9 + FS * 0.3, 'font-size': FS * 0.85, 'font-weight': 700,
        fill: MV, 'text-anchor': 'middle', stroke: 'var(--map-bg)', 'stroke-width': FS * 0.22, 'paint-order': 'stroke' }, `${mv.frets > 0 ? '+' : '−'}${Math.abs(mv.frets)}`));
    }
  }

  // ---- a chord built from the selected note: its tones on the lattice, its intervals as the map draws them
  // (5ths and major 3rds solid, minor 3rds dotted), its triangles tinted, the selected note's copy as anchor
  // look: 'pick', a chord picked (typed in, or from a note's chords), drawn as a click on the map draws its pick: a
  // outline along its edges, tinted and ringed; 'move', the other end of a move in the panel, in its end's color
  function chord(c: { name: string; root: number; shape: Pt[]; notes?: string[]; dir?: 'in' | 'out' } | null, look: 'pick' | 'move' = 'pick', at: Pt[] | null = null) {
    chordAt = null; if (look === 'pick') { pickQ = null; if (c) says(c.name); }
    gPick.replaceChildren();
    if (!c && !selPlace) says();
    if (!c) { gMoveBase.replaceChildren(); gMove.replaceChildren(); gMoveRing.replaceChildren(); litMove = []; relight(); moveQ = null; if (wornSel || wornMove) { wornSel = wornMove = null; dress(); } return; }
    transition(null);
    // anchored on the selection; a chord typed in, with nothing selected, on the tonic
    const tonic = m.notes.find(n => n.root), anchor = selPoint ?? (selPlace ? tri(...selPlace)[0] : tonic ? [tonic.a, tonic.b] as Pt : null);
    if (!anchor) return;
    const [ax, ay] = P(anchor);
    const cands = m.notes.filter(n => fret([n.a, n.b]) === c.root).map(n => c.shape.map(([da, db]) => [n.a + da, n.b + db] as Pt));
    const on = (p: Pt) => has.has(id(p)), nOn = (q: Pt[]) => q.filter(on).length;
    const near = (q: Pt[]) => q.reduce((s, p) => s + Math.hypot(P(p)[0] - ax, P(p)[1] - ay), 0);
    const through = (q: Pt[]) => (q.some(p => id(p) === id(anchor)) ? 1 : 0);
    let q: Pt[] | undefined;
    if (look === 'pick' && at && at.length === c.shape.length && fret(at[0]) === c.root) q = at;   // where its move showed it
    else if (look === 'pick') {
      // picked: the copy in the key's own part of the map, not on its faded repeats: its root on the map and at
      // most one tone past its edge (drawn there as a ghost); the most tones on the map's own notes, then the one
      // through the selected note, then the nearest the key's middle
      const most = Math.max(0, ...cands.map(nOn)), nOwn = (u: Pt[]) => u.filter(p => ownNotes.has(id(p))).length;
      q = cands.filter(u => on(u[0]) && nOn(u) >= most - 1)
        .sort((u, w) => nOwn(w) - nOwn(u) || through(w) - through(u) || near(u) - near(w))[0];
    } else {
      // a move's other end: the copy with the most tones on the map; then through the selected note; then the nearest
      const nOwn = (u: Pt[]) => u.filter(p => ownNotes.has(id(p))).length;
      q = cands.sort((u, w) => nOwn(w) - nOwn(u) || nOn(w) - nOn(u) || through(w) - through(u) || near(u) - near(w))[0];
    }
    if (!q) return;
    if (look === 'move') moveQ = q;
    chordAt = centroid(q.filter(on).length ? q.filter(on) : q);
    if (look === 'pick') { pickQ = q; wornSel = { q, name: c.name }; } else wornMove = { q, name: c.name, ink: c.dir === 'in' ? 'var(--mv-from)' : 'var(--mv-to)' };
    dress();
    // a move's other end draws only what lies on the map; a picked chord draws a tone past the edge as a ghost
    const shown = (p: Pt) => on(p) || look === 'pick';
    const adj = (u: Pt, w: Pt) => { const da = w[0] - u[0], db = w[1] - u[1];
      return shown(u) && shown(w) && (Math.abs(da) + Math.abs(db) === 1 || (da === 1 && db === -1) || (da === -1 && db === 1)); };
    const third = (u: Pt, w: Pt) => !beginner && isThird(u, w);
    const pick = look === 'pick', ink = pick ? PICK : c.dir === 'in' ? FROM : MV, gBase = pick ? gPick : gMoveBase;
    const all = [q, ...twins(q)];     // every copy alike (F87, D4)
    if (pick) all.forEach(q => { pastTris(gPick, q, c.notes, c.name); body(gPick, q); });
    if (!pick) all.forEach(q => drawOther(q, ink, c.notes, c.name));     // a move's other end: as a transition draws it
    else for (const q of all) for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) if (adj(q[i], q[j])) {
      const [[x1, y1], [x2, y2]] = [P(q[i]), P(q[j])];
      // picked: every edge as the pick's outline (a triangle typed in looks just like one clicked)
      gBase.append(S('line', { x1, y1, x2, y2, stroke: ink, 'stroke-linecap': 'round',
        ...(!(on(q[i]) && on(q[j])) ? PAST
          : third(q[i], q[j]) ? { 'stroke-width': FS * 0.4, 'stroke-dasharray': `0 ${FS * 0.75}` } : { 'stroke-width': FS * 0.3 }) }));
    }
    // a tone with no lattice neighbor in the chord (a 9th, a 13th) hangs on a thin dashed line from the root
    const alone = (p: Pt, q: Pt[]) => !q.some(o => o !== p && adj(o, p));
    if (pick) for (const q of all) for (const p of q.slice(1)) if (shown(p) && on(q[0]) && alone(p, q)) {
      const [[x1, y1], [x2, y2]] = [P(q[0]), P(p)];
      gBase.append(S('line', { x1, y1, x2, y2, stroke: ink, 'stroke-width': FS * 0.12, 'stroke-dasharray': `${FS * 0.4} ${FS * 0.3}` }));
    }
    // its notes ringed (picked: only a note no edge reaches, as a picked note is ringed)
    if (pick) all.forEach(q => pastNotes(gPick, q, ink, c.notes, c.name));
    // its name: inside its first triangle, under the map's own chord name; a chord with no triangle (sus,
    // diminished) at its middle, moved below any note circle it would sit on
    const mean = (ps: Pt[]) => ps.map(P).reduce(([x, y], [u, v]) => [x + u / ps.length, y + v / ps.length], [0, 0]);
    for (const q of all) {
      let tr: Pt[] | null = null;
      for (let i = 0; i < q.length && !tr; i++) for (let j = i + 1; j < q.length && !tr; j++) for (let k = j + 1; k < q.length && !tr; k++)
        if (adj(q[i], q[j]) && adj(q[j], q[k]) && adj(q[i], q[k])) tr = [q[i], q[j], q[k]];
      let [lx, ly] = mean(tr ?? q);
      if (tr) ly += FS * (L.torus ? 2.05 : 1.05);
      else if (m.notes.some(n => Math.hypot(P([n.a, n.b])[0] - lx, P([n.a, n.b])[1] - ly) < NR * 1.3)) ly += NR * 1.75;
      // (a plain triad picked on its own triangle needs no name: the map's is there)
      const ownTri = pick && q.length === 3 && !!tr && m.triangles.some(t => vkey(tri(...t.place)) === vkey(q) && t.names.some(n => n === c.name));
      const label = c.name + (L.torus && L.tell?.(c.name)?.num ? ` (${L.tell(c.name)!.num})` : '');
      if (!tr && plate(pick ? gPick : gMove, q, label, ink)) { markPlate(pick ? gPick : gMove, c.name, pick ? 'sel' : 'move'); continue; }
      if (!ownTri && !named(q) && !bluesNames(q, c.name)) (pick ? gPick : gMove).append(S('text', { x: lx, y: ly + FS * 0.35, 'font-size': FS * (L.torus ? 1.2 : 0.95), 'font-weight': 700, fill: ink, 'text-anchor': 'middle', class: 'pname',
        stroke: 'var(--map-bg)', 'stroke-width': FS * 0.3, 'paint-order': 'stroke' }, label));
    }
    // its notes and any triangle among them come forward under the scale boundary
    // (a picked chord lights as a selection, so a move shown from it lights its other end beside it)
    const lit = all.flatMap(q => [...q.map(id), ...q.flatMap((a, i) => q.slice(i + 1).flatMap((b, j) => q.slice(i + j + 2).map(c3 => vkey([a, b, c3]))))]);
    if (pick) litSel = lit; else litMove = lit;
    relight();
  }

  // ---- the blues view
  const PENT = '#2563eb', MAJ = '#db2777';
  /** a pentatonic's look, one in both views: blue the minor, pink the major */
  const runBand = (run: Pt[], major: boolean) => S('polyline', { points: run.map(p => P(p).join(',')).join(' '), fill: 'none',
    stroke: major ? MAJ : PENT, 'stroke-opacity': major ? 0.16 : 0.2, 'stroke-width': FS * 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  function scale(s: { five: number[]; major: boolean; raised: number | null }) {
    gBluesBase.replaceChildren(); gBlues.replaceChildren(); gBluesRing.replaceChildren();
    const region = new Map(m.keyPlaces.flatMap(p => tri(...p)).map(p => [id(p), p] as [string, Pt])), five = [...region.values()].filter(p => s.five.includes(fret(p)));
    // (bands along its runs of fifths on the flat map; on the circle its rings alone)
    if (!geo) for (const b of new Set(five.map(p => p[1]))) { const row = five.filter(p => p[1] === b).sort((u, w) => u[0] - w[0]);
      let run: Pt[] = []; for (const p of [...row, null]) { if (p && (!run.length || p[0] === run[run.length - 1][0] + 1)) { run.push(p); continue; } if (run.length > 1) gBluesBase.append(runBand(run, s.major)); run = p ? [p] : []; } }
    for (const p of five) gBluesRing.append(ring(p, s.major ? 2 : 1, s.major ? MAJ : PENT, 0.11, 'five'));
    if (s.raised !== null) for (const t of m.triangles.filter(t => ownV.includes(t.place.join()))) for (const p of tri(...t.place)) if (fret(p) === s.raised) gBluesRing.append(ring(p, 0, 'var(--accent)', 0.13, 'raised'));
    asked = new Set(five.map(id)); relight();
  }
  function blues(b: BluesOverlay | null): [number, number, number, number] | null {
    gBluesBase.replaceChildren(); gBlues.replaceChildren(); gBluesRing.replaceChildren();
    asked = new Set([...(b?.pentatonic ?? []), ...(b?.major ?? [])].flat().map(id));
    if (!b) return null;
    // everything but the blues steps back: the lattice, the other chords, and the notes the blues does not use
    const focus = new Set([...b.chords.flatMap(c => { const [a, bb] = c.root; return [c.root, [a, bb + 1], [a + 1, bb], [a + 2, bb - 1]] as Pt[]; }),
      ...(b.pentatonic ?? []).flat(), ...(b.major ?? []).flat()].map(id));
    gTris.setAttribute('opacity', '0.4'); gEdges.setAttribute('opacity', '0.4');
    gNotes.querySelectorAll<SVGGElement>('g[data-n]').forEach(g => { if (!focus.has(g.dataset.n!)) g.setAttribute('opacity', '0.3'); });
    // each chord: its ▲ (harmonics 4 : 5 : 6) and the ♭7 as the dotted minor 3rd out of the 5th, the walk of thirds
    // root ↗ 3rd ↘ 5th ↘ ♭7 (5-limit: the ♭7 is reached as 9/5 here). The 7th harmonic itself has no lattice point.
    const sevens: Pt[] = [];
    for (const c of b.chords) {
      const [a, bb] = c.root, q: Pt[] = [c.root, [a, bb + 1], [a + 1, bb]], sev: Pt = [a + 2, bb - 1];
      // (outlined thin, as the Key view outlines its chords: the thick outline is the user's selection alone. Filled in
      // the Key view's major color, F73: each is a major triad with its ♭7 added, and the map's colors mean one thing
      // in both views; all three at full strength, and with a bar picked the other two lighter, F17, F73)
      const w = FS * 0.12, cp = q.map(P);
      const cx = (cp[0][0] + cp[1][0] + cp[2][0]) / 3, cy = (cp[0][1] + cp[1][1] + cp[2][1]) / 3;
      // (on a solid base of the map's ground: the map under it, its own name for the triangle, never shows through)
      gBluesBase.append(S('polygon', { points: pts(q), fill: 'var(--map-bg)' }));
      gBluesBase.append(S('polygon', { class: 'bchord', 'data-chord': `${vkey(q)} ${c.name}`, points: pts(q), fill: MAJOR_FILL, 'fill-opacity': c.current || !b.chords.some(x => x.current) ? 1 : 0.45, stroke: 'var(--mute)', 'stroke-width': w, 'stroke-linejoin': 'round' }));
      if (has.has(id(sev))) gBluesBase.append(S('line', { x1: cp[2][0], y1: cp[2][1], x2: P(sev)[0], y2: P(sev)[1], stroke: 'var(--mute)',
        'stroke-width': beginner ? w * 1.5 : w * 2.4, 'stroke-linecap': 'round', 'stroke-dasharray': beginner ? 'none' : `0 ${FS * 0.75}` }));
      if (has.has(id(sev))) sevens.push(sev);
      gBluesBase.append(S('text', { 'data-name': `${vkey(q)} ${c.name}`, x: cx, y: cy + FS * 0.28, 'font-size': FS * 1.5, 'font-weight': 700, fill: 'var(--map-ink)', 'text-anchor': 'middle' }, c.name),   // (as the map's own names are: nameLines)
        S('text', { x: cx, y: cy + FS * 1.3, 'font-size': FS * 1.02, 'font-weight': 600, fill: 'var(--map-ink)', 'text-anchor': 'middle' }, `(${c.numeral})`));
    }
    // the ♭7s: a ring as fine as the chord outlines, and a tag
    for (const p of sevens) {
      const [x, y] = P(p);
      gBlues.append(S('circle', { class: 'bsev', 'data-at': id(p), cx: x, cy: y, r: NR * 1.02, fill: 'none', stroke: 'var(--mute)', 'stroke-width': FS * 0.12 }),
        S('text', { 'data-at': id(p), x: x - NR * 1.05, y: y + NR * 1.25, 'font-size': FS * 0.75, 'font-weight': 700, fill: 'var(--map-ink)', 'text-anchor': 'middle',
          stroke: 'var(--map-bg)', 'stroke-width': FS * 0.18, 'paint-order': 'stroke' }, '♭7'));
    }
    // the pentatonic: a broad blue band along each run of fifths, over the chords' fills
    if (b.pentatonic) for (const run of b.pentatonic) gBluesBase.append(runBand(run, false));
    // the pentatonic's notes: a blue ring on each, over the note circle
    if (b.pentatonic) for (const p of new Set(b.pentatonic.flat().map(id))) gBluesRing.append(ring(p.split(',').map(Number) as Pt, 1, PENT, 0.11));
    // the major pentatonic: the same, in pink, its ring just outside the blue one (A and E are in both)
    if (b.major) for (const run of b.major) gBluesBase.append(runBand(run, true));
    if (b.major) for (const p of new Set(b.major.flat().map(id))) gBluesRing.append(ring(p.split(',').map(Number) as Pt, 2, MAJ, 0.11));
    // the lead: a badge on each pentatonic note, its harmonic number over the current chord (green) or X (orange)
    if (b.lead) for (const n of b.lead) {
      const [x, y] = P(n.pt), bx = x + NR * 0.8, by = y - NR * 0.8, col = n.mark === 'fit' ? '#15803d' : n.mark === 'blue' ? '#1d4ed8' : '#c2410c';
      gBlues.append(S('circle', { cx: bx, cy: by, r: NR * 0.4, fill: col, stroke: 'var(--map-bg)', 'stroke-width': NR * 0.06 }),
        S('text', { x: bx, y: by + NR * 0.15, 'font-size': NR * (n.label === '~' ? 0.62 : 0.46), 'font-weight': 700, fill: '#fff', 'text-anchor': 'middle' }, n.label));
    }
    // the region to fit (F16): the chords, their ♭7s and every note of both pentatonics (shown or not, so a toggle does
    // not move the map), each note whole with its rings and badge
    const fitPts = b.fit.map(P), pad = NR * 1.9;
    const xs = fitPts.map(p => p[0]), ys = fitPts.map(p => p[1]), x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    return [x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0];
  }

  // on the way to the circle (F23, F268): what lies on the map goes along, whatever is drawn meanwhile too. The + beside a chord's
  // name stays by the name, which goes with its triangle; the diminished chord's name with the end of its band
  const carry = bender((g, to) => {
    const c = g.getAttribute('class') ?? '';
    if (/\bdimlab\b/.test(c)) return { at: P(ch[2]), to: to.P(ch[2]), k: 1 };
    // (P, L, R in the middle of their edge, which is drawn straight)
    if (/\bbadge\b/.test(c) && selPlace) { const q = tri(...selPlace), e = g.querySelector('circle')!, x = Number(e.getAttribute('cx')), y = Number(e.getAttribute('cy')), mid = (u: Pt, w: Pt): Pt => [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2];
      for (const [u, w] of [[q[0], q[1]], [q[1], q[2]], [q[2], q[0]]]) { const m = mid(P(u), P(w)); if (Math.hypot(m[0] - x, m[1] - y) < 0.01) return { at: m, to: mid(to.P(u), to.P(w)), k: 1 }; } }
    if (!/\baddb\b/.test(c)) return null;
    const w = /\bmove\b/.test(c) ? wornMove : wornSel, q = w && firstTri(w.q); if (q) return { at: centroidPt(q.map(P)), to: centroidPt(q.map(to.P)), k: to.triScale(q) };
    const plate = (/\bmove\b/.test(c) ? gMove : gPick).querySelector('.plate rect'); if (!plate) return null;
    const [x, y, pw, h] = ['x', 'y', 'width', 'height'].map(k => Number(plate.getAttribute(k))), at: Pt = [x + pw / 2, y + h / 2]; return { at, to: to.P(placeOf(...at)), k: 1 };
  });
  function follow() {
    if (!bent) return;
    // (a name put on a chord on the way goes in with the chord's own)
    triEls.forEach((t, i) => { for (const e of [...t.g.children]) if (inside && e !== inside[i] && e.tagName !== 'polygon' && e.tagName !== 'title') inside[i].append(e); });
    holes(); carry([gKey, gTt, gDim, gBluesBase, gSel, gPick, gMoveBase, gBackNotes, gMoveRing, gBluesRing, gMove, gBadge, gTag, gBlues], bent);
  }
  let inside: SVGElement[] | null = null;      // each triangle's name and star, moved and sized as one
  function bend(to: RingGeo) {
    if (!geo) return;
    inside ??= triEls.map(t => { const w = S('g'), ks = [...t.g.children].filter(e => e.tagName !== 'polygon' && e.tagName !== 'title'); if (ks.length) ks[0].before(w); else t.g.append(w); w.append(...ks); return w; });
    triEls.forEach((t, i) => { const q = tri(...t.place), at = q.map(to.P), was = q.map(P), mid = (c: number[][], k: 0 | 1) => (c[0][k] + c[1][k] + c[2][k]) / 3, points = at.map(p => p.join(',')).join(' ');
      for (const e of t.g.children) if (e.tagName === 'polygon') e.setAttribute('points', points);
      inside![i].setAttribute('transform', `translate(${mid(at, 0)} ${mid(at, 1)}) scale(${to.triScale(q) / geo.triScale(q)}) translate(${-mid(was, 0)} ${-mid(was, 1)})`); });
    for (const e of edgeEls) { const [x1, y1] = to.P(e.p), [x2, y2] = to.P(e.q); e.g.setAttribute('x1', String(x1)); e.g.setAttribute('y1', String(y1)); e.g.setAttribute('x2', String(x2)); e.g.setAttribute('y2', String(y2)); }
    for (const n of noteEls) { const p: Pt = [n.a, n.b], [x, y] = P(p), [u, v] = to.P(p); if (n.root) homeTo([u, v], to.noteScale(p)); n.g.setAttribute('transform', `translate(${u} ${v}) scale(${to.noteScale(p)}) translate(${-x} ${-y})`); }
    bent = to; follow();
  }

  const focus = (): [number, number] | null => chordAt ?? (selPlace ? centroid(tri(...selPlace)) : selPoint ? P(selPoint) as [number, number] : null);
  // a link asked for by a click that redrew the map: drawn once whoever redrew it has selected the original
  if (nextLink) { const l = nextLink; nextLink = null; requestAnimationFrame(() => { if (gLink.isConnected) drawLink(...l); }); }
  // the key's region: its six chords (they hold all seven notes; the diminished chord's chain runs a row lower, and
  // fitting it too shrank the names below readable: F16, LAYOUT-1), each note whole, and the diminished chord's
  // name beside its band (shown with Scale boundary: a toggle must not put it off-screen)
  // (the label's room counted as its longer, major-key form, "B° (vii°)" beside "B° (ii°)": a key and its relative
  // minor keep one box, so ⤢ shows them alike: F27)
  const [dx, dy] = dimAt(cp), keepW = Math.max(dimW, dimLines.length ? [...String(dimLines[0][0]).replace('(ii°)', '(vii°)')].length * FS * 0.6 : 0);
  const kp = [...m.keyPlaces.flatMap(p => tri(...p)).map(P),
    [dx + keepW, dy] as [number, number]], pad = NR * 1.04;   // (each of the scale’s notes whole: F16; no more, so the names stay readable, LAYOUT-1)
  const kx = kp.map(p => p[0]), ky = kp.map(p => p[1]), x0 = Math.min(...kx) - pad, y0 = Math.min(...ky) - pad;
  const keyBox: [number, number, number, number] = kp.length ? [x0, y0, Math.max(...kx) + pad - x0, Math.max(...ky) + pad - y0] : box;
  // (a slide to a new key, F34: the halo spans the old key's window too, so the view never crosses empty page)
  const halo = (cover: Pt[] | null) => { if (!geo) drawHalo(cover ?? []); };
  const layers = () => ({ root, defs: svg.querySelector('defs')!, halo: gHalo, content: [...root.children].filter(g => g !== gHalo) as SVGGElement[] });
  return { box, keyBox, select: tagged(select), transition: tagged(transition), selectNote: tagged(selectNote), chord: tagged(chord), retag, blues, scale: along(scale), bend, focus, halo, layers, pickAt: () => pickQ, holds: t => !!pickQ && tri(...t.place).every(p => pickQ!.some(q => id(q) === id(p))), moveAt: () => moveQ, moveBoxes: () => [gSel, gPick, gMoveRing, gMove].flatMap(l => [...l.querySelectorAll<SVGGraphicsElement>('circle, path, text')].filter(e => e.getClientRects().length).map(e => e.getBBox())) };
}
