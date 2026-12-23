#!/usr/bin/env node
// The reviewer release's gate (docs/TASKS.md, decision 15): what still stands between the app and the link.
// bin/release-check [--json]. Exit 1 until every line is met. It reads the docs and the last results; it runs
// no test itself (bin/test, bin/ui-check --full and bin/audit do).
import { OUT, TARGETS, inGate, loadMap, loadPlan, planProblems, readJson } from './lib.mjs';

export function release() {
  const map = loadMap(), plan = loadPlan(), open = map.findings.filter(f => f.open);
  const high = open.filter(f => f.sev === 'High'), correct = open.filter(f => inGate(f) && f.sev !== 'High');
  const tasks = plan?.tasks ?? [], build = tasks.filter(t => /^RR[1-6]$/.test(t.milestone));
  const undecided = Object.entries(plan?.decisions ?? {}).filter(([, d]) => !d.agreed).map(([n]) => n);
  const ui = readJson(OUT.ui)?.targets ?? {}, audit = readJson(OUT.audit), gate = new Set(open.filter(inGate).map(f => f.id));
  const uiLine = TARGETS.map(t => { const s = Object.values(ui[t]?.scenarios ?? {});
    return { t, ran: s.length, full: !!ui[t]?.full, known: s.filter(x => x.known).length, gated: s.filter(x => x.known && gate.has(x.finding)).length, failed: s.filter(x => !x.ok && !x.known).length }; });
  const milestones = [...new Set(tasks.map(t => t.milestone))].map(m => { const ts = tasks.filter(t => t.milestone === m);
    return { m, done: ts.filter(t => t.done).length, of: ts.filter(t => !t.moved).length, moved: ts.filter(t => t.moved).length, waiting: ts.filter(t => !t.done && t.waits.some(d => !plan.decisions[d]?.agreed)).length }; });
  const lines = [
    { what: 'Decisions agreed', ok: !undecided.length, detail: undecided.length ? `${undecided.length} still recommended only: ${undecided.join(', ')}` : 'all' },
    { what: 'No High finding open', ok: !high.length, detail: `${high.length} open` },
    { what: 'No correctness Medium open', ok: !correct.length, detail: `${correct.length} open` },
    { what: 'Every build task done (RR1–RR6)', ok: build.every(t => t.done || t.moved), detail: `${build.filter(t => t.done).length} of ${build.filter(t => !t.moved).length}${build.some(t => t.moved) ? `, ${build.filter(t => t.moved).map(t => t.id).join(', ')} moved out by Zahid` : ''}` },
    { what: 'The plan has no problem', ok: !planProblems(map, plan).length, detail: planProblems(map, plan).join('; ') || 'none' },
    // a scenario may stay known only for a finding the release leaves for later (the keyboard, U5)
    { what: 'ui-check: the full run in both browsers, nothing failing, nothing known for a finding the release must close', ok: uiLine.every(u => u.ran && u.full && !u.gated && !u.failed),
      detail: uiLine.map(u => `${u.t}: ${u.ran ? `${u.failed} failing, ${u.known} known (${u.gated} of them the release's)${u.full ? '' : ', not the full run'}` : 'not run'}`).join('; ') },
    { what: 'Automated audit: 0 High', ok: !!audit && !audit.quick && !audit.findings.some(f => f.sev === 'High'), detail: audit ? `${audit.findings.filter(f => f.sev === 'High').length} High${audit.quick ? ' (quick run only)' : ''}` : 'not run' },
    { what: 'Gate tasks done (RR7: fresh review, Zahid\'s look, the note)', ok: tasks.filter(t => t.milestone === 'RR7').every(t => t.done), detail: `${tasks.filter(t => t.milestone === 'RR7' && t.done).length} of ${tasks.filter(t => t.milestone === 'RR7').length}` },
  ];
  return { ready: lines.every(l => l.ok), lines, milestones };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = release();
  if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    console.log('The reviewer release (docs/TASKS.md)\n');
    for (const m of r.milestones) console.log(`  ${m.m.padEnd(4)} ${String(m.done).padStart(2)} of ${String(m.of).padStart(2)} tasks done${m.moved ? `, ${m.moved} moved out` : ''}${m.waiting ? `, ${m.waiting} waiting on a decision` : ''}`);
    console.log('');
    for (const l of r.lines) console.log(`  ${l.ok ? '✓' : '✗'} ${l.what}: ${l.detail}`);
    console.log(`\n${r.ready ? 'Ready to deploy on Zahid\'s word.' : 'Not ready.'}`);
  }
  process.exit(r.ready ? 0 : 1);
}
