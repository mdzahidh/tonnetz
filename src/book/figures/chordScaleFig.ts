// chord-scale (19a; docs/BOOK_FIGURES-III-V.md): the chord's scale in the key as the app's strip of seven chips from
// the chord's root (chordScale, src/view/chordScale.ts): chord tones outlined, tensions plain, avoid notes dashed; from
// Intermediate each chip's number from the root. Under it the neck: the chord's shape in a box of the key, the gap
// notes around it, an avoid note ringed. A click on a gap note sounds the chord with that note held over it; the
// reader picks another seventh chord of the key.
import { ownSevenths } from '../../models/keyChords';
import { H } from '../../view/svg';
import { mod } from '../../core/cd';
import { readChord } from '../../models/chordText';
import { chordScale, type ScaleNote } from '../../models/chordScale';
import { boxShapes, boxes, scaleInBox } from '../../models/voicings';
import { TUNING, midiHz } from '../../models/pitch';
import { pcOf, spellUp, MAJOR } from '../../models/note';
import type { Level } from '../book';
import { tone } from '../listen';
import { choice, frame, pressable, readout } from './kit';
import { bookNeck, neckDot } from './neckKit';
import { fretText } from './boxesFig';
import type { BookState } from './state';

/** the key's seven seventh chords, I to vii */
export function sevenths(key: string) {
  return ownSevenths({ tonic: key, kind: '' }).map(c => c.root + c.q);
}
export function scaleOf(key: string, chord: string) {
  const r = readChord(chord);
  if (!r.ok) throw new Error(r.error);
  const sc = chordScale(r.chord, { tonic: key, kind: '' });
  return { chord: r.chord, sc, tensions: sc.notes.filter(n => !n.tone && !n.avoid), avoid: sc.notes.filter(n => n.avoid) };
}
/** the chord's shape in the lowest box of the key that holds one, and the key's notes in that box */
export function shapeInBox(key: string, chord: string) {
  const { chord: c } = scaleOf(key, chord), tones = c.notes.map(pcOf), r = pcOf(c.root), pcs = MAJOR.map(x => mod(pcOf(key) + x, 12));
  for (const b of boxes(pcOf(key), false)) {
    const v = boxShapes(tones, r, [], b).find(x => x.frets[0] !== null || x.frets[1] !== null);
    if (v) return { box: b, v, notes: scaleInBox(pcs, b) };
  }
  return null;
}
const chip = (n: ScaleNote, level: Level) => H('span', { class: 'book-chip35' + (n.tone ? ' tone' : n.avoid ? ' avoid' : ''), 'data-note': n.name },
  H('b', {}, n.name), ...(level !== 'beginner' ? [H('small', {}, n.label)] : []));

export function chordScaleFigure(st: BookState, p: Record<string, string>, level: Level): HTMLElement {
  const key = p.key ?? 'C', all = sevenths(key);
  let chord = all.includes(p.chord ?? '') ? p.chord! : all[0];
  const strip = H('div', { class: 'book-chips35' }), out = readout(), neckBox = H('div', {});
  const draw = () => {
    const { sc, tensions, avoid } = scaleOf(key, chord), at = shapeInBox(key, chord);
    strip.replaceChildren(...sc.notes.map(n => chip(n, level)));
    neckBox.replaceChildren();
    if (at) {
      const lo = Math.max(0, at.box.lo === 0 ? 0 : at.box.lo - 1), hi = at.box.hi + 1;
      const neck = bookNeck(`${chord}'s shape and its gap notes in the ${at.box.shape} box`, lo, hi, { fw: 52 });
      const shapeMidi = at.v.frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f])), top = Math.max(...shapeMidi);
      for (const [s, f] of at.notes) {
        const pc = mod(TUNING[s] + f, 12), n = sc.notes.find(x => pcOf(x.name) === pc)!, onShape = at.v.frets[s] === f;
        const g = neckDot(neck, s, f, n.name, onShape ? 'on' : n.avoid ? 'ring press' : n.tone ? '' : 'press', 11);
        if (!n.tone) pressable(g, `${n.name}, the ${n.label}, over ${chord}: play it`, () => {
          const m = TUNING[s] + f, over = m + 12 * Math.max(0, Math.ceil((top + 1 - m) / 12));
          st.voice([{ amps: [], dur: 2.5, voices: [...shapeMidi.map(x => tone(midiHz(x))), { ...tone(midiHz(over)), at: 0.5 }] }]);
          out.textContent = `${chord} (${fretText(at.v)}) with ${n.name} over it, the ${n.label}${n.avoid ? `: an avoid note, ${n.avoid}` : ': a tension'}.`;
        });
      }
      neckBox.append(neck.svg);
    }
    out.textContent = `${sc.name}: ${sc.notes.map(n => n.name).join(' ')}. Tensions: ${tensions.map(n => `${n.name} (${n.label})`).join(', ') || 'none'}. Avoid: ${avoid.map(n => `${n.name} (${n.label}), ${n.avoid}`).join('; ') || 'none'}.`;
  };
  const seg = choice('Chord', all.map(c => [c, c] as [string, string]), chord, v => { chord = v; draw(); });
  draw();
  return frame('book-fig-cscale', H('div', { class: 'book-figbar' }, seg.el), strip, neckBox, out);
}
