// Tonnetz (named Harmonica until 2026-12-13; the settings kept in the browser keep that name, so they survive): the key's neighborhood map. The map, the numbers and the color code are the book's
// (src/core, locked); everything here is the shell around them. The map starts bare: each mark the
// book draws on top of the lattice is a layer you show or hide, and the legend lists only what is shown.
import { keySevenths, ownSevenths, ownTriads } from '../models/keyChords';
import type { Action } from './analytics';
import { feedbackUrl, REPO } from './feedback';
import { showPrivacy, whatsNew } from './version';
import { popup } from './popup';
import { openMenu, type Item } from './ctxMenu';
import type { At } from './menu';
import { hearChange, hearsBy } from './hear';
import { playShape } from './play';
import { keys, withCmd } from './keys';
import { pitches } from '../models/pitch';
import { readGrip, usualGrip } from '../models/instrument';
import { distances, NAMES, fret, mod, name, names, tri, xy, type Pt, type Row } from '../core/cd';
import { DEFAULT_ENCODING, cmapAt, levelText, levelsShown, type Encoding } from '../core/colour';
import type { MapModel, MapTriangle } from '../core/map';
import { homeCalled, homeRoot, homeUp, mapRoot, otherName, tonicName, type Home, MODE, MODE_NAMES, isMode, modeStep, type ModeName, keyPcs, keyNotes, MAJOR_PENTA, type Key } from '../models/scales';
import { homeMap, noteTitle, shownNames, shownTriad } from './homeMap';
import { keyDegree, calledIn, nameIn } from '../models/naming';
import { jobIn, keySpelling, outsideWord, triadQ } from './chordRead';
import { PALETTE } from '../core/palette';
import { info, infoOpen, setInfoContext } from './info';
import { capo, capoSays, stepsOf, tunedTo } from './capo';
import { soundPicker, playedLater, soonPlayed } from './guitars';
import { mapHelp, neckHelp, setGuideLevel } from './guide';
import { bookIcon, closedBookIcon, open as openKB, preloadBook, setBook, setPanelBox, setWidget } from './kbLink';
import { chordFill, FN_FILL, FN_WORD, inkOver, MAJOR_FILL, MINOR_FILL, Pflat, SCALE_INK, renderMap, type Layers, type MapHandle, type MapLayers, type TransitionView } from './mapView';
import { SHOWN, type Preview } from './panel';
import { fromBass, lookOf, moveBetween, readNotes, toggleNote } from './chordBuild';
import { makeComposer, type Offer } from './composer';
import { onSpace } from './spaceKey';
import type { GripHost } from './gripEdit';
import { buildIcon, drawn, playIcon } from './progRow';
import { renderKeyPanel, type KeyEvents } from './keyPanel';
import { LEVELS, renderChordPanel, type ChordCtx, type ChordEvents, type Level } from './chordPanel';
import { lineCard } from './lineDiagram';
import { renderWay, wayLine } from './wayPanel';
import { purePitch } from './notes';
import { onBox } from './neck';
import { latticeShape, NOTATION_TIP, readChord, type TypedChord } from '../models/chordText';
import { scaleTip } from './scaleTip';
import { askOther, askShape, neckAsks, bluesScale, modeScale, placeNeckLegend, putBeside, renderDock, shapeDrawn, type NeckMarks } from './neckDock';
import type { Quality } from '../models/numerals';
import type { BluesPreview } from './bluesPanel';
import { bluesNumeral, bluesTriadNames, chordInBlues, inThree } from '../models/bluesContext';
import { INTERVALS, spellUp, intervalNote, pcOf, pretty } from '../models/note';
import { TD_IS, moves, moveTip, qualityName, triadAt, triadName, spelledAs, type Move, type Triad } from './theory';
import { blues, bluesRoot, fitOver, markOver } from '../models/blues';
import { panZoom, slideMs, type Limit } from './panzoom';
import { fadeOver } from './fadeOver';
import { around, aroundNote, aroundRun, homeNear, keyWindow, rowAt, seam, seamRows, torusModel, turnOf, type Window as TorusWindow } from './torus';
import { bentGeometry, flatBox, mapBox, ringBox, ringGeometry, ringHalf, ringModel, ringTurnDeg, tonicK, turnedRings, wayBox, type RingGeo } from './rings';
import { H, S, closeButton, homeStar } from './svg';
import './style.css';
import { tellLateParts } from './lateParts';


type KeyHome = [number, '' | 'm'];
/** the Blues view's region to fit: its chords and leads (F16) */
let bluesFit: [number, number, number, number] | null = null;

// ---------------------------------------------------------------- state (remembered per browser)
const STORE = 'harmonica-settings-v2';
const BARE: Layers = { scale: false, color: 'off' };
/** the neck folded to leave the map room (giveWay), not by the user: so it is kept as open */
let gaveWay = false, neckKept = false;
/** the neck, asked for: it stays, whatever room there is */
const openNeck = () => { settings.dockOpen = true; gaveWay = false; neckKept = true; };
const settings = { layers: { ...BARE, color: 'mm' } as Layers, mode: 'key' as 'key' | 'blues', penta: false, major: false, lead: false, dockOpen: true, circle: false,
  /** the Composer, over the neck, open (each folds by itself) */
  composerOpen: false,
  /** the dock's height, as dragged (null: as tall as a neck the dock's full width needs) */
  dockH: null as number | null,
  /** the Composer's rows, in px, as dragged; null: the usual (F194) */
  compH: null as number | null,
  /** the right panel's width, as dragged (null: its usual width) */
  panelW: null as number | null,
  /** the right panel as the user left it (F220): 'auto' until they have opened or folded it themselves */
  panel: 'auto' as 'auto' | 'open' | 'shut',
  /** the move's card folded to its head (F101) */
  moveFolded: false,
  /** the blues' key, A unless changed: the most played blues key on guitar */
  bluesRoot: 9,
  /** the Key view's home, kept while the Blues view has its own */
  keyAt: '',
  /** the learner's level: how much the chord panel says (the rest of the app follows later; ROADMAP.md) */
  level: 'intermediate' as Level,
  /** Beginner's own color choice (function, or major / minor): the other levels keep theirs in layers.color */
  colorB: 'fn' as 'fn' | 'mm',
  /** the distance the Distances color code paints by (F79): TD₁₂ unless VL was picked from its menu */
  distColor: 'td' as 'td' | 'vl' };
/** the app has been used in this browser (asked before anything is kept) */
const usedBefore = (() => { try { return localStorage.getItem(STORE) !== null; } catch { return false; } })();
try {
  const s = JSON.parse(localStorage.getItem(STORE) || '{}');
  Object.assign(settings.layers, s.layers || {});
  if (s.mode === 'blues') settings.mode = 'blues';
  settings.penta = !!s.penta; settings.major = !!s.major;
  if (Number.isInteger(s.bluesRoot) && s.bluesRoot >= 0 && s.bluesRoot < 12) settings.bluesRoot = s.bluesRoot; settings.lead = !!s.lead;
  settings.circle = !!s.circle;
  if (LEVELS.includes(s.level)) settings.level = s.level;
  if (s.colorB === 'mm' || s.colorB === 'fn') settings.colorB = s.colorB;
  if (s.distColor === 'vl' || s.distColor === 'td') settings.distColor = s.distColor;
  else if (settings.layers.color === 'vl') settings.distColor = 'vl';
  if (typeof s.dockOpen === 'boolean') settings.dockOpen = s.dockOpen;
  settings.composerOpen = s.composerOpen === true;
  if (typeof s.keyAt === 'string') settings.keyAt = s.keyAt;
  if (typeof s.dockH === 'number') settings.dockH = s.dockH;
  if (typeof s.compH === 'number') settings.compH = s.compH;
  if (typeof s.panelW === 'number') settings.panelW = s.panelW;
  if (s.panel === 'open' || s.panel === 'shut') settings.panel = s.panel;
  settings.moveFolded = s.moveFolded === true;
  if (s.layers?.colour) settings.layers.color = s.layers.colour;      // saved before the switch to US spelling
  if (settings.layers.color === 'off') settings.layers.color = 'mm';   // "none" became major / minor
  delete (settings.layers as unknown as Partial<Record<string, unknown>>).colour;
} catch { /* no storage */ }
{ // a link can open a view: ?view=key|blues
  const v = new URLSearchParams(location.search).get('view');
  if (v === 'key' || v === 'blues') settings.mode = v;
  // (an address with a home and no view is the Key view's, whatever view was last open here)
  else if (/^#\d+m?(-|$)/.test(location.hash)) settings.mode = 'key';
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ ...settings, dockOpen: settings.dockOpen || gaveWay })); } catch { /* no storage */ } };
/** the book's color code (Parula, TD on [0, 12] or VL), keyed by the color layer */
const enc = (): Encoding => ({ ...DEFAULT_ENCODING, colour_by: layersNow().color === 'vl' ? 'vl' : 'td' });
/** the layers as drawn at this level: Beginner has no VL or TD, and its own color (function by default); a
 *  level hides controls without changing what the others are set to */
function layersNow(): Layers {
  const L = settings.layers, b = settings.level === 'beginner';
  return { ...L, color: b ? settings.colorB : L.color, level: settings.level,
    oneName: ns => calledIn(ns[0], keyOf()), tell: tellChord, over: overMap,
    // a minor home's chords in the one count, ♭III ♭VI ♭VII (decision 26)
    ...(home[1] ? { numeralAs: bluesNumeral } : {}),
    home: [...home] as Home,
    // the key's diminished chord has no triangle: its label opens it, as typing its name does
    add: n => { const c = readName(n); if (c) takeChords([c]); },
    menu: mapMenu,
    pickDim: click => { const name = `${model.tritone.ends[0]}°`; if (click && toHeld(click, readName(name))) return; if (click && !building && typed?.name === readName(name)?.name) { if (click.detail < 2) select(null); return; }
      chordIn.value = name; pinAt = null; readTyped(); } };
}

// One home for the whole screen (ARCH D6): the key picked, and its own major or minor, or one of its modes, as home. The
// address holds both: #0 C major, #9m A minor, #0-mixolydian G Mixolydian, the notes of C major; #6 F♯ major, #6b the same as G♭ major (F371). `home` is what every
// view counts from; a mode is home in the Key view from Intermediate, and waits while the level or the view has none.
interface Place { key: KeyHome; mode?: ModeName }
const placeOf = (t: string): Place | null => { const m = t.match(/^#?(\d{1,2})(b?)(m?)(?:-([a-z]+))?$/); if (!m || +m[1] > 11) return null; const k = m[3] as '' | 'm', o = m[2] ? otherName(+m[1], k) : null; return { key: [o ?? +m[1], k], ...(m[4] && isMode(m[4]) ? { mode: m[4] } : {}) }; };
const placeId = (p: Place) => `${mod(p.key[0], 12)}${p.key[0] < 0 ? 'b' : ''}${p.key[1]}` + (p.mode ? `-${p.mode}` : '');
const homeAt = (p: Place): Home => p.mode && settings.mode === 'key' && settings.level !== 'beginner'
  ? [homeUp(mapRoot(...p.key), modeStep(p.mode)), MODE[p.mode].kind, p.mode] : [...p.key];
const parseHash = (): Place | null => placeOf(location.hash);
let place: Place = parseHash() ?? { key: [0, ''] }, home: Home = homeAt(place);
let model!: MapModel, handle: MapHandle;   // set by draw(), which runs before any use
let selected: MapTriangle | null = null;          // the chord clicked on the map
let selNote: Pt | null = null;                    // or the note clicked on it
let typed: TypedChord | null = null;              // or the chord typed in the toolbar
/** a move on show, for the neck: the selection's chord and the other one, which comes first, which is on the neck */
let neckPair: { sel: TypedChord; other: TypedChord; srcFirst: boolean; on: 'sel' | 'other'; own: boolean; arrow: boolean } | null = null;
let bluesChord: number | null = null, bluesBarIdx: number | null = null;   // the blues view: I7 / IV7 / V7 picked out, and the bar clicked
/** The chord at hand (ARCH D8): one of these, or nothing. It is set here and nowhere else, all of it at once, so no two of them can stand
 *  together; the map, the neck, the panel, the Chord box, the address and the mark in the song are drawn from it */
type Pick = { tri: MapTriangle } | { typed: TypedChord } | { note: Pt } | { /** one of the blues' three */ three: number; bar: number | null } | null;
function hold(p: Pick) {
  selected = p && 'tri' in p ? p.tri : null; typed = p && 'typed' in p ? p.typed : null; selNote = p && 'note' in p ? p.note : null;
  [bluesChord, bluesBarIdx] = p && 'three' in p ? [p.three, p.bar] : [null, null];
}
/** the same triangle on the map as it is drawn now; none there, nothing is at hand */
const reseat = (on: (t: MapTriangle) => MapTriangle | undefined) => { if (selected) { const t = on(selected); hold(t ? { tri: t } : null); } };

// ---------------------------------------------------------------- layout
const app = document.getElementById('app')!;
const rootBtns = H('div', { class: 'roots', role: 'group', 'aria-label': 'Key of the blues' });
/** the Key view's picker: each major key above its relative minor, one column per map, in fifths from C */
const keyGrid = H('div', { class: 'keygrid', role: 'group', 'aria-label': 'Key' });
const layerBar = H('div', { class: 'layers', role: 'group', 'aria-label': 'Layers' });
const bluesBar = H('div', { class: 'layers', role: 'group', 'aria-label': 'Blues' });
const modeSeg = H('div', { class: 'tabs', role: 'tablist', 'aria-label': 'View' });
const svg = S('svg', { class: 'map', role: 'img' });
const lineSlot = H('div', { class: 'line-slot' });
// the zoom buttons' icons, drawn in the text's color (the rules for small controls: no text glyphs): plus, minus, and
// Fit as four corners framing the view
const zoomIcon = (d: string) => { const g = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  g.append(S('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
/** the zoom's magnifier, its handle to the lower right */
const LENS = 'M7 1.8a5.2 5.2 0 1 0 0 10.4a5.2 5.2 0 1 0 0-10.4M10.8 10.8L14.4 14.4';
const zoomBar = H('div', { class: 'zoom' },
  H('button', { class: 'btn icon', type: 'button', 'data-z': '1.4', 'aria-label': 'Zoom in', title: `Zoom in (or ${keys('cmd')} + scroll, or pinch; scroll to move)` }, zoomIcon(LENS + 'M7 4.8v4.4M4.8 7h4.4')),
  H('button', { class: 'btn icon', type: 'button', 'data-z': '0.714', 'aria-label': 'Zoom out', title: 'Zoom out' }, zoomIcon(LENS + 'M4.8 7h4.4')),
  H('button', { class: 'btn icon', type: 'button', 'data-z': '0', 'aria-label': 'Center the view', title: 'Center the view on the key, or on what is picked or shown' }, zoomIcon('M2.5 5.5V2.5H5.5M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3M8 6.2v3.6M6.2 8h3.6')),
  H('button', { class: 'btn icon', type: 'button', 'data-z': 'all', 'aria-label': 'The whole map', title: 'The whole map, every chord once, with the same in its middle; on the circle of 5ths, the whole circle' }, zoomIcon('M4.6 3.5H15l-3.6 9H1zM8 6.7v2.6M6.7 8h2.6')));
// back and forward through the chords picked (the trail: see remember())
const navIcon = (back: boolean) => {
  const g = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  g.append(S('path', { d: back ? 'M14 8H2.5M7 3.2 L2.2 8 L7 12.8' : 'M2 8H13.5M9 3.2 L13.8 8 L9 12.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return g;
};
const backBtn = H('button', { type: 'button', class: 'btn icon', 'aria-label': 'Back' }, navIcon(true));
const fwdBtn = H('button', { type: 'button', class: 'btn icon', 'aria-label': 'Forward' }, navIcon(false));
backBtn.addEventListener('click', () => goStop(stopAt - 1));
fwdBtn.addEventListener('click', () => goStop(stopAt + 1));
// (a clock between the two: they step through what was picked before; a chevron alone folds or opens, F127)
const clock = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
clock.append(S('path', { d: 'M8 1.8a6.2 6.2 0 1 0 0 12.4a6.2 6.2 0 1 0 0-12.4M8 4.6V8l2.4 1.6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
const navBar = H('div', { class: 'mapnav', role: 'group', 'aria-label': 'Back and forward through the chords picked' }, backBtn, H('span', { class: 'clock' }, clock), fwdBtn);
const legend = H('div', { class: 'legend' });
// at the map's left: the legend; by the map's top-left corner, its help (articles, and a tip)
const guideCard = mapHelp();
// the legend: a button (a key's marks in a column) that opens its card as the help mark does (F66): closed at first,
// closed by the button, a click outside or Esc
const legendIcon = () => {
  const g = S('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true' });
  g.append(S('path', { d: 'M3.2 6.2 L5.2 2.8 L7.2 6.2 Z M3.2 9.2 L7.2 9.2 L5.2 12.6 Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    S('path', { d: 'M3.2 16 H7.2 M10 4.8 H17 M10 10.4 H17 M10 16 H17', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
  return g;
};
// (its card titled as the help mark's is, F71: the two cards over the map alike)
const legendTitle = () => H('p', { class: 'gd-title' }, (() => { const g = legendIcon(); g.setAttribute('width', '16'); g.setAttribute('height', '16'); return g; })(), 'Legend');
const legendBtn = H('button', { type: 'button', class: 'lg-btn', 'aria-label': 'Legend' }, legendIcon());
const mapSide = H('div', { class: 'mapside' }, legendBtn, legend);
let legendOpen = false;
const syncLegend = () => {
  legend.hidden = !legendOpen; mapSide.classList.toggle('folded', !legendOpen);
  legendBtn.setAttribute('aria-expanded', String(legendOpen)); legendBtn.title = legendOpen ? 'Hide the legend' : 'The legend';
  requestAnimationFrame(() => { placeHelp(); if (legendOpen) fitLegend(); });   // (placed again: its width changed)
};
new MutationObserver(() => requestAnimationFrame(fitLegend)).observe(legend, { childList: true, subtree: true });   // (new lines: its room again)
legendBtn.addEventListener('click', () => { legendOpen = !legendOpen; syncLegend(); });
popup({ el: () => mapSide, open: () => legendOpen, close: () => { legendOpen = false; syncLegend(); }, back: () => legendBtn });
syncLegend();
// what is picked (a chord, a note), and the home key's own view: two panes of one panel, one on show (F118)
const pickPane = H('div', { class: 'pane pane-pick' }), homePane = H('div', { class: 'pane pane-home', hidden: '' });
const panel = H('aside', { class: 'panel', 'aria-live': 'polite' }, pickPane, homePane);
// the Key and Blues basics: articles in the knowledge base, drawn live for the home on screen
setWidget('keyBasics', el => { const of = [el, tonicName(mapRoot(...home), ''), { name: tonicName(...home), minor: home[1] === 'm' }] as const; void import('./keyBasics').then(m => m.renderKeyBasics(...of)); });
setWidget('bluesBasics', el => { const of = { root: bluesHome(), chord: bluesChord }; void import('./bluesPanel').then(m => m.renderBluesBasics(el, of)); });
// the intervals at a glance: the book's own table (Chapter 5, F37), the same component in the lookup

// ---------------------------------------------------------------- the dock
// under the map, one on the other, each folding by itself: the Composer (the user's own progression in time) and the neck
// (the scale or the chord on display, in the key's boxes). Each folds where it stands, to its title row (F239)
const scaleBox = H('section', { class: 'dock-pane' });
const chevronV = (up: boolean) => {
  const s = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  s.append(S('path', { d: up ? 'M3 10 L8 5 L13 10' : 'M3 6 L8 11 L13 6', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};
/** a chevron across: right (›) folds the panel away to the right, left (‹) opens it */
const chevronH = (open: boolean) => {
  const s = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
  s.append(S('path', { d: open ? 'M6 3 L11 8 L6 13' : 'M10 3 L5 8 L10 13', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};
const foldName = (name: string, id: string, go: () => void) => { const chev = H('span', { class: 'fb-chev' }), num = H('span', { class: 'dcount' }), b = H('button', { type: 'button', class: 'dock-name', 'data-dock': id }, chev, name, ...(id === 'composer' ? [num] : []));
  b.addEventListener('click', go); return { b, num, set: (open: boolean) => { chev.replaceChildren(chevronV(!open)); b.setAttribute('aria-expanded', String(open)); b.title = `${open ? 'Fold' : 'Open'} ${name === 'Composer' ? 'the Composer' : 'the neck'}`; } }; };
/** on a short window the Composer and the neck together leave the map a strip: as the Composer opens, the neck folds to its bar (LAYOUT-8: the
 *  dock gives way before the map, F383), and comes back as the Composer closes. Opened by hand since, or for a pair or the demo, it stays */
const neckName = foldName('On guitar', 'neck', () => { settings.dockOpen = !settings.dockOpen; gaveWay = false; neckKept = settings.dockOpen; save(); draw(); composer.draw(); });
const MAP_LEAST = 130;   // px of map in sight above the dock (a song just opened, with its note, leaves 25 at 1366 × 650 and 110 at 1280 × 690; 160 at 1440 × 790)
function giveWay() {
  if (!wide.matches || !settings.composerOpen || !settings.dockOpen || neckKept || !dock.offsetHeight) return;
  if (dock.getBoundingClientRect().top - svg.getBoundingClientRect().top >= MAP_LEAST) return;
  settings.dockOpen = false; gaveWay = true; draw(); composer.draw();
}
const compName = foldName('Composer', 'composer', () => openComposer(!settings.composerOpen));
// (what is played on stands with the guitar's name, F222: it is for the Composer and the panel's progressions as well)
/** the capo (F314): on the guitar, beside what it sounds like; says where it is and what the home on show sounds in over it */
const capoB = H('button', { type: 'button', class: 'capo-b', 'aria-haspopup': 'menu' }); capoB.addEventListener('click', () => { const r = capoB.getBoundingClientRect(); composer.capoMenu({ clientX: r.left - 2, clientY: r.bottom + 2, above: r.top - 2, target: capoB }, 'capo'); });
function capoSaid() { const n = capo(), t = n ? tonicSounding(n) : ''; capoB.classList.toggle('on', !!n); capoB.replaceChildren(n ? `${capoSays(n)}: sounds in ${t}` : 'No capo', chevronV(false)); capoB.title = n < 0 ? `Every string is tuned down ${stepsOf(-n)} (${tunedTo(n)}): chords are called by their shapes, and all sounds that much lower` : n ? `The capo is at fret ${n}: frets are counted from it, chords are called by their shapes, and all sounds ${n} half step${n > 1 ? 's' : ''} higher` : 'Put a capo on, or tune the guitar down: the same shapes sound higher or lower, or the same sound comes from easier shapes'; }
const dockBar = H('div', { class: 'dock-bar' }, neckName.b, soundPicker(), capoB);
// (a song to try, while the Composer is folded and empty: F288)
const tryB = H('button', { type: 'button', class: 'btn try', title: 'Hear a song you may know, and see its chords, its bass and its change of key' }, playIcon(false), 'Try a song'); tryB.addEventListener('click', () => void composer.tryOne());
const compSec = H('div', { class: 'dock-comp shut' }, compName.b, tryB);
function openComposer(on: boolean) {
  if (!on) composer.rest();
  settings.composerOpen = on; if (!on) { neckKept = false; if (gaveWay) { gaveWay = false; settings.dockOpen = true; draw(); } } save(); if (on) soonPlayed(); dockChrome(); composer.keep(); composer.draw();
  if (on) composer.el.focus({ preventScroll: true }); else compName.b.focus({ preventScroll: true });
}
const dockBody = H('div', { class: 'dock-body' }, scaleBox);
// each of the two has its own height (F194): a grip on its own top edge, dragged (or the arrow keys); a double click (or Enter)
// gives back the usual height. The Composer's is there in rows, where there are more of them than are in sight
/** what a handle is drawn as: an arrow both ways (F307); lying down on the panel's edge */
const bothWays = () => { const g = S('svg', { viewBox: '0 0 27 13', 'aria-hidden': 'true' }); g.append(S('path', { d: 'M13.500 1.800v9.400M10.500 4.300l3-2.900 3 2.900M10.500 8.700l3 2.900 3-2.900', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.700, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); return g; };
const gripOf = (label: string, usual: string) => H('div', { class: 'dock-grip', role: 'separator', 'aria-orientation': 'horizontal', 'aria-label': label, tabindex: '0', title: `Drag to change the height; double-click for ${usual}` }, bothWays());
const dockGrip = gripOf('The neck’s height', 'the height the neck needs'), compGrip = gripOf('The Composer’s height', 'the usual rows'); compGrip.classList.add('of-comp');
// the neck's help: at the fretboard's top left, over the string names (put back each time the neck is drawn)
const neckGuide = neckHelp();
const dock = H('section', { class: 'dock', 'aria-label': 'The neck and the Composer' }, compSec, H('div', { class: 'dock-neck' }, dockGrip, dockBar, dockBody));
function sizeBy(grip: HTMLElement, height: () => number, set: (h: number | null) => void) {
  grip.addEventListener('pointerdown', e => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId); dock.classList.add('sizing');
    const y0 = e.clientY, h0 = height();
    const move = (m: PointerEvent) => set(h0 + y0 - m.clientY);
    const up = () => { grip.removeEventListener('pointermove', move); dock.classList.remove('sizing'); save(); };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up, { once: true }); grip.addEventListener('pointercancel', up, { once: true });
  });
  grip.addEventListener('dblclick', () => { set(null); save(); });
  grip.addEventListener('keydown', e => {
    const d = e.key === 'ArrowUp' ? 24 : e.key === 'ArrowDown' ? -24 : 0;
    if (d) { e.preventDefault(); set(height() + d); save(); }
    else if (e.key === 'Enter') { e.preventDefault(); set(null); save(); }
  });
}
sizeBy(dockGrip, () => dockBody.getBoundingClientRect().height, h => { settings.dockH = h === null ? null : Math.round(h); fitPanels(); });
sizeBy(compGrip, () => compRows, h => { settings.compH = h === null ? null : Math.max(60, Math.round(h)); composer.fit(); fitPanels(); });
const tonicSounding = (up: number) => settings.mode === 'blues' ? bluesRoot(home[0] + up) : tonicName(up ? mod(home[0] + up, 12) : home[0], home[1], home[2]) + (home[2] ? '' : home[1]);
/** the Composer's rows in sight, in px, and what they are by default */
let compRows = 0, compUsual = 0;
/** how tall the Composer's rows stand: by default three at most, then they scroll, and fewer where the map would lose the key's
 *  region (two at the least); as dragged, from one row to all of them, within what leaves the map a strip */
function rowsHeight(lines: number, h: number) {
  const map = svg.getBoundingClientRect().height, neck = settings.dockOpen ? SIDE_H + 18 : 42, room = wide.matches ? Math.max(2, Math.floor((map - neck - 52 - mapNeed()) / h)) : 3;
  compUsual = Math.min(lines, ROWS_USUAL, room) * h;
  const most = Math.max(compUsual, Math.min(lines * h, wide.matches ? map - 80 - 52 - (settings.dockOpen ? dockBody.offsetHeight + 24 : 42) : lines * h));
  compRows = settings.compH === null ? compUsual : Math.max(h, Math.min(most, settings.compH));
  compGrip.hidden = lines * h <= Math.min(h, compUsual) + 1;
  return compRows;
}
const ROWS_USUAL = 3;

// The right panel (wide screens): folded to a rail until it has something to show (a chord, a note, the blues'
// form), then open; it never folds itself, only its button or Esc does, and then it stays folded until the user opens it (F220).
// Its left edge drags for its width
const rcFold = H('button', { type: 'button', class: 'rc-fold' });
const rcEdge = H('div', { class: 'rc-edge', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'The panel’s width', tabindex: '0',
  title: 'Drag to change the width; double-click for the usual width' }, bothWays());
// its tabs (F118): Chord/Note (what is picked), Key (or Blues: home's own view), and the book (F225).
// A pick brings Chord/Note forward, except over the book being read: there its tab gets a dot. Folded, they stand down
// the rail, and one pressed opens the panel on it
type Tab = 'pick' | 'home' | 'book';
const tabBtn = (t: Tab, ...label: (string | Node)[]) => { const b = H('button', { type: 'button', class: t === 'book' ? 'rc-tab kb-open' : 'rc-tab', role: 'tab', 'data-tab': t, 'aria-selected': 'false' }, ...label);
  b.addEventListener('click', e => { e.stopPropagation(); setFront(t); if (!panelOpen) choosePanel(true); }); return b; };
const tabPick = tabBtn('pick', 'Chord/Note'), tabHome = tabBtn('home', 'Key'), tabBook = tabBtn('book', bookIcon(18), 'Book');
const rcTabs = H('div', { class: 'rc-tabs', role: 'tablist', 'aria-label': 'The panel' }, tabPick, tabHome, tabBook);
const rightCol = H('div', { class: 'rightcol folded' }, rcEdge, rcFold, rcTabs, panel);
let bookTab = false, bookFront = false, pane: 'pick' | 'home' = 'home';
/** how far down each pane was read, while the other is on show */
const readAt = { pick: 0, home: 0 };
const BOOK_W = 544;   // the book's width (kb.ts PIN_W): while it is in front, the panel is at least as wide
const syncTabs = () => { for (const b of [tabPick, tabHome, tabBook]) b.setAttribute('aria-selected', String(b.dataset.tab === (bookTab && bookFront ? 'book' : pane))); };
/** the pane on show, under the book if the book is in front. Home's is drawn only while it is on show */
function setPane(t: 'pick' | 'home') {
  if (t !== pane) {
    readAt[pane] = panel.scrollTop; pane = t;
    if (t === 'home') drawHomePane(); else homePane.replaceChildren();
    if (t === 'pick' && !pickPane.childElementCount) pickPane.append(H('p', { class: 'hint' }, 'Click on a chord or a note on the map and find out more about it.'));
  }
  pickPane.hidden = t !== 'pick'; homePane.hidden = t !== 'home'; panel.scrollTop = readAt[t];
  syncTabs();
}
/** after a pick or a redraw: a new pick comes forward, the last one gone brings home's view; else the tab stays */
let pickedNow = false, lastPick = '';
function followPick(pick: string, now: string) {
  if (now !== shownFor) { readAt.pick = 0; if (pane === 'pick') panel.scrollTop = 0; if (now.split('|')[0] !== shownFor.split('|')[0]) { readAt.home = 0; if (pane === 'home') panel.scrollTop = 0; } shownFor = now; }
  const to = pick && (pickedNow || pick !== lastPick) ? 'pick' : !pick && lastPick ? 'home' : pane;
  pickedNow = false; lastPick = pick;
  if (!pick) pickPane.replaceChildren();
  if (to === 'home' && pane === 'home') drawHomePane();
  setPane(to);
}
function setFront(t: Tab) {
  if (t === 'book' && !bookTab) { openKB(); return; }   // (not opened yet: it comes forward once it has, where the reader left it)
  const book = t === 'book';
  bookFront = book;
  if (t !== 'book') setPane(t);
  syncTabs();
  if (t === 'pick') tabPick.classList.remove('new');
  document.documentElement.classList.toggle('kb-away', bookTab && !book);
  rightCol.classList.toggle('book-front', bookTab && book);
  sizePanel();
  requestAnimationFrame(() => requestAnimationFrame(() => dispatchEvent(new Event('kb-relayout'))));
}
// an article opened: its tab to the front, the panel unfolded (F84)
addEventListener('kb-front', () => { if (!bookTab) return; if (!panelOpen) setPanel(true); if (!bookFront) setFront('book'); });
addEventListener('kb-tab', e => {
  bookTab = (e as CustomEvent<boolean>).detail;
  if (bookTab && !panelOpen) setPanel(true);
  setFront(bookTab ? 'book' : pane);
});
let panelOpen = false;
function setPanel(open: boolean) {
  panelOpen = open;
  rightCol.classList.toggle('folded', !open);
  // (open, it floats over the map and the neck: a ✕ in its corner, as on everything else that is closed, F360; folded, the arrow that opens it)
  rcFold.replaceChildren(open ? closeButton('').firstElementChild! : chevronH(open));
  rcFold.classList.toggle('x-close', open); rcFold.setAttribute('aria-expanded', String(open));
  rcFold.title = open ? 'Close the panel (Esc): it stays closed until you open it' : 'Open the panel'; rcFold.setAttribute('aria-label', open ? 'Close the panel' : 'Open the panel');
  sizePanel();
}
/** opened or folded by the user: it stays so, whatever is picked, and on the next visit too */
function choosePanel(open: boolean) { settings.panel = open ? 'open' : 'shut'; save(); setPanel(open); }
/** the open panel floats over the map and the guitar, however wide the window (F220, F253): nothing under it changes its size or its place.
 *  The book is one of its tabs and goes with it (F224, F225) */
const floats = () => panelOpen && wide.matches;
/** how much of the map's right the floating panel covers */
const panelOver = () => (floats() ? Math.max(0, Math.round(svg.getBoundingClientRect().right - rightCol.getBoundingClientRect().left)) : 0);
const sizePanel = () => {
  const float = floats(); stage.classList.toggle('float', float);
  const most = Math.max(300, innerWidth * 0.6);
  const want = bookTab && bookFront ? Math.max(BOOK_W, settings.panelW ?? 0) : settings.panelW;   // (the book in front: its width)
  const w = want === null ? '' : `${Math.round(Math.max(300, Math.min(want, most)))}px`;
  if (panelOpen) { if (w) stage.style.setProperty('--rw', w); else stage.style.removeProperty('--rw'); }
  else stage.style.setProperty('--rw', '44px');
  // (the Composer alone makes room for it: all its tools and the chord that sounds stay in sight)
  stage.style.setProperty('--panel-over', float ? `${panelOver()}px` : '0px'); moveCard(0, 0);
  requestAnimationFrame(fitPanels);
};
rcFold.addEventListener('click', e => { e.stopPropagation(); choosePanel(!panelOpen); });
rightCol.addEventListener('click', () => { if (!panelOpen && wide.matches) choosePanel(true); });
{
  const setW = (w: number | null) => { settings.panelW = w === null ? null : Math.round(w); sizePanel(); };
  rcEdge.addEventListener('pointerdown', e => {
    e.preventDefault(); rcEdge.setPointerCapture(e.pointerId); document.documentElement.classList.add('sizing-w');
    const x0 = e.clientX, w0 = rightCol.getBoundingClientRect().width;
    const move = (m: PointerEvent) => setW(w0 + x0 - m.clientX);
    const up = () => { rcEdge.removeEventListener('pointermove', move); document.documentElement.classList.remove('sizing-w'); save(); };
    rcEdge.addEventListener('pointermove', move);
    rcEdge.addEventListener('pointerup', up, { once: true }); rcEdge.addEventListener('pointercancel', up, { once: true });
  });
  rcEdge.addEventListener('dblclick', () => { setW(null); save(); });
  rcEdge.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? 24 : e.key === 'ArrowRight' ? -24 : 0;
    if (d) { e.preventDefault(); setW(rightCol.getBoundingClientRect().width + d); save(); }
    else if (e.key === 'Enter') { e.preventDefault(); setW(null); save(); }
  });
}
// for someone who has never folded it, it opens when something comes to show: a chord, a note or the blues' form
let openedFor = '';
new MutationObserver(() => {
  // (the key's own view opens nothing: at the start the map has the room, and its tab or its name over the map opens it)
  if (settings.mode === 'key' && !typed && !selected && !selNote) { openedFor = ''; return; }
  const k = [settings.mode, home.join(), typed?.name, selected ? triangleOf(selected).names.join() + triangleOf(selected).kind : '', selNote?.join(), bluesChord, bluesBarIdx].join('|');
  if (k !== openedFor) { openedFor = k; if (!panelOpen && settings.panel !== 'shut' && !tour?.running()) { setPanel(true); if (viewFresh) { clearRight = panelOver(); pz.refit(); } } if (bookTab && bookFront && (selected || selNote || typed)) tabPick.classList.add('new'); }
}).observe(panel, { childList: true, subtree: true });

function dockChrome() {
  const on = settings.dockOpen, comp = settings.composerOpen;
  dock.classList.toggle('folded', !on); dockBody.hidden = !on; neckName.set(on);
  compSec.classList.toggle('shut', !comp); compName.set(comp);
}
/** what the scale on the neck marks: the map marks the same (F223) */
let neckMarks: NeckMarks = { five: [], major: false, raised: null };
// the neck under the map: the key's scale (or a mode) or the chord on display, in the picked box or all five
const drawScale = () => renderDock(scaleBox, {
  // (the neck's boxes and its chord scales are the key's: the same seven notes, whichever of them is home)
  T: tonicName(mapRoot(...home), ''), home: { name: tonicName(...place.key), minor: place.key[1] === 'm' }, key: { tonic: tonicName(...place.key), kind: place.key[1] },
  keyName: homeCalled(...place.key), mode: home[2] ? MODE[home[2]].at : place.key[1] ? 5 : 0, setMode: chooseMode, marks: k => { if (JSON.stringify(k) === JSON.stringify(neckMarks)) return; neckMarks = k; if (handle && settings.mode === 'key') { handle.scale(k); showLegend(model.tritone.ends); } }, grip: byHand, chord: cardChord, level: settings.level, pair: pairInput(), keep: [sourceChord()?.name, toChord()?.name].filter((n): n is string => !!n), ...(shownAlone ? { close: () => showListed(null) } : {}), ...toComposer, bass: overNeckBass, strip: scaleStrip,
});
// in the blues: the same neck, the blues' scales beside it, and the chord on display or the one picked out (I7, IV7
// or V7); the lead over it is in the right panel
const drawBluesNeck = () => {
  // the chord: the one on display (a move or a row picked, a chord clicked), else the one of the three picked out
  const root = bluesHome(), b = blues(root), r = bluesChord === null ? null : readChord(b.chords[bluesChord].name);
  renderDock(scaleBox, {
    T: spellUp(root, 2, 3), home: { name: root, minor: true }, key: { tonic: root, kind: 'm' },
    keyName: `${root} blues`, chord: cardChord ?? (r?.ok ? r.chord : null),
    blues: true, level: settings.level, pair: pairInput(), grip: byHand, ...toComposer, bass: overNeckBass, strip: scaleStrip,
  });
};
// the key's box, picked under the map or in the chord shapes: both redraw
onBox(() => { if (settings.mode === 'blues') drawBluesNeck(); else showCard(cardChord); });
const homePick = H('span', { class: 'k' }, 'Key');
/** beside the key's button: the scale and the modes of its notes (F156) */
const scaleStrip = H('div', { class: 'strip-host' });
// the book is a tab of the right panel (F225); on a narrow screen, with no side panel, this icon opens it as a drawer
const bookBtn = H('button', { type: 'button', class: 'lg-btn bk-btn', 'aria-label': 'Open the book', title: 'Open the book' }, closedBookIcon(30));
bookBtn.addEventListener('click', () => openKB());
/** the visit counter (PLAT-6), fetched beside the page; without it nothing is counted and nothing else changes */
function counting() { return import('./analytics'); }
const count = (a: Action) => { void counting().then(m => m.count(a)).catch(() => {}); };
{ let shown = false; addEventListener('kb-open', e => { const was = shown; shown = (e as CustomEvent<boolean>).detail; if (shown && !was) count('open-book'); }); }
// the map's top row (wide screens): the book, help and legend, the home the map counts from, back and forward, zoom.
// The map is fitted under it where there is height for that; on a short window it lies over the map's faded edge
const mapTitle = H('h2', { class: 'map-title' }), mapTop = H('div', { class: 'maptop' }, mapTitle);
const TOP_H = 46;
const mapwrap = H('div', { class: 'mapwrap' }, svg, mapTop, bookBtn, mapSide, guideCard.el, navBar, zoomBar, lineSlot);
// the map's toolbar (the layers, the Chord box, the color code) runs the page's width over the map and the panel, in
// one row where it fits: the Chord box drives the panel as much as the map, and the map keeps the height (F33)
const toolbar = H('div', { class: 'toolbar' }, layerBar, bluesBar);
/** the Composer (DO-6, DO-14): the user's own progression in time, the dock's other tab, in both views */
// (what else fits a chord's place, F246: asked for from a menu, so it comes once the page has been drawn, F6's budget)
let fitting: typeof import('./fits') | null = null; { const get = () => void import('./fits').then(m => { fitting = m; }); if (document.readyState === 'complete') get(); else addEventListener('load', get, { once: true }); }
/** the tour in a minute (F290), once it is fetched; and whether a chord is being picked by the Composer, not by the user */
let tour: import('./tour').Tour | null = null, composerPicks = false, /** the chord chosen in the song, as the song writes it: its letters are the user's, C♭ and not B (SPELL-1, F332) */ asSong: TypedChord | null = null;
const showShape = (c: TypedChord, grip: import('../models/grips').Frets | null) => { askShape(c, grip); composerPicks = true; asSong = c; chooseChord(c); composerPicks = false; };
const composer = makeComposer({
  read: () => ({ key: settings.mode === 'blues' ? { tonic: bluesHome(), kind: 'm' } : keyOf(), lv: settings.level, open: settings.composerOpen, blues: settings.mode === 'blues' }),
  offers: () => {
    const all: Offer[] = [], add = (c: TypedChord | null, what: string) => { if (c && !all.some(o => o.c.name === c.name)) all.push({ c, what }); };
    const own = sourceChord(), look = shownAlone ?? (shownPv && !isOwn(shownPv) ? readName(shownPv.name) : null);
    add(own, 'on display'); add(look, 'the quick look'); add(toChord(), 'in the “to” box'); return all;
  },
  show: showShape,
  shows: c => sameChord(sourceChord(), c),
  any: () => !!sourceChord(),
  change: (to, grip, both) => { const ok = toThis(to, grip); if (ok && both) { neckAsks({ both: true }); openNeck(); save(); draw(); composer.draw(); } return ok; },
  goes: c => pairTo(sourceChord())?.name === c.name,
  letGo: () => select(null),
  sound: (c, grip) => { if (c) askShape(c, grip ?? null); if (settings.mode === 'key') soundChord(c); else bluesSound(c); },
  // (a chord wears the color its triangle has on the map; in the blues, its three chords do)
  fill: c => { const f = settings.mode !== 'blues' ? model && chordFill(c, model, layersNow(), enc(), keyPcs(keyOf()))
    : triadQ(c) === '' && blues(bluesHome()).chords.some(x => pcOf(x.root) === pcOf(c.root)) ? MAJOR_FILL : null; return f ? [f, inkOver(f)] : null; },
  // (moved to another key, home goes with it: the same kind of key, the same mode)
  move: tonic => { const r = homeRoot({ ...keyOf(), tonic }), map = mapRoot(r, home[1], home[2]); setHome(settings.mode === 'blues' ? [pcOf(tonic), 'm'] : [home[2] && !place.key[1] ? map : home[2] ? homeUp(map, 9) : r, place.key[1]], place.mode); },
  about: () => tellOf(() => {}),
  home: k => setHome([homeRoot(k), k.kind]),
  isHome: k => settings.mode === 'blues' || !keyOf().mode && keyOf().kind === k.kind && homeRoot(keyOf()) === homeRoot(k),
  unfold: () => { if (!settings.composerOpen) openComposer(true); },
  // (a blues by the names its own view has, E♭ and A♭, F312)
  tonicAt: r => { const k = keyOf(); return settings.mode === 'blues' ? bluesRoot(r) : tonicName(r, k.kind, k.mode); },
  called: t => { const k = keyOf(); return settings.mode === 'blues' ? `Blues in ${t}` : homeCalled(homeRoot({ ...k, tonic: t }), k.kind, k.mode); },
  height: rowsHeight,
  capoed: () => { capoSaid(); draw(); },
  // (a song kept comes back in the home and the view it was written in: DO-40)
  where: () => (settings.mode === 'blues' ? `blues-${pcOf(bluesHome())}` : placeId(place)),
  goTo: w => { const b = /^blues-(\d{1,2})$/.exec(w), p = b ? null : placeOf(w);
    if (b && +b[1] < 12) { if (settings.mode === 'blues') setHome([+b[1], 'm']); else showIn('blues', bluesRoot(+b[1]), ''); }
    else if (p) { if (settings.mode !== 'key') showIn('map', tonicName(...p.key), ''); if (placeId(place) !== placeId(p)) setHome(p.key, p.mode); } },
  whereSaid: w => { const b = /^blues-(\d{1,2})$/.exec(w), p = b ? null : placeOf(w); return b ? `Blues in ${bluesRoot(+b[1])}` : p ? homeCalled(p.key[0], p.key[1], p.mode) : ''; },
  drawn: c => shapeDrawn(c),
  // (in the Blues: its own moves and substitutes round its three chords; round any other, the blues' key as its panel reads it)
  fits: (c, before, after, then) => { const lv = settings.level; if (!fitting) return []; if (settings.mode === 'key') return fitting.fitsIn(keyOf(), lv, c, before, after);
    return fitting.fitsInBlues(bluesHome(), lv, c, before, after, then); },
  changed: () => { const n = composer?.count() ?? 0; compName.num.textContent = n ? String(n) : ''; tryB.hidden = n > 0 || settings.mode === 'blues'; requestAnimationFrame(() => { fitPanels(); requestAnimationFrame(giveWay); }); },
});
compSec.append(compGrip, composer.el);
const getTour = async () => tour ??= (await import('./tour')).makeTour({ wrap: mapwrap, svg, composer, songs: () => { setFront('home'); choosePanel(true); requestAnimationFrame(() => document.querySelector('aside.panel details.genre')?.closest('section, .sec')?.scrollIntoView({ block: 'start' })); }, type: () => { select(null); chordIn.value = ''; chordIn.focus(); }, book: at => openKB(at ?? 'readingMap'), privacy: showPrivacy,
  corners: n => { const c = readName(n)!, h = model.triangles.find(t => t.home)?.place ?? ['up', 0, 0], t = nearest(c.root, c.name.endsWith('m') ? 'm' : '', h[1], h[2]); return t ? svg.querySelectorAll('g.tri')[model.triangles.indexOf(t)]?.querySelector('polygon')?.getAttribute('points') ?? null : null; },
  begin: () => { setHome([9, 'm']); select(null); setPanel(false); const shut = !settings.dockOpen; openNeck(); if (shut) draw(); if (!settings.composerOpen) openComposer(true); }, end: () => { if (settings.panel === 'open') setPanel(true); }, fold: () => setPanel(false), shown: () => chordIn.value, look: (b, over) => pz.sliding() || pz.show(b, { over, boxes: [new DOMRect(...b)] }), shape: showShape });
{ const b = H('button', { type: 'button', class: 'linklike' }, 'Run the demo'); b.addEventListener('click', () => void getTour().then(t => t.start())); guideCard.el.querySelector('.gd-links')!.prepend(b); }
/** a chord chosen on the timeline, chosen in the view it is seen in: in the blues, one of its three where it is one */
function chooseChord(c: TypedChord) {
  if (settings.mode === 'key') { chordEv.pick?.(c); return; }
  pickedNow = true; goNamed(c.name);
}
/** what was added is said where the user is: the Composer's tab counts it, and lights for a moment */
function flashComposer() { const b = compName.b; b.classList.remove('added'); void b.offsetWidth; b.classList.add('added'); }
/** a chord as it sounds in the Blues view: drawn on the map and the neck; null: what was picked comes back */
function bluesSound(c: TypedChord | null) { if (c) { handle.select(null); handle.chord(typedShape(c), 'pick', null); showCard(c); } else { handle.chord(null); paintBlues(); showCard(baseChord()); followTo(); } }
function takeChords(cs: TypedChord[]) { if (!(cs.length === 1 && tour?.add(cs[0]))) composer.take(cs); flashComposer(); }
/** a shape put on the neck by hand (F229): read with the map's own names for its notes, looked at on the map as it changes, and once
 *  done, chosen in the box it was opened for */
/** where a note of the map is heard, as in its panel: on the open G string and up */
const NOTE_LOW = 55;
const byHand: GripHost = {
  key: () => keyOf(),
  look: c => { if (c) { handle.select(null); handle.chord(typedShape(c), 'pick', null); } else { paintSelection(); if (shownPv) paintMove(shownPv); } },
  done: (name, frets, at) => {
    const r = readChord(name); if (!r.ok) return;
    if (at === 'other' && neckPair) askOther(neckPair.sel, r.chord, frets, true); else askShape(r.chord, frets);
    if ((at === 'other' ? neckPair?.other : sourceChord())?.name !== name) { if (at === 'other') setTo(name); else goNamed(name, whereNow()); }
    if (neckPair) { neckPair.on = at; showCard(neckPair[at]); } else showCard(cardChord);
  },
};
const toComposer = {
  take: (c: TypedChord, grip: (number | null)[] | null) => { composer.addShape(c, grip); flashComposer(); },
  canTake: (c: TypedChord, grip: (number | null)[]) => composer.canTake(c, grip),
  reshape: (c: TypedChord, grip: (number | null)[]) => { composer.reshape(c, grip); flashComposer(); },
};
/** another bass for the chord on the neck (F144): the one chosen, the one it goes to, or the one looked at */
const overNeckBass = (name: string) => {
  const c = readName(name), src = sourceChord();
  if (!c) return;
  const np = neckPair, look = shownPv;
  if (np?.on === 'other') { if (np.own) { setTo(name); if (neckPair) { neckPair.on = 'other'; showCard(neckPair.other); } } else { np.other = c; showCard(c); } return; }
  if (cardChord && src && cardChord.name !== src.name) { showListed(c); return; }
  overBass(name);
  // (what is looked at beside it stays, in the voicing it has)
  if (np && !np.own && look) { const here = sourceChord(), other = readName(look.name); if (here && other) { if (look.look) showListed(other); else showMove(moveBetween(here, other, look.dir ?? 'out')); const now = neckPair as typeof np | null; if (now) { now.other = np.other; now.on = 'sel'; showCard(now.sel); } } }
};
const stage = H('div', { class: 'stage three' },
  H('section', { class: 'diagram' }, mapwrap),
  rightCol, dock);

// the learner's level: Beginner, Intermediate or Advanced
const levelSeg = H('div', { class: 'seg level', role: 'group', 'aria-label': 'Level' });
const LEVEL_TIP: Record<Level, string> = {
  beginner: 'Plain words: what the chord is, where it goes, what leads here',
  intermediate: 'Function, cadences and voice leading by name',
  advanced: 'Everything: substitutes, rare moves, chord scales, the chord read on its own',
};
for (const lv of LEVELS) {
  const b = H('button', { type: 'button', 'data-level': lv, title: LEVEL_TIP[lv] }, lv[0].toUpperCase() + lv.slice(1));
  b.addEventListener('click', () => { if (settings.level !== lv) count(`level-${lv}`); settings.level = lv; save(); syncLevel(); syncChordList(); syncLayers(); draw(); composer.draw(); dispatchEvent(new Event('level-change')); });
  levelSeg.append(b);
}
function syncLevel() {
  levelSeg.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === settings.level)));
  setGuideLevel(settings.level);
  document.body.dataset.level = settings.level;
}
syncLevel();

// feedback (F76): a link to Zahid's form, filled in with what the user is looking at as they click
const fbIcon = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
fbIcon.append(S('path', { d: 'M2.5 3.5h11v7.5h-6.5l-3.5 2.5v-2.5h-1z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
const fbLink = H('a', { class: 'fb-link', target: '_blank', rel: 'noopener', href: '#',
  title: 'Report a mistake, a bug or an idea (opens a short form; no account needed)' }, fbIcon, H('span', { class: 'fb-send' }, 'Send feedback'));
// and beside it the way to the code (F273), with GitHub's mark: outlined, so that the way open to everyone stands out
const ghIcon = S('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' });
ghIcon.append(S('path', { fill: 'currentColor', d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z' }));
const ghLink = H('a', { class: 'fb-link gh-link', target: '_blank', rel: 'noopener', href: REPO, title: 'Contribute: help build Tonnetz, its code is on GitHub (opens in a new tab)', 'aria-label': 'Contribute' }, ghIcon, H('span', { class: 'gh-word' }, 'Contribute'));
// and the demo (F350): the guided minute, in sight for whoever shows the app to someone, or wants it again
const demoBtn = H('button', { type: 'button', class: 'fb-link gh-link demo-go', title: 'A famous song with one chord missing: find it, hear it, and see why it works' }, drawn('M5 3.200v9.600L12.800 8Z', 15), 'Demo');
demoBtn.addEventListener('click', () => void getTour().then(t => { if (settings.mode !== 'key') showIn('map', 'G', ''); t.start(); }));
const where = () => settings.mode === 'blues'
  ? { view: 'blues' as const, level: settings.level, place: `blues in ${bluesHome()}`, picked: bluesChord === null ? '' : blues(bluesHome()).chords[bluesChord].name, address: composer.link() }
  : { view: 'key' as const, level: settings.level, place: keyName(), picked: (s => s.kind === 'none' ? '' : stopName(s))(current()), address: composer.link() };
const fillFeedback = () => { fbLink.href = feedbackUrl(where(), navigator.userAgent); };
for (const ev of ['pointerdown', 'focus', 'click'] as const) fbLink.addEventListener(ev, fillFeedback);

app.append(
  // one bar: the title, the two views, then the home key; the knowledge base at its right
  H('header', {}, H('div', { class: 'brand' }, H('div', { class: 'name' }, H('h1', {}, 'Tonnetz'), whatsNew(usedBefore, /[?&](chord|note|row|kb)=/.test(location.search)), H('p', { class: 'tagline' }, 'where songs find their harmony')), modeSeg, H('div', { class: 'pick' }, homePick, rootBtns, keyGrid), scaleStrip),
    H('div', { class: 'hd-tools' }, levelSeg, demoBtn, ghLink, fbLink)),
  toolbar, stage);

// side by side (wide screens), each panel scrolls by itself and is never taller than the window below its
// top, so its end is always reachable while the map stays in view; stacked, the page scrolls as usual
const wide = matchMedia('(min-width: 1101px)');
const NECK_MIN = 480;   // the narrowest the neck is drawn (px): its names still read (F33)
const sideW = (pane: number) => Math.min(358, pane * 0.272 + 118);   // the neck's controls beside it, and the names of its rows (style.css .dock-scale, --side)
const SIDE_H = 184;   // the height those controls need, with the dock's title over them (a chord's words are in its card, F228)
/** the map's height (px) that holds the key's region at the readable size, as ⤢ fits it (MAP-8),: measured on the flat map of the Key view, and kept while the circle or the Blues are on, so
 *  the dock does not change its height with them. (Until it is measured: 330, the region in every key) */
let needPx = 330;
function mapNeed(): number {
  if (settings.mode === 'key' && !ringMode && handle) {
    const m = readableMost();
    if (Number.isFinite(m) && m > 0) needPx = Math.ceil((handle.keyBox[3] / m + 4) / 10) * 10;
  }
  return needPx;
}
/** side by side: the neck's height as the size of its picked notes' names (not the dimmed ones): the dock body is
 *  `fixed + k·s` px tall when those names are s times the map's smallest readable size (READ_PX.note, their boxes'
 *  height); null before the neck is drawn */
// (the names' box per unit of font size, a constant of the font, measured once: so
// the neck's size does not hang on which chord is shown, nor on whether it shows a picked note at all, LAYOUT-6)
let labRatio = 0;
const PICKED_FS = 12;   // the picked notes' names on the neck (style.css .fd .sc-lab), in its drawing's units
function neckScale(): { fixed: number, k: number } | null {
  const nk = dockBody.querySelector<HTMLElement>('.ds-neck'), ns = nk?.querySelector<SVGSVGElement>(':scope > svg.fd');
  const r = ns?.getBoundingClientRect(), vb = ns?.viewBox.baseVal;
  if (!nk || !ns || !r?.height || !vb?.height) return null;
  if (!labRatio) {
    // (on a letter 100 units high, drawn for the purpose: Chromium gives a small name's box to the whole pixel, and a tablet turned would keep the ratio of its first size)
    const lab = S('text', { class: 'sc-lab', style: 'font-size: 100px' }, 'B') as SVGTextElement; ns.append(lab); labRatio = lab.getBBox().height / 100; lab.remove();
  }
  if (!labRatio) return null;
  const top = nk.getBoundingClientRect().top - dockBody.getBoundingClientRect().top + dockBody.scrollTop;
  return { fixed: top + (nk.getBoundingClientRect().height - r.height) + 10, k: READ_PX.note / (labRatio * PICKED_FS) * vb.height };
}
/** the map's legend, opened, floats over the map (F66: a card, open only while it is read): it ends above the neck,
 *  and scrolls when it is longer */
function fitLegend() {
  legend.style.maxHeight = '';
  if (!wide.matches || legend.hidden || !legend.offsetHeight) return;
  const r = legend.getBoundingClientRect(), d = dock.getBoundingClientRect();
  const bottom = d.height ? d.top : innerHeight;
  legend.style.maxHeight = `${Math.max(96, Math.floor(bottom - r.top - 8))}px`;
}
function fitPanels() {
  // Wide screens: the map fills the window under the page's header and toolbar, and the dock floats over the map's
  // lower part, folded to its bar or open: it never resizes the map. Open, the neck's part is as tall as dragged, or by
  // default as the neck needs at the width beside its controls, within half the map, and short enough that the map above
  // holds the key's region at the readable size (mapNeed, F33); never shorter than its controls. The right column runs
  // beside, as tall as the map's box
  const root = document.documentElement.style;
  const box = document.querySelector('.diagram'), map = document.querySelector('svg.map');
  if (box && map) {
    const b = box.getBoundingClientRect(), m = map.getBoundingClientRect();
    root.setProperty('--map-chrome', `${Math.round(b.top + scrollY + (m.top - b.top) + (b.bottom - m.bottom) + 12)}px`);
  }
  if (wide.matches && map) {
    // (where the controls and the neck do not fit side by side, the controls stand over it: style.css, by the same width)
    const paneW = dock.clientWidth - 32, beside = paneW - sideW(paneW) >= NECK_MIN;
    dock.classList.toggle('side', beside);
    const mapH = map.getBoundingClientRect().height, chromeH = dock.offsetHeight - dockBody.offsetHeight + 10, most = Math.max(SIDE_H, mapH - 80 - chromeH);
    const vb = dockBody.querySelector<SVGSVGElement>('.ds-neck > svg.fd')?.viewBox.baseVal, asp = vb?.height ? vb.width / vb.height : 3.75;
    // the height is shared so that the neck draws its picked notes' names as large as the map above draws its smallest
    // names (F62): with the map's height for the key's region at the readable size N and the height both share A, the map's
    // names are (A − d)/N times the readable size and the neck's (d − fixed)/k times, equal at d = (fixed·N + k·A)/(N + k)
    const sc = neckScale(), N = mapNeed(), A = mapH - chromeH - TOP_H, fixed = sc?.fixed ?? 18;
    const over = beside ? 0 : fixed - 18, need = (beside ? paneW - sideW(paneW) : paneW) / asp + 18 + over;
    // (as if the Composer stood at its usual height: dragging it takes from the map, never from the neck, F194)
    const inRows = composer.inRows(), more = inRows ? compRows - compUsual : 0, A1 = A + more;
    // (the Composer's title row, folded, is the dock's own: it comes off the neck's share, and the map's names stay as large, F239)
    const row = settings.composerOpen ? 0 : compSec.offsetHeight;
    const auto = Math.min(A1 - N, need, mapH / 2 - chromeH + more, sc ? (sc.fixed * N + sc.k * (A1 + row)) / (N + sc.k) - row : Infinity);
    const side = dockBody.querySelector<HTMLElement>('.ds-side'), controls = beside ? Math.max(SIDE_H, (side ? [...side.children].filter(e => !e.classList.contains('nk-note')).reduce((b, e) => Math.max(b, (e as HTMLElement).offsetTop + (e as HTMLElement).offsetHeight), 0) - side.offsetTop : 0) + 28) : NECK_MIN / asp + 18 + over;
    root.setProperty('--dock-body-h', `${Math.round(Math.min(most, Math.max(controls, settings.dockH ?? auto)))}px`);
    root.setProperty('--dock-cover', `${dock.offsetHeight + 10}px`);
    // the neck as wide as lets it fill the dock's height (its drawing keeps its proportions; its column's width caps it)
    const nk = dockBody.querySelector<HTMLElement>('.ds-neck'), ns = nk?.querySelector<SVGSVGElement>(':scope > svg.fd'), r = ns?.getBoundingClientRect();
    if (!nk || !ns || !r?.height) root.removeProperty('--neck-w');
    else {
      const top = nk.getBoundingClientRect().top - dockBody.getBoundingClientRect().top + dockBody.scrollTop;
      const h = dockBody.clientHeight - 10 - top - (nk.getBoundingClientRect().height - r.height);
      root.setProperty('--neck-w', `${Math.round(Math.max(0, h) * r.width / r.height)}px`);
    }
  } else {
    root.removeProperty('--dock-body-h'); root.removeProperty('--dock-cover'); root.removeProperty('--neck-w');
    dock.classList.remove('side');
  }
  placeHelp();
  if (!wide.matches) rightCol.style.height = '';
  // from its top (12px off the window's, once scrolled) down to the stage's bottom, or to the window's
  else rightCol.style.height = `${Math.round(Math.min(innerHeight - 12, stage.getBoundingClientRect().bottom) - Math.max(12, rightCol.getBoundingClientRect().top))}px`;
  pz.refit(); placeNeckLegend(); requestAnimationFrame(fitLegend);   // the map's free space changed: the key fitted again, unless the user moved the map (U1)
}
new ResizeObserver(() => requestAnimationFrame(fitPanels)).observe(dock);
// and when what the dock shows changes (its text's height sets the dock's own)
new MutationObserver(() => requestAnimationFrame(fitPanels)).observe(scaleBox, { childList: true });
new MutationObserver(() => { const n = scaleBox.querySelector('.ds-help'); if (n && neckGuide.el.parentNode !== n) n.append(neckGuide.el); })
  .observe(scaleBox, { childList: true, subtree: true });
addEventListener('scroll', fitPanels, { passive: true });
addEventListener('resize', fitPanels);
wide.addEventListener('change', fitPanels);
requestAnimationFrame(fitPanels);

// ---------------------------------------------------------------- the map
// a fit keeps the map clear of what lies over it (wide screens): the dock at its bottom
const pz = panZoom(svg, () => wide.matches
  ? { left: 0, top: topRoom(), right: clearRight, bottom: dock.offsetHeight + 10 }   // (the legend floats over the map and takes none of its room, F62)
  : { left: 0, bottom: 0 });
/** how much of the map's right the floating panel covered when the view was centered beside it (F128, F220): opening it moves nothing, centering and a move shown keep clear of it */
let clearRight = 0, viewFresh = false;
const topRoom = () => TOP_H;
let lastHome = '', lastKind = '', lastFocus: [number, number, number, number] | null = null;
// the help and the legend stand in the map's top row (style.css); the legend's card ends above the neck, and scrolls
// instead of going under it (RR6.5)
function placeHelp() {
  mapSide.style.maxHeight = wide.matches ? `${Math.max(80, mapwrap.clientHeight - dock.offsetHeight - 26)}px` : '';
  requestAnimationFrame(fitLegend);
}
new ResizeObserver(() => requestAnimationFrame(placeHelp)).observe(mapwrap);
// ⤢ (Zahid, F26, F27, F389): on the map, the top three rows, centered between the key and its relative; on the circle of fifths, its upper half, where the key is
zoomBar.addEventListener('click', e => {
  const z = (e.target as Element).closest<HTMLElement>('button[data-z]')?.dataset.z;   // (the click may land on the icon)
  if (!z) return;
  if (+z) { pz.zoom(+z, handle.focus()); return; }
  if (pz.busy()) return;                                        // on the way to or from the circle: its own camera
  centerView(z === 'all');
});
/** on the circle of fifths, at rest on it */
const onRings = () => settings.mode === 'key' && ringMode && !!ringGeo && wayT === 1;
/** the torus drawn round what the view was centered on (F128), kept while the user leaves the view as it is */
let seatedAt: TorusWindow | null = null;
type Box = [number, number, number, number];
/** what is picked, with the move shown, in map units; null with nothing picked */
function focusBox(whole = false): Box | null {
  const f = selected || selNote || typed || shownAlone ? handle.focus() : null; if (!f) return null;
  const bs = shownPv || whole ? handle.moveBoxes() : [];
  if (!bs.length) return [f[0] - 0.9, f[1] - 0.8, 1.8, 1.6];
  const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y));
  return [x, y, Math.max(...bs.map(b => b.x + b.width)) - x, Math.max(...bs.map(b => b.y + b.height)) - y];
}
/** the view centered in the map's free space on what is picked or shown, else on the key; or the whole torus, cut so
 *  that the same stands in its middle (F128) */
function centerView(whole: boolean) {
  clearRight = panelOver();
  if (onRings()) { pz.reset(ringBox(ringGeo!), whole ? undefined : ringHalf(ringGeo!, focusBox(true))); return; }
  if (!onTorus()) { pz.reset(...resetView()); return; }
  const f = focusBox();
  const w = f ? { center: Math.round((f[0] + f[2] / 2) / xy([1, 0])[0] * 2) / 2, bottom: Math.round(rowAt(-(f[1] + f[3] / 2)) - 1.5) } : homeNear(keyMap().flat, torusAt!);
  seatedAt = f && w; moveTorus(w);
  if (whole) {
    const ps = model.notes.map(n => Pflat([n.a, n.b])), pad = 0.75, x = Math.min(...ps.map(p => p[0])) - pad, y = Math.min(...ps.map(p => p[1])) - pad;
    pz.reset(handle.box, [x, y, Math.max(...ps.map(p => p[0])) + pad - x, Math.max(...ps.map(p => p[1])) + pad - y]);
  } else if (f) {
    const k = mapHomeView(), W = Math.max(k[2], f[2] + 1), H2 = Math.max(k[3], f[3] + 1);
    pz.reset(handle.box, [f[0] + f[2] / 2 - W / 2, f[1] + f[3] / 2 - H2 / 2, W, H2], { most: readableMost, keep: () => f });
  } else pz.reset(...resetView());
}
/** what switching between the Key and Blues views opens on (F28), and ⤢ shows: in the Blues, its chords and
 *  leads; on the circle, the whole circle (⤢ goes in to its upper half, F389); on the map, its top three rows (F27) */
function resetView(): [[number, number, number, number], [number, number, number, number]?, Limit?] {
  // (the Blues at the Key view's zoom, F72: a view the size of the Key view's three rows, centered on the blues
  // chords and leads, kept whole; so a triangle is as large in both views and the switch does not zoom)
  if (settings.mode !== 'key') {
    if (!bluesFit) return [handle.box];
    const b = bluesFit, k = mapHomeView(), w = Math.max(k[2], b[2]), h = Math.max(k[3], b[3]);
    return [handle.box, [b[0] + b[2] / 2 - w / 2, b[1] + b[3] / 2 - h / 2, w, h], { most: readableMost, keep: () => b }];
  }
  if (onRings()) return [ringBox(ringGeo!)];
  return [handle.box, mapHomeView(), { most: readableMost, keep: () => handle.keyBox }];
}
/** the most map units a screen pixel may hold with every chord name and note name on the map still readable
 *  (LAYOUT-1: 11px and 9px, as `audit.json`'s `readable` checks): on a short screen the top three rows would need
 *  smaller names, so ⤢ and the opening keep their middle and let the outer rows' edges go (2026-12-15) */
const READ_PX = { chord: 11, note: 9 };
// measured once (the names' sizes are the same in every key, at every level and in every drawing): a pick adds labels
// of its own, and must not move the map (LAYOUT-6, F20), nor a new key the map or the neck's dock (F24, F33)
let readMost: number | null = null;
function readableMost(): number {
  if (readMost !== null) return readMost;
  const m = measureReadable();
  if (Number.isFinite(m) && m > 0) readMost = m;   // (not yet measurable on a first layout: asked again at the next fit)
  return m;
}
function measureReadable(): number {
  // as LAYOUT-1 measures it: the names' boxes on screen. Found by trying the map at one size after another, from the
  // estimate their boxes in map units give, to the largest scale at which every name is still as large as READ_PX.
  // (Chromium sizes a name's box by the size it is drawn at and to the whole pixel, WebKit does not; trying the sizes
  // holds in both. Before the map has its first view, a unit is a pixel and the names far too small to measure.) The
  // view is put back after
  const r = svg.getBoundingClientRect(), vb = svg.getAttribute('viewBox');
  const names = (sel: string) => [...svg.querySelectorAll<SVGTextElement>(sel)].filter(e => !/^[★\s]*$/.test(e.textContent ?? ''));
  const chords = names('g.tri text'), notes = names('g.note text');
  if (!r.width || !r.height || !chords.length || !notes.length) return NaN;
  // (the smallest names by their boxes stand for all: tried at each size, they keep the search quick)
  // (the least by their boxes and the least by their font size: Chromium's boxes of names drawn this small do not
  // rank them reliably)
  const least = (es: SVGTextElement[]) => { const q = es.map(e => [e, e.getBBox().height, parseFloat(getComputedStyle(e).fontSize)] as const).filter(([, h]) => h > 0);
    return [...new Set([...[...q].sort((a, b) => a[1] - b[1]).slice(0, 8), ...[...q].sort((a, b) => a[2] - b[2] || a[1] - b[1]).slice(0, 8)])]; };
  const lc = least(chords), ln = least(notes);
  if (!lc.length || !ln.length) return NaN;
  const est = Math.min(...lc.map(x => x[1] / READ_PX.chord), ...ln.map(x => x[1] / READ_PX.note));
  const big = (es: (readonly [SVGTextElement, number, number])[], px: number) => es.every(([e]) => { const h = e.getBoundingClientRect().height; return !h || h >= px; });
  const ok = (m: number) => { svg.setAttribute('viewBox', `0 0 ${r.width * m} ${r.height * m}`); return big(lc, READ_PX.chord) && big(ln, READ_PX.note); };
  let lo = est * 0.8, hi = est * 1.25;
  for (let i = 0; i < 8 && !ok(lo); i++) { hi = lo; lo *= 0.8; }
  for (let i = 0; i < 8 && ok(hi); i++) { lo = hi; hi *= 1.25; }
  for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  if (vb) svg.setAttribute('viewBox', vb); else svg.removeAttribute('viewBox');
  return lo / 1.01;   // (1% to spare: a name's box drawn elsewhere on the map may fall a hair under, to the pixel)
}
/** ⤢ on the map (F27): the top three rows of chords and their notes, whole, centered on the middle of the home chord's
 *  major-third edge, which it shares with its relative (C (I) and Am (vi): C–E), so a key and its relative minor
 *  reset to the same view */
function mapHomeView(): [number, number, number, number] {
  const { flat } = keyMap(), box = mapBox(flat), top = Math.max(...flat.notes.map(n => n.b));
  const star = flat.triangles.find(t => t.star && !t.faded);
  const ps = flat.notes.filter(n => n.b >= top - 3).map(n => Pflat([n.a, n.b]));
  if (!star || !ps.length) return box;
  const v = tri(...star.place), e = v.flatMap(p => v.filter(q => q[0] === p[0] && q[1] === p[1] + 1).map(q => [p, q]))[0];
  if (!e) return box;
  const [p0, p1] = e.map(Pflat), cx = (p0[0] + p1[0]) / 2, cy = (p0[1] + p1[1]) / 2, pad = 0.4 * 1.05, [tx, ty] = turnXY();   // each note whole
  const hw = Math.max(...ps.map(p => Math.abs(p[0] - cx))) + pad, hh = Math.max(...ps.map(p => Math.abs(p[1] - cy))) + pad;
  return [cx + tx - hw, cy + ty - hh, 2 * hw, 2 * hh];
}

function draw() {
  home = homeAt(place); capoSaid();      // (the level or the view may have changed: a mode waits at Beginner and in the blues)
  const isBlues = settings.mode === 'blues';
  tabHome.textContent = isBlues ? 'Blues' : 'Key';
  // (one pair of boxes for the two views, in the bar on show: F213)
  if (isBlues) { if (chordGroup.parentElement !== bluesBar) bluesBar.append(chordGroup); } else if (chordGroup.parentElement !== layerBar) colorGroup.before(chordGroup);
  layerBar.hidden = isBlues; bluesBar.hidden = !isBlues; keyGrid.hidden = isBlues; rootBtns.hidden = !isBlues;
  requestAnimationFrame(fitPanels);
  guideCard.setMode(isBlues); neckGuide.setMode(isBlues);
  // (the key's name opens the key's own view, PANEL-6)
  const named = isBlues ? null : H('button', { type: 'button', class: 'keyname', title: `See ${homeCalled(...home)}: its chords, progressions and ways to other keys` }, homeCalled(...home), H('i', { class: 'turn', 'aria-hidden': 'true' }));
  named?.addEventListener('click', () => { setFront('home'); choosePanel(true); });
  mapTitle.replaceChildren(named ?? `Blues in ${bluesHome()}`, ...(!isBlues && home[2] ? [H('span', { class: 'of' }, `the notes of ${homeCalled(...place.key)}`)] : []));
  if (isBlues) { drawBlues(); drawBluesNeck(); dockChrome(); composer.paint(); return; }
  drawScale();
  dockChrome();
  const m = drawKeyMap();
  svg.setAttribute('aria-label', `${ringMode ? 'Circle of fifths' : 'Neighborhood map'} of ${homeCalled(...home)}`);   // (the key's own name: D♭ major, not C♯; M7)
  // keep the selection across a redraw (a layer toggled): the same place on the new map
  reseat(t => m.triangles.find(x => x.place.join() === t.place.join()));
  showSelection();
  fitOnce();
  showLegend(m.tritone.ends);
  composer.paint();
}
// ---------------------------------------------------------------- the circle of fifths
// The flat map, or the same map bent round into the circle: one model and renderer on another geometry (src/view/rings.ts), so
// a chord, a note, a badge, a move from the panel all work there as on the map. Getting there (F23, F251) shows that the whole
// torus on the map is the circle: the view eases out until all of it is on screen, what lies past it fades away, and it bends,
// all of it as it stands, till its left and right ends, which are one, meet at the bottom. The view holds still all the while, with
// room for every shape on the way, and when it is over eases in once, on what has come of it.
// wayT: 0 flat … 1 closed, the circle in place
let ringMode = settings.circle, wayT = 1, ringGeo: RingGeo | null = null, growRaf = 0;
const BEND_S = 2.4, CAM_MS = 1000, LOOK_MS = 1350, SETTLE_MS = 900;       // seconds the bending takes; the view's easing out, how long the flat torus stands, the last easing in
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** the Key view's map (a minor home is drawn on its relative major's map; one row more below), and the window it opens in */
// (built once per key)
let keyMaps: { at: string; flat: MapModel; tk: number; win: TorusWindow } | null = null;
/** the home the map is drawn for: the key, or in the Blues view the blues' own minor key */
const mapHome = (): Home => settings.mode === 'blues' ? [home[0], 'm'] : home;
function keyMap() {
  const h = mapHome(), at = h.join();
  if (keyMaps?.at !== at) {
    const flat = homeMap(h[0], h[1], 1, h[2]);
    keyMaps = { at, flat, tk: tonicK(flat), win: keyWindow(flat) };
  }
  return keyMaps;
}
// The map is the whole torus (F89, F97): one trip round each way, the seam following the view, so a drag goes round and
// round, sideways or up and down. On the circle of fifths, and on the way there and back, it is drawn round the key.
let torusAt: TorusWindow | null = null, seat: { map: number; home: TorusWindow } | null = null;
const onTorus = () => settings.mode === 'blues' || !ringMode;
/** the window to draw: where it was; for another key, moved as far as the key's own part moved, the short way */
function seatTorus(flat: MapModel): TorusWindow {
  const map = mapRoot(...mapHome());
  if (!torusAt || !seat) torusAt = keyWindow(flat);
  else if (seat.map !== map) { const to = homeNear(flat, seat.home); torusAt = { center: torusAt.center + to.center - seat.home.center, bottom: torusAt.bottom + to.bottom - seat.home.bottom }; }
  seat = { map, home: homeNear(flat, torusAt) };
  return torusAt;
}
/** how far the key's own part stands from its first place on the plane, on the turn of the torus drawn (map units) */
function turnXY(): Pt {
  if (!onTorus() || !torusAt) return [0, 0];
  const [x, y] = Pflat(turnOf(keyMap().flat, torusAt)), [x0, y0] = Pflat([0, 0]); return [x - x0, y - y0];
}
/** where the torus's ends join: the same line at both, in the accent, an arrow on each as a torus is drawn flat */
function drawSeams() {
  const g = S('g', { class: 'seam', 'pointer-events': 'none' });
  for (const end of seam(model)) {
    const ps = end.map(p => { const [x, y] = xy(p); return [x, -y]; });
    g.append(S('polyline', { points: ps.map(p => p.join()).join(' '), fill: 'none' }));
    const [[x1, y1], [x2, y2]] = [ps[2], ps[1]], mx = (x1 + x2) / 2, my = (y1 + y2) / 2, l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l;
    g.append(S('path', { d: `M${mx + ux * 0.2} ${my + uy * 0.2} L${mx - uy * 0.13 - ux * 0.1} ${my + ux * 0.13 - uy * 0.1} L${mx + uy * 0.13 - ux * 0.1} ${my - ux * 0.13 - uy * 0.1} Z` }));
  }
  // and where the top joins the bottom: a double arrow at the same notes on both (they lie 1½ fifths along)
  const rows = seamRows(model), at0 = rows[0][3][0];
  for (const row of rows) {
    const ps = row.map(p => { const [x, y] = xy(p); return [x, -y]; }), [x, y] = xy([at0, row[0][1]]);
    g.append(S('polyline', { points: ps.map(p => p.join()).join(' '), fill: 'none' }));
    for (const u of [0.68, 0.9]) g.append(S('path', { d: `M${x + u + 0.2} ${-y} l-0.3 -0.13 v0.26 Z` }));
  }
  const root = handle.layers().root; root.insertBefore(g, root.querySelector('.notes'));
}
function drawKeyMap() {
  const { flat, tk, win } = keyMap(); wayEnds = null;
  if (onTorus()) {
    ringGeo = null; model = torusModel(flat, home[0], home[1], seatTorus(flat), home[2]);
    handle = renderMap(svg, model, enc(), { ...layersNow(), torus: true }, pickTri, pickNote);
    drawSeams(); handle.scale(neckMarks);
    return model;
  }
  const show = (g: RingGeo) => { ringGeo = g; handle = renderMap(svg, model, enc(), { ...layersNow(), torus: true }, pickTri, pickNote, g); handle.scale(neckMarks); };
  if (wayT === 1) { model = ringModel(flat, home[0], home[1], win, home[2]); show(turnedRings(ringGeometry(win, tk), ringTurn)); return model; }
  // (drawn flat, then moved to where it is on the way: the shapes keep the flat map's sizes)
  model = torusModel(flat, home[0], home[1], win, home[2]); show(bentGeometry(win, tk, 0)); drawEnds(); bendTo();
  return model;
}
/** the two ends that are one, brought together: the same line and arrow as on the flat map, bending with it */
let wayEnds: { g: SVGGElement; ends: { line: SVGElement; head: SVGElement; at: Pt[] }[] } | null = null;
function drawEnds() {
  const g = S('g', { class: 'seam', 'pointer-events': 'none' }), root = handle.layers().root;
  wayEnds = { g, ends: seam(model).map(at => { const line = S('polyline', { fill: 'none' }), head = S('path', { d: 'M0.2 0 L-0.1 -0.13 L-0.1 0.13 Z' }); g.append(line, head); return { line, head, at }; }) };
  root.insertBefore(g, root.querySelector('.notes'));
}
/** everything drawn, moved to where it is now on the way */
function bendTo() {
  const { tk, win } = keyMap(), geo = ringGeo = bentGeometry(win, tk, smooth(wayT)); handle.bend(geo);
  for (const { line, head, at } of wayEnds?.ends ?? []) {
    const ps = at.map(geo.P), [[x1, y1], [x2, y2]] = [ps[2], ps[1]];
    line.setAttribute('points', ps.map(p => p.join()).join(' ')); head.setAttribute('transform', `translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})`);
  }
}
/** the view on the way (F23, F251, F252): it eases out to one frame with room for every shape between the flat torus and the
 *  circle, holds still while it bends, and at the end eases in once on the circle, or the flat torus, with some room round it.
 *  Refits wait meanwhile (the line under the map comes and goes as the circle is switched) */
let camRaf = 0;
function cameraTo(box: [number, number, number, number], ms: number, done?: () => void) {
  cancelAnimationFrame(camRaf);
  let last = 0, t = 0;            // (by the frames: a slow one holds it up a moment, and never makes it jump)
  const where = () => settings.mode + ringMode + mapRoot(...mapHome()), at = where(), off = () => { for (const e of ['wheel', 'pointerdown']) svg.removeEventListener(e, end); };
  // (the last easing gives way at once to the user's own hand, a new key or the other view)
  const end = () => { cancelAnimationFrame(camRaf); off(); done?.(); };
  if (done) for (const e of ['wheel', 'pointerdown']) svg.addEventListener(e, end, { capture: true });
  const step = (now: number) => {
    if (done && (where() !== at || circleTurned)) { off(); if (!circleTurned) done(); return; }
    t = Math.min(1, t + (last ? Math.min(50, now - last) : 0) / ms); last = now; pz.tween(box, smooth(t)); if (t < 1) camRaf = requestAnimationFrame(step); else if (done) end(); };
  camRaf = requestAnimationFrame(step);
}
/** the circle's button pressed while the last easing ran: a new way is setting out */
let circleTurned = false;
/** what is chosen, on the map just drawn */
function showPicked() { reseat(t => model.triangles.find(x => x.place.join() === t.place.join())); paintSelection(); }
/** the torus bending: 1 into the circle, 0 back to the flat map; drawn once, then moved. `wait`: how long it stands first */
function growTo(to: 0 | 1, wait: number, done: () => void) {
  cancelAnimationFrame(growRaf);
  if (to === 0 && wayT === 1) { wayT = 0.9999; drawKeyMap(); showPicked(); }
  let last = performance.now(); const from = last + wait;
  const step = (now: number) => {
    const dt = now < from ? 0 : Math.min(0.05, (now - last) / 1000) / BEND_S; last = now;
    if (dt) { wayT = to ? Math.min(1, wayT + dt) : Math.max(0, wayT - dt * 1.4); bendTo(); }
    if (wayT !== to) growRaf = requestAnimationFrame(step); else done();
  };
  growRaf = requestAnimationFrame(step);
}
/** a view moved across the torus: the seam goes to the far side of it, and what is picked, and any move shown, are drawn
 *  again where they are now */
function followSeam() {
  if (!onTorus() || !torusAt || pz.sliding()) return;     // (a slide to a new key ends where the torus is already drawn)
  if (!pz.middle().every(Number.isFinite)) return;        // (the map has no size just now: it has no middle to follow, F227)
  const vb = svg.getAttribute('viewBox')?.split(' ').map(Number); if (!vb) return;
  const c = (vb[0] + vb[2] / 2) / xy([1, 0])[0], r = rowAt(-pz.middle()[1]) - 1.5, was = torusAt;   // (the row that would put the torus in the middle of the view)
  const side = Math.abs(c - was.center) >= 0.75, up = Math.abs(r - was.bottom) >= 0.8;
  // (a view the user has not moved shows the key's own part whole; moved, the torus is drawn round it)
  const w = !pz.moved() && seatedAt ? seatedAt : !pz.moved() ? homeNear(keyMap().flat, { center: c, bottom: r })
    : { center: side ? Math.round(c * 2) / 2 : was.center, bottom: up ? Math.round(r) : was.bottom };
  moveTorus(w);
}
/** the torus drawn from another place round: what is picked, and any move shown, with it */
function moveTorus(w: TorusWindow) {
  if (!torusAt || (w.center === torusAt.center && w.bottom === torusAt.bottom)) return;
  torusAt = w;
  if (selNote) hold({ note: aroundNote(w, selNote) });
  if (pinAt) { const p = pinAt[0], q = aroundNote(w, p); pinAt = pinAt.map(([a, b]) => [a + q[0] - p[0], b + q[1] - p[1]] as Pt); }
  const isBlues = settings.mode === 'blues';
  if (isBlues) drawBluesMap(); else drawKeyMap();
  reseat(t => model.triangles.find(x => x.place.join() === around(w, t.place).join()));
  if (lastHome === settings.mode + mapRoot(...home)) lastFocus = isBlues ? bluesFit : handle.keyBox;   // (the key's part drawn a turn on: the next key slides from there)
  if (isBlues) paintBlues(); else paintSelection();
}
new MutationObserver(followSeam).observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
/** the same place on the map: on the torus and on the rings, a place and its copies are one */
const wrapped = (w: MapTriangle['place']) => onTorus() ? around(torusAt!, w).join() : tri(...w).map(p => (ringGeo ? ringGeo.wrap(p) : p).join()).sort().join('|');
const samePlace = (u: MapTriangle['place'], v: MapTriangle['place']) => u[0] === v[0] && wrapped(u) === wrapped(v);
/** fit the view when the map itself changes (a new home, or the other view) */
function fitOnce(focus: [number, number, number, number] = handle.keyBox) {
  const key = settings.mode + mapRoot(...home);     // a key and its relative minor: one map, no refit
  const kind = settings.mode + (onTorus() ? 'torus' : wayT === 1 ? 'rings' : 'way');
  // the map opens on what ⤢ shows (Zahid, 2026-12-15): in the Key view its top three rows, which hold the key's
  // seven notes and chords (U1, F16, F27); in the Blues, its chords and leads. Zooming out reaches the whole map.
  // Another key in the same view never refits, before or after the way to the circle: the zoom stays and the view
  // moves by as much as the key's region did, so the new key sits where the old one was (Zahid, F24, F26). The other
  // view (Key, Blues) opens as its ⤢ would show it (F28)
  // The move is a slide across the plane (Zahid, F34): every key's part has its own place on it, so the torus is drawn
  // round the new key at once, the old drawing fading out over it where it stood, and the view eases across, the halo
  // spanning both on the way so no empty page shows. On the rings the circle turns instead
  if (key !== lastHome) {
    if (seatedAt) seatedAt = lastKind === kind ? torusAt : null;   // (centered on a pick: the torus went along to the new key)
    if (lastFocus && lastKind === kind) {
      const dx = focus[0] - lastFocus[0], dy = focus[1] - lastFocus[1];
      if (kind.endsWith('rings') && lastTk !== null) { pz.shift(dx, dy); turnRings(ringTurnDeg(lastTk, keyMap().tk)); }
      else if (kind.endsWith('torus') && lastWindow && lastLayers && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        slideCover = [...(pz.sliding() && slideCover ? slideCover : []), ...lastWindow];
        handle.halo(slideCover); fadeOver(svg, lastLayers);
        pz.slide(dx, dy, () => { slideCover = null; setTimeout(() => { if (!slideCover) handle.halo(null); }); });   // (the plane's own halo again just after the last frame, not in it)
      } else pz.shift(dx, dy);
    } else {
      // (opened as ⤢ would show it, clear of the floating panel; what opens the panel now, in this same turn, counts too)
      clearRight = panelOver(); pz.fit(...resetView());
      viewFresh = true; requestAnimationFrame(() => { viewFresh = false; });
    }
  } else if (slideCover) handle.halo(slideCover);       // redrawn on the way (a pick)
  lastHome = key; lastKind = kind; lastFocus = focus; lastWindow = model.notes.map(n => [n.a, n.b] as Pt);
  lastLayers = kind.endsWith('torus') ? handle.layers() : null;
  lastTk = settings.mode === 'key' ? keyMap().tk : null;
}
/** On the rings a new key turns the circle (F34): drawn from where the old tonic stood, at 12 o'clock, and turned till
 *  the new one is there (a fifth is 30°). The names stay upright; at once where the system asks for less motion.
 *  The rings are drawn afresh each frame, as on the way to them (F23) */
let ringTurn = 0, turnRaf = 0, lastTk: number | null = null;
function turnRings(deg: number) {
  cancelAnimationFrame(turnRaf);
  const from = ringTurn + deg;
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) { ringTurn = 0; return; }
  const T = slideMs(Math.abs(from) / 180), t0 = performance.now();
  ringTurn = from; drawKeyMap(); svg.classList.add('sliding');
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / T), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    if (!(ringMode && wayT === 1 && settings.mode === 'key')) { ringTurn = 0; svg.classList.remove('sliding'); return; }   // the circle left meanwhile
    ringTurn = p < 1 ? from * (1 - e) : 0;
    if (p < 1) { drawKeyMap(); turnRaf = requestAnimationFrame(step); } else { svg.classList.remove('sliding'); draw(); }
  };
  turnRaf = requestAnimationFrame(step);
}
/** the window the view last showed (lattice points), and while a key slides, what the halo spans (F34) */
let lastWindow: Pt[] | null = null, slideCover: Pt[] | null = null;
/** the map drawn last: what fades out when the key changes (F39) */
let lastLayers: MapLayers | null = null;

// ---------------------------------------------------------------- the blues view
// Home is the blues' minor key, drawn on its relative major's map (A minor: C major's). On it: the three
// fundamentals' dominant 7ths, and as a layer the minor pentatonic, the fundamentals plus their 7th harmonics.
const bluesHome = () => bluesRoot(home[0]);
/** the blues' layers at this level: Beginner has the minor pentatonic only (no major one, no lead's fit) */
const bluesMajor = () => settings.major && settings.level !== 'beginner', bluesLead = () => settings.lead && settings.level !== 'beginner';
/** the ♭7 of a chord standing at p: a fifth and a minor 3rd on */
const sevAt = (p: Pt): Pt => [p[0] + 2, p[1] - 1];
/** where the three chords stand on the torus drawn */
let bluesAt: Pt[] = [];
function drawBluesMap() {
  // the notes are named as intervals from the blues' root against its major scale (1 ♭3 4 5 ♭7, 3, 6…),
  // the guitarist's system, as in the panel: unlike the key's degrees (3̂), it needs only the root
  const { flat } = keyMap(), w = seatTorus(flat), base = torusModel(flat, home[0], 'm', w);
  // one name per note, spelled from the root as the panel spells it, with its interval number (1 ♭3 4 5 ♭7 …)
  const m = model = { ...base, notes: base.notes.map(n => {
    const k = mod(fret([n.a, n.b]) - home[0], 12);
    return { ...n, names: [`${intervalNote(bluesRoot(home[0]), k)} (${INTERVALS[k]})`] };
  }),
  // (each chord by one name, spelled from the root as its notes and its panel are: F♯ is the VI in A, E♭m the i in
  // E♭, not D♯m: R7F1)
  triangles: base.triangles.map(t => ({ ...t, names: [bluesTriadNames(bluesRoot(home[0]), t.row.root, t.row.kind === 'm' ? 'm' : '')[0] + (t.row.kind === 'm' ? 'm' : '')] })) };
  svg.setAttribute('aria-label', `Blues in ${bluesHome()} on the map`);
  const b = blues(bluesHome()), n = flat.notes.find(x => x.root)!, [ta, tb] = turnOf(flat, w), R: Pt = [n.a + ta, n.b + tb];
  const at = (step: number): Pt => [R[0] + step, R[1]], on = (p: Pt) => aroundNote(w, p), runs = (rs: Pt[][]) => rs.flatMap(r => aroundRun(w, r));
  // a click on one of the three chords picks it out (its panel: the form, its moves); any other chord or a note
  // gets the Key view's panel, read in the blues' minor key, with what it is in the blues on top
  handle = renderMap(svg, m, enc(), { ...BARE, menu: mapMenu, add: n => { const c = readName(n); if (c) takeChords([c]); }, torus: true, level: settings.level, oneName: ns => ns[0], numeralAs: bluesNumeral }, (t, click) => {
    const i = b.chords.findIndex(x => pcOf(x.root) === t.row.root && t.row.kind === '');
    if (i < 0) { pickTri(t, click); return; }
    if (click && toHeld(click, readName(b.chords[i].name))) return;
    if (building === 'to') { setTo(b.chords[i].name); return; }
    if (i === bluesChord && click && (building || click.detail > 1)) return;
    pickThree(i !== bluesChord || !click ? i : null);
  }, pickNote);
  drawSeams();
  const roots = [-1, 0, 1].map(at);                              // IV ← I → V along the fifths
  // the lead's notes on the map: the fundamentals (D A E) and the ♭7s they reach (C G D), as in the pentatonic layer
  const cur = b.chords[bluesChord ?? 0], deg = [['4', '1', '5'], ['♭3', '♭7', '4']] as const;
  // (the harmonic numbers are Advanced; before that a note fits ✓ or rubs X)
  const lead = bluesLead() ? [roots, roots.map(sevAt)].flatMap((run, k) => run.map((pt, i) => {
    const n = b.note(deg[k][i]), h = fitOver(n, cur), mark = markOver(n, cur);
    return { pt: on(pt), label: h ? (settings.level === 'advanced' ? String(h) : '✓') : mark === 'blue' ? '~' : 'X', mark };
  })) : null;
  const majorPts: Pt[][] = [[0, 1, 2].map(at), [[R[0] - 1, R[1] + 1], [R[0], R[1] + 1]]];   // A E B; F♯ C♯
  // (each piece of it once, at its place on the torus drawn; the view is fitted to it whole, on the turn it opens in)
  bluesAt = b.chords.map(x => { const [, p, q] = around(w, ['up', ...at(x.step)]); return [p, q]; });
  bluesFit = handle.blues({
    chords: b.chords.map((x, i) => ({ root: bluesAt[i], name: x.name, numeral: x.numeral, current: i === (bluesLead() ? bluesChord ?? 0 : bluesChord) })),
    pentatonic: settings.penta ? runs([roots, roots.map(sevAt)]) : null,
    major: bluesMajor() ? runs(majorPts) : null,
    lead,
    fit: [...b.chords.flatMap(x => { const p = at(x.step); return [...tri('up', ...p), sevAt(p)]; }), ...roots, ...roots.map(sevAt), ...majorPts.flat()],
  });
}
/** what is picked in the Blues, and the move shown, on the map alone */
/** the Blues view's panel: with the page where it opens in that view, else a moment after it; drawn when it has come */
let bluesTexts: typeof import('./bluesPanel') | null = null; { const get = () => void import('./bluesPanel').then(m => { bluesTexts = m; if (settings.mode === 'blues') draw(); }); if (settings.mode === 'blues' || document.readyState === 'complete') get(); else addEventListener('load', get, { once: true }); }
function paintBlues() {
  if (typed) { handle.select(null); handle.chord(typedShape(typed), 'pick', pinAt); }
  else if (selNote) handle.selectNote(selNote);
  else if (selected) handle.select({ place: selected.place, name: triName(selected), edges: [] });
  // the chord picked is drawn as the Key view draws one, whole: its ♭7 ringed and joined too (F216)
  else if (bluesChord !== null) { const [x, y] = bluesAt[bluesChord], c = readName(blues(bluesHome()).chords[bluesChord].name)!; handle.select(null); handle.chord(typedShape(c), 'pick', c.shape.map(([da, db]): Pt => [x + da, y + db])); }
  if (shownPv) paintMove(shownPv);
}
let homeChord: number | null = null;
function drawBlues() {
  noLook();
  drawBluesMap();
  reseat(t => model.triangles.find(x => samePlace(x.place, t.place)));
  // (the chord chosen, and with one in "To" the way there: the panel's parts are the Key view's, what they say the blues')
  const src = sourceChord(), to = pairTo(src), root = bluesHome();
  if (src && (to || bluesChord === null)) renderPick(src, { one: c => {
    const own = selected && c === src ? triangleOf(selected) : null, bn = selected && own ? bluesTriadNames(root, selected.row.root, own.kind) : null;
    if (own && bn && chordInBlues(root, bn[0], own.kind, bn).role) bluesTexts?.renderBluesTriad(pickPane, root, bn[0] + own.kind, qualityName(own), bn[0], own.kind, bn, () => select(null)); else bluesTexts?.renderBluesChord(pickPane, root, c, settings.level);
  }, way: (a, b) => bluesTexts?.renderBluesWay(pickPane, root, a, b, settings.level, takeChords) });
  else { pairOn = false; if (selNote) { const { name: nm, alt } = noteNames(selNote); bluesTexts?.renderBluesNote(pickPane, root, nm, alt, () => selectNote(null), settings.level); } }
  paintBlues();
  showCard(baseChord());
  const pick = typed ? 'typed ' + typed.name : selected ? selected.place.join() : selNote ? 'n' + selNote.join() : to ? 'way ' + src!.name : '';
  if (!pick && bluesChord !== homeChord) readAt.home = panel.scrollTop = 0;      // (another chord of the three: its panel from the top)
  homeChord = bluesChord;
  followPick(pick, `blues ${home.join()}|${pick}|${to ? part : ''}`);
  syncBluesBar();
  // fit the blues' own region (its chords, their ♭7s, both pentatonics' notes), each note whole (F16); zooming out
  // still reaches the whole map
  fitOnce(bluesFit ?? undefined);
  showBluesLegend();
  followTo(); remember();
  requestAnimationFrame(syncAddress);
}
/** home's own view, in its tab: the key's (or the mode's), or the blues' */
function drawHomePane() {
  if (settings.mode !== 'blues') { renderKeyPanel(homePane, keyOf(), keyName(), settings.level, keyEv); return; }
  const b = blues(bluesHome());
  bluesTexts?.renderBlues(homePane, { root: bluesHome(), relMajor: spellUp(bluesHome(), 2, 3), chord: bluesChord, bar: bluesBarIdx, lead: bluesLead(), level: settings.level }, {
    bar: i => { const c = b.chords.indexOf(b.form[i]); if (bluesBarIdx === i) pickThree(null); else pickThree(c, i); },
    preview: p => { if (p) showMove(p); else endLook(); }, take: takeChords, form: xs => { composer.takeBars(xs); flashComposer(); }, sound: bluesSound,
  });
}
const pentaBtn = H('button', { type: 'button', class: 'toggle' }, H('i', { 'aria-hidden': 'true' }), 'Minor pentatonic');
pentaBtn.addEventListener('click', () => { settings.penta = !settings.penta; save(); draw(); });
const majorBtn = H('button', { type: 'button', class: 'toggle' }, H('i', { 'aria-hidden': 'true' }), 'Major pentatonic');
majorBtn.addEventListener('click', () => { settings.major = !settings.major; save(); draw(); });
const leadBtn = H('button', { type: 'button', class: 'toggle' }, H('i', { 'aria-hidden': 'true' }), 'Lead over the chord');
leadBtn.addEventListener('click', () => { settings.lead = !settings.lead; save(); draw(); });
const chordSeg = H('div', { class: 'seg', role: 'group', 'aria-label': 'Chord under the lead' });
bluesBar.append(H('span', { class: 'tg' }, pentaBtn, info('pentatonic')), H('span', { class: 'tg' }, leadBtn, info('fit')), chordSeg, H('span', { class: 'tg' }, majorBtn, info('majorPentatonic')));
function syncBluesBar() {
  pentaBtn.setAttribute('aria-pressed', String(settings.penta));
  majorBtn.setAttribute('aria-pressed', String(settings.major));
  leadBtn.setAttribute('aria-pressed', String(settings.lead));
  chordSeg.hidden = !bluesLead();
  // Beginner: the minor pentatonic alone; the major one and the lead's fit come later
  for (const b of [majorBtn, leadBtn]) (b.closest('.tg') as HTMLElement).hidden = settings.level === 'beginner';
  chordSeg.replaceChildren(...blues(bluesHome()).chords.map((x, i) => {
    const btn = H('button', { type: 'button', 'aria-pressed': String(i === (bluesChord ?? 0)) }, H('b', {}, x.name), ` ${x.numeral}`);
    btn.addEventListener('click', () => pickThree(i));
    return btn;
  }));
}
function showBluesLegend() {
  const r = bluesHome(), b = blues(r), items: Node[] = [
    // (a blues in A is not in A minor: its home is A, drawn on A minor's map; B11)
    item(swatch(homeStar(14, 13, 15)), `home: ${r}, drawn on ${r} minor’s map`),
    // (the ♭7's line as the map draws it: dotted, the minor 3rd's mark, except at Beginner, where every line is solid)
    item(swatch(S('polygon', { points: '3,14 10,2 17,14', fill: MAJOR_FILL, stroke: 'var(--map-ink)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
      S('line', { x1: 17, y1: 14, x2: 25, y2: 4, stroke: 'var(--map-ink)', 'stroke-width': 2.6, 'stroke-linecap': 'round', ...(settings.level === 'beginner' ? {} : { 'stroke-dasharray': '0 4.5' }) })),
      settings.level === 'beginner' ? 'a dominant 7th: its major triad, and the line out to the ♭7' : 'a dominant 7th: its major triad, and the dotted minor 3rd out to the ♭7'),
  ];
  if (settings.penta) items.push(item(swatch(S('line', { x1: 5, y1: 8, x2: 23, y2: 8, stroke: '#2563eb', 'stroke-opacity': 0.22, 'stroke-width': 9, 'stroke-linecap': 'round' }),
    S('circle', { cx: 5, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#2563eb', 'stroke-width': 1.6 }), S('circle', { cx: 23, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#2563eb', 'stroke-width': 1.6 })),
    `the ${r} minor pentatonic: the three roots ${[1, 0, 2].map(i => b.chords[i].root).join(' ')} and their ♭7s ${[1, 0, 2].map(i => b.chords[i].tones[3]).join(' ')}`));
  if (bluesLead()) {
    const badge = (col: string, t: string) => swatch(S('circle', { cx: 14, cy: 8, r: 7, fill: col }),
      S('text', { x: 14, y: 11.5, 'font-size': 10, 'font-weight': 700, fill: '#fff', 'text-anchor': 'middle' }, t));
    const adv = settings.level === 'advanced';
    items.push(item(badge('#15803d', adv ? '3' : '✓'), `fits ${b.chords[bluesChord ?? 0].name}${adv ? ': the note’s harmonic number' : ''}`), ...((bluesChord ?? 0) !== 1 ? [item(badge('#1d4ed8', '~'), 'the blue note: the ♭3 against the chord’s 3, rubbed on purpose')] : []), item(badge('#c2410c', 'X'), 'rubs: a note to bend from'));
  }
  if (bluesMajor()) items.push(item(swatch(S('line', { x1: 5, y1: 8, x2: 23, y2: 8, stroke: '#db2777', 'stroke-opacity': 0.2, 'stroke-width': 9, 'stroke-linecap': 'round' }),
    S('circle', { cx: 5, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#db2777', 'stroke-width': 1.6 }), S('circle', { cx: 23, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#db2777', 'stroke-width': 1.6 })),
    `the ${r} major pentatonic: ${MAJOR_PENTA.map(f => intervalNote(r, f)).join(' ')}, borrowed over ${b.chords[0].name}`));
  items.splice(1, 0, ...majorMinorKeys(false));
  if (settings.level !== 'beginner') items.push(...EDGES.map(e => item(edgeSwatch(e), e[5])));
  items.push(edgeKey());
  legend.replaceChildren(legendTitle(), H('div', { class: 'keys' }, ...items));
}

function setHome(h: KeyHome, mode?: ModeName) {
  queueMicrotask(syncChordList);
  const stays = mapRoot(...h) === mapRoot(...home), reading = pane;
  // (the chord chosen, or the note, stays chosen, heard from the new home: F245. To the relative key or a mode the map stays too, and
  // the very triangle; to any other, the chord's place nearest the new home)
  const was = stays || replaying ? null : chosen(), note = stays || replaying || was || !selNote ? null : fret(selNote), way = toIn.value;
  if (!stays) { hold(typed && { typed }); pinAt = null; }
  const moveAt = () => stays && settings.mode === 'key' ? panel.querySelector<HTMLElement>('[data-move][aria-pressed="true"]')?.dataset.move : undefined, shown = moveAt();
  place = { key: h, ...(mode ? { mode } : {}) }; home = homeAt(place);
  if (settings.mode === 'blues' && h[0] !== settings.bluesRoot) { settings.bluesRoot = h[0]; save(); }
  try { history.replaceState(null, '', `#${placeId(place)}`); } catch { /* the browser limits how often */ }
  syncPicker(); draw();
  if (was && settings.mode === 'blues' && (was.notes.length > 3 || blues(bluesHome()).chords.some(x => x.name === was.name))) { chooseChord(was); if (way) setTo(way); }
  else if (!stays && !typed && (was || note !== null)) {
    const [, x, y] = model.triangles.find(t => t.home)?.place ?? ['up', 0, 0], t = was && nearest(was.root, was.formula[1] === '♭3' ? 'm' : '', x, y);
    if (t) { select(t); if (way) setTo(way); }
    else if (note !== null) { const n = model.notes.filter(q => fret([q.a, q.b]) === note).sort((u, w) => Math.hypot(u.a - x, u.b - y) - Math.hypot(w.a - x, w.b - y))[0]; if (n) selectNote([n.a, n.b]); }
  }
  composer.draw();
  // (the move shown stays too, named from the new home, where it is one of the chord's moves there: D6)
  const row = shown && !moveAt() ? [...panel.querySelectorAll<HTMLElement>('[data-move]')].find(e => e.dataset.move === shown) : null;
  if (row) { row.hidden = false; row.click(); }
  if (was || note !== null) setPane(reading);      // (nothing new was picked: the page being read stays in front)
}

// ---------------------------------------------------------------- the selected chord
// the home's name as the view names it: the Blues view picks its root from its own row (E♭, A♭), where the minor-key
// row says D♯ and G♯; everything on a blues screen is spelled from the blues' root (findings RSB1, RSA3)
/** a mode's button on the neck: that mode is home (0 Ionian and 5 Aeolian are the major and the minor key, one state with them, D6) */
function chooseMode(i: number) {
  const own = place.key[1] ? 5 : 0, m = MODE_NAMES.find(x => MODE[x].at === i);
  if (i === own || m) setHome(place.key, i === own ? undefined : m);
  else setHome([homeUp(mapRoot(...place.key), i ? 9 : 0), i ? 'm' : '']);   // (C Ionian from A minor: C major)
}
const homeTonic = () => settings.mode === 'blues' ? bluesRoot(home[0]) : tonicName(...home);
const keyName = () => home[2] ? homeCalled(...home) : `${homeTonic()} ${home[1] ? 'minor' : 'major'}`;
const keyOf = (): Key => ({ tonic: homeTonic(), kind: home[1], ...(home[2] ? { mode: home[2] } : {}) });
const homeName = () => homeTonic() + home[1];
// (on the whole torus, flat or bent into the circle, a chord is read at its place in the key's own part of the map, whichever copy is picked: the key
// decides its spelling, D4; torusOff is the way from there to the copy)
const ownPlace = (t: MapTriangle) => keyMap().flat.triangles.find(u => !u.faded && u.row === t.row)?.place ?? t.place;
const torusOff = (t: MapTriangle): Pt => { const o = ownPlace(t); return [t.place[1] - o[1], t.place[2] - o[2]]; };
const triangleOf = (t: MapTriangle): Triad => triadAt(...ownPlace(t));
/** the one name of a triangle's chord in the Key view: the one the map draws large, A and not B𝄫 (F254); a root the user typed
 *  is kept as typed (SPELL-1) */
const triName = (t: MapTriangle): string => {
  // (in the blues spelled from its root, as its panel is: F♯ is the VI in A, R7F1)
  if (settings.mode === 'blues') { const k = triangleOf(t).kind as '' | 'm'; return bluesTriadNames(bluesHome(), t.row.root, k)[0] + k; }
  const own = triadName(triangleOf(t));
  if (asSong && own !== asSong.name && asSong.notes.length === 3 && !asSong.bass && pcOf(asSong.root) === t.row.root && triadQ(asSong) === t.row.kind || asSong?.name === own) return asSong!.name;
  return wrote && readName(chordIn.value)?.name === own ? own : calledIn(own, keyOf());
};
// in the blues a chord or a note replaces the one of the three picked out, and the whole view redraws
// a pick on the map (or in the panel) puts its name in the chord box (fillBox, F143). Typing a plain triad picks its
// triangle, as a click would, and leaves the box as typed
let fromTyping = false, wrote = false;
// a chord gone to from a move: drawn where the move showed it, until the box is typed in again
let pinAt: Pt[] | null = null;
const clearTyped = () => { if (!composerPicks) asSong = null; if (!fromTyping) { pinAt = null; wrote = false; chordIn.value = ''; chordIn.classList.remove('bad'); chordErr.replaceChildren(); } };
// (in the blues a new pick also clears a move's two chords from under the neck; B11)
// (a chord picked, from the panel or the box even the one already picked, is what the user wants to see: the neck turns to it, F77)
/** one of the blues' three chords (none: let go) */
function pickThree(i: number | null, bar: number | null = null) { clearTyped(); hold(i === null ? null : { three: i, bar }); draw(); }
function select(t: MapTriangle | null) { if (t && tour?.running() && !composerPicks) queueMicrotask(() => tour!.picked(triName(t))); pickedNow = !!t; clearTyped(); hold(t && { tri: t }); if (settings.mode === 'blues') { neckPair = null; draw(); } else { showSelection(); remember(); } }
/** a note's names as the map draws it where it was clicked (C♯ in a blues in A, G in E major), not the lattice's own
 *  spelling (D♭, F𝄪): the panel is titled by the name the user clicked */
// (Beginner: the one name the map draws, the key's or the fret's plain one: R7E6; the Blues view keeps its own)
const noteNames = (p: Pt) => {
  const n = model.notes.find(x => x.a === p[0] && x.b === p[1]), ns = n?.names ?? names(p);
  // (a key's own note is titled as the map draws it, by the key's spelling alone: G♯ in A minor; decision 21, RR2E15)
  return settings.mode === 'blues' ? shownNames(ns) : noteTitle(ns, fret(p), !!n?.used, settings.level, home);
};
function selectNote(p: Pt | null) { pickedNow = !!p; clearTyped(); hold(p && { note: p }); if (settings.mode === 'blues') { neckPair = null; draw(); } else { showSelection(); remember(); } }

// ---------------------------------------------------------------- back and forth
// Every chord (or note) gone to in the Key view is a stop on a trail: Back and Forward step along it, as a
// browser's do. A move only shown is not a stop; Go makes it one. Typing makes one stop per chord read, not one
// per key pressed. Fifty stops at most
type Stop = { home: string } & ({ kind: 'tri'; place: string; name: string } | { kind: 'typed'; text: string; at: Pt[] | null } | { kind: 'note'; p: Pt; name: string } | { kind: 'three'; i: number; name: string } | { kind: 'none' });
// (each view has a trail of its own: Back in the Blues never leaves it, F213)
let trail: Stop[] = [], stopAt = -1, replaying = false, typedAt = 0;
let otherTrail: { trail: Stop[]; stopAt: number } = { trail: [], stopAt: -1 };
function swapTrails() { const o = otherTrail; otherTrail = { trail, stopAt }; ({ trail, stopAt } = o); syncNav(); }
const stopName = (s: Stop) => s.kind === 'tri' || s.kind === 'three' ? s.name : s.kind === 'typed' ? s.text : s.kind === 'note' ? `the note ${s.name}` : 'nothing picked';
function current(): Stop {
  const h = placeId(place);
  if (typed) return { home: h, kind: 'typed', text: typed.name, at: pinAt };
  if (settings.mode === 'blues' && bluesChord !== null) return { home: h, kind: 'three', i: bluesChord, name: blues(bluesHome()).chords[bluesChord].name };
  if (selected) return { home: h, kind: 'tri', place: selected.place.join(), name: triName(selected) };
  if (selNote) return { home: h, kind: 'note', p: selNote, name: noteNames(selNote).name };
  return { home: h, kind: 'none' };
}
function remember() {
  if (replaying) return;
  const s = current(), last = trail[stopAt];
  if (last && JSON.stringify(last) === JSON.stringify(s)) return;
  if (s.kind === 'none' && !last) return;
  // a chord typed in a moment after the last one, still typing: the same stop, updated
  if (s.kind === 'typed' && last?.kind === 'typed' && Date.now() - typedAt < 1500) { trail[stopAt] = s; typedAt = Date.now(); syncNav(); return; }
  if (s.kind === 'typed') typedAt = Date.now();
  trail.splice(stopAt + 1, trail.length, s); stopAt = trail.length - 1;
  if (trail.length > 50) { trail.shift(); stopAt--; }
  syncNav();
}
function goStop(i: number) {
  const s = trail[i];
  if (!s) return;
  replaying = true;
  try {
    stopAt = i;
    if (s.home !== placeId(place)) { const p = placeOf(s.home); if (p) setHome(p.key, p.mode); }
    if (s.kind === 'tri') { const [k, a, b] = s.place.split(','); 
      // (a stop made on the map, gone back to on the circle: the chord, wherever it stands there)
      const root = fret(k === 'up' ? [+a, +b] : [+a, +b + 1]), like = model.triangles.filter(t => t.place[0] === k && t.row.root === root);
      select(like.find(t => samePlace(t.place, [k as 'up' | 'dn', +a, +b])) ?? like.find(t => !t.faded) ?? like[0] ?? null); }
    else if (s.kind === 'three') pickThree(s.i);
    else if (s.kind === 'typed') { chordIn.value = s.text; pinAt = s.at; readTyped(); }
    else if (s.kind === 'note') selectNote(aroundNote(onTorus() ? torusAt! : keyMap().win, s.p));
    else select(null);
  } finally { replaying = false; }
  syncNav();
}
function syncNav() {
  const b = trail[stopAt - 1], f = trail[stopAt + 1];
  (backBtn as HTMLButtonElement).disabled = !b; (fwdBtn as HTMLButtonElement).disabled = !f;
  backBtn.title = b ? `Back to ${stopName(b)}` : 'Back: nothing before this';
  fwdBtn.title = f ? `Forward to ${stopName(f)}` : 'Forward: nothing after this';
}
syncNav();
/** P, R or L: the reflected triangle if it is drawn, else the nearest drawn copy of that chord */
function follow(mv: Move) {
  const [da, db] = selected ? torusOff(selected) : [0, 0], to: MapTriangle['place'] = [mv.target.place[0], mv.target.place[1] + da, mv.target.place[2] + db], [, ta, tb] = to;
  const same = model.triangles.filter(t => t.row.root === pcOf(mv.target.names[0]) && t.row.kind === mv.target.kind);
  select(model.triangles.find(t => samePlace(t.place, to))
    ?? same.sort((u, w) => Math.hypot(u.place[1] - ta, u.place[2] - tb) - Math.hypot(w.place[1] - ta, w.place[2] - tb))[0] ?? null);
}
/** the drawn copy of a chord nearest a lattice place (a chord can appear more than once), unfaded first */
function nearest(name: string, kind: '' | 'm', a: number, b: number, spelled = false) {
  // spelled: only a copy whose root is written as the name is (a C♭ typed is not the map's B)
  // (or as the map draws it large: A, over the lattice's B𝄫)
  const ok = (t: (typeof model.triangles)[number]) => { if (t.row.root !== pcOf(name) || t.row.kind !== kind) return false;
    const own = triangleOf(t).names[0]; return !spelled || own === pretty(name) || calledIn(own + kind, keyOf()) === pretty(name) + kind; };
  const same = model.triangles.filter(t => ok(t) && !t.faded);
  const all = same.length ? same : model.triangles.filter(ok);
  return all.sort((u, w) => Math.hypot(u.place[1] - a, u.place[2] - b) - Math.hypot(w.place[1] - a, w.place[2] - b))[0] ?? null;
}
/** a chord named in the panel (a move into the selection): select its nearest copy */
function goChord(name: string, kind: '' | 'm') {
  const [, a, b] = selected?.place ?? ['up', 0, 0];
  select(nearest(name, kind, a, b));
}
/** go to a move's other chord: a major or minor triad is picked on the map (its copy nearest the selection), any
 *  other chord as if typed in */
function goTo(p: Preview) {
  // where the move showed it: that triangle, or that copy of the chord
  const at = shownPv?.name === p.name ? handle.moveAt() : null, ids = (q: Pt[]) => q.map(x => x.join()).sort().join('|');
  if (at && !p.shape && (p.quality === '' || p.quality === 'm')) {
    // (on the whole torus: the copy it was drawn on, round the seam if need be; past the top or bottom edge, the nearest)
    const [a, b] = at[0], want: MapTriangle['place'] = p.quality ? ['dn', a, b - 1] : ['up', a, b];
    const all = model.triangles.filter(t => t.row.root === pcOf(p.root) && t.row.kind === p.quality), d = (t: MapTriangle) => Math.hypot(t.place[1] - want[1], t.place[2] - want[2]);
    select(all.find(t => samePlace(t.place, want)) ?? all.sort((u, w) => d(u) - d(w))[0] ?? null);
  } else if (!p.shape && (p.quality === '' || p.quality === 'm')) {
    const t = at && model.triangles.find(u => !u.faded && ids(tri(...u.place)) === ids(at.slice(0, 3)));
    // (else, as when it is drawn faded: the drawn copy nearest it)
    if (t) select(t); else if (at) select(nearest(p.root, p.quality, at[0][0], at[0][1])); else goChord(p.root, p.quality);
  } else { chordIn.value = p.name; pinAt = at; readTyped(); }
}
/** a badge on the map shows its move as its row in the panel does: the row, found by its move, is pressed */
function showRow(key: string) {
  // (a row may write the chord by its other name, C♭ for the map's B: found then by its sound)
  const same = (k: string) => { const [dir, n] = k.split('|'), c = readName(n ?? ''); return c ? `${dir}|${pcOf(c.root)}|${c.name.slice(c.root.length)}` : k; };
  const b = panel.querySelector<HTMLElement>(`[data-move="${CSS.escape(key)}"]`) ?? [...panel.querySelectorAll<HTMLElement>('[data-move]')].find(e => same(e.dataset.move!) === same(key));
  if (!b) return false;
  b.hidden = false;     // (behind "N more": shown where it stands)
  b.click(); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return true;
}
/** a move from the panel, for the map: the other chord's shape on the lattice, and its voices as pitch classes */
const transitionView = (p: Preview): TransitionView => ({
  name: p.name, root: pcOf(p.root), shape: p.shape ?? latticeShape(p.quality), free: !!p.shape, notes: readName(p.name)?.notes, dir: p.dir, held: p.held.map(pcOf),
  moves: p.moves.map(v => ({ from: pcOf(v.from), to: pcOf(v.to), frets: v.frets })),
});
let shownFor = '';
let shownPv: BluesPreview | null = null;
/** the neck's two buttons for the move on show (source first), in the move's colors */
function pairInput() {
  const np = neckPair;
  if (!np) return undefined;
  // (from a chord of the song to another of it: that one in the song's shape too, F298)
  askOther(np.sel, np.other, composer.shapeOf(np.other, np.sel));
  const order: ('sel' | 'other')[] = np.srcFirst ? ['sel', 'other'] : ['other', 'sel'];
  return { items: order.map(r => ({ name: np[r].name, role: r, ...(r === 'other' && !np.own ? { close: closeMove } : {}) })), on: order.indexOf(np.on), arrow: np.arrow,
    pick: (i: number) => { np.on = order[i]; showCard(np[np.on]); } };
}          // the move shown on the map, to draw again on a redrawn map
/** a look that starts from the user's second chord, on its part of the panel (F189): that chord, and where the pair had drawn it.
 *  While it lasts the map shows it as the one picked; then the pair comes back */
let lookBase: TypedChord | null = null, lookAt: Pt[] | null = null;
const sameChord = (a: TypedChord | null, b: TypedChord | null) => !!a && !!b && pcOf(a.root) === pcOf(b.root) && a.name.slice(a.root.length) === b.name.slice(b.root.length);
function setLookBase(c: TypedChord | null) {
  const src = sourceChord(), to = pairTo(src), far = !!c && !!to && !sameChord(c, src) && sameChord(c, to);
  if (far) { if (!lookBase) lookAt = shownPv && isOwn(shownPv) ? handle.moveAt() : null; lookBase = to; }
  else if (lookBase) { lookBase = null; lookAt = null; shownPv = null; paintSelection(); }
}
let noteChord: Parameters<MapHandle['chord']>[0] = null;   // a note panel's chord, drawn from the note
/** a move on the map: its other chord, or its transition from the selection */
function paintMove(p: BluesPreview | null) {
  if (p && lookBase) { handle.select(null); handle.chord(typedShape(lookBase), 'pick', lookAt); }
  if (p?.away) { handle.transition(null); handle.chord({ name: p.name, root: pcOf(p.root), shape: latticeShape(p.quality), notes: readName(p.name)?.notes, dir: p.dir }, 'move'); }
  else handle.transition(p && transitionView(p));
}
const unpress = () => panel.querySelectorAll(SHOWN).forEach(b => b.setAttribute('aria-pressed', 'false'));
/** what is only looked at goes, wherever its ✕ is pressed: on the map's card or on the neck (F184) */
const closeMove = () => {
  panel.querySelectorAll('.bar.hl').forEach(b => b.classList.remove('hl'));
  endLook();
};
/** a chord shown by itself with nothing picked for a move to start from (F139) */
let shownAlone: TypedChord | null = null;
/** the box whose chord the map's clicks build (F143) */
let building: 'from' | 'to' | null = null;
/** a chord of a list clicked: the move between it and the chord at hand where they stand side by side, else the chord alone,
 *  on the map, the neck and a card with Go; what is picked stays (F139) */
function showListed(c: TypedChord | null, dir?: 'in' | 'out') {
  if (!c) { endLook(); return; }
  unpress(); shownAlone = null;
  const here = (pane === 'pick' && part === 'to' && pairTo(sourceChord())) || sourceChord();
  if (dir && here) { showMove(moveBetween(here, c, dir)); return; }
  showMove(null); setLookBase(here);
  // (beside a pick it is drawn as a move's other chord is, with no arrow)
  if (here) { shownPv = { name: c.name, root: c.root, ...lookOf(c), dir: 'out', held: [], moves: [], look: true }; paintMove(shownPv); neckPair = { sel: here, other: c, srcFirst: true, on: 'other', own: false, arrow: false }; }
  else { shownAlone = c; paintSelection(); }
  showCard(c);
  putCard(lineCard({ alone: c.name }, () => showListed(null), { name: c.name, act: () => chordEv.pick?.(c) }, undefined, here ? keepPair : undefined)); syncTo();
}
function putCard(card: HTMLElement) {
  lineSlot.replaceChildren(card); foldable(card); draggable(card);
  requestAnimationFrame(() => { moveCard(0, 0); showOther(); handle.retag(); });   // a card of another size keeps the place, inside the map
}
/** the two chords looked at become the user's own two, in the boxes, and the panel turns to the way between them (F189) */
function keepPair() {
  const np = neckPair; if (!np) return;
  const [a, b] = np.srcFirst ? [np.sel, np.other] : [np.other, np.sel], src = sourceChord(), at = np.srcFirst ? lookAt?.[0] : handle.moveAt()?.[0];
  toNote = null; toIn.value = b.name; pairOn = false; pickedNow = true;
  if (src && a.name === src.name) showAgain(); else goNamed(a.name, at);
}
/** a move picked in the panel: drawn on the map, and as a line diagram in a card on it */
function showMove(p: BluesPreview | null) {
  const alone = shownAlone; shownAlone = null; if (!p && alone) paintSelection();
  setLookBase(p?.here ? readName(p.here.name) : null);
  shownPv = p;
  syncTo();
  // a move into the selection is drawn from it; a ii–V into the chord before it (the blues), as its shape alone
  paintMove(p);
  // the neck stays on the selection; the move's two chords, side by side over it, turn it to the other and back
  const selC = p?.here ? readName(p.here.name) : null, othC = p ? readName(p.name) : null;
  neckPair = selC && othC ? { sel: selC, other: othC, srcFirst: p!.dir !== 'in', on: 'sel', own: isOwn(p), arrow: true } : null;
  showCard(neckPair ? neckPair.sel : p ? p.name : baseChord());
  // (the user's own two have their part of the panel, which says all of this and more: the card is for looks, F189)
  if (!p || !p.here || neckPair?.own) { lineSlot.replaceChildren(); showOther(); return; }
  const other = { name: p.name, root: p.root, quality: p.quality };
  const [src, dst] = p.dir === 'in' ? [other, p.here] : [p.here, other];
  // a note the move adds (C → Cadd9: D) or drops, which no voice leads to or from: on the card with no arrow
  const pcs = (nm: string) => readName(nm)?.notes ?? [], into = new Set([...p.held, ...p.moves.map(v => v.to)].map(pcOf)),
    outOf = new Set([...p.held, ...p.moves.map(v => v.from)].map(pcOf));
  const added = pcs(dst.name).filter(n => !into.has(pcOf(n))), dropped = pcs(src.name).filter(n => !outOf.has(pcOf(n)));
  // (its line is the first of what the panel's part would say)
  const [s, d] = [src, dst].map(x => readName(x.name)), say = !s || !d ? '' : settings.mode === 'key' ? wayLine(s, d, chordCtx(null, null), settings.level) : (w => [w?.nums, w?.head].filter(Boolean).join(' · '))(bluesTexts?.bluesWay(bluesHome(), s, d, settings.level));
  const card = lineCard({ src, dst, held: p.held, moves: p.moves, added, dropped }, closeMove, !p.away ? { name: p.name, act: () => { const c = neckPair?.other; if (c && c.name !== p.name) goNamed(c.name, handle.moveAt()?.[0]); else goTo(p); } } : undefined, say, neckPair ? keepPair : undefined);
  // Intermediate up: how far the move goes, by both measures (F148)
  if (settings.level !== 'beginner') {
    const uniq = (nm: string) => [...new Set(pcs(nm).map(pcOf))], d = distances(uniq(src.name), uniq(dst.name));
    let foot = card.querySelector('.lc-foot'); if (!foot) { foot = H('div', { class: 'lc-foot' }); card.append(foot); }
    foot.prepend(H('span', { class: 'lc-dist' }, H('b', {}, `VL ${d.vl}`), info('vl'), H('b', {}, `TD₁₂ ${d.td12.toFixed(2)}`), info('td')));
  }
  putCard(card);
}
/** the other chord may stand past the edge of the view (a tritone substitute, a row above), or either chord under the
 *  move's card at the map's top right (F150): the view slides just enough */
function showOther() {
  const q = handle.moveAt();
  if (!q || !onTorus()) return;
  const ps = q.map(Pflat), pad = 0.45, xs = ps.map(v => v[0]), ys = ps.map(v => v[1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  const card = !cardAt.x && !cardAt.y ? lineSlot.firstElementChild?.getBoundingClientRect() : undefined;
  const was = clearRight; clearRight = panelOver(); pz.show([x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y], card && { over: card, boxes: handle.moveBoxes() }); clearRight = was;
}
// the transition card starts at the map's top right, under its buttons (F150), clear of the floating panel; dragged by its head, it keeps its place
// for the next one, always inside the map
let cardAt = { x: 0, y: 0 };
function moveCard(dx: number, dy: number) {
  const card = lineSlot.firstElementChild as HTMLElement | null;
  if (!card) return;
  const wrap = lineSlot.parentElement!.getBoundingClientRect();
  lineSlot.style.right = panelOver() ? `${panelOver() + 10}px` : '';
  const r = card.getBoundingClientRect();
  const home = { left: r.left - cardAt.x, top: r.top - cardAt.y };   // where it sits undragged
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  cardAt = { x: clamp(cardAt.x + dx, wrap.left + 4 - home.left, wrap.right - 4 - r.width - home.left),
    y: clamp(cardAt.y + dy, wrap.top + 4 - home.top, wrap.bottom - 4 - r.height - home.top) };
  lineSlot.style.transform = `translate(${cardAt.x}px, ${cardAt.y}px)`;
}
new MutationObserver(() => requestAnimationFrame(() => moveCard(0, 0))).observe(document.documentElement, { attributeFilter: ['class'] });   // the book opens or closes
/** the card folds to its head (the move's name), and stays so for the next moves (F101). Its chevron stays under the
 *  pointer: the card keeps its top, and open again it is moved only as far as it needs to be whole in the map */
function foldable(card: HTMLElement) {
  const b = H('button', { type: 'button', class: 'lc-fold' });
  const sync = () => {
    card.classList.toggle('folded', settings.moveFolded);
    b.replaceChildren(chevronV(settings.moveFolded)); b.setAttribute('aria-expanded', String(!settings.moveFolded));
    b.title = settings.moveFolded ? 'Open the move' : 'Fold the move to its name'; b.setAttribute('aria-label', b.title);
  };
  b.addEventListener('click', () => {
    const top = card.getBoundingClientRect().top;
    settings.moveFolded = !settings.moveFolded; save(); sync();
    moveCard(0, top - card.getBoundingClientRect().top);
  });
  card.querySelector('.lc-head b')!.after(b); sync();   // at the head's right, the end the card is held by (F150): a narrower card leaves it where it is
}
function draggable(card: HTMLElement) {
  const head = card.querySelector<HTMLElement>('.lc-head')!;
  head.addEventListener('pointerdown', e => {
    if ((e.target as Element).closest('button') || e.button !== 0) return;
    e.preventDefault();
    head.setPointerCapture(e.pointerId);
    let lx = e.clientX, ly = e.clientY;
    const move = (ev: PointerEvent) => { moveCard(ev.clientX - lx, ev.clientY - ly); lx = ev.clientX; ly = ev.clientY; };
    const up = () => { head.removeEventListener('pointermove', move); head.classList.remove('dragging'); };
    head.classList.add('dragging');
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up, { once: true });
    head.addEventListener('pointercancel', up, { once: true });
  });
}
const chordCtx = (triad: Triad | null, row: Row | null): ChordCtx =>
  ({ key: keyOf(), keyName: keyName(), homeName: homeName(), triad, row });
/** the key's own view, with nothing picked (F99, PANEL-6): its chords are picked from it, and another key made home */
const keyEv: KeyEvents = { take: takeChords, show: showListed, sound: c => soundChord(c), pick: c => chordEv.pick?.(c), home: k => setHome([homeRoot(k), k.kind]) };
const chordEv: ChordEvents = { preview: p => p ? showMove(p) : endLook(), close: () => select(null), go: p => goTo(p), take: takeChords, show: showListed,
  sound: soundChord, pick: c => goTo({ name: c.name, root: c.root, quality: '', shape: !c.bass && (c.type?.sym === '' || c.type?.sym === 'm') ? undefined : c.shape, ...(!c.bass && c.type?.sym === 'm' ? { quality: 'm' as Quality } : {}), dir: 'out', held: [], moves: [] }) };
/** a chord of a progression as it sounds: drawn on the map and the neck; null: what was picked comes back */
function soundChord(c: TypedChord | null) {
  if (c) { unpress(); noLook(); handle.select(null); handle.chord(typedShape(c), 'pick', null); showCard(c); }
  else { paintSelection(); showCard(baseChord()); followTo(); }
}
/** a note's pure pitch, for the Advanced note panel, from the lattice point clicked (notes.ts, `purePitch`) */
function pureLines(p: Pt, nm: string): string[] {
  const root = model.notes.find(n => n.root);
  // the rings close only in 12-TET (twelve fifths are one place): a position is no single pure pitch (RB4)
  // (where the point's lattice name is not the one clicked, purePitch says so: RR2E7)
  if (!root || ringGeo) return [];
  if (onTorus()) { const q = aroundNote(keyWindow(keyMap().flat), p), h = keyMap().flat.notes.find(n => n.root)!; return purePitch(q[0] - h.a, q[1] - h.b, tonicName(...home), nm); }
  return purePitch(p[0] - root.a, p[1] - root.b, tonicName(...home), nm);
}
/** the selection on the map (and the move shown, or the note's chord): on its own after a redraw of the map alone */
function paintSelection() {
  if (settings.mode === 'blues') { paintBlues(); return; }
  if (typed) {
    // (its half-step moves are rows in the panel, not marks on the map: F109)
    handle.select(null);
    handle.chord(typedShape(typed), 'pick', pinAt);
  } else if (selNote) {
    handle.selectNote(selNote);
    if (noteChord) handle.chord({ ...noteChord, notes: readName(noteChord.name)?.notes });
  } else if (selected) {
    const tr = triangleOf(selected), off = torusOff(selected), said = spelledAs(tr, readName(triName(selected))!.root), as = (x: Triad) => spelledAs(x, readName(calledIn(triadName(x), keyOf()))!.root);
    handle.select({
      place: selected.place, name: triName(selected),
      edges: moves(tr).map(m => ({ edge: m.edge.map(([a, b]) => [a + off[0], b + off[1]]) as [Pt, Pt], label: m.key, tip: moveTip(said, { ...m, target: as(m.target) }), show: () => { if (pairOn && part !== 'from' || !showRow(`out|${triadName(as(m.target))}`)) { const x = readName(triadName(as(m.target))), src = sourceChord(); if (pairOn && x && src) { unpress(); showMove(moveBetween(src, x, 'out')); } else follow(m); } }, go: () => follow(m) })),
    });
  } else { handle.select(null); handle.chord(shownAlone && typedShape(shownAlone), 'pick', null); }
  if (shownPv) paintMove(shownPv);
}
// ---- the user's two chords in the panel (F189): the first, the way to the second, the second, a part each while "to" holds a
// chord. Writing it opens the way; after that the open part stays, whatever chord is chosen
type Part = 'from' | 'way' | 'to';
let part: Part = 'from', pairOn = false;
/** the chord in "to", where the panel has two chords to tell of */
const pairTo = (src: TypedChord | null): TypedChord | null => { const c = src && toChord(); return c && c.name !== src!.name ? c : null; };
/** what is chosen shown again, panel and all */
const showAgain = () => { if (settings.mode === 'blues') draw(); else showSelection(); };
function renderPick(c: TypedChord, how: ChordCtx | { one(c: TypedChord): void; way(a: TypedChord, b: TypedChord): void }) {
  const to = pairTo(c);
  if (to && !pairOn) part = 'way';
  pairOn = !!to; pickPane.dataset.chord = c.name;
  if ('one' in how) { if (to && part === 'way') how.way(c, to); else how.one(to && part === 'to' ? to : c); }
  else if (!to || part === 'from') renderChordPanel(pickPane, c, how, settings.level, chordEv);
  else if (part === 'way') renderWay(pickPane, c, to, how, settings.level, chordEv);
  else {
    const f = to.formula.join(' '), t = f === '1 3 5' || f === '1 ♭3 5' ? to.bass ? null : nearest(to.root, f === '1 3 5' ? '' : 'm', ...(selected ? [selected.place[1], selected.place[2]] : [0, 0]) as Pt, true) : null;
    renderChordPanel(pickPane, to, t ? chordCtx(spelledAs(triangleOf(t), to.root), t.row) : chordCtx(null, null), settings.level, chordEv);
  }
  if (!to) return;
  const tab = (p: Part, title: string, ...kids: (Node | string)[]) => { const b = H('button', { type: 'button', role: 'tab', 'aria-selected': String(part === p), 'data-part': p, title }, ...kids);
    b.addEventListener('click', () => { if (part !== p) { part = p; pickedNow = true; showAgain(); } }); return b; };
  const A = () => H('span', { class: 'mv-from' }, c.name), B = () => H('span', { class: 'mv-to' }, to.name);
  pickPane.prepend(H('div', { class: 'ds-tabs way-tabs', role: 'tablist', 'aria-label': 'Your two chords' }, tab('from', `${c.name}, on its own and in the key`, A()), tab('way', `The way from ${c.name} to ${to.name}`, A(), ' → ', B()), tab('to', `${to.name}, on its own and in the key`, B())));
}
/** a note's panel: with the page where the address opens it on a note, else a moment after it; drawn when it has come */
let notePart: typeof import('./notePanel') | null = null; { const get = () => void import('./notePanel').then(m => { notePart = m; if (selNote && settings.mode === 'key') showSelection(); }); if (/[?&]note=/.test(location.search) || document.readyState === 'complete') get(); else addEventListener('load', get, { once: true }); }
/** nothing is only looked at any more: no move, no other chord beside the one at hand */
function noLook() { lineSlot.replaceChildren(); shownPv = null; shownAlone = null; noteChord = null; neckPair = null; lookBase = null; lookAt = null; }
function showSelection() {
  noLook();
  requestAnimationFrame(syncAddress);
  const t = selected, tr = t ? triangleOf(t) : null;
  // a new chord, note or key starts at the top of its tab; a redraw of the same one keeps its scroll
  const pick = typed ? 'typed ' + typed.name : tr ? tr.names.join() + tr.kind : selNote ? 'note ' + selNote.join() : ''; if (!typed && !tr) delete pickPane.dataset.chord;
  const follow = () => followPick(pick, `${home.join()}|${pick}|${tr || typed ? pairTo(sourceChord()) ? part : '' : ''}`);
  if (typed) {   // a chord typed in the toolbar: drawn on the map from the tonic, its own panel
    const c = typed;
    renderPick(c, chordCtx(null, null)); follow();
    paintSelection();
    showCard(typed); followTo();
    return;
  }
  if (selNote) {   // a note: its own panel; a chord row draws the chord on the map from it
    const { name: nm, alt } = noteNames(selNote);
    notePart?.renderNotePanel(pickPane, nm, alt, keyDegree(nm, ...home), keyOf(), keyName(),
      { chord: c => { noteChord = c; handle.chord(c && { ...c, notes: readName(c.name)?.notes }); showCard(c?.name ?? null); }, close: () => selectNote(null) }, settings.level, pureLines(selNote, nm)); follow();
    paintSelection();
    showCard(null); syncTo();
    return;
  }
  const picked = t ? triName(t) : '';
  const rc = tr && readName(picked);
  if (!t || !tr || !rc) {
    follow();
    handle.select(null); showCard(null); syncTo(); return;
  }
  renderPick(rc, chordCtx(spelledAs(tr, rc.root), t.row)); follow();
  paintSelection();
  showCard(picked); followTo();
}

// ---------------------------------------------------------------- one chord on display
// One chord is shown at a time: typed in the toolbar, clicked on the map, or picked in the panel (a move, a row, an
// upper triad). The neck under the map follows it, and whatever put it there is outlined in the map's
// chord color: the Chord box or the row (a chord clicked on the map is marked there already).
/** what a lit chord is in the home key, for the map (F91, F100): as its panel reads it. Beginner has no numeral for a chord
 *  from outside (decision 25), and one plain word */
function tellChord(name: string) {
  const c = readName(name);
  if (!c) return null;
  const key = keyOf(), b = settings.level === 'beginner', k = keySpelling(c, key, settings.level) ?? c, j = jobIn(k, chordCtx(null, null), settings.level), word = outsideWord(k, j, key);
  // (a note's number is the same at every level, F386: Beginner's panel keeps the one name, the map has the key's under it)
  return { notes: c.notes, written: keySpelling(c, key)?.notes ?? null, num: b && word ? '' : j?.num ?? '', word: b && word ? 'outside' : word };
}
/** what lies over the map: the strip of its buttons, the neck, a move's card, a book open there (a tag keeps clear of it, F141) */
const overMap = () => { const r = svg.getBoundingClientRect();
  return [new DOMRect(r.left, r.top, r.width, topRoom()), ...[dock, lineSlot.firstElementChild, floats() ? rightCol : null].flatMap(e => e ? [e.getBoundingClientRect()] : [])]; };
new ResizeObserver(() => requestAnimationFrame(() => { if (settings.mode === 'key') handle?.retag(); })).observe(dock);
const typedShape = (c: TypedChord) => ({ name: c.name, root: pcOf(c.root), shape: c.shape, notes: c.notes });
const readName = (n: string) => { const r = readChord(n); return r.ok ? r.chord : null; };
/** the chord the selection itself shows, when no row is picked */
const baseChord = (): TypedChord | string | null => typed ?? (settings.mode === 'blues' && bluesChord !== null ? readName(blues(bluesHome()).chords[bluesChord].name) : selected ? triName(selected) : null);
let cardChord: TypedChord | null = null;
function showCard(c: TypedChord | string | null) {
  const chord = typeof c === 'string' ? readName(c) : c;
  cardChord = chord;
  syncShowing();
  if (settings.mode === 'key') drawScale(); else if (chord) drawBluesNeck();
  dockChrome();
}
function syncShowing() {
  document.querySelectorAll('.showing').forEach(e => e.classList.remove('showing'));
  const row = panel.querySelector(SHOWN);
  row?.classList.add('showing');     // (the chord chosen has its box, F143)
}
// a click on the map's background (not on a chord or a badge) clears the selection
svg.addEventListener('click', e => { if (!building && !(e.target as Element).closest('.tri, .badge, .note, .addb')) select(null); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && building && !infoOpen()) { arm(building); return; }
  // (one step back at a time: the panel, whichever tab is in front, then the pick)
  if (e.key === 'Escape' && !infoOpen() && panelOpen && wide.matches) { choosePanel(false); return; }
  if (e.key === 'Escape' && !infoOpen() && (selected || selNote || typed || shownAlone || bluesChord !== null)) select(null); });
setInfoContext(() => {
  const rows: Row[] = homeMap(home[0], home[1], 0, home[2]).neighbourhood;
  return { home: [home[0], home[1]], homeName: homeName(), keyName: keyName(), rows, sel: selected ? shownTriad(selected, ...home) : null, selRow: selected?.row ?? null, level: settings.level, ...(home[2] ? { mode: true } : {}) };
});

// ---------------------------------------------------------------- the view switch
([['key', 'Key'], ['blues', 'Blues']] as const).forEach(([v, l]) => {
  const btn = H('button', { type: 'button', role: 'tab', 'data-m': v }, l);
  btn.addEventListener('click', () => {
    if (settings.mode === v) return;
    if (v === 'blues') settings.keyAt = placeId(place); count(`view-${v}`); settings.mode = v; swapTrails(); hold(null); wrote = false; building = null; syncBuild(); save(); syncMode();
    // the blues opens in its own key: A, or the last one picked in this view
    const back = v === 'key' ? placeOf(settings.keyAt) : null;      // (and the key its own, mode and all)
    if (v === 'blues') setHome([settings.bluesRoot, 'm']); else if (back) setHome(back.key, back.mode); else draw();
    syncAddress();
  });
  modeSeg.append(btn);
});
const syncMode = () => {
  modeSeg.querySelectorAll<HTMLButtonElement>('button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.m === settings.mode)));
};

// ---------------------------------------------------------------- the picker
NAMES.forEach((n, r) => {
  const b = H('button', { type: 'button', class: 'root', 'data-r': r }, n);
  b.addEventListener('click', () => setHome([r, settings.mode === 'blues' ? 'm' : place.key[1]]));
  scaleTip(b, () => bluesScale(bluesRoot(r), 0, settings.level));
  rootBtns.append(b);
});
for (let i = 0; i < 12; i++) {
  const r = mod(7 * i, 12), m = mod(r + 9, 12);
  const key = (root: number, k: '' | 'm') => {
    const b = H('button', { type: 'button', 'data-r': root, 'data-k': k }, tonicName(root, k) + k);
    // (the key already home: the map comes back to its own part, whatever is picked and shown kept, MAP-19)
    // (F♯ major's pair reads G♭ and E♭m while home is there: one column, one map, under the name in use, F371)
    const now = () => (+b.dataset.r! < 0 ? homeUp(root, 0) - 12 : root);
    b.addEventListener('click', e => { if (withCmd(e) && settings.mode === 'key' && settings.level !== 'beginner') { const t = tonicName(now(), k); putBeside(t, k ? 5 : 0, keyNotes({ tonic: t, kind: k })); openNeck(); save(); draw(); return; }
      if (!home[2] && home[0] === now() && home[1] === k && settings.mode === 'key') { if (!pz.busy()) { seatedAt = null; clearRight = panelOver(); if (onRings()) pz.reset(ringBox(ringGeo!), ringHalf(ringGeo!)); else pz.reset(...resetView()); } } else setHome([now(), k]); });
    scaleTip(b, () => ({ ...modeScale(tonicName(mapRoot(now(), k), ''), k ? 5 : 0, settings.level), name: homeCalled(now(), k), more: '' }));
    return b;
  };
  keyGrid.append(H('div', { class: 'pair', 'data-map': r }, key(r, ''), key(m, 'm')));
}
function syncPicker() {
  keyGrid.querySelectorAll<HTMLButtonElement>('button').forEach(b => { const k = b.dataset.k as '' | 'm', r = mod(+b.dataset.r!, 12), o = otherName(r, k); if (o === null) return; const n = mapRoot(...home) === mapRoot(o, k) ? o : r; b.dataset.r = String(n); b.textContent = tonicName(n, k) + k; });
  rootBtns.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.r! === mod(home[0], 12))));
  keyGrid.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.r! === place.key[0] && b.dataset.k === place.key[1])));
  // (a mode is home: its key is lit as an outline, and brings its own home back)
  keyGrid.classList.toggle('moded', !!home[2]);
  keyGrid.querySelectorAll<HTMLElement>('.pair').forEach(p => p.classList.toggle('on', +p.dataset.map! === mod(mapRoot(...home), 12)));
}

// ---------------------------------------------------------------- the layers
const toggles: ['scale', string][] = [['scale', 'Scale boundary']];
const colorSeg = H('div', { class: 'seg', role: 'group', 'aria-label': 'Color code' });
([['fn', 'Functions'], ['mm', 'Major/Minor']] as const).forEach(([v, l]) => {
  const b = H('button', { type: 'button', 'data-c': v, title: v === 'mm' ? 'Major chords red, minor blue'
    : 'Each chord of the key by its job: home (at rest), away, or tension that pulls home' }, l);
  b.addEventListener('click', () => { if (settings.level === 'beginner') settings.colorB = v; else settings.layers.color = v; restyled(); });
  colorSeg.append(b);
});
// the distances, one choice (F79): colored by TD₁₂ unless VL is picked from its menu, the menu's pick remembered
const DIST: Record<'td' | 'vl', [string, string]> = { td: ['TD₁₂', `Colored by tonal distance on the frets from home. ${TD_IS}`], vl: ['VL', 'Colored by voice-leading distance (VL) from home: the half steps the notes move'] };
const distBtn = H('button', { type: 'button', 'data-c': 'dist' }, 'Distances');
distBtn.addEventListener('click', () => { settings.layers.color = settings.distColor; restyled(); });
const chev = S('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': 'true' });
chev.append(S('path', { d: 'M2.5 4.5 6 8l3.5-3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
const distMore = H('button', { type: 'button', class: 'dist-more', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': 'Which distance colors the map', title: 'Color by TD₁₂ or by VL' }, chev);
const distMenu = H('div', { class: 'dist-menu', role: 'menu', hidden: '' }, ...(['td', 'vl'] as const).map(k => {
  const it = H('button', { type: 'button', role: 'menuitemradio', 'data-d': k, title: DIST[k][1] }, H('span', { class: 'tick', 'aria-hidden': 'true' }), DIST[k][0]);
  it.addEventListener('click', () => { settings.distColor = k; settings.layers.color = k; distOpen = false; restyled(); distMore.focus(); });
  return it;
}));
let distOpen = false;
const distPart = H('span', { class: 'dist-part' }, distBtn, distMore);
function syncDistMenu() {
  distMenu.hidden = !distOpen; distMore.setAttribute('aria-expanded', String(distOpen));
  distBtn.title = `${DIST[settings.distColor][1]} (the menu beside it picks TD₁₂ or VL)`;
  distMenu.querySelectorAll<HTMLElement>('[data-d]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.d === settings.distColor)));
}
distMore.addEventListener('click', () => { distOpen = !distOpen; syncDistMenu(); });
popup({ el: () => colorGroup, open: () => distOpen, close: () => { distOpen = false; syncDistMenu(); }, back: () => distMore });
colorSeg.append(distPart);
toggles.forEach(([k, label]) => {
  const b = H('button', { type: 'button', class: 'toggle', 'data-l': k }, H('i', { 'aria-hidden': 'true' }), label);
  b.addEventListener('click', () => {
    settings.layers[k] = !settings.layers[k];
    restyled(); });
  layerBar.append(H('span', { class: 'tg' }, b, info(k)));
});
// the circle of fifths: the whole map bends into it (and back): F23, F251
const circleBtn = H('button', { type: 'button', class: 'toggle', 'data-circle': '' }, H('i', { 'aria-hidden': 'true' }), 'Circle of 5ths');
// (what is chosen, and any move shown, stays so all the way, and goes along with the map: F268)
/** what is chosen, at its place in the torus as the key opens it, which is the one that bends */
function seatPicked() {
  if (typed) pinAt = handle.pickAt() ?? pinAt;      // (on the same copy of it all the way)
  const { win } = keyMap(); if (selNote) hold({ note: aroundNote(win, selNote) }); reseat(t => ({ ...t, place: around(win, t.place) }));
  if (pinAt) { const p = pinAt[0], q = aroundNote(win, p); pinAt = pinAt.map(([a, b]) => [a + q[0] - p[0], b + q[1] - p[1]] as Pt); }
}
/** the map drawn, with what is chosen on it; the panel and the neck stay as they are */
function drawPicked() {
  if (typed) pinAt = handle.pickAt() ?? pinAt;
  const m = drawKeyMap(); svg.setAttribute('aria-label', `${ringMode ? 'Circle of fifths' : 'Neighborhood map'} of ${homeCalled(...home)}`);
  reseat(t => m.triangles.find(x => samePlace(x.place, t.place))); paintSelection(); fitOnce(); showLegend(m.tritone.ends);
}
circleBtn.addEventListener('click', () => {
  settings.circle = !settings.circle; save(); syncLayers();
  cancelAnimationFrame(growRaf); cancelAnimationFrame(startRaf);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { if (settings.circle) seatPicked(); ringMode = settings.circle; wayT = 1; drawPicked(); pz.fit(...resetView()); return; }
  // (the button answers at once; the map is drawn for the way in the next frame)
  pz.hold(true); circleTurned = true; startRaf = requestAnimationFrame(() => { startRaf = requestAnimationFrame(startWay); });
});
let startRaf = 0;
function startWay() {
  circleTurned = false;
  if (!settings.circle && onTorus()) { pz.hold(false); return; }      // (on and off again before it set out)
  let wait = 0;
  if (settings.circle && onTorus()) {
    // from the torus, wherever it was dragged to: the same one round the key, at its first place on the plane; all past it fades away
    const was = handle.layers(), [x, y] = turnXY();
    ringMode = true; wayT = 0; torusAt = seat = null; pz.shift(-x, -y); seatPicked(); drawKeyMap(); showPicked(); fadeOver(svg, was, [-x, -y], true); wait = LOOK_MS;
  } else if (wayT === 1) wait = CAM_MS;      // from the circle, wherever it was zoomed to
  const { win, tk } = keyMap(); cameraTo(wayBox(win, tk), CAM_MS);
  const settle = (box: [number, number, number, number]) => cameraTo(box, SETTLE_MS, () => { pz.hold(false); });

  if (settings.circle) growTo(1, wait, () => {
    const ends = wayEnds?.g; drawPicked(); settle(ringBox(ringGeo!));
    // (the line where the ends met goes)
    if (ends) { const root = handle.layers().root; root.insertBefore(ends, root.querySelector('.notes')); ends.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-in' }).onfinish = () => ends.remove(); } });
  else growTo(0, wait, () => { const was = handle.layers(); ringMode = false; wayT = 1; drawPicked(); fadeOver(svg, was); settle(flatBox(win)); });
}
layerBar.append(H('span', { class: 'tg' }, circleBtn, info('circle')));
// a chord typed in: read as you type and shown at once; the map and panel keep the last chord read while the
// text cannot be read, and the message below says why. A click on the map selects something else instead.
const chordIn = H('input', { type: 'text', class: 'cinput', id: 'chord-in', placeholder: 'Cmaj7 …', title: NOTATION_TIP,
  spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off' });
const chordErr = H('p', { class: 'cerr bar-err', 'aria-live': 'polite' });
function readTyped() {
  wrote = true;
  const r = readChord(chordIn.value);
  chordIn.classList.toggle('bad', !r.ok && !!r.error);
  chordErr.replaceChildren(...(!r.ok && r.error ? [r.error] : []));
  if (r.ok) {
    // a plain major or minor triad (no other bass) is a triangle of the map: picked as a click picks it, with its
    // moves and its place in the key; the copy nearest home
    const c = r.chord, f = c.formula.join(' '), three = settings.mode === 'blues' ? inThree(bluesHome(), c) : -1;
    if (three >= 0) { fromTyping = true; pickThree(three, three === bluesChord ? bluesBarIdx : null); fromTyping = false; return; }
    if ((f === '1 3 5' || f === '1 ♭3 5') && (!c.bass || pcOf(c.bass) === pcOf(c.root))) {
      const [, a, b] = model.triangles.find(t => t.home)?.place ?? ['up', 0, 0];
      const t = nearest(c.root, f === '1 3 5' ? '' : 'm', a, b, settings.mode === 'key');
      if (t && !(settings.mode === 'blues' && triName(t) !== c.name)) { fromTyping = true; select(t); fromTyping = false; return; }
    }
    hold({ typed: c }); if (settings.mode === 'blues') draw(); else { showSelection(); remember(); }
  }
  else if (!chordIn.value.trim() && (typed || selected || bluesChord !== null)) select(null);
}
chordIn.addEventListener('input', () => { pinAt = null; readTyped(); });
chordIn.addEventListener('keydown', e => { if (e.key === 'Enter') readTyped(); });
// ---- the two boxes (F143): the first holds the chord on display, whichever way it was chosen: typed, clicked or built;
// the second, "to", a chord to go to, once there is one to start from. While it holds one, each chord chosen shows its way there
// (build: three of the map's notes joined into a chord, F147)
const buildBtn = H('button', { type: 'button', class: 'ricon build', 'aria-pressed': 'false', 'aria-label': 'Build the chord on the map' }, buildIcon());
const toBuild = H('button', { type: 'button', class: 'ricon build to', 'aria-pressed': 'false', 'aria-label': 'Build the chord to go to on the map' }, buildIcon());
const toIn = H('input', { type: 'text', class: 'cinput to', id: 'chord-to', placeholder: 'G7 …', title: `A chord to go to: see how the notes move from the chord on display to this one. ${keys('cmd')} and a click on any chord puts it here`,
  autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'To this chord' });
const swapBtn = H('button', { type: 'button', class: 'ricon swap', title: 'Turn it round: from the second chord to the first', 'aria-label': 'Swap the two chords' }, drawn('M3 5.5h9.5M9.8 2.8l2.8 2.7-2.8 2.7M13 10.5H3.5M6.2 7.8 3.4 10.5l2.8 2.7'));
// (its ✕, in the box while it holds a chord: the one way the chord to go to is taken away, F184; a look at another chord stays)
const toClear = closeButton('Take away the chord to go to', 'Take it away'); toClear.classList.add('cclear');
toClear.addEventListener('click', () => { if (shownPv && !isOwn(shownPv)) { toIn.value = ''; toNote = null; syncTo(); } else setTo(''); toIn.focus(); });
const toBox = H('span', { class: 'tobox' }, H('label', { class: 'k', for: 'chord-to' }, 'To'), H('span', { class: 'cgroup to' }, toIn, toClear, toBuild));
const sourceChord = (): TypedChord | null => { const b = baseChord(); return typeof b === 'string' ? readName(b) : b; };
/** the one note a chord being built in "to" has so far: no chord yet, so the box says "C …" (C alone would be C major) */
let toNote: string | null = null;
const toChord = () => toNote ? null : readName(toIn.value);
/** the first box says what is chosen, unless its text is the user's own */
function fillBox() {
  if (wrote) return;
  chordIn.value = typed ? typed.name : bluesChord !== null ? blues(bluesHome()).chords[bluesChord].name : selected ? triName(selected) : selNote && building === 'from' ? `${noteNames(selNote).name} …` : '';
}
function syncTo() {
  fillBox();
  const src = sourceChord();
  // (a note looked at keeps the chord written in "to" for the next chord; with nothing chosen it goes)
  if (!src && !selNote) { toIn.value = ''; toNote = null; }
  if (!src && building === 'to') { building = null; syncBuild(); }
  const c = toChord(), r = readChord(toIn.value);
  toClear.hidden = !src || !toIn.value;
  toIn.disabled = !src; toBuild.disabled = !src; toBox.classList.toggle('off', !src); swapBtn.disabled = !src || !c;
  toIn.classList.toggle('bad', !!src && !toNote && !r.ok && !!r.error); toIn.classList.toggle('on', !!src && !!c); chordIn.classList.toggle('on', !!src);
  // (a quick look stands in for the move to it: it waits, in grey)
  toIn.classList.toggle('waits', !!c && (!!shownAlone || !!shownPv && !isOwn(shownPv)));
  composer.markTo(); requestAnimationFrame(syncAddress);
}
/** is this the move to the chord in "to"? */
const isOwn = (p: BluesPreview | null) => !!p && !lookBase && p.dir === 'out' && !!toChord() && readName(p.name)?.name === toChord()!.name && !p.look;
/** the move from the chord on display to the one in "to": as its row in the panel shows it where it has one, else by what is
 *  true of any two chords */
function followTo() {
  syncTo();
  const src = sourceChord(), c = toChord();
  if (src && toNote) { unpress(); showMove(null); shownPv = { name: toNote, root: toNote, quality: '', shape: [[0, 0]], dir: 'out', held: [], moves: [] }; paintMove(shownPv); return; }
  if (!src || !c) return;
  if (c.name === src.name) { toIn.value = ''; syncTo(); return; }
  const row = part === 'from' && settings.mode === 'key' ? panel.querySelector<HTMLElement>(`[data-move="${CSS.escape(`out|${c.name}`)}"]`) : null;
  if (row) { row.hidden = false; if (row.getAttribute('aria-pressed') !== 'true') row.click(); }
  else { unpress(); showMove(moveBetween(src, c, 'out')); }
}
/** a quick look ends (the same click again, or its ✕): the move written in the boxes comes back. The chord in "to" is the user's
 *  own: only its box takes it away (F184) */
function endLook() { unpress(); showMove(null); followTo(); }
/** what is in "to", however it got there: typed, clicked or built */
function setTo(text: string, note: string | null = null) {
  toNote = note; toIn.value = note ? `${note} …` : text;
  // (the panel's parts come, change and go with it; a chord first written there brings the way forward)
  if (!pairOn && !note && pairTo(sourceChord())) pickedNow = true;
  if (sourceChord()) showAgain(); else syncTo();
}
toIn.addEventListener('input', () => setTo(toIn.value));
toIn.addEventListener('keydown', e => { if (e.key === 'Enter' && toChord()) followTo(); });
swapBtn.addEventListener('click', () => { const src = sourceChord(), c = toChord(); if (!src || !c) return; toIn.value = src.name; goNamed(c.name); });

/** a chord by its name or its notes, picked where it stands nearest `at` (a point of the lattice); none: near home */
function goNamed(text: string, at?: Pt) {
  const r = readChord(text); if (!r.ok) return;
  const c = r.chord, f = c.formula.join(' ');
  if (at && (f === '1 3 5' || f === '1 ♭3 5') && !c.bass) { const t = nearest(c.root, f === '1 3 5' ? '' : 'm', ...at); if (t) { chordIn.value = ''; select(t); return; } }
  // (where the shape holds the point, it is drawn through it)
  const i = at ? c.shape.findIndex(s => fret([c.shape[0][0] + s[0], c.shape[0][1] + s[1]]) === mod(fret(at) - pcOf(c.root) + fret(c.shape[0]), 12)) : -1;
  chordIn.value = c.name; pinAt = at && i >= 0 ? c.shape.map(s => [at[0] - c.shape[i][0] + s[0], at[1] - c.shape[i][1] + s[1]] as Pt) : null; readTyped();
}
/** another of the chord's notes in the bass (F130): the same place on the map, which shows no order; the neck changes */
const whereNow = (): Pt | undefined => pinAt?.[0] ?? (settings.mode === 'blues' && bluesChord !== null ? bluesAt[bluesChord] : undefined) ?? (selected ? (selected.place[0] === 'up' ? [selected.place[1], selected.place[2]] : [selected.place[1], selected.place[2] + 1]) : undefined);
const overBass = (name: string) => goNamed(name, whereNow());

// ---- a chord built on the map (F129, F143): each box has its Build; while one is on, a click on a note adds it to that box's
// chord or takes it out, and a click on a chord puts that chord in. ⌘ + click (Ctrl off the Mac) on a note does the same
// for the first box at any time
const syncBuild = () => {
  svg.classList.toggle('building', !!building);
  for (const [b, of, i] of [[buildBtn, 'from', chordIn], [toBuild, 'to', toIn]] as const) { const on = building === of; b.setAttribute('aria-pressed', String(on)); i.classList.toggle('target', on);
    b.title = on ? 'Building: click notes on the map to add them or take them out, or a chord to put it in. Double-click the last one, or click here, when done'
      : of === 'to' ? 'Build the chord to go to: click its notes, or a chord, on the map' : `Build the chord: click its notes on the map (or ${keys('cmd')} + click them at any time)`; } };
const arm = (of: 'from' | 'to') => { building = building === of ? null : of; syncBuild(); syncTo(); };
buildBtn.addEventListener('click', () => arm('from')); toBuild.addEventListener('click', () => arm('to')); syncBuild();
/** a chord clicked on the map: chosen, or let go where it is the one chosen (F267); put in "to" while that box is being built.
 *  A second click of a double click takes nothing back, and while a chord is built a click only puts one in */
function pickTri(t: MapTriangle, click?: MouseEvent) {
  if (click && toHeld(click, readName(triName(t)))) return;
  if (building === 'to') { setTo(triName(t)); return; }
  if (click && !building && holdsTri(t)) { if (click.detail < 2) select(null); return; }
  select(t);
}
/** ⌘ (Ctrl) and a click on a chord, anywhere: it is the chord to go to, from the one chosen (F303), in the very shape it has where it was clicked, if it has one
 *  there. That chord itself is nowhere to go; with none chosen, the click is a plain one */
function toThis(c: TypedChord, grip: import('../models/grips').Frets | null = null): boolean {
  const src = sourceChord(); if (!src || src.name === c.name) return false;
  if (grip) askOther(src, c, grip, true); if (building) { building = null; syncBuild(); } setTo(c.name); return true;
}
const toHeld = (e: MouseEvent, c: TypedChord | null): boolean => { if (!withCmd(e) || !c || !sourceChord()) return false; if (e.detail < 2) toThis(c); return true; };
// (in the panels and on the neck, whatever stands for one chord says which; a second click of a double click goes nowhere else)
for (const kind of ['click', 'dblclick'] as const) addEventListener(kind, e => {
  const b = withCmd(e) ? (e.target as Element).closest?.<HTMLElement>('.panel [data-goes], .panel [data-move], .dock [data-goes]') : null; if (!b || !sourceChord()) return;
  const c = readName(b.dataset.goes ?? b.dataset.move!.replace(/^[a-z]+\|/, '')), g = b.dataset.grip; if (!c) return;
  e.stopPropagation(); e.preventDefault(); if (kind === 'click' && e.detail < 2) toThis(c, g ? readGrip(g) : null);
}, true);
/** the chord chosen is this one, or is built on it: E7, written or from the Composer, on the triangle of E (as A7 is on A's in the Blues) */
function holdsTri(t: MapTriangle): boolean {
  if (selected) return samePlace(selected.place, t.place);
  return !!typed && pcOf(typed.root) === t.row.root && triadQ(typed) === t.row.kind && handle.holds(t);
}
/** the same for a note */
function pickNote(p: Pt, click?: MouseEvent) {
  if (click && !building && selNote?.join() === p.join()) { if (click.detail < 2) selectNote(null); return; }
  selectNote(p);
}
/** what the last click while building found, for a double click: what was clicked twice is in, and the building is done (F235) */
let tap: { back: (() => void) | null } | null = null;
svg.addEventListener('click', e => {
  if (building && e.detail > 1) {
    if (e.detail === 2 && (tap || (e.target as Element).closest('g.tri'))) { e.stopPropagation(); e.preventDefault(); tap?.back?.(); tap = null; arm(building); } else if (e.detail > 2) { e.stopPropagation(); e.preventDefault(); }
    if (e.defaultPrevented) return;
  }
  tap = null;
  const n = (e.target as Element).closest<SVGElement>('g.note'), held = withCmd(e); if (!n || e.defaultPrevented || !(building || held)) return;
  e.stopPropagation(); e.preventDefault();
  const p = n.dataset.n!.split(',').map(Number) as Pt, { name, alt } = noteNames(p);
  if (building === 'to') {
    const c = toChord(), now = toggleNote(c ? fromBass(c) : toNote ? [toNote] : [], name, alt);
    const text = c?.name ?? '', one = toNote; if (building) tap = { back: now.length < (c ? c.notes.length : one ? 1 : 0) ? () => setTo(text, one) : null };
    setTo(now.length > 1 ? builtOf(now)?.name ?? '' : '', now.length === 1 ? now[0] : null); return;
  }
  const { was, now } = toggled(p), name0 = sourceChord()?.name, one = selNote;
  if (building) tap = { back: now.length < was.length ? () => (name0 ? goNamed(name0, whereNow()) : selectNote(one)) : null };
  toggleIn(p);
}, true);
/** the chord notes of the map make, called as it is in this key (naming.ts) */
const builtOf = (notes: string[]) => { const c = readNotes(notes); return c && nameIn(c, keyOf()); };
/** a note of the map put into the chord on display, or taken out of it */
function toggled(p: Pt) { const { name, alt } = noteNames(p), src = sourceChord(), was = src ? fromBass(src) : selNote ? [noteNames(selNote).name] : []; return { was, now: toggleNote(was, name, alt) }; }
function toggleIn(p: Pt) {
  const { was, now } = toggled(p);
  if (!now.length) { select(null); return; }
  if (now.length === 1) { const q = model.notes.filter(x => fret([x.a, x.b]) === pcOf(now[0])).sort((u, w) => Math.hypot(u.a - p[0], u.b - p[1]) - Math.hypot(w.a - p[0], w.b - p[1]))[0]; if (q) selectNote([q.a, q.b]); return; }
  const c = builtOf(now); if (c) goNamed(c.name, now.length > was.length ? p : whereNow());
}
// ---- the right click on the map (F233): what the panel, the boxes and the neck do too, where the pointer is
/** a chord heard once, in its usual shape on the guitar */
hearsBy(shapeDrawn);
/** the chord chosen, in either view */
const chosen = (): TypedChord | null => sourceChord();
const hearOnce = (c: TypedChord) => { const g = usualGrip(c); if (g) playShape(pitches(g), () => {}); };
/** the home a chord can be made (F245): a major or minor triad its own key, in the Blues any chord the blues on its root; none: it is that already */
function homeOf(c: TypedChord): { name: string; key: KeyHome } | null {
  const r = pcOf(c.root), f = c.formula.join(' ');
  if (settings.mode === 'blues') return r === mod(home[0], 12) ? null : { name: `Blues in ${bluesRoot(r)}`, key: [r, 'm'] };
  const kind = f === '1 3 5' ? '' : f === '1 ♭3 5' ? 'm' : null; if (kind === null || !home[2] && r === mod(home[0], 12) && kind === home[1]) return null;
  const at = homeRoot({ tonic: pretty(c.root), kind }); return { name: homeCalled(at, kind), key: [at, kind] };
}
/** a menu's name pressed (F255): what it names is chosen, and the right panel opens on it, over the book too. The chord in "To" is told of
 *  where it stands, the chord on display left as it is */
function tellOf(choose: () => void, isTo = false) {
  if (building === 'to') { building = null; syncBuild(); }
  part = isTo ? 'to' : 'from'; pairOn = true;
  if (isTo) showAgain(); else { choose(); showAgain(); }
  // (the three chords of the blues are told of in its own tab)
  const blue = settings.mode === 'blues' && bluesChord !== null && !pairTo(sourceChord()); setFront(blue ? 'home' : 'pick'); choosePanel(true);
  if (blue) homePane.querySelector('.pgroup')?.scrollIntoView({ block: 'nearest' }); if (!wide.matches) rightCol.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function mapMenu(at: At, what: MapTriangle | Pt | 'dim', pick: () => void) {
  const key = settings.mode === 'key', src = sourceChord(), called = (n: string) => settings.level === 'beginner' && key ? calledIn(n, keyOf()) : n;
  if (Array.isArray(what)) {
    const { name } = noteNames(what), n = pretty(name), items: Item[] = [{ name: 'Hear it', go: () => { playShape([NOTE_LOW + mod(pcOf(name) - NOTE_LOW, 12)], () => {}); } }];
    if (!selNote || fret(selNote) !== fret(what)) items.push({ name: 'Show the note', go: pick });
    if (src) { const { was, now } = toggled(what), c = now.length > 1 ? builtOf(now) : null, to = c && !c.unnamed ? `: ${called(c.name)}` : ''; items.push({ name: now.length < was.length ? `Take it out of ${called(src.name)}${to}` : `Add it to ${called(src.name)}${to}`, go: () => toggleIn(what) }); }
    items.push({ name: 'Build a chord from it', go: () => { selectNote(what); if (building !== 'from') arm('from'); } });
    openMenu(n, items, at, '', () => tellOf(selNote && fret(selNote) === fret(what) ? () => {} : pick)); return;
  }
  const c = readName(what === 'dim' ? `${model.tritone.ends[0]}°` : key ? triName(what) : what.names[0]); if (!c) return;
  // (in the Blues the A of the map is the A7 chosen: chosen again, it would be let go)
  const was = chosen(), same = !key && bluesChord !== null ? !!was && pcOf(was.root) === pcOf(c.root) && triadQ(c) === '' : was?.name === c.name, items: Item[] = [{ name: 'Hear it', go: () => hearOnce(c) }];
  if (was && !same) items.push({ name: `Hear ${called(was.name)} → ${called(c.name)}`, go: () => { hearChange(was, c); } });
  if (!same && building !== 'to') items.push({ name: 'Choose it', go: pick });
  if (src && src.name !== c.name && toChord()?.name !== c.name) items.push({ name: `Go from ${called(src.name)} to ${called(c.name)}`, go: () => setTo(c.name) });
  items.push({ name: 'Add it to the Composer', go: () => takeChords([c]) });
  const to = homeOf(c); if (to) items.push({ name: `Make it home: ${to.name}`, go: () => setHome(to.key) });
  openMenu(called(c.name), items, at, '', () => tellOf(same ? () => {} : pick, !!src && !same && toChord()?.name === c.name));
}

/** what is picked, and the chord it goes to, in the address: a copied link opens the same (DO-7) */
let opened = false;
function syncAddress() {
  if (!opened) return;
  const u = new URL(location.href), src = sourceChord(), set = (k: string, v: string) => { if (v) u.searchParams.set(k, v.replace(/♯/g, '#').replace(/♭/g, 'b')); else u.searchParams.delete(k); };
  const own = src?.name ?? '';
  set('view', settings.mode === 'blues' ? 'blues' : ''); set('chord', own); set('to', src ? toChord()?.name ?? '' : ''); set('note', !own && selNote ? noteNames(selNote).name : '');
  if (u.href !== location.href) try { history.replaceState(history.state, '', u); } catch { /* the browser limits how often */ }
}
// Beginner: typing offers the key's own chords and their 7ths (any chord is still read)
const chordList = H('datalist', { id: 'chord-list' });
function syncChordList() {
  const b = settings.level === 'beginner' && settings.mode === 'key';
  if (b) chordIn.setAttribute('list', 'chord-list'); else chordIn.removeAttribute('list');
  if (!b) return;
  const k = keyOf();
  chordList.replaceChildren(...[...ownTriads(k), ...ownSevenths(k), ...(k.kind && !k.mode ? keySevenths(k).filter(c => c.at === 7 && c.q === '7') : [])].map(c => c.root + c.q)
    .map(v => H('option', { value: v })));
}
syncChordList();
const chordBoxEl = H('span', { class: 'chordbox' }, chordList, info('chordText'), H('label', { class: 'k', for: 'chord-in' }, 'Chord'), H('span', { class: 'cgroup' }, chordIn, buildBtn), swapBtn, toBox, chordErr);
const chordGroup = H('span', { class: 'chordgroup' }, H('span', { class: 'vsep', 'aria-hidden': 'true' }), chordBoxEl);
layerBar.append(chordGroup);   // wraps with its divider
// (the distances' menu beside the segment, which clips what overflows it)
const colorGroup = H('span', { class: 'color' }, H('span', { class: 'k' }, 'Color'), info('color'), colorSeg, distMenu);
layerBar.append(colorGroup);
function syncLayers() {
  layerBar.querySelectorAll<HTMLButtonElement>('.toggle[data-l]').forEach(b => b.setAttribute('aria-pressed', String(settings.layers.scale)));
  circleBtn.setAttribute('aria-pressed', String(settings.circle));
  const b0 = settings.level === 'beginner', col = layersNow().color;
  colorSeg.querySelectorAll<HTMLButtonElement>('button[data-c]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.c === col || (b.dataset.c === 'dist' && (col === 'td' || col === 'vl')))); });
  distPart.hidden = b0; syncDistMenu();
}
function changed() { save(); syncLayers(); draw(); }
/** a color or a layer changed: the map alone is drawn again; the selection, the panel (its rows pressed, its
 *  sections open, its scroll), the move shown and its card all stay as they were */
function restyled() {
  save(); syncLayers();
  if (settings.mode !== 'key') { draw(); return; }
  drawKeyMap();
  paintSelection();
  showLegend(model.tritone.ends);
  composer.paint();
}

// ---------------------------------------------------------------- the legend: only what is drawn
const swatch = (...kids: SVGElement[]) => { const s = S('svg', { class: 'sw', viewBox: '0 0 28 16', 'aria-hidden': 'true' }); s.append(...kids); return s; };
const item = (sw: Node | null, ...text: (Node | string)[]) => H('span', { class: 'item' }, ...(sw ? [sw] : []), H('span', {}, ...text));

// the three edge directions as drawn: → solid, ↗ solid at the lattice's 70°, ↘ dotted. Along the arrow
// each goes up (×3/2, ×5/4, ×6/5 after an octave); right to left gives the inversion (P4, m6, M6).
// The solid ones are generators: the upper note is harmonic 3 or 5 of the lower. The dotted one is not:
// 6/5 = (3/2)/(5/4), the two notes are harmonics 5 and 6 of a root a major 3rd below.
const EDGES: [number, number, number, number, boolean, string][] = [
  [2, 8, 26, 8, false, 'perfect 5th · harmonic 3'],
  [10.5, 15, 17.5, 1, false, 'major 3rd · harmonic 5'],
  [10.5, 1, 17.5, 15, true, 'minor 3rd · not a harmonic'],
];
/** an edge swatch with its arrowhead: the arrow points to the note the interval above */
function edgeSwatch([x1, y1, x2, y2, dot]: typeof EDGES[number]) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, h = 5.5, w = 3.2;
  const bx = x2 - ux * h, by = y2 - uy * h;               // the arrowhead's base, on the line
  return swatch(
    S('line', { x1, y1, x2: bx, y2: by, stroke: 'var(--ink-2)', 'stroke-width': dot ? 2.4 : 1.4, 'stroke-linecap': 'round', 'stroke-dasharray': dot ? '0 4.5' : 'none' }),
    S('polygon', { points: `${x2},${y2} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`, fill: 'var(--ink-2)' }));
}

/** ▲ major, ▼ minor: in every legend, since the triangle's direction says it whatever the colors say (F80); in the
 *  major/minor colors when they are the color code, else outlined */
function majorMinorKeys(filled: boolean) {
  return ([['6,14 14,2 22,14', MAJOR_FILL, 'major'], ['6,2 22,2 14,14', MINOR_FILL, 'minor']] as const).map(([points, fill, word]) =>
    item(swatch(S('polygon', { points, fill: filled ? fill : 'none', stroke: 'var(--ink-2)', 'stroke-width': 1.2, 'stroke-linejoin': 'round' })), word));
}
/** the map's edges, in every legend of the flat map */
function edgeKey() {
  const sw = swatch(S('line', { x1: 3, y1: 8, x2: 25, y2: 8 }), S('path', { d: 'M19 8 l-8 -4.5 v9 Z' })); sw.classList.add('seam-key');
  return item(sw, 'the map’s edge: the notes go on from the opposite edge, so a drag goes round');
}
function showLegend(ends: [string, string]) {
  const L = layersNow();
  const items: Node[] = [
    item(swatch(homeStar(14, 13, 15)), 'home: its note and its chord'),
    // (Beginner: the edges' intervals are for later)
    ...(L.level === 'beginner' ? [] : EDGES.map(e => item(edgeSwatch(e), e[5]))),
    item(H('b', { class: 'eg faded' }, 'Gm'), 'faded: a repeat of a chord shown elsewhere'),
    ...(onTorus() ? [edgeKey()] : []),
  ];
  if (L.scale) items.push(item(swatch(S('line', { x1: 3, y1: 8, x2: 25, y2: 8, stroke: SCALE_INK, 'stroke-width': 3, 'stroke-linecap': 'round' })), 'the scale boundary: the key’s chords'));
  // (Beginner: the band is the key's seventh chord, said plainly; its name on the map opens it)
  if (L.scale && L.level === 'beginner') items.push(item(swatch(S('line', { x1: 5, y1: 8, x2: 23, y2: 8, stroke: '#e53e3e', 'stroke-opacity': 0.32, 'stroke-width': 9, 'stroke-linecap': 'round' })),
    `${ends[0]}°, the scale’s diminished chord: tense and unstable`));
  if (L.scale && L.level !== 'beginner') items.push(item(swatch(S('line', { x1: 5, y1: 8, x2: 23, y2: 8, stroke: '#e53e3e', 'stroke-opacity': 0.32, 'stroke-width': 9, 'stroke-linecap': 'round' }),
    S('circle', { cx: 5, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#e53e3e', 'stroke-width': 1.6 }), S('circle', { cx: 23, cy: 8, r: 4, fill: 'var(--map-note)', stroke: '#e53e3e', 'stroke-width': 1.6 })),
    `the scale’s tritone ${ends[0]}–${ends[1]} and its diminished chord`));
  if (L.scale && L.level !== 'beginner' && onRings()) items.push(item(swatch(S('line', { x1: 4, y1: 8, x2: 24, y2: 8, stroke: '#e53e3e', 'stroke-opacity': 0.75, 'stroke-width': 2 })), 'the same tritone across the circle: six 5ths, half the way round'));
  // (a minor key: V full dominant, v and ♭VII a softer tint, worded per level: decision 22)
  const minorKey = home[1] === 'm', lvl = L.level ?? 'intermediate';
  const DOM: Record<string, [string, string]> = {
    beginner: ['tension, pulls home', 'a gentler pull home'],
    intermediate: ['dominant (V): tension, pulls home', 'v, ♭VII: a softer pull, no leading tone'],
    advanced: ['dominant (V): leading tone 7 → 1', 'minor dominant v, subtonic ♭VII: no leading tone'] };
  const sw = (f: string) => swatch(S('rect', { x: 4, y: 2, width: 20, height: 12, rx: 3, fill: FN_FILL[f], stroke: 'var(--ink-2)', 'stroke-width': 1.2 }));
  if (L.color === 'fn') items.push(...(['tonic', 'subdominant', 'dominant'] as const).map(f =>
    minorKey && f === 'dominant' ? item(sw(f), ...(lvl === 'beginner' ? [H('b', {}, f), `: ${DOM.beginner[0]}`] : [DOM[lvl][0]]))
      : item(sw(f), H('b', {}, f), `: ${FN_WORD[f]}`)),
    ...(minorKey ? [item(sw('softer'), DOM[lvl][1])] : []));
  const ringed = (stroke: string) => swatch(S('circle', { cx: 14, cy: 8, r: 6, fill: 'none', stroke, 'stroke-width': 2 }));
  if (neckMarks.five.length) items.push(item(ringed(neckMarks.major ? '#db2777' : '#2563eb'), `the ${neckMarks.major ? 'major' : 'minor'} pentatonic on the guitar`));
  if (neckMarks.raised !== null) items.push(item(ringed('var(--accent)'), `${spellUp(home[1] ? tonicName(...home) : '', 6, 11)}, the raised 7th, which the V brings`));
  items.push(...majorMinorKeys(L.color === 'mm'));
  legend.replaceChildren(legendTitle(), H('div', { class: 'keys' }, ...items));
  if (L.color === 'td' || L.color === 'vl') legend.append(colorKey());
}

function colorKey() {
  const e = enc(), q = e.colour_by, [lo, hi] = PALETTE.range[q];
  const grad = Array.from({ length: 21 }, (_, i) => cmapAt(i / 20, e)).join(', ');
  const bar = H('div', { class: 'bar', style: `background:linear-gradient(90deg, ${grad})` });
  if (q === 'td') ([[0, 5.5, 'near'], [5.5, 7.5, 'far'], [7.5, hi, 'remote']] as const).forEach(([a, b, s]) =>
    bar.append(H('span', { style: `left:${(a - lo) / (hi - lo) * 100}%;width:${(b - a) / (hi - lo) * 100}%` }, s)));
  const ticks = H('div', { class: 'ticks' });
  for (let x = Math.ceil(lo); x <= hi; x += q === 'td' ? 2 : 1) ticks.append(H('span', { style: `left:${(x - lo) / (hi - lo) * 100}%` }, x === hi ? `${x}+` : String(x)));
  const dot = (lv: number) => H('i', { style: lv ? `background:radial-gradient(rgba(0,0,0,.55) 1.1px, transparent 1.5px) 0 0 / ${10 / Math.sqrt(lv)}px ${10 / Math.sqrt(lv)}px, #c9ced6` : 'background:#c9ced6' });
  const lvls = levelsShown(e);
  return H('div', { class: 'ckey' },
    H('div', { class: 'cb' }, q === 'td' ? H('div', { class: 'k', title: TD_IS }, 'Color = tonal distance (TD₁₂), the app’s own measure') : H('div', { class: 'k' }, 'Color = voice-leading distance (VL, half steps)'), bar, ticks),
    H('div', { class: 'pats' }, H('div', { class: 'k' }, q === 'td' ? 'Dots = voice-leading distance in half steps (none while smooth, ≤ 2)' : 'Dots = tonal distance band'),
      H('div', {}, ...levelText(e).map((s, i) => H('span', { class: 'dot' }, dot(lvls[i]), s)))));
}

/** the book's "Show me" (F30, F31): the Key view in a key (A, Am) with a chord picked, on the map, or with the neck
 *  open on it; or the Blues view in a root */
function showIn(view: 'map' | 'neck' | 'blues', key: string, chord: string, opts: { circle?: 'on'; triads?: string; boxes?: 'all' } = {}) {
  const k = key.match(/^([A-G][♯♭]?)(m?)$/);
  if (!k) return;
  // (floating, the book would lie over what it shows: it goes back behind its tab, and the panel is as for any pick)
  if (floats() && bookFront) { setFront(chord ? 'pick' : 'home'); if (settings.panel !== 'open') setPanel(false); }
  if (view === 'blues') {
    if (settings.mode === 'key') settings.keyAt = placeId(place);
    if (settings.mode !== 'blues') swapTrails(); settings.mode = 'blues'; settings.bluesRoot = pcOf(k[1]); hold(null); wrote = false; building = null; syncBuild(); save(); syncMode();
    setHome([settings.bluesRoot, 'm']); return;
  }
  if (settings.mode !== 'key') { settings.mode = 'key'; swapTrails(); hold(null); wrote = false; building = null; syncBuild(); save(); syncMode(); }
  if (view === 'neck') { openNeck(); save(); }
  setHome([homeRoot({ tonic: k[1], kind: k[2] as '' | 'm' }), k[2] as '' | 'm']);
  // (F85) what the Show me asks for is done, as the toolbar's and the neck's own controls would do it
  if (opts.triads || opts.boxes) neckAsks(opts);
  if (opts.circle) { if (!settings.circle) circleBtn.click(); if (!chord) return; }
  // a major or minor triad is picked on the map; any other chord as if typed in
  const c = chord.match(/^([A-G][♯♭]?)(m?)$/);
  if (c) goChord(c[1], c[2] as '' | 'm'); else { chordIn.value = chord; readTyped(); }
}
setBook({ level: () => settings.level, show: showIn });
setPanelBox(() => {
  if (!wide.matches || !panelOpen || rcTabs.hidden) return null;
  const r = rightCol.getBoundingClientRect(), t = rcTabs.getBoundingClientRect();
  if (floats()) return new DOMRect(r.left + 1, t.bottom, r.width - 2, r.bottom - t.bottom - 1);      // (inside its frame)
  return new DOMRect(r.left, t.bottom + 6, r.width, r.bottom - t.bottom - 6);
});
// (its edge dragged, folded or opened: the page's own size does not change, so the panel is watched, F105)
new ResizeObserver(() => { if (bookTab) requestAnimationFrame(() => dispatchEvent(new Event('kb-relayout'))); }).observe(rightCol);



// ---------------------------------------------------------------- go
window.addEventListener('hashchange', () => { const h = parseHash(); if (h && placeId(h) !== placeId(place)) setHome(h.key, h.mode); });
window.addEventListener('resize', () => { sizePanel(); draw(); composer.fit(); });
// (a link that holds a progression opens on it)
if (composer.linked) { settings.composerOpen = true; save(); }   // (open after a reload too: the address no longer says so)
if (settings.composerOpen) playedLater();
// Space plays and pauses the Composer from anywhere (F187); folded, it opens, so that what sounds is in sight
addEventListener('load', () => void import('./systemMenu').then(m => m.noSystemMenu()), { once: true });
onSpace(() => { if (!composer.count() || document.documentElement.classList.contains('charting')) return false; if (!settings.composerOpen) openComposer(true); composer.toggle(); return true; });
setFront('home'); setPanel(settings.panel === 'open'); syncLayers(); syncMode(); if (settings.mode === 'blues' && home[1] === '') setHome([settings.bluesRoot, 'm']); else setHome(place.key, place.mode);
// once the dock has its height (the first layout done), fit the map again, clear of it
requestAnimationFrame(() => requestAnimationFrame(() => pz.zoom(0)));
// the book loads in the background once the first view is up: it never holds up the map (F47)
preloadBook();
void counting().then(m => m.startCounting()).catch(() => {});
{ // ?kb=modes opens the book where that article is told; ?kb=book:ch01#many-ways at that section (decision 39: the
  // section may arrive as the page's own #fragment, when the link was not encoded)
  const k = new URLSearchParams(location.search).get('kb'), sec = location.hash.match(/^#([a-z][\w-]*)$/)?.[1];
  if (k) openKB(k.startsWith('book:') && !k.includes('#') && sec ? `${k}#${sec}` : k);
}
{ // a link can open a chord: ?chord=Am selects it on the map (Key view)
  const q = new URLSearchParams(location.search), any = q.get('chord') ?? '', c = any.match(/^([A-G][♯♭#b]?)(m?)$/);
  // (the chord chosen in the song comes back in the shape it has there, not in its usual one: DO-15, F312)
  const own = any ? readName(any) : null, held = own && composer.held(c => sameChord(own, c)); if (held?.grip) askShape(held.c, held.grip);
  if (settings.mode === 'blues') { if (any) goNamed(any); }
  else if (c) goChord(c[1].replace('#', '♯').replace(/(?<=.)b$/, '♭'), c[2] as '' | 'm');
  // ?note=C selects the drawn copy of that note nearest the home chord (Key view)
  const nq = new URLSearchParams(location.search).get('note')?.match(/^([A-G][♯♭#b]?)$/);
  if (!c && any && settings.mode === 'key') goNamed(any);
  if (any && q.get('to')) setTo(q.get('to')!);
  const mm = model as MapModel | undefined;   // drawn by setHome above
  if (nq && mm) {
    const pc = pcOf(nq[1].replace('#', '♯').replace(/(?<=.)b$/, '♭')), star = mm.triangles.find(t => t.star)?.place;
    const [, a0, b0] = star ?? ['up', 0, 0];
    const best = mm.notes.filter(n => fret([n.a, n.b]) === pc).sort((u, w) => Math.hypot(u.a - a0, u.b - b0) - Math.hypot(w.a - a0, w.b - b0))[0];
    if (best) selectNote([best.a, best.b]);
  }
  opened = true; syncAddress(); composer.keep();
}

// (F86) this version is made for a laptop or a desktop: a screen or window clearly too small gets a notice first
tellLateParts();
// (offered once, to someone who comes for the first time, not over what a link has brought)
addEventListener('load', () => { try { if (settings.mode !== 'key' || localStorage.getItem('tonnetz-tour') || /[?]/.test(location.search)) return; } catch { return; } void getTour().then(t => t.invite()).catch(() => {}); }, { once: true });
// (the notice of a screen too small: fetched only when the window is; `smallScreen.ts` has the same two numbers)
const tooSmall = () => { if (innerWidth >= 1100 && innerHeight >= 560) return; removeEventListener('resize', tooSmall); void import('./smallScreen').then(m => m.smallScreenNotice()); };
addEventListener('resize', tooSmall); tooSmall();
