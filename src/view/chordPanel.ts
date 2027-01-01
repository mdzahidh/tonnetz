// The chord panel: one layout for any chord, picked on the map or typed in. It asks the same questions in the same order
// at every level, and a higher level only adds rows, sections and terms. Two halves (F98, PANEL-5):
//   in the key: what it is · its job · where it goes · what leads here · stands in for · progressions · cadences · keys
//   on its own, in any key: color it (the same root) · where it pulls · smoothest moves · chromatic moves
// "Where it goes" and "What leads here" are function (what players and composers do next); "Smoothest moves" is voice leading
// (what the hand does cheaply). Each move is listed once, in the section of the question it answers, with its
// numerals in the home key. A row shows its move on the map and the neck; the card's Go goes there.
import { otherName } from '../models/chordTypes';
import { inversionOf, sameNotes } from './chordBuild';
import { atLeast, keySpelling, outsideWord, asLeadingTone7, readIn, saysLess, type ChordCtx, type Level, type MoveData } from './chordRead';
import { chordOf, type TypedChord } from '../models/chordText';
import { isTonic } from '../models/facts';
import { byUse as byUseOf } from '../models/moves';
import { info } from './info';
import { cadencesOf, chordsOf, modeOf } from './progressions';
import { changeLine } from './hear';
import { songsSaid, songsWith } from './songs';
import { holds, progRow, type PlayEvents } from './progRow';
import { glyph } from './glyph';
import { previews, resolveSection, tritoneDiagram, type PanelEvents, type Preview } from './panel';
import { H, warnIcon } from './svg';
import { alsoPlain } from '../models/naming';
import { keysOf } from './theory';
import { pcOf, pretty, spellUp, isTheoretical } from '../models/note';
import { mod } from '../core/cd';
import { PLAIN_NAME, PLAIN_USE, plainDegree, plainJob, plainMove } from './plainWords';
import { countMinor, numeralFor, ofNumeral } from '../models/numerals';
import { inKey, outsideNotes, voiceMoves, type VoiceMove } from './transitions';
import type { Key } from '../models/scales';

export { LEVELS, type ChordCtx, type Level } from './chordRead';
/** how many rows a list shows at first at each level; the rest open on a click (ARCH D5, rule 10) */
const CAP: Record<Level, number> = { beginner: 3, intermediate: 5, advanced: 8 };
export interface ChordEvents extends PanelEvents, PlayEvents {}

// ---------------------------------------------------------------- plain words for Beginner
// ---------------------------------------------------------------- one move: a row
const voiceText = (held: string[], mv: VoiceMove[], key: { tonic: string; kind: string }, noKeeps?: boolean) =>
  [...(held.length && !noKeeps ? [`keeps ${held.map(n => alsoPlain(n, key)).join('–')}`] : []), ...(mv.length ? [mv.map(v => `${alsoPlain(v.from, key)} → ${alsoPlain(v.to, key)} (${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)})`).join(', ')] : [])].join(' · ');

/** the panel's chord, at the near end of every row, and the key's tonic */
interface Here { name: string; root: string; notes: string[]; tonic: string; kind: '' | 'm'; mode?: Key['mode']; /** told of in this key, where a song that makes the move is named; not among what is true in any key */ songs?: true }
/** on a row: it is also one of the chord's smoothest moves, by the label the map has for it and by its name; a click goes to that move, further down (F359) */
function toSmooth(badge: string, name?: string): HTMLElement {
  const say = `Also one of the chord’s own smoothest moves${name ? `: ${name}` : ''}. Click to go to it`, l = H('span', { class: 'to-smooth', role: 'link', tabindex: '0', title: say, 'aria-label': say }, H('span', { class: 'mbadge' }, badge), ...(name ? [H('span', { class: 'ts-is' }, name)] : []));
  const go = (e: Event) => { e.stopPropagation(); e.preventDefault(); const to = () => [...document.querySelectorAll<HTMLElement>('.panel .mrow')].find(r => r.querySelector(':scope > .mbadge')?.textContent === badge), row = to(); if (!row) return; if (row.getAttribute('aria-pressed') !== 'true') row.click();
    requestAnimationFrame(() => { const r = to(); if (!r) return; r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.focus({ preventScroll: true }); r.classList.add('found'); setTimeout(() => r.classList.remove('found'), 1400); }); };
  l.addEventListener('click', go); l.addEventListener('dblclick', e => e.stopPropagation()); l.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); }); return l;
}
export function moveRow(m: MoveData, lv: Level, ev: PanelEvents & PlayEvents, here: Here) {
  const beginner = lv === 'beginner', of = (t: string) => ofNumeral(t, lv === 'advanced');
  // (Beginner names each chord as players write it, so a chord and its other mood can differ in name on one fret, A♭
  // and G♯m: no text bridges the two names, decision 26; the row names no note kept where they spell it two ways)
  const styles = [...new Set((m.used ?? []).flatMap(u => u.styles))], byUse = byUseOf(m.term);
  const out = m.dir === 'out', words = (t: string, home?: boolean) => plainMove(t, !!home, { dir: m.dir, from: out ? here.name : m.other.name,
    to: out ? m.other.name : here.name, fromNotes: out ? here.notes : m.other.notes, toNotes: out ? m.other.notes : here.notes, tonic: here.tonic }), plain = (t: string, home?: boolean) => byUse ? `Used in ${styles.slice(0, 2).join(' and ')}` : words(t, home);
  const said = !here.songs ? '' : songsSaid(out ? songsWith(here, m.other, here, lv) : songsWith(m.other, here, here, lv));      // (a song that makes it: F265)
  const b = H('button', { type: 'button', class: 'mrow' },
    // (P, R, L at every level: the row carries the letter of the map's badge, and its words explain it: decision 20;
    // a half-step row's arrow is Intermediate's)
    ...(m.badge && (!beginner || /^[PRL]$/.test(m.badge)) ? [H('span', { class: 'mbadge' }, m.badge)] : []),
    H('span', { class: 'mtxt' },
      H('span', { class: 'mhead' }, H('b', {}, m.other.name), ...(m.nums && !beginner ? [H('span', { class: 'nums' }, of(m.nums))] : [])   /* Beginner: no numerals (decision 25) */,
        H('span', { class: 'term' }, beginner ? plain(m.term, m.landsHome ?? m.home) : of(m.term)),
        ...(m.home ? [H('span', { class: 'tag home', title: 'It lands on the key’s home chord' }, 'home')] : []),
        ...(byUse && !beginner && styles.length ? [H('span', { class: 'styles' }, styles.slice(0, 3).join(', '))] : []),
        ...(m.also ? [toSmooth(m.also, m.alsoIs && (beginner ? words(m.alsoIs) : of(m.alsoIs)))] : [])),
      ...(!beginner && m.why ? [H('span', { class: 'about' }, m.why)] : []),
      // shown when the row is picked: the notes' line, the voices, any diagram
      H('span', { class: 'more' }, ...(said ? [H('span', { class: 'insong' }, said)] : []), ...(!beginner && m.story ? [H('q', { class: 'story' }, m.story)] : []),
        ...(m.noLine ? [] : [H('small', { class: 'vl' }, voiceText(m.held, m.moves, here, m.noKeeps))]), ...(beginner || !m.tritone ? [] : [tritoneDiagram(m.tritone)]))));
  b.title = ev.go ? 'Click to show this move on the map and the neck; double-click to go there' : 'Click to show this move on the map and the neck';
  // one of the six move shapes by its quality; any other chord by its own tones on the lattice
  const q = m.other.q;
  const p: Preview = { name: m.other.name, root: m.other.root, quality: q ?? '', ...(q === null ? { shape: m.other.shape } : {}),
    dir: m.dir, held: m.held, moves: m.moves };
  previews(b, p, ev);
  // (its two chords, in the order they are played, for the user's progression: F124)
  const pair = [chordOf(here.name), chordOf(m.other.name)];
  if (!ev.take || !pair[0] || !pair[1]) return b;
  const cs = (out ? pair : pair.reverse()) as TypedChord[];
  return changeLine(b, cs as [TypedChord, TypedChord], ev.take);
}
const typeName = (c: TypedChord) => (c.bass ? '' : otherName(c.formula));
export const section = (title: string, kb: string | null, ...body: (Node | null)[]) =>
  H('section', { class: 'psec csec' }, H('h3', {}, title, ...(kb ? [info(kb)] : [])), ...body.filter((x): x is Node => !!x));
/** a list's first rows, and a button that opens the rest in place */
export const list = (rows: HTMLElement[], cap: number, cls = 'mrows') => {
  const box = H('div', { class: cls }, ...rows);
  if (rows.length <= cap + 1) return box;
  const own = (x: HTMLElement) => x.querySelector<HTMLElement>(':scope > .mrow') ?? x;     // (a move's row stands in a line with its +)
  rows.slice(cap).forEach(x => { own(x).hidden = true; });
  const b = H('button', { type: 'button', class: 'mmore' }, `${rows.length - cap} more`);
  b.addEventListener('click', () => { rows.forEach(x => { own(x).hidden = false; }); b.remove(); });
  box.append(b);
  return box;
};
const half = (title: string) => H('h2', { class: 'phalf' }, title);

// ---------------------------------------------------------------- the panel
export function renderChordPanel(box: HTMLElement, typed: TypedChord, ctx: ChordCtx, lv: Level, events: ChordEvents) {
  box.replaceChildren();
  // (typed under the other name of the key's notes, C♯ in D♭ major: headed as typed, read as the key writes it, R7D4)
  const ks = keySpelling(typed, ctx.key, lv), c = ks ?? typed;
  const here = { name: c.name, root: c.root, quality: ctx.triad?.kind ?? '' };
  const ev: PanelEvents & PlayEvents = { ...events, preview: p => events.preview(p && { ...p, here }), ...(events.go ? { go: (p: Preview) => events.go!({ ...p, here }) } : {}) };
  const beginner = lv === 'beginner', adv = atLeast(lv, 'advanced'), mid = atLeast(lv, 'intermediate');
  const less = saysLess(c), rd = readIn(c, ctx, lv);
  const cap = CAP[lv];
  const near = { name: c.name, root: c.root, notes: c.notes, tonic: ctx.key.tonic, kind: ctx.key.kind, mode: ctx.key.mode };   // (each row's near end)

  // ---- 1. what it is (notes the app cannot name: the notes and their intervals, at every level, and nothing more)
  // (a slash chord read as the chord it makes, C/A: headed as written, its name and type beside it, R7C3)
  // (a chord with no card of its own still gets its type's name where players have one, C7sus4 a dominant 7th sus4;
  // else none: the bare word "chord" reads as a gap, RR2C10, RR2D18)
  const kind = c.type ? (beginner && PLAIN_NAME[c.type.sym]) || c.type.name : less ? 'notes' : typeName(c);
  box.append(H('div', { class: 'phead' }, H('h2', {}, typed.written ?? typed.name, H('span', { class: 'sub' }, typed.written ? [c.name, kind].filter(Boolean).join(', ') : kind))),
    H('div', { class: 'typed' }, glyph(c.shape), H('div', {},
      H('p', { class: 'pnotes' }, ...typed.notes.flatMap((n, i) => [...(i ? [' · '] : []), H('b', {}, alsoPlain(n, ctx.key)), ...(beginner && !less ? [] : [` ${typed.formula[i]}`])]),
        ...(typed.bass && less ? [` · bass ${typed.bass}`] : [])),
      ...(c.type ? [H('p', { class: 'about' }, beginner ? PLAIN_USE[c.type.sym] ?? '' : c.type.use)] : []))));
  const twins = mid ? sameNotes(typed) : [];
  if (twins.length) box.append(H('p', { class: 'plain twins' }, 'The same notes: ', ...twins.flatMap((t, i) => [...(i ? [', '] : []), H('b', {}, t)]), '.'));
  // where it stands on its lowest note, in the standard word (its bass is chosen on the neck, F144)
  const inv = beginner ? '' : inversionOf(typed);
  if (inv && typed.bass) box.append(H('p', { class: 'plain cinv' }, `${inv[0].toUpperCase()}${inv.slice(1)}: ${pretty(typed.bass)} is the lowest note.`));
  const j = rd.job;
  if (!j) return;

  // ---- 2. its job in the key
  const job = H('div', { class: 'cjob' });
  if (ks) box.append(H('p', { class: 'plain written' }, `In ${ctx.keyName} it is written ${ks.name} (${ks.notes.join(' ')}).`));
  if (j.inside) {
    // Beginner: the plain degree, no numeral (decision 25); one count at every level (decision 26)
    job.append(H('p', { class: 'pkey' }, j.isHome ? `Home chord of ${ctx.keyName}` : !j.num ? `In ${ctx.keyName}` : beginner ? `In ${ctx.keyName}: ${plainDegree(j.num, c.root, ctx.key)}`
      : `${j.num} in ${ctx.keyName}`,
      ...(j.fn && !beginner ? [' · ', H('span', { class: 'fn' }, j.fn), info('function')] : [])));
    const line = beginner ? plainJob(j, c, ctx.key) : '';
    if (line) job.append(H('p', { class: 'plain' }, line));
    if (j.note && mid) job.append(H('p', { class: 'plain' }, j.note));
  } else if (j.isHome) {
    // the home chord with a color note from outside the key (Am6 in A minor: F♯) is still home: said so, and the
    // note named (R7C5)
    const out = outsideNotes(ctx.key, c.notes);
    job.append(H('p', { class: 'pkey' }, `Home chord of ${ctx.keyName}`),
      H('p', { class: 'plain' }, `With ${out.join(' and ')} from outside ${ctx.keyName}.`));
  } else {
    const word = outsideWord(c, j, ctx.key), own7 = asLeadingTone7(c, ctx.key);
    if (own7) job.append(H('p', { class: 'pkey' }, `${own7} in ${ctx.keyName}, under another name`));
    else job.append(H('p', { class: 'pkey' }, H('span', { class: 'warn' }, warnIcon(), `Outside ${ctx.keyName}`),
      ...(!j.num || beginner ? [] : [` · ${j.num}`]), ...(beginner || !word || word === 'outside' ? [] : [` · ${word}`])));
    // a role only where one holds; where none does, nothing is said about it (absence is not a claim)
    if (beginner) job.append(H('p', { class: 'plain' }, plainJob(j, c, ctx.key)));
    else if (j.why.length) job.append(H('ul', { class: 'outside' }, ...j.why.map(w => H('li', {}, H('b', {}, w.head), `: ${ofNumeral(w.why, adv)}`))));
  }
  // (what a bass can change: the tonic over its 5th, before V)
  if (mid && !ctx.key.mode && j.isHome && c.notes.length === 3 && c.bass && pcOf(c.bass) === pcOf(c.notes[2])) job.append(H('p', { class: 'plain' }, `Right before ${spellUp(ctx.key.tonic, 4, 7)}, with its 5th in the bass, it is usually heard as part of the dominant (the cadential 6/4), not as home.`));
  if (mid && ctx.row && !ctx.row.home) job.append(H('p', { class: 'pdist' }, `From ${ctx.homeName}: `,
    H('b', {}, `VL ${ctx.row.vl}`), info('vl'), ' · ', H('b', {}, `TD₁₂ ${ctx.row.td12.toFixed(2)}`), info('td')));
  // ======== in the key
  // (its first line, what the chord is here, heads the half)
  const says = job.querySelector('.pkey'), head = H('h2', { class: 'phalf pkey' }, ...(says ? says.childNodes : [`In ${ctx.keyName}`]));
  says?.remove();
  box.append(head, ...(job.childNodes.length ? [job] : []));
  // ---- 3. where it goes
  if (rd.goes.length) box.append(section('Where it goes', 'function',
    H('p', { class: 'about' }, beginner ? `Common chords to play after ${c.name}.` : j.inside || j.isHome ? 'Common chords to play next.'
      // (a chord from outside sets up no expectation of its own in the key: its rows are where it can go, RA24)
      : 'Where it can go next.'),
    list(rd.goes.map(g => moveRow(g, lv, ev, { ...near, songs: true })), cap)));

  // ---- 4. what leads here
  if (rd.leads.length) box.append(section('What leads here', 'into',
    H('p', { class: 'about' }, beginner ? `Chords that lead nicely into ${c.name}.` : `Chords that come before it in ${ctx.keyName}: the ${ctx.key.mode ? 'mode' : 'key'}’s own first, then those from outside.`),
    list(rd.leads.map(l => moveRow(l, lv, ev, { ...near, songs: true })), cap)));

  // ---- 5. stands in for
  if (rd.subs.length) box.append(section('Stands in for', 'function',
    H('p', { class: 'about' }, 'Chords that can do the same job: swap one in for variety.'),
    H('div', { class: 'mrows' }, ...rd.subs.map(s => moveRow(s, lv, ev, near)))));

  // ---- 6. the cadences it is part of (progressions belong to the key: the Key tab, F142)
  // (a chord no phrase rests on has none: with a note off the key's, C7 in C, it is in a cadence only as itself, B♭7 on its way home, or as home's own color, Am6; over another
  // bass, or with no 3rd, it closes nothing fully: F332, M1)
  // (nor is i(maj7), home with its raised 7th held: the cadences land on i: V2T33)
  if (!less && !c.bass && (c.formula.includes('3') || c.formula.includes('♭3')) && !(c.formula.includes('♭3') && c.formula.includes('7'))) {
    const has7th = pcOf(c.root) === mod(pcOf(ctx.key.tonic) + 7, 12) && c.notes.length > 3;
    const mode = modeOf(ctx.key), mine = { root: c.root, notes: c.notes }, row = (x: Parameters<typeof progRow>[0]) => progRow(x, ctx.key, lv, events, mine);
    // (a half cadence rests on the plain V: V7 is not at rest)
    const cads = cadencesOf(mode, lv).filter(x => holds(x, ctx.key, mine) && (inKey(ctx.key, c.notes) || isTonic(ctx.key, c) || chordsOf(x, ctx.key.tonic).some(k => k.name.slice(k.root.length) === c.name.slice(c.root.length) && pcOf(k.root) === pcOf(c.root))) && !(x.name === 'Half cadence' && has7th));
    if (cads.length) box.append(section('Cadences', 'cadence', H('p', { class: 'about' }, `Ways to end a phrase with ${c.name}.`), list(cads.map(row), beginner ? 2 : 3, 'prows')));
  }

  // ---- 7. its job in a nearby key, and the keys that hold it (a plain triad)
  if (mid && ctx.triad) {
    const k = keysOf(ctx.triad), fmt = (xs: { key: string; numeral: string; written?: string }[], q: string) =>
      xs.map((x, i) => [...(i ? [' · '] : []), H('b', {}, `${x.key} ${q}`), ` (${q === 'minor' ? countMinor(x.numeral) : x.numeral}${x.written ? `, written ${x.written}` : ''})`]).flat();
    const by = nearbyJob(c, ctx.key);
    box.append(section('Keys with this chord', 'keys', ...(by ? [H('p', { class: 'nearkey' }, by)] : []),
      H('p', { class: 'keys' }, ...fmt(k.major, 'major')), H('p', { class: 'keys' }, ...fmt(k.minor, 'minor'))));
  }

  // ======== on its own, in any key
  const own: Node[] = [];
  // ---- 8. where it pulls: a bass from outside the chord is not the plain chord its resolutions are written for (RR2D11)
  const pulls = c.foreignBass || beginner ? null : resolveSection(c, ev, undefined, undefined, !adv);
  if (pulls) own.push(pulls);
  // ---- 9. smoothest moves: P, R, L for a triad on the map; any chord's half-step moves
  // (a note that falls into place is a pull, listed above: Csus4 → C)
  const pulled = new Set([...pulls?.querySelectorAll('.srow > b') ?? []].map(b => b.textContent)), steps = rd.steps.filter(m => !pulled.has(m.other.name));
  if (rd.smooth.length || steps.length) own.push(section('Smoothest moves', ctx.triad ? 'moves' : 'halfSteps',
    H('p', { class: 'about' }, beginner ? 'One note moves; the others stay.' : 'Voice leading: one note moves, the rest stay.'),
    list([...rd.smooth, ...steps].map(m => moveRow(m, lv, ev, near)), Math.max(cap, 3)),
    ...(rd.rare.length ? [H('p', { class: 'shead', title: 'Correct, but players seldom reach for these as a change' }, 'Rarely used'),
      list(rd.rare.map(m => moveRow(m, lv, ev, near)), 3, 'mrows rare')] : [])));
  // ---- 10. chromatic moves
  if (rd.chroma.length) own.push(section('Chromatic moves', 'chromatic',
    H('p', { class: 'about' }, 'Color shifts by one or no shared note: the sound of film scores.'),
    list(rd.chroma.map(m => moveRow(m, lv, ev, near)), 3)));
  // ---- 11. color it: the same root as other chord types; first in this half, as the change a guitarist makes most (F120)
  const chips = rd.colors.map(v => {
    const b = H('button', { type: 'button', class: 'mchip', title: `${v.type?.name ?? v.name}: ${v.type?.use ?? ''} Click to show it on the map and the neck` }, v.name);
    const s = v.type?.sym, q = s === '' || s === 'm' || s === '7' || s === 'm7' || s === '°' || s === '°7' ? s : null;
    const vm = voiceMoves(c.notes, v.notes);
    return previews(b, { name: v.name, root: v.root, quality: q ?? '', ...(q === null ? { shape: v.shape } : {}), dir: 'out', ...vm }, ev);
  });
  if (chips.length) own.unshift(section('Color it', 'tensions',
    H('p', { class: 'about' }, `The same root, other colors: add a 6th, a 7th, a 9th, or suspend the 3rd.`), H('div', { class: 'mchips' }, ...chips)));
  if (own.length) box.append(half(`${c.name} on its own, in any key`), ...own);
}
/** the chord's job in a closely related key, one accidental away, with the way there (THEORY-14): "Am is also ii in G major:
 *  Am → D7 → G". '' where the chord is not the home key's own, or no such key holds it */
export function nearbyJob(c: TypedChord, key: Key): string {
  if (key.mode || !inKey(key, c.notes, true) || c.notes.length !== 3) return '';
  const want = key.kind ? ['iv', 'ii°', 'i', 'VI', 'III', 'VII', 'v'] : ['ii', 'IV', 'vi', 'I', 'V', 'iii', 'vii°'];
  const near = [[4, 7], [3, 5]].map(([d, f]) => ({ tonic: spellUp(key.tonic, d, f), kind: key.kind })).filter(k => !isTheoretical(k.tonic) && inKey(k, c.notes, true));
  const found = near.map(k => ({ k, n: numeralFor(k, c) })).filter(x => want.includes(x.n)).sort((a, b) => want.indexOf(a.n) - want.indexOf(b.n))[0];
  if (!found) return '';
  const { k, n } = found, home = k.tonic + k.kind, v7 = `${spellUp(k.tonic, 4, 7)}7`, num = k.kind ? countMinor(n) : n;
  return `${c.name} is also ${num} in ${k.tonic} ${k.kind ? 'minor' : 'major'}: ${/^[iI]$/.test(n) ? `${v7} → ${home}` : n === 'V' ? `${c.name} → ${home}` : `${c.name} → ${v7} → ${home}`}.`;
}
