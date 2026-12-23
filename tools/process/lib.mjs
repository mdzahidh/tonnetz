// The process map, read from the docs: goals (docs/GOALS.md), features (docs/FEATURES.md), requirements
// (docs/REQUIREMENTS.md) and the register of review findings (audits/FINDINGS.md). The health score, the
// audit and the unit test of the map all read it here, so the docs' table formats are defined in one place.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// (UI_CHECK_ROOT: the commit stepper runs today's tools from a copy, against the repository as git checks it out)
export const ROOT = process.env.UI_CHECK_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const FILES = {
  goals: 'docs/GOALS.md', features: 'docs/FEATURES.md', reqs: 'docs/REQUIREMENTS.md', findings: 'audits/FINDINGS.md',
  inbox: 'docs/FEEDBACK_INBOX.md', feedback: 'docs/FEEDBACK_LOG.md', queue: 'docs/NIGHT_QUEUE.md',
  nightly: 'docs/NIGHTLY_LOG.md', batch: 'docs/BATCH_LOG.md', config: 'audit.json', tasks: 'docs/TASKS.md',
};
export const OUT = { audit: '.audit/audit.json', ui: '.ui-check/results.json', unit: '.goal-health/vitest.json',
  health: '.goal-health/health.json', dashboard: '.goal-health/index.html' };
/** the browsers every ui-check scenario must pass in (Playwright's engines: WebKit is Safari's, Chromium is Chrome's) */
export const TARGETS = ['webkit', 'chromium'];
export const WEIGHT = { M: 3, S: 2, C: 1 };

export const read = p => readFileSync(join(ROOT, p), 'utf8');
export const exists = p => existsSync(join(ROOT, p));
export const readJson = (p, or = null) => { try { return JSON.parse(read(p)); } catch { return or; } };
export const write = (p, text) => { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), text); };
export const git = (...args) => { try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
export const commit = () => git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain') ? '+changes' : '');
/** local date and time, as 2026-12-13 15:04 */
export const now = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

/** Every Markdown table of a document: the heading above it, its header cells and its rows. */
export function tables(md) {
  const out = []; let heading = '', t = null;
  for (const line of md.split('\n')) {
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) { heading = h[1].trim(); t = null; continue; }
    if (!line.trim().startsWith('|')) { t = null; continue; }
    const cells = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
    if (cells.every(c => /^:?-{3,}:?$/.test(c))) continue;
    if (!t) { t = { heading, header: cells, rows: [] }; out.push(t); } else t.rows.push(cells);
  }
  return out;
}
const capOf = heading => heading.match(/^([A-Z]{2,6})\s+[—-]\s+(.*)$/);
const ids = cell => cell.split(',').map(s => s.trim()).filter(Boolean);

/** A requirement's "Verified by" cell: links in backticks (`alias: test or describe title`, `ui-check: scenario`,
 *  `audit: check`), then an optional `manual: …` note in plain text. */
function links(cell, aliases) {
  const out = [], bad = [];
  for (const m of cell.matchAll(/`([^`]+)`/g)) {
    const i = m[1].indexOf(':'), kind = m[1].slice(0, i).trim(), name = m[1].slice(i + 1).trim();
    if (i < 0 || !name) bad.push(m[1]);
    else if (kind === 'ui-check') out.push({ kind: 'ui', name });
    else if (kind === 'audit') out.push({ kind: 'audit', name });
    else if (aliases[kind]) out.push({ kind: 'unit', alias: kind, file: aliases[kind], name });
    else bad.push(m[1]);
  }
  return { links: out, bad, manual: (cell.replace(/`[^`]+`/g, '').match(/manual:\s*(.*)$/) || [])[1]?.trim() || '' };
}

export function loadMap() {
  const goals = [], caps = {}, features = [], reqs = [], findings = [], aliases = {};
  for (const t of tables(read(FILES.goals))) if (t.header[0] === 'ID' && t.header[1] === 'Goal') for (const r of t.rows) goals.push({ id: r[0].replace(/\*/g, ''), name: r[1].replace(/\*/g, ''), line: r[2] });
  const reqTables = tables(read(FILES.reqs));
  for (const t of reqTables) if (t.header[0] === 'alias') for (const r of t.rows) for (let i = 0; i + 1 < r.length; i += 2) if (r[i]) aliases[r[i]] = r[i + 1];
  for (const t of reqTables) {
    if (t.header[0] !== 'ID' || !t.header.includes('Verified by')) continue;
    const c = capOf(t.heading); if (c) caps[c[1]] = c[2];
    for (const r of t.rows) reqs.push({ id: r[0], text: r[1], goals: ids(r[2]), pri: r[3], status: r[4], cap: c ? c[1] : '', ...links(r[5] || '', aliases) });
  }
  for (const t of tables(read(FILES.features))) {
    if (t.header[0] !== 'Feature') continue;
    const c = capOf(t.heading);
    for (const r of t.rows) features.push({ name: r[0], what: r[1], reqs: ids(r[2]), cap: c ? c[1] : '' });
  }
  for (const t of tables(read(FILES.findings))) if (t.header[0] === 'ID' && t.header[1] === 'Sev')
    for (const r of t.rows) findings.push({ id: r[0], sev: r[1], what: r[2], reqs: ids(r[3]).filter(x => x !== '-'), report: r[4], status: r[5] || '', open: /^(open|decision)/i.test(r[5] || '') });
  return { goals, caps, features, reqs, findings, aliases };
}

/** The titles of a test file's describe blocks and tests (string literals only: a title built at run time
 *  is linked through its describe block). */
export function testTitles(file) {
  if (!exists(file)) return null;
  const out = new Set();
  for (const m of read(file).matchAll(/\b(?:describe|it|test)(?:\.\w+)?\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g))
    if (!m[2].includes('${')) out.add(m[2].replace(/\\(.)/g, '$1'));
  return out;
}

/** Problems in the map itself. An empty list is a unit test (tests/process.test.ts) and an audit check. */
export function mapProblems(map, scenarios = null, auditChecks = null) {
  const p = [], goalIds = new Set(map.goals.map(g => g.id)), reqIds = new Set();
  const inFeature = new Set(map.features.flatMap(f => f.reqs)), names = new Set();
  for (const r of map.reqs) {
    if (reqIds.has(r.id)) p.push(`${r.id}: listed twice`); reqIds.add(r.id);
    if (!r.cap || !r.id.startsWith(r.cap + '-')) p.push(`${r.id}: not under its capability's heading`);
    if (!r.goals.length) p.push(`${r.id}: serves no goal`);
    for (const g of r.goals) if (!goalIds.has(g)) p.push(`${r.id}: names ${g}, which is not a goal`);
    if (!WEIGHT[r.pri]) p.push(`${r.id}: priority is "${r.pri}", not M, S or C`);
    if (!['✅', '🟡', '⬜'].includes(r.status)) p.push(`${r.id}: status is "${r.status}"`);
    if (!inFeature.has(r.id)) p.push(`${r.id}: belongs to no feature`);
    for (const b of r.bad) p.push(`${r.id}: cannot read the link \`${b}\``);
    for (const l of r.links) {
      if (l.kind === 'unit') { const t = testTitles(l.file); if (!t) p.push(`${r.id}: no test file ${l.file}`); else if (!t.has(l.name)) p.push(`${r.id}: no test or describe block "${l.name}" in ${l.file}`); }
      if (l.kind === 'ui' && scenarios && !scenarios.includes(l.name)) p.push(`${r.id}: no ui-check scenario "${l.name}"`);
      if (l.kind === 'audit' && auditChecks && !auditChecks.includes(l.name)) p.push(`${r.id}: no audit check "${l.name}"`);
    }
  }
  for (const g of map.goals) if (!map.reqs.some(r => r.goals.includes(g.id))) p.push(`${g.id}: no requirement serves it`);
  for (const f of map.features) {
    if (names.has(f.name)) p.push(`feature ${f.name}: listed twice`); names.add(f.name);
    if (!f.reqs.length) p.push(`feature ${f.name}: has no requirement`);
    for (const id of f.reqs) if (!reqIds.has(id)) p.push(`feature ${f.name}: names ${id}, which is not a requirement`);
  }
  if (scenarios) { const used = new Set(map.reqs.flatMap(r => r.links.filter(l => l.kind === 'ui').map(l => l.name)));
    for (const s of scenarios) if (!used.has(s)) p.push(`ui-check scenario "${s}": verifies no requirement`); }
  const seen = new Set();
  for (const f of map.findings) {
    if (seen.has(f.id)) p.push(`finding ${f.id}: listed twice`); seen.add(f.id);
    if (!['High', 'Medium', 'Low'].includes(f.sev)) p.push(`finding ${f.id}: severity is "${f.sev}"`);
    if (f.open && !f.reqs.length) p.push(`finding ${f.id}: open, and names no requirement (which requirement should have caught it?)`);
    for (const id of f.reqs) if (!reqIds.has(id)) p.push(`finding ${f.id}: names ${id}, which is not a requirement`);
  }
  return p;
}

/** Open findings per requirement id. */
export function openFindings(map) {
  const by = {};
  for (const f of map.findings) if (f.open) for (const id of f.reqs) (by[id] ??= []).push(f);
  return by;
}

/** The reviewer release (docs/TASKS.md): its decisions and its tasks, as the file writes them.
 *  A task is a heading `### RR2.3 · K39 · title` (the findings it closes, or —) and, under it, a line of
 *  fields: **Tier:** … · **Waits on:** decision N · **Status:** todo | done <date> <commit> | shelved: … |
 *  moved: … (out of this release by Zahid's word, naming his feedback item or decision) */
export function loadPlan() {
  if (!exists(FILES.tasks)) return null;
  const md = read(FILES.tasks), tasks = [], decisions = {};
  for (const t of tables(md)) if (t.header[0] === '#' && t.header.includes('Status'))
    for (const r of t.rows) decisions[r[0]] = { question: r[1], status: r[r.length - 1], agreed: /^agreed/i.test(r[r.length - 1]) };
  const lines = md.split('\n');
  lines.forEach((line, i) => {
    const h = line.match(/^###\s+((?:RR|C)\d+\.\d+)\s+·\s+(.*?)\s+·\s+(.*)$/);
    if (!h) return;
    const fields = lines[i + 1] || '', field = name => (fields.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*([^·]*)`)) || [])[1]?.trim() || '';
    const status = field('Status'), waits = [...field('Waits on').matchAll(/decisions?\s+([\d, and]+)/g)].flatMap(m => m[1].match(/\d+/g) || []);
    tasks.push({ id: h[1], milestone: h[1].split('.')[0], findings: h[2] === '—' ? [] : ids(h[2]), title: h[3], tier: field('Tier'),
      waits, status, done: /^done/i.test(status), shelved: /^shelved/i.test(status), moved: /^moved/i.test(status) });
  });
  return { tasks, decisions };
}

/** A finding the reviewer release must close (TASKS.md, decision 15): any High, and any Medium against a
 *  requirement about correctness. */
const CORRECT = /^(THEORY|SPELL|MODEL|SAY|NECK|VOIC|BLUES)-|^(INFO-2|KB-2|DEEP-2)$/;
export const inGate = f => f.open && (f.sev === 'High' || (f.sev === 'Medium' && f.reqs.some(r => CORRECT.test(r))));

/** Problems in the plan: a finding the release must close that no task names, a task that names no known
 *  finding, a task waiting on a decision that is not in the table, a task marked done whose finding is open. */
export function planProblems(map, plan) {
  if (!plan) return [`no ${FILES.tasks}`];
  const p = [], known = new Map(map.findings.map(f => [f.id, f])), named = new Set(plan.tasks.flatMap(t => t.findings)), seen = new Set();
  for (const f of map.findings) if (inGate(f) && !named.has(f.id)) p.push(`finding ${f.id} (${f.sev}): the release must close it, and no task names it`);
  for (const t of plan.tasks) {
    if (seen.has(t.id)) p.push(`task ${t.id}: listed twice`); seen.add(t.id);
    if (!t.tier) p.push(`task ${t.id}: no tier`);
    if (!/^(todo|done|shelved|moved)/i.test(t.status)) p.push(`task ${t.id}: status is "${t.status}"`);
    if (t.moved && !/\bF\d+\b|decision \d+/.test(t.status)) p.push(`task ${t.id}: moved out of the release without naming Zahid's word (an F item or a decision)`);
    for (const id of t.findings) {
      if (!known.has(id)) p.push(`task ${t.id}: names ${id}, which is not in the register`);
      else if (t.done && known.get(id).open) p.push(`task ${t.id}: done, but finding ${id} is still open`);
    }
    for (const d of t.waits) if (!plan.decisions[d]) p.push(`task ${t.id}: waits on decision ${d}, which is not in the table`);
  }
  return p;
}
