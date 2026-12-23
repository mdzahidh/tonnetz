// The chord panel: one layout for any chord, picked on the map or typed in, read in the home key. It asks the same
// questions in the same order at every level, and a higher level only adds rows, sections and terms:
//   what it is · its job in the key · where it goes · what leads here · smoothest moves · stands in for · color it · keys
// "Where it goes" and "What leads here" are function (what players and composers do next); "Smoothest moves" is voice leading
// (what the hand does cheaply). Each move is listed once, in the section of the question it answers, with its
// numerals in the home key. A row shows its move on the map and the neck; the card's Go goes there.
import { upperGroup, type ShapeEvents } from './chordShapes';
import { atLeast, keySpelling, outsideWord, asLeadingTone7, readIn, saysLess, type ChordCtx, type Level, type MoveData } from './chordRead';
import { type TypedChord } from './chordText';
import { info } from './info';
import { glyph } from './notePanel';
import { previews, resolveSection, tritoneDiagram, type PanelEvents, type Preview } from './panel';
import { H, warnIcon } from './svg';
import { alsoPlain } from './homeMap';
import { keysOf } from './theory';
import { PLAIN_NAME, PLAIN_USE, plainDegree, plainJob, plainMove } from './plainWords';
import { countMinor, inKey, ofNumeral, voiceMoves, type VoiceMove } from './transitions';

export { LEVELS, type ChordCtx, type Level } from './chordRead';
/** how many rows a list shows at each level (Advanced: all) */
const CAP: Record<Level, number> = { beginner: 3, intermediate: 6, advanced: Infinity };
export interface ChordEvents extends PanelEvents { upper: ShapeEvents }

// ---------------------------------------------------------------- plain words for Beginner
// ---------------------------------------------------------------- one move: a row
const voiceText = (held: string[], mv: VoiceMove[], key: { tonic: string; kind: string }, noKeeps?: boolean) =>
  [...(held.length && !noKeeps ? [`keeps ${held.map(n => alsoPlain(n, key)).join('–')}`] : []), ...(mv.length ? [mv.map(v => `${alsoPlain(v.from, key)} → ${alsoPlain(v.to, key)} (${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)})`).join(', ')] : [])].join(' · ');

/** the panel's chord, at the near end of every row, and the key's tonic */
interface Here { name: string; root: string; notes: string[]; tonic: string; kind: string }
function moveRow(m: MoveData, lv: Level, ev: PanelEvents, here: Here) {
  const beginner = lv === 'beginner', of = (t: string) => ofNumeral(t, lv === 'advanced');
  // (Beginner names each chord as players write it, so a chord and its other mood can differ in name on one fret, A♭
  // and G♯m: no text bridges the two names, decision 26; the row names no note kept where they spell it two ways)
  const out = m.dir === 'out', plain = (t: string, home?: boolean) => plainMove(t, !!home, { dir: m.dir, from: out ? here.name : m.other.name,
    to: out ? m.other.name : here.name, fromNotes: out ? here.notes : m.other.notes, toNotes: out ? m.other.notes : here.notes, tonic: here.tonic });
  const b = H('button', { type: 'button', class: 'mrow' },
    // (P, R, L at every level: the row carries the letter of the map's badge, and its words explain it: decision 20;
    // a half-step row's arrow is Intermediate's)
    ...(m.badge && (!beginner || /^[PRL]$/.test(m.badge)) ? [H('span', { class: 'mbadge' }, m.badge)] : []),
    H('span', { class: 'mtxt' },
      H('span', { class: 'mhead' }, H('b', {}, m.other.name), ...(m.nums && !beginner ? [H('span', { class: 'nums' }, of(m.nums))] : [])   /* Beginner: no numerals (decision 25) */,
        H('span', { class: 'term' }, beginner ? plain(m.term, m.landsHome ?? m.home) : of(m.term)),
        ...(m.home ? [H('span', { class: 'tag home', title: 'It lands on the key’s home chord' }, 'home')] : [])),
      ...(!beginner && m.why ? [H('span', { class: 'about' }, m.why)] : []),
      // shown when the row is picked: the notes' line, the voices, any diagram
      H('span', { class: 'more' }, ...(!beginner && m.story ? [H('q', { class: 'story' }, m.story)] : []),
        ...(m.noLine ? [] : [H('small', { class: 'vl' }, voiceText(m.held, m.moves, here, m.noKeeps))]), ...(beginner || !m.tritone ? [] : [tritoneDiagram(m.tritone)]))));
  b.title = ev.go ? 'Click to show this move on the map and the neck; double-click to go there' : 'Click to show this move on the map and the neck';
  // one of the six move shapes by its quality; any other chord by its own tones on the lattice
  const q = m.other.q;
  const p: Preview = { name: m.other.name, root: m.other.root, quality: q ?? '', ...(q === null ? { shape: m.other.shape } : {}),
    dir: m.dir, held: m.held, moves: m.moves };
  return previews(b, p, ev);
}
/** the type's name for a chord with no card of its own, by its formula, as lead sheets name it; '' where none is usual */
const TYPE_NAMES: Record<string, string> = {
  '1 4 5 ♭7': 'dominant 7th sus4', '1 ♭3 5 7': 'minor-major 7th', '1 5': 'power chord: root and 5th', '1 3 5 6 9': 'six-nine',
  '1 ♭3 5 6 9': 'minor six-nine', '1 3 5 ♭7 9 11': 'dominant 11th', '1 ♭3 5 ♭7 9 11': 'minor 11th', '1 ♭3 5 ♭7 9 11 13': 'minor 13th',
  '1 3 5 7 9 13': 'major 13th', '1 3 ♯5 ♭7': 'augmented 7th', '1 3 ♭5 ♭7': 'dominant 7th ♭5', '1 3 5 ♭7 ♯9': 'dominant 7th ♯9',
  '1 3 5 ♭7 ♯11': 'dominant 7th ♯11', '1 3 5 ♭7 ♭13': 'dominant 7th ♭13', '1 3 5 7 ♯11': 'major 7th ♯11', '1 2 4 5': 'sus2 sus4',
  '1 4 5 ♭7 9': 'dominant 9th sus4', '1 ♭3 5 9': 'minor added 9th',
  // (the sus dominant read from a slash chord, F/G and Fmaj7/G: decision 32)
  '1 4 ♭7 9': 'dominant 9th sus4, no 5th', '1 4 5 ♭7 9 13': 'dominant 13th sus4', '1 4 ♭7 9 13': 'dominant 13th sus4, no 5th',
};
const typeName = (c: TypedChord) => c.bass ? '' : TYPE_NAMES[c.formula.join(' ')] ?? '';
const section = (title: string, kb: string | null, ...body: (Node | null)[]) =>
  H('section', { class: 'psec csec' }, H('h3', {}, title, ...(kb ? [info(kb)] : [])), ...body.filter((x): x is Node => !!x));
const list = (rows: HTMLElement[], lv: Level, more?: string) => {
  const cap = CAP[lv], box = H('div', { class: 'mrows' }, ...rows.slice(0, cap));
  if (rows.length > cap && more !== undefined) box.append(H('p', { class: 'mmore' }, `${rows.length - cap} more in ${more}`));
  return box;
};

// ---------------------------------------------------------------- the panel
export function renderChordPanel(box: HTMLElement, typed: TypedChord, ctx: ChordCtx, lv: Level, events: ChordEvents) {
  box.replaceChildren();
  // (typed under the other name of the key's notes, C♯ in D♭ major: headed as typed, read as the key writes it, R7D4)
  const ks = keySpelling(typed, ctx.key, lv), c = ks ?? typed;
  const here = { name: c.name, root: c.root, quality: ctx.triad?.kind ?? '' };
  const ev: PanelEvents = { ...events, preview: p => events.preview(p && { ...p, here }), ...(events.go ? { go: (p: Preview) => events.go!({ ...p, here }) } : {}) };
  const beginner = lv === 'beginner', adv = atLeast(lv, 'advanced'), mid = atLeast(lv, 'intermediate');
  const less = saysLess(c), rd = readIn(c, ctx, lv);
  const more = beginner ? 'Intermediate' : 'Advanced';
  const near = { name: c.name, root: c.root, notes: c.notes, tonic: ctx.key.tonic, kind: ctx.key.kind };   // (each row's near end)

  // ---- 1. what it is (notes the app cannot name: the notes and their intervals, at every level, and nothing more)
  // (a slash chord read as the chord it makes, C/A: headed as written, its name and type beside it, R7C3)
  // (a chord with no card of its own still gets its type's name where players have one, C7sus4 a dominant 7th sus4;
  // else none: the bare word "chord" reads as a gap, RR2C10, RR2D18)
  const kind = c.type ? (beginner && PLAIN_NAME[c.type.sym]) || c.type.name : less ? 'notes' : typeName(c);
  box.append(H('div', { class: 'phead' }, H('h2', {}, typed.written ?? typed.name, H('span', { class: 'sub' }, typed.written ? [c.name, kind].filter(Boolean).join(', ') : kind))),
    H('div', { class: 'typed' }, glyph(c.shape), H('div', {},
      H('p', { class: 'pnotes' }, ...typed.notes.flatMap((n, i) => [...(i ? [' · '] : []), H('b', {}, alsoPlain(n, ctx.key)), ...(beginner && !less ? [] : [` ${typed.formula[i]}`])]),
        ...(typed.bass ? [` · bass ${typed.bass}`] : [])),
      ...(c.type ? [H('p', { class: 'about' }, beginner ? PLAIN_USE[c.type.sym] ?? '' : c.type.use)] : []))));
  const j = rd.job;
  if (!j) return;

  // ---- 2. its job in the key
  const job = H('div', { class: 'cjob' });
  if (ks) job.append(H('p', { class: 'plain' }, `In ${ctx.keyName} it is written ${ks.name} (${ks.notes.join(' ')}).`));
  if (j.inside) {
    // Beginner: the plain degree, no numeral (decision 25); one count at every level (decision 26)
    job.append(H('p', { class: 'pkey' }, j.isHome ? 'Home chord' : !j.num ? `In ${ctx.keyName}` : beginner ? `In ${ctx.keyName}: ${plainDegree(j.num, c.root, ctx.key)}`
      : `${j.num} in ${ctx.keyName}`,
      ...(j.fn && !beginner ? [' · ', H('span', { class: 'fn' }, j.fn), info('function')] : [])));
    const line = beginner ? plainJob(j, c, ctx.key) : '';
    if (line) job.append(H('p', { class: 'plain' }, line));
    if (j.note && mid) job.append(H('p', { class: 'plain' }, j.note));
  } else if (j.isHome) {
    // the home chord with a color note from outside the key (Am6 in A minor: F♯) is still home: said so, and the
    // note named (R7C5)
    const out = c.notes.filter(n => !inKey(ctx.key, [n]));
    job.append(H('p', { class: 'pkey' }, 'Home chord'),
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
  if (mid && ctx.row && !ctx.row.home) job.append(H('p', { class: 'pdist' }, `From ${ctx.homeName}: `,
    H('b', {}, `VL ${ctx.row.vl}`), info('vl'), ' · ', H('b', {}, `TD₁₂ ${ctx.row.td12.toFixed(2)}`), info('td')));
  box.append(job);

  // ---- 3. where it goes
  if (rd.goes.length) box.append(section('Where it goes', 'function',
    H('p', { class: 'about' }, beginner ? `Common chords to play after ${c.name}.` : j.inside || j.isHome ? 'Common chords to play next.'
      // (a chord from outside sets up no expectation of its own in the key: its rows are where it can go, RA24)
      : 'Where it can go next, the strongest first.'),
    list(rd.goes.map(g => moveRow(g, lv, ev, near)), lv, more)));

  // ---- 4. what leads here
  if (rd.leads.length) box.append(section('What leads here', 'into',
    H('p', { class: 'about' }, beginner ? `Chords that lead nicely into ${c.name}.` : (rd.leads[0]?.tritone ? `Its own dominant 7th first, then other chords common before it in ${ctx.keyName}.` : `Chords common before it in ${ctx.keyName}.`)),
    list(rd.leads.map(l => moveRow(l, lv, ev, near)), lv, more)));

  // ---- 5. smoothest moves: P, R, L for a triad on the map; any chord's half-step moves
  if (rd.smooth.length || rd.steps.length) box.append(section('Smoothest moves', ctx.triad ? 'moves' : 'halfSteps',
    H('p', { class: 'about' }, beginner ? 'One note moves; the others stay.' : 'Voice leading: one note moves, the rest stay, whatever the key.'),
    H('div', { class: 'mrows' }, ...rd.smooth.map(m => moveRow(m, lv, ev, near)), ...rd.steps.slice(0, CAP[lv]).map(m => moveRow(m, lv, ev, near))),
    ...(rd.rare.length ? [H('p', { class: 'shead', title: 'Correct, but players seldom reach for these as a change' }, 'Rarely used'),
      H('div', { class: 'mrows rare' }, ...rd.rare.map(m => moveRow(m, lv, ev, near)))] : [])));

  // ---- 5b. chromatic moves
  if (rd.chroma.length) box.append(section('Chromatic moves', 'chromatic',
    H('p', { class: 'about' }, 'Color shifts by one or no shared note: the sound of film scores.'),
    H('div', { class: 'mrows' }, ...rd.chroma.map(m => moveRow(m, lv, ev, near)))));

  // ---- 6. stands in for
  if (rd.subs.length) box.append(section('Stands in for', 'function',
    H('p', { class: 'about' }, 'Chords that can do the same job: swap one in for variety.'),
    H('div', { class: 'mrows' }, ...rd.subs.map(s => moveRow(s, lv, ev, near)))));

  // ---- 7. color it: the same root as other chord types
  const chips = rd.colors.map(v => {
    const b = H('button', { type: 'button', class: 'mchip', title: `${v.type?.name ?? v.name}: ${v.type?.use ?? ''} Click to show it on the map and the neck` }, v.name);
    const s = v.type?.sym, q = s === '' || s === 'm' || s === '7' || s === 'm7' || s === '°' || s === '°7' ? s : null;
    const vm = voiceMoves(c.notes, v.notes);
    return previews(b, { name: v.name, root: v.root, quality: q ?? '', ...(q === null ? { shape: v.shape } : {}), dir: 'out', ...vm }, ev);
  });
  if (chips.length) box.append(section('Color it', 'tensions',
    H('p', { class: 'about' }, `The same root, other colors: add a 6th, a 7th, a 9th, or suspend the 3rd.`), H('div', { class: 'mchips' }, ...chips)));

  // ---- 8. keys with this chord (a plain triad)
  if (mid && ctx.triad) {
    const k = keysOf(ctx.triad), fmt = (xs: { key: string; numeral: string; written?: string }[], q: string) =>
      xs.map((x, i) => [...(i ? [' · '] : []), H('b', {}, `${x.key} ${q}`), ` (${q === 'minor' ? countMinor(x.numeral) : x.numeral}${x.written ? `, written ${x.written}` : ''})`]).flat();
    box.append(section('Keys with this chord', 'keys', H('p', { class: 'keys' }, ...fmt(k.major, 'major')), H('p', { class: 'keys' }, ...fmt(k.minor, 'minor'))));
  }

  // ---- Advanced: the chord scale and upper triads; the chord read from its own root
  if (adv) {
    box.append(upperGroup(c, ctx.key, ctx.keyName, events.upper));
    // (a bass from outside the chord is not the plain chord its resolutions are written for: G/C is no V, F/G no V of
    // B♭; withheld as the key's moves are, RR2D11)
    const own = c.foreignBass ? null : resolveSection(c, ev);
    if (own) box.append(H('details', { class: 'own' }, H('summary', {}, `${c.name} on its own, in any key`), own));
  }
}
