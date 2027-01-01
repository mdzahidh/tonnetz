// dominant-of (15a; docs/BOOK_FIGURES-III-V.md): the key's six major and minor chords on the app's map, one picked as
// the target; the dominant 7th a 5th above it drawn as the map draws a 7th chord (its ▲, and the ♭7 as the dotted minor
// 3rd out of the 5th), each of its notes outside the key ringed and named. Under the map, the move into the target.
// The reader picks another chord of the key (the diminished chord has no dominant of its own: a chord with no perfect
// 5th is not tonicized); a click on the dominant sounds the two chords. From Intermediate, the written form (V7/ii).
import { H, S } from '../../view/svg';
import { mod, tri, type Pt } from '../../core/cd';
import { inKey } from '../../view/transitions';
import { numeralOf } from '../../models/numerals';
import { spellUp } from '../../models/note';
import type { Level } from '../book';
import { choice, frame, pressable, readout } from './kit';
import { at, keyTriangles, lattice } from './lattice';
import { pcOfKey } from './mapPiece';
import { chordOf, moveOf } from './chords35';
import { movePanel } from './moveDiagram';
import type { BookState } from './state';

/** the secondary dominant of a chord: the dominant 7th whose root is a 5th above the chord's root */
export function dominantFor(target: string) {
  const t = chordOf(target), root = spellUp(t.root, 4, 7), name = `${root}7`;
  return { name, notes: chordOf(name).notes };
}
/** the key's six major and minor chords, in scale order, with their numerals */
export function sixOf(key: string) {
  const k = { tonic: key, kind: '' as const };
  const steps: [number, number, '' | 'm'][] = [[0, 0, ''], [1, 2, 'm'], [2, 4, 'm'], [3, 5, ''], [4, 7, ''], [5, 9, 'm']];
  return steps.map(([s, f, q]) => { const root = spellUp(key, s, f); return { name: root + q, numeral: numeralOf(k, root, q) }; });
}
/** the written form: V7 for the key's own dominant, V7/x for another chord's */
export const writtenFor = (numeral: string) => (/^[Ii]$/.test(numeral) ? 'V7' : `V7/${numeral}`);

export function dominantOfFigure(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', r0 = mod(pcOfKey(key), 12), six = sixOf(key), dim = spellUp(key, 6, 11) + '°', k = { tonic: key, kind: '' as const };
  let target = six.find(c => c.name === p.target)?.name ?? six[1].name;
  const own = keyTriangles(r0), lat = lattice(`The key of ${key} on the map, with a chord picked and the dominant 7th that leads to it`, r0, [own.get(key)!.place[1], own.get(key)!.place[2]], level);
  const keyTris = six.map(c => own.get(c.name)!), under = H('div', {}), out = readout(), dom = S('g', { class: 'book-dom' });
  const draw = () => {
    const tt = own.get(target)!, [ta, tb] = tri(...tt.place)[0];
    // the dominant on the lattice: its root a 5th right of the target's root, its 3rd up the slant, its 5th, and the ♭7
    // as the map reaches it, the dotted minor 3rd out of the 5th (9/5: the map is 5-limit, harmonic 7 has no point)
    const d: Pt[] = [[ta + 1, tb], [ta + 1, tb + 1], [ta + 2, tb], [ta + 3, tb - 1]];
    const pts = [...new Map([...keyTris.flatMap(t => tri(...t.place)), ...d].map(q => [q.join(), q as Pt])).values()];
    lat.draw(pts, { tris: keyTris, onTri: t => { if (six.some(c => c.name === t.chord)) pick(t.chord); } });
    lat.fit(pts, 0.5);
    lat.svg.querySelectorAll('g.tris > g.tri').forEach((g, i) => g.classList.toggle('book-ghost', keyTris[i].chord !== target));
    const { name, notes } = dominantFor(target), q = d.map(at);
    dom.replaceChildren(S('polygon', { points: q.slice(0, 3).map(x => x.join(',')).join(' '), class: 'book-dom-tri' }),
      S('line', { x1: q[2][0], y1: q[2][1], x2: q[3][0], y2: q[3][1], class: 'book-dom-sev' }));
    notes.forEach((n, i) => { if (!inKey(k, [n])) dom.append(S('circle', { cx: q[i][0], cy: q[i][1], r: 0.36, class: 'book-dom-out' }),
      S('text', { x: q[i][0] + 0.42, y: q[i][1] - 0.3, class: 'book-dom-name' }, n)); });
    const cx = (q[0][0] + q[1][0] + q[2][0]) / 3, cy = (q[0][1] + q[1][1] + q[2][1]) / 3;
    dom.append(S('text', { x: cx, y: cy + 0.08, 'text-anchor': 'middle', class: 'book-dom-label' }, name));
    lat.svg.append(dom);
    const tnum = six.find(c => c.name === target)!.numeral, outside = notes.filter(n => !inKey(k, [n]));
    const written = level !== 'beginner' ? ` (${writtenFor(tnum)})` : '';
    const mv = moveOf(name, target), panel = movePanel(st, mv, `${name}${written} → ${target}:`);
    pressable(dom, `Play ${name}, then ${target}`, panel.play);
    under.replaceChildren(panel.el);
    out.textContent = `${target}'s dominant 7th is ${name}${written}: ${notes.join(' ')}. ` + (outside.length ? `From outside the key: ${outside.join(' and ')}.` : 'All four notes are in the key.');
  };
  const pick = (c: string) => { target = c; seg.set(c); draw(); };
  const seg = choice('Pick a chord of the key', six.map(c => [c.name, level === 'beginner' ? c.name : `${c.name} (${c.numeral})`] as [string, string]), target, v => pick(v));
  const none = H('span', { class: 'book-hint' }, `${dim}: no dominant of its own`);
  draw();
  return frame('book-fig-dom', lat.svg, H('div', { class: 'book-figbar' }, seg.el, none), out, under);
}
