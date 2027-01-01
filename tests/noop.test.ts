// @vitest-environment happy-dom
// A change that is not meant to change any theory changes none (SAY-14, F352). Every part of the app is asked the same 3,000 questions as by the trials with false models
// (tests/mutants/ask.ts), and the theory in each answer, its notes, chords, numerals, degrees and numbers, apart from the wording, must be what it was. Where the theory is
// meant to change, say so, and the change is put on record (audits/theory-changes.json) with what it touched:
//   THEORY="F352: why" npx vitest run tests/noop.test.ts
// To see before and after: bash bin/noop
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { askAll } from './mutants/ask';
// @ts-expect-error plain JavaScript, shared with tools/process/noop.mjs
import { theoryOf } from './mutants/theoryOf.mjs';

const FILE = 'snapshots/theory.txt', LOG = 'audits/theory-changes.json', why = process.env.THEORY;
it('reads the theory in a text and not its wording', () => {
  expect(theoryOf('A dominant 7th: G7 falls to C, V7 to I, the ♭7 to 3.')).toBe('7 G7 C V7 I ♭7 3'); expect(theoryOf('G7 goes to C (V7 to I).')).toBe(theoryOf('From G7 you reach C: V7 to I!'));
  expect(theoryOf('F♯m7♭5/A and Cmaj7')).toBe('F♯m7♭5/A Cmaj7'); expect(theoryOf('G7 falls to C')).not.toBe(theoryOf('G7 falls to Cm'));
});
it('a change that was to leave the theory alone has left it alone, in every part of the app', () => {
  const by = new Map<string, string[]>(); for (const [part, asked, a] of askAll()) { const q = `${part} | ${asked.split(' @')[0]}`; by.set(q, [...(by.get(q) ?? []), theoryOf(a)]); }
  const now = new Map([...by].map(([q, l]) => [q, createHash('sha256').update(l.join('\n')).digest('hex').slice(0, 8)])); expect(now.size).toBeGreaterThan(900);
  const was = new Map(existsSync(FILE) ? readFileSync(FILE, 'utf8').trim().split('\n').map(l => [l.slice(0, -11), l.slice(-8)] as const) : []);
  const moved = [...new Set([...was.keys(), ...now.keys()])].filter(q => was.get(q) !== now.get(q));
  if (why && moved.length) { expect(why, 'name the request and the reason').toMatch(/^F\d+: .{12}/); const parts: Record<string, number> = {}; for (const q of moved) { const p = q.split(' | ')[0]; parts[p] = (parts[p] ?? 0) + 1; }
    writeFileSync(FILE, [...now].map(([q, h]) => `${q} | ${h}`).join('\n') + '\n'); const log = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : []; writeFileSync(LOG, '[\n' + [...log, { why, parts }].map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n'); return; }
  expect(moved.slice(0, 40), `${moved.length} answers say other theory than before. Not meant: the change is not done. Meant: see the head of this file`).toEqual([]);
});
