// bin/ui-check: walk the app's features in real browsers, like a user (scenarios.mjs).
//
//   bin/ui-check                 every scenario in every required browser (WebKit, which is Safari's engine, and Chromium)
//   bin/ui-check --webkit        one browser only (or --chromium)
//   bin/ui-check --only a,b      only these scenarios
//   bin/ui-check --full          sweep all 24 keys (the default sweeps the sample in audit.json; the nightly run uses --full)
//   bin/ui-check --smoke         the smoke set only (audit.json, ui_smoke), in both browsers: what a quick deploy runs
//   bin/ui-check --jobs N        run N scenarios at once (default 4; 1: one by one); the timed ones run alone, at the end
//   bin/ui-check --dev           walk the dev server instead of the production build (quicker while working)
//   bin/ui-check --list          the scenarios, in plain words
//   bin/ui-check --bisect s ref  the commit that broke scenario s since ref (where it passed): git steps through the
//                                commits between, today's scenario walks each in Chromium (the tree must be clean)
//   bin/ui-check --changed [ref] only what the change since ref needs (changes.mjs): the smoke scenarios for a change to
//                                the page's wiring, in Chromium, and in WebKit too for styles and drawing; nothing for pure code
//
// It builds the app as a deploy would (into .ui-check/dist), serves that build on a free port, and stops the
// server when done: what is walked, and timed, is what users get. Results are kept per browser in
// .ui-check/results.json, and the dashboard reads them. Exit code 1 when a scenario fails that no open
// finding already explains.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { FILES, OUT, ROOT, TARGETS, commit, loadMap, now, readJson, write } from '../lib.mjs';
import { DESKTOP, SCENARIOS, sweep } from './scenarios.mjs';
import { watchAgreement } from './agree.mjs';
import { note } from '../passed.mjs';

const args = process.argv.slice(2), has = a => args.includes(a), val = a => { const i = args.indexOf(a); return i >= 0 ? args[i + 1] : null; };
if (has('--help')) { console.log('bin/ui-check [--webkit|--chromium] [--only a,b] [--changed [ref]] [--full] [--smoke] [--jobs N] [--dev] [--list] [--examples: a words sweep prints the lines it found]'); process.exit(0); }
if (has('--list')) { for (const s of SCENARIOS) console.log(`${s.name.padEnd(22)} ${s.does}${s.finding ? `  [${s.finding}]` : ''}`); process.exit(0); }
let only = val('--only')?.split(','), full = has('--full'), plan = null;
// (--smoke: the smoke set in audit.json, the main paths a user takes, in both browsers; a quick deploy runs it)
if (has('--smoke')) only = [...new Set([...(only ?? []), ...(readJson(FILES.config).ui_smoke?.scenarios ?? [])])];
if (has('--changed')) {
  const { changedFiles, uiPlan } = await import('../changes.mjs'), ref = val('--changed');
  plan = uiPlan(changedFiles(ref && !ref.startsWith('--') ? ref : 'HEAD'), readJson(FILES.config));
  if (!plan.scenarios.length) { console.log('nothing to walk in a browser for this change (its unit tests hold it)'); process.exit(0); }
  only = [...new Set([...(only ?? []), ...plan.scenarios])];
}
const targets = TARGETS.filter(t => plan && !has('--webkit') && !has('--chromium') ? plan.browsers.includes(t) : (!has('--webkit') && !has('--chromium')) || has('--' + t));
const list = SCENARIOS.filter(s => !only || only.includes(s.name));
if (only) for (const n of only) if (!SCENARIOS.some(s => s.name === n)) { console.error(`no scenario "${n}" (bin/ui-check --list)`); process.exit(2); }

// ---- the commit stepper: today's tools, copied aside, walk each commit git checks out (an old commit has old tools)
if (has('--bisect')) {
  const name = val('--bisect'), good = args[args.indexOf('--bisect') + 2];
  if (!name || !good || !SCENARIOS.some(s => s.name === name)) { console.error('bin/ui-check --bisect <scenario> <ref where it passed>'); process.exit(2); }
  const g = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' });
  if (g('status', '--porcelain').stdout.trim()) { console.error('the tree has uncommitted changes: commit or stash them first'); process.exit(2); }
  const { cpSync, rmSync } = await import('node:fs'), copy = `${ROOT}/.ui-check/stepper`;
  rmSync(copy, { recursive: true, force: true }); cpSync(`${ROOT}/tools/process`, `${copy}/tools/process`, { recursive: true });
  const step = ['node', `${copy}/tools/process/uicheck/run.mjs`, '--only', name, '--chromium', '--stepping'], env = { ...process.env, UI_CHECK_ROOT: ROOT };
  // (git takes the newest commit as broken without walking it: walk it first)
  if (spawnSync(step[0], step.slice(1), { cwd: ROOT, encoding: 'utf8', env }).status === 0) { console.log(`${name} passes at ${g('rev-parse', '--short', 'HEAD').stdout.trim()}: nothing to find`); process.exit(0); }
  g('bisect', 'start', 'HEAD', good);
  const r = spawnSync('git', ['bisect', 'run', ...step], { cwd: ROOT, encoding: 'utf8', env });
  const first = (r.stdout.match(/^([0-9a-f]{7,}) is the first bad commit[\s\S]*?\n\n\s+(.+)/m) ?? []);
  g('bisect', 'reset');
  console.log(first[1] ? `${name} first fails at ${first[1].slice(0, 7)}: ${first[2]}` : `no single commit found:\n${(r.stdout + r.stderr).split('\n').slice(-8).join('\n')}`);
  process.exit(first[1] ? 0 : 1);
}
// (stepping: one commit of a bisect; a build that fails, or a scenario this commit cannot run, is skipped, not blamed)
const stepping = has('--stepping');
// how many scenarios run at once (--jobs N; 1 runs them one by one), and those that are timed, so run alone
const JOBS = Math.max(1, Number(val('--jobs') ?? 4) || 4);
const TIMED = new Set(['composer-sync', 'song-keys', 'strokes-sync', 'speed-first-view', 'speed-response', 'idle-quiet', 'smooth-pan-zoom', 'no-growth', 'key-slide', 'circle', 'circle-picked', 'composer-restless', 'torus-3d', 'tape-on-neck', 'neck-moves', 'space-view', 'tour']);

const freePort = () => new Promise(res => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort(), base = `http://127.0.0.1:${port}`;
const DIST = '.ui-check/dist', where = ['--port', String(port), '--strictPort', '--host', '127.0.0.1'];
if (!has('--dev')) { const b = spawnSync('npx', ['vite', 'build', '--outDir', DIST, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, encoding: 'utf8' });
  if (b.status !== 0) { console.error('the build failed:\n' + b.stdout + b.stderr); process.exit(stepping ? 125 : 2); } }
const server = spawn('npx', has('--dev') ? ['vite', ...where] : ['vite', 'preview', '--outDir', DIST, ...where], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid); } catch { /* already gone */ } };
process.on('exit', stop); process.on('SIGINT', () => process.exit(130));
for (let i = 0; ; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } if (i > 100) { console.error('the server did not start'); process.exit(2); } await new Promise(r => setTimeout(r, 150)); }

const playwright = await import('playwright');
const cfg = readJson(FILES.config), openIds = new Set(loadMap().findings.filter(f => f.open).map(f => f.id));
const results = readJson(OUT.ui, { targets: {} }); let failed = 0;

/** does the audio clock move, for a silent tone on a page of its own? */
const clockRuns = async b => { const pg = await b.newPage(); try { await pg.goto(base); await pg.mouse.click(2, 2);
  return await pg.evaluate(async () => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), wait = ms => new Promise(r => setTimeout(r, ms)); g.gain.value = 0; o.connect(g); g.connect(c.destination); o.start(); await Promise.race([c.resume(), wait(600)]); await wait(150); const a = c.currentTime; await wait(500); const ran = c.currentTime - a > 0.2; void c.close(); return ran; }); } catch { return true; } finally { await pg.close(); } };

for (const target of targets) {
  let browser = await playwright[target].launch(); const started = Date.now();
  // the sound output asleep or unplugged: the browser's audio clock stands still, and nothing can be seen to play. Chromium can
  // keep the time without a device; WebKit cannot, and its checks of playing then fail for that reason alone
  if (!await clockRuns(browser)) {
    if (target === 'chromium') { await browser.close(); browser = await playwright[target].launch({ args: ['--disable-audio-output'] }); }
    console.log(`  this computer's sound output stands still: ${target === 'chromium' && await clockRuns(browser) ? 'playing is checked without it' : 'WHAT PLAYS CANNOT BE CHECKED; such failures say nothing about the app'}`);
  }
  const tr = results.targets[target] = { ...(results.targets[target] || {}), when: now(), commit: commit(), version: browser.version(), full, build: !has('--dev'), scenarios: only ? results.targets[target]?.scenarios || {} : {}, rules: only ? results.targets[target]?.rules || [] : [] };
  let swept = null, offsite = 0;
  console.log(`\n${target} ${browser.version()}`);
  const lines = new Map();
  const one = async s => {
    const pages = [], errors = [], rules = [], t0 = Date.now();
    const t = { cfg, full, target, rule: r => rules.push(r), sweep: () => swept ??= sweep(t),
      // cpu: slow the processor down that many times (Chromium only; the caller checks t.target). init: a function run in the page before the app starts.
      async open(path, { viewport = DESKTOP, mobile = false, cpu = 1, init = null, news = false, tour = false } = {}) {
        const ctx = await browser.newContext({ viewport, ...(mobile ? { hasTouch: true, ...(target === 'webkit' || target === 'chromium' ? { isMobile: true } : {}) } : {}) }), pg = await ctx.newPage();
        pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('pageerror', e => errors.push(String(e)));
        pg.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) { offsite++; errors.push('loads ' + r.url()); } });
        // (settings put in the browser are not someone back from an older version, unless the scenario says so: news)
        // (nor someone to offer the tour to, unless it says so: tour)
        if (!tour) await pg.addInitScript(() => { try { localStorage.setItem('tonnetz-tour', '1'); } catch { /* a page whose storage is blocked */ } });
        await pg.addInitScript(watchAgreement);
        if (init && !news) await pg.addInitScript(() => localStorage.setItem('tonnetz-seen', '99'));
        if (init) await pg.addInitScript(init);
        if (target === 'chromium') { pg.cdp = await ctx.newCDPSession(pg); if (cpu > 1) await pg.cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu }); }
        pg.setDefaultTimeout(8000); await pg.goto(base + path); await pg.waitForSelector('.mapwrap svg g.tri'); pages.push(ctx); return pg; } };
    let ok = true, detail = '';
    try { const saw = await s.run(t); if (typeof saw === 'string') detail = saw; else if (saw !== undefined) throw new Error('a scenario returns what it measured, as text, or nothing; it fails by check()'); const logged = errors.filter(e => !s.expects?.test(e)); if (logged.length) throw new Error(`the browser logged: ${logged.slice(0, 3).join(' | ')}`); }
    catch (e) { ok = false; const l = String(e.message || e).split('\n'), why = [l.find(x => /waiting for/.test(x)), l.find(x => /intercepts/.test(x))].filter(Boolean).map(x => x.trim().slice(0, 220)); detail = [l[0].slice(0, 600), ...(/Timeout/.test(l[0]) ? why : [])].join(' '); }
    // (whatever a scenario is about, the map, the neck, the panel and the Composer agreed all the way: UXC-9)
    if (ok && !s.apart) { const all = []; for (const c of pages) for (const p of c.pages()) all.push(...await p.evaluate(() => window.__apartNow?.() ?? []).catch(() => [])); if (all.length) { ok = false; detail = `out of step: ${[...new Set(all)].slice(0, 6).join(' · ')}`; } }
    for (const c of pages) if (!(swept && s.name.startsWith('sweep'))) await c.close().catch(() => {});
    const known = !ok && !!s.finding && openIds.has(s.finding);
    tr.scenarios[s.name] = { ok, known, finding: s.finding || '', ms: Date.now() - t0, detail };
    if (s.name === 'ui-rules') tr.rules = rules;
    if (!ok && (!known || stepping)) failed++;   // (stepping: any failure is a bad commit)
    lines.set(s.name, `  ${ok ? '✓' : known ? '○' : '✗'} ${s.name.padEnd(22)} ${String(Date.now() - t0).padStart(6)}ms${ok ? detail && `  ${detail.slice(0, 220)}` : `  ${known ? `known (${s.finding}): ` : ''}${detail.slice(0, detail.startsWith('out of step') ? 900 : 220)}`}`);
  };
  // several scenarios at once (each in its own browser context); the timed ones after, alone, so their timings hold
  const timed = list.filter(s => TIMED.has(s.name)), rest = list.filter(s => !TIMED.has(s.name)), queue = [...rest];
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { for (let s; (s = queue.shift());) await one(s); }));
  for (const s of timed) await one(s);
  for (const s of list) console.log(lines.get(s.name));
  const v = Object.values(tr.scenarios), n = f => v.filter(f).length;
  // (a whole walk, or the smoke set, with no unexplained failure: noted, so bin/deploy need not walk it again on this code)
  const smokeOnly = has('--smoke') && !val('--only') && !plan, whole = !only && !plan;
  if (!stepping && (whole || smokeOnly) && !list.some(s => !tr.scenarios[s.name]?.ok && !tr.scenarios[s.name]?.known)) note(`ui:${target}:${smokeOnly ? 'smoke' : full ? 'full' : 'sample'}`);
  console.log(`  ${n(x => x.ok)} passed · ${n(x => !x.ok && x.known)} known (an open finding) · ${n(x => !x.ok && !x.known)} failed · ${tr.rules.length} UI-rule finding(s) · ${offsite} request(s) to another site · ${Math.round((Date.now() - started) / 1000)}s`);
  await browser.close();
}
if (!stepping) write(OUT.ui, JSON.stringify(results, null, 1));
stop();
process.exit(failed ? 1 : 0);
