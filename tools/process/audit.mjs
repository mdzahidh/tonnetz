// bin/audit: the automated audit (AUDIT.md). What a script can check: the locked files, the locked numbers,
// the tests, the knowledge base's structure, text the app must never show, the process map, the register of
// review findings, and the last ui-check. What only a musician can judge is the review audit (AUDIT.md §1).
//
//   bin/audit            every check
//   bin/audit --quick    skip the slow ones (type check, unit tests, package scan)
//   bin/audit --after-test  skip what bin/test has just run and passed (golden, story, types, unit tests): bin/deploy
//   bin/audit --json     print .audit/audit.json
//
// Exit code 1 while a High finding is open: bin/deploy refuses to deploy.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transformSync } from 'esbuild';
import { FILES, OUT, ROOT, TARGETS, commit, git, loadMap, mapProblems, now, read, readJson, write } from './lib.mjs';
import { SCENARIOS } from './uicheck/scenarios.mjs';
import { note } from './passed.mjs';
import { audited } from './theoryCopies.mjs';

const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
const tail = (s, n = 3) => s.trim().split('\n').slice(-n).join(' / ').slice(0, 300);

/** The app's own text: each knowledge-base article, and the string literals of the view code (comments dropped). */
export function appText(cfg) {
  const out = [];
  // the page's own title and description, which a search result or a shared link shows
  const page = read('index.html'), meta = [page.match(/<title>([^<]*)</)?.[1], page.match(/name="description" content="([^"]*)"/)?.[1]];
  out.push({ file: 'index.html', text: meta.filter(Boolean).join(' · ') });
  for (const dir of cfg.text_dirs) for (const f of readdirSync(join(ROOT, dir)).sort()) {
    const p = `${dir}/${f}`;
    // (an author's note, <!-- … -->, is not shown: the app drops it, chapters and articles alike)
    if (f.endsWith('.md')) out.push({ file: p, text: read(p).replace(/^---\n[\s\S]*?\n---\n/, m => m.replace(/^(?!title:|summary:).*$/gm, '')).replace(/<!--[\s\S]*?-->/g, '') });
    else if (f.endsWith('.ts')) {
      const js = transformSync(read(p), { loader: 'ts', charset: 'utf8', legalComments: 'none' }).code;
      for (const m of js.matchAll(/"((?:\\.|[^"\\\n])*)"|'((?:\\.|[^'\\\n])*)'|`((?:\\.|[^`\\])*)`/g)) {
        const s = (m[1] ?? m[2] ?? m[3]).replace(/\\n/g, ' ').replace(/\\(.)/g, '$1');
        if (/\s/.test(s.trim()) && /[a-z]{3}/.test(s)) out.push({ file: p, text: s });   // prose, not a key or a class name
      }
    }
  }
  return out;
}
const excerpt = (text, i) => '“…' + text.slice(Math.max(0, i - 40), i + 50).replace(/\s+/g, ' ').trim() + '…”';

const CHECKS = [
  { id: 'locked', title: 'reference/ and golden/ are untouched', run() {
    const s = git('status', '--porcelain', '--', 'reference', 'golden');
    return s ? s.split('\n').map(l => ({ sev: 'High', what: `A locked file changed: \`${l.trim()}\` (CLAUDE.md: reference/ and golden/ are read-only)` })) : [];
  } },
  { id: 'golden', tested: true, title: 'the locked numbers agree with golden/ (npm run check)', run() {
    const r = run('npm', ['run', '-s', 'check']); return r.ok ? [] : [{ sev: 'High', what: 'The core no longer agrees with golden/: ' + tail(r.out) }];
  } },
  { id: 'story', tested: true, title: 'the physics port passes the reference check (npm run check:story)', run() {
    const r = run('npm', ['run', '-s', 'check:story']); return r.ok ? [] : [{ sev: 'High', what: 'src/core/physics.ts fails reference/key-story/check.mjs: ' + tail(r.out) }];
  } },
  { id: 'types', title: 'the code type-checks (tsc --noEmit)', slow: true, tested: true, run() {
    const r = run('npx', ['tsc', '--noEmit']); return r.ok ? [] : [{ sev: 'High', what: 'The type check fails, so the app does not build: ' + tail(r.out) }];
  } },
  { id: 'tests', title: 'the unit tests pass', slow: true, tested: true, run() {
    write(OUT.unit, '{}'); run('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${OUT.unit}`]);
    const u = readJson(OUT.unit, {}), fails = (u.testResults || []).flatMap(f => f.assertionResults.filter(a => a.status === 'failed').map(a => a.fullName));
    if (!u.testResults) return [{ sev: 'Medium', what: 'The unit tests did not run (no result file).' }];
    return fails.map(f => ({ sev: 'Medium', what: `A unit test fails: ${f}` }));
  } },
  { id: 'kb', title: 'every knowledge-base article is well formed and every link resolves', run(cfg) {
    const out = [], arts = {}, drafts = [];
    for (const f of readdirSync(join(ROOT, cfg.kb_dir))) if (f.endsWith('.md')) {
      const m = read(`${cfg.kb_dir}/${f}`).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/), meta = {};
      if (!m) { out.push({ sev: 'Medium', what: `\`${f}\` has no front matter` }); continue; }
      for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
      arts[f.slice(0, -3)] = { meta, body: m[2] };
    }
    for (const [id, a] of Object.entries(arts)) {
      for (const k of ['title', 'summary', 'group']) if (!a.meta[k]) out.push({ sev: 'Medium', what: `\`${id}.md\` has no ${k}` });
      if (/\*\*|`|\[\[/.test(a.meta.summary || '')) out.push({ sev: 'Medium', what: `\`${id}.md\`: its summary is shown as a tooltip and has Markdown in it` });
      for (const s of (a.meta.see || '').split(',').map(x => x.trim()).filter(Boolean)) if (!arts[s]) out.push({ sev: 'Medium', what: `\`${id}.md\`: "see" names \`${s}\`, which is not an article` });
      for (const l of a.body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)) if (!arts[l[1]]) out.push({ sev: 'Medium', what: `\`${id}.md\`: links to \`${l[1]}\`, which is not an article` });
      if (a.meta.draft === 'true') drafts.push(id);
    }
    if (drafts.length) out.push({ sev: 'Low', what: `${drafts.length} articles are drafts still to be written: ${drafts.join(', ')}` });
    return out;
  } },
  { id: 'theory-copies', title: 'no code keeps a copy of the theory: every table of it outside the models is on record with its reason (SAY-12)', run() {
    const { fresh, stale, loose } = audited();
    return [...loose.map(e => ({ sev: 'Medium', what: `audits/theory-in-code.json gives one reason for several lists in ${e.file}: one each (“starts”)` })), ...fresh.map(c => ({ sev: 'High', what: `\`${c.file}\` keeps ${c.what} of its own (${c.text.slice(0, 80)}): ask src/models` })), ...stale.map(e => ({ sev: 'Low', what: `audits/theory-in-code.json names a place that is gone: ${e.file} ${e.starts ?? ''}` }))];
  } },
  { id: 'never-shown', title: 'the app shows no text it must never show (the book as a source, a developer path)', run(cfg) {
    const out = [];
    for (const { file, text } of appText(cfg)) for (const [pat, why] of Object.entries(cfg.never_in_app_text)) {
      const m = text.match(new RegExp(pat, 'i')); if (m) out.push({ sev: 'Medium', what: `\`${file}\`: ${why}: ${excerpt(text, m.index)}` });
    }
    return out;
  } },
  { id: 'spelling', title: 'the app\'s text uses American spelling', run(cfg) {
    const hits = {}, re = new RegExp(`\\b(${cfg.british_spellings.join('|')})\\w*`, 'gi');
    for (const { file, text } of appText(cfg)) for (const m of text.matchAll(re)) (hits[file] ??= new Set()).add(m[0].toLowerCase());
    return Object.entries(hits).map(([f, s]) => ({ sev: 'Low', what: `\`${f}\`: British spelling in text a user reads: ${[...s].join(', ')}` }));
  } },
  { id: 'offline', title: 'the app is one static page: it calls no service and loads nothing from elsewhere, but the visit counter Zahid chose', run(cfg) {
    const out = [], allowed = cfg.allowed_hosts ?? {};
    for (const dir of cfg.code_dirs) for (const f of readdirSync(join(ROOT, dir), { recursive: true })) {
      if (!/\.(ts|css|html)$/.test(f)) continue;
      const src = read(`${dir}/${f}`);
      for (const m of src.matchAll(/\bfetch\(|XMLHttpRequest|new WebSocket|sendBeacon|https?:\/\/(?!www\.w3\.org)[\w.-]+/g))
        if (!(allowed[m[0].replace(/^https?:\/\//, '')]?.file === `${dir}/${f}`)) out.push({ sev: 'Medium', what: `\`${dir}/${f}\`: network use (\`${m[0]}\`). The app reads nothing at run time, not even reference/ (CLAUDE.md)` });
    }
    return out;
  } },
  { id: 'map', title: 'the map from goals to tests has no problem', run(cfg, map) {
    const out = mapProblems(map, SCENARIOS.map(s => s.name), CHECK_IDS).map(p => ({ sev: 'Medium', what: `Process map: ${p}` }));
    const must = map.reqs.filter(r => r.pri === 'M' && r.status !== '⬜' && !r.links.length).map(r => r.id);
    if (must.length) out.push({ sev: 'Medium', what: `${must.length} built Must requirements have no automated test: ${must.join(', ')}` });
    return out;
  } },
  { id: 'findings', title: 'no review finding rated High is open', run(cfg, map) {
    const open = map.findings.filter(f => f.open), out = open.filter(f => f.sev === 'High').map(f => ({ sev: 'High', what: `${f.id} is open: ${f.what}` }));
    for (const s of ['Medium', 'Low']) { const l = open.filter(f => f.sev === s); if (l.length) out.push({ sev: s, what: `${l.length} review findings rated ${s} are open: ${l.map(f => f.id).join(', ')}` }); }
    return out;
  } },
  { id: 'ui', title: 'the last ui-check passed in every required browser', run(cfg, map) {
    const ui = readJson(OUT.ui), out = [], head = git('rev-parse', '--short', 'HEAD');
    for (const t of TARGETS) {
      const r = ui?.targets?.[t];
      if (!r) { out.push({ sev: 'Medium', what: `ui-check has never run in ${t} (bin/ui-check)` }); continue; }
      for (const [name, s] of Object.entries(r.scenarios)) if (!s.ok && !s.known) out.push({ sev: 'Medium', what: `ui-check \`${name}\` fails in ${t}: ${(s.detail || '').slice(0, 200)}` });
      for (const [name, s] of Object.entries(r.scenarios)) if (s.ok && s.finding && map.findings.find(f => f.id === s.finding)?.open) out.push({ sev: 'Low', what: `ui-check \`${name}\` passes in ${t}, yet ${s.finding} is still open in the register: close it?` });
      const missing = SCENARIOS.filter(s => !r.scenarios[s.name]).map(s => s.name);
      if (missing.length) out.push({ sev: 'Low', what: `Not yet run in ${t}: ${missing.join(', ')}` });
      if (!r.commit.startsWith(head)) out.push({ sev: 'Low', what: `The last ui-check in ${t} was on ${r.commit}; the code is now at ${head}` });
      if (r.rules?.length) out.push({ sev: 'Low', what: `${r.rules.length} UI-rule findings in ${t} (small or unclear controls; listed on the dashboard)` });
    }
    return out;
  } },
  { id: 'size', title: 'the app ships small: its first load is within the size budget', slow: true, run(cfg) {
    const dir = '.audit/dist', b = run('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error']);
    if (!b.ok) return [{ sev: 'High', what: 'The production build fails: ' + tail(b.out) }];
    const files = readdirSync(join(ROOT, dir), { recursive: true }).filter(f => /\.(js|css|html)$/.test(f));
    const gz = f => gzipSync(readFileSync(join(ROOT, dir, f))).length;
    // the first load: the page and what it loads itself (its script, its styles, what it preloads); the book (F47)
    // and anything else imported later come after the first view, so they are counted in the total, not here
    const page = readFileSync(join(ROOT, dir, 'index.html'), 'utf8');
    const first = ['index.html', ...[...page.matchAll(/(?:src|href)="[^"]*?(assets\/[^"]+\.(?:js|css))"/g)].map(m => m[1])].filter(f => files.includes(f));
    const kb = first.reduce((n, f) => n + gz(f), 0) / 1024, all = files.reduce((n, f) => n + gz(f), 0) / 1024, max = cfg.budgets.shipped_kb_gzip;
    write('.audit/size.json', JSON.stringify({ kb: Math.round(kb * 10) / 10, total: Math.round(all * 10) / 10, first, files: files.map(f => [f, gz(f)]) }));
    return kb > max ? [{ sev: 'Medium', what: `The app ships ${kb.toFixed(0)} KB compressed on first load, over the budget of ${max} KB (audit.json, budgets); ${all.toFixed(0)} KB in all, with what loads later` }] : [];
  } },
  { id: 'packages', title: 'no known-vulnerable package', slow: true, run() {
    const r = spawnSync('npm', ['audit', '--json'], { cwd: ROOT, encoding: 'utf8' }); let v;
    try { v = JSON.parse(r.stdout).metadata.vulnerabilities; } catch { return [{ sev: 'Low', what: 'npm audit could not run (offline?), so packages were not scanned' }]; }
    const n = (v.high || 0) + (v.critical || 0);
    return n ? [{ sev: 'Medium', what: `npm audit: ${n} high or critical advisories (all packages here are build tools; none ships in the app)` }] : [];
  } },
];
export const CHECK_IDS = CHECKS.map(c => c.id);

export function audit({ quick = false, afterTest = false } = {}) {
  const cfg = readJson(FILES.config), map = loadMap(), checks = {}, findings = [];
  for (const c of CHECKS) {
    if ((quick && c.slow) || (afterTest && c.tested)) { checks[c.id] = { title: c.title, skipped: true, ...(afterTest && c.tested ? { byTest: true } : {}) }; continue; }
    const t = Date.now(); let found;
    try { found = c.run(cfg, map); } catch (e) { found = [{ sev: 'Medium', what: `The check itself failed: ${String(e.message || e).slice(0, 200)}` }]; }
    checks[c.id] = { title: c.title, ok: !found.some(f => f.sev !== 'Low'), n: found.length, ms: Date.now() - t };
    findings.push(...found.map(f => ({ check: c.id, ...f })));
  }
  const rank = { High: 0, Medium: 1, Low: 2 }; findings.sort((a, b) => rank[a.sev] - rank[b.sev]);
  const result = { when: now(), commit: commit(), quick, afterTest, checks, findings };
  write(OUT.audit, JSON.stringify(result, null, 1));
  return result;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help')) { console.log('bin/audit [--quick] [--after-test] [--json]   (policy: AUDIT.md)'); process.exit(0); }
  const r = audit({ quick: args.has('--quick'), afterTest: args.has('--after-test') });
  if (args.has('--json')) console.log(JSON.stringify(r, null, 1));
  else {
    console.log(`Audit · ${r.when} · ${r.commit}${r.quick ? ' · quick' : ''}\n`);
    for (const [id, c] of Object.entries(r.checks)) console.log(`  ${c.skipped ? '–' : c.ok ? '✓' : '✗'} ${id.padEnd(12)} ${c.title}${c.skipped ? (c.byTest ? ' (passed in bin/test)' : ' (skipped)') : c.n ? `  → ${c.n}` : ''}`);
    for (const s of ['High', 'Medium', 'Low']) { const l = r.findings.filter(f => f.sev === s); if (l.length) console.log(`\n${s} (${l.length})\n` + l.map(f => `  [${f.check}] ${f.what}`).join('\n')); }
    const n = s => r.findings.filter(f => f.sev === s).length;
    console.log(`\n${n('High')} High · ${n('Medium')} Medium · ${n('Low')} Low   →  ${OUT.audit}` + (n('High') ? '\nA High finding is open: it is fixed before other work, and bin/deploy refuses (AUDIT.md §2).' : ''));
  }
  const high = r.findings.some(f => f.sev === 'High');
  if (!high && !r.quick) note('audit');   // (bin/deploy need not audit this code again)
  process.exit(high ? 1 : 0);
}
