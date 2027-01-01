// A shape put on the neck by hand (F229), new or changed from one on show: a click on a fret puts a finger there, one note a
// string; a click on a note takes it off; a string is open or muted by its mark at the nut. What it makes is read as
// the map's own Build reads its notes (gripRead.ts), and named as it changes. The map looks along; nothing is chosen until Done.
import { withCmd } from './keys';
import type { TypedChord } from '../models/chordText';
import { nameGrip, typedGrip, type GripName } from './gripRead';
import type { Frets } from '../models/grips';
import { hearButton } from './hear';
import { onMenu } from './menu';
import { fingerName, heldBy, holds, inReach, keepFingers, ownFingers, putFinger, THUMB, type Fingers } from './myFingers';
import { neckFrame, pcAt, wire } from './neck';
import { popup } from './popup';
import { drawn } from './progRow';
import { gripText } from '../models/instrument';
import { H, S } from './svg';
import './gripEdit.css';
import { ordinal, pcOf, pretty } from '../models/note';
import { boxes, LAST_FRET } from '../models/voicings';
import { noteIn } from '../models/naming';
import type { Key } from '../models/scales';

export interface GripHost {
  /** the key on the map: chords are named in it (naming.ts) */
  key(): Key;
  /** what it makes so far, drawn on the map as a look; null: the map as it was */
  look(c: TypedChord | null): void;
  /** the shape is chosen, for the chord it was opened on (`at`: which of the two; none: the first box) */
  done(name: string, frets: Frets, at: 'sel' | 'other'): void;
}
interface Step { g: Frets; f: Fingers }
interface Edit { was: TypedChord | null; at: 'sel' | 'other'; where: string; now: Step; back: Step[];
  /** the shape as it is being typed (F232), while that is what was done last; `fresh`: just opened */
  text?: string; typed?: boolean; fresh?: boolean;
  /** the place clicked last and whether a note was there, and a second click on it: the shape is done (F235) */ tap?: { on: boolean }; done?: boolean }
let ed: Edit | null = null;
const EMPTY: Frets = [null, null, null, null, null, null];
const fingersOf = (g: Frets): Fingers => [...(heldBy(g) ?? EMPTY)];
/** `where`: what was on show, so that something else chosen in the meantime ends it */
export function openGrip(was: TypedChord | null, g: Frets | null, at: 'sel' | 'other', where: string) { const f = g ?? EMPTY; ed = { was, at, where, now: { g: [...f], f: fingersOf(f) }, back: [], fresh: true }; }
/** still about what is on show; else it is over */
export const gripStands = (where: string) => { if (ed && ed.where !== where) end(); return !!ed; };
function end() { ed = null; shutMenu(); }

// ---- the finger on a note: a small menu by a right click on it, or a click on its number
const menu = H('div', { class: 'finger-menu', role: 'menu', 'aria-label': 'Finger' });
const shutMenu = () => menu.remove();
popup({ el: () => menu, open: () => menu.isConnected, close: shutMenu });
// (Esc gives up the change, a card open over it first; ⌘Z, Ctrl+Z off the Mac, takes one step back)
let keys: { cancel(): void; undo(): void } | null = null;
document.addEventListener('keydown', e => {
  if (!ed || !keys || (e.target as Element).closest?.('input:not(.gr-text), textarea, select')) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); keys.cancel(); }
  else if (withCmd(e) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); keys.undo(); }
}, true);

const DOT = 12.5, DIM = 7;
/** the scale is looked at in the meantime (F234): the shape waits as it is, off the map, for the Chord tab to be opened again */
export function setAside(o: GripHost) { if (!ed || !keys) return; keys = null; ed.fresh = true; shutMenu(); o.look(null); }
/** `tabs`: the neck's own, over it: this is its Chord tab */
export function drawGrip(el: HTMLElement, o: GripHost & { tabs: HTMLElement; level: string; back: string[]; home: number; redraw(): void }) {
  const e = ed!, { g, f } = e.now, beginner = o.level === 'beginner', read: GripName = nameGrip(g, o.key(), e.was), c = read.chord;
  const again = () => drawGrip(el, o);
  const step = (n: Step) => { e.back.push(e.now); e.now = n; e.text = undefined; e.typed = false; again(); };
  const put = (s: number, x: number | null) => { const n = [...g]; n[s] = x; step({ g: n, f: fingersOf(n) }); };
  /** a click on a place on the neck: a note put there, or taken off. A double click leaves it there and is Done, where the shape can be */
  const press = (ev: MouseEvent, s: number, fr: number, on: boolean) => {
    ev.stopPropagation(); if (ev.detail > 2) return;
    if (ev.detail === 2 && e.tap) { if (e.tap.on) e.now = e.back.pop() ?? e.now; e.tap = undefined; e.done = true; again(); return; }
    e.tap = { on }; put(s, on ? null : fr); };
  const half = e.text === undefined ? null : typedGrip(e.text), off = half && 'said' in half ? half : null;      // (typed, and not yet a shape)
  const undo = () => { if (off) { e.text = undefined; e.typed = false; again(); return; } const b = e.back.pop(); if (b) { e.now = b; e.text = undefined; e.typed = false; again(); } };
  const cancel = () => { end(); o.look(null); o.redraw(); };
  keys = { cancel, undo };
  o.look(c);

  // ---- the neck: the key's notes behind, the shape over them, and a place to click on every fret
  const any = boxes(0, false)[0], { svg, x, y } = neckFrame(any, [], '', false, `The neck, a shape put on it by hand: ${gripText(g)}${c ? `, ${c.name}` : ''}`, { sp: 30, shade: false });
  svg.classList.add('gripping');
  const noteAt = (s: number, fr: number) => { const pc = pcAt(s, fr), i = c?.notes.findIndex(n => pcOf(n) === pc) ?? -1; return { name: pretty(i >= 0 ? c!.notes[i] : o.back.find(n => pcOf(n) === pc) ?? noteIn(pc, o.key())), iv: i >= 0 ? c!.formula[i] : '' }; };
  for (let s = 0; s < 6; s++) for (let fr = 0; fr <= LAST_FRET; fr++) { const n = o.back.find(k => pcOf(k) === pcAt(s, fr)); if (!n || g[s] === fr || fr === 0 && g[s] === null) continue;
    svg.append(S('circle', { cx: x(fr), cy: y(s), r: DIM, class: 'sc-dot dim' }), S('text', { x: x(fr), y: y(s) + 3, class: 'sc-lab dim', 'text-anchor': 'middle' }, pretty(n))); }
  // (a finger laid across several strings)
  for (const k of new Set(f.filter(Boolean))) { const on = f.flatMap((j, s) => (j === k ? [s] : [])); if (on.length > 1) svg.append(S('line', { x1: x(g[on[0]]!), y1: y(on[0]), x2: x(g[on[0]]!), y2: y(on[on.length - 1]), class: 'fd-barre' })); }
  const strs = svg.querySelectorAll('.fd-str');
  for (let s = 0; s < 6; s++) {
    if (g[s] === null) strs[s]?.classList.add('muted');
    for (let fr = 0; fr <= LAST_FRET; fr++) {
      const on = g[s] === fr, x1 = fr ? wire(fr - 1) : x(0) - 14, x2 = fr ? wire(fr) : wire(0) - 1, what = on ? (fr ? 'take the finger off' : 'mute the string') : fr ? `${noteAt(s, fr).name}` : 'let the string ring open';
      const t = S('g', { class: `gr-at${on ? ' on' : ''}`, 'data-at': `${s}-${fr}` }); t.append(S('title', {}, `String ${6 - s}, ${fr ? `fret ${fr}` : 'open'}: ${what}`), S('rect', { x: x1, y: y(s) - 15, width: x2 - x1, height: 30, fill: 'transparent' }), ...(on ? [] : [S('circle', { cx: x(fr), cy: y(s), r: DOT, class: 'gr-ghost' })]));
      t.addEventListener('click', ev => press(ev, s, fr, on)); svg.append(t);
    }
    if (g[s] === null) { const cx = x(0), cy = y(s); svg.append(S('path', { d: `M${cx - 4.500} ${cy - 4.500}l9 9M${cx + 4.500} ${cy - 4.500}l-9 9`, class: 'fd-x gr-x' })); }
  }
  const openMenu = (s: number, at: { clientX: number; clientY: number }) => {
    const pick = (k: number | null) => () => { shutMenu(); if (k === null) { keepFingers(g, null); step({ g, f: fingersOf(g) }); } else { const n = putFinger(g, f, s, k); if (holds(g, n)) keepFingers(g, n); step({ g, f: n }); } };
    const one = (label: string, tip: string, k: number | null, on: boolean) => { const b = H('button', { type: 'button', role: 'menuitemradio', 'aria-checked': String(on), title: tip }, label); b.addEventListener('click', pick(k)); return b; };
    menu.replaceChildren(H('span', { class: 'k' }, 'Finger'), ...['index', 'middle', 'ring', 'little'].map((n, i) => one(String(i + 1), n, i + 1, f[s] === i + 1)), ...(s === 0 ? [one('T', 'thumb, over the neck', THUMB, f[s] === THUMB)] : []), ...(ownFingers(g) ? [one('Usual', 'the usual fingers for the whole shape', null, false)] : []));
    document.body.append(menu); const r = menu.getBoundingClientRect(); menu.style.left = `${Math.round(Math.max(8, Math.min(at.clientX - r.width / 2, innerWidth - r.width - 8)))}px`; menu.style.top = `${Math.round(at.clientY + r.height + 22 > innerHeight ? at.clientY - r.height - 14 : at.clientY + 16)}px`;
  };
  g.forEach((fr, s) => {
    if (fr === null) return;
    const n = noteAt(s, fr), one = !!c && !c.unnamed && pcOf(c.root) === pcAt(s, fr) ? ' one' : '', d = S('g', { class: `sc-note gr-note${one}`, 'data-at': `${s}-${fr}` });
    d.append(S('title', {}, `${n.name}${n.iv ? `: ${n.iv}` : ''} (string ${6 - s}, ${fr ? `fret ${fr}` : 'open'}). Click to ${fr ? 'take it off' : 'mute it'}${fr && !beginner ? '; right-click for its finger' : ''}`), S('circle', { cx: x(fr), cy: y(s), r: DOT, class: `sc-dot${one}` }),
      S('text', { x: x(fr), y: y(s) + (n.iv ? 0.200 : 4), class: `sc-lab${one}`, 'text-anchor': 'middle' }, n.name), ...(n.iv ? [S('text', { x: x(fr), y: y(s) + 8.800, class: `sc-iv${one}`, 'text-anchor': 'middle' }, n.iv)] : []));
    d.addEventListener('click', ev => press(ev, s, fr, true));
    if (fr && !beginner) onMenu(d, at => openMenu(s, at));
    svg.append(d);
    if (!fr) return;
    const bx = x(fr) + DOT + 5.500, k = f[s], b = S('g', { class: `gr-finger${k ? '' : ' none'}` });
    b.append(S('title', {}, k ? `Finger ${fingerName(k)}${beginner ? '' : '. Click to change it'}` : 'No finger yet. Click to set it'), S('circle', { cx: bx, cy: y(s), r: 8, class: 'fd-finger' }), S('text', { x: bx, y: y(s) + 3.500, class: 'fd-finger-n', 'text-anchor': 'middle' }, k ? fingerName(k) : '?'));
    if (!beginner) { b.addEventListener('click', ev => { ev.stopPropagation(); openMenu(s, ev as MouseEvent); }); onMenu(b, at => openMenu(s, at)); }
    svg.append(b);
  });

  // ---- beside it: what it is so far, and the way out
  const btn = (cls: string, label: (string | Node)[], tip: string, go: () => void, off = false) => { const b = H('button', { type: 'button', class: cls, title: tip, 'aria-label': tip, ...(off ? { disabled: '' } : {}) }, ...label); b.addEventListener('click', go); return b; };
  const fretted = g.filter(v => v), reach = inReach(g), can = !!c && reach && !off, some = g.some(v => v !== null);
  const why = off ? off.said : !c ? 'Two different notes at least' : !reach ? `No hand reaches from fret ${Math.min(...fretted as number[])} to fret ${Math.max(...fretted as number[])}` : '';
  const say = (...k: (Node | string)[]) => H('span', { class: 'said' }, ...k), notes = c ? c.notes.filter((_, i) => !read.without.includes(c.formula[i])) : [];
  const offer = (n: Frets) => { const m = nameGrip(n, o.key()).chord, b = H('button', { type: 'button', class: 'gr-btn offer', title: `Take it as ${gripText(n)}` }, H('span', {}, gripText(n)), ...(!m ? [] : m.unnamed ? [H('span', {}, m.name)] : [H('b', {}, m.name)])); b.addEventListener('click', () => step({ g: n, f: fingersOf(n) })); return b; };
  const lines = off ? [say(off.said), ...(off.offers.length ? [H('span', { class: 'gr-row' }, ...off.offers.map(offer))] : [])] : !some ? [say('Type its shape, the low E string first, or click the frets. Click a string’s × to let it ring open.')] : [
    ...(c ? [say(`Notes: ${notes.map(pretty).join(' ')}`)] : []), ...(c?.unnamed ? [say('No chord the app can name')] : []),
    ...(read.without.length && !beginner ? [say(`Without its ${read.without.map(ordinal).join(' and ')}`)] : []),
    ...(read.others.length && !beginner ? [say(`Also ${read.others.join(', ')}`)] : []),
    ...(!f.some((k, s) => g[s] && !k) || !reach ? [] : [say(beginner ? 'No usual fingering' : 'No usual fingering: click a ? to set your own')]), ...(!reach ? [say(why)] : [])];
  const text = H('input', { type: 'text', class: 'gr-text', 'aria-label': 'The shape as charts write it, low E first', title: 'The shape as charts write it, low E first: x32010, or x-10-12-12-12-10. Enter takes it', placeholder: 'x32010', value: e.text ?? (some ? gripText(g) : ''), spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
  // (drawn as it is typed, and one step for Undo however many keys it took)
  text.addEventListener('input', () => { const r = typedGrip(text.value), at = text.selectionStart ?? text.value.length;
    if ('grip' in r && gripText(r.grip) !== gripText(g)) { if (!e.typed) e.back.push(e.now); e.typed = true; e.now = { g: r.grip, f: fingersOf(r.grip) }; }
    e.text = text.value; again(); const t = el.querySelector<HTMLInputElement>('.gr-text')!; t.focus({ preventScroll: true }); t.setSelectionRange(at, at); });
  text.addEventListener('keydown', ev => { if (ev.key === 'Enter' && can) finish(); });
  const finish = () => { const to = c!.name, at = e.at; end(); o.look(null); o.done(to, g, at); };
  const name = off ? '…' : c ? c.unnamed ? notes.map(pretty).join(' ') : c.name : some ? `${noteAt(g.findIndex(v => v !== null), g.find(v => v !== null)!).name} …` : '…';
  const side = H('div', { class: 'ds-side gr-side' }, o.tabs, ...(e.was ? [H('div', { class: 'gr-head' }, H('span', { class: 'k' }, `${e.was.name}, changed by hand`))] : []),
    H('div', { class: 'gr-row' }, H('b', { class: `gr-name${c?.unnamed ? ' long' : ''}`, 'aria-live': 'polite' }, name), H('label', { class: 'gr-shape' }, H('span', { class: 'k' }, 'Shape'), text)),
    H('div', { class: 'gr-row' }, hearButton(name, some && !off ? g : null, off ? off.said : 'Put a finger on the neck to hear it'), btn('ricon gr-undo', [drawn('M6 3 3 6l3 3M3 6h7a3.500 3.500 0 0 1 0 7H7')], 'Undo', undo, !e.back.length && !off),
      btn('gr-btn go', ['Done'], can ? `Use this shape${c!.unnamed ? '' : `: ${c!.name}`} (Enter, or double-click its last note)` : why, finish, !can), btn('gr-btn', ['Cancel'], 'Leave it as it was (Esc)', cancel)),
    H('div', { class: 'cc-notes' }, ...lines));
  el.replaceChildren(H('div', { class: 'dock-scale' }, side, H('div', { class: 'ds-neck' }, svg)));
  if (e.done) { e.done = false; if (can) { finish(); return; } }
  // (ready to type in; not by touch, where the keyboard would cover the neck)
  if (e.fresh) { e.fresh = false; if (matchMedia('(pointer: fine)').matches) { text.focus({ preventScroll: true }); text.select(); } }
}
