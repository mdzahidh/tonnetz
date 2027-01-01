// The blues panel, first layer: the three roots (I IV V) and their dominant 7ths, and the minor pentatonic
// read as those roots plus their 7ths (decision 5: one explanation, said as one). Home is the blues' minor key,
// whose map is its relative major's.
import { MAJOR_PENTA, MINOR_PENTA } from '../models/scales';
import { MAJOR_FILL } from './mapView';
import { FORMS, formChords, type BluesForm } from './bluesForms';
import { atLeast } from './chordRead';
import { chordOf, type TypedChord } from '../models/chordText';
import { changeLine } from './hear';
import { addButton, playButton, type PlayEvents } from './progRow';
import { info } from './info';
import { term } from './kbLink';
import { INTERVALS, intervalNote, pcOf, pretty } from '../models/note';
import { BLUES_STEPS, PENTA_DEGREES, blues, fitOver, markOver, practiceMoves, type BluesChord, type PracticeMove, type Reason } from '../models/blues';
export { bluesWay, renderBluesChord, renderBluesWay } from './bluesChords';
import { bluesMoves, type BluesMove, type BluesSub } from '../models/bluesMoves';
import { noteInBlues, chordInBlues, type Over } from '../models/bluesContext';
import { H, S } from './svg';
import type { Preview } from './panel';
import { chordNotes, voiceMoves } from './transitions';
import { fret, xy } from '../core/cd';

type Lv = 'beginner' | 'intermediate' | 'advanced';
export interface BluesState { root: string; relMajor: string; chord: number | null; bar: number | null; lead: boolean;
  /** the learner's level. Beginner: the form, three moves each way, what fits (✓ or X) and the top bends; Intermediate
   *  adds the guide tones, the voices and every move and bend; Advanced the harmonic numbers and the substitutes */
  level?: Lv }
/** a move picked in the panel, for the map, its card and the neck: as the Key view's, the picked chord at one end;
 *  `away`: a ii–V, whose move is not into the picked chord itself (only its shape goes on the map) */
export type BluesPreview = Preview & { away?: boolean };
export interface BluesEvents extends PlayEvents { /** a 12-bar form put in the Composer */ form?(xs: { c: TypedChord; part: number }[]): void; bar(i: number): void; preview(p: BluesPreview | null): void }

const sec = (title: string, key: Parameters<typeof info>[0], ...body: Node[]) =>
  H('section', { class: 'psec' }, H('h3', {}, title, info(key)), ...body);
/** harmonics 4–7 against the nearest fret, in cents: 0, −13.7, +2.0, −31.2 */
const CENTS = [4, 5, 6, 7].map(h => { const c = 1200 * Math.log2(h / 4) % 1200; return c - Math.round(c / 100) * 100; });
const cents = (c: number) => Math.abs(c) < 0.05 ? '0¢' : `${c > 0 ? '+' : '−'}${Math.abs(c).toFixed(0)}¢`;

export function renderBlues(box: HTMLElement, st: BluesState, ev: BluesEvents) {
  const b = blues(st.root);
  box.replaceChildren(
    H('div', { class: 'phead' }, H('h2', {}, `Blues in ${st.root}`, H('span', { class: 'sub' }, b.chords.map(x => x.name).join(' · ')))),
    H('p', { class: 'pkey ex' }, `Home is ${st.root}. The lead plays the ${st.root} minor pentatonic, notes of ${st.relMajor} major, so the map is ${st.relMajor} major’s with the star on ${st.root}; the three chords are dominant 7ths, and their 3rds (${blues(st.root).chords.map(x => x.tones[1]).join(', ')}) lie outside it: the rub the blues lives on.`));

  // the 12-bar form: click a bar to pick out its chord; a move picked below rings the bars where it happens
  const bars = b.form.map((x, i) => {
    const cur = st.bar === i, same = st.chord !== null && b.chords.indexOf(x) === st.chord;
    const btn = H('button', { type: 'button', class: `bar${cur ? ' cur' : same ? ' same' : ''}`, 'aria-pressed': String(cur) },
      H('b', {}, x.name), H('small', {}, x.numeral));
    btn.dataset.goes = x.name; btn.addEventListener('click', () => ev.bar(i));
    return btn;
  });
  // (heard and put in the Composer whole, F213; the other forms with nothing picked, so that a chord's moves stay near the form)
  const tools = (f: BluesForm, lit: () => HTMLElement[]) => { const xs = formChords(f, st.root), what = `the ${f.name.replace(/^[A-Z]/, x => x.toLowerCase())} in ${st.root}`;
    return [playButton(what, () => xs.map(x => x.c), lit, ev, xs.map(x => 1.15 * x.part)), ...(ev.form ? [addButton(what, () => ev.form!(xs))] : [])]; };
  const main = sec('The 12-bar form', 'twelveBar', H('div', { class: 'bars' }, ...bars), ...(FORMS[0].songs ? [H('p', { class: 'about' }, FORMS[0].songs)] : [])); main.querySelector('h3')!.append(H('span', { class: 'ftools' }, ...tools(FORMS[0], () => bars)));
  box.append(main);

  // the chord picked, as the Key view's panel: its tones, then the moves out of it and into it in the blues
  if (st.chord === null) {
    box.append(H('p', { class: 'hint' }, 'Click a chord or a note on the map, or a bar of the form, to find out what it does in the blues.'));
    box.append(H('section', { class: 'psec forms' }, H('h3', {}, 'Other forms'), ...FORMS.slice(1).filter(f => atLeast(st.level ?? 'intermediate', f.level)).map(f => {
      const xs = formChords(f, st.root), cells = f.bars.map((_, i) => H('span', {}, xs.filter(x => x.bar === i).map(x => x.c.name).join('  '))), [play, plus] = tools(f, () => xs.map(x => cells[x.bar]));
      return H('div', { class: 'bform', 'data-form': f.id }, play, H('div', { class: 'ptxt' }, H('p', {}, H('b', {}, f.name)), H('p', { class: 'about' }, f.about), H('div', { class: 'fchart' }, ...cells), ...(f.songs ? [H('p', { class: 'about' }, f.songs)] : [])), ...(plus ? [plus] : [])); })));
    return;
  }
  const c = b.chords[st.chord], { moves, subs } = bluesMoves(st.root);
  const ROLE = chordOf('C7')!.formula;
  const ring = (m: BluesMove | null) => bars.forEach((el, i) => el.classList.toggle('hl', !!m && m.bars.some(([f, t]) => i === f - 1 || i === t - 1)));
  const here = { name: c.name, root: c.root, quality: '7' as const };
  /** a row that shows its move: one at a time across the panel, on the map, in a card and on the neck */
  const pick = (btn: HTMLElement, p: BluesPreview, m: BluesMove | null) => {
    btn.setAttribute('aria-pressed', 'false'); btn.dataset.goes = p.name;
    btn.title = 'Show this move on the map and the neck';
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      box.querySelectorAll('.move[aria-pressed="true"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', String(on)); ring(on ? m : null);
      ev.preview(on ? p : null);
    });
    return btn;
  };
  const lv = st.level ?? 'intermediate', beginner = lv === 'beginner', adv = lv === 'advanced';
  /** the move's chords, in the order they are played, for the Composer (COMP-5) */
  const added = (names: string[], row: HTMLElement) => { const cs = names.map(n => chordOf(n)); return ev.take && cs.every(c => c) ? cs.length === 2 ? changeLine(row, cs as [TypedChord, TypedChord], ev.take) : H('div', { class: 'mline' }, row, addButton(names.join(' → '), () => ev.take!(cs as TypedChord[]))) : row; };
  const rows = (list: BluesMove[]) => {
    const btns = list.slice(0, beginner ? 3 : undefined).map(m => {
      const btn = H('button', { type: 'button', class: 'move', 'aria-pressed': 'false' },
        H('span', { class: 'mtxt' },
          H('span', { class: 'ihead' }, H('b', {}, `${m.from.name} → ${m.to.name}`), H('span', { class: 'rn' }, `(${m.from.numeral} → ${m.to.numeral})`), H('span', { class: 'term' }, beginner ? m.plain.term : m.term)),
          H('span', { class: 'about' }, beginner ? m.plain.why : m.why),
          ...(beginner ? [] : [H('small', { class: 'vl' }, `${m.voices.map(v => `${v.from} → ${v.to} (${v.frets > 0 ? '+' : '−'}${Math.abs(v.frets)})`).join(', ')}${m.held.length ? ` · keeps ${m.held.join('–')}` : ''}`)]),
          H('small', { class: 'mbars' }, m.bars.length ? `Bar${m.bars.length > 1 ? 's' : ''} ${m.bars.map(([f, t]) => `${f} → ${t}`).join(', ')}` : '')));
      const out = m.from.numeral === c.numeral, other = out ? m.to : m.from;
      return added([m.from.name, m.to.name], pick(btn, { name: other.name, root: other.root, quality: '7', dir: out ? 'out' : 'in', held: m.held,
        moves: m.voices.map(v => ({ from: v.from, to: v.to, frets: v.frets })), here }, m));
    });
    return H('div', { class: 'moves' }, ...btns);
  };
  // a substitute: its move into the next chord, by the shortest voice leading (into the picked chord, or for a ii–V
  // into the V before it)
  const sub = (x: BluesSub) => {
    const btn = H('button', { type: 'button', class: 'move' }, H('span', { class: 'mtxt' },
      H('span', { class: 'ihead' }, H('b', {}, `${x.chord} → ${x.to.name}`), H('span', { class: 'rn' }, `(${x.numeral} → ${x.to.numeral})`), H('span', { class: 'term' }, x.term)),
      H('span', { class: 'about' }, x.why)));
    const vm = voiceMoves(chordNotes(x.src.root, x.src.quality), x.next.tones);
    return added([x.src.name, x.next.name, ...(x.to.name === x.next.name ? [] : [x.to.name])], pick(btn, { ...x.src, dir: 'in', ...vm, here: { name: x.next.name, root: x.next.root, quality: '7' }, away: x.next.numeral !== c.numeral }, null));
  };
  const into = subs.filter(x => x.to.numeral === c.numeral);
  box.append(H('div', { class: 'pgroup' },
    H('h2', { class: 'gtitle' }, `${c.name} · ${c.numeral}`),
    H('p', { class: 'pnotes' }, ...c.tones.flatMap((n, i) => [...(i ? [' · '] : []), H('b', {}, n), ` ${ROLE[i]}`])),
    beginner ? H('p', { class: 'gnote' }, 'Click a move to see it on the map and ring its bars in the form.')
      : H('p', { class: 'gnote' }, `Its guide tones, ${c.tones[1]} and ${c.tones[3]} (its 3 and ♭7, a tritone apart), carry every move: click one to ring its bars in the form.`),
    sec(`Out of ${c.name}`, 'bluesMoves', rows(moves.filter(m => m.from.numeral === c.numeral))),
    sec(`Into ${c.name}`, 'bluesMoves', rows(moves.filter(m => m.to.numeral === c.numeral))),
    ...(into.length && adv ? [sec(`Substitutes into ${c.name}`, 'bluesSubs', H('div', { class: 'moves' }, ...into.map(sub)))] : []),
    leadSection(st.root, c, b, lv)));
}

/** the Blues basics, the ideas that hold for every chord (an article in the knowledge base, drawn live) */
export function renderBluesBasics(side: HTMLElement, st: Pick<BluesState, 'root' | 'chord'>) {
  const b = blues(st.root), [I, IV, V] = b.chords;
  side.replaceChildren(betweenFrets(st.root, I));
  // the three fundamentals, a 3rd harmonic apart; their 7th chords; the pentatonic as their roots and ♭7s
  const order = [IV, I, V];
  const node = (c: BluesChord, role: string) => H('div', { class: 'fn' }, H('b', {}, c.root), H('small', {}, c.numeral.replace('7', '')), H('span', {}, role));
  const arrow = () => H('div', { class: 'farrow' }, H('small', {}, '×3'), arrowSvg());
  side.append(sec('Three roots (I, IV, V)', 'fundamentals',
    H('p', { class: 'ex' }, 'The blues is built on three notes, each the ', term('harmonics', '3rd harmonic'), ' of the one before (×3: an octave and a fifth up):'),
    H('div', { class: 'fund' }, node(IV, `${I.root} is its 3rd harmonic`), arrow(), node(I, 'home'), arrow(), node(V, `${I.root}’s 3rd harmonic`))));

  side.append(sec('Their 7th chords', 'harmonic7',
    H('p', { class: 'ex' }, 'Each root with its 3rd, 5th and ♭7: a dominant 7th. One explanation: a dominant 7th is close to harmonics 4 : 5 : 6 : 7 of its root, which is why it can sound settled.'),
    miniMap(st.root, st.chord === null ? null : b.chords[st.chord]),
    H('table', { class: 'harm' },
      H('thead', {}, H('tr', {}, H('th', {}, ''), ...chordOf('C7')!.formula.map(h => H('th', {}, h)))),
      H('tbody', {},
        ...order.map(c => H('tr', { class: st.chord !== null && b.chords[st.chord] === c ? 'cur' : '' },
          H('td', {}, H('b', {}, c.name), ' ', H('small', {}, c.numeral)), ...c.tones.map((t, i) => H('td', { class: i === 3 ? 'h7' : '' }, t)))),
        H('tr', { class: 'cents' }, H('td', {}, 'nearest harmonic'), ...[4, 5, 6, 7].map((h, i) => H('td', { class: i === 3 ? 'h7' : '' }, String(h)))),
        H('tr', { class: 'cents' }, H('td', {}, 'harmonic vs fret'), ...CENTS.map((c, i) => H('td', { class: i === 3 ? 'h7' : '' }, cents(c)))))),
    H('p', { class: 'psub ex' }, 'The dotted line is the map’s minor 3rd, as everywhere: it reaches the grid’s ♭7, 9/5. The 7th harmonic, 7/4, has no grid point. The fretted ♭7 is 31¢ above harmonic 7, the widest gap of any chord tone. Singers, slides and bends can reach the lower pitch. ', info('harmonic7'))));

  const pent = PENTA_DEGREES;
  side.append(sec(`The ${st.root} minor pentatonic`, 'pentatonic',
    miniMap(st.root, st.chord === null ? null : b.chords[st.chord], 'minor'),
    H('p', {}, H('b', {}, pent.map(d => b.note(d).name).join(' ')), ` (ringed blue): the three roots and their three ♭7s. It holds the 5ths of ${I.name} and ${IV.name}, which are roots too.`),
    H('p', { class: 'psub ex' }, `It has none of the 3rds, ${order.map(c => c.tones[1]).join(' ')}, nor ${V.name}’s 5th, ${V.tones[2]}. The missing 3rds are one reason the blues bends.`)));

  // the major pentatonic: the 3rds the minor lacks (two of them), none of its ♭7s; borrowed over the I
  const n = (k: number) => intervalNote(st.root, k), maj = MAJOR_PENTA.map(n);
  side.append(sec(`The ${st.root} major pentatonic`, 'majorPentatonic',
    miniMap(st.root, st.chord === null ? null : b.chords[st.chord], 'major'),
    H('p', {}, H('b', {}, maj.join(' ')), ` (ringed pink): the 3rds of ${I.name} and ${IV.name} and every chord’s 5th, but none of the ♭7s.`),
    H('p', {}, `Borrowed mostly over ${I.name}, most played first:`),
    H('ol', { class: 'borrows' },
      H('li', {}, H('b', {}, `3 (${n(4)})`), ` ${I.name}’s own 3rd, reached by the ♭3 → 3 hammer-on, slide or curl, or played outright (Chuck Berry’s double stops).`),
      H('li', {}, H('b', {}, `6 (${n(9)})`), ' the sweet note, and the 6 → ♭7 bend (B.B. King).'),
      H('li', {}, H('b', {}, `2 (${n(2)})`), ` the 9th; B.B. King’s box bends it a whole step to the 3 (${n(2)} → ${n(4)}).`)),
    H('p', { class: 'psub ex' }, `Over ${IV.name} its ${n(4)} rubs, a half step over the chord’s ♭7, so players switch back to the minor; its ${n(9)} is ${IV.name}’s 3rd.`)));
}

const FIT = '#15803d', BEND = '#b45309', PENT = '#2563eb', MAJ = '#db2777';

const arrowSvg = () => {
  const s = S('svg', { viewBox: '0 0 28 12', width: 28, height: 12, 'aria-hidden': 'true' });
  s.append(S('path', { d: 'M1 6 H22 M17 1.5 L23 6 L17 10.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};

/** a small piece of the map: the three dominant 7ths as on the big map (▲ triad, dotted minor 3rd out
 *  to the ♭7), in the locked geometry; with `ring`, that pentatonic's notes get the map's ring (blue minor, pink major) */
function miniMap(root: string, cur: BluesChord | null, ring: 'minor' | 'major' | null = null) {
  const P = (a: number, b: number): [number, number] => { const [x, y] = xy([a, b]); return [x, -y]; };
  const pts: [number, number][] = [];
  for (const r of [-1, 0, 1]) pts.push([r, 0], [r + 1, 0], [r, 1], [r + 2, -1]);
  const xs = pts.map(p => P(...p)), k = 44, R = 12, pad = R + 6;
  const x0 = Math.min(...xs.map(p => p[0])), y0 = Math.min(...xs.map(p => p[1]));
  const W = (Math.max(...xs.map(p => p[0])) - x0) * k + 2 * pad, Hh = (Math.max(...xs.map(p => p[1])) - y0) * k + 2 * pad;
  const at = (a: number, b: number) => { const [x, y] = P(a, b); return [(x - x0) * k + pad, (y - y0) * k + pad]; };
  const s = S('svg', { class: 'mini', viewBox: `0 0 ${W.toFixed(1)} ${Hh.toFixed(1)}`, role: 'img', 'aria-label': 'The three dominant 7ths on the map' });
  const chords = [[-1, 'IV7'], [0, 'I7'], [1, 'V7']] as const;
  for (const [r, num] of chords) {
    const tri = [at(r, 0), at(r + 1, 0), at(r, 1)], on = cur?.numeral === num;
    s.append(S('polygon', { points: tri.map(p => p.join()).join(' '), fill: MAJOR_FILL, 'fill-opacity': on || !cur ? 1 : 0.45, stroke: 'var(--map-ink)', 'stroke-width': on ? 2.6 : 1.6, 'stroke-linejoin': 'round' }));
    const [f, g] = [at(r + 1, 0), at(r + 2, -1)];
    s.append(S('line', { x1: f[0], y1: f[1], x2: g[0], y2: g[1], stroke: 'var(--map-ink)', 'stroke-width': 2.4, 'stroke-dasharray': '0 6', 'stroke-linecap': 'round' }));
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 + 4;
    s.append(S('text', { x: cx, y: cy, 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle', fill: 'var(--map-ink)' }, num));
  }
  const seen = new Set<string>(), SET = new Set(ring === 'major' ? MAJOR_PENTA : MINOR_PENTA);
  for (const [a, b] of pts) {
    if (seen.has(`${a},${b}`)) continue; seen.add(`${a},${b}`);
    const [x, y] = at(a, b), f = fret([a, b]);
    if (ring && SET.has(f)) s.append(S('circle', { cx: x, cy: y, r: R + 3.5, fill: 'none', stroke: ring === 'major' ? MAJ : PENT, 'stroke-width': 2.2 }));
    s.append(S('circle', { cx: x, cy: y, r: R, fill: 'var(--map-note)', stroke: 'var(--mute)', 'stroke-width': 1.4 }),
      S('text', { x, y: y + 4, 'font-size': 11, 'font-weight': 600, 'text-anchor': 'middle', fill: 'var(--map-ink)' }, intervalNote(root, f)));
  }
  return s;
}

/** a move's main reason, as a small outlined pill: the blue areas in the bend color, resolve green, tension red */
const tag = (r: Reason) => H('span', { class: `rtag ${r === 'resolve' ? 'res' : r === 'tension' ? 'ten' : 'area'}` }, r);

/** the opening idea, for any chord: the blues scale is on the frets, but the notes the blues is after lie
 *  between them; every bend, curl and slide exists to reach one of them, or to land on a chord tone */
function betweenFrets(root: string, I: BluesChord) {
  const W = 290, Y = 40, x = (c: number) => 14 + c * 0.218;
  const s = S('svg', { class: 'between', viewBox: `0 0 ${W} 100`, width: W, height: 100, role: 'img', 'aria-label': 'The frets against the blue areas' });
  // blue notes are pitch areas, not ratios (decision 5): each area fades out at both ends, so no edge is a
  // ratio. The third is the blue 7th (a low ♭7); the 7th harmonic itself, one pitch, is the hollow ring under the
  // ♭7 fret: one explanation of the area, not its name (RRB3). It fades past the fret like the others (RRB5)
  const H7 = 1200 * Math.log2(7 / 4);
  const AREAS: [number, number, string][] = [[300, 400, 'blue 3rd'], [500, 700, 'blue 5th'], [900, 1040, 'blue 7th']];
  const defs = S('defs', {});
  s.append(defs);
  AREAS.forEach(([lo, hi, l], i) => {
    const id = `blueArea${i}`, g = S('linearGradient', { id, x1: 0, x2: 1, y1: 0, y2: 0 });
    for (const [o, a] of (i === 2 ? [[0, 0], [0.4, 0.38], [0.7, 0.38], [1, 0]] : [[0, 0], [0.3, 0.38], [0.7, 0.38], [1, 0]]) as [number, number][]) g.append(S('stop', { offset: o, 'stop-color': BEND, 'stop-opacity': a }));
    defs.append(g);
    s.append(S('rect', { x: x(lo), y: Y - 13, width: x(hi) - x(lo), height: 26, fill: `url(#${id})` }),
      S('text', { x: (x(lo) + x(hi)) / 2, y: Y - 18, 'font-size': 10.5, 'font-weight': 700, 'text-anchor': 'middle', fill: BEND }, l));
  });
  s.append(S('line', { x1: x(0) - 6, y1: Y, x2: x(1200) + 6, y2: Y, stroke: 'var(--faint)', 'stroke-width': 1.2 }));
  const scale = new Set([...BLUES_STEPS, 12]);
  for (let k = 0; k <= 12; k++) {
    const on = scale.has(k);
    s.append(S('line', { x1: x(k * 100), y1: Y - 5, x2: x(k * 100), y2: Y + 5, stroke: 'var(--mute)', 'stroke-width': 1.2 }),
      S('text', { x: x(k * 100), y: Y + 18, 'font-size': 10.5, 'text-anchor': 'middle', fill: on || k === 4 ? 'var(--map-ink)' : 'var(--mute)', 'font-weight': on || k === 4 ? 700 : 400 }, INTERVALS[k % 12]),
      S('text', { x: x(k * 100), y: Y + 31, 'font-size': 9.5, 'text-anchor': 'middle', fill: 'var(--mute)' }, intervalNote(root, k)));
    if (on) s.append(S('circle', { cx: x(k * 100), cy: Y, r: 4, fill: PENT }));
  }
  // the I chord's 3rd, missing from the scale; the 7th harmonic, under the ♭7 fret
  s.append(S('rect', { x: x(400) - 4, y: Y - 4, width: 8, height: 8, transform: `rotate(45 ${x(400)} ${Y})`, fill: FIT }),
    S('circle', { cx: x(H7), cy: Y, r: 3.6, fill: 'var(--map-note)', stroke: BEND, 'stroke-width': 1.6 }));
  const key = (mark: Node, label: string, at: number) => {
    const g = S('g', { transform: `translate(${at},${Y + 50})` });
    g.append(mark, S('text', { x: 8, y: 3.5, 'font-size': 10.5, fill: 'var(--mute)' }, label));
    return g;
  };
  s.append(key(S('circle', { r: 4, fill: PENT }), 'blues scale', 10),
    key(S('rect', { x: -4, y: -4, width: 8, height: 8, transform: 'rotate(45)', fill: FIT }), `${I.name}’s 3rd`, 92),
    key(S('rect', { x: -5, y: -6, width: 10, height: 12, rx: 2, fill: BEND, 'fill-opacity': 0.22 }), 'blue areas', 170));
  const li = (r: Reason, ...body: (Node | string)[]) => H('li', {}, tag(r), ' ', ...body);
  return H('section', { class: 'psec between' },
    H('h3', {}, 'Blue notes are areas, not frets'),
    s,
    H('ul', { class: 'reasons' },
      li('blue 3rd', 'The scale has the ♭3, the chord the 3: curl, bend or slide ♭3 → 3, or hover between ', info('blue3')),
      li('blue 5th', 'The ♭5 fret and the pitches around it. Mostly passed: slide 4 → ♭5 → 5; sometimes bent up from the 4 and held for the tension'),
      li('blue 7th', 'The ♭7 is not one pitch: singers and players place it above the fret and below it, some as low as the 7th harmonic, 31¢ under (the ring). Play the ♭7, which the band plays, or bend up from the 6 ', info('harmonic7')),
      li('resolve', 'A note that rubs glides onto a chord tone: 4 → 5 over the I, ♭7 → 1 over the IV'),
      li('tension', 'The reverse: bend onto a note that rubs, then let go')));
}

/** the lead over one chord: which pentatonic notes fit, then each bend on its own short pitch ruler */
function leadSection(root: string, c: BluesChord, b: ReturnType<typeof blues>, lv: Lv = 'intermediate') {
  const adv = lv === 'advanced';
  const penta = PENTA_DEGREES.map(b.note);
  const fits = penta.filter(n => fitOver(n, c) !== null).length, blue = penta.find(n => markOver(n, c) === 'blue');
  const chips = H('p', { class: 'chips' }, ...penta.map(n => {
    const h = fitOver(n, c), mk = markOver(n, c);
    return H('span', { class: `chip ${mk}` }, H('b', {}, n.name), H('i', {}, h ? (adv ? String(h) : '✓') : mk === 'blue' ? '~' : 'X'));
  }));
  const mv = practiceMoves(root, c);
  return H('section', { class: 'psec' },
    H('h3', {}, `The lead over ${c.name}`, info('fit')),
    H('p', {}, H('b', {}, `${fits} of 5`), adv ? ` pentatonic notes fit ${c.name} (the number: the harmonic of ${c.root} whose fret it is)` : ` notes of the minor pentatonic fit over ${c.name} (✓)`,
      blue ? `; ${blue.name} is the blue note (~), ${c.name}’s ♭3 against its 3: rub it on purpose, curl it or slide it to ${intervalNote(c.root, 4)}` : '',
      adv ? '; the rest rub (X).' : '; the rest rub (X): bend or slide them onto a note that fits.'),
    chips,
    H('h3', { class: 'sub3' }, 'Bends and slides, most played first', info('bends')),
    commonNote(c, b),
    H('ol', { class: 'moves-r' }, ...mv.slice(0, lv === 'beginner' ? 3 : undefined).map(m => H('li', { class: m.kind },
      moveLine(m, root, c, lv), H('small', {}, (lv === 'beginner' ? m.why.split(' | ')[0] : m.why.replace(' | ', '. ')) + '.'), ...(m.kind === 'hold' ? [] : [ruler(m, root)])))));
}

/** what every move is about: the pentatonic lacks each chord's 3rd (its 5th harmonic), and the space
 *  between ♭3 and 3 is the blue third; then the five kinds of move, as the same tags the list uses */
function commonNote(c: BluesChord, b: ReturnType<typeof blues>) {
  const pair = (x: BluesChord) => `${intervalNote(x.root, 3)} → ${intervalNote(x.root, 4)}`;
  const KINDS: [PracticeMove['kind'], string][] = [
    ['bend', 'push the string up, to the next fret or two'], ['curl', 'a small bend that stops between frets'],
    ['slide', 'run along the string through the frets'], ['hold', 'land on it, don’t move it']];
  return H('div', { class: 'common' },
    H('p', {}, 'Each chord has its own blue 3rd: ',
      ...b.chords.flatMap((x, i) => [i ? ', ' : '', H(x === c ? 'b' : 'span', {}, `${pair(x)} over ${x.name}`)]), '.'),
    H('dl', { class: 'kinds' }, ...KINDS.flatMap(([k, d]) => [H('dt', {}, H('span', { class: `kind ${k}` }, k)), H('dd', {}, d)])));
}

/** "1  curl  C → C♯  ♭3 → 3": the notes in this key, and the intervals that hold in any key; over IV7
 *  and V7 the intervals again from the chord's root, where the move often makes more sense */
function moveLine(m: PracticeMove, root: string, c: BluesChord, lv: Lv = 'intermediate') {
  const seq = (a: string, via: string[], b: string) => m.kind === 'hold' ? a : [a, ...via, b].join(' → ');
  const notes = seq(m.from, m.via.map(v => v.name), m.to);
  const ints = seq(m.fromI, m.via.map(v => v.i), m.toI);
  return H('div', { class: 'mline' }, H('span', { class: 'rank' }, String(m.rank)), H('span', { class: `kind ${m.kind}` }, m.kind),
    H('b', {}, notes), ...(m.reason ? [tag(m.reason)] : []),
    ...(m.stop?.label === '7/4' && lv !== 'beginner' ? [info('harmonic7')] : []),
    H('span', { class: 'ints' }, ...(m.chordI ? [`${ints} in ${root}`, H('span', { class: 'sep' }, '·'),
      H('span', { class: 'chord' }, `${seq(m.chordI.from, m.chordI.via, m.chordI.to)} of ${c.name}`)] : [ints])));
}

/** a short pitch ruler, one tick per fret: a bend arcs up to the target fret, a slide runs along the
 *  string through each fret; a between-fret stop (the blue third, the low 7/4) is a hollow ring */
function ruler(m: PracticeMove, root: string) {
  const end = m.frets * 100, lo = Math.min(0, end), hi = Math.max(lo + 200, 0, end);
  const W = 270, Y = 30, x = (c: number) => 16 + (c - lo) * 0.9;
  const s = S('svg', { class: 'ruler', viewBox: `0 0 ${W} 50`, width: W, height: 50, role: 'img', 'aria-label': `${m.kind} ${m.from} to ${m.to}` });
  s.append(S('line', { x1: x(lo - 12), y1: Y, x2: x(hi + 12), y2: Y, stroke: 'var(--faint)', 'stroke-width': 1.2 }));
  for (let c = lo; c <= hi; c += 100) {
    const k = c / 100, tgt = k === m.frets, st = k === 0;
    s.append(S('line', { x1: x(c), y1: Y - 5, x2: x(c), y2: Y + 5, stroke: 'var(--mute)', 'stroke-width': 1.4 }),
      S('text', { x: x(c), y: Y + 17, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--mute)', 'font-weight': tgt || st ? 700 : 400 },
        intervalNote(root, m.fromPc - pcOf(root) + k)));
  }
  const x0 = x(0), x1 = x(end), dir = Math.sign(end), h = 7, w = 4;
  if (m.kind === 'slide') {
    // along the string: a straight run just above the line, a dot on each fret passed
    const yy = Y - 9, bx = x1 - dir * (h + 4), ex = x1 - dir * 4;
    s.append(S('line', { x1: x0, y1: yy, x2: bx, y2: yy, stroke: BEND, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      S('polygon', { points: `${ex},${yy} ${bx},${yy - w} ${bx},${yy + w}`, fill: BEND }));
    for (let k = 1; k < Math.abs(m.frets); k++) s.append(S('circle', { cx: x(k * 100 * dir), cy: yy, r: 2.6, fill: BEND }));
  } else {
    // a bend: an arc up to the fret, the arrowhead along the curve's end tangent
    const cx = (x0 + x1) / 2, cy = 2, tx = x1 - cx, ty = Y - cy, L = Math.hypot(tx, ty), ux = tx / L, uy = ty / L;
    const bx = x1 - ux * (h + 5), by = Y - 2 - uy * (h + 5), ex = x1 - ux * 5, ey = Y - 2 - uy * 5;
    s.append(S('path', { d: `M${x0},${Y - 4} Q${cx},${cy} ${bx},${by}`, fill: 'none', stroke: BEND, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      S('polygon', { points: `${ex},${ey} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`, fill: BEND }));
  }
  // (the low stop of the 6 → ♭7 bend is the 7th harmonic, as every sentence around it calls it: "h7", not the ratio
  // 7/4, RR2F14)
  if (m.stop) {
    const lab = m.stop.label === '7/4' ? 'h7' : m.stop.label, t = S('text', { x: x(m.stop.cents), y: Y + 17, 'font-size': 10, 'font-weight': 600, 'text-anchor': 'middle', fill: BEND }, lab);
    if (lab === 'h7') t.append(S('title', {}, 'the chord’s 7th harmonic, 31¢ under the fret'));
    s.append(S('circle', { cx: x(m.stop.cents), cy: Y, r: 4, fill: 'var(--map-note)', stroke: BEND, 'stroke-width': 1.6 }), t);
  }
  // the start (blue: in the blues scale; hollow: outside it) and the target fret (green: fits the chord; orange: rubs)
  s.append(S('circle', { cx: x0, cy: Y, r: 4.5, fill: m.outside ? 'var(--map-note)' : PENT, stroke: PENT, 'stroke-width': 1.6 }),
    S('rect', { x: x1 - 4, y: Y - 4, width: 8, height: 8, transform: `rotate(45 ${x1} ${Y})`, fill: m.harmonic === null ? '#c2410c' : FIT }));
  return s;
}

// ---------------------------------------------------------------- a note or a chord clicked in the Blues view
// Shown on top of the Key view's own panel for it (read in the blues' minor key): first what it is in the blues.
const listed = (xs: string[]) => xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
const TERM: Partial<Record<string, string>> = { '♭3': 'blue3', '♭5': 'bluesScale' };

// (Escape or a click on the map's background clears what the panel shows)
const head = (title: string, sub: string, _close: () => void) =>
  H('div', { class: 'phead' }, H('h2', {}, title, H('span', { class: 'sub' }, sub)));

/** a note in the blues: its interval and job, its scales, and its fit over I7, IV7 and V7; a note with no job
 *  in the blues (in neither pentatonic, fitting no chord) gets its interval and nothing more */
export function renderBluesNote(box: HTMLElement, root: string, note: string, alt: string | undefined, close: () => void, lv: Lv = 'intermediate') {
  const n = noteInBlues(root, note), N = pretty(note), t = TERM[n.interval];
  box.replaceChildren(head(N, alt ? `note · also ${pretty(alt)}` : 'note', close));
  // (no job: in neither pentatonic, fitting no chord and the blue note of none: R7F6)
  if (!n.scales.length && !n.bars && !n.over.some(o => o.mark === 'blue')) {
    box.append(H('p', { class: 'pkey' }, `${n.interval} from ${root}: no job in the blues. It is in neither pentatonic and fits none of the three chords.`));
    return;
  }
  const fit = (o: Over) => o.harmonic !== null
    ? H('span', { class: 'ok' }, lv === 'advanced' ? `fits, h${o.harmonic}` : 'fits')
    : o.mark === 'blue' ? H('span', { class: 'blue' }, `the blue note: rub it, or curl it to ${intervalNote(o.chord.root, 4)}`)
    : o.mark === 'color' ? H('span', { class: 'ok' }, 'fits: the 13th, a color tone')
    : H('span', { class: 'rub' }, o.bend ? `rubs: bend up ${o.bend.frets} fret${o.bend.frets === 1 ? '' : 's'} to ${o.bend.to}` : 'rubs');
  box.append(
    H('p', { class: 'pkey' }, `${n.interval} from ${root} · `, t ? term(t, n.name) : n.name),
    H('p', { class: 'prole' }, n.role),
    H('p', { class: 'pscales' }, n.scales.length ? `In the ${root} ${listed(n.scales)}.` : 'In neither pentatonic.'),
    sec(`${N} over the three chords`, 'fit',
      H('table', { class: 'harm over' },
        H('thead', {}, H('tr', {}, ...['Chord', `${N} is its`, 'Fit'].map(h => H('th', {}, h)))),
        H('tbody', {}, ...n.over.map(o => H('tr', {},
          H('td', {}, H('b', {}, o.chord.name), ' ', H('small', {}, o.chord.numeral)), H('td', {}, o.interval), H('td', {}, fit(o)))))),
      // (the bars where it is a chord's blue note counted apart: the ♭3 fits in IV7's 3 bars and is I7's blue note in
      // 7, not "a quarter of the form", RR2F10)
      H('p', { class: 'psub' }, `It fits in ${n.bars ? `${n.bars} of the 12 bars` : 'none of the 12 bars'}${n.blueBars ? `, and is the blue note in ${n.blueBars}` : ''}.`)));
}

/** a triad other than the three: its numeral and job in the blues, and its notes against the two pentatonics;
 *  a chord with no job in the blues gets its numeral and nothing more */
export function renderBluesTriad(box: HTMLElement, root: string, name: string, quality: string, chordRoot: string, kind: '' | 'm', notes: string[], close: () => void) {
  const c = chordInBlues(root, chordRoot, kind, notes);
  box.replaceChildren(head(name, quality, close));
  if (!c.role) {
    // (a plain name and no numeral for a chord with no standard job, as decision 23 has it: RR2F13)
    box.append(H('p', { class: 'pkey' }, `${name}: no standard job in the blues `, info('bluesChords')));
    return;
  }
  const inMinor = c.tones.filter(x => x.minor), inMajor = c.tones.filter(x => x.major);
  const share = (xs: typeof c.tones, s: string) => H('p', {}, `In the ${root} ${s} pentatonic: `,
    xs.length ? H('b', {}, xs.map(x => x.name).join(' ')) : 'none', xs.length === 3 ? ' (all three)' : xs.length ? ` (${xs.length} of 3)` : '');
  box.append(
    H('p', { class: 'pkey' }, `${c.numeral} in a blues in ${root} `, info('bluesChords')),
    H('p', { class: 'pnotes' }, ...c.tones.flatMap((x, i) => [...(i ? [' · '] : []), H('b', {}, x.name), ` ${x.interval}`])),
    H('p', { class: 'prole' }, c.role),
    sec('Its notes in the lead', 'pentatonic', share(inMinor, 'minor'), share(inMajor, 'major')));
}
