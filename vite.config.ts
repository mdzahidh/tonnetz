/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, configDefaults } from 'vitest/config';
// the version and commit a feedback report names (src/view/feedback.ts)
const sha = (() => { try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } })();
const build = [JSON.parse(readFileSync('package.json', 'utf8')).version, sha].filter(Boolean).join('+');
// served from https://<user>.github.io/tonnetz/
// (the tests leave out .claude/: other sessions' working copies live there)
// The app starts only when its styles are in (LAYOUT-22). Safari runs a module without waiting for a style sheet that comes late, and what
// the start then measures is of an unstyled page. A plain script does wait for the sheets above it, in every browser, and a module
// for the whole page to be read: so the sheets go first, then a script that does nothing. (A sheet that fails lets it go on.)
// Not an `await` in the app: the build then cuts it into twenty files, 8 KB more to load.
const stylesFirst = { name: 'styles-first', transformIndexHtml: { order: 'post' as const, handler: (html: string, { bundle }: { bundle?: object }) => {
  const sheets = html.match(/ *<link rel="stylesheet"[^>]*>\n/g) ?? [];
  if (bundle && !sheets.length) throw new Error('styles-first: no style sheet found in the page');
  return sheets.length ? sheets.reduce((h, l) => h.replace(l, ''), html).replace(/ *<script type="module"/, m => sheets.join('') + '  <script>0</script>\n' + m) : html; } } };
// The articles go to the reader without their authors' notes (<!-- … -->: sources, what is left to check), which no page shows
// (?head: an article's head alone, its title and summary, which is all the page itself needs: src/view/kbData.ts)
const noNotes = { name: 'no-notes', enforce: 'pre' as const, load(id: string) { const m = /^(.*\/src\/kb\/[^/]+\.md)\?(raw|head)$/.exec(id); if (!m) return null;
  const text = readFileSync(m[1], 'utf8').replace(/<!--[\s\S]*?-->/g, ''); return `export default ${JSON.stringify(m[2] === 'raw' ? text : text.match(/^---\n[\s\S]*?\n---/)?.[0] ?? '')}`; } };
export default defineConfig({ base: './', plugins: [noNotes, stylesFirst], define: { __BUILD__: JSON.stringify(build) }, test: { testTimeout: 240000,   // (the sweeps over 24 keys, side by side, outlast the usual 5 s on a busy machine)
  exclude: [...configDefaults.exclude, '.claude/**'] } });
