// Part II's figures on the map (docs/BOOK_FIGURES.md, Part II): the key built from three chords (key-build), its minor
// chords between them and its diminished chord (key-chords), the same seven chords resting on two homes (two-homes),
// their functions (functions), and a chord with its 7th added (add-seventh). All drawn by the map's own renderer on the
// key's patch (lattice.ts), at the locked geometry; names, numerals, the scale boundary, the diminished chain and the
// function colors are the app's. A click on a chord strums it on the frets, in the grips the chapters name.
import { midiHz } from '../../models/pitch';
import { H, S } from '../../view/svg';
import { chord as chordPts, fret, names, tri, type Pt } from '../../core/cd';
import { buildMap, type MapTriangle } from '../../core/map';
import { FN_FILL, FN_WORD } from '../../view/mapView';
import { functionAt, stepOf } from '../../models/facts';
import { readChord } from '../../models/chordText';
import { pcOf } from '../../models/note';
import { GRIPS, chordOf, keyOf, numeralIn, scaleOf, strumGrip } from '../keyTheory';
import { ct, gridRatio, val } from '../tuning';
import { ICON, bar, button, choice, frame, playButton, readout } from './kit';
import { at, keyTriangles, lattice } from './lattice';
import type { BookState } from './state';
import type { Level } from '../book';

const id = (p: Pt) => p.join();
const uniq = (ps: Pt[]) => [...new Map(ps.map(p => [id(p), p])).values()];

/** a key's patch of the map: its six triangles (by chord name), its diminished chord's chain, its home point */
export function patch(key: string) {
  const k = keyOf(key), r0 = pcOf(k.tonic), m = buildMap(r0, k.kind);
  const own = new Map([...keyTriangles(r0, k.kind)].filter(([, t]) => m.keyPlaces.some(p => p.join() === t.place.join())));
  const dim = m.tritone.row.chord, chain = m.tritone.chain;
  const home = chordPts(r0, k.kind)[0];
  const corners = uniq([...[...own.values()].flatMap(t => tri(...t.place)), ...chain]);
  return { key, k, r0, m, own, dim, chain, home, corners };
}
export type Patch = ReturnType<typeof patch>;
/** the patch's chords in scale order (I ii iii IV V vi vii°, or i ii° ♭III iv v ♭VI ♭VII), with their numerals */
export function sevenChords(p: Patch): { name: string; numeral: string; tri: MapTriangle | null }[] {
  const scale = scaleOf(p.key), tris = [...p.own.values()];
  return scale.map(n => {
    const t = tris.find(x => fret(tri(...x.place)[0]) === pcOf(n));
    const name = t ? keyChordName(t, p) : p.dim;
    return { name, numeral: numeralIn(p.key, name), tri: t ?? null };
  });
}
/** a key triangle's name as the key spells it */
const keyChordName = (t: MapTriangle, p: Patch) => {
  const root = scaleOf(p.key).find(n => pcOf(n) === fret(tri(...t.place)[0])) ?? t.chord.replace(/m$/, '');
  return root + (t.place[0] === 'dn' ? 'm' : '');
};

/** strum a chord of the figure on the frets (its grip), or close from middle C where the chapters name none */
export function sound(st: BookState, name: string, dur = 2.2) {
  if (GRIPS[name]) { st.voice([strumGrip(name, dur)]); return; }
  const c = chordOf(name), r = pcOf(c.notes[0]);
  st.voice([{ amps: [], dur, voices: c.notes.map(n => ({ f: midiHz(60 + r + ((pcOf(n) - r + 12) % 12)), amps: [1, 0.5, 0.33, 0.25] })) }]);
}

/** overlay marks, in the map's units: a ring round a note, a lit edge, the diminished chain's band */
const ring = (p: Pt, cls = 'book-ring') => { const [x, y] = at(p); return S('circle', { cx: x, cy: y, r: 0.52, class: cls }); };
const edge = (u: Pt, v: Pt, cls = 'book-shared') => { const [[x1, y1], [x2, y2]] = [at(u), at(v)]; return S('line', { x1, y1, x2, y2, class: cls }); };
const edgesOf = (q: Pt[]): [Pt, Pt][] => [[q[0], q[1]], [q[1], q[2]], [q[2], q[0]]];
const eid = (e: [Pt, Pt]) => e.map(id).sort().join('|');

/** a step counter: Back, "Step k of n", Next */
function stepper(n: number, go: (k: number) => void) {
  let k = 0;
  const say = H('span', { class: 'book-stepno', 'aria-live': 'polite' });
  const back = button('Back', ICON.left, () => set(k - 1)), next = button('Next', ICON.right, () => set(k + 1), { cls: 'book-btn-main' });
  const set = (j: number) => { k = Math.max(0, Math.min(n - 1, j)); back.disabled = k === 0; next.disabled = k === n - 1; say.textContent = `Step ${k + 1} of ${n}`; go(k); };
  return { el: H('span', { class: 'book-stepper' }, back, say, next), set, now: () => k };
}

// ---------------------------------------------------------------- key-build (9a)
/** the key built in three steps: the three roots, their major chords, every note */
export function buildSteps(key: string) {
  const p = patch(key), seven = sevenChords(p);
  const majors = ['IV', 'I', 'V'].map(n => seven.find(c => c.numeral === n)!);
  const tris = majors.map(c => c.tri!), roots = tris.map(t => tri(...t.place)[0]);
  const pts = uniq(tris.flatMap(t => tri(...t.place)));
  const holds = (q: Pt) => majors.filter(c => tri(...c.tri!.place).some(x => id(x) === id(q)));
  const shared = pts.filter(q => holds(q).length > 1);
  const nameOf = (q: Pt) => scaleOf(key).find(n => pcOf(n) === fret(q))!;
  return { p, majors, tris, roots, pts, shared, nameOf, holds };
}
export function keyBuild(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const key = params.key ?? 'C', b = buildSteps(key), p = b.p, out = readout();
  const lat = lattice(`The key of ${key} built from its three major chords, in three steps`, p.r0, p.home, level, p.k.kind);
  const onTri = (t: MapTriangle) => { const c = b.majors.find(x => x.tri === t || x.tri!.place.join() === t.place.join()); if (c) { sound(st, c.name); out.textContent = `${c.name} (${c.numeral}): ${chordOf(c.name).notes.join(' ')}.`; } };
  const onNote = (q: Pt) => { const n = b.nameOf(q); st.voice([{ amps: [], dur: 1.6, voices: [{ f: midiHz(60 + pcOf(n)), amps: [1, 0.5, 0.33, 0.25] }] }]); out.textContent = `${n}: in ${b.holds(q).map(c => `${c.name} (${c.numeral})`).join(' and ') || 'no chord yet'}.`; };
  const sayRoots = b.majors.map(c => chordOf(c.name).notes[0]).join(', ');
  const show = (k: number) => {
    if (k === 0) { lat.draw(b.roots, { onNote }); out.textContent = `${sayRoots}: three roots a 5th apart, on the key’s row.`; }
    else lat.draw(b.pts, { tris: b.tris, onTri, onNote });
    lat.fit(b.pts, 0.8, 3.2);
    if (k === 1) out.textContent = `Each root’s major chord: ${b.majors.map(c => `${c.name} (${c.numeral})`).join(', ')}. Click one to hear it.`;
    if (k === 2) {
      lat.over.replaceChildren(...b.shared.map(q => ring(q)));
      const all = [...new Set(b.pts.map(b.nameOf))];
      out.textContent = `${all.length} notes: ${scaleOf(key).join(' ')}. ${b.shared.map(q => `${b.nameOf(q)} is in ${b.holds(q).map(c => c.name).join(' and ')}`).join('; ')}.`;
    } else lat.over.replaceChildren();
  };
  const sp = stepper(3, show);
  sp.set(0);
  return frame('book-fig-keybuild', lat.svg, bar(sp.el), out);
}

// ---------------------------------------------------------------- key-chords (10a)
/** the key's chords in three steps: the majors, the minors between them (each new shared edge lit), the diminished chain */
export function chordSteps(key: string) {
  const p = patch(key), seven = sevenChords(p);
  const majors = seven.filter(c => c.tri && c.tri.place[0] === 'up'), minors = seven.filter(c => c.tri && c.tri.place[0] === 'dn');
  const majorEdges = new Set(majors.flatMap(c => edgesOf(tri(...c.tri!.place)).map(eid)));
  const shared = minors.flatMap(c => edgesOf(tri(...c.tri!.place)).filter(e => majorEdges.has(eid(e))).map(e => ({ chord: c.name, e })));
  return { p, seven, majors, minors, shared };
}
export function keyChords(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const key = params.key ?? 'C', s = chordSteps(key), p = s.p, out = readout();
  const lat = lattice(`The chords of ${key}: three major, three minor between them, and the diminished chord`, p.r0, p.home, level, p.k.kind);
  const onTri = (t: MapTriangle) => { const c = s.seven.find(x => x.tri?.place.join() === t.place.join()); if (c) { sound(st, c.name); out.textContent = `${c.name} (${c.numeral}): ${chordOf(c.name).notes.join(' ')}.`; } };
  const dim = s.seven.find(c => !c.tri)!;
  const pickDim = () => { sound(st, dim.name); out.textContent = `${dim.name} (${dim.numeral}): ${chordOf(dim.name).notes.join(' ')}.`; };
  const nm = (q: Pt) => names(q)[0];
  const show = (k: number) => {
    const tris = [...s.majors, ...(k ? s.minors : [])].map(c => c.tri!);
    const pts = k < 2 ? uniq(tris.flatMap(t => tri(...t.place))) : p.corners;
    lat.draw(pts, { tris, onTri, scale: k === 2, pickDim });
    lat.fit(p.corners, 0.8, 3.2);
    lat.over.replaceChildren(...(k === 1 ? s.shared.map(x => edge(...x.e)) : []));
    if (k === 0) out.textContent = `The three major chords: ${s.majors.map(c => `${c.name} (${c.numeral})`).join(', ')}.`;
    if (k === 1) {
      const d = s.minors.map(c => `${c.name} (${c.numeral}) shares ${s.shared.filter(x => x.chord === c.name).map(x => x.e.map(nm).join('–')).join(' and ')}`).join('; ');
      // (Intermediate up: the minor ii's root is not V's 5th: two points of the map, one fret on the guitar)
      const ii = s.minors.find(c => c.numeral === 'ii'), v = s.majors.find(c => c.numeral === 'V');
      let twin = '';
      if (level !== 'beginner' && ii && v) {
        const a = tri(...ii.tri!.place)[0], b = tri(...v.tri!.place)[2], [r1, r2] = [gridRatio(...a), gridRatio(...b)];
        twin = ` ${ii.name}’s ${nm(a)} is not ${v.name}’s: ${r1.join('/')} and ${r2.join('/')} of ${key}, ${Math.abs(ct(val(r2) / val(r1))).toFixed(1)}¢ apart pure, one fret on the guitar.`;
      }
      out.textContent = `The minor chords between them: ${d}.${twin}`;
    }
    if (k === 2) {
      const [b0, , f0] = p.chain, keyF = p.corners.find(q => fret(q) === fret(f0) && id(q) !== id(f0));
      const comma = level !== 'beginner' && keyF ? ` Its ${nm(f0)} is ${gridRatio(...f0).join('/')}, ${Math.abs(ct(val(gridRatio(...f0)) / val(gridRatio(...keyF)))).toFixed(1)}¢ above the key’s ${nm(keyF)} (${gridRatio(...keyF).join('/')}); on the frets they are one note.` : '';
      out.textContent = `${dim.name} (${dim.numeral}) has no triangle: ${p.chain.map(nm).join(', ')}, two minor 3rds in a line from ${nm(b0)}.${comma} The outline is the key’s boundary.`;
    }
  };
  const sp = stepper(3, show);
  sp.set(0);
  return frame('book-fig-keychords', lat.svg, bar(sp.el), out);
}

// ---------------------------------------------------------------- two-homes (10b)
/** the same seven chords on two homes: a major key and its relative minor */
export function homesOf(key: string) {
  const maj = patch(key), rel = scaleOf(key)[5], min = patch(rel + 'm');
  return { maj, min, seven: { [key]: sevenChords(maj), [rel + 'm']: sevenChords(min) } as Record<string, ReturnType<typeof sevenChords>> };
}
/** home, away, pull, home: the chords on a home's 1, 4 and 5 (sevenChords counts from home), each with the numeral
 *  the key gives it, and the button's words made of those numerals: I–IV–V–I in major, i–iv–v–i in minor (RR3C2) */
export function homeRound(seven: { name: string; numeral: string }[]) {
  const cs = [0, 3, 4, 0].map(i => seven[i]);
  return { names: cs.map(c => c.name), numerals: cs.map(c => c.numeral), label: `Play ${cs.map(c => c.numeral).join('–')}` };
}
export function twoHomes(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const key = params.key ?? 'C', h = homesOf(key), keys = Object.keys(h.seven) as [string, string];
  let on = keys[0];
  const out = readout(), host = H('div', { class: 'book-latbox' });
  let playing = false;
  const pb = playButton(homeRound(h.seven[on]).label, () => {
    if (playing) { st.quiet(); playing = false; pb.sync(); return; }
    const names = homeRound(h.seven[on]).names;
    st.voice(names.map((n, i) => strumGrip(n, i === 3 ? 2.5 : 1.2)));
    playing = true; pb.sync(); out.textContent = `${names.join(', ')}: home is ${on.endsWith('m') ? `${on.replace(/m$/, '')} minor` : on}.`;
    const t = window.setTimeout(() => { playing = false; pb.sync(); }, (1.2 * 3 + 2.5) * 1000); st.onDispose(() => clearTimeout(t));
  }, () => playing);
  const draw = () => {
    const p = on === keys[0] ? h.maj : h.min, sv = h.seven[on];
    const lat = lattice(`The seven chords of ${key} with ${on === keys[0] ? key : on} as home`, p.r0, p.home, level, p.k.kind);
    const pick = (name: string) => { sound(st, name); const c = sv.find(x => x.name === name)!; out.textContent = `${name}: ${c.numeral} with ${on.replace(/m$/, ' minor')} as home.`; };
    lat.draw(p.corners, { tris: [...p.own.values()], scale: true, onTri: t => { const c = sv.find(x => x.tri?.place.join() === t.place.join()); if (c) pick(c.name); }, pickDim: () => pick(p.dim) });
    lat.fit(p.corners, 0.8, 3.2);
    host.replaceChildren(lat.svg);
    if (!out.textContent) out.textContent = sv.map(c => `${c.name} ${c.numeral}`).join(' · ');
  };
  const sw = choice('Home', keys.map(k => [k, k.endsWith('m') ? `${k.replace(/m$/, '')} minor` : `${k} major`] as [string, string]), on, v => {
    if (playing) { st.quiet(); playing = false; pb.sync(); }
    on = v; pb.el.querySelector('span')!.textContent = homeRound(h.seven[on]).label;
    out.textContent = h.seven[on].map(c => `${c.name} ${c.numeral}`).join(' · '); draw();
  }, true);
  draw();
  return frame('book-fig-twohomes', host, bar(sw.el, pb.el), out);
}

// ---------------------------------------------------------------- functions (11a)
export const FUNCTIONS = ['tonic', 'subdominant', 'dominant'] as const;
/** the key's seven chords grouped by function (the app's own fact: facts.ts) */
export function functionsOf(key: string) {
  const p = patch(key), sv = sevenChords(p), minor = p.k.kind === 'm';
  const kind = minor ? 'm' as const : '' as const, fn = (numeral: string) => functionAt(kind, stepOf(kind, numeral));
  return { p, sv, groups: FUNCTIONS.map(f => ({ f, chords: sv.filter(c => fn(c.numeral) === f) })) };
}
/** the notes two chords share */
export const sharedNotes = (a: string, b: string) => { const nb = chordOf(b).notes.map(pcOf); return chordOf(a).notes.filter(n => nb.includes(pcOf(n))); };
export function functionsFigure(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const key = params.key ?? 'C', F = functionsOf(key), p = F.p, out = readout();
  const lat = lattice(`The chords of ${key} colored by function: tonic, subdominant, dominant`, p.r0, p.home, level, p.k.kind);
  let last: string | null = null;
  const pick = (name: string) => {
    const c = F.sv.find(x => x.name === name)!, f = F.groups.find(g => g.chords.includes(c))!.f;
    if (last && last !== name) {
      st.voice([strumGrip(last, 1.4), strumGrip(name, 2.2)]);
      const sh = sharedNotes(last, name);
      out.textContent = `${last}, then ${name}: ` + (sh.length ? `they share ${sh.join(' and ')}.` : 'no note in common.');
      last = null;
    } else { sound(st, name); out.textContent = `${name} (${c.numeral}): ${f}, ${FN_WORD[f]}. Click another to hear the two in turn.`; last = name; }
  };
  lat.draw(p.corners, { tris: [...p.own.values()], color: 'fn', scale: true, onTri: t => { const c = F.sv.find(x => x.tri?.place.join() === t.place.join()); if (c) pick(c.name); }, pickDim: () => pick(p.dim) });
  lat.fit(p.corners, 0.8, 3.2);
  const legend = H('ul', { class: 'book-fnkey' }, ...F.groups.map(g => H('li', {},
    H('span', { class: 'book-swatch', style: `background:${FN_FILL[g.f]}` }), H('span', { class: 'book-fnword' }, H('b', {}, g.f), `: ${FN_WORD[g.f]}`),
    H('span', { class: 'book-fnchords' }, g.chords.map(c => `${c.name} (${c.numeral})`).join(', ')))));
  out.textContent = 'Click a chord to hear it; click two in turn to hear one after the other.';
  return frame('book-fig-functions', lat.svg, legend, out);
}

// ---------------------------------------------------------------- add-seventh (12a)
/** a chord of the key with its 7th added: the 7th (the scale note a 7th above the root), the triad on the chord's 3rd
 *  that the 7th completes, the two shapes' shared edge, and the 7th chord's name and numeral (the app's reader) */
export function seventhOf(key: string, name: string) {
  const p = patch(key), sv = sevenChords(p), scale = scaleOf(key), i = sv.findIndex(c => c.name === name);
  if (i < 0) throw new Error(`${name} is not a chord of ${key}`);
  const base = sv[i], upper = sv[(i + 2) % 7], seventh = scale[(i + 6) % 7];
  const basePts = base.tri ? tri(...base.tri.place) : p.chain;
  const sharedPts = basePts.filter(q => chordOf(upper.name).notes.some(n => pcOf(n) === fret(q)));
  let upperPts: Pt[], upperTri: MapTriangle | null = null;
  if (!upper.tri) upperPts = p.chain;                      // the 7th of V completes the diminished chain (G7 = G + B°)
  else {
    // the triangle on the shared edge whose third corner is the 7th: the key's own if it is there, else its copy
    const [u, v] = sharedPts, cands = (['up', 'dn'] as const).flatMap(k => [-1, 0, 1].flatMap(da => [-1, 0, 1].map(db => [k, Math.min(u[0], v[0]) + da, Math.min(u[1], v[1]) + db] as [typeof k, number, number])))
      .filter(pl => { const q = tri(...pl).map(id); return q.includes(id(u)) && q.includes(id(v)) && tri(...pl).some(x => fret(x) === pcOf(seventh)); });
    const pl = cands[0];
    upperTri = upper.tri.place.join() === pl.join() ? upper.tri : { ...upper.tri, place: pl, star: false, home: false };
    upperPts = tri(...pl);
  }
  const sevPt = upperPts.find(q => fret(q) === pcOf(seventh))!;
  const notes = [...chordOf(base.name).notes, seventh], r = readChord(notes.join(' '));
  const full = r.ok ? r.chord.name : notes.join(' ');
  // the key's other 7th chords that share three of its four notes
  const all = sv.map((c, j) => [...chordOf(c.name).notes, scale[(j + 6) % 7]].map(pcOf));
  const sevenths = sv.map((c, j) => { const rr = readChord([...chordOf(c.name).notes, scale[(j + 6) % 7]].join(' ')); return rr.ok ? rr.chord.name : ''; });
  const mine = notes.map(pcOf), threes = sevenths.filter((_, j) => j !== i && all[j].filter(x => mine.includes(x)).length === 3);
  return { p, base, upper, seventh, basePts, upperPts, upperTri, sevPt, sharedPts, name: full, numeral: numeralIn(key, full), threes };
}
export function addSeventh(st: BookState, params: Record<string, string>, level: Level): HTMLElement {
  const key = params.key ?? 'C', p = patch(key), sv = sevenChords(p);
  let name = params.chord && sv.some(c => c.name === params.chord) ? params.chord : sv[0].name, on = false;
  const out = readout();
  const lat = lattice(`A chord of ${key} on the map, with its 7th added`, p.r0, p.home, level, p.k.kind);
  let playing = false;
  const pb = playButton('Play without, then with the 7', () => {
    if (playing) { st.quiet(); playing = false; pb.sync(); return; }
    const s = seventhOf(key, name);
    st.voice([strumGrip(name, 1.8), strumGrip(s.name, 2.6)]); playing = true; pb.sync();
    const t = window.setTimeout(() => { playing = false; pb.sync(); }, 4400); st.onDispose(() => clearTimeout(t));
  }, () => playing);
  const draw = () => {
    const s = seventhOf(key, name), tris = [...(s.base.tri ? [s.base.tri] : []), ...(on && s.upperTri ? [s.upperTri] : [])];
    const pts = uniq([...p.corners, ...(on ? s.upperPts : [])]);
    lat.draw(pts, { tris, scale: false, onTri: () => sound(st, on ? s.name : name), onNote: q => { const n = scaleOf(key).find(x => pcOf(x) === fret(q)); if (n) st.voice([{ amps: [], dur: 1.6, voices: [{ f: midiHz(60 + pcOf(n)), amps: [1, 0.5, 0.33, 0.25] }] }]); } });
    lat.fit(p.corners, 0.8, 3.2);
    const chains = [...(!s.base.tri ? [s.basePts] : []), ...(on && !s.upperTri ? [s.upperPts] : [])];
    lat.over.replaceChildren(...chains.map(c => S('polyline', { points: c.map(at).map(q => q.join(',')).join(' '), class: 'book-chain' })),
      ...(on && s.sharedPts.length === 2 ? [edge(s.sharedPts[0], s.sharedPts[1])] : []), ...(on ? [ring(s.sevPt)] : []));
    const sh = s.sharedPts.map(q => names(q)[0]).join('–');
    out.textContent = on ? `${name} + ${s.seventh} = ${s.name} (${s.numeral}): ${name} and ${s.upper.name} sharing ${sh}.`
      + (level !== 'beginner' && s.threes.length ? ` It shares three notes with ${s.threes.join(' and with ')}.` : '')
      : `${name} (${sv.find(c => c.name === name)!.numeral}): ${chordOf(name).notes.join(' ')}. Add the 7.`;
  };
  const pick = choice('Chord', sv.map(c => [c.name, c.name] as [string, string]), name, v => { name = v; draw(); });
  const sw = choice('Add the 7', [['off', 'Triad'], ['on', 'Add the 7']], 'off', v => { on = v === 'on'; draw(); });
  draw();
  return frame('book-fig-addseventh', lat.svg, bar(pick.el), bar(sw.el, pb.el), out);
}
