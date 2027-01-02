#!/usr/bin/env node
// The README's pictures, taken anew: bin/shot --readme [name,name…] (all without a name). Each is a state a user can reach, on
// a 1440 × 900 screen at Intermediate, in WebKit, drawn at twice its size; saved under docs/images/. Three are
// animated, each a figure of the book: a string, and the two in 3D, taken frame by frame (needs ffmpeg, and cwebp and img2webp from libwebp).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';

const OUT = join(ROOT, 'docs', 'images');
const genre = async (pg, name) => { await pg.locator('aside.panel .pane:not([hidden]) details.genre > summary', { hasText: name }).click(); await pg.waitForTimeout(300); };
/** name: the file; at: the address; go: what is clicked first; part: a piece of the screen, else all of it */
const PICTURES = [
  { name: 'connected', at: '/?row=C_Em7_Fmaj7_Fm6_C_A7_Dm7.2_G7.2_C_end#0', go: async pg => { await pg.click('.cslot[data-i="3"]'); } },
  { name: 'transition', at: '/?row=C_Am7_Dm7.2_G7.2_C_F_G7_C_end#0', go: async pg => { await pg.click('.cslot[data-i="6"]'); await pg.waitForTimeout(500); await pg.locator('.chordbox input.cinput').nth(1).fill('C'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); await pg.locator('button:visible', { hasText: /^Transition$/ }).first().click(); await pg.locator('button:visible', { hasText: /^Composer/ }).first().click(); await pg.waitForTimeout(500); }, part: { x: 20, y: 130, width: 1402, height: 758 } },
  { name: 'songs', at: '/#9m', go: async pg => { await pg.click('.keyname'); await pg.waitForTimeout(400); const g = pg.locator('aside.panel .pane:not([hidden]) details.genre').first(); await g.locator('.prow', { hasText: 'Stairway' }).locator('.takeb').click(); await pg.waitForTimeout(400); if (!(await pg.locator('.cslot').first().isVisible())) await pg.locator('button:visible', { hasText: /^Composer/ }).first().click(); await pg.waitForTimeout(600); await pg.locator('aside.panel details.genre[open]').evaluate(e => e.scrollIntoView({ block: 'start' })); } },
  { name: 'composer', at: '/?row=x2_C_G_Am_F_end_Dm7.3h_G7.4h_Cmaj7_Am7#0', go: async pg => { await pg.click('.cslot[data-i="5"]'); await pg.waitForTimeout(500); await pg.click('.cg-view [aria-label^="More"]'); } , part: { x: 20, y: 130, width: 1024, height: 516 } },
  { name: 'blues-view', at: '/?view=blues&row=A7_D7_A7_A7_D7_D7_A7_A7_E7_D7_A7_E7&feel=shuffle&chord=A7&to=D7#A' },
];

/** the two moving pictures: a figure of the book, its slider taken from place to place, with a line under it saying what is seen. They
 *  are animated pictures and not films, since GitHub plays no film by itself in a README. One step: what is said, the slider's
 *  place at its end, how long it takes to get there, and how long it is held there, in seconds */
const LOOPS = [
  { name: 'torus', at: '/?kb=circle#0', fig: '.book-fig-torus', ease: true, steps: [
    ['The map, flat: 5ths to the right, major 3rds up', 0, 0, 1.4],
    ['Top and bottom rows are the same notes: it rolls into a tube', 500, 2.6, 0.9],
    ['The two ends of the tube are the same notes too', 760, 1.6, 0],
    ['A torus: every note and every chord, and no edge anywhere', 1000, 1.8, 2.2],
    ['And flat again', 0, 2.2, 0]] },
  { name: 'map-on-neck', at: '/?kb=book:ch08#0', fig: '.book-fig-tape', steps: [
    ['The map, and the neck of a guitar', 0, 0, 1.2],
    ['Turn the map over, as you turn a page', 100, 1.6, 0.5],
    ['Tuned all in 4ths, it goes on the neck like tape', 200, 3.4, 0.2],
    ['Tuned all in 4ths, it goes on the neck like tape', 700, 5.6, 0.2],
    ['The map turns back: 5ths to the right, major 3rds up', 800, 3.4, 0.6],
    ['Up a 4th at each string: the same fret', 900, 1.8, 0.8],
    ['Up a major 3rd: one fret back', 1000, 1.8, 0.8],
    ['Up a 5th: two frets on', 1100, 1.5, 0.8],
    ['Two triangles of the map: A and F♯m', 1200, 0.8, 0.7],
    ['Strings 1 and 2, tuned as a guitar has them: E and B', 1300, 2.2, 0.8],
    ['Now one fret further, from string 3 to string 2: by 4ths', 1400, 1.8, 0.8],
    ['… by major 3rds', 1500, 1.8, 0.8],
    ['… and by 5ths. One rule for the whole neck', 1600, 1.6, 1.8]] },
];
const WIDE = 760, FPS = 15;
/** the frames, each with its time in milliseconds, as one moving picture that begins again */
function moving(name, dir, frames) {
  const file = join(OUT, `${name}.webp`); for (const [f] of frames) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-vf', `scale=${WIDE}:-2:flags=lanczos`, f.replace('.png', '-s.png')]);
  execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '60', '-m', '6', ...frames.flatMap(([f, ms]) => ['-d', String(Math.round(ms)), f.replace('.png', '-s.png')]), '-o', file], { stdio: 'ignore' });
  console.log(`  ${frames.length} frames, ${(frames.reduce((t, x) => t + x[1], 0) / 1000).toFixed(1)} s, in ${dir}`); return file;
}
async function loop(pg, base, { name, at, fig, steps, ease }) {
  const dir = mkdtempSync(join(tmpdir(), `${name}-`)), smooth = x => (ease ? x * x * (3 - 2 * x) : x); await pg.goto(base + at); await pg.locator(`${fig} canvas`).waitFor(); await pg.click('button[data-level="intermediate"]'); await pg.waitForTimeout(800);
  await pg.addStyleTag({ content: `${fig} .book-space-ctl { display: none !important; } ${fig} .readme-says { margin: 0; padding: 10px 4px 12px; text-align: center; white-space: nowrap; font: 600 16px/1.3 Inter, system-ui, sans-serif; color: var(--ink); background: var(--map-bg); } ${fig} .book-space { background: var(--map-bg); } ${fig} .book-space > canvas { border-radius: 0 !important; }` });
  await pg.locator(`${fig} .book-space`).evaluate(e => { const p = document.createElement('p'); p.className = 'readme-says'; e.append(p); }); const box = pg.locator(`${fig} .book-space`), frames = []; let was = 0;
  const shoot = async (says, v, ms) => { await pg.evaluate(([fig, says, v]) => { document.querySelector(`${fig} .readme-says`).textContent = says; const e = document.querySelector(`${fig} input[type=range]`); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); }, [fig, says, v]); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const f = join(dir, `f${String(frames.length).padStart(4, '0')}.png`); await box.screenshot({ path: f }); frames.push([f, ms]); };
  for (const [says, to, secs, hold] of steps) { const n = Math.round(secs * FPS); for (let i = 1; i <= n; i++) await shoot(says, Math.round(was + (to - was) * smooth(i / n)), 1000 / FPS); if (hold) { if (n) frames[frames.length - 1][1] += hold * 1000; else await shoot(says, to, hold * 1000); } was = to; }
  return moving(name, dir, frames);
}

/** the book's first figure: a string drawn aside, let go, and swinging, on a clock moved on by hand, and shown slowed so that its ways are seen */
async function string(pg, base) {
  const dir = mkdtempSync(join(tmpdir(), 'string-')), frames = []; await pg.clock.install(); await pg.goto(base + '/?kb=book:ch01#0'); const fig = pg.locator('div.book-fig-string').first(); await pg.clock.runFor(3000); await fig.waitFor();
  await pg.addStyleTag({ content: 'div.book-fig-string { padding: 12px 10px; background: var(--map-bg); } .book-fig-string .book-controls { display: none !important; } .book-fig-string .readme-says { margin: 0; padding: 16px 0 4px; text-align: center; white-space: nowrap; font: 600 16px/1.3 Inter, system-ui, sans-serif; color: var(--ink); }' });
  await fig.evaluate(e => { const p = document.createElement('p'); p.className = 'readme-says'; p.textContent = 'One string, swinging in many ways at once'; e.append(p); e.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(500); await pg.clock.pauseAt(await pg.evaluate(() => Date.now() + 1000));
  const b = await fig.locator('svg').first().boundingBox(), x = b.x + b.width * 0.24, y = b.y + b.height / 2, shoot = async ms => { const f = join(dir, `f${String(frames.length).padStart(4, '0')}.png`); await fig.screenshot({ path: f, animations: 'allow' }); frames.push([f, ms]); };
  await shoot(500); await pg.mouse.move(x, y); await pg.mouse.down(); for (let i = 1; i <= 10; i++) { await pg.mouse.move(x, y - 5 * i); await pg.clock.runFor(67); await shoot(67); } frames[frames.length - 1][1] = 500; await pg.mouse.up();
  for (let i = 0; i < 70; i++) { await pg.clock.runFor(26); await shoot(60); }
  return moving('string', dir, frames);
}

export async function readmePictures(playwright, base, only) {
  const browser = await playwright.webkit.launch(), page = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' }); await c.addInitScript(() => localStorage.setItem('tonnetz-tour', '1')); return c.newPage(); };
  const told = f => console.log(`${f}  ${Math.round(statSync(f).size / 1024)} KB`), wanted = n => !only.length || only.includes(n);
  for (const p of PICTURES.filter(p => wanted(p.name))) {
    const pg = await page(), file = join(OUT, p.name + '.webp'), raw = join(mkdtempSync(join(tmpdir(), 'picture-')), 'p.png'); pg.setDefaultTimeout(8000); await pg.goto(base + p.at); await pg.waitForSelector('.mapwrap svg'); await pg.click('button[data-level="intermediate"]'); await pg.waitForTimeout(900);
    if (p.go) await p.go(pg); await pg.waitForTimeout(700); await pg.mouse.move(720, 2); await pg.waitForTimeout(300); await pg.screenshot({ path: raw, ...(p.part ? { clip: p.part } : {}) }); execFileSync('cwebp', ['-quiet', '-q', '86', '-m', '6', '-sharp_yuv', raw, '-o', file]); told(file); await pg.close();
  }
  for (const l of LOOPS.filter(l => wanted(l.name))) told(await loop(await page(), base, l));
  if (wanted('string')) told(await string(await page(), base));
  await browser.close();
}
