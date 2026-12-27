// The panel for a clicked note: the chords built on it in any key (common to advanced, each with its shape on
// the lattice), then what it is in the home key. A row's click draws its chord on the map from the note.
import { mod, pcTD, xy, type Pt } from '../core/cd';
import { hearButton } from './hear';
import { info } from './info';
import { CHORD_TYPES, chordOn, noteInKey, type ChordType } from './notes';
import { H, S, warnIcon } from './svg';
import { pcOf, plainName, pretty } from './theory';
import { shownNumeral, type Key } from './transitions';

export interface ChordShape { name: string; root: number; shape: Pt[] }
export interface NotePanelEvents { chord(c: ChordShape | null): void; close(): void }

const typeOf = (sym: string) => CHORD_TYPES.find(c => c.sym === sym)!;

/** a chord's shape on the lattice, small: its tones at their true places (the map's geometry), the
 *  intervals between neighbors drawn as on the map, the root filled */
export function glyph(shape: Pt[]) {
  const ps = shape.map(p => xy(p)).map(([x, y]) => [x, -y] as Pt);
  const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
  const k = Math.min(56 / w, 34 / h, 30), W = 72, Hh = 46;
  const at = ([x, y]: Pt): Pt => [8 + (x - x0) * k + (56 - w * k) / 2, 6 + (y - y0) * k + (34 - h * k) / 2];
  const svg = S('svg', { class: 'cglyph', width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' });
  const adj = (u: Pt, v: Pt) => { const da = v[0] - u[0], db = v[1] - u[1]; return Math.abs(da) + Math.abs(db) === 1 || da * db === -1 && Math.abs(da) === 1; };
  for (let i = 0; i < shape.length; i++) for (let j = i + 1; j < shape.length; j++) for (let l = j + 1; l < shape.length; l++)
    if (adj(shape[i], shape[j]) && adj(shape[j], shape[l]) && adj(shape[i], shape[l]))
      svg.append(S('polygon', { points: [i, j, l].map(n => at(ps[n]).join(',')).join(' '), class: 'gtri' }));
  for (let i = 0; i < shape.length; i++) for (let j = i + 1; j < shape.length; j++) if (adj(shape[i], shape[j])) {
    const [[x1, y1], [x2, y2]] = [at(ps[i]), at(ps[j])], m3 = Math.abs(shape[j][0] - shape[i][0]) === 1 && shape[j][1] - shape[i][1] === -(shape[j][0] - shape[i][0]);
    svg.append(S('line', { x1, y1, x2, y2, class: m3 ? 'gm3' : 'ged' }));
  }
  for (let i = 1; i < shape.length; i++) if (!shape.some((o, j) => j !== i && adj(o, shape[i]))) {
    const [[x1, y1], [x2, y2]] = [at(ps[0]), at(ps[i])];
    svg.append(S('line', { x1, y1, x2, y2, class: 'gfar' }));
  }
  ps.forEach((p, i) => { const [x, y] = at(p); svg.append(S('circle', { cx: x, cy: y, r: 3.6, class: i ? 'gdot' : 'groot' })); });
  return svg;
}

/** a row that shows a chord on the map: a toggle, one at a time across the panel */
function shows(b: HTMLElement, c: ChordShape, ev: NotePanelEvents) {
  b.setAttribute('aria-pressed', 'false');
  b.title = 'Show this chord on the map';
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.closest('.panel')!.querySelectorAll('[aria-pressed="true"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', String(on));
    ev.chord(on ? c : null);
  });
  return b;
}
const sec = (title: string, ...body: Node[]) => H('section', { class: 'psec' }, H('h3', {}, title), ...body);
const group = (title: string, note: string, ...body: Node[]) =>
  H('div', { class: 'pgroup' }, H('h2', { class: 'gtitle' }, title), ...(note ? [H('p', { class: 'gnote' }, note)] : []), ...body);


/** the note panel, by level (as the chord panel): the home key first, then the chords built on the note.
 *  Beginner: its place in the key and the key's chords that hold it; Intermediate adds its role, the key's chords on
 *  it, what is worth knowing and every chord type on it; Advanced adds its pure pitch (`pure`, from the lattice) */
export function renderNotePanel(box: HTMLElement, note: string, alt: string | undefined, mapDegree: string, key: Key, keyName: string, ev: NotePanelEvents,
  level: 'beginner' | 'intermediate' | 'advanced' = 'intermediate', pure?: string[]) {
  box.replaceChildren();
  const n = pretty(note), k = noteInKey(key, note), pc = pcOf(note), beginner = level === 'beginner', adv = level === 'advanced';
  // a minor key's raised 7th (G♯ in A minor) is off the natural-minor scale, yet the key's V and V7 hold it
  // the chords built on it are named from a root players write: a note titled E♯, B♯, F♭, C♭ or with a double sharp or
  // flat (a key's own 7th, say: B♯ in C♯ minor, C𝄪 in D♯ minor) has its list on F, C, E, B or D, one root for the whole
  // list (R7E13, RR2E15). The title then carries that name as its "also", at every level, so the panel never changes
  // a note's name unsaid (RR3H3); any other note of the key has one name, and Beginner one name for every other note
  const root = plainName(note), rn = pretty(root);
  const also = alt && !beginner ? pretty(alt) : rn !== n ? rn : undefined;
  const raised = key.kind === 'm' && !key.mode && mod(pc - pcOf(key.tonic), 12) === 11 && /7/.test(mapDegree);   // spelled as a 7th, not A♭
  box.append(
    H('div', { class: 'phead' }, H('h2', {}, n, H('span', { class: 'sub' }, also ? `note · also ${also}` : 'note')), hearButton(n, [null, null, null, mod(pc - 7, 12), null, null])),
    H('p', { class: 'pkey' }, ...(raised ? [beginner ? `The raised 7th of ${keyName}` : `The raised 7th of ${keyName} · degree ${mapDegree}`]
      : k.onScale ? [beginner ? `Note ${mapDegree} of ${keyName}` : `Degree ${mapDegree} of ${keyName}`]
      : [H('span', { class: 'warn' }, warnIcon(), `Outside ${keyName}`), ...(beginner ? [] : [H('span', { class: 'but' }, `· degree ${mapDegree}`)])])));
  // its two distances from home (F103), as the chord panel gives a chord's; Beginner has neither
  const up = mod(pc - pcOf(key.tonic), 12);
  if (up && !beginner) box.append(H('p', { class: 'pdist' }, `From ${pretty(key.tonic)}: `, H('b', {}, `VL ${Math.min(up, 12 - up)}`), info('vl'), ' · ', H('b', {}, `TD₁₂ ${pcTD(up).toFixed(2)}`), info('td')));

  // ---- the home key
  const chordRow = (name: string, numeral: string, root: string, sym: string, what: string) => {
    const t = typeOf(sym === '7' || sym === 'maj7' || sym === 'm7' || sym === 'ø7' || sym === '°' || sym === 'm' ? sym : '');
    const b = H('button', { type: 'button', class: 'irow' }, H('span', { class: 'itxt' },
      // (Beginner: no Roman numeral in a panel, decision 25; the map keeps its own as marks, decision 26: RR2E1)
      H('span', { class: 'ihead' }, H('b', {}, pretty(name)), ...(beginner ? [] : [H('span', { class: 'rn' }, `(${shownNumeral(numeral, key)})`)]), H('span', { class: 'term' }, what))));
    return H('li', {}, shows(b, { name: pretty(name), root: pcOf(root), shape: chordOn(root, t).shape }, ev));
  };
  const keyBody: Node[] = [];
  if (raised) keyBody.push(H('p', { class: 'prole' }, beginner ? 'Not one of the key’s seven notes: it is the key’s 7th note raised a half step, so that it sits one fret under home and leads up to it. It is the 3rd of the key’s major chord on the 5th.' : k.off ?? ''));
  else if (!k.onScale) keyBody.push(H('div', { class: 'outside' },
    H('p', {}, beginner ? 'It is not one of the key’s seven notes.' : k.off ?? 'A chromatic note here: it passes between the scale’s notes.')));
  else if (k.name && !beginner) keyBody.push(H('p', { class: 'prole' }, H('b', {}, k.name[0].toUpperCase() + k.name.slice(1)), `: ${k.tendency}.`));
  // the key's chords that hold it, in one list: those built on it first (a minor key's V and V7 before its v and v7, F120)
  const fifth = key.kind === 'm' && !key.mode && mod(pc - pcOf(key.tonic), 12) === 7, big = (q: string) => fifth && (q === '' || q === '7');
  const on = beginner ? [] : [...k.onIt].sort((a, b) => +big(b.quality) - +big(a.quality)), had = new Set(on.map(c => pretty(c.chord)));
  const held = [...k.inChords].sort((a, b) => +(pcOf(b.root) === pc) - +(pcOf(a.root) === pc) || (pcOf(a.root) === pc ? +big(b.quality) - +big(a.quality) : 0)).filter(c => !had.has(pretty(c.chord)));
  if (on.length + held.length) keyBody.push(sec(beginner ? `Chords in ${keyName} with ${n} in them` : `The key’s chords that hold ${n}`, H('ol', { class: 'into plain' },
    ...on.map(c => chordRow(c.chord, c.numeral, c.root, c.quality, `its root${big(c.quality) ? ', with the raised 7th (harmonic minor)' : ''}`)),   /* only V and V7 hold it (R7E1) */
    ...held.map(c => chordRow(c.chord, c.numeral, c.root, c.quality, beginner ? '' : `its ${c.part}`)))));
  if (k.facts.length && !beginner) keyBody.push(sec('Worth knowing', H('ul', { class: 'facts' }, ...k.facts.map(f => H('li', {}, f)))));
  // its pure pitch: Advanced only, from the lattice point clicked (N5)
  if (adv && pure?.length) keyBody.push(sec('Pure pitch', H('ul', { class: 'facts' }, ...pure.map(f => H('li', {}, f)))));
  // one count for notes and chords, said once (decisions 2, 26)
  const counts = `Degrees count from ${beginner ? 'home' : 'the tonic'}, ${pretty(key.tonic)}, against the major scale.`;   // (Beginner's word is "home": RR2E15)
  box.append(group(beginner ? `${n} in ${keyName}` : `Note ${n}: in the context of the key of ${keyName}`, counts, ...keyBody));

  // ---- chords built on it, in any key (Beginner: the major and minor chords only)
  const groups = [...new Set(CHORD_TYPES.map(c => c.group))].filter(g => !beginner || g === 'Triads');
  const row = (c: ChordType) => {
    // (a chord whose spelling from this name takes a triple sharp or flat, C♭°7's B𝄫♭, is named from the plain
    // root, B°7: R7E13)
    const on = chordOn(root, c);
    const b = H('button', { type: 'button', class: 'move crow' }, glyph(on.shape),
      H('span', { class: 'mtxt' },
        H('span', { class: 'ihead' }, H('b', {}, on.name), H('span', { class: 'term' }, c.name)),
        H('small', {}, on.notes.join(' · '), ...(beginner ? [] : [H('span', { class: 'formula' }, `  ${on.formula.join(' ')}`)])),
        H('span', { class: 'about' }, beginner ? c.plain ?? c.use : c.use)));
    return shows(b, { name: on.name, root: pc, shape: on.shape }, ev);
  };
  box.append(group(beginner ? `Chords built on ${rn}` : 'Any key', beginner ? '' : `Chords with ${rn} as the root, the simplest first. Each shape is the chord on the map’s lattice.`,
    ...groups.map(g => sec(g, H('div', { class: 'moves' }, ...CHORD_TYPES.filter(c => c.group === g && (!beginner || c.sym === '' || c.sym === 'm')).map(row))))));
}
