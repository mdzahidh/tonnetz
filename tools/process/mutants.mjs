#!/usr/bin/env node
// The model made wrong on purpose (SAY-13, F344): for each false fact of tests/mutants/mutants.mjs the app is built with it, and every part is asked what it was asked with the
// true one. It must follow; one that goes on saying the old thing keeps a copy, an answer, or a sentence written by hand. Those on record (audits/theory-kept.json, with how many answers: one more is a new fault) say
// why, and how they are brought up to date. And our own checks, run on the false model, must notice it.
//   bin/mutants [id …]    the parts;   --checks: the checks too (longer)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';
import { note } from './passed.mjs';
import { MUTANTS } from '../../tests/mutants/mutants.mjs';

const DIR = join(ROOT, '.goal-health', 'mutants'), args = process.argv.slice(2), ids = args.filter(a => !a.startsWith('--')), CHECKS = 'tests/models.test.ts,tests/bluesTruth.test.ts,tests/truthBook.test.ts,tests/statements.test.ts,tests/theoryCopies.test.ts,tests/voicings.test.ts,tests/theory.test.ts,tests/transitions.test.ts,tests/keyPanel.test.ts,tests/bookFigures.test.ts,tests/truthFacts.test.ts,tests/truth.test.ts,tests/panels.test.ts,tests/textsnap.test.ts,tests/noop.test.ts';
mkdirSync(DIR, { recursive: true });
const vitest = env => new Promise(done => { const p = spawn('npx', ['vitest', 'run', '--config', 'tests/mutants/vitest.config.ts'], { cwd: ROOT, env: { ...process.env, ...env } }); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', code => done({ ok: code === 0, s })); });
const inTurn = async (xs, n, f) => { const todo = [...xs]; await Promise.all(Array.from({ length: n }, async () => { while (todo.length) await f(todo.shift()); })); };
const ask = async id => { const OUT = join(DIR, `${id ?? 'true'}.json`), r = await vitest({ OUT, ...(id ? { MUTANT: id } : {}) }); if (!r.ok) throw new Error(`${id ?? 'the true model'}: ${r.s.slice(-1500)}`); return JSON.parse(readFileSync(OUT, 'utf8')); };

/** each part under one false fact: what it said of the old thing, what it still says, what should have changed and did not */
export function judge(m, was, is) {
  const parts = {}; const g = m.old && new RegExp(m.old.source, [...new Set(m.old.flags + 'g')].join(''));
  was.out.forEach(([part, asked, a], i) => {
    const [q, lv] = asked.split(' @'), b = is.out[i][2], p = parts[part] ??= { said: 0, still: [], due: 0, same: [], some: [], by: {}, changed: 0, stopped: [] }; if (a !== b) p.changed++; if (!m.stops && b.startsWith('STOPPED') && !a.startsWith('STOPPED')) p.stopped.push(`${q}: ${b.slice(0, 160)}`);
    if (g) { p.said += (a.match(g) ?? []).length; for (const x of b.matchAll(g)) p.still.push(`${q}: …${b.slice(Math.max(0, x.index - 70), x.index + x[0].length + 50).replace(/\n/g, ' | ')}…`); }
    if (m.of?.(q) && (!m.only || m.only.includes(part))) { p.due++; (p.by[q] ??= []).push(a !== b ? null : `${q}${lv ? `, ${lv}` : ''}: ${a.slice(0, 120).replace(/\n/g, ' | ')}`); }
  });
  // (a question no level answers otherwise is a fault; one that some levels do and others do not is for a reader: the others may not speak of the fact at all)
  for (const p of Object.values(parts)) for (const l of Object.values(p.by)) { const s = l.filter(Boolean); (s.length === l.length ? p.same : p.some).push(...s); }
  return parts;
}
const KEPT = join(ROOT, 'audits', 'theory-kept.json');
if (import.meta.url.endsWith(process.argv[1]?.split('/').pop() ?? '-')) {
  const some = MUTANTS.filter(m => !ids.length || ids.includes(m.id)), was = await ask(null), kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : [], all = {}; let bad = 0;
  await inTurn(some, 4, async m => { const is = await ask(m.id); if (JSON.stringify(is.answers) === JSON.stringify(was.answers) && JSON.stringify(is.out) === JSON.stringify(was.out)) throw new Error(`${m.id}: nothing in the app changed: the false fact never reached it, and this run proves nothing`); all[m.id] = { m, parts: judge(m, was, is) }; });
  const used = new Set();
  for (const { id } of some) { const { m, parts } = all[id], follow = Object.entries(parts).filter(([, p]) => (p.said && !p.still.length || p.due && !p.same.length) && !p.still.length && !p.same.length && !p.stopped.length).map(([n]) => n);
    console.log(`\n${id}: ${m.says}\n  follow (${follow.length}): ${follow.join(', ') || 'none'}`);
    if (!follow.length) { bad++; console.log('  ✗ no part says this at all: the false fact tests nothing'); }
    for (const [n, p] of Object.entries(parts)) for (const [what, xs] of [['still says the old thing', p.still], ['did not change', p.same], ['stopped', p.stopped]]) if (xs.length) {
      const e = kept.find(k => k.mutant === id && k.part === n && k.n === xs.length); if (e) used.add(e); else bad++;
      console.log(`  ${e ? '· kept' : '✗'} ${n} ${what} (${xs.length} of ${what === 'did not change' ? p.due : p.said}): ${e ? e.why : [...new Set(xs)].slice(0, 3).join('\n      ')}`); } }
  for (const { id } of some) for (const [n, p] of Object.entries(all[id].parts)) if (p.some.length) console.log(`to read · ${id}, ${n}: unchanged at some levels: ${p.some.map(x => x.split(': ')[0]).join('; ')}`);
  for (const k of ids.length ? [] : kept.filter(x => !used.has(x))) { bad++; console.log(`✗ audits/theory-kept.json names what no longer keeps anything: ${k.mutant}, ${k.part}`); }
  if (args.includes('--checks')) { console.log('\nDo our checks notice?');
    await inTurn(some, 2, async m => { const r = await vitest({ MUTANT: m.id, MUTANT_TESTS: CHECKS }), by = [...new Set([...r.s.matchAll(/FAIL\s+tests\/(\w+)\.test\.ts/g)].map(x => x[1]))]; if (!by.length) bad++; console.log(`  ${by.length ? '✓' : '✗'} ${m.says}: ${by.length ? `caught by ${by.join(', ')}` : 'NOTHING NOTICED'}`); }); }
  writeFileSync(join(DIR, 'result.json'), JSON.stringify({ bad, at: new Date().toISOString() })); console.log(`\n${bad ? `✗ ${bad} to judge` : '✓ every part follows the models, or says why not'}`); if (!bad && !ids.length && args.includes('--checks')) note('mutants'); process.exit(bad ? 1 : 0);
}
