// MusicXML read into a sheet (F272): .musicxml or .xml, or packed as .mxl. The chord symbols are read by their parts (root, kind, degrees,
// bass), not by the letters printed over them, so that an altered or a slash chord loses nothing.
import { chordOf } from './chordRead';
import type { TypedChord } from './chordText';
import { pcOf } from './theory';
import { keyOfSignature, slides, type Hit, type Part, type Sheet, type SheetBar } from './sheet';

const kids = (e: Element, tag: string) => [...e.children].filter(x => x.localName === tag), kid = (e: Element | undefined, tag: string) => (e ? [...e.children].find(x => x.localName === tag) : undefined);
const text = (e: Element | undefined, tag: string) => kid(e, tag)?.textContent?.trim() ?? '', num = (e: Element | undefined, tag: string, or = 0) => { const t = text(e, tag); return t && Number.isFinite(Number(t)) ? Number(t) : or; };
const all = (e: Element, tag: string) => [...e.getElementsByTagName(tag)];

/** the kinds MusicXML names, as this app writes them */
const KIND: Record<string, string> = { major: '', minor: 'm', augmented: 'aug', diminished: 'dim', dominant: '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', 'diminished-seventh': 'dim7', 'augmented-seventh': '7#5', 'half-diminished': 'm7b5', 'major-minor': 'm(maj7)',
  'major-sixth': '6', 'minor-sixth': 'm6', 'dominant-ninth': '9', 'major-ninth': 'maj9', 'minor-ninth': 'm9', 'dominant-11th': '11', 'major-11th': 'maj11', 'minor-11th': 'm11', 'dominant-13th': '13', 'major-13th': 'maj13', 'minor-13th': 'm13', 'suspended-second': 'sus2', 'suspended-fourth': 'sus4', power: '5' };
const sign = (n: number) => (n > 0 ? '#'.repeat(n) : 'b'.repeat(-n));
/** a chord symbol's name; where its parts name nothing this app reads, as it is printed; '' for none, "N.C." for no chord */
export function symbolOf(h: Element): string {
  const r = kid(h, 'root'), k = kid(h, 'kind'), kind = k?.textContent?.trim() ?? '', printed = k?.getAttribute('text') ?? ''; if (kind === 'none') return 'N.C.'; if (!r) return printed;
  const root = text(r, 'root-step') + sign(num(r, 'root-alter')), b = kid(h, 'bass'), bass = b ? '/' + text(b, 'bass-step') + sign(num(b, 'bass-alter')) : '';
  let sus = '', tail = '', whole = kind in KIND;
  for (const d of kids(h, 'degree')) { const v = num(d, 'degree-value'), a = num(d, 'degree-alter'), t = text(d, 'degree-type');
    if (t === 'subtract') tail += `no${v}`; else if (t === 'alter') tail += (a ? sign(a) : 'add') + v;
    else if (v === 7) { if (a === 0) sus = '7'; else if (a === 1) sus = 'maj7'; else whole = false; } else tail += a ? sign(a) + v : `add${v}`; }
  // (an added 7th stands before the suspension: 7sus4)
  // (right on the root, the sign of a changed degree would be the root's own: C(♭5), not C♭5: F332, H2)
  const on = (rest: string) => (/^[#b♯♭]/.test(rest) ? `(${rest})` : rest), body = sus + KIND[kind];
  const parts = whole ? root + (sus && KIND[kind].startsWith('m') ? `m${sus === 'maj7' ? '(maj7)' : sus}${KIND[kind].slice(1)}${tail}` : body ? body + tail : on(tail)) + bass : '';
  // (by its printed name where that says the same notes: A♭13sus4, not A♭13no3add4, F312)
  const by = parts ? chordOf(parts) : null, as = printed ? chordOf(root + on(printed) + bass) : null, own = (c: TypedChord) => [...new Set(c.notes.map(pcOf))].sort((x, y) => x - y).join();
  return by && !(as && !as.unnamed && pcOf(as.root) === pcOf(by.root) && own(as) === own(by)) ? parts : root + on(printed) + bass;
}

/** the longest bar read, in quarter notes, and the most a packed file may hold (bytes) */
const LONG = 64, FULL = 6e7;
export function sheetOfXml(source: string): Sheet {
  const doc = new DOMParser().parseFromString(source, 'application/xml'), top = doc.documentElement; if (all(top, 'parsererror').length) throw new Error('cut short'); if (top.localName !== 'score-partwise') throw new Error('not a score by parts');
  const bars: SheetBar[] = [], parts: Part[] = [], names = new Map(all(top, 'score-part').map(p => [p.getAttribute('id'), text(p, 'part-name')])); let bpm = 0, shuffle = false, key: Sheet['key'] = null, jumps = false;
  kids(top, 'part').forEach((part, pi) => {
    let div = 1, signed: Sheet['key'] = null, time: [number, number] = [4, 4], ending: number[] = [], up = 0, capo = 0, worded = 0, drums = false; const strings = [40, 45, 50, 55, 59, 64], mine: Hit[][] = []; let tab = false;
    kids(part, 'measure').forEach((m, mi) => {
      let t = 0, far = 0, on = 0, open = false, times = 1, closes = false; const hits = new Map<number, Hit>(), at = (x: number): Hit => { const k = Math.round(x * 48) / 48; if (!hits.has(k)) hits.set(k, { at: k, notes: [] }); return hits.get(k)!; };
      for (const e of m.children) switch (e.localName) {
        case 'attributes': {
          div = num(e, 'divisions', div); const s = kid(e, 'time'); if (s && text(s, 'beats')) time = [text(s, 'beats').split('+').reduce((a, x) => a + Number(x), 0) || 4, num(s, 'beat-type', 4)];
          const k = kid(e, 'key'); if (k && !pi && text(k, 'fifths')) { const f = num(k, 'fifths'), mode = text(k, 'mode'); signed = !mode || /^(major|minor|ionian|aeolian)$/.test(mode) ? keyOfSignature(f, /^(minor|aeolian)$/.test(mode)) : null; if (!key && (mode || f)) key = signed; }
          const tr = kid(e, 'transpose'); if (tr) up = num(tr, 'chromatic') + 12 * num(tr, 'octave-change');
          for (const d of kids(e, 'staff-details')) { capo = num(d, 'capo', capo); const own = kids(d, 'staff-tuning'); if (own.length > 5) { strings.length = 0; own.sort((a, b) => Number(a.getAttribute('line')) - Number(b.getAttribute('line'))).forEach(x => strings.push(pitch(text(x, 'tuning-step'), num(x, 'tuning-alter'), num(x, 'tuning-octave')))); } }
          if (kids(e, 'clef').some(c => text(c, 'sign') === 'percussion')) drums = true; break; }
        case 'backup': t -= num(e, 'duration') / div; break;
        case 'forward': t += num(e, 'duration') / div; far = Math.max(far, t); break;
        case 'harmony': { const h = at(t + num(e, 'offset') / div); if (h.symbol === undefined) { const s = symbolOf(e); if (s) h.symbol = s; } break; }
        case 'note': {
          if (kid(e, 'grace') || kid(e, 'cue')) break; const len = num(e, 'duration') / div, chord = !!kid(e, 'chord'); if (!chord) { on = t; t += len; far = Math.max(far, t); }
          const p = kid(e, 'pitch'); if (!p) break; const tech = all(e, 'technical')[0], s = num(tech, 'string'), f = text(tech, 'fret'); if (s && f) tab = true;
          const h = at(on), dead = text(e, 'notehead') === 'x', roll = all(e, 'arpeggiate')[0]?.getAttribute('direction'), way = kid(tech, 'up-bow') || roll === 'down' ? 'U' : kid(tech, 'down-bow') || roll === 'up' ? 'D' : h.strike?.way;
          if (!kids(e, 'tie').some(x => x.getAttribute('type') === 'stop')) h.strike = { n: (h.strike?.n ?? 0) + 1, dead: dead && (h.strike?.dead ?? true), ...(way ? { way } : {}) };
          if (['slide', 'slur'].every(k => all(e, k).some(x => x.getAttribute('type') === 'stop'))) h.slid = true;
          if (!dead) h.notes.push({ m: pitch(text(p, 'step'), num(p, 'alter'), num(p, 'octave')) + up, ...(s && f ? { s: -s, f: Number(f) } : {}) }); break; }
        case 'barline': {
          const r = kid(e, 'repeat'), en = kid(e, 'ending'); if (r?.getAttribute('direction') === 'forward') open = true; if (r?.getAttribute('direction') === 'backward') times = Math.max(2, Number(r.getAttribute('times')) || 2);
          if (en?.getAttribute('type') === 'start') ending = (en.getAttribute('number') ?? '').split(/[,\s]+/).map(Number).filter(Boolean); else if (en) closes = true; break; }
        case 'direction': case 'sound': {
          for (const w of all(e, 'words')) { const d = /^\s*tuned? down\s+([12]?)(½?)\s+steps?\s*$/i.exec(w.textContent ?? ''); worded ||= d ? -(2 * Number(d[1]) + (d[2] ? 1 : 0)) : Number(/^\s*capo\s*(\d+)\s*$/i.exec(w.textContent ?? '')?.[1] ?? 0); }
          const s = e.localName === 'sound' ? e : kid(e, 'sound'), tempo = Number(s?.getAttribute('tempo')); if (!bpm && tempo) bpm = tempo;
          const me = all(e, 'metronome')[0]; if (!bpm && me && num(me, 'per-minute')) bpm = num(me, 'per-minute') * ({ whole: 4, half: 2, quarter: 1, eighth: 0.5 }[text(me, 'beat-unit')] ?? 1) * (kid(me, 'beat-unit-dot') ? 1.5 : 1);
          if (s && ['dacapo', 'dalsegno', 'tocoda'].some(a => s.hasAttribute(a))) jumps = true;
          const sw = all(e, 'swing')[0]; if (sw && !kid(sw, 'straight') && num(sw, 'first') > num(sw, 'second')) shuffle = true;
          if (all(e, 'words').some(w => /^\W*((easy|slow|medium|med\.?|fast|up|bright|hard)[\s-]*)*(swing|shuffle)\b/i.test(w.textContent ?? ''))) shuffle = true; } }
      const whole = time[0] * 4 / time[1];
      if (!(div > 0 && whole > 0 && whole <= LONG && far <= LONG)) throw new Error('no such bar');
      if (!pi) bars.push({ len: far && (m.getAttribute('implicit') === 'yes' || !mi || far > whole) ? far : whole, time, open, times, on: ending, key: signed });
      if (closes) ending = [];
      mine.push([...hits.values()].map(h => ({ ...h, notes: h.notes })));
    });
    // (a string is counted from the highest in the file, from the lowest here)
    for (const h of mine.flat()) for (const n of h.notes) if (n.s !== undefined) n.s += strings.length;
    // (a part that sounds as much higher than written as its capo is up, or lower as it is tuned down: written by its shapes, as this app writes it)
    const by = worded && worded === up && !capo;
    if (!drums) parts.push({ name: names.get(part.getAttribute('id')) || `Part ${pi + 1}`, strings: tab ? strings.map(s => s + capo + up) : [], capo: by ? up : capo, up, bars: slides(mine) });
  });
  return { title: text(kid(top, 'work'), 'work-title') || text(top, 'movement-title'), bpm, shuffle, key, jumps, bars, parts };
}
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pitch = (step: string, alter: number, octave: number) => (octave + 1) * 12 + PC[step] + alter;

/** the text of a file, by the mark it starts with */
export const textOf = (b: Uint8Array) => new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8').decode(b);
async function inflate(body: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  let n = 0; const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(x, to) { if ((n += x.length) > FULL) throw new Error('too large'); to.enqueue(x); } });
  return new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(count)).arrayBuffer());
}
/** a packed file (.mxl is a zip): the score its container names */
export async function unpack(b: Uint8Array): Promise<string | null> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), files = new Map<string, () => Promise<Uint8Array>>(); let end = b.length - 22; while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--; if (end < 0) return null;
  for (let n = v.getUint16(end + 10, true), p = v.getUint32(end + 16, true); n > 0; n--) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), name = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), path = textOf(b.subarray(p + 46, p + 46 + name));
    files.set(path, async () => { const a = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), body = b.slice(a, a + size); return how ? inflate(body) : body; });
    p += 46 + name + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const box = await files.get('META-INF/container.xml')?.(), path = box ? /full-path="([^"]+)"/.exec(textOf(box))?.[1] : [...files.keys()].find(k => /^[^/]+\.(musicxml|xml)$/i.test(k)), score = path ? await files.get(path)?.() : undefined;
  return score ? textOf(score) : null;
}
