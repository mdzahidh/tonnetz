// The app built with one fact of its models made wrong (MUTANT=<id>; none: as it is). For tests/mutants only: nothing the app ships goes through here.
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import base from '../../vite.config';
import { MUTANTS } from './mutants.mjs';

const m = MUTANTS.find(x => x.id === process.env.MUTANT);
if (process.env.MUTANT && !m) throw new Error(`no mutant ${process.env.MUTANT}`);
const wrong = { name: 'wrong-on-purpose', enforce: 'pre' as const, load(id: string) {
  const f = /\/src\/models\/(\w+\.ts)$/.exec(id)?.[1]; if (!m || !f) return null;
  let code = readFileSync(id, 'utf8'); const was = code;
  for (const [file, from, to] of m.at as [string, string | RegExp, string][]) if (file === f || file === 'all') {
    if (typeof from === 'string' && !code.includes(from)) { if ((m as { any?: true }).any) continue; throw new Error(`${m.id}: “${from}” is not in ${f}: bring tests/mutants/mutants.mjs to the models as they are`); }
    code = code.replace(from as string, to);
  }
  return code === was ? null : code;
} };
export default defineConfig({ ...base, root: process.cwd(), plugins: [wrong, ...(base as { plugins: [] }).plugins], // (no store of transformed files between runs: it does not know which fact was made wrong, and hands one run's models to the next)
  test: { fsModuleCache: false, testTimeout: 240000, include: process.env.MUTANT_TESTS ? process.env.MUTANT_TESTS.split(',') : ['tests/mutants/probe.ts'] } });
