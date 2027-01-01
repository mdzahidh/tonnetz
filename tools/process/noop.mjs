#!/usr/bin/env node
// Before and after (SAY-14, F352): the app as it was at a commit and as it is now, asked the same questions, and every answer whose theory differs, side by side. Words alone
// that changed are counted and not held against it: the text snapshots show them.
//   bin/noop [commit]     against the last commit, or any other
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';
import { theoryOf } from '../../tests/mutants/theoryOf.mjs';

const ref = process.argv[2] ?? 'HEAD', sha = execFileSync('git', ['rev-parse', '--short', `${ref}^{commit}`], { cwd: ROOT, encoding: 'utf8' }).trim(), dir = join(process.env.TMPDIR ?? tmpdir(), `noop-${sha}`);
if (!existsSync(join(dir, 'src'))) { mkdirSync(dir, { recursive: true }); const tar = spawnSync('git', ['archive', sha], { cwd: ROOT, maxBuffer: 1 << 30 }); execFileSync('tar', ['-x', '-C', dir], { input: tar.stdout, maxBuffer: 1 << 30 }); symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules')); }
for (const f of ['tests/mutants', 'tests/modelAnswers.ts']) cpSync(join(ROOT, f), join(dir, f), { recursive: true });      // (today's questions, put to both)
const ask = (cwd, OUT) => { const r = spawnSync('npx', ['vitest', 'run', '--config', 'tests/mutants/vitest.config.ts'], { cwd, env: { ...process.env, OUT, MUTANT: '', MUTANT_TESTS: '' }, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status) { console.error(`${cwd}: ${(r.stdout + r.stderr).slice(-1500)}`); process.exit(2); } return JSON.parse(readFileSync(OUT, 'utf8')); };
const was = ask(dir, join(dir, 'out.json')), now = ask(ROOT, join(dir, 'now.json')), old = new Map(), parts = {};
const key = (seen => ([p, q]) => { const k = `${p} | ${q}`, n = (seen[k] = (seen[k] ?? 0) + 1); return `${k} | ${n}`; }); const k0 = key({}), k1 = key({});
for (const x of was.out) old.set(k0(x), x[2]); const more = was.answers.filter(l => !now.answers.includes(l)), moved = [];
for (const x of now.out) { const k = k1(x), a = old.get(k), b = x[2], p = parts[x[0]] ??= { asked: 0, words: 0, theory: 0 }; p.asked++; old.delete(k); if (a === b) continue; if (a !== undefined && theoryOf(a) === theoryOf(b)) p.words++; else { p.theory++; moved.push([k, a ?? '(not asked)', b]); } }
console.log(`The app at ${sha} and as it is now\n\nThe models: ${more.length ? `${more.length} of ${was.answers.length} answers differ` : `all ${was.answers.length} answers the same`}`); more.slice(0, 8).forEach(l => console.log(`  was: ${l.slice(0, 200)}`));
for (const [n, p] of Object.entries(parts)) console.log(`  ${p.theory ? '✗' : '✓'} ${n}: ${p.asked} asked, ${p.theory ? `${p.theory} say other theory` : 'the same theory'}${p.words ? `, ${p.words} in other words` : ''}`);
for (const [k, a, b] of moved.slice(0, 12)) { const A = theoryOf(a).split(' '), B = theoryOf(b).split(' '), i = A.findIndex((x, j) => x !== B[j]), at = Math.max(0, i - 4); console.log(`\n${k}\n  was … ${A.slice(at, at + 14).join(' ')}\n  now … ${B.slice(at, at + 14).join(' ')}`); }
if (moved.length > 12) console.log(`\n… and ${moved.length - 12} more`);
process.exit(more.length || moved.length || old.size ? 1 : 0);
