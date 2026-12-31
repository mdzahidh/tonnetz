#!/usr/bin/env node
// Look at the app: bin/shot [address] [--name n] [--level beginner|intermediate|advanced] [--phone] [--size WxH] [--click selector[,selector…]] [--wait ms]
//   [--right selector] (a right click, after the clicks) [--keys text] (typed last, where the cursor is)
//   [--type text] (types a chord or notes in the Chord box, as a user does: "C Db D", "G7/C#")
//   --readme [name,name…]: the README's pictures instead, taken anew (readme-pictures.mjs)
// Serves the working tree, opens the address (default "/", e.g. "/?chord=G7#9m" or "/?view=blues") in WebKit and in
// Chromium, light and dark, and saves four pictures under .ui-check/shots/. Every change to the screen is looked
// at this way before it is called done (CLAUDE.md, AGENTS.md).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { ROOT, TARGETS } from './lib.mjs';

const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf('--' + n); return i < 0 ? null : argv[i + 1]; };
const flags = new Set(['name', 'level', 'size', 'click', 'type', 'wait', 'keys', 'right']), address = argv.find((a, i) => !a.startsWith('--') && !flags.has((argv[i - 1] || '').slice(2))) || '/';
const phone = argv.includes('--phone'), [w, h] = (opt('size') || (phone ? '390x844' : '1440x900')).split('x').map(Number);
const name = opt('name') || (address.replace(/[^a-z0-9♭♯]+/gi, '-').replace(/^-|-$/g, '') || 'home') + (opt('type') ? '-' + opt('type').replace(/[^a-z0-9♭♯#]+/gi, '_') : '') + (opt('level') ? '-' + opt('level') : '') + (phone ? '-phone' : '');
const port = await new Promise(res => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const base = `http://127.0.0.1:${port}`, server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-server.pid); } catch { /* already gone */ } }); process.on('SIGINT', () => process.exit(130));
for (let i = 0; ; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } if (i > 100) { console.error('the server did not start'); process.exit(2); } await new Promise(r => setTimeout(r, 150)); }

if (argv.includes('--readme')) { const { readmePictures } = await import('./readme-pictures.mjs'); await readmePictures(await import('playwright'), base, (opt('readme') || '').split(',').filter(Boolean)); process.exit(0); }
const playwright = await import('playwright'), dir = join(ROOT, '.ui-check', 'shots'); mkdirSync(dir, { recursive: true });
for (const target of TARGETS) {
  const browser = await playwright[target].launch();
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, isMobile: phone && target !== 'firefox', hasTouch: phone });
    await ctx.addInitScript(() => localStorage.setItem('tonnetz-tour', '1'));   // (the offer of the tour lies over the map)
    const page = await ctx.newPage();
    await page.goto(base + (address.startsWith('/') ? address : '/' + address)); await page.waitForSelector('svg.map, .mapwrap svg');
    if (opt('level')) await page.click(`button[data-level="${opt('level')}"]`);
    if (opt('type')) { await page.fill('#chord-in', opt('type')); await page.waitForTimeout(100); }
    // clicks in turn, each followed by the wait (an animation to finish: the circle of fifths takes ~6 s)
    for (const c of (opt('click') || '').split(',').filter(Boolean)) { await page.locator(c).first().click(); await page.waitForTimeout(+(opt('wait') || 400)); }
    if (opt('right')) await page.locator(opt('right')).first().click({ button: 'right', force: true });
    if (opt('keys')) await page.keyboard.type(opt('keys'));
    await page.waitForTimeout(400);
    const file = join(dir, `${name}-${target}-${scheme}.png`); await page.screenshot({ path: file });
    console.log(file); await ctx.close();
  }
  await browser.close();
}
process.exit(0);
