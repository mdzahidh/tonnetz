// What every part of the app says, asked the same questions each time: of the models made wrong on purpose (F344, probe.ts) and of a change that was to leave the theory
// alone (F352, tests/noop.test.ts). Needs a page (happy-dom).
import { blues } from '../../src/models/blues';
import { chordOf } from '../../src/models/chordText';
import { pitches } from '../../src/models/pitch';
import { usualGrip } from '../../src/models/instrument';
import { tonicName } from '../../src/models/scales';
import { ALL_CHAPTERS } from '../../src/book/book';
import { PROGRAMS, voicesOf } from '../../src/book/listen';
import { partOne } from '../../src/book/figures/partOne';
import { partTwo } from '../../src/book/figures/partTwo';
import { partThree } from '../../src/book/figures/partThree';
import { BookState } from '../../src/book/figures/state';
import { renderBluesChord, renderBluesWay } from '../../src/view/bluesChords';
import { FORMS, formChords } from '../../src/view/bluesForms';
import { renderBlues, renderBluesBasics, renderBluesNote } from '../../src/view/bluesPanel';
import { routes, sharedChords, nearKeys } from '../../src/view/changeKey';
import { renderChordPanel } from '../../src/view/chordPanel';
import { fitsIn } from '../../src/view/fits';
import { nameGrip } from '../../src/view/gripRead';
import { gpifOf } from '../../src/view/guitarpro';
import { halfSteps } from '../../src/view/halfSteps';
import { homeMap, shownTriad } from '../../src/view/homeMap';
import { INFO, type InfoContext } from '../../src/view/infoFacts';
import { renderKeyPanel } from '../../src/view/keyPanel';
import { fnFill } from '../../src/view/mapView';
import { midiOf } from '../../src/view/midi';
import { musicXmlOf } from '../../src/view/musicxml';
import { bluesScale, renderDock, showOnNeck } from '../../src/view/neckDock';
import { renderNotePanel } from '../../src/view/notePanel';
import { CADENCES, chordsOf, PROGRESSIONS } from '../../src/view/progressions';
import type { Song4 } from '../../src/view/score';
import { readSong } from '../../src/view/song';
import { keysOf } from '../../src/view/songKeys';
import { renderWay } from '../../src/view/wayPanel';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const, off = new Proxy({}, { get: () => () => {} }) as never;
// (the keys are named here and not asked of the models: the question stays the same)
const KEYS = [['C', '', 0], ['A', 'm', 9], ['F', '', 5], ['E', 'm', 4], ['D♭', '', 1]] as const /* (the tonic is then the models' own name for it) */, CHORDS = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'G7', 'Cmaj7', 'Fmaj7', 'Dm7', 'Bø7', 'E7', 'Csus4', 'A♭', 'D7', 'A♭maj7'];
const words = (el: Element) => { const out: string[] = []; const go = (n: Node) => { if (n.nodeType === 3) { const s = n.textContent!.trim(); if (s) out.push(s); } else n.childNodes.forEach(go); }; go(el); return out.join('\n'); };
const box = () => { const b = document.createElement('aside'); document.body.replaceChildren(b); return b; };
export function askAll(): [part: string, question: string, answer: string][] {
  const out: [part: string, question: string, answer: string][] = [], ask = (part: string, q: string, f: () => unknown) => { let a: unknown; try { a = f(); } catch (e) { a = `STOPPED: ${String(e)}`; } out.push([part, q, typeof a === 'string' ? a : JSON.stringify(a)]); };
  for (const [asked, kind, r] of KEYS) {
    const k = asked + kind, tonic = tonicName(r, kind), keyName = `${tonic} ${kind ? 'minor' : 'major'}`, key = { tonic, kind }, ctx = { key, keyName, homeName: tonic + kind, triad: null, row: null }, map = homeMap(r, kind), home = map.triangles.find(t => t.home)!;
    ask('the map', `key ${k}`, () => map); for (const c of CHORDS.slice(0, 6)) ask('the map', `${c} in ${k}`, () => map.triangles.filter(t => t.numeral && t.chord === c).map(t => [t.numeral, fnFill(t.numeral!, !!kind)]));
    for (const lv of LEVELS) {
      ask('the key panel', `key ${k} @${lv}`, () => { const b = box(); renderKeyPanel(b, key, keyName, lv, off, { tonic: 'G', kind: '' }); return words(b); });
      for (const sel of [null, shownTriad(home, r, kind)]) { const c: InfoContext = { home: [r, kind], homeName: tonic + kind, keyName, rows: map.neighbourhood, sel, selRow: sel ? home.row : null, level: lv };
        for (const [id, e] of Object.entries(INFO)) ask('the ⓘ popups', `${id}, key ${k} @${lv}`, () => (lv === 'beginner' && e.plain ? e.plain.fact?.(c) ?? '' : e.fact(c))); }
      for (const n of CHORDS) { const c = chordOf(n)!;
        ask('the chord panel', `${n} in ${k} @${lv}`, () => { const b = box(); renderChordPanel(b, c, ctx, lv, off); return words(b); });
        ask('the two-chord page', `${n} in ${k} @${lv}`, () => { const b = box(); renderWay(b, c, chordOf(tonic + kind)!, ctx, lv, off); return words(b); });
        ask('what else fits here', `${n} in ${k} @${lv}`, () => fitsIn(key, lv, c, chordOf(tonic + kind)!, chordOf('G7')!).map(x => [x.chord.name, x.chord.notes, x.from, x.into]));
        ask('the neck', `${n} in ${k} @${lv}`, () => { const b = document.createElement('div'); document.body.replaceChildren(b); showOnNeck('chord'); renderDock(b, { T: tonic, home: { name: tonic, minor: !!kind }, key, keyName, chord: c, level: lv }); return words(b); });
      }
      for (const n of ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'B♭']) ask('the note panel', `${n} in ${k} @${lv}`, () => { const b = box(); renderNotePanel(b, n, undefined, '', key, keyName, off, lv as never); return words(b); });
    }
    ask('the way to another key', `key ${k}`, () => [nearKeys(key), ...nearKeys(key).map(to => [sharedChords(key, to), routes(key, to, 'advanced')])]);
    for (const x of [...PROGRESSIONS, ...CADENCES].filter(x => (x.mode === 'minor') === !!kind && (x.mode === 'major' || x.mode === 'minor'))) ask('the library', `${x.nums} in ${k}`, () => chordsOf(x, tonic).map(c => [c.name, c.notes]));
    for (const g of ['x32010', 'x35553', 'xx0232', '320001', 'x24432', 'xx3210', 'x32000']) ask('the name of a shape', `shape ${g} in ${k}`, () => nameGrip([...g].map(f => (f === 'x' ? null : +f)), key));
  }
  for (const n of CHORDS) { ask('half-step moves', n, () => halfSteps(chordOf(n)!).map(h => [h.from, h.to, h.chord.name, h.chord.notes, h.kind, h.use?.name])); ask('the Composer’s own shape', `usual ${n}`, () => { const g = usualGrip(chordOf(n)!); return [g, g && pitches(g)]; }); }
  for (const r of ['A', 'E']) for (const lv of LEVELS) { const b = blues(r), I = chordOf(b.chords[0].name)!;
    for (const chord of [null, 0, 1, 2]) { ask('the Blues', `blues ${r}`, () => { const x = box(); renderBlues(x, { root: r, relMajor: 'C', chord, bar: null, lead: true, level: lv }, off); return words(x); }); ask('the Blues', `blues ${r}`, () => { const x = box(); renderBluesBasics(x, { root: r, chord }); return words(x); }); }
    for (const n of ['C', 'D', 'E♭', 'G']) ask('the Blues', `${n}, blues ${r}`, () => { const x = box(); renderBluesNote(x, r, n, undefined, () => {}, lv); return words(x); });
    for (const n of ['A7', 'D7', 'E7', 'Cmaj7', 'Bø7']) { ask('the Blues', `${n}, blues ${r}`, () => { const x = box(); renderBluesChord(x, r, chordOf(n)!, lv); return words(x); }); ask('the Blues', `${n}, blues ${r}`, () => { const x = box(); renderBluesWay(x, r, chordOf(n)!, I, lv); return words(x); }); }
    ask('the neck', `blues scale ${r}`, () => bluesScale(r, 1));
    ask('the Blues', `forms ${r}`, () => FORMS.map(f => [f.bars.join(' '), formChords(f, r).map(c => c.c.name).join(' ')])); }
  for (const row of ['C_Am_F_G7', 'Cmaj7_Fmaj7_Dm7_G7', 'E7_Am_Dm_E7']) { const s: Song4 = { slots: readSong(row, 4), feel: { meter: 4, strum: 'usual', shuffle: false } as never, bpm: 90, title: 'x', key: { tonic: 'C', kind: '' }, sound: 'nylon' };
    ask('MusicXML', `song ${row}`, () => musicXmlOf(s)); ask('MIDI', `song ${row}`, () => [...midiOf(s)].join()); ask('Guitar Pro', `song ${row}`, () => gpifOf(s)); ask('a song’s key', `key of ${row}`, () => keysOf(s.slots)); }
  for (const c of ALL_CHAPTERS) { let i = 0;
    const seen = (b: unknown): void => { if (!b || typeof b !== 'object') return; if (Array.isArray(b)) return b.forEach(seen); const x = b as { id?: string; params?: Record<string, string> };
      if (x.id && x.params) for (const lv of LEVELS) ask('the book’s figures', `${c.id} ${x.id} ${i++}`, () => { const st = new BookState(), p = x.params!, el = partTwo(x.id!, st, p, lv, c.id) ?? partOne(x.id!, st, p, lv) ?? partThree(x.id!, st, p, lv); return el ? words(el) : ''; });
      Object.values(b).forEach(seen); };
    seen(c); }
  for (const [id, p] of Object.entries(PROGRAMS)) ask('the book’s sounds', id, () => p().map(s => [s.label ?? '', voicesOf(s).map(v => `${v.f.toFixed(2)} Hz`).join(' ')].join(' ')).join('\n'));
  return out;
}
