// The process map (docs/GOALS.md §6): goals → capabilities → features → requirements → tests, and the register
// of review findings. A problem in the map (a requirement in no feature, a link to a test that does not exist,
// a finding that names no requirement) fails here, so the docs cannot drift from the tests.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript modules, shared with bin/audit and bin/goal-health
import { loadMap, loadPlan, mapProblems, planProblems } from '../tools/process/lib.mjs';
// @ts-expect-error
import { CHECK_IDS } from '../tools/process/audit.mjs';
// @ts-expect-error
import { SCENARIOS } from '../tools/process/uicheck/scenarios.mjs';

// The role (a professional musician, guitarist and teacher who weighs every request) is the foundation of the
// project's correctness. Every model must meet it first, whichever file its tool loads.
describe('the role every model inherits', () => {
  const section = (file: string) => { const s = readFileSync(file, 'utf8'), i = s.indexOf('## Your role'); return s.slice(i, s.indexOf('\n## ', i + 1)).trim(); };
  it('is the same text in CLAUDE.md and AGENTS.md', () => {
    expect(section('CLAUDE.md')).toContain('highly professional, creative musician');
    expect(section('AGENTS.md')).toBe(section('CLAUDE.md'));
  });
  it('comes before anything else in AGENTS.md', () => {
    const s = readFileSync('AGENTS.md', 'utf8');
    expect(s.indexOf('## Your role')).toBeLessThan(s.indexOf('## What this is'));
  });
  it('sends an agent only to files, commands and requirements that exist (F345)', () => {
    const s = readFileSync('AGENTS.md', 'utf8'), missing: string[] = [], is = (p: string) => existsSync(p) || missing.push(p);
    for (const m of s.matchAll(/\]\(([^)#]+)\)/g)) is(m[1]);
    for (const m of s.matchAll(/`((?:src|docs|tests|tools|audits|snapshots|golden|reference)\/[\w./-]*)`/g)) if (!/zz-/.test(m[1])) is(m[1]);
    for (const m of s.matchAll(/\bbin\/([a-z-]+)/g)) is(`bin/${m[1]}`);
    const req = readFileSync('docs/REQUIREMENTS.md', 'utf8'), arch = readFileSync('docs/ARCH.md', 'utf8');
    for (const m of s.matchAll(/\((SAY-\d+)\)/g)) if (!req.includes(`| ${m[1]} |`)) missing.push(m[1]);
    for (const m of s.matchAll(/ARCH (D\d+)/g)) if (!arch.includes(`### ${m[1]}.`)) missing.push(m[1]);
    for (const m of s.matchAll(/CLAUDE\.md(?:'s|,)\s+\*([^*]+)\*/g)) if (!readFileSync('CLAUDE.md', 'utf8').includes(m[1].replace(/\s+/g, ' '))) missing.push(m[1]);
    expect(missing).toEqual([]);
  });
  it('opens every prompt the nightly run gives a model', () => {
    for (const f of readdirSync('tools/process/nightly_prompts')) expect(readFileSync(`tools/process/nightly_prompts/${f}`, 'utf8').startsWith('Your role, before anything else'), f).toBe(true);
  });
  it('every night prompt starts its judgments from the musician’s brief; the feedback step reads it first', () => {
    // (every night step can weigh theory, playing or teaching: each starts from the brief and its settled decisions)
    for (const f of readdirSync('tools/process/nightly_prompts')) expect(readFileSync(`tools/process/nightly_prompts/${f}`, 'utf8'), f).toContain('docs/MUSICIAN_BRIEF.md');
    expect(readFileSync('tools/process/nightly_prompts/inbox.md', 'utf8')).toMatch(/Read docs\/MUSICIAN_BRIEF\.md first/);
  });
});

describe('the map from goals to tests', () => {
  const map = loadMap();
  it('has no problem', () => expect(mapProblems(map, SCENARIOS.map((s: { name: string }) => s.name), CHECK_IDS)).toEqual([]));
  it('every goal has requirements, and every capability a name', () => {
    expect(map.goals.length).toBeGreaterThanOrEqual(9);
    for (const r of map.reqs) expect(map.caps[r.cap], r.id).toBeTruthy();
  });
  it('the release plan covers every finding the release must close (docs/TASKS.md)', () => expect(planProblems(map, loadPlan())).toEqual([]));
  it('a task moved out of the release names Zahid\'s word for it', () => {
    const t = (status: string) => ({ id: 'RR9.1', milestone: 'RR9', findings: [], title: 't', tier: 'any', waits: [], status, done: false, shelved: false, moved: /^moved/.test(status) });
    expect(planProblems(map, { tasks: [t('moved: later')], decisions: {} }).join()).toMatch(/without naming/);
    expect(planProblems(map, { tasks: [t('moved: by his word (F21)')], decisions: {} }).filter((x: string) => x.includes('RR9.1'))).toEqual([]);
  });
  it('every ui-check scenario says in plain words what a user does and sees', () => {
    for (const s of SCENARIOS) expect(s.does.length, s.name).toBeGreaterThan(30);
  });
  it('no song file of another program is in the repository', () => {
    expect(execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(f => /\.(gp|gp[345x]|musicxml|mxl)$/i.test(f))).toEqual([]);
  });
  it('a High finding closed since 2027 says its cause, one that audits/causes.md names (F316)', () => {
    const causes = [...readFileSync('audits/causes.md', 'utf8').matchAll(/^\| \*\*(.+?)\*\*/gm)].map(m => m[1]); expect(causes.length).toBeGreaterThan(4);
    for (const l of readFileSync('audits/FINDINGS.md', 'utf8').split('\n')) { const day = /\| High \|.*fixed (20\d\d-\d\d-\d\d)/.exec(l)?.[1]; if (day && day >= '2027') expect(causes, l.slice(0, 80)).toContain(/Cause: ([^.;|]+?)\s*[.;|]/.exec(l)?.[1]); }
  });
});

describe('a deploy runs only the checks that have not passed on its code (tools/process/passed.mjs)', () => {
  const src = (p: string) => readFileSync(p, 'utf8');
  it('every pass a deploy asks for is one that bin/test, bin/ui-check or bin/audit notes', () => {
    const deploy = src('bin/deploy'), noted = [src('bin/test'), src('tools/process/uicheck/run.mjs'), src('tools/process/audit.mjs')].join('\n');
    expect(noted).toMatch(/passed\.mjs note test/);
    expect(noted).toMatch(/note\(`ui:\$\{target\}:\$\{smokeOnly \? 'smoke' : full \? 'full' : 'sample'\}`\)/);
    expect(noted).toMatch(/note\('audit'\)/);
    for (const k of ['done_on test', 'done_on audit', 'done_on "ui:$b:full"']) expect(deploy).toContain(k);
  });
  it('a pass is noted only on committed code, never on uncommitted changes', () => {
    expect(src('tools/process/passed.mjs')).toMatch(/git\('status', '--porcelain'\) \? null/);
    expect(src('.gitignore')).toMatch(/^\.passed\.json$/m);
  });
});
