// bin/nightly: the night's work, run by code, with an AI model only where code cannot do the job
// (CLAUDE.md, *Modes of development*).
//
//   bin/nightly               what launchd runs (03:30): skipped outside 00:00–06:00
//   bin/nightly --now         run now, whatever the time
//   bin/nightly --dry         say what would run, and run nothing
//   bin/nightly --force       run even if nothing changed since the last night
//   bin/nightly --no-ai       the code steps only: the audit, the tests, ui-check, the dashboard, the report
//   bin/nightly --install     install the launchd job (~/Library/LaunchAgents); --uninstall removes it
//
// Order (each step only when it has something to do):
//   0. Preflight (code): on mains power, not on main, a clean tree, not already run tonight. Nothing changed
//      since the last nightly tag (no commit, nothing in the inbox or the night queue) → stop, no tokens.
//   1. Inbox (Opus: the assessment is a musician's judgment): bullets in docs/FEEDBACK_INBOX.md logged as F-items, each with a musician's assessment.
//      Logged only: an item is built when it is in the night queue.
//   2. Dev (Sonnet; Opus once for a task Sonnet could not finish): each task in docs/NIGHT_QUEUE.md, in order.
//   3. CI (code): bin/audit, bin/test, bin/ui-check --full in WebKit and in Chromium, bin/goal-health. A
//      failure is rerun once: passing then, it is reported as flaky.
//   4. Fix (Sonnet, then Opus once): the failures that stayed failed. Findings already in the register are
//      not the night's to fix: they wait for the queue.
//   5. Docs (Sonnet): only when code changed since the last nightly tag.
//   6. Report (code): the top of docs/NIGHTLY_LOG.md, reports/nightly-<date>.html and reports/index.html.
//   7. Tag nightly-<date> (local, never pushed). Nothing is pushed or deployed.
//
// Every AI step runs `claude -p` in this checkout on the Claude subscription. Use is measured as its
// API-price equivalent: a cap per step and one for the night; a step that would pass the night's cap is
// shelved, and a usage-limit error stops every later AI step.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { FILES, OUT, ROOT, git, loadPlan, now, read, readJson, write } from './lib.mjs';

const LABEL = 'com.tonnetz.nightly', AT = [3, 30], WINDOW = [0, 6];
const NIGHT_CAP_USD = 25;
const CAP = { inbox: 3, dev: 6, 'dev-opus': 10, fix: 5, 'fix-opus': 8, docs: 4 };
const MODEL = { inbox: 'opus', dev: 'sonnet', 'dev-opus': 'opus', fix: 'sonnet', 'fix-opus': 'opus', docs: 'sonnet' };
// what an AI step may do without asking: read and edit this checkout, run the project's own checks, commit
const ALLOWED = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Bash(bin/test:*)', 'Bash(bin/audit:*)', 'Bash(bin/goal-health:*)', 'Bash(bin/ui-check:*)',
  'Bash(npx tsc --noEmit)', 'Bash(npx vitest run:*)', 'Bash(npm run check)', 'Bash(npm run -s check)', 'Bash(npm run check:story)', 'Bash(npm run export-golden)',
  'Bash(git status:*)', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(git show:*)', 'Bash(git add:*)', 'Bash(git commit:*)', 'Bash(git mv:*)', 'Bash(ls:*)', 'Bash(grep:*)'];
const BREAKS = ['locked', 'golden', 'story', 'types', 'tests', 'kb', 'offline'];   // audit checks whose findings the night may fix
const DOCS = /(\.md$|^reports\/|^\.nightly\/|^audits\/)/;

const args = new Set(process.argv.slice(2)), today = now().slice(0, 10);
const STATE = '.nightly/state.json', state = readJson(STATE, {});
const sh = (cmd, a, opts = {}) => { const t = Date.now(), r = spawnSync(cmd, a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, ...opts });
  return { ok: r.status === 0, out: ((r.stdout || '') + (r.stderr || '')).trim(), secs: Math.round((Date.now() - t) / 1000) }; };
const lastLine = s => s.split('\n').filter(l => l.trim()).pop() || '';
// the inbox is private (untracked): absent in a fresh clone, it reads as empty
const readOr = file => { try { return read(file); } catch { return ''; } };
const bullets = file => readOr(file).split('\n').filter(l => /^- \S/.test(l)).map(l => l.slice(2).trim());
const lastTag = () => git('describe', '--tags', '--match', 'nightly-*', '--abbrev=0');

// ------------------------------------------------------------------------------------------- launchd
if (args.has('--install') || args.has('--uninstall')) {
  const dst = join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`), uid = process.getuid();
  spawnSync('launchctl', ['bootout', `gui/${uid}`, dst]);
  if (args.has('--uninstall')) { rmSync(dst, { force: true }); console.log(`removed ${dst}`); process.exit(0); }
  const path = [join(homedir(), '.local/bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':');
  mkdirSync(join(ROOT, '.nightly'), { recursive: true });
  writeFileSync(dst, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>${ROOT}/bin/nightly</string></array>
  <key>WorkingDirectory</key><string>${ROOT}</string>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>${AT[0]}</integer><key>Minute</key><integer>${AT[1]}</integer></dict>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>${path}</string></dict>
  <key>StandardOutPath</key><string>${ROOT}/.nightly/launchd.log</string>
  <key>StandardErrorPath</key><string>${ROOT}/.nightly/launchd.log</string>
  <key>LowPriorityIO</key><true/><key>Nice</key><integer>5</integer>
</dict></plist>
`);
  const r = spawnSync('launchctl', ['bootstrap', `gui/${uid}`, dst], { encoding: 'utf8' });
  console.log(r.status === 0 ? `installed ${dst} (every night at ${String(AT[0]).padStart(2, '0')}:${String(AT[1]).padStart(2, '0')})` : `launchctl: ${r.stderr}`);
  process.exit(r.status ?? 1);
}
if (args.has('--help')) { console.log(read('tools/process/nightly.mjs').split('\n').slice(0, 27).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }

// ------------------------------------------------------------------------------------------- preflight
const dry = args.has('--dry'), noAi = args.has('--no-ai'), branch = git('rev-parse', '--abbrev-ref', 'HEAD'), dirty = !!git('status', '--porcelain');
const stopWith = why => { console.log(`nightly: not run: ${why}`); process.exit(0); };
const hour = new Date().getHours();
if (!args.has('--now') && !dry && (hour < WINDOW[0] || hour >= WINDOW[1])) stopWith(`it is outside ${WINDOW[0]}:00–${WINDOW[1]}:00 (use --now)`);
if (!args.has('--now') && !dry && state.last === today) stopWith('already run tonight');
if (!args.has('--now') && !dry && !sh('pmset', ['-g', 'batt']).out.includes('AC Power')) stopWith('on battery');
if (branch === 'main') stopWith('this checkout is on main; the night works on the working branch only');
const tag = lastTag(), since = tag ? `${tag}..HEAD` : '-30';
const commits = git('log', '--oneline', since).split('\n').filter(Boolean);
const changed = tag ? git('diff', '--name-only', tag, 'HEAD').split('\n').filter(Boolean) : ['(no nightly tag yet)'];
const codeChanged = changed.some(f => !DOCS.test(f));
const inbox = bullets(FILES.inbox), queue = bullets(FILES.queue);
if (tag && !commits.length && !inbox.length && !queue.length && !dirty && !args.has('--force')) stopWith(`nothing changed since ${tag} (use --force)`);
const ai = !noAi && !dirty;
// A queue bullet that names a task of the release plan (docs/TASKS.md, "RR2.3") follows that task's tier: a
// `theory` task goes straight to Opus, a task for Zahid or one waiting on his decision is not started at night.
const release = loadPlan();
function route(q) {
  const t = release?.tasks.find(t => new RegExp(`\\b${t.id.replace('.', '\\.')}\\b`).test(q));
  if (!t) return { step: 'dev' };
  if (/zahid/i.test(t.tier)) return { skip: `${t.id} is a task to do with Zahid, not at night` };
  const open = t.waits.filter(d => !release.decisions[d]?.agreed);
  if (open.length) return { skip: `${t.id} waits on decision ${open.join(', ')} (docs/TASKS.md)` };
  return { step: /theory/i.test(t.tier) ? 'dev-opus' : 'dev' };
}
const plan = [
  inbox.length && (ai ? `inbox: log ${inbox.length} feedback item(s), each weighed as the musician (Opus)` : `inbox: ${inbox.length} item(s) wait (no AI step tonight)`),
  ...queue.map(q => { const r = route(q); return r.skip ? `dev: not tonight: ${r.skip}` : ai ? `dev: ${q.slice(0, 90)} (${r.step === 'dev' ? 'Sonnet' : 'Opus'})` : `dev: waits (no AI step tonight): ${q.slice(0, 70)}`; }),
  'ci: bin/audit · bin/test · bin/mutants · bin/ui-check --full (webkit, chromium) · bin/goal-health',
  ai ? 'fix: what stays failed (Sonnet, then Opus once)' : null,
  ai && codeChanged ? 'docs: review the docs against the changes (Sonnet)' : null,
  'report: docs/NIGHTLY_LOG.md, reports/', dirty ? 'tag: none (uncommitted changes)' : `tag: nightly-${today}`,
].filter(Boolean);
if (!noAi && dirty) console.log('nightly: uncommitted changes, so no AI step runs tonight (they commit); the code steps run.');
if (dry) { console.log(`nightly --dry · ${branch} · since ${tag || 'the start'}: ${commits.length} commit(s)\n` + plan.map(p => '  ' + p).join('\n')); process.exit(0); }

// ------------------------------------------------------------------------------------------- steps
const steps = [], shelved = [], flaky = [], proposals = []; let spent = 0, limited = false;
function claude(step, label, prompt) {
  if (limited) { shelved.push(`${label}: a usage limit stopped the AI steps tonight`); return null; }
  if (spent + CAP[step] > NIGHT_CAP_USD) { shelved.push(`${label}: would pass tonight's cap ($${NIGHT_CAP_USD}; $${spent.toFixed(2)} spent)`); return null; }
  const t = Date.now(), p = spawnSync('claude', ['-p', '--model', MODEL[step], '--output-format', 'json', '--max-budget-usd', String(CAP[step]),
    '--no-session-persistence', '--permission-mode', 'acceptEdits', '--allowedTools', ...ALLOWED], { cwd: ROOT, input: prompt, encoding: 'utf8', timeout: 3 * 3600e3, maxBuffer: 1 << 26 });
  let r; try { r = JSON.parse(lastLine(p.stdout || '')); } catch { r = { is_error: true, result: ((p.stdout || '') + (p.stderr || '')).slice(-2000) }; }
  const cost = Number(r.total_cost_usd || 0), text = String(r.result || ''); spent += cost;
  if (r.is_error && /usage limit|rate limit|limit reached/i.test(text)) limited = true;
  const status = r.subtype === 'error_max_budget_usd' ? 'stopped at its cap' : r.is_error ? 'error' : 'done';
  write(`.nightly/${today}/${label.replace(/\W+/g, '-')}.json`, JSON.stringify(r, null, 1));
  steps.push({ name: label, kind: 'ai', model: MODEL[step], status, secs: Math.round((Date.now() - t) / 1000), cost, note: lastLine(text).slice(0, 200) });
  return status === 'done' ? text : null;
}
const prompt = (name, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), read(`tools/process/nightly_prompts/${name}.md`));
function ci(name, cmd, a) {
  let r = sh(cmd, a), again = false;
  if (!r.ok) { const r2 = sh(cmd, a); again = true; if (r2.ok) flaky.push(name); r = { ...r2, secs: r.secs + r2.secs }; }
  steps.push({ name, kind: 'ci', status: r.ok ? (again ? 'passed on a rerun' : 'passed') : 'failed', secs: r.secs, note: lastLine(r.out).slice(0, 220) });
  return r;
}

if (ai && inbox.length) claude('inbox', 'inbox', prompt('inbox', {}));
if (ai) for (const task of queue) {
  const label = `dev: ${task.slice(0, 60)}`, r = route(task);
  if (r.skip) { shelved.push(`${task.slice(0, 80)}: ${r.skip}`); continue; }
  let out = claude(r.step, label + (r.step === 'dev' ? '' : ' (Opus)'), prompt('dev', { task }));
  if (r.step === 'dev' && !/^DONE\b/m.test(out || '') && bullets(FILES.queue).includes(task)) out = claude('dev-opus', label + ' (Opus)', prompt('dev', { task }));
  if (!/^DONE\b/m.test(out || '')) shelved.push(`${task.slice(0, 80)}: ${lastLine(out || 'not finished').slice(0, 160)}`);
}

const before = readJson(OUT.health);
function runCi() {
  const fails = [];
  ci('audit', 'bash', ['bin/audit']);
  process.env.TRUTH = 'full';      // (the truth sweep whole: every mode on every root, every inversion, at three levels)
  if (!ci('test', 'bash', ['bin/test']).ok) fails.push('bin/test fails (type check, unit tests, golden or story check): run it for the detail');
  if (!ci('mutants', 'bash', ['bin/mutants', '--checks']).ok) fails.push('bin/mutants: a part of the app does not follow the models made wrong on purpose, or no check notices one (SAY-13): run it for the detail');
  for (const t of ['webkit', 'chromium']) ci(`ui-${t}`, 'bash', ['bin/ui-check', '--full', `--${t}`]);
  const ui = readJson(OUT.ui, { targets: {} }), au = readJson(OUT.audit, { findings: [] });
  for (const [t, r] of Object.entries(ui.targets)) for (const [n, s] of Object.entries(r.scenarios)) if (!s.ok && !s.known) fails.push(`ui-check ${n} in ${t}: ${s.detail.slice(0, 200)}`);
  // breakage only: what a review finding already covers (text the app should not show, a requirement with no test) waits for the queue
  for (const f of au.findings) if (f.sev !== 'Low' && (BREAKS.includes(f.check) || f.what.startsWith('Process map:'))) fails.push(`audit [${f.check}] ${f.what.slice(0, 200)}`);
  ci('goal-health', 'bash', ['bin/goal-health', '--last']);
  return fails;
}
let fails = runCi();
if (ai && fails.length) {
  const list = fails.map(f => '- ' + f).join('\n');
  if (!claude('fix', 'fix', prompt('fix', { failures: list }))) shelved.push('fix: the first pass did not finish');
  fails = runCi().filter(f => fails.includes(f));
  if (fails.length && claude('fix-opus', 'fix (Opus)', prompt('fix', { failures: fails.map(f => '- ' + f).join('\n') }))) fails = runCi().filter(f => fails.includes(f));
}
if (ai && codeChanged) { const out = claude('docs', 'docs', prompt('docs', { log: commits.join('\n') || '(none)' })); const m = (out || '').match(/Proposed:\s*([\s\S]*)$/); if (m && !/^none/i.test(m[1].trim())) proposals.push(m[1].trim()); sh('bash', ['bin/goal-health', '--last']); }

// ------------------------------------------------------------------------------------------- report
const after = readJson(OUT.health, { goals: [] }), au = readJson(OUT.audit, { findings: [] }), n = s => au.findings.filter(f => f.sev === s).length;
const scores = after.goals.map(g => { const b = before?.goals?.find(x => x.id === g.id)?.score; return `${g.id} ${g.score ?? '–'}%${b != null && g.score != null && b !== g.score ? ` (${g.score > b ? '+' : ''}${g.score - b})` : ''}`; }).join(' · ');
const made = tag ? git('log', '--oneline', `${git('rev-parse', 'HEAD')}`, `^${tag}`, '--grep=^Nightly:').split('\n').filter(Boolean) : [];
const md = [`## ${today} · ${noAi ? 'nightly run (code steps only)' : 'automatic nightly run'}`, '',
  `**On:** \`${branch}\` at ${git('rev-parse', '--short', 'HEAD')}${dirty ? ' with uncommitted changes' : ''}, ${commits.length} commit(s) since ${tag || 'the start'}. **AI use:** $${spent.toFixed(2)} of $${NIGHT_CAP_USD} as API-price equivalent (subscription: a measure, not a bill). Full report: \`reports/nightly-${today}.html\`.`, '',
  ...steps.map(s => `- ${s.name}: ${s.status} · ${s.secs}s${s.kind === 'ai' ? ` · ${s.model} · $${s.cost.toFixed(2)}` : ''}${s.note ? ` · ${s.note}` : ''}`), '',
  `**Audit:** ${n('High')} High · ${n('Medium')} Medium · ${n('Low')} Low.`,
  `**Scores:** ${scores || 'none'}`,
  fails.length ? `\n**Still failing (${fails.length}):**\n${fails.map(f => '- ' + f).join('\n')}` : '',
  flaky.length ? `\n**Flaky (passed on a rerun):** ${flaky.join(', ')}` : '',
  made.length ? `\n**Commits made tonight:**\n${made.map(c => '- ' + c).join('\n')}` : '',
  shelved.length ? `\n**Shelved, each waiting on you:**\n${shelved.map(s => '- ' + s).join('\n')}` : '',
  proposals.length ? `\n**Proposed for the goals or requirements (yours to accept):**\n${proposals.join('\n')}` : '',
  (ai ? [] : inbox).length ? `\n**Waiting in the inbox:** ${inbox.length} item(s), not logged tonight.` : '', ''].filter(l => l !== '').join('\n').replace(/\n(?=\*\*|- |## )/g, '\n');
const log = read(FILES.nightly), cut = log.indexOf('\n## ');
write(FILES.nightly, (cut < 0 ? log.trimEnd() + '\n' : log.slice(0, cut)) + '\n' + md + '\n' + (cut < 0 ? '' : log.slice(cut)));
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const page = (title, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font:15px/1.55 ui-sans-serif,system-ui,sans-serif;max-width:900px;margin:32px auto;padding:0 20px;color:#1f2328;background:#fbfaf7}@media (prefers-color-scheme:dark){body{color:#e8e6e1;background:#16181c}a{color:#8ab4f8}}h1{font:600 24px ui-serif,Georgia,serif}table{border-collapse:collapse;width:100%}td,th{border-top:1px solid #8884;padding:6px 8px;text-align:left;vertical-align:top}.failed,.error{color:#c0392b;font-weight:600}pre{white-space:pre-wrap}</style><h1>${title}</h1>${body}`;
write(`reports/nightly-${today}.html`, page(`Tonnetz: nightly ${today}`, `<p>${esc(branch)} at ${esc(git('rev-parse', '--short', 'HEAD'))} · AI use $${spent.toFixed(2)} of $${NIGHT_CAP_USD} · <a href="../.goal-health/index.html">dashboard</a></p>
<table><tr><th>Step</th><th>Result</th><th>Time</th><th>Model</th><th>Cost</th><th>Last line</th></tr>${steps.map(s => `<tr><td>${esc(s.name)}</td><td class="${s.status.split(' ')[0]}">${s.status}</td><td>${s.secs}s</td><td>${s.model || ''}</td><td>${s.kind === 'ai' ? '$' + s.cost.toFixed(2) : ''}</td><td>${esc(s.note || '')}</td></tr>`).join('')}</table><pre>${esc(md)}</pre>`));
write('reports/index.html', page('Tonnetz: nightly reports', '<ul>' + readdirSync(join(ROOT, 'reports')).filter(f => /^nightly-.*\.html$/.test(f)).sort().reverse().map(f => `<li><a href="${f}">${f.slice(8, 18)}</a></li>`).join('') + '</ul>'));
if (!dirty && !git('status', '--porcelain').replace(/^.*NIGHTLY_LOG\.md$/m, '').trim()) { sh('git', ['add', FILES.nightly]); sh('git', ['commit', '-m', `Nightly: report ${today}`]); sh('git', ['tag', '-f', `nightly-${today}`]); }
write(STATE, JSON.stringify({ last: today, spent, fails: fails.length }, null, 1));
console.log(md + `\n\nreports/nightly-${today}.html` + (existsSync(join(ROOT, OUT.dashboard)) ? ` · ${OUT.dashboard}` : ''));
