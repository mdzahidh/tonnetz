// The models do not change while the app runs (SAY-11): every table they export, and every answer they keep for next time, is frozen through and through; the same
// question gets the same answer whatever was asked between; and no state is kept but answers that hang on the question alone.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as CORE from '../src/core/cd';
import { CHORD_TYPES } from '../src/models/chordTypes';
import { chordOf, stepsOf, SYMBOLS } from '../src/models/chordText';
import { chordScale } from '../src/models/chordScale';
import { functionIn, sourcesOf } from '../src/models/facts';
import { shapeFor, usualGrip } from '../src/models/instrument';
import { nameIn } from '../src/models/naming';
import { MAJOR, SHARPS } from '../src/models/note';
import { MAJOR_TONICS, MINOR_TONICS, type Key } from '../src/models/scales';
import { CADENCES, PROGRESSIONS } from '../src/view/progressions';
import { FORMS } from '../src/view/bluesForms';
import { SONGS } from '../src/view/songs';

const loose = (x: unknown, at: string): string[] => x && typeof x === 'object' ? [...(Object.isFrozen(x) ? [] : [at]), ...Object.entries(x).flatMap(([k, v]) => loose(v, `${at}.${k}`))] : [];
const MODELS = readdirSync('src/models').filter(f => f.endsWith('.ts')), code = (f: string) => readFileSync(`src/models/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
describe('the models do not change while the app runs (SAY-11)', () => {
  it('every table they give out is frozen, to the last note, the map’s own and the lists of progressions too', async () => {
    for (const f of MODELS) for (const [n, x] of Object.entries(await import(`../src/models/${f.replace('.ts', '')}.ts`))) expect(loose(x, `${f} ${n}`).slice(0, 3)).toEqual([]);
    for (const [n, x] of Object.entries(CORE)) expect(loose(x, n).slice(0, 3)).toEqual([]);
    expect(loose(PROGRESSIONS, 'PROGRESSIONS').concat(loose(CADENCES, 'CADENCES'), loose(FORMS, 'FORMS'), loose(SONGS, 'SONGS'))).toEqual([]);
    expect(() => MAJOR.push(12)).toThrow(); expect(() => { SHARPS[0] = 'H'; }).toThrow(); expect(MAJOR).toHaveLength(7);
  });
  it('what they keep is an answer, once worked out: nothing that one caller sets and another reads', () => {
    const kept = MODELS.flatMap(f => [...code(f).matchAll(/^(?:export )?let (.*)$/gm)].flatMap(m => [...m[1].replace(/\{[^}]*\}/g, '').matchAll(/(\w+)(?:: [^=;]+?)? = null/g)].map(x => `${f} ${x[1]}`)));
    expect(kept.sort()).toEqual(['chordText.ts known', 'instrument.ts taughtOnes', 'instrument.ts windows']);
    for (const f of MODELS) { expect(code(f), f).not.toMatch(/^export let/m); expect(code(f), f).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/); }
  });
  it('the same question has the same answer, in any order, and a caller who changes his copy changes nobody else’s', () => {
    const keys: Key[] = [...MAJOR_TONICS.map(tonic => ({ tonic, kind: '' as const })), ...MINOR_TONICS.map(tonic => ({ tonic, kind: 'm' as const }))];
    const names = SHARPS.flatMap(r => [...CHORD_TYPES.map(t => t.sym), ...SYMBOLS].map(s => r + s)), asks = names.map((n, i) => [n, keys[i % 24]] as const);
    const ask = ([n, k]: readonly [string, Key]) => { const c = chordOf(n)!, out = JSON.stringify([c, nameIn(c, k), functionIn(k, c), sourcesOf(k, c), chordScale(c, k), usualGrip(c), shapeFor(c)]); c.notes.reverse(); c.formula.length = 0; c.notes[0] = 'X'; return out; };
    const first = asks.map(ask), back = [...asks].reverse().map(ask).reverse(); expect(back).toEqual(first);
    for (const n of names.slice(0, 40)) { const g = usualGrip(chordOf(n)!); if (g) expect(() => { g[0] = 9; }).toThrow(); }
    expect(stepsOf('maj7')).toEqual([0, 4, 7, 11]);
  });
});
