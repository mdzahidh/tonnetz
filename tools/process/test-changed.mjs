// bin/test --changed [ref]: the code checks a change needs, and no more (see changes.mjs). The type check always
// (it is quick and whole-program); the unit tests that import a changed file, or are themselves changed; the
// locked numbers only when src/core changed, the physics port only when physics.ts did. Then the one-line verdict
// and, for UI work, the ui-check command to run next.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ROOT, readJson, FILES } from './lib.mjs';
import { changedFiles, classify, uiPlan } from './changes.mjs';

const args = process.argv.slice(2), ref = args.find(a => !a.startsWith('--')) ?? 'HEAD';
const files = changedFiles(ref), k = classify(files);
const run = (label, cmd, a) => { console.log(`== ${label}`); return spawnSync(cmd, a, { cwd: ROOT, stdio: 'inherit' }).status === 0; };
console.log(`changed since ${ref}: ${files.length} file(s)${files.length ? ` · pure ${k.pure.length} · wiring ${k.wiring.length} · drawing ${k.drawing.length} · articles ${k.kb.length} · tests ${k.tests.length} · process ${k.process.length}` : ''}`);
if (!files.length) process.exit(0);
const ok = [];
ok.push(run('types', 'npx', ['tsc', '--noEmit']));
const src = [...k.pure, ...k.wiring, ...k.drawing].filter(f => /\.ts$/.test(f));
// (text is not traced by vitest related: an article or a chapter runs the tests that read the book; a style change the
// type scale's: UX.9, after 2026-12-18's deploy met three stale lines the per-change run had not)
const bookTests = readdirSync(`${ROOT}/tests`).filter(n => /^(book|kbBook|truthBook|statements).*\.test\.ts$/.test(n)).map(n => `tests/${n}`);
const tests = [...k.tests.filter(f => /\.test\.ts$/.test(f)), ...(k.kb.length ? ['tests/kb.test.ts', 'tests/textsnap.test.ts', ...bookTests] : []),
  ...(k.drawing.some(f => f.endsWith('.css')) ? ['tests/typeScale.test.ts'] : []), ...(k.process.length || k.tests.length || files.some(f => /^(docs|audits)\//.test(f)) ? ['tests/process.test.ts'] : [])];
if (src.length || tests.length) {
  // (vitest related: every test that imports one of the files, directly or not; the named tests besides)
  ok.push(src.length ? run('unit tests (related)', 'npx', ['vitest', 'related', '--run', ...src, ...tests]) : run('unit tests', 'npx', ['vitest', 'run', ...tests]));
}
if (k.core) ok.push(run('golden (locked numbers)', 'npm', ['run', '-s', 'check']));
if (k.physics) ok.push(run('story (physics port)', 'npm', ['run', '-s', 'check:story']));
const plan = uiPlan(files, readJson(FILES.config));
console.log(`\n${ok.every(Boolean) ? '✓ code checks pass' : '✗ a code check failed'}`);
console.log(plan.scenarios.length ? `UI: bash bin/ui-check --changed${ref === 'HEAD' ? '' : ' ' + ref}   (${plan.scenarios.length} scenarios, ${plan.browsers.join(' and ')})` : 'UI: nothing to walk in a browser for this change');
process.exit(ok.every(Boolean) ? 0 : 1);
