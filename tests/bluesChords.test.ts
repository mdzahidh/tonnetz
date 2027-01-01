// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { barsSaid, bluesWay, inThree, numeralInBlues, renderBluesChord, renderBluesWay, roleInBlues } from '../src/view/bluesChords';
import { chordOf } from '../src/models/chordText';
import { blues } from '../src/models/blues';

const c = (n: string) => chordOf(n)!, ROOTS = ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭'];
test('any chord in the blues is counted from its root and told only what is sure (F213)', () => {
  expect(barsSaid([1, 2, 3, 4, 7, 8, 11])).toBe('1–4, 7, 8 and 11');
  expect(roleInBlues('A', c('A7'), 'beginner')).toBe('I7 of the 12 bars: bars 1–4, 7, 8 and 11.');
  expect(roleInBlues('A', c('E9'), 'beginner')).toBe('E7, the V7, with one more note on top.');
  expect(roleInBlues('A', c('D'), 'beginner')).toBe('D7, the IV7, without its ♭7.');
  expect(roleInBlues('A', c('B♭7'), 'advanced')).toMatch(/^Tritone substitute for V7/);
  expect(roleInBlues('A', c('F7'), 'intermediate')).toMatch(/^Chromatic approach/);
  // (nothing sure: nothing said; a major 7th on the I is no blues chord with a job)
  for (const n of ['Amaj7', 'Asus4', 'E♭m', 'C7']) expect(roleInBlues('A', c(n), 'advanced')).toBe('');
  expect([numeralInBlues('A', c('F♯7')), numeralInBlues('A', c('Bm7')), numeralInBlues('A', c('C'))]).toEqual(['VI7', 'ii7', '♭III']);
});
test('the way between two chords is the blues’ own: A7 to D7 is I7 to IV7 (F213)', () => {
  for (const r of ROOTS) { const [I, IV, V] = blues(r).chords.map(x => x.name);
    expect([I, IV, V].map(n => inThree(r, c(n)))).toEqual([0, 1, 2]);
    expect(bluesWay(r, c(I), c(IV), 'intermediate').nums).toBe('I7 → IV7');
    expect(bluesWay(r, c(V), c(IV), 'intermediate').head).toBe('The blues retrogression (V → IV)');
    for (const lv of ['beginner', 'intermediate', 'advanced'] as const) for (const [a, b] of [[I, IV], [V, I], [IV, V], [I, 'Dm7'], ['C6', V]]) { const box = document.createElement('div'); renderBluesWay(box, r, c(a), c(b), lv); expect(box.textContent).not.toMatch(/undefined|𝄫|𝄪|null/); renderBluesChord(box, r, c(b), lv); expect(box.textContent).not.toMatch(/undefined|null/); } }
  // (no name in the blues: how the root goes, and no name of the minor key's)
  expect(bluesWay('A', c('D7'), c('E7'), 'intermediate')).toEqual({ nums: 'IV7 → V7', head: 'The root goes up a whole step.', why: '' });
  expect(bluesWay('A', c('A7'), c('D7'), 'beginner').head).toBe('To the IV: the first change');
});

test('Beginner reads no term of a higher level about any chord, and a numeral is never given a capital (V2M7, V2M8)', () => {
  const jargon = new RegExp(`\\b(${(JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words as string[]).join('|')})\\b`, 'i');
  for (const r of ['A', 'E', 'B♭', 'F♯']) for (const n of ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']) for (const q of ['', 'm', '7', 'm7', '°7', 'maj7']) { const x = c(n + q);
    const said = [roleInBlues(r, x, 'beginner'), ...[bluesWay(r, x, c(r + '7'), 'beginner'), bluesWay(r, c(r + '7'), x, 'beginner')].flatMap(w => [w.head, w.why])].join(' '); expect(said, `${n + q} in ${r}`).not.toMatch(jargon);
    for (const lv of ['intermediate', 'advanced'] as const) expect(`${roleInBlues(r, x, lv)} ${bluesWay(r, x, c(r + '7'), lv).head} ${bluesWay(r, x, c({ A: 'E7', E: 'B7', 'B♭': 'F7', 'F♯': 'C♯7' }[r]!), lv).head}`).not.toMatch(/\bIi/); }
});
