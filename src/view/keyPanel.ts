// The key's view, shown while nothing is picked (F99, PANEL-6): its notes, its chords by the job they do, progressions and
// endings to play, the chords players bring in from outside, and the way to another key and back. It has no facts of its
// own: the jobs are theory.ts's, the progressions the library's, the ways between keys changeKey.ts's.
import { mod } from '../core/cd';
import { calledKey, idOf, nearKeys, noteChange, routes, sharedChords, type KeyId, type Route } from './changeKey';
import { list, section } from './chordPanel';
import { atLeast, keyChords, type Level } from './chordRead';
import { calledIn } from '../models/naming';
import { chordOf, type TypedChord } from '../models/chordText';
import { homeCalled, homeRoot, keysFrom, otherName, tonicName, MODE, scaleOf, type Key } from '../models/scales';
import { cadencesOf, chordAt, modeOf, progressionsOf } from './progressions';
import { progressionOf, songSet, type Song } from './songs';
import { chordsRow, progRow, songRow, showChip, type PlayEvents } from './progRow';
import { H } from './svg';
import { functionIn } from '../models/facts';
import { INTERVALS, pcOf, pretty, spellUp, isDouble } from '../models/note';
import { countMinor, numeralOf } from '../models/numerals';
import { inKey } from './transitions';

export interface KeyEvents extends PlayEvents { home(k: KeyId): void }
type Q = '' | 'm' | '°';
export interface KeyRow { label: string; plain: string; about: string;
  /** a Beginner's line, where the row needs one */
  note?: string; chords: { c: TypedChord; under: string }[] }
const JOBS: [string, string, string][] = [
  ['tonic', 'Home', 'Home and the chords that can stand in for it.'], ['subdominant', 'Away from home', 'They lead away from home, and on to the dominant.'],
  ['dominant', 'Tension: pulls home', 'They pull back home.']];
/** the key's own chords by their job; a mode's in the order of its scale (function belongs to major and minor) */
export function chordsByJob(key: Key): KeyRow[] {
  const ys = keyChords(key).map(y => ({ c: chordOf(y.root + y.q)!, num: numeralOf(key, y.root, y.q as Q) }));
  if (key.mode) { const own = pcOf(key.tonic) + MODE[key.mode].own[1], has = (c: TypedChord) => c.notes.some(n => mod(pcOf(n) - own, 12) === 0);
    const row = (label: string, about: string, l: typeof ys): KeyRow => ({ label, plain: label, about, chords: l.map(x => ({ c: x.c, under: x.num })) });
    return [row('Home', 'Staying on it is what makes the mode heard.', ys.filter(y => pcOf(y.c.root) === pcOf(key.tonic))),
      row(`With the ${MODE[key.mode].own[2]}, the mode’s own note`, 'They say which mode it is.', ys.filter(y => pcOf(y.c.root) !== pcOf(key.tonic) && has(y.c))),
      row('The others', '', ys.filter(y => pcOf(y.c.root) !== pcOf(key.tonic) && !has(y.c)))]; }
  const name = (f: string) => f[0].toUpperCase() + f.slice(1);
  // (a minor key's v and ♭VII: the softer way home, apart from V)
  const soft = (n: string) => n === 'v' || n === 'VII', rows = JOBS.map(([f, plain, about]): KeyRow => ({ label: name(f), plain, about, chords: ys.filter(y => functionIn(key, y.c) === f && !soft(y.num)).map(y => ({ c: y.c, under: countMinor(y.num) })) }));
  if (key.kind) { rows[2].chords.push({ c: chordOf(spellUp(key.tonic, 6, 11) + '°')!, under: 'vii°' });
    rows[2].about = `They hold ${pretty(spellUp(key.tonic, 6, 11))}, the raised 7th, which pulls back home.`;
    rows[2].note = `These two use ${pretty(spellUp(key.tonic, 6, 11))} in place of ${pretty(spellUp(key.tonic, 6, 10))}: it is one fret under home.`;
    rows.push({ label: 'A softer way home', plain: 'A gentler pull home', about: 'No leading tone: the sound of natural minor.', chords: ys.filter(y => soft(y.num)).map(y => ({ c: y.c, under: countMinor(y.num) })) }); }
  return rows;
}
/** chords from outside that players bring into the key, by why they fit; from Intermediate, for major and minor */
export function chordsFromOutside(key: Key, lv: Level): KeyRow[] {
  if (key.mode || lv === 'beginner') return [];
  const adv = atLeast(lv, 'advanced'), at = (n: string, under = n) => ({ c: chordAt(key.tonic, n), under }), out: KeyRow[] = [];
  const seen = new Set<string>(), doms = keyChords(key).filter(y => y.q !== '°' && pcOf(y.root) !== pcOf(key.tonic)
    // (a minor key's dominant is its major V: B7 → E in A minor, not → Em)
    && !(key.kind && y.q === 'm' && pcOf(y.root) === mod(pcOf(key.tonic) + 7, 12))).flatMap(y => {
    const c = chordAt(y.root, 'V7'); if (inKey(key, c.notes) || seen.has(c.name)) return []; seen.add(c.name); return [{ c, under: `→ ${y.root}${y.q}` }]; });
  out.push({ label: 'Dominant 7ths of its chords', plain: '', about: 'Each pulls to one chord of the key (secondary dominants).', chords: doms });
  out.push(key.kind ? { label: 'Borrowed', plain: '', about: 'IV has the raised 6th, Dorian’s; I is the major home, for an ending (the Picardy third).', chords: [at('IV'), at('I')] }
    : { label: `Borrowed from ${key.tonic} minor`, plain: '', about: 'The same home with the minor key’s notes (modal mixture).', chords: ['iv', '♭III', '♭VI', '♭VII'].map(n => at(n)) });
  if (adv) out.push({ label: 'A half step above home', plain: '', about: '♭II, the Neapolitan, leads to V; ♭II7, the tritone substitute, straight home.', chords: [at('♭II'), at('♭II7')] });
  if (adv) out.push({ label: 'Leading-tone 7ths', plain: '', about: 'Diminished 7ths a half step below a chord of the key.', chords: keyChords(key).filter(y => y.q !== '°' && pcOf(y.root) !== pcOf(key.tonic)).flatMap(y => {
    // (nor the key's own leading-tone 7th under another name: B°7 in A minor is G♯°7)
    const c = chordOf(spellUp(y.root, 6, 11) + '°7'), has = [...scaleOf(key), ...(key.kind ? [11] : [])].map(s => mod(pcOf(key.tonic) + s, 12));
    return c && !isDouble(c.root) && !c.notes.every(n => has.includes(pcOf(n))) && !(key.kind && y.q === 'm' && pcOf(y.root) === mod(pcOf(key.tonic) + 7, 12)) ? [{ c, under: `→ ${y.root}${y.q}` }] : []; }) });
  return out;
}

const said = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
/** what changes between two keys' notes, in one line */
export function changeLine(from: KeyId, to: KeyId): string {
  const d = noteChange(from, to);
  if (!d.in.length) return 'The same seven notes, with home on another one.';
  return d.in.length === 1 ? `One note changes: ${d.out[0]} becomes ${d.in[0]}.` : `${['Two', 'Three', 'Four', 'Five', 'Six'][d.in.length - 2]} notes change: ${said(d.out)} go, ${said(d.in)} come in.`;
}
const same = (a: KeyId, b: KeyId) => pcOf(a.tonic) === pcOf(b.tonic) && a.kind === b.kind;
const asNamed = (k: KeyId): KeyId => ({ tonic: tonicName(homeRoot(k), k.kind), kind: k.kind });
/** the key the user is looking at going to: kept while the app is open, so that home can move there and the way back shows */
let going: KeyId | null = null;
/** the genre open in Progressions, kept while the app is open; undefined: the first; null: closed by the user */
let genre: string | null | undefined;

export function renderKeyPanel(box: HTMLElement, key: Key, keyName: string, lv: Level, ev: KeyEvents, to?: KeyId | null) {
  const beginner = lv === 'beginner', mode = modeOf(key), steps = scaleOf(key);
  // (F♯ and G♭ major, D♯ and E♭ minor: one key, six sharps or six flats; the other name is one press away, F371)
  const twin = () => { const o = key.mode || beginner ? null : otherName(homeRoot(key), key.kind); if (o === null) return []; const t = { tonic: tonicName(o, key.kind), kind: key.kind }, b = H('button', { type: 'button', class: 'ktwin' }, homeCalled(o, key.kind));
    b.addEventListener('click', () => ev.home(t)); return [H('p', { class: 'twin' }, 'Also written ', b)]; };
  if (to !== undefined) going = to;
  const nums = INTERVALS.map(d => (d === '♭5' ? '♯4' : d)), nameOf = (c: TypedChord) => beginner ? calledIn(c.name, key) : c.name;
  box.replaceChildren(H('div', { class: 'phead' }, H('h2', {}, keyName, H('span', { class: 'sub' }, key.mode ? 'mode' : 'key'))),
    H('p', { class: 'pnotes' }, ...steps.flatMap((s, d) => [...(d ? [' · '] : []), H('b', {}, pretty(spellUp(key.tonic, d, s))), ...(beginner ? [] : [` ${nums[s]}`])])),
    ...twin(), H('p', { class: 'hint' }, 'Click on a chord or a note and find out more about them.'));
  const chip = ({ c, under }: { c: TypedChord; under: string }) => { const n = nameOf(c), b = H('button', { type: 'button', class: 'pchip' }, H('b', {}, n), ...(beginner || !under ? [] : [H('small', {}, under)]));
    return showChip(b, c, n, ev); };
  const rows = (l: KeyRow[]) => l.filter(r => r.chords.length).map(r => H('div', { class: 'kjob' }, H('p', { class: 'khd' }, H('b', {}, beginner ? r.plain : r.label)),
    H('div', { class: 'pchips' }, ...r.chords.map(chip)), ...((beginner ? r.note : r.about) ? [H('p', { class: 'about' }, (beginner ? r.note : r.about)!)] : [])));
  box.append(section('Chords of the key', 'keyChords', ...rows(chordsByJob(key))));
  // ---- change key, right after its chords (F116)
  // (the ways between keys are major's and minor's; a mode has no dominant of its own to go by)
  if (!key.mode) box.append(section('Change key', 'changeKey', changeKey()));

  // ---- what is played in it
  // (songs a player knows, by genre, one genre open at a time; a mode has its few progressions: F142)
  const cads = cadencesOf(mode, lv), sets = songSet(mode, lv), one = sets.some(g => g.genre === genre) ? genre : genre === null ? null : sets[0]?.genre;
  const row = (x: Song) => (x.title ? songRow(x, progressionOf(x), key, lv, ev, k => stay(x, () => ev.home(k))) : progRow({ ...progressionOf(x), styles: [] }, key, lv, ev));
  // (the song pressed stays where it was on the screen while the panel is written again round it, F265)
  const stay = (x: Song, go: () => void) => { const at = () => [...box.querySelectorAll<HTMLElement>('details.genre[open] .prow')].find(r => r.querySelector('.phd b')?.textContent === x.title), was = at()?.getBoundingClientRect().top ?? 0;
    const back = () => { const r = at(); let e = r?.parentElement ?? null; while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (r && e) e.scrollTop += r.getBoundingClientRect().top - was; };
    go(); back(); requestAnimationFrame(back); };
  const fold = (g: (typeof sets)[number]) => { const d = H('details', { class: 'genre', name: 'genre', ...(g.genre === one ? { open: '' } : {}) },
      H('summary', {}, H('b', {}, g.genre), H('small', {}, [...new Set(g.songs.flatMap(x => (x.by && !/^A /.test(x.by) ? [x.by] : [])))].join(', '))), H('div', { class: 'prows' }, ...g.songs.map(row))) as HTMLDetailsElement;
    d.addEventListener('toggle', () => { if (d.open) { genre = g.genre; d.parentElement?.querySelectorAll<HTMLDetailsElement>('details.genre').forEach(o => { if (o !== d) o.open = false; }); } else if (genre === g.genre) genre = null; }); return d; };
  box.append(section('Progressions', 'progressions', H('p', { class: 'about' }, sets.length ? `Songs players know, moved to ${keyName}.` : 'Chords in a row, in common use.'),
      ...(sets.length ? sets.map(fold) : [H('div', { class: 'prows' }, ...progressionsOf(mode, lv).map(p => progRow(p, key, lv, ev)))])),
    section('Ways to end a phrase', 'cadence', list(cads.map(c => progRow(c, key, lv, ev)), beginner ? 3 : 4, 'prows')));
  const outside = chordsFromOutside(key, lv);
  if (outside.length) box.append(section('Chords from outside', 'toAny', ...rows(outside)));

  function changeKey(): HTMLElement {
    const from = idOf(key), near = nearKeys(from).map(asNamed), slot = H('div', { class: 'kchange' });
    if (going && same(going, from)) going = null;
    const pick = (k: KeyId | null) => { going = k; draw(); };
    const row = (r: Route) => chordsRow({ id: r.name, title: r.name, about: beginner ? r.plain : r.about, chords: r.chords, names: r.chords.map(nameOf), under: beginner ? [] : r.nums }, ev);
    const draw = () => {
      const t = going && (!beginner || near.some(n => same(n, going!))) ? going : null;
      const keys = near.map(k => { const b = H('button', { type: 'button', class: 'pchip kpick', 'aria-pressed': String(!!t && same(k, t)) }, H('b', {}, calledKey(k))); b.addEventListener('click', () => pick(t && same(k, t) ? null : k)); return b; });
      const sel = H('select', { class: 'kany', 'aria-label': 'Another key' }, H('option', { value: '' }, 'Another key …'),
        ...(['', 'm'] as const).flatMap(k => keysFrom(pcOf(from.tonic), k, undefined, 7)).filter(k => !same(k, from))
          .map(k => H('option', { value: calledKey(k), ...(t && calledKey(k) === calledKey(t) ? { selected: '' } : {}) }, calledKey(k)))) as HTMLSelectElement;
      sel.addEventListener('change', () => { const [tonic, m] = sel.value.split(' '); pick(sel.value ? { tonic, kind: m === 'minor' ? 'm' : '' } : null); });
      slot.replaceChildren(H('p', { class: 'about' }, beginner ? 'Keys with almost the same notes.' : 'The closely related keys, or any other.'), H('div', { class: 'pchips' }, ...keys, ...(beginner ? [] : [sel])));
      if (!t) return;
      const sh = sharedChords(from, t), go = H('button', { type: 'button', class: 'kgo' }, `Make ${calledKey(t)} home`);
      go.addEventListener('click', () => { going = from; ev.home(t); });
      slot.append(H('p', { class: 'plain' }, changeLine(from, t)),
        ...(sh.length ? [H('div', { class: 'kjob' }, H('p', { class: 'khd' }, H('b', {}, 'Chords in both')), H('div', { class: 'pchips' }, ...sh.map(s => chip({ c: s.chord, under: `${s.from} = ${s.to}` }))))] : []),
        H('p', { class: 'khd' }, H('b', {}, `To ${calledKey(t)}`)), list(routes(from, t, lv).map(row), 2, 'prows'),
        H('p', { class: 'khd' }, H('b', {}, `Back to ${calledKey(from)}`)), list(routes(t, from, lv).map(row), 2, 'prows'), go);
    };
    draw();
    return slot;
  }
}
