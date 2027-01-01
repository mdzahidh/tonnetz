// @vitest-environment happy-dom
// The voices of a move drawn as lines: the numbers on two arrows that part from neighboring notes stand apart (F337: Cmaj7 → A7, B −2 beside C +1).
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { lineDiagram } from '../src/view/lineDiagram';
import { voiceMoves } from '../src/view/transitions';

describe('a move as lines', () => {
  it('no two numbers on the arrows are drawn on top of each other, for any two everyday chords', () => {
    const bad: string[] = [], qs = ['', 'm', '7', 'maj7', 'm7', 'ø7', '°7', 'sus4'];
    for (const q of qs) for (const r of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const p of qs) { const a = chordOf('C' + q)!, b = chordOf(r + p)!; if (a.name === b.name) continue;
      for (const small of [false, true]) { const svg = lineDiagram({ src: a, dst: b, ...voiceMoves(a.notes, b.notes) }, small);
        const ts = [...svg.querySelectorAll('text.fr')].map(t => { const x = Number(t.getAttribute('x')), end = t.getAttribute('text-anchor') === 'end'; return { lo: end ? x - 12 : x, hi: end ? x : x + 12, y: Number(t.getAttribute('y')) }; });
        ts.forEach((u, i) => ts.slice(i + 1).forEach(w => { if (Math.abs(u.y - w.y) < 9 && Math.min(u.hi, w.hi) - Math.max(u.lo, w.lo) > 2) bad.push(`${a.name} → ${b.name}${small ? ' (small)' : ''}`); })); } }
    expect([...new Set(bad)].slice(0, 20), `${bad.length}`).toEqual([]);
  });
});
