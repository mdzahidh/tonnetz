/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, configDefaults } from 'vitest/config';
// the version and commit a feedback report names (src/view/feedback.ts)
const sha = (() => { try { return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } })();
const build = [JSON.parse(readFileSync('package.json', 'utf8')).version, sha].filter(Boolean).join('+');
// served from https://<user>.github.io/tonnetz/
// (the tests leave out .claude/: other sessions' working copies live there)
export default defineConfig({ base: './', define: { __BUILD__: JSON.stringify(build) }, test: { testTimeout: 240000,   // (the sweeps over 24 keys, side by side, outlast the usual 5 s on a busy machine)
  exclude: [...configDefaults.exclude, '.claude/**'] } });
