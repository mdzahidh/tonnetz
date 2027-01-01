// The model made wrong on purpose (SAY-13, F344). The trials themselves take minutes (bin/mutants --checks: at night, before a release, after a change to a
// model); here, each time: that every false fact still has something to falsify, and what the trials found to be kept apart is held to the models.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, shared with tools/process/mutants.mjs
import { MUTANTS } from './mutants/mutants.mjs';
import { pcOf } from '../src/models/note';
import { numeralOf } from '../src/models/numerals';
import { keySpelled, tonicName } from '../src/models/scales';
import { ownTriads } from '../src/models/keyChords';
import { homeMap } from '../src/view/homeMap';

const KEPT: { mutant: string; part: string; n: number; why: string }[] = JSON.parse(readFileSync('audits/theory-kept.json', 'utf8'));
describe('the model made wrong on purpose (SAY-13)', () => {
  it('every false fact is still a change to the models as they are', () => {
    const miss = (MUTANTS as { id: string; at: [string, string | RegExp, string][] }[]).flatMap(m => m.at.filter(([f, from]) => f !== 'all' && typeof from === 'string' && !readFileSync(`src/models/${f}`, 'utf8').includes(from)).map(([f, from]) => `${m.id}: “${from}” is not in ${f}`));
    expect(miss, 'bring tests/mutants/mutants.mjs to the models as they are').toEqual([]); expect(new Set(MUTANTS.map((m: { id: string }) => m.id)).size).toBe(MUTANTS.length);
  });
  it('what keeps a sentence or a number of its own says why, and of which false fact', () => {
    for (const k of KEPT) { expect(MUTANTS.some((m: { id: string }) => m.id === k.mutant), k.mutant).toBe(true); expect(k.why.length, k.part).toBeGreaterThan(40); expect(k.n).toBeGreaterThan(0); }
  });
  it('the locked map’s own numerals are the models’, in all 24 keys, and it lights the key’s own chords', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const key = { tonic: tonicName(r, k), kind: k }, lit = homeMap(r, k).triangles.filter(t => t.numeral && !t.faded), own = ownTriads(key).filter(c => c.q !== '°').map(c => `${pcOf(c.root)}${c.q}`);
      for (const t of lit) expect(t.numeral, `${t.chord} in ${key.tonic}${k}`).toBe(numeralOf(key, keySpelled(r, k).find(n => pcOf(n) === t.row.root)!, t.row.kind));
      for (const c of own) expect(lit.map(t => `${t.row.root}${t.row.kind}`), `${key.tonic}${k}`).toContain(c);
    }
  });
});
