// The user's own progression (DO-6, COMP-4): a strip under the toolbar. Chords are put in from the map, the Chord box, a
// progression of the lists, or the ones that can come next; heard, once or round and round; reordered, moved to another
// key. It is kept in the address, so a link holds it, and in the browser.
import { mod } from '../core/cd';
import { beginnerChordName, chordOf, type Level } from './chordRead';
import type { TypedChord } from './chordText';
import { tonicName } from './homeMap';
import { stopPlaying } from './play';
import { drawn, playButton, sameChord } from './progRow';
import { moveRowTo, nextFrom, readRow, ROW_MAX, writeRow } from './row';
import { H } from './svg';
import { pcOf } from './theory';
import { countMinor, numeralFor, type Key } from './transitions';

interface Host {
  read(): { key: Key; keyName: string; lv: Level; shown: string | null; on: boolean };
  sound(c: TypedChord | null): void; pick(c: TypedChord): void; move(tonic: string): void; resized(): void;
}
const STORE = 'tonnetz-row', LEFT = 'M10 3 5 8l5 5', RIGHT = 'M6 3l5 5-5 5', CROSS = 'M4 4l8 8M12 4l-8 8';
const SPEEDS: [string, number][] = [['Slow', 1.7], ['Medium', 1.15], ['Fast', 0.75]];
export function makeRowBar(host: Host) {
  const fromLink = new URLSearchParams(location.search).get('row');
  let row: string[] = [], at = -1, open = false, loop = false, sec = 1.15, playing = false;
  const past: string[][] = [];
  try { const s = JSON.parse(localStorage.getItem(STORE) || '{}'); row = readRow(String(s.row ?? '')); open = !!s.open && row.length > 0; } catch { /* no storage */ }
  if (fromLink !== null) { row = readRow(fromLink); open = row.length > 0; }
  at = row.length - 1;
  const el = H('section', { class: 'rowbar', 'aria-label': 'Your progression' });
  const count = H('b', { class: 'rcount' }), button = H('button', { type: 'button', class: 'toggle rowbtn', title: 'Put chords one after another, hear them and keep them' }, 'Progression', count);
  button.addEventListener('click', () => { open = !open; if (!open) stopPlaying(); keep(); draw(); });
  const keep = () => {
    try { localStorage.setItem(STORE, JSON.stringify({ row: writeRow(row), open })); } catch { /* no storage */ }
    const u = new URL(location.href); if (row.length && open) u.searchParams.set('row', writeRow(row)); else u.searchParams.delete('row');
    history.replaceState(history.state, '', u);
  };
  const change = (next: string[], where: number) => { stopPlaying(); past.push(row); if (past.length > 50) past.shift(); row = next.slice(0, ROW_MAX); at = Math.min(where, row.length - 1); open = true; keep(); draw(); };
  /** chords put in after the one marked */
  const put = (names: string[]) => change([...row.slice(0, at + 1), ...names, ...row.slice(at + 1)], at + names.length);
  const icon = (d: string, label: string, go: () => void, off = false) => { const b = H('button', { type: 'button', class: 'ricon', title: label, 'aria-label': label }, drawn(d)); b.disabled = off; b.addEventListener('click', go); return b; };
  const text = (t: string, title: string, go: () => void, cls = 'rtext') => { const b = H('button', { type: 'button', class: cls, title }, t); b.addEventListener('click', go); return b; };
  let was = '';
  function draw() {
    const { key, keyName, lv, shown, on } = host.read(), beginner = lv === 'beginner', name = (n: string) => beginner ? beginnerChordName(n, key) : n;
    button.setAttribute('aria-pressed', String(open)); button.hidden = !on; count.textContent = row.length ? String(row.length) : ''; el.hidden = !on || !open;
    was = JSON.stringify([key, lv, shown, on]);
    const chords = row.map(n => chordOf(n)!), chips = chords.map((c, i) => {
      const num = beginner ? '' : numeralFor(key, c), b = H('button', { type: 'button', class: 'pchip' + (i === at ? ' here' : ''), 'aria-pressed': String(i === at), title: `${name(c.name)}: show it, and add the next chord after it` }, H('b', {}, name(c.name)), ...(beginner ? [] : [H('small', {}, num ? countMinor(num) : '–')]));
      b.addEventListener('click', () => { at = i; host.pick(c); draw(); });
      return b; });
    const play = playButton('your progression', () => chords, () => chips, { sound: c => { playing = !!c; host.sound(c); if (!c) sync(); } }, sec, () => loop);
    const lp = H('button', { type: 'button', class: 'rtext', 'aria-pressed': String(loop), title: 'Play it round and round' }, 'Loop'); lp.addEventListener('click', () => { loop = !loop; lp.setAttribute('aria-pressed', String(loop)); });
    const sp = H('select', { class: 'kany', 'aria-label': 'Speed' }, ...SPEEDS.map(([l, v]) => H('option', { value: v, ...(v === sec ? { selected: '' } : {}) }, l))) as HTMLSelectElement;
    sp.addEventListener('change', () => { stopPlaying(); sec = Number(sp.value); draw(); });
    const to = H('select', { class: 'kany', 'aria-label': 'Move it to another key', title: 'Every chord keeps its place in the key; home moves with them' }, H('option', { value: '' }, 'Move to …'),
      ...[...Array(11).keys()].map(i => tonicName(mod(pcOf(key.tonic) + i + 1, 12), key.kind, key.mode)).map(t => H('option', { value: t }, t + key.kind))) as HTMLSelectElement;
    to.addEventListener('change', () => { const t = to.value; if (!t) return; change(moveRowTo(row, key.tonic, t), at); host.move(t); });
    const link = text('Copy link', 'A link that opens this progression', () => { const done = (t: string) => { link.textContent = t; setTimeout(() => { link.textContent = 'Copy link'; }, 1600); };
      const p = navigator.clipboard?.writeText(location.href); if (p) p.then(() => done('Copied'), () => done('Copy it from the address bar')); else done('Copy it from the address bar'); });
    const add = shown && chordOf(shown) ? [text(`Add ${name(shown)}`, 'Add the chord on display', () => put([shown]), 'radd')] : [];
    const undo = past.length ? [text('Undo', 'Take back the last change', () => { stopPlaying(); row = past.pop()!; at = row.length - 1; keep(); draw(); })] : [];
    const next = at >= 0 ? nextFrom(row[at], key, lv) : [];
    const nx = next.map(c => { const b = H('button', { type: 'button', class: 'pchip next', title: `Add ${name(c.name)}` }, H('b', {}, name(c.name)), ...(beginner ? [] : [H('small', {}, countMinor(numeralFor(key, c)) || '–')])); b.addEventListener('click', () => { put([c.name]); host.pick(c); }); return b; });
    el.replaceChildren(
      ...(row.length ? [H('div', { class: 'rline' }, play, H('div', { class: 'pchips rchips' }, ...chips), ...add, H('span', { class: 'rend' }, lp, sp, to, link, ...undo, text('Clear', 'Take every chord out', () => change([], -1))))]
        : [H('div', { class: 'rline' }, H('p', { class: 'rhint' }, `Pick a chord on the map and add it, or press + beside a progression in the panel. It plays in ${keyName}, and a link keeps it.`), ...add, ...undo)]),
      ...(row.length ? [H('div', { class: 'rline rnext' }, H('span', { class: 'redit' }, icon(LEFT, `Move ${name(row[at])} earlier`, () => { const r = [...row]; [r[at - 1], r[at]] = [r[at], r[at - 1]]; change(r, at - 1); }, at < 1),
        icon(RIGHT, `Move ${name(row[at])} later`, () => { const r = [...row]; [r[at + 1], r[at]] = [r[at], r[at + 1]]; change(r, at + 1); }, at >= row.length - 1),
        icon(CROSS, `Take ${name(row[at])} out`, () => change(row.filter((_, i) => i !== at), Math.max(at - 1, 0)))),
        ...(nx.length ? [H('span', { class: 'rl' }, `After ${name(row[at])}:`), H('div', { class: 'pchips' }, ...nx)] : []))] : []));
    host.resized();
  }
  /** drawn again when the key, the level or the chord on display is another; not while it plays, which lights its own chips */
  function sync() { if (playing) return; const { key, lv, shown, on } = host.read(); if (JSON.stringify([key, lv, shown, on]) !== was) draw(); }
  return { el, button, sync, /** chords put in after the one marked; where they begin on that very chord it is not put in twice (F124) */
    take: (cs: TypedChord[]) => { const last = at >= 0 ? chordOf(row[at]) : null, add = last && cs.length > 1 && sameChord(cs[0], last) ? cs.slice(1) : cs; put(add.map(c => c.name)); } };
}
