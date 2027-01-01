// What a change touches, and so which checks it needs (bin/test --changed, bin/ui-check --changed). Plain code: it
// costs no model tokens to decide, and runs only what can fail.
//
//   pure      a module with no page in it (src/core, src/models, the pure view modules): its unit tests; the locked checks too
//             when it is in src/core
//   wiring    a module that builds the page (it touches document, or draws with H/S): the UI smoke scenarios
//   drawing   styles and SVG drawing: the smoke scenarios in Safari's engine as well (WebKit draws differently)
//   kb        an article or a book chapter: the knowledge-base and book tests, the text snapshot, the article scenario
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT } from './lib.mjs';

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
/** the files changed against a commit (default: the last one), with the new files not yet added */
export function changedFiles(ref = 'HEAD') {
  const tracked = git('diff', '--name-only', ref).split('\n'), fresh = git('ls-files', '--others', '--exclude-standard').split('\n');
  return [...new Set([...tracked, ...fresh])].filter(f => f && existsSync(`${ROOT}/${f}`));
}
const DRAWING = /(^src\/view\/style\.css$|^index\.html$|^src\/view\/(mapView|svg|neck\w*|chordShapes|diagram\w*)\.ts$)/;
const touchesPage = f => /\.ts$/.test(f) && /document\.|from '\.\/svg'|HTMLElement|SVGElement/.test(readFileSync(`${ROOT}/${f}`, 'utf8'));
/** the kinds of change in a list of files */
export function classify(files) {
  const k = { pure: [], wiring: [], drawing: [], kb: [], core: false, physics: false, tests: [], process: [], other: [] };
  for (const f of files) {
    if (f.startsWith('src/core/')) { k.pure.push(f); k.core = true; if (f === 'src/core/physics.ts') k.physics = true; }
    else if (f.startsWith('src/kb/') || /^src\/book\/.*\.md$/.test(f)) k.kb.push(f);   // (the book's chapters are text too: UX.9)
    else if (DRAWING.test(f)) k.drawing.push(f);
    else if (f.startsWith('src/')) (touchesPage(f) ? k.wiring : k.pure).push(f);
    else if (f.startsWith('tests/')) k.tests.push(f);
    else if (f.startsWith('tools/') || f.startsWith('bin/')) k.process.push(f);
    else k.other.push(f);
  }
  return k;
}
/** the UI scenarios a change needs, and in which browsers: none for a change of pure code or text alone (its unit
 *  tests and the in-process sweep hold it); the smoke set for wiring; WebKit too for drawing */
export function uiPlan(files, cfg) {
  // (cfg: audit.json, whose ui_smoke is { comment, scenarios })
  const k = classify(files), smoke = cfg.ui_smoke?.scenarios ?? [];
  const scenarios = new Set();
  if (k.wiring.length || k.drawing.length) smoke.forEach(s => scenarios.add(s));
  if (k.kb.length) scenarios.add('kb-articles');
  // a scenario file changed: the scenarios it now holds are run where they changed (the caller names them with --only)
  return { kinds: k, scenarios: [...scenarios], browsers: k.drawing.length ? ['webkit', 'chromium'] : ['chromium'] };
}
