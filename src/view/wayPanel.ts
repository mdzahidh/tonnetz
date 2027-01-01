// The way from the user's first chord to the second (F189): what the move does in the key, what each note does, how far it is,
// the scale over each chord, and at Advanced the tritone, the guide tones and the chords that can stand in for the first.
// It reads what the chord panel's own rows say of the move (chordRead.ts), so the two never differ; the card on the map says
// its first line (wayLine). What no row says it derives from the two chords' notes, or leaves out.
import { distances } from '../core/cd';
import { rootLine } from './chordBuild';
import { moveRow, section, type ChordEvents } from './chordPanel';
import { atLeast, jobIn, keySpelling, outsideWord, readIn, saysLess, type ChordCtx, type Level, type MoveData } from './chordRead';
import { has, type TypedChord } from '../models/chordText';
import { chordScale } from '../models/chordScale';
import { alsoPlain } from '../models/naming';
import { info } from './info';
import { lineDiagram, type LineMove } from './lineDiagram';
import type { Preview } from './panel';
import { changeLine } from './hear';
import { actsAsDominant, isDominant } from '../models/facts';
import { byUse as byUseOf, is, named } from '../models/moves';
import { plainMove } from './plainWords';
import { songsSaid, songsWith } from './songs';
import { H } from './svg';
import { pcOf, pretty, halfStepsUp } from '../models/note';
import { ofNumeral } from '../models/numerals';
import { outsideNotes, voiceMoves } from './transitions';
import type { Key } from '../models/scales';

const pid = (o: { name: string; root: string }) => `${pcOf(o.root)}|${o.name.slice(o.root.length).replace(/^m7♭5$/, 'ø7')}`;
const pcsOf = (c: TypedChord) => [...new Set(c.notes.map(pcOf))];
/** the ctx a chord is read in with no triangle of its own picked on the map */
const bare = (ctx: ChordCtx): ChordCtx => ({ ...ctx, triad: null, row: null });

export interface Way {
  from: TypedChord; to: TypedChord;
  /** the panel's own row for this move, from either end; none: the app has no name for it */
  row: MoveData | null;
  /** "V7 → i", from Intermediate, where both chords have a numeral in the key */
  nums: string;
  /** what the move is called, or how its root goes; '' for notes the app cannot name */
  head: string;
  why: string;
}
/** the move as the key reads it: both chords spelled as the key writes them */
export function readWay(a: TypedChord, b: TypedChord, ctx0: ChordCtx, lv: Level): Way {
  const ctx = bare(ctx0), key = ctx.key, from = keySpelling(a, key, lv) ?? a, to = keySpelling(b, key, lv) ?? b, beginner = lv === 'beginner', of = (t: string) => ofNumeral(t, lv === 'advanced');
  if (saysLess(from) || saysLess(to)) return { from, to, row: null, nums: '', head: '', why: '' };
  const r = readIn(from, ctx, lv), out = [...r.goes, ...r.smooth, ...r.steps, ...r.chroma, ...r.rare].find(m => pid(m.other) === pid(to));
  const row = out ?? readIn(to, ctx, lv).leads.find(m => pid(m.other) === pid(from)) ?? null;
  const ja = jobIn(from, ctx, lv), jb = jobIn(to, ctx, lv), nums = beginner ? '' : row?.nums && !row.badge ? of(row.nums) : ja?.num && jb?.num ? `${of(ja.num)} → ${of(jb.num)}` : '';
  if (!row) return { from, to, row, nums, head: rootLine(from, to, key, lv).replace(/^.* · /, ''), why: '' };
  const styles = [...new Set((row.used ?? []).flatMap(u => u.styles))], byUse = byUseOf(row.term), home = !!(row.landsHome ?? row.home);
  const head = beginner ? byUse ? `Used in ${styles.slice(0, 2).join(' and ')}` : plainMove(row.term, home, { dir: 'out', from: from.name, to: to.name, fromNotes: from.notes, toNotes: to.notes, tonic: key.tonic })
    : byUse ? `Used ${of(row.term)}${styles.length ? ` (${styles.slice(0, 3).join(', ')})` : ''}` : of(row.term);
  return { from, to, row, nums, head: head[0].toUpperCase() + head.slice(1), why: beginner ? '' : of(row.why ?? '') };
}
/** the move in one line, for the card on the map */
export const wayLine = (a: TypedChord, b: TypedChord, ctx: ChordCtx, lv: Level) => { const w = readWay(a, b, ctx, lv); return [w.nums, w.head].filter(Boolean).join(' · '); };

/** the two chords' notes and what each does: the line diagram's own data */
export function wayNotes(from: TypedChord, to: TypedChord): LineMove {
  const { held, moves } = voiceMoves(from.notes, to.notes), into = new Set([...held, ...moves.map(v => v.to)].map(pcOf)), outOf = new Set([...held, ...moves.map(v => v.from)].map(pcOf));
  return { src: { name: from.name, root: from.root }, dst: { name: to.name, root: to.root }, held, moves,
    added: to.notes.filter(n => !into.has(pcOf(n))), dropped: from.notes.filter(n => !outOf.has(pcOf(n))) };
}
const ivIn = (c: TypedChord, n: string) => c.formula[c.notes.findIndex(x => pcOf(x) === pcOf(n))] ?? '';
const rise = (a: TypedChord, b: TypedChord) => halfStepsUp(a.root, b.root);
/** why a voice goes where it goes, only where theory gives the reason: down a 5th the 3rd is the leading tone of the chord it
 *  lands on, and the 7th falls to its 3rd; a suspended note falls or rises to the 3rd */
export function voiceReason(from: TypedChord, to: TypedChord, v: { from: string; to: string; frets: number }, key: Key): string {
  const a = ivIn(from, v.from), b = ivIn(to, v.to), third = b === '3' || b === '♭3';
  if (actsAsDominant(key, from, to) && a === '3' && b === '1' && v.frets === 1) return `the leading tone of ${pretty(to.root)} rises to it`;
  if (rise(from, to) === 5 && a === '♭7' && third && v.frets < 0) return 'the 7th falls to the 3rd';
  if (rise(from, to) === 0 && !from.formula.some(f => f === '3' || f === '♭3') && (a === '4' || a === '2') && third) return 'the suspended note resolves to the 3rd';
  return '';
}
/** each tritone in the first chord whose two notes both move by a step or less into the second, and how */
export function tritones(from: TypedChord, m: LineMove): string[] {
  const goes = new Map<number, { from: string; to: string; frets: number }>();
  for (const v of m.moves) if (!goes.has(pcOf(v.from))) goes.set(pcOf(v.from), v);
  const say = (n: string) => { const v = goes.get(pcOf(n)); return v ? `${pretty(n)} ${v.frets > 0 ? 'rises' : 'falls'} to ${pretty(v.to)}` : `${pretty(n)} stays`; };
  return from.notes.flatMap((n, i) => from.notes.slice(i + 1).filter(x => halfStepsUp(n, x) === 6).filter(x => goes.has(pcOf(n)) || goes.has(pcOf(x)))
    .filter(x => [n, x].every(y => Math.abs(goes.get(pcOf(y))?.frets ?? 0) <= 2)).map(x => `${pretty(n)}–${pretty(x)}: ${say(n)}, ${say(x)}.`));
}
const guide = (c: TypedChord) => { const at = (...ds: string[]) => { const i = c.formula.findIndex(f => ds.includes(f)); return i < 0 ? null : c.notes[i]; };
  return { third: at('3', '♭3'), seventh: at('7', '♭7') }; };
/** (two notes led by themselves: in the four voices above each may go elsewhere, E♭ for D♭, G7 → F7; so the line says so: V2T48) */
export const guideSaid = (a: TypedChord, b: TypedChord) => `The 3rd and 7th say what chord it is. Led by themselves, without the other notes, from ${a.name} to ${b.name}:`;
/** the first chord's 3rd and 7th, and where they go: to the next chord's own two, or, where it has no 7th, to its 3rd and root */
export function guideTones(from: TypedChord, to: TypedChord): string[] {
  const a = guide(from), b = guide(to);
  if (!a.third || !a.seventh || !b.third) return [];
  const m = voiceMoves([a.third, a.seventh], [b.third, b.seventh ?? to.notes[0]]), iv = (c: TypedChord, n: string) => `${pretty(n)} (${ivIn(c, n)})`;
  // (guide tones lead by step: where one would leap there is no such line, G7 → Am)
  if (m.moves.some(v => Math.abs(v.frets) > 2)) return [];
  return [...m.held.map(n => { const same = to.notes.find(x => pcOf(x) === pcOf(n))!; return `${iv(from, n)} stays, now ${iv(to, same)}`; }), ...m.moves.map(v => `${iv(from, v.from)} → ${iv(to, v.to)}`)];
}
/** chords that can stand in the first one's place on the way to the second: they do its job in the key, or, for a dominant, its
 *  tritone substitute and leading-tone 7th; only those the second chord's own list knows as a way in */
export function standIns(w: Way, ctx: ChordCtx, lv: Level): MoveData[] {
  if (!w.row || rise(w.from, w.to) === 0) return [];
  const c = bare(ctx), leads = readIn(w.to, c, lv).leads, dom = actsAsDominant(ctx.key, w.from, w.to);
  const subs = [...readIn(w.from, c, lv).subs.flatMap(s => leads.find(l => pid(l.other) === pid(s.other)) ?? []), ...(dom ? leads.filter(l => is(l.term, 'sub') && isDominant(w.from) || has(w.from, '5') && named(l.term, 'Leading-tone 7th')) : [])];
  const seen = new Set([pid(w.from), pid(w.to)]);
  return subs.filter(s => !seen.has(pid(s.other)) && !!seen.add(pid(s.other))).map(s => ({ ...s, dir: 'in' as const, home: false, also: undefined, ...voiceMoves(s.other.notes, w.to.notes) }));
}

/** what each note does, drawn and said, and how far it is */
export function notesSection(from: TypedChord, to: TypedChord, m: LineMove, key: Key, lv: Level, n: (x: string) => string) {
  const mid = atLeast(lv, 'intermediate'), other = (x: string) => to.notes.find(y => pcOf(y) === pcOf(x)) ?? x, frets = (k: number) => `${Math.abs(k)} fret${Math.abs(k) > 1 ? 's' : ''}`, li = (...k: (Node | string)[]) => H('li', {}, ...k), B = (t: string) => H('b', {}, t);
  const stay = m.held.map(x => { const o = other(x), twoNames = pretty(o) !== pretty(x) ? `, written ${pretty(o)} in ${to.name}` : ''; return li(B(n(x)), ` stays${twoNames}`, ...(mid ? [`: ${ivIn(from, x)} of ${from.name}, ${ivIn(to, x)} of ${to.name}`] : [])); });
  const move = [...m.moves].map(v => { const why = mid ? voiceReason(from, to, v, key) : '';
    return mid ? li(B(`${n(v.from)} → ${n(v.to)}`), ` (${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)}): ${ivIn(from, v.from)} of ${from.name} to ${ivIn(to, v.to)} of ${to.name}`, ...(why ? [H('span', { class: 'way-why' }, `${why[0].toUpperCase()}${why.slice(1)}.`)] : []))
      : li(B(n(v.from)), ` goes ${v.frets > 0 ? 'up' : 'down'} ${frets(v.frets)} to `, B(n(v.to))); });
  const rest = [...(m.added ?? []).map(x => li(B(n(x)), mid ? ` is added: ${ivIn(to, x)} of ${to.name}` : ' is new')), ...(m.dropped ?? []).map(x => li(B(n(x)), ' goes'))];
  return section('What the notes do', 'vl', H('div', { class: 'way-dia' }, lineDiagram(m, true)), H('ul', { class: 'way-notes' }, ...stay, ...move, ...rest),
    ...(mid ? [(() => { const d = distances(pcsOf(from), pcsOf(to)); return H('p', { class: 'pdist' }, H('b', {}, `VL ${d.vl}`), info('vl'), ' · ', H('b', {}, `TD₁₂ ${d.td12.toFixed(2)}`), info('td')); })()] : []));
}

export function renderWay(box: HTMLElement, a: TypedChord, b: TypedChord, ctx: ChordCtx, lv: Level, events: ChordEvents) {
  const w = readWay(a, b, ctx, lv), { from, to } = w, mid = atLeast(lv, 'intermediate'), adv = atLeast(lv, 'advanced'), plainKey = ctx.key, n = (x: string) => alsoPlain(pretty(x), plainKey);
  const less = saysLess(from) || saysLess(to), m = wayNotes(from, to), S1 = (c: TypedChord, cls: string) => H('b', { class: cls }, c.name);
  box.replaceChildren();       // (its two chords are named by the tab over it)
  for (const [typed, c] of [[a, from], [b, to]] as const) if (c !== typed) box.append(H('p', { class: 'plain written' }, `In ${ctx.keyName}, ${typed.name} is written ${c.name} (${c.notes.join(' ')}).`));
  // ---- what it does in the key, and what each of the two is there
  const title = w.head ? H('h2', { class: 'phalf way-head' }, [w.nums, w.head].filter(Boolean).join(' · ')) : null;
  if (title) box.append(events.take ? changeLine(title, [a, b], events.take) : title);
  if (w.why) box.append(H('p', { class: 'plain' }, w.why));
  { const said = songsSaid(songsWith(from, to, ctx.key, lv)); if (said) box.append(H('p', { class: 'plain insong' }, said)); }
  if (mid && !less) {
    const place = (c: TypedChord, cls: string) => { const j = jobIn(c, bare(ctx), lv); if (!j) return null; const word = j.inside || j.isHome ? '' : outsideWord(c, j, ctx.key);
      const said = j.isHome ? ['home', ...(j.inside ? [] : [`with ${outsideNotes(ctx.key, c.notes).map(pretty).join(' and ')} from outside ${ctx.keyName}`])] : j.inside ? [j.num ? `${j.num} in ${ctx.keyName}` : `in ${ctx.keyName}`, ...(j.fn ? [j.fn] : [])] : [`outside ${ctx.keyName}`, ...(j.num ? [j.num] : []), ...(word && word !== 'outside' ? [word] : [])];
      return H('p', { class: 'way-row' }, S1(c, cls), `: ${said.join(' · ')}`); };
    const rows = [place(from, 'mv-from'), place(to, 'mv-to')].filter((x): x is HTMLParagraphElement => !!x);
    if (rows.length) box.append(H('div', { class: 'way-rows' }, ...rows));
  }
  box.append(notesSection(from, to, m, ctx.key, lv, n));
  // ---- the scale over each (the chord-scale convention), and what changes between the two
  if (mid && !less && !from.foreignBass && !to.foreignBass) {
    const s = chordScale(from, ctx.key), t = chordScale(to, ctx.key), line = (c: TypedChord, x: typeof s, cls: string) => H('p', { class: 'way-row' }, S1(c, cls), ': ', H('b', {}, x.name), ...(x.how ? [`, ${x.how}`] : []));
    const lacks = (x: typeof s, y: typeof s) => x.notes.filter(q => !y.notes.some(z => pcOf(z.name) === pcOf(q.name))).map(q => pretty(q.name)).sort(), gone = lacks(s, t), come = lacks(t, s);
    if (s.notes.length === 7 && t.notes.length === 7) box.append(section('A scale over each', 'chordScale', line(from, s, 'mv-from'), line(to, t, 'mv-to'),
      H('p', { class: 'plain' }, gone.length ? `What changes: ${gone.join(' ')} → ${come.join(' ')}.` : pcOf(from.root) === pcOf(to.root) ? 'The same scale over both.' : 'The same seven notes over both: what changes is the chord tones to land on.')));
  }
  if (!adv || less) return;
  // ---- what pulls, the guide tones, what can stand in
  const tt = tritones(from, m), g = guideTones(from, to);
  if (tt.length) box.append(section(tt.length > 1 ? 'The tritones' : 'The tritone', 'tritone', ...tt.map(t => H('p', { class: 'plain' }, t))));
  if (g.length) box.append(section('Guide tones', null, H('p', { class: 'about' }, guideSaid(from, to)), ...g.map(t => H('p', { class: 'way-row' }, t))));
  const subs = standIns(w, ctx, lv);
  if (subs.length) {
    const here = { name: to.name, root: to.root, quality: '' as const };
    const ev: ChordEvents = { ...events, preview: p => events.preview(p && { ...p, here }), ...(events.go ? { go: (p: Preview) => events.go!({ ...p, here }) } : {}) };
    box.append(section(`In place of ${from.name}`, 'sub', H('p', { class: 'about' }, `Other chords on the way to ${to.name}.`), H('div', { class: 'mrows' }, ...subs.map(s => moveRow(s, lv, ev, { name: to.name, root: to.root, notes: to.notes, tonic: ctx.key.tonic, kind: ctx.key.kind, mode: ctx.key.mode })))));
  }
}
