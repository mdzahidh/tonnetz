#!/usr/bin/env node
// The README's pictures, taken anew: bin/shot --readme [name,name…] (all without a name). Each is a state a user can reach, on
// a 1440 × 900 screen at Intermediate, in WebKit, drawn at twice its size; saved under docs/images/. The torus is a short
// animation: the 3D figure of the book, rolled up frame by frame with its own slider (put together with ffmpeg).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';

const OUT = join(ROOT, 'docs', 'images');
const genre = async (pg, name) => { await pg.locator('aside.panel .pane:not([hidden]) details.genre > summary', { hasText: name }).click(); await pg.waitForTimeout(300); };
/** name: the file; at: the address; go: what is clicked first; part: the piece of the screen, else all of it */
const PICTURES = [
  { name: 'key-view', at: '/?row=C_Am7_Dm7.2_G7.2_C_F_G7_C_end#0', go: async pg => { await pg.click('.cslot[data-i="6"]'); await pg.waitForTimeout(500); await pg.locator('.chordbox input.cinput').nth(1).fill('C'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); await pg.locator('button:visible', { hasText: /^Transition$/ }).first().click(); } },
  { name: 'songs', at: '/#9m', go: async pg => { await pg.click('.keyname'); await pg.waitForTimeout(400); const g = pg.locator('aside.panel .pane:not([hidden]) details.genre').first(); await g.locator('.prow', { hasText: 'Stairway' }).locator('.takeb').click(); await pg.waitForTimeout(400); if (!(await pg.locator('.cslot').first().isVisible())) await pg.locator('button:visible', { hasText: /^Composer/ }).first().click(); await pg.waitForTimeout(600); await pg.locator('aside.panel details.genre[open]').evaluate(e => e.scrollIntoView({ block: 'start' })); } },
  { name: 'composer', at: '/?row=x2_C_G_Am_F_end_Dm7.3h_G7.4h_Cmaj7_Am7#0', go: async pg => { await pg.click('.cslot[data-i="5"]'); await pg.waitForTimeout(500); await pg.click('.cg-view [aria-label^="More"]'); } },
  { name: 'blues-view', at: '/?view=blues&row=A7_D7_A7_A7_D7_D7_A7_A7_E7_D7_A7_E7&feel=shuffle&chord=A7&to=D7#A' },
  { name: 'book-view', at: '/?kb=book:ch24#0', go: async pg => { await pg.locator('.book-fig-shared-tritone, .book-fig:has-text("D♭7")').first().evaluate(e => e.scrollIntoView({ block: 'center' })); } },
];

async function torus(pg, base) {
  const dir = mkdtempSync(join(tmpdir(), 'torus-')); await pg.goto(base + '/?kb=circle#0'); const c = pg.locator('.book-fig-torus canvas').first(); await c.waitFor(); await pg.waitForTimeout(1500);
  const FRAMES = 60, ease = x => x * x * (3 - 2 * x);
  for (let i = 0; i <= FRAMES; i++) {
    await pg.locator('.book-fig-torus input[type=range]').evaluate((e, v) => { e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); }, Math.round(1000 * ease(i / FRAMES)));
    await pg.waitForTimeout(60); await c.screenshot({ path: join(dir, `f${String(i).padStart(3, '0')}.png`) });
  }
  // held flat for a moment, rolled up, held as a torus, and back
  const file = join(OUT, 'torus.gif');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '18', '-i', join(dir, 'f%03d.png'), '-filter_complex',
    '[0:v]scale=760:-1:flags=lanczos,split[a][b];[b]reverse[r];[a]tpad=start_mode=clone:start_duration=1:stop_mode=clone:stop_duration=2[f];[f][r]concat=n=2:v=1,split[x][y];[x]palettegen=max_colors=128[p];[y][p]paletteuse=dither=none:diff_mode=rectangle', file]);
  return file;
}

export async function readmePictures(playwright, base, only) {
  const browser = await playwright.webkit.launch(), page = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' }); await c.addInitScript(() => localStorage.setItem('tonnetz-tour', '1')); return c.newPage(); };
  const told = f => console.log(`${f}  ${Math.round(statSync(f).size / 1024)} KB`), wanted = n => !only.length || only.includes(n);
  for (const p of PICTURES.filter(p => wanted(p.name))) {
    const pg = await page(), file = join(OUT, p.name + '.png'); pg.setDefaultTimeout(8000); await pg.goto(base + p.at); await pg.waitForSelector('.mapwrap svg'); await pg.click('button[data-level="intermediate"]'); await pg.waitForTimeout(900);
    if (p.go) await p.go(pg); await pg.waitForTimeout(700); await pg.mouse.move(720, 2); await pg.waitForTimeout(300); await pg.screenshot({ path: file }); told(file); await pg.close();
  }
  if (wanted('torus')) told(await torus(await page(), base));
  await browser.close();
}
