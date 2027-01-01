// A Guitar Pro file, versions 3 to 8, read into a sheet (F272) by alphaTab (open source, MPL-2.0; its reader only, nothing of its page or its
// sound). Large, so it is loaded when such a file is opened.
import { importer, Logger, LogLevel, model } from '@coderline/alphatab/core';
import { fromPlain } from '../models/naming';
import { keyOfSignature, slides, type Hit, type Sheet } from './sheet';

Logger.logLevel = LogLevel.None;
const TICKS = 960;      // to a quarter note
export function sheetOfGp(bytes: Uint8Array): Sheet {
  const score = importer.ScoreLoader.loadScoreFromBytes(bytes), first = score.masterBars[0], F = model.TripletFeel, home = score.tracks[0]?.staves[0]?.bars ?? [], chosen = home.some(b => b.keySignature || b.keySignatureType);
  return {
    title: [score.title, score.artist].filter(Boolean).join(', '), bpm: score.tempo, shuffle: score.masterBars.some(b => b.tripletFeel === F.Triplet8th || b.tripletFeel === F.Triplet16th),
    // (C major is what the program writes when nobody chose a key, so it says nothing)
    key: (k => (k && (k.keySignature || k.keySignatureType) ? keyOfSignature(k.keySignature, k.keySignatureType === model.KeySignatureType.Minor) : null))(score.tracks[0]?.staves[0]?.bars[0]),
    paces: score.masterBars.some(b => b.tempoAutomations.some(a => Math.abs(a.value - score.tempo) > 0.5)),
    jumps: score.masterBars.some(b => !!b.directions?.size),
    bars: score.masterBars.map((b, i) => ({ key: chosen && home[i] ? keyOfSignature(home[i].keySignature, home[i].keySignatureType === model.KeySignatureType.Minor) : null, len: b.calculateDuration() / TICKS, time: [b.timeSignatureNumerator, b.timeSignatureDenominator], open: b.isRepeatStart && !(b === first && !score.masterBars.some(x => x.isRepeatEnd)), times: b.isRepeatEnd ? Math.max(2, b.repeatCount) : 1,
      on: Array.from({ length: 8 }, (_, k) => k + 1).filter(k => b.alternateEndings >> (k - 1) & 1) })),
    parts: score.tracks.flatMap(t => t.staves.filter(s => !s.isPercussion).map((s, i) => { const strings = [...s.tuning].reverse().map(m => m + s.capo);
      return { name: t.name.trim() + (i ? ` (${i + 1})` : '') || 'Track', strings, capo: s.capo, up: 0, bars: slides(s.bars.map(bar => { const hits = new Map<number, Hit>();
        for (const v of bar.voices) for (const x of v.beats) {
          if (x.isEmpty || x.graceType !== model.GraceType.None) continue; const at = x.playbackStart / TICKS, h = hits.get(at) ?? { at, notes: [] }, symbol = fromPlain(x.chord?.name.trim() ?? '');
          if (symbol && !h.symbol) h.symbol = symbol;
          // (a muted string and a harmonic are not the chord's notes)
          for (const n of x.notes) if (!n.isDead && n.harmonicType === model.HarmonicType.None) h.notes.push({ m: n.realValue, ...(n.isStringed ? { s: n.string - 1, f: n.fret } : {}) });
          const fresh = x.notes.filter(n => !n.isTieDestination), B = model.BrushType, up = [B.BrushUp, B.ArpeggioUp].includes(x.brushType) || x.pickStroke === model.PickStroke.Up, dn = [B.BrushDown, B.ArpeggioDown].includes(x.brushType) || x.pickStroke === model.PickStroke.Down;
          if (fresh.length) h.strike = { n: (h.strike?.n ?? 0) + fresh.length, dead: fresh.every(n => n.isDead) && (h.strike?.dead ?? true), ...(up || dn ? { way: up ? 'U' : 'D' } : {}) };
          if (x.notes.some(n => n.slideOrigin?.slideOutType === model.SlideOutType.Legato)) h.slid = true;
          if (h.symbol || h.notes.length || h.strike) hits.set(at, h); }
        return [...hits.values()]; })) }; })) };
}
