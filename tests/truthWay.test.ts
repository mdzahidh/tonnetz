// @vitest-environment happy-dom
// The truth sweep, third part (F335, SAY-7): the page that compares two chords. What each note does, why a voice goes where it goes, the tritone, the
// guide tones and the chords that can stand in for the first are worked out again here, for pairs of chords all over the key.
import { describe, expect, it } from 'vitest';
import { chordOf, type ChordCtx } from '../src/view/chordRead';
import type { TypedChord } from '../src/view/chordText';
import { nameIn } from '../src/view/naming';
import { tonicName } from '../src/view/homeMap';
import { guideTones, readWay, renderWay, standIns, tritones, voiceReason, wayNotes } from '../src/view/wayPanel';
import type { Key } from '../src/view/transitions';
import { claims, mod, pc } from './claims';

const ALL = process.env.TRUTH === 'full', SH = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], SYMS = ['', 'm', '7', 'maj7', 'm7', 'ø7', '°7', 'sus4', '7♭9', '9', '+'];
const KEYS: Key[] = [...(ALL ? SH.map((_, p) => p) : [1]).flatMap(p => (['', 'm'] as const).map((kind): Key => ({ tonic: tonicName(p, kind), kind }))), { tonic: 'G', kind: '', mode: 'mixolydian' }, { tonic: 'D', kind: 'm', mode: 'dorian' }, { tonic: 'E', kind: 'm', mode: 'phrygian' }, { tonic: 'F', kind: '', mode: 'lydian' }];
const few = (xs: string[]) => [...new Set(xs)].slice(0, 12).join('\n') + (xs.length > 12 ? `\n… ${xs.length}` : ''), has = (c: TypedChord, ...fs: string[]) => fs.every(f => c.formula.includes(f));

describe('the truth sweep: two chords compared (F335, SAY-7)', { timeout: 1_800_000 }, () => {
  it('each note stays, moves or goes as it is said to; each reason holds; each stand-in does what it stands for', () => {
    const bad: string[] = []; let n = 0;
    for (const key of KEYS) { const p = pc(key.tonic), ctx: ChordCtx = { key, keyName: 'the key', homeName: key.tonic + key.kind, triad: null, row: null };
      // the first chord on every root; the second, each chord that roots a 5th, a 4th, a step or a 3rd away, and the same root
      for (const r0 of ALL ? SH : SH.filter((_, i) => [0, 2, 5, 7, 8, 11].includes(mod(i - p)))) for (const s of ALL ? SYMS : SYMS.filter(x => !['°7', '9', '+'].includes(x))) for (const up of ALL ? [0, 1, 2, 5, 7, 9, 11] : [0, 1, 5, 7, 11]) for (const t of ALL ? ['', 'm', '7', 'maj7'] : ['', 'm', '7']) {
        const a = nameIn(chordOf(r0 + s)!, key), b = nameIn(chordOf(SH[mod(pc(r0) + up)] + t)!, key); if (a.name === b.name) continue; n++;
        const w = readWay(a, b, ctx, 'advanced'), m = wayNotes(w.from, w.to), A = w.from.notes.map(pc), B = w.to.notes.map(pc), at = `${w.from.name} → ${w.to.name} in ${key.tonic}${key.mode ?? key.kind}`;
        for (const h of m.held) if (!A.includes(pc(h)) || !B.includes(pc(h))) bad.push(`${at}: ${h} stays`);
        for (const v of m.moves) { if (!A.includes(pc(v.from)) || !B.includes(pc(v.to)) || mod(pc(v.from) + v.frets) !== pc(v.to) || !v.frets) bad.push(`${at}: ${v.from} → ${v.to} ${v.frets}`);
          const why = voiceReason(w.from, w.to, v, key), pull = has(w.from, '3') && !has(w.from, '7') && up === 5;
          if (/leading tone/.test(why) && !(pull && pc(v.from) === mod(pc(w.to.root) - 1) && pc(v.to) === pc(w.to.root)) || /7th falls/.test(why) && !(has(w.from, '♭7') && mod(pc(v.from) - pc(w.from.root)) === 10 && v.frets < 0 && [3, 4].includes(mod(pc(v.to) - pc(w.to.root)))) || /suspended/.test(why) && !(has(w.from, '4') && up === 0)) bad.push(`${at}: ${v.from} → ${v.to}, ${why}`); }
        for (const x of m.added ?? []) if (A.includes(pc(x)) || !B.includes(pc(x))) bad.push(`${at}: ${x} is added`);
        for (const x of m.dropped ?? []) if (B.includes(pc(x)) || !A.includes(pc(x))) bad.push(`${at}: ${x} goes`);
        for (const t3 of tritones(w.from, m)) { const [x, y] = t3.split(':')[0].split('–').map(pc); if (mod(x - y) !== 6 || !A.includes(x) || !A.includes(y)) bad.push(`${at}: ${t3}`); bad.push(...claims(t3).wrong.map(z => `${at}: ${z}`)); }
        for (const g of guideTones(w.from, w.to)) bad.push(...claims(g).wrong.map(z => `${at}: ${z}`));
        bad.push(...claims(`${w.why}`).wrong.map(z => `${at}: ${z}`));
        // "V7 → i" and the name agree with the two chords; a stand-in holds two of the first chord's notes, its tritone among them for a dominant
        const to = w.nums.split(' → ')[1]; if (to && /^[iI](?![iIvV])/.test(to) !== (pc(w.to.root) === p)) bad.push(`${at}: ${w.nums}`);
        if (/^(Authentic|Plagal|Minor plagal) cadence/.test(w.head) && (pc(w.to.root) !== p || pc(w.from.root) !== mod(p + (/^A/.test(w.head) ? 7 : 5)))) bad.push(`${at}: ${w.head}`);
        for (const x of standIns(w, ctx, 'advanced')) { const o = chordOf(x.other.name)!.notes.map(pc); if (A.filter(y => o.includes(y)).length < 2) bad.push(`${at}: ${x.other.name} stands in`); } } }
    expect(few(bad)).toBe(''); expect(n).toBeGreaterThan(ALL ? 30000 : 3000);
  });
  it('the page as it is drawn says nothing arithmetic can fault', () => {
    const bad: string[] = [], noop = () => {}, ev = new Proxy({}, { get: () => noop }) as Parameters<typeof renderWay>[5];
    for (const key of KEYS) for (const [x, sx, y, sy] of [[7, '7', 0, key.kind], [2, key.kind ? 'ø7' : 'm7', 7, '7'], [5, key.kind, 0, key.kind], [8, '', 7, ''], [1, '7', 0, key.kind], [0, key.kind, 5, '7'], [4, 'ø7', 9, '7']] as const) for (const lv of ['beginner', 'intermediate', 'advanced'] as const) {
      const p = pc(key.tonic), box = document.createElement('div'), a = nameIn(chordOf(SH[mod(p + x)] + sx)!, key), b = nameIn(chordOf(SH[mod(p + y)] + sy)!, key);
      renderWay(box, a, b, { key, keyName: 'the key', homeName: key.tonic + key.kind, triad: null, row: null }, lv, ev);
      for (const el of box.querySelectorAll('p, li, h2')) for (const w of claims(el.textContent ?? '').wrong) bad.push(`${a.name} → ${b.name} in ${key.tonic}${key.kind} (${lv}): ${w}`); }
    expect(few(bad)).toBe('');
  });
});
