import { readFileSync } from 'node:fs';
// The ui-check scenarios: each walks one feature the way a user would, in a real browser, and says in plain
// words what the user does and sees. A scenario verifies a requirement (docs/REQUIREMENTS.md links it by name).
// One that fails today because of a finding already in the register (audits/FINDINGS.md) names it in `finding`:
// it is then reported as known, not as a new failure, until the finding is fixed.
//
// A scenario gets `t`: t.open(path, {viewport, mobile}) → a fresh page; t.cfg (audit.json); t.sweep() → every
// chord panel of the swept keys at the three levels; t.rule(text) records a UI-rule finding; t.full.
export const DESKTOP = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };
const check = (ok, msg) => { if (!ok) throw new Error(msg); };
// F62: opened from the map's book icon on a wide screen, the book floats, its contents behind a tab: show them first
const toc = async p => { await p.waitForSelector('aside.kb:not([hidden])', { timeout: 5000 }).catch(() => {}); const t = p.locator('.kb-tabs .kb-tab', { hasText: 'Contents' }); if (await t.isVisible().catch(() => false)) await t.click(); };
const some = (list, n = 4) => list.slice(0, n).join(' · ') + (list.length > n ? ` … (${list.length})` : '');
/** a new key slides the view across the plane (F34): wait till it is there */
const slid = async pg => { await pg.waitForTimeout(60); await pg.waitForFunction(() => !document.querySelector('.mapwrap svg.sliding'), null, { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(100); };
const panelText = pg => pg.evaluate(() => document.querySelector('aside.panel').innerText);
/** the chord named in the panel's title, without the chord type written after it */
const title = pg => pg.evaluate(() => document.querySelector('aside.panel h2')?.firstChild?.textContent.trim() ?? '');
// the shape the neck draws for a chord typed in a key, in the box-th box from the nut ('x32010'; why not, if it cannot)
const neckShape = async (t, key, typed, box) => {
  const pg = await t.open(`/#${key}`); await type(pg, typed); await pg.waitForTimeout(150);
  if (!(await pg.locator('.dock-body g.boxlab:not(.all)').nth(box).click({ timeout: 2000 }).then(() => true, () => false))) return 'its box cannot be picked';
  await pg.waitForTimeout(150);
  return pg.evaluate(() => { const fr = [null, null, null, null, null, null];
    for (const t of document.querySelectorAll('.dock-body g.sc-note:not(.tri):not(.again) > title')) { const m = t.textContent.match(/\(string (\d), fret (\d+)\)/); if (m) fr[6 - +m[1]] = +m[2]; }
    return fr.map(f => (f === null ? 'x' : String(f))).join(fr.some(f => f > 9) ? '-' : ''); });
};
/** the address that opens the page with its song, as "Copy a link to it" makes it (`short-address` presses that): the song is in the browser's storage, not in the address (F284) */
const linkTo = pg => pg.evaluate(() => { const u = new URL(location.href), q = u.searchParams, s = JSON.parse(sessionStorage.getItem('tonnetz-row') || 'null'); if (q.has('row') || !s?.row) return u.href;
  q.set('row', s.row); if (s.meter === 3) q.set('meter', '3'); if (s.bpm !== 92) q.set('bpm', s.bpm); if (s.strum !== 'usual') q.set('strum', s.strum); if (s.shuffle) q.set('feel', 'shuffle'); return u.href; });
const type = async (pg, s) => { await pg.fill('#chord-in', ''); await pg.fill('#chord-in', s); await pg.waitForTimeout(40); };
/** the card of the chord chosen on the neck, opened by its arrow (F228) */
const cardOn = async pg => { if (await pg.locator('.card-host .chord-card').count()) return; await pg.click('.pc-open.on'); await pg.waitForSelector('.card-host .chord-card'); };
/** what is done with the chord chosen in the Composer: its menu, by the arrow on it, then a line of it or one of a row's two buttons (F240) */
const onChord = async (pg, what) => { const m = pg.locator('.ctx-menu'); if (!await m.count()) await pg.click('.cmore'); const step = m.locator(`[aria-label^="${what}"]`); if (await step.count()) await step.click(); else await m.locator('button', { hasText: what }).first().click(); await pg.waitForTimeout(150); };
/** a chord of the Composer chosen, whether it was already or not (a click on the one chosen lets it go, F267) */
const choose = async (pg, slot) => { if (await pg.locator('.ctx-menu').count()) await pg.keyboard.press('Escape'); const k = await slot.getAttribute('class'); if (!/\bsel\b/.test(k) || /\baside\b/.test(k)) await slot.click(); };
/** one of the songs kept, opened from the Songs menu by its name (DO-40) */
const openSong = async (pg, called) => { await pg.click('.cbar .csongs'); await pg.locator('.csong [role=menuitem]', { hasText: called }).first().click(); await pg.waitForTimeout(400); };
/** how long the chord chosen is, in beats */
const beatsOf = async pg => (await pg.getAttribute('.cslot.sel[role=option]', 'aria-label')).match(/(\d+) beat/)[1];
/** runs in the page before the app starts: counts redraws and timers, and notes when the map is first drawn */
const COUNT = () => { window.__p = { raf: 0, timers: 0, drawn: 0 };
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(now => { window.__p.raf++; f(now); });
  for (const n of ['setTimeout', 'setInterval']) { const o = window[n].bind(window); window[n] = (f, ...a) => o((...x) => { window.__p.timers++; return typeof f === 'function' ? f(...x) : undefined; }, ...a); }
  new MutationObserver((_, o) => { if (document.querySelector('svg.map g.tri')) { window.__p.drawn = performance.now(); o.disconnect(); } }).observe(document, { childList: true, subtree: true }); };

// the sweep's chords, spelling helpers and checks are shared with the in-process sweep (tests/panels.test.ts)
import { LEVELS, MAJ, MIN, duplicates, jargonIn, lostAtHigher, notHome, oddSpellings, panelWhere as where, pcOf, played, rootOf, up } from '../sweepList.mjs';
export { pcOf, rootOf };

/** Every chord panel of the swept keys, at the three levels: what the sweep scenarios read. */
export async function sweep(t) {
  const first = await t.open('/');
  const keys = (await first.$$eval('header button[data-r][data-k]', els => els.map(e => ({ r: e.dataset.r, k: e.dataset.k, label: e.textContent.trim() }))))
    .filter(k => t.full || t.cfg.sweep_keys_sample.includes(k.label));
  // the keys in four groups, each walked on its own page at once; the panels read are joined back in key order
  const parts = [0, 1, 2, 3].map(j => keys.filter((_, i) => i % 4 === j)).filter(g => g.length);
  const read = await Promise.all(parts.map(async (g, j) => walk(j ? await t.open('/') : first, g)));
  const byKey = new Map(read.flat().map(x => [x.key, []])); for (const x of read.flat()) byKey.get(x.key).push(x);
  const out = keys.flatMap(k => byKey.get(k.label) ?? []);
  check(out.length > 0, 'the sweep read no panel'); return out;
}
async function walk(pg, keys) {
  const out = [];
  for (const key of keys) {
    await pg.click(`header button[data-r="${key.r}"][data-k="${key.k}"]`);
    const tonic = key.k === 'm' ? key.label.slice(0, -1) : key.label;
    for (const lv of LEVELS) {
      await pg.click(`button[data-level=${lv}]`);
      for (const [i, [steps, semis, sym]] of (key.k === 'm' ? MIN : MAJ).entries()) {
        // the key's own chords spelled from its scale (F𝄪° in G♯ minor); one from outside as players write it (A, not B𝄫)
        const own = i < (key.k === 'm' ? 16 : 14), chord = (own ? up(tonic, steps, semis) : played(up(tonic, steps, semis))) + sym; await pg.fill('#chord-in', ''); await pg.fill('#chord-in', chord); await pg.waitForTimeout(15);
        out.push({ key: key.label, lv, chord, tonic: i === 0, ...await pg.evaluate(() => { const p = document.querySelector('aside.panel');
          return { text: p.innerText, err: document.querySelector('.cerr')?.textContent || '', rows: [...p.querySelectorAll('section')].flatMap(s => {
            const sec = s.querySelector('h3')?.textContent.trim() || ''; return [...s.querySelectorAll('.mrow, .mchip')].map(r => ({ sec, name: (r.querySelector('.mhead b') || r).textContent.trim() })); }) }; }) });
      }
    }
  }
  return out;
}

/** the right panel folded for good, so that the floating panel leaves the neck's right free */
const foldPanel = async pg => { if (await pg.$('.rightcol.folded')) await pg.click('.rc-fold'); await pg.click('.rc-fold'); await pg.waitForSelector('.rightcol.folded'); await pg.waitForTimeout(150); };
/** the close buttons on screen: shared or not, their width and their icon's */
const closes = pg => pg.evaluate(() => [...document.querySelectorAll('button[aria-label^="Close"]')].filter(e => e.getClientRects().length)
  .map(e => ({ label: e.getAttribute('aria-label'), shared: e.classList.contains('x-close'), w: Math.round(e.getBoundingClientRect().width), icon: Math.round(e.querySelector('svg')?.getBoundingClientRect().width ?? 0) })));

/** the panel's lists opened whole ("N more") */
const openLists = pg => pg.evaluate(() => document.querySelectorAll('aside.panel .mmore').forEach(b => b.click()));
export const SCENARIOS = [
  { name: 'first-load', does: 'Open the app: it is named Tonnetz, "where songs find their harmony"; the map of C major is drawn, the 24 keys and three levels are offered, nothing errors, and nothing is loaded from another site.',
    async run(t) { const pg = await t.open('/');
      check(await pg.$$eval('.mapwrap svg g.tri', e => e.length) >= 20, 'the map has fewer than 20 chords');
      check(await pg.$$eval('header button[data-r][data-k]', e => e.length) === 24, 'the header does not offer 24 keys');
      check(await pg.evaluate(() => document.body.dataset.level) === 'intermediate', 'the level does not start at Intermediate');
      check((await pg.getAttribute('svg.fd.neck', 'aria-label')).includes('The C major neck'), 'the neck is not titled C major');
      check((await pg.textContent('header h1')).trim() === 'Tonnetz' && await pg.title() === 'Tonnetz', 'the app is not named Tonnetz in the header and the title');
      check((await pg.textContent('header .tagline')).trim() === 'where songs find their harmony', 'no subtitle beside the name');
      check(!/\bHarmonica\b/.test(await pg.textContent('body')), 'the old name "Harmonica" is on screen'); } },

  { name: 'first-step', finding: 'U2', does: 'On a first visit the map opens with nothing written over it; the header has no banner, only the level switch and, spelled out under it, Contribute and Send feedback. The details panel, opened, says to click a chord or a note.',
    async run(t) { const pg = await t.open('/'), bad = [];
      if (/Click one\./.test(await pg.textContent('.mapwrap'))) bad.push('a hint is written over the map');
      const says = (await pg.locator('.hd-tools').innerText()).split(/\n+/).map(x => x.trim()).filter(Boolean).join('|'); if (says !== 'Beginner|Intermediate|Advanced|Demo|Send feedback') bad.push(`the header says ${says}`);
      await pg.click('.rightcol .rc-fold'); await pg.waitForTimeout(200);
      if (!/Click on a chord or a note/.test(await pg.textContent('aside.panel'))) bad.push('the panel does not say what to click');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'map-title', finding: 'F100', does: 'The map names its home at one place, in its top row: C major, A minor, D♭ major, Blues in A, the same on the circle of fifths, on a laptop too, with nothing over the name. On a 1440 × 900 screen no note of the key\'s part and no button is under another. With Dm picked and its move to G shown, drag the map away and press the C button, already the key: the view comes back to C\'s own part, Dm still picked and the move still shown.',
    async run(t) { const bad = [], Q = (r, k) => `header button[data-r="${r}"][data-k="${k}"]`;
      const title = pg => pg.evaluate(() => { const e = document.querySelector('.map-title'), r = e.getBoundingClientRect(), hits = [...document.querySelectorAll('.mapwrap button')].filter(b => { if (e.contains(b)) return false; const q = b.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
        return { text: e.textContent, x: Math.round(r.left), y: Math.round(r.top), seen: r.width > 0, over: hits.map(b => b.getAttribute('aria-label') || b.textContent) }; });
      for (const [w, h] of [[1440, 900], [1366, 650], [1280, 720]]) { const at = `${w}×${h}`, pg = await t.open('/#0', { viewport: { width: w, height: h } }); await pg.waitForTimeout(1200); const a = await title(pg);
        if (!a.seen || a.text !== 'C major' || a.over.length) bad.push(`${at}: the title reads "${a.text}"${a.seen ? '' : ', unseen'}${a.over.length ? `, under ${a.over.join(', ')}` : ''}`);
        for (const [r, k, want] of [[9, 'm', 'A minor'], [1, '', 'D♭ major']]) { await pg.click(Q(r, k)); await pg.waitForTimeout(100); const b = await title(pg); if (b.text !== want || b.x !== a.x || b.y !== a.y) bad.push(`${at}: "${b.text}" at ${b.x}, ${b.y}, not "${want}" at ${a.x}, ${a.y}`); }
        await pg.context().close(); }
      const bl = await t.open('/?view=blues'); if ((await title(bl)).text !== 'Blues in A') bad.push('the Blues view is not titled Blues in A');
      const pg = await t.open('/?chord=Dm#0'); await pg.waitForTimeout(500);
      const state = () => pg.evaluate(() => ({ vb: document.querySelector('svg.map').getAttribute('viewBox').split(' ').map(Number), at: (r => [r.left, r.top])([...document.querySelectorAll('svg.map g.note:not(.rep)')].find(g => /\(1\)/.test(g.textContent)).querySelector('circle').getBoundingClientRect()), sel: document.querySelectorAll('svg.map g.sel line').length, arrows: [...document.querySelectorAll('svg.map g.trans path')].filter(p => p.getAttribute('marker-end')).length, panel: document.querySelector('.panel').textContent.slice(0, 2), card: !!document.querySelector('.line-card') }));
      const v0 = await state(); await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(900); const s0 = { ...await state(), vb: v0.vb }; await pg.mouse.move(500, 420); await pg.mouse.down(); await pg.mouse.move(250, 330, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(200);
      if (Math.abs((await state()).vb[0] - s0.vb[0]) < 1) bad.push('the drag did not move the map');
      await pg.click(Q(0, '')); await pg.waitForTimeout(700); const s1 = await state();
      // (the same picture: the torus may have been drawn a turn on, so where home stands on the screen, not the view's numbers)
      if (Math.hypot(s1.at[0] - v0.at[0], s1.at[1] - v0.at[1]) > 3) bad.push(`the key's button puts home at ${s1.at.map(Math.round)}, not ${v0.at.map(Math.round)}`);
      if (s1.sel !== s0.sel || s1.arrows !== s0.arrows || s1.panel !== 'Dm' || !s1.card) bad.push('the key\'s button drops the chord or the move');
      // nothing over the key's part
      const under = await pg.evaluate(() => { const bs = [...document.querySelectorAll('.mapwrap > .maptop, .mapwrap > .zoom, .mapwrap > .mapnav')].map(b => b.getBoundingClientRect());
        return [...document.querySelectorAll('svg.map g.note:not(.rep)')].filter(g => { const q = g.querySelector('circle').getBoundingClientRect(); return bs.some(b => b.left < q.right - 3 && b.right > q.left + 3 && b.top < q.bottom - 3 && b.bottom > q.top + 3); }).map(g => g.textContent.trim()); });
      if (under.length) bad.push(`under the map's top row: ${under.join(', ')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'panel-tabs', finding: 'F116, F117, F118', does: 'The panel starts folded, its tabs Chord/Note and Key down the rail. Press Key: it opens on C major. Pick Dm on the map: Chord/Note comes forward with Dm. Show its move to G, press Key and Chord/Note again: Dm is still picked, the move still shown and its row still pressed. Esc: nothing picked, the key is back; Chord/Note then says what to click. In the Blues the second tab is Blues.',
    async run(t) { const bad = [], pg = await t.open('/#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const txt = () => pg.textContent('aside.panel .pane:not([hidden])'), tabs = () => pg.$$eval('.rc-tab:not([hidden])', e => e.map(x => x.textContent + (x.getAttribute('aria-selected') === 'true' ? '*' : '')).join('|'));
      say(await pg.isVisible('.rightcol.folded [data-tab=home]') && await pg.isVisible('.rightcol.folded [data-tab=pick]'), 'the folded panel shows no tabs');
      await pg.click('[data-tab=home]'); await pg.waitForTimeout(300); say(!await pg.$('.rightcol.folded') && /^C major/.test(await txt()), 'Key does not open the panel on the key');
      await pg.locator('.mapwrap svg g.tri').filter({ hasText: 'Dm' }).first().click({ force: true }); await pg.waitForTimeout(300); say(/^Dm/.test(await txt()) && await tabs() === 'Chord/Note*|Key|Book', `Dm picked: ${await tabs()}, ${(await txt()).slice(0, 12)}`);
      await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(600); await pg.click('[data-tab=home]'); await pg.waitForTimeout(200); say(/^C major/.test(await txt()) && await pg.isVisible('.line-card'), 'Key drops the move');
      await pg.click('[data-tab=pick]'); await pg.waitForTimeout(200); say(/^Dm/.test(await txt()) && await pg.getAttribute('[data-move="out|G"]', 'aria-pressed') === 'true', 'Chord/Note is not as it was left');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); await pg.click('.rc-fold'); await pg.waitForTimeout(200); say(/^C major/.test(await txt()), 'with nothing picked the key is not back');
      await pg.click('[data-tab=pick]'); say(/Click on a chord or a note/.test(await txt()), 'Chord/Note, empty, does not say what to click');
      await pg.click('button[data-m="blues"]'); await pg.waitForTimeout(400); await pg.click('[data-tab=home]'); say(/Blues\*/.test(await tabs()) && /^Blues in A/.test(await txt()), `Blues: ${await tabs()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'center-view', finding: 'F127, F128', does: 'With Dm picked in C, drag the map away and press Center the view: Dm stands in the middle of the map\'s free space. Press The whole map: every chord once more, the torus whole with even room at its sides, Dm in its middle; the same with nothing picked, the key in the middle, and in the Blues. The floating panel, on the chord and on the book, is kept clear of. The history\'s arrows are not the panel\'s chevron.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      const look = (pg, sel) => pg.evaluate(sel => { const m = document.querySelector('svg.map').getBoundingClientRect(), top = document.querySelector('.maptop').getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect();
        const pn = document.querySelector('.stage.float > .rightcol:not(.folded)')?.getBoundingClientRect(), f = { l: m.left, r: pn ? Math.min(m.right, pn.left) : m.right, t: top.bottom, b: d.top }, ns = [...document.querySelectorAll('svg.map g.note circle')].map(c => c.getBoundingClientRect()), un = q => ({ l: Math.min(...q.map(r => r.left)), r: Math.max(...q.map(r => r.right)), t: Math.min(...q.map(r => r.top)), b: Math.max(...q.map(r => r.bottom)) });
        const s = sel ? un([...document.querySelectorAll('svg.map g.sel line')].map(e => e.getBoundingClientRect())) : null; return { f, all: un(ns), s, mid: [(f.l + f.r) / 2, (f.t + f.b) / 2] }; }, sel);
      const press = async (pg, z) => { await pg.click(`.zoom [data-z="${z}"]`); await pg.waitForTimeout(700); };
      const whole = (o, what) => { const { f, all: a } = o; say(a.l >= f.l && a.r <= f.r && a.t >= f.t && a.b <= f.b, `${what}: the whole map is cut (${[a.l, a.t, a.r, a.b].map(Math.round)} in ${[f.l, f.t, f.r, f.b].map(Math.round)})`); say(Math.abs((a.l - f.l) - (f.r - a.r)) < 6 && Math.abs((a.t - f.t) - (f.b - a.b)) < 6, `${what}: its margins are uneven`); };
      const pg = await t.open('/?chord=Dm#0'); await pg.waitForTimeout(500); await pg.mouse.move(500, 420); await pg.mouse.down(); await pg.mouse.move(250, 330, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(600);
      const near = (o, dx, dy, what) => say(Math.abs((o.s.l + o.s.r) / 2 - o.mid[0]) < dx && Math.abs((o.s.t + o.s.b) / 2 - o.mid[1]) < dy, `${what}: Dm is ${Math.round((o.s.l + o.s.r) / 2 - o.mid[0])}, ${Math.round((o.s.t + o.s.b) / 2 - o.mid[1])} px off the middle`);
      await press(pg, '0'); near(await look(pg, true), 30, 30, 'centered');
      await press(pg, 'all'); const a = await look(pg, true); whole(a, 'Dm'); near(a, 60, 40, 'the whole map');
      await pg.click('[data-tab=book]'); await pg.waitForTimeout(500); await press(pg, '0'); near(await look(pg, true), 30, 30, 'beside the book');
      const q = await t.open('/#4'); await q.waitForTimeout(500); await press(q, 'all'); whole(await look(q), 'E major'); await q.click('button[data-m="blues"]'); await q.waitForTimeout(500); await press(q, 'all'); whole(await look(q), 'the Blues');
      say(await pg.$eval('.mapnav button path', e => e.getAttribute('d')) !== await pg.$eval('.rc-fold path', e => e.getAttribute('d')) && await pg.isVisible('.mapnav .clock svg'), 'Back looks like the panel\'s fold');
      check(!bad.length, bad.join('; ')); } },
  { name: 'click-shows', finding: 'F139, F124', does: 'In C pick G7. Click C in one of its cadences: the move G7 → C is shown on the map, the neck and a card, the panel stays on G7; click it again: gone. Double-click it: C is picked. In the Key tab click F: it is shown alone with "Go to F" and the key stays; Go picks it. Press the + beside a move: both chords are in the Composer, once each when the row already ends on the first.',
    async run(t) { const bad = [], pg = await t.open('/?chord=G7#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const head = () => pg.$eval('aside.panel .pane:not([hidden]) h2', e => e.textContent), card = () => pg.$$eval('.line-card b', e => e[0]?.textContent ?? '');
      const chip = pg.locator('aside.panel .pane:not([hidden]) .prow:not([hidden]) .pchip.here + .pchip.mv').first(), to = await chip.locator('b').textContent();
      await chip.click(); await pg.waitForTimeout(400); say(/^G7/.test(await head()), `one click goes to ${await head()}`); say(await card() === `G7 → ${to}`, `the card says ${await card()}`); say(await chip.getAttribute('aria-pressed') === 'true', 'the chord clicked is not marked');
      await chip.click(); await pg.waitForTimeout(300); say(await card() === '', 'a second click leaves the card');
      await chip.dblclick(); await pg.waitForTimeout(500); say((await head()).startsWith(to), `a double click goes to ${await head()}`);
      await pg.click('[data-tab=home]'); const f = pg.locator('aside.panel .kjob .pchip', { hasText: 'F' }).first(); await f.click(); await pg.waitForTimeout(400); say(/^C major/.test(await head()), 'one click leaves the key'); say(await card() === 'F', `alone, the card says ${await card()}`);
      await pg.locator('.line-card button', { hasText: 'Go to F' }).click(); await pg.waitForTimeout(500); say(/^F/.test(await head()), 'Go does not go');
      const row = () => pg.$$eval('.ctrack .cslot:not(.held) > b', e => e.map(x => x.textContent).join(' ')), line = pg.locator('aside.panel .pane:not([hidden]) .mline').first(), n = await line.locator('.mhead b').first().textContent();
      await pg.click('[data-dock=composer]'); await line.locator('.takeb').click(); await pg.waitForTimeout(300); say(await row() === `F ${n}`, `with the +: ${await row()}`);
      const again = pg.locator('aside.panel .pane:not([hidden]) .mline').first(); await pg.locator('.cslot').first().click(); await pg.waitForTimeout(400); await again.locator('.takeb').click(); await pg.waitForTimeout(300); say(await row() === `F ${n} ${n}`, `joined: ${await row()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'any-move', finding: 'F126, F130', does: 'In C pick Am and write F#m7 in "to": the move Am → F♯m7 is shown on the map and the neck, and its part of the panel opens and says how the root goes, with no card on the map. Swap: it runs from F♯m7 to Am. Pick another chord: the way from it to the same chord is shown. A copied address opens the same. Take C, choose E for its bass over the neck: C/E, the panel says 1st inversion, at the same place on the map; choose C: plain C. At 1280 px the toolbar keeps one row, and nothing in it moves when a chord is picked.',
    async run(t) { const bad = [], pg = await t.open('/?chord=Am#0', { viewport: { width: 1280, height: 800 } }), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const card = () => pg.$$eval('.way-tabs [aria-selected=true]', e => e[0]?.textContent ?? ''), head = () => pg.$eval('aside.panel .pane:not([hidden]) h2', e => e.textContent), box = () => pg.inputValue('#chord-in');
      await pg.fill('#chord-to', 'F#m7'); await pg.waitForTimeout(500); let c = await card(); say(c === 'Am → F♯m7' && /The root goes down a minor 3rd/.test(await head()) && !await pg.locator('.line-card').count(), `the way: ${c}, ${await head()}`); say(await box() === 'Am', 'the chord on display changed');
      const u = new URL(await linkTo(pg)), q = await t.open(u.pathname + u.search + u.hash); await q.waitForTimeout(700); say(await q.$$eval('.way-tabs [aria-selected=true]', e => e[0]?.textContent ?? '') === 'Am → F♯m7', `the link ${u.search} opens something else`);
      await pg.click('.swap'); await pg.waitForTimeout(600); c = await card(); say(c === 'F♯m7 → Am' && await box() === 'F♯m7', `swapped: ${c}`);
      await pg.fill('#chord-in', 'E7'); await pg.waitForTimeout(600); say(/E7 → Am/.test(await card()), `from E7: ${await card()}`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); await pg.keyboard.press('Escape'); await pg.click('.rc-fold'); await pg.mouse.move(5, 5); await pg.fill('#chord-in', 'C'); await pg.waitForTimeout(400);
      const names = () => pg.$$eval('svg.map .note', e => e.length); await names();
      await cardOn(pg); await pg.selectOption('.dbass select', { label: 'E' }); await pg.waitForTimeout(500); say(/^C\/E/.test(await head()) && /^1st inversion/.test(await pg.textContent('.cinv')) && /C\/E,/.test(await pg.getAttribute('svg.fd.neck', 'aria-label')), `with E in the bass: ${await head()}`);
      await cardOn(pg); await pg.selectOption('.dbass select', { label: 'C' }); await pg.waitForTimeout(500); say(/^C(?!\/)/.test(await head()), `back to the root: ${await head()}`);
      const p = await t.open('/#0', { viewport: { width: 1280, height: 800 } }), at = () => p.$$eval('.toolbar .layers > *', e => e.filter(x => x.offsetWidth).map(x => { const r = x.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top + r.height / 2)}`; })); await p.waitForTimeout(400);
      const h = await p.$eval('.toolbar', e => e.offsetHeight), a = await at(); say(h < 70, `the toolbar is ${h}px tall: it wraps`); await type(p, 'Dm7'); await p.waitForTimeout(400); say(JSON.stringify(await at()) === JSON.stringify(a), 'the toolbar moves when a chord is picked');
      check(!bad.length, bad.join('; ')); } },
  { name: 'build-chord', finding: 'F129', does: 'In C press Build and click C, E, G and A on the map: C, then C6, "The same notes: Am7/C". Click A again: C. Turn Build off: a click on a note picks the note. ⌘ + click (Ctrl off the Mac) adds a note without Build. Every click changes one note, and the map does not jump. A double click on the last note, or on a chord, keeps it and ends the building, also where the note was in the chord already (F235).',
    async run(t) { const bad = [], pg = await t.open('/#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const head = () => pg.$eval('aside.panel .pane:not([hidden]) h2', e => e.textContent), note = async (n, opt) => { const [x, y] = await pg.$eval(`svg.map g.note[data-n="${n}"]`, e => { const r = (e.querySelector('circle') ?? e).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        if (opt) await pg.keyboard.down(opt); await pg.mouse.click(x, y); if (opt) await pg.keyboard.up(opt); await pg.waitForTimeout(450); };
      await pg.click('.build'); await note('0,0'); await note('0,1'); await note('1,0'); say(/^C(?!6)/.test(await head()), `C E G: ${await head()}`);
      await note('-1,1'); say(/^C6/.test(await head()) && /The same notes: Am7\/C/.test(await pg.textContent('aside.panel')), `with A: ${await head()}`);
      await note('-1,1'); say(/^C(?!6)/.test(await head()), `A out: ${await head()}`);
      await pg.click('.build'); await note('1,0'); say(/^G/.test(await head()) && !/major|minor/.test(await head()), `Build off, a click on G gives ${await head()}`);
      const mod = await pg.evaluate(() => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) ? 'Meta' : 'Control';
      await note('1,1', mod); await note('2,0', mod); say(/^G(?!7)/.test(await head()) && await pg.$eval('.build', e => e.getAttribute('aria-pressed')) === 'false', `G B D: ${await head()}`);
      const on = () => pg.$$eval('.ricon.build[aria-pressed]', e => e.map(b => +(b.getAttribute('aria-pressed') === 'true')).join('')), twice = async q => { const [x, y] = await pg.$eval(q, e => { const r = (e.querySelector('circle, polygon') ?? e).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await pg.mouse.dblclick(x, y); await pg.waitForTimeout(450); }, box = () => pg.inputValue('#chord-in'), N = n => `svg.map g.note[data-n="${n}"]`;
      await pg.fill('#chord-in', ''); await pg.waitForTimeout(300); await pg.locator('.build').first().click(); await note('0,0'); await note('0,1'); await twice(N('1,0')); say(await box() === 'C' && await on() === '00', `C, E and G twice: ${await box()}, building ${await on()}`);
      await pg.locator('.build').first().click(); await twice(N('0,0')); say(await box() === 'C' && await on() === '00', `C E G and its C twice: ${await box()}, building ${await on()}`);
      await pg.locator('.build').first().click(); await pg.evaluate(() => [...document.querySelectorAll('svg.map g.tri')].find(g => /^F \(IV\)/.test(g.textContent)).setAttribute('data-zz', '')); await twice('[data-zz]'); say(await box() === 'F' && await on() === '00', `the chord F twice: ${await box()}, building ${await on()}`);
      await pg.locator('.build').nth(1).click(); await note('1,0'); await note('1,1'); await twice(N('2,0')); say(await pg.inputValue('#chord-to') === 'G' && await box() === 'F' && await on() === '00', `to G: ${await pg.inputValue('#chord-to')}, building ${await on()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'let-go', finding: 'F267', does: 'In C pick F and click it again: nothing is picked, the box is empty, the panel as it was. Pick F, make D the key: F is outside it, and a click on it lets it go. The same for B°, picked by its name on the map, for a note, and for E7 from the box by the triangle of E. A double click on a chord picks it and leaves it picked, whether it was picked or not; with Build on, a click on the chord there keeps it, and a double click keeps it and ends the building. In the Composer a press on Am chooses it, a press again lets it go on the timeline, the map and in the box, the marker where it was; → chooses it again, and played from there and stopped with nothing chosen, nothing is. A double press leaves it chosen. In the Blues the same for A7, for a chord outside the three, and in the Composer.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      const kit = pg => { const wait = () => pg.waitForTimeout(650), spot = (root, lit) => pg.evaluate(([r, lit]) => { const bs = lit ? [...document.querySelectorAll('svg.map g.sel :is(line, path, circle, polygon), svg.map g.pick :is(line, path, circle, polygon)')].map(e => e.getBoundingClientRect()).filter(b => b.width || b.height) : [], on = bs.length && { left: Math.min(...bs.map(b => b.left)), right: Math.max(...bs.map(b => b.right)), top: Math.min(...bs.map(b => b.top)), bottom: Math.max(...bs.map(b => b.bottom)) }; const g = [...document.querySelectorAll('svg.map g.tri')].filter(e => new RegExp(`^(${r}){1,2}( ?\\(|$)`).test(e.textContent.trim())); const m = document.querySelector('svg.map').getBoundingClientRect(), mid = [m.left + m.width * 0.4, m.top + m.height * 0.45];
          return g.map(e => { const b = e.querySelector('polygon, path').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }).filter(p => (!lit || on && p[0] > on.left && p[0] < on.right && p[1] > on.top && p[1] < on.bottom) && document.elementFromPoint(...p)?.closest('svg.map')).sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]))[0]; }, [root, lit]);
        return { wait, spot, box: () => pg.inputValue('#chord-in'), click: async (p, n = 1) => { if (n > 1) await pg.mouse.dblclick(...p); else await pg.mouse.click(...p); await wait(); }, sel: () => pg.$$eval('.cslot.sel b', e => e.map(x => x.textContent).join()), slot: x => pg.locator('.cslot', { hasText: x }).first(), addr: q => pg.evaluate(q => new URL(location.href).searchParams.get(q), q) }; };
      const parts = [async () => { const pg = await t.open('/#0'), k = kit(pg); await k.wait(); const F = await k.spot('F');
        await k.click(F); say(await k.box() === 'F', `F clicked: "${await k.box()}"`); const open = () => pg.locator('aside.panel').isVisible(), was = await open(); await k.click(F); say(await k.box() === '' && !await k.addr('chord') && await open() === was, `F again: "${await k.box()}", ${await k.addr('chord')}`);
        await k.click(F, 2); say(await k.box() === 'F', `F twice: "${await k.box()}"`); await k.click(F, 2); say(await k.box() === 'F', `F twice, picked before: "${await k.box()}"`);
        await pg.evaluate(() => { location.hash = '#2'; }); await k.wait(); const F2 = await k.spot('F', true); say(await k.box() === 'F' && /Outside D major/.test(await pg.textContent('aside.panel')), `in D: "${await k.box()}"`); if (F2) { await k.click(F2); say(await k.box() === '', `F in D again: "${await k.box()}"`); } else bad.push('no F in D');
        await pg.getByText('Scale boundary', { exact: true }).click(); await k.wait(); const dim = await pg.evaluate(() => { const b = document.querySelector('svg.map g.dimlab rect')?.getBoundingClientRect(); return b && [b.left + b.width / 2, b.top + b.height / 2]; }); if (dim) { await k.click(dim); say(/°$/.test(await k.box()), `the diminished chord: "${await k.box()}"`); await k.click(dim); say(await k.box() === '', `the diminished chord again: "${await k.box()}"`); } else bad.push('no diminished chord named');
        await pg.fill('#chord-in', 'E7'); await k.wait(); const E = await k.spot('E7?', true); if (E) { await k.click(E); say(await k.box() === '', `E under E7: "${await k.box()}"`); } else bad.push('no triangle of E');
        const G = await pg.evaluate(() => { const b = document.querySelector('svg.map g.note[data-n="1,0"] circle').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
        await k.click(G); say(await k.addr('note') === 'G', `the note: ${await k.addr('note')}`); await k.click(G); say(!await k.addr('note'), `the note again: ${await k.addr('note')}`); },
      async () => { const pg = await t.open('/#0'), k = kit(pg); await k.wait(); const F = await k.spot('F'), on = () => pg.locator('.build[aria-pressed="true"]').count();
        await k.click(F); await pg.locator('.build').first().click(); await k.click(F); say(await k.box() === 'F' && await on() === 1, `building, F on F: "${await k.box()}"`); await k.click(F, 2); say(await k.box() === 'F' && await on() === 0, `building, F twice: "${await k.box()}", ${await on()}`); },
      ...['', '&view=blues'].map(view => async () => { const pg = await t.open(`/?row=C.4_Am.4_A7.4&bpm=240${view}#0`), k = kit(pg), shown = () => k.addr('chord'), head = () => pg.$eval('.chead', e => parseFloat(e.style.left)), at = `Composer${view && ' in the Blues'}`; await k.wait();
        for (const n of ['Am', 'A7']) { await k.slot(n).click(); await k.wait(); const h = await head(); say(await k.sel() === n, `${at}: ${n} pressed, ${await k.sel()} chosen`); await k.slot(n).click(); await k.wait(); say(await k.sel() === '' && !await shown() && Math.abs(await head() - h) < 1 && !await pg.locator('.cmore').count(), `${at}: ${n} again: "${await k.sel()}" chosen, ${await shown()} shown`); }
        await k.slot('Am').click(); await k.wait(); await k.slot('Am').click(); await k.wait(); await pg.keyboard.press('Space'); await pg.waitForTimeout(500); await pg.click('.cbar [aria-label="Stop, and back to where it started"]'); await k.wait(); say(await k.sel() === '' && !await shown(), `${at}: played and stopped: "${await k.sel()}", ${await shown()}`);
        await pg.locator('.composer').focus(); await pg.keyboard.press('ArrowRight'); await k.wait(); say(await k.sel() === 'Am', `${at}: → chooses "${await k.sel()}"`);
        await k.slot('C').dblclick(); await k.wait(); say(await k.sel() === 'C', `${at}: C pressed twice: "${await k.sel()}"`); await k.slot('C').dblclick(); await k.wait(); say(await k.sel() === 'C', `${at}: C chosen, pressed twice: "${await k.sel()}"`); }),
      async () => { const pg = await t.open('/?view=blues#9'), k = kit(pg); await k.wait(); const p = await k.spot('A7?'); if (!p) bad.push('no A in the Blues'); else { await k.click(p); say(await k.addr('chord') === 'A7', `the Blues: ${await k.addr('chord')}`); await k.click(p); say(!await k.addr('chord'), `the Blues, again: ${await k.addr('chord')}`); await k.click(p, 2); say(await k.addr('chord') === 'A7', `the Blues, twice: ${await k.addr('chord')}`); } }];
      await Promise.all(parts.map(f => f()));
      check(!bad.length, bad.join('; ')); } },
  { name: 'chord-boxes', finding: 'F143', does: 'In C click Am on the map: the first box says Am. Press Build beside "to" and click the C chord: "to" says C and Am → C is shown. Take a quick look at another move in the panel, out of Am and then into it: only that move is on the map, the panel stays on Am, "to" keeps C in grey; close the card: Am → C is back, with no card. In "to", still building, click B: Cmaj7. Take its notes out one by one: "C …" with one left. Press Build beside the first box: the other is off; add G to Am: Am7. Esc stops building and keeps the chord. Empty the first box: nothing is picked.',
    async run(t) { const bad = [], pg = await t.open('/#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const box = id => pg.inputValue(id), card = () => pg.$$eval('.line-card .lc-head b', e => (e[0]?.textContent ?? '').replace(/ · VL.*/, '')), own = async () => await card() ? `the card ${await card()}` : pg.$$eval('.way-tabs [data-part=way]', e => e[0]?.textContent ?? ''), head = () => pg.$eval('aside.panel .pane:not([hidden]) h2', e => e.textContent), wait = () => pg.waitForTimeout(450);
      const at = async (...ns) => { const ps = []; for (const n of ns) ps.push(await pg.$eval(`svg.map g.note[data-n="${n}"]`, e => { const r = (e.querySelector('circle') ?? e).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); await pg.mouse.click(ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length); await wait(); };
      await at('0,0', '0,1', '-1,1'); say(await box('#chord-in') === 'Am', `Am clicked: the box says "${await box('#chord-in')}"`);
      await pg.click('.build.to'); await at('0,0', '0,1', '1,0'); say(await box('#chord-to') === 'C' && await own() === 'Am → C' && await box('#chord-in') === 'Am' && await pg.getAttribute('[data-part=way]', 'aria-selected') === 'true', `C into "to": "${await box('#chord-to')}", ${await own()}`); await pg.click('[data-part=from]'); await wait(); say(/^Am/.test(await head()), `the first part: ${await head()}`);
      for (const dir of ['out', 'in']) { const row = pg.locator(`aside.panel .pane:not([hidden]) .mrow[data-move^="${dir}|"]:not([data-move$="|C"]):visible`).first(), x = (await row.getAttribute('data-move')).split('|')[1]; await row.click(); await wait();
        say(await card() === (dir === 'out' ? `Am → ${x}` : `${x} → Am`), `a look (${dir} ${x}) shows ${await card()}`); say(await box('#chord-to') === 'C' && await pg.$eval('#chord-to', e => e.classList.contains('waits')) && await box('#chord-in') === 'Am' && /^Am/.test(await head()), `during the look (${dir}): "${await box('#chord-in')}" to "${await box('#chord-to')}"`);
        await pg.click('.line-card [aria-label="Close"]'); await wait(); say(await own() === 'Am → C' && !await pg.$eval('#chord-to', e => e.classList.contains('waits')), `after the look: ${await own()}`); }
      await at('1,1'); say(await box('#chord-to') === 'Cmaj7' && await own() === 'Am → Cmaj7', `B added in "to": "${await box('#chord-to')}"`);
      await at('1,1'); await at('1,0'); await at('0,1'); say(await box('#chord-to') === 'C …' && !await pg.$eval('#chord-to', e => e.classList.contains('bad')), `one note left: "${await box('#chord-to')}"`);
      await pg.click('.build:not(.to)'); say(await pg.locator('.build[aria-pressed="true"]').count() === 1, 'two boxes are built at once'); await at('1,0'); say(await box('#chord-in') === 'Am7' && /^Am7/.test(await head()), `G added: "${await box('#chord-in')}"`);
      await pg.keyboard.press('Escape'); await wait(); say(await pg.locator('.build[aria-pressed="true"]').count() === 0 && await box('#chord-in') === 'Am7', 'Esc does not stop building, or loses the chord');
      await pg.fill('#chord-in', ''); await wait(); say(/^C major/.test(await head()), `emptied: ${await head()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'key-view', finding: 'F99', does: 'In C at Intermediate with Dm picked, press the key\'s name over the map: the panel shows C major, its chords by job, Change key, progressions, endings and chords from outside. Its progressions are songs by genre, Classic and hard rock open: open Psychedelic rock, and it alone is open, with Hey Joe, Jimi Hendrix, A♭ E♭ B♭ F C; a click on its B♭ leaves it open. Open Pop and press the original key of With or Without You: D major is home, the song reads D A Bm G in its original key, still in sight. A click on the genre\'s name closes it. Click Am there: it is shown, the key stays; double-click it: Am is picked on the map; press the name again: the key is back. Pick G major under Change key: one note changes, the way there (C Am D7 G) plays with its chords lit, and "Make G major home" goes there with the way back to C still shown. At Beginner there are no numerals and no chords from outside.',
    async run(t) { const bad = [], pg = await t.open('/?chord=Dm#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const txt = () => pg.textContent('aside.panel .pane:not([hidden])'), heads = () => pg.$$eval('aside.panel .pane:not([hidden]) h3', e => e.map(x => x.firstChild.textContent).join('|'));
      await pg.click('.keyname'); await pg.waitForTimeout(300);
      say(await heads() === 'Chords of the key|Change key|Progressions|Ways to end a phrase|Chords from outside', `its parts are ${await heads()}`);
      { const G = 'aside.panel .pane:not([hidden]) details.genre', gen = await pg.$$eval(G + ' > summary b', e => e.map(x => x.textContent)), shown = () => pg.$$eval(G, e => e.filter(d => d.open).map(d => d.querySelector('b').textContent + ': ' + [...d.querySelectorAll('.phd b')].map(b => b.textContent).join(', ')).join(' | ')); say(gen.length >= 8 && gen.includes('Jazz') && gen.includes('Heavy metal'), `the genres: ${gen}`); say(/^Classic and hard rock: Sweet Child o’ Mine/.test(await shown()), `open at first: ${await shown()}`);
        await pg.locator(G + ' > summary', { hasText: 'Psychedelic' }).click(); await pg.waitForTimeout(200); say(await shown() === 'Psychedelic rock: Hey Joe' && /Jimi Hendrix/.test(await pg.textContent(G + '[open] .prow')) && (await pg.locator(G + '[open] .pchip b').allTextContents()).join(' ') === 'A♭ E♭ B♭ F C', `Psychedelic: ${await shown()}`);
        await pg.locator(G + '[open] .pchip', { hasText: 'B♭' }).click(); await pg.waitForTimeout(300); say(/^Psychedelic/.test(await shown()), 'a click on a chord closes the genre'); await pg.locator(G + ' > summary', { hasText: /^Pop/ }).click(); await pg.waitForTimeout(200); const song = () => pg.locator(G + '[open] .prow', { hasText: 'With or Without You' }); await song().locator('.okey').click(); await pg.waitForTimeout(900); say(/^D major/.test(await pg.textContent('.map-title')) && (await song().locator('.pchip b').allTextContents()).join(' ') === 'D A Bm G' && /In its original key/.test(await song().textContent()), `in its original key: ${await song().textContent()}`);
        { const r = await song().boundingBox(), p = await pg.locator('.rightcol').boundingBox(); say(r.y >= p.y && r.y < p.y + p.height - 60, `the song pressed is out of sight: ${JSON.stringify(r)}`); } await pg.evaluate(() => { location.hash = '#0'; }); await pg.waitForTimeout(900); say(/^C major/.test(await pg.textContent('.map-title')), 'not back in C');
        await pg.locator(G + '[open] > summary').click(); await pg.waitForTimeout(200); say(await shown() === '', 'it does not close'); }
      await pg.click('aside.panel .kjob .pchip:has-text("Am")'); await pg.waitForTimeout(400); say(/^C major/.test(await txt()), 'one click on Am leaves the key'); await pg.dblclick('aside.panel .kjob .pchip:has-text("Am")'); await pg.waitForTimeout(400); say(/^Am/.test(await txt()), 'Am is not picked');
      await pg.click('.keyname'); await pg.waitForTimeout(200); say(/^C major/.test(await txt()), 'the name does not bring the key back');
      await pg.click('.kpick:has-text("G major")'); say(/One note changes: F becomes F♯/.test(await txt()), 'no change of notes told');
      const row = pg.locator('.kchange .prow').first(); say((await row.locator('.pchip b').allTextContents()).join(' ') === 'C Am D7 G', 'not C Am D7 G');
      await row.locator('.playb').click(); await pg.waitForTimeout(500); say(await row.locator('.pchip.sounding').count() === 1, 'no chord lit while it plays'); await row.locator('.playb').click();
      await pg.click('.kgo'); await pg.waitForTimeout(900); say(/^G major/.test(await pg.textContent('.map-title')) && /^G major/.test(await txt()) && /Back to G major/.test(await txt()) && /To C major/.test(await txt()), 'G major is not home, or the way back is gone');
      await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(300); say(!/from outside/.test(await heads()) && !await pg.locator('aside.panel .pchip small').count(), 'Beginner reads numerals or outside chords');
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer', finding: 'F95, F123, F125, F136', does: 'In C pick C and press the + beside its name on the map: the Composer’s button counts 1. Open it, add F and G7 from the Chord box with Add a chord, and I–V–vi–IV with the + in the Key tab. Clear a chord: a rest, nothing else moves; delete it: the gap closes; undo twice. Make a chord longer: the next is shorter. Drag the last chord to the front. Click a chord: the panel, the map and the neck show it. Move it all to E: home is E. The address opens the same in a new window, and Take everything out empties it.',
    async run(t) { const bad = [], pg = await t.open('/?chord=C#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const row = (p = pg) => p.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'rest').join(' ')), tool = n => pg.click(`.cbar [aria-label="${n}"]`), len = () => beatsOf(pg), head = () => pg.$eval('aside.panel .pane:not([hidden]) h2', e => e.textContent);
      await pg.locator('svg.map .addb.sel').click(); await pg.waitForTimeout(200); say(await pg.textContent('.dcount') === '1', 'the + on the map adds nothing'); await pg.click('[data-dock=composer]'); say(await row() === 'C', `after the +: ${await row()}`);
      for (const n of ['F', 'G7']) { await type(pg, n); await pg.waitForTimeout(300); await tool('Add a chord'); await pg.locator('.cmenu button').first().click(); await pg.waitForTimeout(300); } say(await row() === 'C F G7', `with F and G7: ${await row()}`);
      await pg.click('[data-tab=home]'); await pg.locator('.pane-home .genre > summary', { hasText: /^Pop/ }).click(); await pg.click('aside.panel .pane-home .prow[data-prog="I–V–vi–IV"] .takeb'); await pg.waitForTimeout(300); say(await row() === 'C F G7 C G Am F', `with the four chords: ${await row()}`);
      { const rise = await pg.$$eval('.cjoins line.moves', l => l.map(x => Math.abs(x.y2.baseVal.value - x.y1.baseVal.value))); say(rise.length === 6 && Math.min(...rise) >= 4, `a step of the bass line is hard to see: ${rise}`); }
      const at = i => pg.locator('.ctrack .cslot').nth(i), left = i => at(i).evaluate(e => e.offsetLeft), was = await left(6);
      await at(4).click(); await pg.waitForTimeout(400); say(/^G/.test(await head()) && (await pg.getAttribute('svg.fd.neck', 'aria-label')).includes(': G,'), `clicked G: ${await head()}`);
      say(!/tonic|dominant|tension|home|\b(IV|V7?|vi|ii|iii)\b/.test(await pg.textContent('.ctrack')), 'the timeline says what a chord means');
      await onChord(pg, 'Clear: leave a rest'); say(await row() === 'C F G7 C rest Am F' && await left(6) === was, `cleared: ${await row()}`); await onChord(pg, 'Delete the rest'); say(await row() === 'C F G7 C Am F', `deleted: ${await row()}`);
      await pg.keyboard.press('ControlOrMeta+z'); await pg.keyboard.press('ControlOrMeta+z'); say(await row() === 'C F G7 C G Am F', `undone: ${await row()}`);
      await at(0).click(); await onChord(pg, 'Longer by a beat'); say(await len() === '5', `longer: ${await len()}`); await tool('Undo');
      const a = await at(3).boundingBox(), z = await at(0).boundingBox(); await pg.mouse.move(a.x + 20, a.y + 10); await pg.mouse.down(); await pg.mouse.move(a.x - 60, a.y + 10); await pg.mouse.move(z.x + 8, z.y + 10, { steps: 6 }); say(await pg.locator('.cdrop').count() === 1, 'no mark where it lands'); await pg.mouse.up(); await pg.waitForTimeout(300); say(await row() === 'C C F G7 G Am F', `dragged: ${await row()}`); await tool('Undo');
      await tool('More: open a file, another key, a link, save a file, take everything out'); await pg.selectOption('.cmove', 'E'); await pg.waitForTimeout(900); say(await row() === 'E A B7 E B C♯m A' && /^E major/.test(await pg.textContent('.map-title')), `in E: ${await row()}, ${await pg.textContent('.map-title')}`);
      const url = new URL(await linkTo(pg)), q = await t.open(url.pathname + url.search + url.hash); await q.waitForTimeout(500); say(await row(q) === await row(), `the link opens ${await row(q)}`);
      await tool('More: open a file, another key, a link, save a file, take everything out'); await pg.locator('.cmenu button', { hasText: 'Take everything out' }).click(); say(await row() === '', 'chords are left'); say(!await pg.locator('.ctrack .cline, .ctrack .ctick').count() && await pg.locator('.cempty').isVisible(), 'empty, it still draws bars'); await tool('Undo'); say(/^E A/.test(await row()), 'undo does not bring it back');
      check(!bad.length, bad.join('; ')); } },
  { name: 'dock-stack', finding: 'F145, F146, F239', does: 'On a laptop (1440 × 900), with three chords in the Composer: it lies on the neck, both in sight. Click the second chord: the neck under it shows it. Fold the neck: the Composer stays; open it again. Fold the Composer: the neck stays, the Composer a row with its name and count over the neck’s, its arrow where it was, and the dock as tall with chords in it as without. Fold both: two rows, one over the other. On a short window (1366 × 650) eight bars fit the timeline, names alone, without scrolling. The grip for the height is on the panel\'s top edge, over the Composer. The card of G7 → F gives VL 5 and its TD₁₂.',
    async run(t) { const bad = [], pg = await t.open('/?row=C_Am_F#0', { viewport: { width: 1440, height: 900 } }), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(600);
      const box = q => pg.$eval(q, e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom, h: r.height }; }), neck = async () => (await pg.getAttribute('svg.fd.neck', 'aria-label'));
      say((await box('.composer')).b <= (await box('svg.fd.neck')).t && (await box('svg.fd.neck')).h > 80, 'the Composer does not lie on the neck');
      await pg.locator('.cslot').nth(1).click(); await pg.waitForTimeout(400); say(/: Am,/.test(await neck()), `the neck: ${await neck()}`);
      await pg.click('[data-dock=neck]'); await pg.waitForTimeout(300); say(!await pg.isVisible('.ds-neck') && await pg.isVisible('.composer'), 'the neck does not fold by itself'); await pg.click('[data-dock=neck]'); await pg.waitForTimeout(300);
      const n0 = await box('[data-dock=composer]'); await pg.click('[data-dock=composer]'); await pg.waitForTimeout(400); const n1 = await box('[data-dock=composer]'), g1 = await box('[data-dock=neck]'); say(await pg.isVisible('.ds-neck') && !await pg.isVisible('.composer') && await pg.textContent('.dock-comp .dcount') === '3' && n1.b <= g1.t && Math.abs(n1.l - g1.l) < 1 && Math.abs(n1.l - n0.l) < 1, `folded, the Composer is not a row over the neck: ${JSON.stringify([n0, n1, g1])}`);
      await pg.click('[data-dock=neck]'); await pg.waitForTimeout(300); { const a = await box('[data-dock=composer]'), b = await box('[data-dock=neck]'); say(a.b <= b.t && Math.abs(a.l - b.l) < 1 && (await box('.dock')).h < 84, `both folded: ${JSON.stringify([a, b])}`); } await pg.click('[data-dock=neck]'); await pg.waitForTimeout(300);
      const q = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await type(q, 'Am'); await q.waitForTimeout(500); const h = await q.$eval('.dock', e => e.offsetHeight), h1 = (await box('.dock')).h; say(Math.abs(h - h1) < 3, `folded, the dock is ${h1}px, without it ${h}px`);
      await type(pg, 'F'); await pg.waitForTimeout(400);
      const w = await t.open('/?chord=G7&to=F&row=C_Am#0', { viewport: { width: 1440, height: 900 } }); await w.waitForTimeout(700); const g = await w.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return Math.abs(r('.dock-neck > .dock-grip').top + 7 - r('.dock-neck').top); }); say(g < 3, `the height's grip is ${g}px from the panel's top edge`);
      const far = await w.textContent('.pane-pick .pdist'); say(/VL 5/.test(far) && /TD₁₂ \d+\.\d\d/.test(far), `the way G7 → F says ${far}`);
      const p = await t.open('/?row=C_Am_F_G7_Dm7_Fmaj7_E7_Am7#0', { viewport: { width: 1366, height: 650 } }); await p.waitForTimeout(600); say(!await p.locator('.cslot svg').count(), 'a chord\'s shape is drawn in its box'); say(await p.$eval('.composer', e => e.offsetHeight) < 170, 'the Composer is tall'); say(await p.$eval('.cscroll', e => e.scrollWidth <= e.clientWidth), 'eight bars do not fit a laptop\'s window');
      check(!bad.length, bad.join('; ')); } },
  { name: 'add-icon', finding: 'F147, F151', does: 'In C with F → B°: one mark, a note with a plus, adds to the Composer on the map (on F and on B°), beside both chords on the neck and beside every row of the panel, and not in the chord boxes. Press the map\'s two and the neck\'s two: F, B°, F, B°. In the Blues, the map has it on the chord chosen too, one of the three or any other. All of them have one color, no other button\'s. Beside the neck: the add button right after the chord chosen; under it Bass, then the chord\'s shapes. In the toolbar the ⓘ stands before Chord, and the swap apart from both, between the first chord and "To"; each box and its build are one group.',
    async run(t) { const bad = [], pg = await t.open('/?chord=F&to=Bdim#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(700); await pg.click('[data-part=from]'); await pg.waitForTimeout(300);
      const marks = await pg.evaluate(() => { const d = e => [...e.querySelectorAll('path')].map(x => x.getAttribute('d')).join(); return { map: [...document.querySelectorAll('svg.map .addb')].map(d), neck: [...document.querySelectorAll('.pc-puts .put')].map(d), bar: [...document.querySelectorAll('.chordbox .takeb')].map(d), panel: [...document.querySelectorAll('aside.panel .pane:not([hidden]) .takeb')].map(d) }; });
      const all = Object.values(marks).flat(); say(marks.map.length === 2 && marks.neck.length === 2 && marks.bar.length === 0 && marks.panel.length > 3, `${JSON.stringify(Object.entries(marks).map(([k, v]) => [k, v.length]))}`); say(new Set(all).size === 1, 'not one icon'); const inks = await pg.evaluate(() => [[...document.querySelectorAll('svg.map .addb, .takeb:not(.swapin)')], [...document.querySelectorAll('.ricon, .cicon, .seg button')]].map(l => [...new Set(l.map(e => getComputedStyle(e).color))])); say(inks[0].length === 1 && !inks[1].includes(inks[0][0]), `the add buttons\' colors: ${inks[0]}`);
      const x = q => pg.$eval(q, e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }), order = async (...qs) => { const v = []; for (const q of qs) v.push(await x(q)); return v.every((a, i) => !i || a > v[i - 1]); };
      { const by = await pg.$$eval('.pc-cell', e => e.map(c => { const q = x => c.querySelector(x).getBoundingClientRect(), a = q('.put'), n = q('.pc-top > *'); return [a.top - n.bottom, a.left - n.left, n.right - a.right]; })); say(by.length === 2 && by.every(b => b[0] >= 0 && b[0] < 14 && b[1] >= 0 && b[2] > -40), `the add buttons are ${JSON.stringify(by)} from their chords`); } say(await order('.chordbox > .info', '#chord-in', '.build:not(.to)', '.swap', '#chord-to', '.build.to'), 'the boxes are out of order');
      const sep = await pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('.cgroup:not(.to)'), s = r('.swap'), l = r('.tobox .k'); return [s.left - a.right, l.left - s.right, r('.cgroup .build').left - r('#chord-in').right]; }); say(sep[0] >= 9 && sep[1] >= 9 && sep[2] < 2, `gaps: ${sep.map(Math.round)}`);
      for (const q of ['svg.map .addb.sel', 'svg.map .addb.move', '.pc-cell:first-of-type .put', '.pc-cell:last-of-type .put']) { await pg.locator(q).first().click(); await pg.waitForTimeout(200); }
      await pg.click('[data-dock=composer]'); const row = (await pg.$$eval('.ctrack .cslot:not(.held) > b', e => e.map(x => x.textContent).join(' '))); say(/^F (B\S+) F \1$/.test(row), `added: ${row}`);
      const b = await t.open('/?view=blues&chord=D7'); await b.waitForTimeout(500); for (const n of ['D7', 'Bm']) { if (n === 'Bm') await b.locator('svg.map g.tri', { hasText: /^Bm/ }).first().locator('polygon').first().click(); await b.waitForTimeout(400); say(await b.locator('svg.map .addb.sel').count() === 1, `the Blues map has no add mark for ${n}`); await b.locator('svg.map .addb.sel').click(); await b.waitForTimeout(200); } if (!await b.locator('.cslot').count()) await b.click('[data-dock=composer]'); await b.waitForTimeout(300); const br = (await b.$$eval('.ctrack .cslot:not(.held) > b', e => e.map(x => x.textContent).join(' '))); say(br === 'D7 Bm', `added in the Blues: ${br}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'home-note', finding: 'F163, F387', does: 'The home note is a red disc, as the neck\'s 1, its name in the middle in a light ink and no star on it: in C, E and F♯ major, in D Dorian and in the Blues; the same with another note, the home note, another chord or the home chord picked. A ring round it, when it is picked, stands clear of the red by a light gap. It stays red through every animation: each picture on the way to the circle of 5ths and back, the map dragged round, and a new key fading in over the old one, where the old home is red until it is gone.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, RED = 'rgb(197, 48, 48)';
      // what the map's notes look like now: how many discs are red, and whether a name on one is light
      const look = pg => pg.evaluate(RED => { const gs = [...document.querySelectorAll('svg.map g')].filter(g => [...g.children].some(c => c.tagName === 'circle' && getComputedStyle(c).fill === RED)); return { red: gs.length, names: gs.map(g => [...g.querySelectorAll('text')].filter(x => x.style.display !== 'none').map(x => `${x.textContent} ${getComputedStyle(x).fill}`).join('|')), star: document.querySelectorAll('svg.map g.note .map-star').length }; }, RED);
      const well = (r, at, name) => { say(r.red === 1 && r.star === 0, `${at}: ${r.red} red notes, ${r.star} starred`); say(r.names.every(n => n.startsWith(name) && !/rgb\((\d|[1-9]\d|1[0-7]\d),/.test(n)), `${at}: ${r.names.join()}`); };
      for (const [url, name] of [['/#0', 'C'], ['/#4', 'E'], ['/#6', 'F♯'], ['/#0-dorian', 'D'], ['/?note=C#0', 'C'], ['/?note=D#0', 'C'], ['/?chord=Am#0', 'C'], ['/?chord=C#0', 'C'], ['/?view=blues#9m', 'A']]) { const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(500); well(await look(pg), url, name);
        if (url === '/?note=C#0') { const gap = await pg.evaluate(RED => { const R = e => e.getBoundingClientRect(), d = [...document.querySelectorAll('svg.map g.note circle')].find(c => getComputedStyle(c).fill === RED), ring = document.querySelector('svg.map .sel circle'), k = R(d).width / 2 / Number(d.getAttribute('r')); return k * (Number(ring.getAttribute('r')) - Number(ring.getAttribute('stroke-width')) / 2 - Number(d.getAttribute('r')) - Number(d.getAttribute('stroke-width')) / 2); }, RED); say(gap >= 0.8, `the ring stands ${gap.toFixed(2)}px from the red`); } }
      const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(500);
      // (each frame of an animation: the fewest and the most red notes in it)
      const during = async (act, ms) => { await pg.evaluate(RED => { window.__red = []; window.__on = true; const f = () => { window.__red.push([...document.querySelectorAll('svg.map circle')].filter(c => getComputedStyle(c).fill === RED).length); if (window.__on) requestAnimationFrame(f); }; f(); }, RED); await act(); await pg.waitForTimeout(ms); return pg.evaluate(() => { window.__on = false; return { n: window.__red.length, low: Math.min(...window.__red), high: Math.max(...window.__red), end: window.__red.at(-1) }; }); };
      const ring = () => pg.click('[data-circle]');
      for (const [what, act, ms] of [['to the circle', ring, 8000], ['a new key on the circle', () => pg.locator('.keygrid button').filter({ hasText: /^G$/ }).first().click(), 2500], ['back from it', ring, 8000], ['a new key', () => pg.locator('.keygrid button').filter({ hasText: /^D$/ }).first().click(), 1500]]) {
        const r = await during(act, ms); say(r.n > 8 && r.low >= 1, `${what}: a frame with ${r.low} red notes, of ${r.n}`); say(r.end >= 1 && r.end <= 2, `${what}: ${r.end} red notes at its end`); await pg.screenshot({ path: `.ui-check/shots/home-note-${what.replace(/ /g, '-')}-${t.target}.png` }); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'key-strip', finding: 'F156, F177', does: 'At seven window widths from 1110 to 1920, in C, F♯ and D♯ minor, on a first visit and after: the modes stand in the header, on one line with the key\'s button and the level switch (under 1280 on a line of their own, else as tall as that button), in one row, in the key\'s own order from its home, with three colors for major, minor and diminished and a legend of the three, nothing over anything and nothing past the window. Point at the key of E: a card says E major, E F♯ G♯ A B C♯ D♯, 1 to 7; move to D Dorian: D E F G A B C, 1 2 ♭3 4 5 6 ♭7; move away: it goes. Click D Dorian: the map is named D Dorian and the neck shows it; the key\'s button brings C major back. At Beginner no modes, and the card has the notes alone. In the Blues click blues scale: the neck shows it.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const width of [1110, 1200, 1280, 1366, 1440, 1600, 1920]) { const pg = await t.open('/#0', { viewport: { width, height: 860 } });
        for (const first of [true, false]) { if (!first) await pg.click('button[data-level=advanced]');
          for (const at of ['0', '6', '3m']) { await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(150);
            const hits = await pg.evaluate(() => { const es = [...document.querySelectorAll('header h1, header .tabs button, header .keygrid, header .ss-title, header .mode-chip, header .ss-key > span, .hd-tools > *')].filter(e => e.getClientRects().length), R = es.map(e => e.getBoundingClientRect()), out = [];
              for (let i = 0; i < es.length; i++) { if (R[i].right > innerWidth + 1) out.push(`${es[i].textContent} past the window`); for (let j = i + 1; j < es.length; j++) { const a = R[i], b = R[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`${es[i].textContent.slice(0, 20)} over ${es[j].textContent.slice(0, 20)}`); } }
              const cs = [...document.querySelectorAll('header .mode-chip')], rs = cs.map(e => e.getBoundingClientRect()), k = document.querySelector('.keygrid').getBoundingClientRect(), kinds = cs.map(e => ['maj', 'min', 'dim'].find(c => e.classList.contains(c))).join(' '); if (cs.length !== 7 || new Set(rs.map(r => Math.round(r.top))).size > 1) out.push('the modes are not in one line'); if (innerWidth >= 1280 && (Math.abs(rs[0].height - k.height) > 4 || Math.abs(rs[0].top - k.top) > 3)) out.push(`the modes are ${rs[0].height}px high, the key's button ${k.height}px`);
              if (kinds !== (location.hash.endsWith('m') ? 'min dim maj min min maj maj' : 'maj min min maj maj min dim')) out.push(`the modes go ${kinds}`); if (cs.some(e => e.scrollWidth > e.clientWidth + 1)) out.push('a mode’s name does not fit its button'); if (new Set([...document.querySelectorAll('.ss-key i')].map(e => getComputedStyle(e).backgroundColor)).size !== 3) out.push('the legend has not three colors');
              const h = document.querySelector('header').getBoundingClientRect().height; if (h > (innerWidth < 1280 ? 116 : 92)) out.push(`the header is ${Math.round(h)}px high`); return out; });
            if (hits.length) bad.push(`${width} #${at}${first ? ' first visit' : ''}: ${hits.slice(0, 2).join(', ')}`); } }
        await pg.close(); }
      const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), tip = async () => { await pg.waitForTimeout(400); return pg.$eval('#scale-tip', e => e.hidden ? '' : [e.querySelector('.st-name').textContent, [...e.querySelectorAll('.st-notes b')].map(x => x.textContent).join(' '), [...e.querySelectorAll('.st-notes i')].map(x => x.textContent).join(' ')].join(' | ')).catch(() => ''); }, title = () => pg.textContent('.map-title');
      await pg.locator('.keygrid button', { hasText: /^E$/ }).hover(); say(await tip() === 'E major | E F♯ G♯ A B C♯ D♯ | 1 2 3 4 5 6 7', `on E: ${await tip()}`); const dor = pg.locator('.mode-chip', { hasText: 'Dorian' });
      await dor.hover(); say(await tip() === 'D Dorian | D E F G A B C | 1 2 ♭3 4 5 6 ♭7', `on D Dorian: ${await tip()}`); await pg.mouse.move(600, 500); say(await tip() === '', 'the card stays');
      await dor.click(); await pg.waitForTimeout(500); say(/^D Dorian/.test(await title()) && /D Dorian/.test(await pg.getAttribute('svg.fd.neck', 'aria-label')), 'the map or the neck is not in D Dorian');
      await pg.locator('.keygrid button', { hasText: /^C$/ }).click(); await pg.waitForTimeout(500); say(/^C major/.test(await title()), 'the key does not come back');
      await pg.click('button[data-level=beginner]'); await pg.locator('.keygrid button', { hasText: /^E$/ }).hover(); say(!await pg.locator('header .mode-chip').count() && await tip() === 'E major | E F♯ G♯ A B C♯ D♯ | ', `Beginner: ${await tip()}`);
      await pg.click('button[data-level=intermediate]'); await pg.click('button[data-m=blues]'); await pg.waitForTimeout(400); await pg.locator('.mode-chip', { hasText: 'blues scale' }).click(); await pg.waitForTimeout(200); say(/blues scale/.test(await pg.getAttribute('svg.fd.neck', 'aria-label')), 'the neck does not show the blues scale');
      check(!bad.length, some(bad, 10)); } },
  { name: 'composer-color', finding: 'F164, F173', does: 'With C, Am, F, G7, E7 and Gsus4 in the Composer, in C: in each color code each triad has the color its triangle has on the map, and so do the 7th chords, but by distance: there G7, E7 and Gsus4 each have a color of their own. By quality Gsus4 has none, and by function nor has E7, whose G♯ is outside the key. Change the key to A minor: the colors follow the map. Play: the chord sounding has a mark of its own. In the Blues in A, A7, D7 and E7 are the red of the map, Gm has none.',
    async run(t) { const bad = [], pg = await t.open('/?row=C_Am_F_G7_E7_Gsus4&chord=C#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(500);
      if (!await pg.locator('.composer').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const got = () => pg.evaluate(() => { const map = {}; for (const g of document.querySelectorAll('svg.map .tri:not(.rep)')) { const f = g.querySelector('.fill'), n = g.querySelector('text')?.textContent.split(/ [(/]/)[0]; if (n && f && !(n in map)) map[n] = getComputedStyle(f).fill; }
        const own = {}; for (const b of document.querySelectorAll('.ctrack .cslot:not(.held)')) own[b.querySelector('b').textContent] = b.classList.contains('filled') ? getComputedStyle(b).backgroundColor : null; return { map, own }; });
      const look = async (what, none) => { const { map, own } = await got(); for (const [c, f] of Object.entries(own)) { if (what.startsWith('dist') && /[74]$/.test(c)) { say(f, `${what}: ${c} has no color`); continue; } const tri = map[c.replace(/7$/, '')], want = none.includes(c) ? null : tri; say(want !== undefined && f === want, `${what}: ${c} is ${f}, its triangle ${tri}`); } };
      for (const c of ['mm', 'fn', 'dist']) { await pg.click(`button[data-c=${c}]`); await pg.waitForTimeout(400); await look(c, c === 'fn' ? ['E7', 'Gsus4'] : ['Gsus4']); }
      await pg.locator('.keygrid button', { hasText: /^Am$/ }).click(); await pg.waitForTimeout(700); await look('dist in Am', ['Gsus4']);
      await pg.click('.cbar button.play'); await pg.waitForTimeout(500); say(await pg.locator('.cslot.sounding').count() > 0 && await pg.$eval('.cslot.sounding', b => getComputedStyle(b).borderTopColor !== getComputedStyle(document.querySelector('.cslot:not(.sounding)')).borderTopColor), 'the chord sounding has no mark');
      const q = await t.open('/?row=A7_D7_E7_Gm#0'); await q.click('button[data-m=blues]'); await q.waitForTimeout(600); if (!await q.locator('.composer').isVisible()) await q.click('[data-dock=composer]'); await q.waitForTimeout(300);
      const b = await q.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.classList.contains('filled'))); say(b.join() === 'true,true,true,false', `in the Blues: ${b}`);
      check(!bad.length, bad.slice(0, 6).join(' · ')); } },
  { name: 'composer-widths', finding: 'review 2026-12-24', does: 'At six window widths from 1110 to 1920, with four chords in the Composer: its groups of tools do not lie over each other or leave the dock, and the More menu opens inside it. In D Dorian its list of keys reads E Dorian, not E minor; in the Blues, Blues in E.',
    async run(t) { const bad = [];
      for (const width of [1110, 1200, 1280, 1366, 1440, 1920]) { const pg = await t.open('/?row=C_Am_F_G7&chord=C#0', { viewport: { width, height: 860 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
        await pg.locator('.cg-view .cicon').last().click(); await pg.waitForTimeout(150);
        const hit = await pg.evaluate(() => { const R = e => e.getBoundingClientRect(), d = R(document.querySelector('.dock')), g = [...document.querySelectorAll('.dock-comp > .dock-name, .cgrp')], out = [], m = R(document.querySelector('.cg-view .cmenu'));
          g.forEach((e, i) => { const a = R(e), n = e.getAttribute('aria-label') ?? e.textContent; if (a.right > d.right + 1) out.push(`${n} leaves the dock`); for (const k of g.slice(i + 1)) { const b = R(k); if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push(`${n} over ${k.getAttribute('aria-label')}`); } });
          if (m.right > d.right + 1 || m.left < d.left) out.push(`the menu runs from ${Math.round(m.left)} to ${Math.round(m.right)}, the dock ends at ${Math.round(d.right)}`); return out; });
        if (hit.length) bad.push(`${width}: ${hit.slice(0, 3).join(', ')}`);
        if (width === 1440) { await pg.keyboard.press('Escape'); await pg.locator('header .mode-chip', { hasText: 'Dorian' }).click(); await pg.waitForTimeout(400); const list = async () => { await pg.locator('.cg-view .cicon').last().click(); await pg.waitForTimeout(150); return pg.$$eval('.cmove option', e => e.map(x => x.textContent)); };
          let l = await list(); if (!l.includes('E Dorian') || l.some(x => /m$/.test(x))) bad.push(`in D Dorian: ${l.slice(1, 4)}`); await pg.keyboard.press('Escape'); await pg.click('button[data-m=blues]'); await pg.waitForTimeout(400); l = await list(); if (!l.includes('Blues in E')) bad.push(`in the Blues: ${l.slice(1, 4)}`); }
        await pg.close(); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'composer-own', finding: 'review 2026-12-24', does: 'With C and F of the user\'s own in the Composer, open a link with Am, Dm and E7, and then the app again without it: C and F are still there. Open the link again and add a rest to it: now it is the one kept, and the user\'s own is among Your songs, to open again. Move it to another key and undo: the chords and the key both go back. Type Dm7b5 and add it: after a reload it is still Dm7♭5. With the keyboard, Longer pressed three times makes a chord three beats longer, the focus staying on it; a right-click on a chord does not stop the sound.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_F#0'), row = () => pg.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'rest').join(' ')), base = pg.url().split('/?')[0];
      const go = async u => { await pg.goto('about:blank'); await pg.goto(base + u); await pg.waitForTimeout(900); if (!await pg.locator('.composer').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(200); }, tool = n => pg.click(`.cbar [aria-label="${n}"]`), more = () => pg.locator('.cg-view .cicon').last().click();
      await pg.waitForTimeout(500); await tool('Insert a rest'); await tool('Undo'); await go('/?row=Am_Dm_E7#0'); say(await row() === 'Am Dm E7', `the link: ${await row()}`); await go('/#0'); say(await row() === 'C F', `the user's own after a link: ${await row()}`);
      await go('/?row=Am_Dm_E7#0'); await tool('Insert a rest'); await go('/#0'); say(/^(rest )?Am/.test(await row()) && /E7/.test(await row()), `worked on, it is not kept: ${await row()}`); await openSong(pg, 'C F'); say(await row() === 'C F', `brought back: ${await row()}`);
      const title = () => pg.textContent('.map-title'); await more(); await pg.selectOption('.cmove', 'E'); await pg.waitForTimeout(700); say(await row() === 'E A' && /^E major/.test(await title()), `in E: ${await row()}, ${await title()}`); await tool('Undo'); await pg.waitForTimeout(700); say(await row() === 'C F' && /^C major/.test(await title()), `undone: ${await row()}, ${await title()}`);
      await type(pg, 'Dm7b5'); await pg.waitForTimeout(300); await pg.locator('.pc-puts .put').first().click(); await pg.waitForTimeout(300); const was = await row(); await pg.reload(); await pg.waitForTimeout(900); say(/Dm7♭5/.test(was) && await row() === was, `reloaded: ${was} is ${await row()}`);
      await choose(pg, pg.locator('.cslot').first()); const n0 = Number(await beatsOf(pg)); await pg.click('.cmore'); await pg.locator('.ctx-menu [aria-label^="Longer"]').focus(); for (let i = 0; i < 3; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(100); } say(Number(await beatsOf(pg)) === n0 + 3, `three times longer: ${n0} to ${await beatsOf(pg)}`); await pg.keyboard.press('Escape'); say(/bar 1/.test(await pg.textContent('.composer .sr-only')), 'nothing is said to a screen reader');
      await pg.click('.cbar button.play'); await pg.waitForTimeout(400); await pg.locator('.cslot').first().click({ button: 'right' }); await pg.waitForTimeout(200); say(await pg.locator('.cslot.sounding').count() > 0 && await pg.locator('.cbar [aria-label="Pause"]').count() === 1, 'a right-click stops it');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'neck-pentatonic', finding: 'F171, F223', does: 'In C, with the scale on the neck, press Pentatonic: five notes are picked out, 1 2 3 5 6, and the words name it and say it leaves out the 4 (F) and 7 (B), which stay dimmed; nothing else moves, and the map rings the same five notes, which go with Full. Turn to D Dorian: 1 ♭3 4 5 ♭7. Turn to B Locrian: the switch is off and all seven notes are shown. Pick a chord: the scale stays, the switch with it (F237); open the Chord tab: the switch and the rings go. Reload: it is still on Pentatonic. In the Blues there is no switch.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      const ivs = () => pg.$$eval('.ds-neck .sc-note .sc-iv', e => [...new Set(e.map(x => x.textContent))].sort().join(' ')), at = () => pg.$eval('.ds-neck > svg.fd', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round).join(); }), sw = t2 => pg.locator('.ds-row .seg button', { hasText: t2 }), mode = m => pg.locator('header .mode-chip', { hasText: m }).click().then(() => pg.waitForTimeout(400));
      const a0 = await at(); await sw('Pentatonic').click(); await pg.waitForTimeout(300); say(await ivs() === '1 2 3 5 6', `in C: ${await ivs()}`); say(await at() === a0, 'the neck moves'); const rings = () => pg.locator('svg.map circle.five').count(); { const n = await rings(); say(n >= 5 && n <= 6, `${n} notes ringed on the map`); await sw('Full').click(); await pg.waitForTimeout(200); say(await rings() === 0, 'with Full the rings stay'); await sw('Pentatonic').click(); await pg.waitForTimeout(200); } const w = await pg.textContent('.nk-note'); say(/C major pentatonic: C Ionian without its 4 \(F\) and 7 \(B\)/.test(w), `the words: ${w}`);
      await mode('Dorian'); say(await ivs() === '1 4 5 ♭3 ♭7', `D Dorian: ${await ivs()}`); await mode('Locrian'); say((await ivs()).split(' ').length === 7 && await sw('Pentatonic').getAttribute('aria-disabled') === 'true', `B Locrian: ${await ivs()}`); await mode('Ionian');
      await type(pg, 'F'); await pg.waitForTimeout(300); say(await sw('Pentatonic').count() === 1 && await ivs() === '1 2 3 5 6', `the scale does not stay as F is picked: ${await ivs()}`); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await pg.waitForTimeout(300); say(!await sw('Pentatonic').count() && !await rings(), 'the switch or the rings stay with a chord'); await pg.reload(); await pg.waitForTimeout(900); await pg.locator('.ds-tabs button', { hasText: 'Scale' }).click(); await pg.waitForTimeout(300); say(await ivs() === '1 2 3 5 6', `after a reload: ${await ivs()}`);
      await pg.click('button[data-m=blues]'); await pg.waitForTimeout(500); say(!await sw('Pentatonic').count(), 'the switch is in the Blues'); check(!bad.length, bad.join(' · ')); } },
  { name: 'neck-minor', finding: 'F178, F223', does: 'In A minor with the scale on the neck and nothing picked: the seven notes of A minor, the G♯ that E brings ringed small on the neck and ringed on the map. There is no setting for a kind of minor. Pick E7 and turn to Scale: G♯ stands in place of G, beside A Aeolian the name A harmonic minor, and on the map the ring on G♯ is E7\'s own. Press A Aeolian: G is back; press A harmonic minor again. Pick G7: the key\'s own seven notes. Pick D: F♯ for F, A Dorian. From E7\'s words, E Phrygian dominant is shown from E with A starred; its ✕ takes it away. The neck does not move.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#9m', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(500); await foldPanel(pg);
      const wait = () => pg.waitForTimeout(400), lit = () => pg.$$eval('.ds-neck .sc-note > .sc-lab', e => [...new Set(e.map(x => x.textContent))].sort().join(' ')), chips = () => pg.$$eval('.pc.scale', e => e.map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' | ')), at = () => pg.$eval('.ds-neck > svg.fd', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round).join(); }), scale = () => pg.locator('.ds-tabs button', { hasText: 'Scale' }).click().then(wait);
      const pick = async c => { await type(pg, c); await wait(); await scale(); };
      say(await lit() === 'A B C D E F G' && await pg.locator('.sc-extra').count() > 0 && await pg.locator('svg.map circle.raised').count() === 1, `at rest: ${await lit()}, ${await pg.locator('svg.map circle.raised').count()} rings on the map`); say(await pg.$$eval('.ds-row .seg button', e => e.map(x => x.textContent).join()) === 'Full,Pentatonic', 'a setting for the kind of minor'); const a0 = await at();
      await pick('E7'); say(await lit() === 'A B C D E F G♯' && await chips() === 'A Aeolian | A harmonic minor*', `E7: ${await lit()}, ${await chips()}`); say(/Over E7: G♯ in place of G/.test(await pg.textContent('.nk-note')), 'E7: the words'); say(await at() === a0, 'the neck moves'); say(await pg.locator('svg.map circle.raised, .sc-extra').count() === 0, 'the ring at rest stays with E7');
      await pg.locator('.pc.scale').first().click(); await wait(); say(await lit() === 'A B C D E F G', `the home's pressed: ${await lit()}`); await pg.locator('.pc.scale').nth(1).click(); await wait(); say(/G♯/.test(await lit()), 'the scale over E7 does not come back');
      await pick('G7'); say(await lit() === 'A B C D E F G' && await chips() === 'A Aeolian*', `G7: ${await lit()}, ${await chips()}`); await pick('D'); say(await lit() === 'A B C D E F♯ G' && await chips() === 'A Aeolian | A Dorian*', `D: ${await lit()}, ${await chips()}`);
      await type(pg, 'E7'); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); await cardOn(pg); await pg.locator('.chord-card .own').click(); await wait(); say(await chips() === 'A Aeolian | E Phrygian dominant*' && await pg.locator('.ds-neck .home-star').count() > 0, `from its words: ${await chips()}`); await pg.click('.pc-temp .x-close'); await wait(); say(await chips() === 'A Aeolian | A harmonic minor*', `its ✕: ${await chips()}`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'composer-repeat', finding: 'F162', does: 'With C, Am, F and G7 in the Composer, a bar each, choose Am and press Repeat this bar in its menu: the signs of a repeat stand round its bar, ×2, and the time grows by a bar. Every sign stands in the middle of its button (F238). Press the ×2: played three times; drag its last sign to the end of F: both are in it, and one undo takes that back. At 240 beats a minute from the top: C, then Am and F three times over, then G7, the last sign counting 1 of 3, 2 of 3, 3 of 3. The address opens the same again. Take the repeat away: the signs go.',
    async run(t) { const bad = [], pg = await t.open('/?row=C_Am_F_G7&bpm=240#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const time = async () => (await pg.textContent('.ctime')).replace(/.*\//, '').trim(), n = () => pg.locator('.crep').count(), addr = async () => new URL(await linkTo(pg)).searchParams.get('row');
      await pg.locator('.cslot').nth(1).click(); await onChord(pg, 'Repeat this bar'); say(await n() === 2 && await pg.textContent('.crep.z b') === '×2' && await time() === '0:05', `repeated: ${await n()} signs, ${await time()}`);
      { const off = await pg.$$eval('.cbar .cicon', e => e.flatMap(b => { const v = b.querySelector('svg'); if (!v || !b.offsetWidth) return []; const r = b.getBoundingClientRect(), s = v.getBoundingClientRect(), dx = s.left + s.width / 2 - r.left - r.width / 2, dy = s.top + s.height / 2 - r.top - r.height / 2; return Math.max(Math.abs(dx), Math.abs(dy)) > 1 ? [`${b.getAttribute('aria-label')} by ${dx.toFixed(1)}, ${dy.toFixed(1)}`] : []; })); say(!off.length && !await pg.locator('.cbar [aria-label^="Repeat"], .cbar [aria-label^="Delete"]').count(), `signs off the middle of their buttons: ${off.join('; ')}`); }
      await pg.click('.crep.z .crepg'); await pg.click('.ctx-menu [aria-label="One time more"]'); await pg.waitForTimeout(150); say(await pg.textContent('.crep.z b') === '×3' && await time() === '0:06', `three times: ${await time()}`); await pg.keyboard.press('Escape');
      const g = await pg.locator('.crep.z .crepg').boundingBox(), f = await pg.locator('.cslot').nth(2).boundingBox(); await pg.mouse.move(g.x + g.width - 4, g.y + 8); await pg.mouse.down(); await pg.mouse.move(f.x + f.width - 6, g.y + 8, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(250); say(await addr() === 'C_x3_Am_F_end_G7', `dragged: ${await addr()}`);
      await pg.click('[aria-label="Undo"]'); say(await addr() === 'C_x3_Am_end_F_G7', `undone: ${await addr()}`); await pg.click('[aria-label="Redo"]');
      await pg.evaluate(() => { window.__r = []; new MutationObserver(() => { const b = document.querySelector('.cslot.sounding b'), z = document.querySelector('.crep.z b')?.textContent, k = b && `${b.textContent} ${z}`; if (k && k !== window.__r.at(-1)) window.__r.push(k); }).observe(document.querySelector('.ctrack'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
      await pg.locator('.cslot').first().click(); await pg.keyboard.press('Space'); await pg.waitForTimeout(9200);
      const heard = (await pg.evaluate(() => window.__r)).map(x => x.split(' ')[0]).filter((x, i, l) => x !== l[i - 1]).join(' '), rounds = new Set(await pg.evaluate(() => window.__r.map(x => x.replace(/^\S+ /, '')))); say(heard === 'C Am F Am F Am F G7', `heard: ${heard}`); say(['1 of 3', '2 of 3', '3 of 3'].every(x => rounds.has(x)), `the sign counts ${[...rounds].join(', ')}`);
      const q = await t.open(`/?row=${await addr()}#0`); await q.waitForTimeout(500); say(await q.locator('.crep').count() === 2 && await q.textContent('.crep.z b') === '×3', 'the address does not keep the repeat');
      await pg.locator('.cslot').nth(2).click(); await onChord(pg, 'Take the repeat away'); say(!await n() && await addr() === 'C_Am_F_G7', `taken away: ${await addr()}`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'composer-rows', finding: 'F162', does: 'A song of 115 bars, five minutes at 92 beats a minute, opens in one long row; the button for rows lays it out as a page: whole bars in each row, 4 or 8 of them (one crowded bar in a song of long bars does not thin out the page), each bar as wide as it was in the long row, the barlines under one another, two or three rows in sight over the neck and more with the neck folded, and the map still in sight. Choose the last chord: its row scrolls into sight. Drag a chord to the row below: it lands there. Play from the second row: the marker stays in sight as it goes into the third. Narrow the window: the rows are laid out again. Pressing a chord answers within a fifth of a second.',
    async run(t) { const bad = [], row = Array.from({ length: 115 }, (_, i) => ['C', 'Am', 'F', 'G7'][i % 4]).join('_'), pg = await t.open(`/?row=${row}#0`, { viewport: { width: 1440, height: 900 } }), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(700);
      const see = () => pg.evaluate(() => { const s = document.querySelector('.cscroll'), ns = [...document.querySelectorAll('.cline')].filter(e => e.textContent), tops = [...new Set(ns.map(e => e.offsetTop))], per = ns.filter(e => e.offsetTop === tops[0]).length; return { rows: tops.length, per, whole: tops.slice(0, -1).every(y => ns.filter(e => e.offsetTop === y).length === per), under: ns.every((e, i) => Math.abs(parseFloat(e.style.left) - parseFloat(ns[i % per].style.left)) < 1), inSight: s.clientHeight / (tops[1] - tops[0] || s.clientHeight), over: s.scrollWidth - s.clientWidth }; });
      say((await see()).rows === 1, 'it does not open in one row'); say(/5:00/.test(await pg.textContent('.ctime')), `the time: ${await pg.textContent('.ctime')}`); await pg.click('[aria-label="In rows, as on a page"]'); await pg.waitForTimeout(400);
      let v = await see(); say([4, 8].includes(v.per) && v.whole && v.under && v.over <= 1 && [2, 3].includes(Math.round(v.inSight)), `in rows: ${JSON.stringify(v)}`);
      { const q = await t.open(`/?row=${Array.from({ length: 10 }, (_, i) => (i === 3 ? 'G.8_Cadd9.8_Em7.8_Bbm7b5.7h_D%20F%23%20G%20E%20A.0h' : 'G.8_Cadd9.8_Em7.8_D.8')).join('_')}&meter=8#7`, { viewport: { width: 1440, height: 900 } }); await q.waitForTimeout(600); const wide = () => q.$$eval('.cslot[data-i]', e => [0, 1, 2, 5, 40].map(i => Math.round(e.find(x => x.dataset.i === String(i)).getBoundingClientRect().width)).join(' ')), long = await wide(); await q.click('[aria-label="In rows, as on a page"]'); await q.waitForTimeout(300); const page = (await wide()).split(' '); say(long.split(' ').every((w, i) => Math.abs(w - page[i]) <= 4), `chords ${long} px wide in the long row, ${page.join(' ')} on the page`);      // (4: the page's scroll bar)
        await q.screenshot({ path: `.ui-check/shots/rows-crowded-${t.target}.png` });
        const n = await q.$$eval('.cline', e => { const xs = e.filter(x => x.textContent), top = xs[0].offsetTop; return xs.filter(x => x.offsetTop === top).length; }); say(n === 4, `one crowded bar in forty: ${n} bars in a row, not 4`); }
      const map = await pg.evaluate(() => document.querySelector('.dock').getBoundingClientRect().top - document.querySelector('svg.map').getBoundingClientRect().top); say(map > 180, `${Math.round(map)}px of the map are in sight`);
      await pg.click('[data-dock=neck]'); await pg.waitForTimeout(400); say((await see()).inSight >= v.inSight && (await see()).inSight > 2.5, 'fewer rows with the neck folded'); await pg.click('[data-dock=neck]'); await pg.waitForTimeout(400);
      const seen = q => pg.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(), s = document.querySelector('.cscroll').getBoundingClientRect(); return r.top >= s.top - 2 && r.bottom <= s.bottom + 2; }, q);
      await pg.locator('.composer').focus(); await pg.keyboard.press('End'); await pg.waitForTimeout(300); say(await seen('.cslot.sel') && await pg.getAttribute('.cslot.sel', 'data-i') === '114', 'the last chord is not in sight'); await pg.keyboard.press('Home'); await pg.waitForTimeout(300);
      const a = await pg.locator('.cslot').nth(0).boundingBox(), b = await pg.locator('.cslot').nth(v.per + 1).boundingBox(); await pg.mouse.move(a.x + 20, a.y + 12); await pg.mouse.down(); await pg.mouse.move(b.x + b.width - 12, b.y + 12, { steps: 10 }); await pg.mouse.up(); await pg.waitForTimeout(300); say(await pg.getAttribute('.cslot.sel', 'data-i') === String(v.per + 1), `dragged a row down, it is chord ${Number(await pg.getAttribute('.cslot.sel', 'data-i')) + 1}`);
      const ms = await pg.evaluate(async () => { const b = document.querySelectorAll('.cslot')[3], at = performance.now(), o = { bubbles: true, button: 0, clientX: b.getBoundingClientRect().left + 9, clientY: b.getBoundingClientRect().top + 9 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); dispatchEvent(new PointerEvent('pointerup', o)); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - at); }); say(ms < 200, `a press takes ${ms} ms`);
      await pg.fill('.cbpm', '300'); await pg.keyboard.press('Enter'); await pg.locator('.cslot').nth(v.per * 2 - 1).click(); await pg.keyboard.press('Space'); await pg.waitForTimeout(1900); say(Number(await pg.getAttribute('.cslot.sounding', 'data-i')) >= v.per * 2 && await seen('.cslot.sounding'), 'the marker plays out of sight'); await pg.keyboard.press('Space');
      await pg.setViewportSize({ width: 1180, height: 900 }); await pg.waitForTimeout(600); v = await see(); say(v.whole && v.under && v.over <= 1, `narrower: ${JSON.stringify(v)}`);
      check(!bad.length, bad.join(' · ')); return `a press in 115 bars: ${ms} ms`; } },
  { name: 'composer-fits', finding: 'F219', does: 'Four bars fit in one row: there is no button for rows, no word "Bass" beside the bass line, and nothing to scroll. Add chords until the row is full: the button comes, the other tools where they were; press it: rows. Take chords out until it fits: one row again and no button; undo, and the rows are back. Twelve bars that fit on a wide window and not on a narrow one: there the button shows.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, row = n => Array(n).fill('C_Am_F_G7').join('_'), pg = await t.open(`/?row=${row(1)}#0`, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(700);
      const see = () => pg.evaluate(() => { const s = document.querySelector('.cscroll'), b = document.querySelector('.cg-view [aria-label^="In "]'); return { b: b ? b.getAttribute('aria-label') : '', over: s.scrollWidth > s.clientWidth + 1, lines: new Set([...document.querySelectorAll('.cline')].map(e => e.offsetTop)).size, bass: /\bBass\b/.test(document.querySelector('.composer').textContent), more: Math.round(document.querySelector('.cg-view').getBoundingClientRect().right), play: Math.round(document.querySelector('.cicon.play').getBoundingClientRect().left) }; });
      await pg.locator('.cslot').last().click(); await pg.waitForTimeout(600); const a = await see(); say(!a.b && !a.over && a.lines === 1 && !a.bass, `four bars: ${JSON.stringify(a)}`);
      await pg.locator('.composer').focus(); await pg.keyboard.press('ControlOrMeta+c'); let n = 0, v = a; while (n < 40 && !v.b) { await pg.keyboard.press('ControlOrMeta+v'); n++; await pg.waitForTimeout(30); v = await see(); say(v.over === !!v.b, `${n} added: ${v.over ? 'it scrolls without the button' : 'the button with nothing to scroll'}`); }
      say(n > 2 && n < 40 && v.b === 'In rows, as on a page' && v.more === a.more && v.play === a.play, `after ${n} more: ${JSON.stringify(v)} from ${JSON.stringify(a)}`);
      await pg.click('.cg-view [aria-label="In rows, as on a page"]'); await pg.waitForTimeout(300); v = await see(); say(v.lines === 2 && v.b === 'In one long row', `pressed: ${JSON.stringify(v)}`);
      await pg.keyboard.press('Shift+Backspace'); await pg.waitForTimeout(200); v = await see(); say(v.lines === 1 && !v.b && !v.over, `one out: ${JSON.stringify(v)}`); await pg.keyboard.press('ControlOrMeta+z'); await pg.waitForTimeout(200); v = await see(); say(v.lines === 2, `undone: ${JSON.stringify(v)}`);
      const q = await t.open(`/?row=${row(3)}#0`, { viewport: { width: 1600, height: 900 } }); await q.waitForTimeout(700); const w = await see.call(null) && await q.locator('.cg-view [aria-label^="In "]').count(); await q.setViewportSize({ width: 900, height: 900 }); await q.waitForTimeout(700); say(!w && await q.locator('.cg-view [aria-label^="In "]').count() === 1, 'a narrower window does not bring the button');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'panel-stays', finding: 'F220, F253', does: 'On a first visit a chord picked opens the right panel. Esc folds it and the chord stays; Esc again lets the chord go. From then on it stays folded: another chord, a note, a move, a chord in the Composer, the Blues view, a reload; it floats, on a laptop and on a large screen: the map, the neck and the buttons over the map have the same size and place with it open or folded, and it covers neither those buttons nor the Composer. Open it by a tab on its rail: it stays open and follows each pick, after a reload too, until it is folded. An open card closes by Esc before the panel does.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_Am_F_G7#0', { viewport: { width: 1280, height: 790 } }); await pg.waitForTimeout(600);
      const open = () => pg.evaluate(() => !document.querySelector('.rightcol').classList.contains('folded')), wait = () => pg.waitForTimeout(300), chord = () => pg.inputValue('#chord-in'), spots = () => pg.evaluate(() => ['svg.map', '.dock', '.ds-neck > svg.fd', '.zoom', '.mapnav'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); })), title = () => pg.textContent('aside.panel .pane:not([hidden])');
      say(!await open(), 'open before anything is picked'); await type(pg, 'Dm'); await wait(); say(await open(), 'the first chord does not open it'); const p0 = await spots(); { const o = await pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('.rightcol'); return { map: r('svg.map').right - p.left, tools: Math.max(...[...document.querySelectorAll('.cbar .cgrp')].map(e => e.getBoundingClientRect().right)) - p.left, zoom: p.top - r('.zoom').bottom, song: r('.cscroll').right - p.left }; }); say(o.map > 200 && o.tools <= 0 && o.zoom >= 0 && o.song <= 1, `floating: ${JSON.stringify(o)}`); }
      await pg.locator('aside.panel button.info').first().click(); await wait(); await pg.keyboard.press('Escape'); await wait(); say(await open(), 'Esc on an open card folds the panel too');
      await pg.locator('.chead').first().evaluate(() => document.activeElement?.blur()); await pg.keyboard.press('Escape'); await wait(); say(!await open() && await chord() === 'Dm', `Esc: ${await open() ? 'open' : 'folded'}, the chord "${await chord()}"`); say(JSON.stringify(await spots()) === JSON.stringify(p0), `folded, things moved: ${JSON.stringify([p0, await spots()])}`);
      await pg.keyboard.press('Escape'); await wait(); say(await chord() === '', `Esc again: "${await chord()}" stays`);
      await type(pg, 'G7'); await wait(); say(!await open(), 'a chord typed opens it'); await pg.locator('.cslot').nth(1).click(); await wait(); say(!await open(), 'a chord of the Composer opens it'); await pg.click('button[data-m=blues]'); await wait(); say(!await open(), 'the Blues opens it'); await pg.click('button[data-m=key]'); await wait();
      await pg.reload(); await pg.waitForTimeout(600); await type(pg, 'F'); await wait(); say(!await open(), 'after a reload a chord opens it');
      await pg.click('.rightcol [data-tab=pick]'); await wait(); say(await open() && /^F/.test(await title()), 'its tab does not open it on F'); await type(pg, 'Em'); await wait(); say(await open() && /^Em/.test(await title()), 'open, it does not follow the pick');
      await pg.reload(); await pg.waitForTimeout(600); say(await open(), 'open, it does not stay so on the next visit'); await pg.click('.rc-fold'); await wait(); say(!await open(), 'its button does not fold it');
      const w = await t.open('/?row=C_Am_F_G7&chord=Dm#0', { viewport: { width: 1920, height: 1080 } }); await w.waitForTimeout(700); const wide = () => w.evaluate(() => ['svg.map', '.dock', '.ds-neck > svg.fd', '.zoom', '.mapnav'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }));
      const o1 = await w.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), p = r('.rightcol'); return { floats: !!document.querySelector('.stage.float'), map: r('svg.map').right - p.left, zoom: p.top - r('.zoom').bottom, song: r('.cscroll').right - p.left }; }); say(o1.floats && o1.map > 200 && o1.zoom >= 0 && o1.song <= 1, `on a large screen it does not float clear: ${JSON.stringify(o1)}`);
      const w0 = await wide(); await w.click('.rc-fold'); await w.waitForTimeout(400); const w1 = await wide(); say(JSON.stringify(w0) === JSON.stringify(w1), `on a large screen, folded, things moved: ${JSON.stringify([w0, w1])}`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'guitar-sound', finding: 'F132', does: 'Beside the name On guitar, a menu offers Nylon guitar, Clean electric, Jazz electric and Synth; it opens on the nylon-string and no recording is loaded with the page, only once the Composer opens. For each guitar: choose it (one file comes, from the app itself, and nothing sounds), then play C, Am and G7, struck once each: every note of their shapes is played from the recording, within three frets of the note recorded, and is loud from its very start. The Synth plays again when chosen. A guitar chosen is there on the next visit. When its file cannot be had, it is said and the synth plays.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, init = `window.__b = []; window.__o = 0; window.__ctx = 0; { const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w, at) { const d = this.buffer.getChannelData(0), r = this.buffer.sampleRate, top = (a, z) => { let m = 0; for (let i = Math.floor(a * r); i < z * r; i++) m = Math.max(m, Math.abs(d[i])); return m; }; window.__b.push([this.playbackRate.value, top(at, at + 0.012) / top(at, at + 0.4)]); return go.apply(this, arguments); }; const os = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function () { window.__o++; return os.apply(this, arguments); }; const A = AudioContext; window.AudioContext = class extends A { constructor() { super(); window.__ctx++; } }; }`;
      const quiet = await t.open('/#0'), came = []; quiet.on('request', r => { if (/\.mp3/.test(r.url())) came.push(r.url()); }); await quiet.waitForTimeout(2200); say(!came.length, 'a recording is loaded with the page'); await quiet.click('[data-dock=composer]'); await quiet.waitForTimeout(500); say(came.length === 1 && /nylon/.test(came[0]), `the Composer opened: ${came.length} files`); await quiet.close();
      const pg = await t.open('/?row=C.1_Am.1_G7.1&bpm=240&strum=once#0', { init }), files = []; pg.on('request', r => { if (/\.mp3/.test(r.url())) files.push(r.url()); }); await pg.waitForTimeout(600); const pick = '.dsound select';
      const names = await pg.$$eval(`${pick} option`, e => e.map(x => x.textContent).join()); say(names === 'Nylon guitar,Clean electric,Jazz electric,Synth' && await pg.inputValue(pick) === 'nylon' && !files.length, `it opens on ${await pg.inputValue(pick)}, with ${names}`);
      const play = async p => { await p.evaluate(() => { window.__b = []; window.__o = 0; }); await p.locator('.cslot').first().click(); await p.keyboard.press('Space'); await p.waitForTimeout(1300); return p.evaluate(() => ({ b: window.__b, o: window.__o })); };
      for (const [k, s] of ['nylon', 'clean', 'jazz'].entries()) { await pg.selectOption(pick, s); await pg.waitForFunction(() => !document.querySelector('.snd-state')?.textContent, null, { timeout: 15000 }).catch(() => bad.push(`${s} does not come`)); say(files.length === k + 1, `${s}: ${files.length} files`); if (!k) say(await pg.evaluate(() => window.__ctx) === 0, 'choosing a sound opens the audio');
        const { b, o } = await play(pg); say(b.length === 16 && !o, `${s}: ${b.length} notes from the recording, ${o} from the synth`); say(b.every(([r]) => Math.abs(12 * Math.log2(r)) < 3.01), `${s}: shifted by ${Math.max(...b.map(([r]) => Math.abs(12 * Math.log2(r)))).toFixed(1)} frets`); say(b.every(([, l]) => l > 0.1), `${s}: a note starts late or in silence (${Math.min(...b.map(x => x[1])).toFixed(2)})`); }
      await pg.selectOption(pick, 'synth'); const y = await play(pg); say(y.o === 16 && !y.b.length, `the synth: ${y.o} notes`);
      await pg.selectOption(pick, 'clean'); await pg.reload(); await pg.waitForTimeout(400); const z = await play(pg); await pg.waitForTimeout(700); say(await pg.inputValue(pick) === 'clean' && (await pg.evaluate(() => window.__b.length)) > 0, `the next visit: ${await pg.inputValue(pick)}, ${z.b.length} notes`);
      const q = await t.open('/?row=C.1_Am.1_G7.1&bpm=240&strum=once#0', { init }); await q.route('**/*.mp3', r => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'none' })); await q.selectOption(pick, 'jazz'); await q.waitForTimeout(500); say(/synth plays/.test(await q.textContent('.snd-state')), 'a file that cannot be had is not said'); const f = await play(q); say(f.o === 16, `then the synth: ${f.o} notes`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'tour-sync', finding: 'F353', does: 'Run the demo, find its fourth chord and press play, on the nylon guitar. What comes out is recorded: each chord\'s first sound against the moment the marker crosses its barline, put at the time it is heard: never more than 60 ms apart.',
    async run(t) { const bad = [], init = `window.__on = []; window.__m = []; { const join = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to) { if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext) && !this.context.__tap) { const c = this.context, an = c.__tap = c.createAnalyser(); window.__c = c; an.fftSize = 256; join.call(this, an); } return join.apply(this, arguments); }; const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w) { window.__on.push([w, this.playbackRate.value]); return go.apply(this, arguments); }; }`;
      const pg = await t.open('/#0', { init }); await pg.waitForTimeout(800); await pg.click('.demo-go'); await pg.waitForTimeout(1800);
      { const at = await pg.evaluate(() => { const g = document.querySelector('.tour-glow polygon').getBoundingClientRect(); return [g.left + g.width / 2, g.top + g.height / 2]; }); await pg.mouse.click(...at); await pg.waitForTimeout(900); await pg.click('svg.map .addb.tour-lit'); await pg.waitForTimeout(700); }
      await pg.evaluate(() => { window.__on = []; const f = () => { const h = document.querySelector('.chead'); if (h) { const c = window.__c, s = c.getOutputTimestamp?.(), p = performance.now(), said = (c.baseLatency || 0) + (c.outputLatency || 0), lag = Math.max(said, s?.performanceTime ? c.currentTime - s.contextTime - (p - s.performanceTime) / 1000 : 0); window.__m.push([c.currentTime - lag, parseFloat(h.style.left), lag]); } requestAnimationFrame(f); }; f(); });
      await pg.click('.cbar button.play'); await pg.waitForTimeout(7000);
      const r = await pg.evaluate(() => { const xs = [...document.querySelectorAll('.cline:not(.end)')].map(e => parseFloat(e.style.left)), on = [...new Set(window.__on.map(o => +o[0].toFixed(3)))].sort((a, b) => a - b), t0 = on[0], bar = 4 * 60 / 172;
        return { lag: window.__m.at(-1)?.[2], n: window.__m.length, off: xs.slice(1, 3).map((x, k) => { const m = window.__m.find(v => v[0] > t0 + 0.2 && v[1] >= x); return m ? Math.round((m[0] - (t0 + (k + 1) * bar)) * 1000) : null; }), bar }; });
      if (r.off.some(x => x === null || Math.abs(x) > 60)) bad.push(`the marker is off the sound by ${r.off.join(', ')} ms`); check(!bad.length, bad.join(' · ') + JSON.stringify(r)); return `off by ${r.off.join(', ')} ms, the speakers' delay ${Math.round(r.lag * 1000)} ms`; } },
  { name: 'move-label', finding: 'F359', does: 'In C pick F and press P on the map: the move to Fm is shown, and its row in the panel carries the same label as the map, a white P on black, with what it is in words, parallel minor. Press that label: the panel goes down to the move itself under Smoothest moves, on show, and nothing is let go; the same for R and L, and by the keyboard. At Beginner in Beginner\'s words.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), wait = (ms = 400) => pg.waitForTimeout(ms); await wait(500);
      await type(pg, 'F'); await wait(600); await pg.evaluate(() => { const b = [...document.querySelectorAll('svg.map .badge')].find(x => x.querySelector(':scope > text')?.textContent === 'P'); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await wait(700);
      const on = () => pg.$$eval('.panel .mrow[aria-pressed="true"]', e => e.map(x => x.querySelector('b').textContent)); say((await on())[0] === 'Fm', `P on the map: ${await on()}`);
      for (const [l, name, to] of [['P', /parallel minor/i, 'Fm'], ['R', /relative minor/i, 'Dm'], ['L', /leading-tone exchange/i, 'Am']]) { const link = pg.locator('.panel .mrow .to-smooth', { has: pg.locator('.mbadge', { hasText: new RegExp(`^${l}$`) }) }).first(); if (!await link.count()) { const more = pg.locator('.panel .csec', { hasText: 'Where it goes' }).locator('button', { hasText: /more$/ }); if (await more.count()) { await more.first().click(); await wait(); } }
        if (!await link.count()) { say(false, `${l}: no row carries it`); continue; } await link.scrollIntoViewIfNeeded(); const w = await link.evaluate(e => { const b = getComputedStyle(e.querySelector('.mbadge')), m = document.querySelector('svg.map .badge circle'), x = m && getComputedStyle(m); return { words: e.textContent, same: !x || b.backgroundColor === x.fill, ink: b.color, size: e.querySelector('.mbadge').getBoundingClientRect().width }; }); say(name.test(w.words) && w.same && w.size >= 20, `${l}: ${JSON.stringify(w)}`); if (l === 'P') await pg.screenshot({ path: `.ui-check/shots/move-label-${t.target}.png` });
        if (l === 'R') { await link.focus(); await pg.keyboard.press('Enter'); } else await link.click(); await wait(900); const at = await pg.evaluate(l => { const r = [...document.querySelectorAll('.panel .mrow')].find(x => x.querySelector(':scope > .mbadge')?.textContent === l), b = r?.getBoundingClientRect(), p = document.querySelector('.panel').getBoundingClientRect(); return r ? { to: r.querySelector('b').textContent, on: r.getAttribute('aria-pressed'), seen: b.top >= p.top && b.bottom <= p.bottom } : null; }, l); say(at && at.to === to && at.on === 'true' && at.seen, `${l} pressed: ${JSON.stringify(at)}`); if (l === 'P') await pg.screenshot({ path: `.ui-check/shots/move-label-to-${t.target}.png` }); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'scale-compare', finding: 'F358', does: 'In G, on the neck\'s Scale tab, press Compare: the other modes of G, each with the notes that differ. Pick G Mixolydian: it stands beside G Ionian with a ✕, and the neck shows it; home, the map and its name stay G major. Press one name, then the other: each scale in turn. Transition: only F♯ and F, in two colors, an arrow from each to the next fret down, and in words, one note changes, 7 to ♭7. Press Compare again for G Phrygian: four notes. ⌘ (Ctrl) and a click on D among the keys: D Ionian beside it, C to C♯, home moving from G to D; on a mode of the strip: the same seven notes. A chord picked leaves it there; the ✕ takes it away. At Beginner there is none of it, and the click sets the key.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#7', { viewport: { width: 1440, height: 900 } }), wait = (ms = 350) => pg.waitForTimeout(ms); await wait(700); const shot = n => pg.screenshot({ path: `.ui-check/shots/compare-${n}-${t.target}.png` });
      const scale = async () => { if (await pg.locator('.dock-neck [role=tab]', { hasText: 'Scale' }).count()) await pg.locator('.dock-neck [role=tab]', { hasText: 'Scale' }).click(); await wait(200); }, names = () => pg.$$eval('.ds-subject .pc.scale', e => e.map(x => x.textContent.trim() + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', ')), said = () => pg.textContent('.nk-note'), bold = () => pg.$$eval('.fd .sc-note', e => [...new Set(e.map(x => x.querySelector('.sc-lab').textContent))].sort().join(' ')), home = () => pg.textContent('.map-title');
      const mode = async n => { await pg.click('.ds-compare'); await wait(200); await pg.locator('.ctx-menu button', { hasText: n }).click(); await wait(); };
      await scale(); await pg.click('.ds-compare'); await wait(200); await shot('menu'); const menu = await pg.textContent('.ctx-menu'); say((menu.match(/Ionian|Dorian|Phrygian|Lydian|Mixolydian|Aeolian|Locrian/g) ?? []).join(' ') === 'Ionian Dorian Phrygian Lydian Mixolydian Aeolian Locrian' && /G DorianMinorG minor with ♭6 → 6 · notes of F major/.test(menu) && /G LydianMajorG major with 4 → ♯4 · notes of D major/.test(menu) && /G LocrianDiminishedG minor with 2 5 → ♭2 ♭5 · notes of A♭ major/.test(menu) && await pg.locator('.ctx-menu button:disabled', { hasText: 'G Ionian' }).count() === 1, `the modes of G: ${menu}`); await pg.keyboard.press('Escape');
      await mode('G Mixolydian'); say(await names() === 'G Ionian, G Mixolydian*', `beside: ${await names()}`); say(await bold() === 'A B C D E F G', `G Mixolydian on the neck: ${await bold()}`); say(/^G major/.test((await home()).trim()), `home moved: ${await home()}`); say(/One note changes: F♯ → F \(7 → ♭7\)/.test(await said()), `in words: ${await said()}`); await shot('one');
      await pg.locator('.pc.scale').first().click(); await wait(); say(await names() === 'G Ionian*, G Mixolydian' && await bold() === 'A B C D E F♯ G', `turned back: ${await names()}, ${await bold()}`); await pg.locator('.pc.scale').nth(1).click(); await wait(); say(await names() === 'G Ionian, G Mixolydian*', 'and forth');
      const both = () => pg.locator('.dock-neck button', { hasText: /^Transition$/ }).click(); await both(); await wait(); say(await bold() === 'F F♯', `what changes: ${await bold()}`); const a = await pg.evaluate(() => ({ from: document.querySelectorAll('.fd .sc-note.tr.from').length, to: document.querySelectorAll('.fd .sc-note.tr.to').length, arrows: document.querySelectorAll('.fd path.tr-line').length })); say(a.from >= 2 && a.from === a.to && a.arrows >= 2, `drawn: ${JSON.stringify(a)}`); await shot('change');
      await mode('G Phrygian'); say(/Four notes change/.test(await said()) && /The same home, G/.test(await said()), `Phrygian: ${await said()}`); await shot('phrygian');
      const held = process.platform === 'darwin' ? 'Meta' : 'Control'; await pg.locator('button[data-r="2"][data-k=""]').first().click({ modifiers: [held] }); await wait(); say(/D Ionian/.test(await names()) && /C → C♯/.test(await said()) && /Home moves from G to D/.test(await said()) && /^G major/.test((await home()).trim()), `a key clicked with ${held}: ${await names()}, ${await said()}, ${await home()}`); await shot('key');
      await pg.locator('.mode-line .mode-chip', { hasText: 'Dorian' }).click({ modifiers: [held] }); await wait(); say(/A Dorian/.test(await names()) && /The same seven notes, counted from A/.test(await said()) && /^G major/.test((await home()).trim()), `a mode of the strip: ${await names()}, ${await said()}`);
      await type(pg, 'D7'); await wait(500); await scale(); say(/A Dorian/.test(await names()), `a chord picked takes it away: ${await names()}`); await pg.locator('.pc-temp .x-close').first().click(); await wait(); say(!/Dorian/.test(await names()), 'the ✕ does not take it away');
      await pg.locator('button', { hasText: /^Beginner$/ }).click(); await wait(); await scale(); say(!await pg.locator('.ds-compare').count(), 'at Beginner too'); await pg.locator('button[data-r="2"][data-k=""]').first().click({ modifiers: [held] }); await wait(600); say(/^D major/.test((await home()).trim()), 'at Beginner the click does not set the key');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'chuck', finding: 'F340', does: 'Play a chord struck on the beat and muted after it, on the nylon guitar and on the synth, and record what comes out. The muted stroke is the pick crossing the strings, not a click: it lasts some 40 to 160 thousandths of a second, rises more than once, is dull with a little of the pick in it (most of it, but not all, under 1500 Hz on a downstroke), quieter than the chord and gone before the next beat.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, got = []; let again = false;
      const init = `window.__pcm = []; { const join = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to) { if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext) && !this.context.__tap) { const c = this.context, tap = c.__tap = c.createScriptProcessor(1024, 1, 1); window.__rate = c.sampleRate; tap.onaudioprocess = e => window.__pcm.push(new Float32Array(e.inputBuffer.getChannelData(0))); join.call(this, tap); join.call(tap, to); } return join.apply(this, arguments); }; }`;
      for (const [snd, last] of ['nylon', 'clean', 'jazz', 'synth'].flatMap(s => [[s, false], [s, true]])) { if (last && !again) continue; again = false; const pg = await t.open('/?row=Am.4.x02210&bpm=60&strum=D-d-----#0', { init: `localStorage.setItem('tonnetz-sound', '${snd}'); ${init}` }); await pg.waitForTimeout(1500);
        await pg.locator('.cslot').first().click(); await pg.keyboard.press('Space'); await pg.waitForTimeout(3600);
        const m = await pg.evaluate(() => { const r = window.__rate, all = new Float32Array(window.__pcm.reduce((n, b) => n + b.length, 0)); let k = 0; for (const b of window.__pcm) { all.set(b, k); k += b.length; }
          const F = Math.round(r * 0.002), env = []; for (let i = 0; i + F < all.length; i += F) { let p = 0; for (let j = i; j < i + F; j++) p += all[j] ** 2; env.push(Math.sqrt(p / F)); }
          const one = env.findIndex(v => v > 0.01), two = one + Math.round(1 / 0.002), from = two - 25, span = env.slice(from, from + 200), top = Math.max(...span), loud = Math.max(...env.slice(one, one + 100));
          const a = span.findIndex(v => v > top * 0.25), z = span.findLastIndex(v => v > top * 0.1); let rises = 0; for (let i = a + 1; i < a + 30; i++) if (span[i] > span[i - 1] * 1.12 && span[i] > top * 0.3) rises++;
          const s = (from + a) * F, N = 4096, x = all.slice(s, s + N); let low = 0, whole = 0; for (let b = 1; b < N / 8; b++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const w = 2 * Math.PI * b * n / N; re += x[n] * Math.cos(w); im -= x[n] * Math.sin(w); } const p = re * re + im * im, hz = b * r / N; whole += p; if (hz < 1500) low += p; }
          return { ms: (z - a) * 2, rises, low: low / whole, level: Math.max(...span.slice(36)) / loud, after: Math.max(...env.slice(from + 200, from + 260)) / top }; });
        // (recorded in the page itself, which a busy machine cuts short: what is off once is recorded again, and must be off twice)
        if (!last && !(m.ms >= 40 && m.ms <= 160 && m.rises >= 2 && m.low > 0.6 && m.low < 0.97 && m.level > 0.2 && m.level < 0.62 && m.after < 0.1)) { again = true; await pg.close(); continue; }
        got.push(`${snd}: ${m.ms} ms, ${m.rises} rises, ${Math.round(m.low * 100)}% under 1500 Hz, ${m.level.toFixed(2)} of the chord`);
        say(m.ms >= 40 && m.ms <= 160, `${snd}: it lasts ${m.ms} ms`); say(m.rises >= 2, `${snd}: it is one burst`); say(m.low > 0.6 && m.low < 0.97, `${snd}: ${Math.round(m.low * 100)}% of it under 1500 Hz`); say(m.level > 0.2 && m.level < 0.62, `${snd}: ${m.level.toFixed(2)} as loud as the chord`); say(m.after < 0.1, `${snd}: it rings on (${m.after.toFixed(2)})`); await pg.close(); }
      check(!bad.length, bad.join(' · ') + ' | ' + got.join(' · ')); return got.join(' · '); } },
  { name: 'composer-sync', finding: 'F170', does: 'Loop C, Am, F and G7, one beat each at 120, struck once each, for three times round. Each chord\'s start on the audio clock, put at the moment it is heard, against the moment its box is lit, the map and the neck drawn: never more than 50 ms apart, half of them within 25. Each time round starts exactly on the beat after the last.',
    async run(t) { const bad = [], pg = await t.open('/?row=C.1_Am.1_F.1_G7.1&bpm=120&strum=once#0', { init: `localStorage.setItem('tonnetz-sound', 'synth'); window.__s = []; window.__v = []; { const go = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (w) { window.__c = this.context; window.__s.push(Math.max(w, this.context.currentTime)); return go.call(this, w); }; }` }); await pg.waitForTimeout(700);
      await pg.evaluate(() => { let was = ''; new MutationObserver(() => { const b = document.querySelector('.cslot.sounding'), k = b?.dataset.i ?? ''; if (k === was) return; was = k; if (!k) return; const t0 = performance.now();
        const m = new MessageChannel(); requestAnimationFrame(() => { m.port1.onmessage = () => window.__v.push([Number(k), performance.now(), t0]); m.port2.postMessage(0); }); }).observe(document.querySelector('.ctrack'), { subtree: true, attributes: true, attributeFilter: ['class'] }); });
      await pg.locator('.cslot').first().click(); await pg.click('.cbar [aria-label^="Loop"]'); await pg.keyboard.press('Space'); await pg.waitForTimeout(6600);
      const r = await pg.evaluate(() => { const c = window.__c, s = c.getOutputTimestamp?.(), said = c.baseLatency + (c.outputLatency || 0), perf = performance.now(), lag = Math.max(said, s?.performanceTime ? c.currentTime - s.contextTime - (perf - s.performanceTime) / 1000 : 0);
        const on = [...new Set(window.__s.map(x => Math.round(x * 1e4) / 1e4))].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 0.1); return { lag, on: on.map(x => perf + (x - c.currentTime + lag) * 1000), at: on, seen: window.__v }; });
      const wrong = r.seen.filter(([k, v]) => r.on.reduce((a, o, i) => Math.abs(o - v) < Math.abs(r.on[a] - v) ? i : a, 0) % 4 !== k); if (wrong.length) bad.push(`${wrong.length} times the box lit is not the chord heard`);
      const off = r.seen.map(([, v]) => Math.min(...r.on.map(o => Math.abs(o - v)))), signed = r.seen.map(([, v]) => Math.round(r.on.map(o => v - o).reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a))), mid = [...off].sort((a, b) => a - b)[off.length >> 1], say = `${signed.join(' ')} ms (delay ${Math.round(r.lag * 1000)})`;
      if (off.length < 11) bad.push(`${off.length} changes seen`); if (Math.max(...off) > 50 || mid > 25) bad.push(`seen after heard: ${say}`);
      const gaps = r.at.slice(1).map((x, i) => Math.abs(x - r.at[i] - 0.5)); if (Math.max(...gaps) > 0.002) bad.push(`the sound itself is off the beat by ${Math.round(Math.max(...gaps) * 1000)} ms`);
      check(!bad.length, bad.join(' · ')); return `seen after heard: ${say}`; } },
  { name: 'marker-in-sight', finding: 'F278', does: 'With chords of four beats, two and one in the Composer, choose each, and put the marker on every beat of the song: the green marker is always whole, on top, and never touches the orange arrow of the chord chosen, which stays on its chord. The same in rows.',
    async run(t) { const bad = [];
      for (const [w, url] of [['one row', '/?row=C_Am.2_F.2_G.1_Em.1_Dm.2_Fmaj7&bpm=240#0'], ['the Blues', '/?view=blues&row=A7_D7.2_E7.2_A7.1_D7.1_E7.2_A7#9']]) { const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600); const n = await pg.locator('.cslot[role=option]').count();
        for (let i = 0; i < n; i++) { await pg.locator(`.cslot[data-i="${i}"]`).first().click(); await pg.waitForTimeout(80); const T = await pg.locator('.ctrack').boundingBox(), xs = await pg.$$eval('.cline:not(.end), .ctick', e => e.map(x => parseFloat(x.style.left)).sort((a, b) => a - b));
          for (const x of [null, ...xs]) { if (x !== null) { await pg.mouse.click(T.x + x + 1, T.y + 66); }
            const o = await pg.evaluate(() => { const r = q => document.querySelector(q)?.getBoundingClientRect(), h = r('.chead'), m = r('.cmore'), s = r('.cslot.sel'), z = q => Number(getComputedStyle(document.querySelector(q)).zIndex); return m && s ? { gap: Math.max(m.left - (h.left + 10), h.left - 7 - m.right), on: m.right > s.left && m.left < s.right, top: z('.chead') > z('.cmore') } : null; });
            if (!o) bad.push(`${w}, chord ${i + 1}: no arrow`); else if (o.gap < 0 || !o.on || !o.top) bad.push(`${w}, chord ${i + 1}, marker at ${x}: ${JSON.stringify(o)}`); } }
        if (w === 'one row') { await pg.locator('.cslot[data-i="0"]').first().click(); const T = await pg.locator('.ctrack').boundingBox(), t3 = await pg.$$eval('.ctick', e => parseFloat(e[1].style.left)); await pg.mouse.click(T.x + t3 + 1, T.y + 66); await pg.screenshot({ path: `.ui-check/shots/marker-${t.target}.png`, clip: { x: 20, y: 505, width: 720, height: 135 } }); }
        await pg.close(); }
      check(!bad.length, `${bad.length}: ${bad.slice(0, 4).join('; ')}`); } },
  { name: 'composer-marker', finding: 'F152, F158, F159', does: 'Open Dm, G7 and C, four beats each, in the Composer. Press near beat 2 in the strip of bar numbers, beside beat 7 in the bass row, in the gap between two chords, and in the empty space after the last (the marker goes to the end): each time the marker goes to the nearest beat, and nothing is chosen by it: C, chosen before, stays so, and the panel stays on the Key tab, also after playing from there and Stop (F266). A faint marker shows the beat under the pointer. Drag the marker: it follows, beat by beat. Play starts from it. By the meter the time reads 0:06 / 0:12 on beat 7 of 12 at 60 beats a minute. Add a chord on beat 2 of G7: it goes before G7, and the marker stands after it; on beat 3 of Dm: after Dm. The tools stand in five groups on one row.',
    async run(t) { const bad = [], pg = await t.open('/?row=Dm.4_G7.4_C.4&bpm=60#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500); await pg.click('.rc-fold'); await pg.waitForTimeout(300);
      const cur = () => pg.$eval('.chead', e => parseFloat(e.style.left)), sel = () => pg.$eval('.cslot.sel b', e => e.textContent), T = await pg.locator('.ctrack').boundingBox();
      const lines = await pg.$$eval('.cline', e => e.map(x => parseFloat(x.style.left))), beat = b => lines[Math.floor(b / 4)] + (b % 4) * (lines[Math.floor(b / 4) + 1] - lines[Math.floor(b / 4)]) / 4;
      const bass = await pg.$eval('.cslot', e => e.offsetTop + e.offsetHeight + 20), mid = await pg.$eval('.cslot', e => e.offsetTop + e.offsetHeight / 2);
      await pg.locator('.cslot', { hasText: 'C' }).last().click(); await pg.waitForTimeout(200);
      for (const [what, b, dx, y] of [['the bar numbers', 1, 5, 9, 'Dm'], ['the bar numbers, before the beat', 6, -9, 9, 'G7'], ['the bass row', 6, 8, bass, 'G7'], ['the gap between two chords', 8, 0, mid, 'C'], ['the first beat', 0, -6, mid, 'Dm']]) {
        await pg.mouse.move(T.x + beat(b) + dx, T.y + y); const g = await pg.$eval('.cghost', e => e.hidden ? -1 : parseFloat(e.style.left)); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(150);
        const c = await cur(); say(Math.abs(c - beat(b)) < 1, `${what}: the marker at ${Math.round(c)}, beat ${b + 1} at ${Math.round(beat(b))}`); say(Math.abs(g - beat(b)) < 1, `${what}: no faint marker on the beat`); say(await sel() === 'C', `${what}: ${await sel()} is chosen, not C still`); }
      await pg.mouse.click(T.x + lines[3] + 24, T.y + mid); await pg.waitForTimeout(150); say(Math.abs(await cur() - lines[3]) < 1, 'after the last chord: not at the end');
      await pg.mouse.move(T.x + lines[3] - 2, T.y + 8); await pg.mouse.down(); await pg.mouse.move(T.x + beat(5) + 5, T.y + 8, { steps: 8 }); say(Math.abs(await cur() - beat(5)) < 1, 'the marker does not follow a drag'); await pg.mouse.up(); await pg.waitForTimeout(150); say(await sel() === 'C', 'dragged to beat 6, C is no longer chosen');
      await pg.locator('.composer').focus(); await pg.keyboard.press('Space'); await pg.waitForTimeout(500); const p = await cur(); await pg.keyboard.press('Space'); say(p >= beat(5) - 1 && p < beat(7), 'play does not start from the marker'); await pg.mouse.click(T.x + beat(6), T.y + bass); await pg.waitForTimeout(150); const tm = (await pg.textContent('.ctime')).replace(/\s/g, ''); say(tm === '0:06/0:12', `on beat 7 of 12 at 60 the time reads ${tm}`);
      const row = () => pg.$$eval('.ctrack .cslot:not(.held) > b', e => e.map(x => x.textContent).join(' ')), put = async b => { await pg.mouse.click(T.x + beat(b), T.y + bass); await pg.waitForTimeout(150); await pg.locator('svg.map .addb.sel').click(); await pg.waitForTimeout(200); };
      await pg.locator('.cslot', { hasText: 'C' }).last().click(); await pg.waitForTimeout(200);
      await put(5); say(await row() === 'Dm C G7 C', `beat 2 of G7: ${await row()}`); say(await sel() === 'C' && await cur() > beat(7), 'the marker does not stand after what was added'); await pg.click('[aria-label="Undo"]');
      await put(2); say(await row() === 'Dm C G7 C', `the half of Dm: ${await row()}`); await pg.click('[aria-label="Undo"]');
      const gs = await pg.$$eval('.cgrp', e => e.map(x => [x.getAttribute('aria-label'), Math.round(x.getBoundingClientRect().top)])); say(gs.map(g => g[0]).join() === 'Song,Play,Tempo and meter,Add at the marker,History,View and more' && new Set(gs.map(g => g[1])).size === 1, `the tools: ${JSON.stringify(gs)}`);
      await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(500); say(await pg.$$eval('.cgrp', e => new Set(e.map(x => Math.round(x.getBoundingClientRect().top))).size) === 1, 'at 1280 the tools take two rows');
      const w = await pg.$eval('.chead', e => [e.offsetWidth, parseFloat(getComputedStyle(e, '::before').width)]); say(w[0] >= 3 && w[1] >= 14, `the marker is ${w[0]} px, its head ${w[1]}`);
      { const q = await t.open('/?row=Dm.4_G7.4_C.4&bpm=240#0', { viewport: { width: 1440, height: 900 } }); await q.waitForTimeout(500); await q.click('[data-tab=home]'); await q.waitForTimeout(200); const tab = () => q.evaluate(() => `${document.querySelector('.rc-tab[aria-selected=true]')?.dataset.tab} ${document.querySelector('#chord-in').value}`), t0 = await tab(), K = await q.locator('.ctrack').boundingBox(), x = await q.$$eval('.cline', e => parseFloat(e[1].style.left)), at = () => q.$eval('.chead', e => parseFloat(e.style.left));
        await q.mouse.click(K.x + x + 3, K.y + 9); await q.waitForTimeout(400); say(await tab() === t0 && Math.abs(await at() - x) < 1, `a press on the bar numbers: ${t0} became ${await tab()}`);
        await q.keyboard.press('Space'); await q.waitForTimeout(700); await q.click('.cbar [aria-label="Stop, and back to where it started"]'); await q.waitForTimeout(300); say(await tab() === t0 && Math.abs(await at() - x) < 1, `played from there and stopped: ${await tab()}, the marker at ${await at()}`);
        await q.locator('.cslot', { hasText: 'G7' }).first().click(); await q.waitForTimeout(400); say(await tab() === 'pick G7', `a press on the chord itself: ${await tab()}`); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-move', finding: 'F154', does: 'A row of twelve chords, longer than the window. Move the second later and earlier in its menu, and with ⇧ and the arrows: it trades places with its neighbor and stays chosen; at the start and the end the step is off. Drag it: the chord goes with the pointer, its place is an outline, a bar shows where it lands. Hold it at the right end: the timeline runs on; let go: it lands there.',
    async run(t) { const bad = [], pg = await t.open('/?row=C.4_Dm.4_Em.4_F.4_G.4_Am.4_C.4_Dm.4_Em.4_F.4_G.4_Am.4#0', { viewport: { width: 1440, height: 900 } }), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(600);
      const row = () => pg.$$eval('.ctrack .cslot:not(.held) > b', e => e.map(x => x.textContent).join(' ')), sel = () => pg.$eval('.cslot.sel', e => +e.dataset.i);
      await pg.locator('.cslot').nth(1).click(); await onChord(pg, 'Later'); say(/^C Em Dm F/.test(await row()) && await sel() === 2, `later: ${await row()}`);
      await onChord(pg, 'Earlier'); await onChord(pg, 'Earlier'); say(/^Dm C Em F/.test(await row()) && await pg.locator('.ctx-menu [aria-label^="Earlier"]').isDisabled(), `earlier twice: ${await row()}`); await pg.keyboard.press('Escape');
      await pg.locator('.composer').focus(); await pg.keyboard.press('Shift+ArrowRight'); await pg.waitForTimeout(150); say(/^C Dm Em F/.test(await row()), `⇧→: ${await row()}`);
      const b = await pg.locator('.cslot').nth(1).boundingBox(), S = await pg.locator('.cscroll').boundingBox(), y = b.y + b.height / 2; await pg.mouse.move(b.x + 20, y); await pg.mouse.down(); await pg.mouse.move(b.x + 360, y, { steps: 6 });
      const h = await pg.locator('.cheld').boundingBox().catch(() => null); say(h && Math.abs(h.x - b.x - 340) < 4, 'the chord does not go with the pointer'); say(await pg.locator('.cslot.moving').count() > 0 && await pg.locator('.cdrop').count() === 1, 'no outline or no bar');
      await pg.mouse.move(S.x + S.width - 8, y, { steps: 8 }); await pg.waitForTimeout(2500); say(await pg.$eval('.cscroll', e => e.scrollLeft) > 300, 'held at the end, the timeline stands still'); await pg.mouse.up(); await pg.waitForTimeout(200);
      say(await sel() > 6 && /^C Em F/.test(await row()), `let go: at ${await sel()}, ${await row()}`); say(!await pg.locator('.cheld, .cdrop, .moving').count(), 'something of the drag is left');
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-passage', finding: 'F236', does: 'C, Am, F, G7 and Dm in the Composer. Press Am, then ⇧ and a click on G7: the three are marked, Am still the chord chosen on the map and the neck. ⇧ and a click on F makes it two; ⇧ and a click on C goes the other way from Am. Copy and paste puts the passage after itself; ⇧→ moves it in one piece, still chosen; drag one of them: all go; clear leaves rests, delete closes the gap, each undone in one step. Repeat puts the signs round it. A right click on it offers the same for all. Esc, or a click without ⇧, leaves one chord chosen.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_Am_F_G7_Dm#0', { viewport: { width: 1440, height: 900 } }), wait = () => pg.waitForTimeout(250); await pg.waitForTimeout(600);
      const row = () => pg.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'r').join(' ')), among = () => pg.$$eval('.cslot.among:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'r').join(' ')), slot = i => pg.locator(`.cslot[data-i="${i}"]`).first(), hit = async (i, shift) => { await slot(i).click(shift ? { modifiers: ['Shift'] } : {}); await wait(); }, is = async (r, a, what) => { const x = [await row(), await among()]; say(x[0] === r && x[1] === a, `${what}: ${x.join(' | ')}, not ${r} | ${a}`); }, undo = async () => { await pg.click('.cbar [aria-label="Undo"]'); await wait(); }, all = 'C Am F G7 Dm';
      await hit(1); await hit(3, true); await is(all, 'Am F G7', '⇧ to G7'); say(await pg.inputValue('#chord-in') === 'Am' && await pg.textContent('.cslot.sel b') === 'Am', 'Am is not the chord chosen');
      await hit(2, true); await is(all, 'Am F', '⇧ to F'); await hit(0, true); await is(all, 'C Am', '⇧ back to C'); await pg.keyboard.press('Escape'); await wait(); await is(all, '', 'Esc'); say(await pg.inputValue('#chord-in') === 'Am', 'Esc leaves the chord too');
      await hit(2, true); await pg.keyboard.press('ControlOrMeta+c'); await pg.keyboard.press('ControlOrMeta+v'); await wait(); await is('C Am F Am F G7 Dm', '', 'pasted after itself'); await undo(); await is(all, '', 'undo');
      await hit(1); await hit(2, true); await pg.keyboard.press('Shift+ArrowRight'); await wait(); await is('C G7 Am F Dm', 'Am F', '⇧→'); await pg.keyboard.press('Shift+ArrowRight'); await pg.keyboard.press('Shift+ArrowRight'); await wait(); await is('C G7 Dm Am F', 'Am F', '⇧→ to the end'); await undo(); await undo(); await is(all, '', 'undone');
      await hit(1); await hit(2, true); { const a = await slot(2).boundingBox(), z = await slot(4).boundingBox(), y = a.y + a.height / 2; await pg.mouse.move(a.x + a.width / 2, y); await pg.mouse.down(); await pg.mouse.move(z.x + z.width - 8, y, { steps: 8 }); say(await pg.locator('.cslot.moving').count() === 2, 'not both go along'); await pg.mouse.up(); await wait(); } await is('C G7 Dm Am F', 'Am F', 'dragged'); await undo();
      await hit(3); await hit(1, true); await pg.keyboard.press('Backspace'); await wait(); await is('C r r r Dm', '', 'cleared'); await undo(); await hit(3); await hit(1, true); await pg.keyboard.press('Shift+Backspace'); await wait(); await is('C Dm', '', 'deleted'); await undo(); await is(all, '', 'back');
      await hit(1); await hit(2, true); await slot(2).click({ button: 'right' }); await wait(); const m = await pg.$$eval('.ctx-menu .ctx-of, .ctx-menu button span', e => e.map(x => x.textContent).join()); say(m === '2 chosen,Play them,Play them round and round,Repeat them,Strum them another way,Their key …,Copy,Paste the 2 copied after them,Clear: leave rests,Delete', `the menu: ${m}`); await pg.locator('.ctx-menu button', { hasText: 'Repeat them' }).click(); await wait(); say(/C_x2_Am_F/.test(new URL(await linkTo(pg)).searchParams.get('row')), `repeated: ${pg.url()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-chord-menu', finding: 'F240, F243, F244', does: 'In the Key view at each level and in the Blues, four chords in the Composer. The toolbar has nothing about one chord. The chord chosen has an arrow on it: press it, and its menu stands beside it, covering neither it nor its arrow; pressed again it closes; Enter opens it too. Longer twice, then Later: the menu stays. Split makes G7 two of two beats, the first one chosen; one undo joins them. With G7 on the map, a right click on another chord offers to put G7 in its place. Two chords chosen: Play them round and round sounds only those two, over and over, both still marked; Space pauses and Space goes on; stopped, the two are still chosen. Play them once ends by itself.',
    async run(t) { const bad = [];
      await Promise.all([['beginner', '/?row=C_Am_F_G7&bpm=240#0', 'beginner'], ['advanced', '/?row=C_Am_F_G7&bpm=240#0', 'advanced'], ['blues', '/?view=blues&row=C_Am_F_G7&bpm=240#0', 'intermediate']].map(async ([name, url, lv]) => {
        const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }), say = (ok, m) => { if (!ok) bad.push(`${name}: ${m}`); }, wait = (n = 250) => pg.waitForTimeout(n); await pg.click(`button[data-level=${lv}]`); await wait(500); if (!await pg.locator('.cslot').count()) { await pg.click('[data-dock=composer]'); await wait(400); }
        const row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => `${x.querySelector('b')?.textContent ?? 'r'}${x.getAttribute('aria-label').match(/(\d+) beat/)[1]}`).join(' ')), slot = i => pg.locator(`.cslot[data-i="${i}"]`).first(), four = 'C4 Am4 F4 G74', menu = () => pg.locator('.ctx-menu').count(), undo = async () => { await pg.click('.cbar [aria-label="Undo"]'); await wait(); };
        say(await pg.locator('.cbar .cicon').count() <= 12 && !await pg.locator('.cbar :is([aria-label^="Clear"], [aria-label^="Delete"], [aria-label^="Longer"], [aria-label^="Repeat"])').count(), 'the toolbar still works on one chord');
        await slot(2).click(); await wait(); await pg.click('.cmore'); await wait();
        const over = await pg.evaluate(() => { const m = document.querySelector('.ctx-menu').getBoundingClientRect(), hit = e => { const r = e.getBoundingClientRect(); return r.left < m.right - 1 && r.right > m.left + 1 && r.top < m.bottom - 1 && r.bottom > m.top + 1; }; return { over: hit(document.querySelector('.cslot.sel')) || hit(document.querySelector('.cmore')), in: m.top >= 0 && m.bottom <= innerHeight && m.right <= innerWidth }; });
        say(!over.over && over.in, `the menu: ${JSON.stringify(over)}`); await pg.click('.cmore'); await wait(); say(!await menu(), 'the arrow does not close it'); await pg.keyboard.press('Enter'); await wait(); say(await menu() === 1, 'Enter does not open it');
        await onChord(pg, 'Longer'); await onChord(pg, 'Longer'); say(await row() === 'C4 Am4 F6 G72', `longer: ${await row()}`); await onChord(pg, 'Later'); say(await row() === 'C4 Am4 G72 F6' && await menu() === 1, `later: ${await row()}`); await pg.keyboard.press('Escape'); await undo(); await undo(); await undo(); say(await row() === four, `undone: ${await row()}`);
        await slot(3).click(); await wait(); await onChord(pg, 'Split in two'); say(await row() === 'C4 Am4 F4 G72 G72' && await pg.getAttribute('.cslot.sel', 'data-i') === '3', `split: ${await row()}`); await undo(); say(await row() === four, `joined: ${await row()}`);
        await slot(1).click({ button: 'right' }); await wait(); await onChord(pg, 'Put G7 in its place'); say(await row() === 'C4 G74 F4 G74', `put in its place: ${await row()}`); await undo(); say(await row() === four, `back: ${await row()}`);
        await slot(1).click(); await wait(); await slot(2).click({ modifiers: ['Shift'] }); await wait();
        await pg.evaluate(() => { window.__h = []; new MutationObserver(() => { const b = document.querySelector('.cslot.sounding b')?.textContent; if (b && b !== window.__h.at(-1)) window.__h.push(b); }).observe(document.querySelector('.ctrack'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
        const among = () => pg.$$eval('.cslot.among', e => e.map(x => x.querySelector('b').textContent).join(' ')), heard = () => pg.evaluate(() => window.__h.join(' '));
        await onChord(pg, 'Play them round and round'); await wait(4600); say(/^Am F Am F/.test(await heard()) && !/C|G7/.test(await heard()) && await among() === 'Am F', `round and round: ${await heard()}, marked ${await among()}`);
        await pg.keyboard.press('Space'); await wait(); say(await pg.locator('.cbar [aria-label="Pause"]').count() === 0 && await among() === 'Am F', 'Space does not pause it'); await pg.keyboard.press('Space'); await wait(1500); say(await pg.locator('.cbar [aria-label="Pause"]').count() === 1 && !/C|G7/.test(await heard()), `on again: ${await heard()}`);
        await pg.click('.cbar [aria-label="Stop, and back to where it started"]'); await wait(); say(await among() === 'Am F' && await pg.getAttribute('.cslot.sel', 'data-i') === '1', `stopped: ${await among()}`);
        await pg.evaluate(() => { window.__h = []; }); await onChord(pg, 'Play them'); await wait(3400); say(await heard() === 'Am F' && await pg.locator('.cbar [aria-label="Pause"]').count() === 0 && await among() === 'Am F', `once: ${await heard()}`);
      }));
      check(!bad.length, bad.join('; ')); } },
  { name: 'what-fits', finding: 'F246', does: 'C, Am, F and G7 in the Composer, Am chosen: its menu has What else fits here. It opens a list headed Between C and F, C7 among them, each with the move from C and the move to F, and a play button that sounds C, the new chord, F while the list stays. Press C7: it stands in Am’s place, as long as Am was; one undo brings Am back. At Beginner the reasons are plain words. After a rest and at the end of the song it still knows its neighbor. In the Blues in A, between two A7 with D7 after them, Em7 is offered as a ii–V into IV.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } }, wait = (p, n = 300) => p.waitForTimeout(n), row = p => p.$$eval('.cslot[role=option]', e => e.map(x => x.querySelector('b')?.textContent ?? 'r').join(' ')), of = p => p.$eval('.ctx-menu', m => ({ head: m.querySelector('.ctx-of').textContent, rows: [...m.querySelectorAll('.ctx-two')].map(r => r.innerText.replace(/\s*\n\s*/g, ' | ')) }));
      const ask = async (p, i) => { await p.locator(`.cslot[data-i="${i}"]`).first().click(); await wait(p); await p.click('.cmore'); await wait(p); await p.locator('.ctx-menu button', { hasText: 'What else fits here' }).click(); await wait(p); return of(p); };
      const pg = await t.open('/?row=C_Am_F_G7#0', vp); await pg.click('button[data-level=intermediate]'); await wait(pg, 500); let m = await ask(pg, 1); say(m.head === 'Between C and F' && m.rows.some(r => /^C7 \| From C: I becomes V7 of IV · To F: Secondary dominant$/.test(r)), JSON.stringify(m));
      const play = pg.locator('.ctx-two', { hasText: 'C7' }).locator('.ctx-aside'); say(await play.getAttribute('aria-label') === 'Hear C → C7 → F', 'the play button'); await play.click(); await wait(pg); say(await pg.locator('.ctx-menu').count() === 1, 'hearing it closes the list');
      await pg.locator('.ctx-two button', { hasText: 'C7' }).first().click(); await wait(pg); say(await row(pg) === 'C C7 F G7' && /C7, 4 beats/.test(await pg.getAttribute('.cslot.sel', 'aria-label')), `put in: ${await row(pg)}`); await pg.click('.cbar [aria-label="Undo"]'); await wait(pg); say(await row(pg) === 'C Am F G7', 'not undone');
      m = await ask(pg, 3); say(m.head === 'After F' && m.rows.length > 1 && m.rows.every(r => !/To /.test(r)), `at the end: ${JSON.stringify(m)}`); await pg.keyboard.press('Escape'); await pg.click('button[data-level=beginner]'); await wait(pg); m = await ask(pg, 1); say(m.rows.length > 1 && !m.rows.some(r => /secondary|dominant|\bV7? of\b/i.test(r)), `Beginner: ${JSON.stringify(m)}`); await pg.keyboard.press('Escape');
      const b = await t.open('/?view=blues&row=A7_A7_D7', vp); await wait(b, 600); m = await ask(b, 0); say(m.head === 'Before A7' || m.rows.length === 0, JSON.stringify(m)); await b.keyboard.press('Escape'); const c = await t.open('/?view=blues&row=A7_A7_A7_D7', vp); await wait(c, 600); m = await ask(c, 1); say(m.head === 'Between A7 and A7' && m.rows.some(r => /^Em7 \| To A7: A ii–V into IV$/.test(r)), `the Blues: ${JSON.stringify(m)}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-save', finding: 'F122', does: 'In the Key view and in the Blues, four chords in the Composer, its menu More open: under Save as a file, choose Guitar Pro, then MusicXML, then MIDI. Each gives one file named for the song and its key, of its own kind, with the chords in it, and the menu closes. With nothing in the Composer there is nothing to save.',
    async run(t) { const bad = [];
      await Promise.all([['key', '/?row=C_Am.3h_F.4h_G7&bpm=100#0', 'Progression, C major'], ['blues', '/?view=blues&row=A7_D7_E7_A7&feel=shuffle#A', 'Progression, Blues in A']].map(async ([w, url, name]) => { const say = (ok, m) => { if (!ok) bad.push(`${w}: ${m}`); }, pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600);
        for (const [what, ext, holds] of [['Guitar Pro', 'gp', ['PK', 'score.gpif', w === 'key' ? 'name="Am"' : 'Triplet8th']], ['MusicXML', 'musicxml', ['<?xml', '<score-partwise version="4.0">', w === 'key' ? '<fifths>0</fifths>' : '<fifths>3</fifths>']], ['MIDI', 'mid', ['MThd', w === 'key' ? 'G7' : 'E7']]]) {
          await pg.click('.cg-view [aria-label^="More"]'); const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.locator('.csaves button', { hasText: what }).click()]); const got = d.suggestedFilename(), text = readFileSync(await d.path()).toString('latin1');
          say(got === `${name}.${ext}`, `${what} is called ${got}`); for (const h of holds) say(text.includes(h), `${what} has no ${h}`); say(await pg.locator('.csaves').count() === 0, 'the menu stays open'); }
        await pg.click('.cg-view [aria-label^="More"]'); await pg.locator('.cg-view .cmenu button', { hasText: 'Take everything out' }).click(); await pg.waitForTimeout(200); await pg.click('.cg-view [aria-label^="More"]'); say(await pg.locator('.csaves').count() === 0, 'an empty Composer offers files'); }));
      check(!bad.length, bad.join('; ')); return 'three files, named and of their kind, in both views'; } },
  { name: 'long-bars', finding: 'F296', does: 'Open a link to a song in 8/4 with a bar of 2/4 and two of 6/4 in it. The bars are numbered one by one, and 8/4, 2/4, 6/4 and 8/4 stand where each begins, clear of the barlines; the toolbar says 8/4. Press the strum: its boxes stand in two rows of four beats. Choose the first 6/4 chord: the toolbar says 6/4. From its menu, The meter from here, choose 5/4: those bars are of five; Undo brings them back. Play from the 2/4 bar: the toolbar follows, 2/4 then 6/4. Save it as Guitar Pro and open that file: the same bars. Start a new song, choose 7/4: its bars are of seven.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1600, height: 950 } }, pg = await t.open('/?row=G.8.320033_C.3_Am.5_m.2_D.2_m.6_G.6_C.6_m_Em.8&meter=8&strum=8:D-DUDUD--UDUDUDU&bpm=200#7', vp); await pg.waitForTimeout(600);
      const nums = p => p.$$eval('.cline:not(.end)', e => e.map(x => x.textContent).filter(Boolean).join(' ')), meter = p => p.locator('.cmeter').inputValue(), want = '18/4 2 32/4 46/4 5 68/4'; say(await nums(pg) === want, `the bars: ${await nums(pg)}`); say(await meter(pg) === '8', `the toolbar: ${await meter(pg)}`);
      const over = await pg.evaluate(() => { const ls = [...document.querySelectorAll('.cline')]; return ls.filter((l, i) => { const r = document.createRange(); r.selectNodeContents(l); const n = ls[i + 1]; return n && l.textContent && r.getBoundingClientRect().right > n.getBoundingClientRect().left; }).length; }); say(!over, `${over} numbers run over the next barline`);
      await pg.click('.cstrum'); await pg.waitForTimeout(400); say(await pg.locator('.cboxes').count() === 2 && await pg.locator('.cboxes button').count() === 16, `boxes: ${await pg.locator('.cboxes').count()} rows, ${await pg.locator('.cboxes button').count()}`); await pg.click('.cstrum'); await pg.waitForTimeout(200);
      await pg.locator('.cslot[data-i="4"]').click(); await pg.waitForTimeout(300); say(await meter(pg) === '6', `on the 6/4 chord the toolbar says ${await meter(pg)}`);
      await pg.locator('.cslot[data-i="4"]').click({ button: 'right' }); await pg.waitForTimeout(200); await pg.getByText('The meter from here').click(); await pg.waitForTimeout(200); await pg.getByRole('menuitem', { name: '5/4' }).click(); await pg.waitForTimeout(400); say(/ 45\/4 /.test(await nums(pg)), `made 5/4: ${await nums(pg)}`);
      await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(400); say(await nums(pg) === want, `undone: ${await nums(pg)}`);
      await pg.locator('.cslot[data-i="3"]').click(); await pg.waitForTimeout(300); await pg.evaluate(() => { const s = window.__m = []; const f = () => { const v = document.querySelector('.cmeter')?.value; if (v && s.at(-1) !== v) s.push(v); requestAnimationFrame(f); }; f(); }); await pg.click('.cbar button.play'); await pg.waitForTimeout(6500); const seen = await pg.evaluate(() => window.__m.join(' ')); say(/^2 6 8/.test(seen), `played, the toolbar said ${seen}`);
      await pg.click('.cg-view [aria-label^="More"]'); const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.locator('.csaves button', { hasText: 'Guitar Pro' }).click()]), f = { name: 'bars.gp', mimeType: 'application/octet-stream', buffer: readFileSync(await d.path()) };
      const p2 = await t.open('/#0', vp); await p2.waitForTimeout(400); if (!(await p2.locator('.cempty').count())) await p2.click('[data-dock=composer]'); await p2.waitForTimeout(300); await p2.selectOption('.cmeter', '7'); await p2.waitForTimeout(200); await p2.click('.cbar [aria-label="Insert a rest"]'); await p2.click('.cbar [aria-label="Insert a rest"]'); await p2.waitForTimeout(300); const sevens = await p2.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label')).join()); say(/7 beats/.test(sevens) && await p2.locator('.ctick').count() === 12, `in seven: ${sevens}, ${await p2.locator('.ctick').count()} ticks`);
      await p2.click('.cg-view [aria-label^="More"]'); const [c] = await Promise.all([p2.waitForEvent('filechooser', { timeout: 5000 }), p2.locator('.cmenu button', { hasText: 'Open a file' }).click()]); await c.setFiles(f); await p2.waitForTimeout(900); say(await nums(p2) === want, `opened again: ${await nums(p2)}`);
      check(!bad.length, some(bad, 6)); } },
  { name: 'slid-chord', finding: 'F295', does: 'Open a link with a chord slid into on the last "and" of a bar, as a tab has it: a slanted line stands between it and the chord before, and pointing at it says so. Play it: the strokes light on the beats, and none lights at the slide. Save it as Guitar Pro and open that file: the slide is still there.',
    async run(t) { const bad = [], pg = await t.open('/?row=Cadd9.3h.x32033_s.-UDUDUDU_D%20F%23%20G%20E%20A.4h.x54055.sl_s_G.4.320033&strum=D-DUDUD-&bpm=60#7', { viewport: { width: 1440, height: 900 } }), marks = () => pg.locator('.cslide').count(); await pg.waitForTimeout(500);
      if (await marks() !== 1) bad.push(`${await marks()} slides drawn`); const at = await pg.evaluate(() => { const m = document.querySelector('.cslide').getBoundingClientRect(), [a, b] = [...document.querySelectorAll('.cslot')].map(x => x.getBoundingClientRect()); return { x: m.x + m.width / 2, a: a.right, b: b.left, w: b.width }; }); if (at.x < at.a - 4 || at.x > at.b + 4) bad.push(`the line is not between the two chords (${JSON.stringify(at)})`);
      if (!/slid into from the chord before/.test(await pg.locator('.cslot[data-i="1"]').first().getAttribute('title'))) bad.push('its tip does not say it');
      await pg.evaluate(() => { const s = window.__lit = []; const f = () => { const k = document.querySelector('.face [data-k].on'); s.push([document.querySelector('.cslot.sel, .cslot.sounding')?.dataset.i ?? '', k ? k.dataset.k : '-']); if (s.length < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      await pg.click('.cbar button.play'); await pg.waitForTimeout(7600); const lit = await pg.evaluate(() => window.__lit.filter(x => x[0] === '1').map(x => x[1])), first = lit.slice(8, 26); if (!lit.length) bad.push('the chord slid into is never lit'); else { if (first.some(k => k !== '-')) bad.push(`a stroke is lit at the slide (${first.join(' ')})`); if (!lit.some(k => k !== '-')) bad.push('no stroke is lit after the slide'); }
      await pg.click('.cbar button.play'); await pg.waitForTimeout(300); await pg.click('.cg-view [aria-label^="More"]'); const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.locator('.csaves button', { hasText: 'Guitar Pro' }).click()]), f = { name: 'slid.gp', mimeType: 'application/octet-stream', buffer: readFileSync(await d.path()) };
      const p2 = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await p2.waitForTimeout(400); if (!(await p2.locator('.cempty').count())) await p2.click('[data-dock=composer]'); await p2.waitForTimeout(300); const [c] = await Promise.all([p2.waitForEvent('filechooser', { timeout: 5000 }), p2.locator('.cempty button >> text=Guitar Pro').first().click()]); await c.setFiles(f); await p2.waitForTimeout(900); if (await p2.locator('.cslide').count() !== 1) bad.push('the slide is not in the saved file');
      check(!bad.length, bad.join('; ')); } },
  { name: 'scroll-while-playing', finding: 'F302', does: 'Play a song of forty bars in one long row: the view goes with the marker. Scroll ahead while it plays: the view stays where it was put, and a button with an arrow, Marker, stands at the side the marker is on. Press it: the marker is in sight, the button is gone, and the view goes with it again. Scroll back so that the marker is in sight: the view goes with it by itself. The same on the page, up and down. Paused, and the view scrolled away, the button brings the marker back too. The green ring round the Composer at hand is whole, the timeline scrolled under it.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open(`/?row=${Array(10).fill('C_Am_F_G7').join('_')}&bpm=200#0`, { viewport: { width: 1440, height: 900 } }), wait = n => pg.waitForTimeout(n); await wait(600);
      const at = () => pg.evaluate(() => { const s = document.querySelector('.cscroll').getBoundingClientRect(), h = document.querySelector('.chead').getBoundingClientRect(), e = document.querySelector('.cscroll'), b = document.querySelector('.cbuoy'); return { x: Math.round(e.scrollLeft), y: Math.round(e.scrollTop), seen: h.left >= s.left - 2 && h.left <= s.right && h.top + h.height / 2 >= s.top && h.top + h.height / 2 <= s.bottom, side: b.hidden ? '' : b.dataset.side }; }), scroll = (x, y) => pg.evaluate(([x, y]) => { const e = document.querySelector('.cscroll'); e.scrollLeft = x; e.scrollTop = y; }, [x, y]);
      await pg.click('.cbar button.play'); await wait(700); let v = await at(); say(v.seen && !v.side, `playing: ${JSON.stringify(v)}`);
      await scroll(3000, 0); await wait(900); v = await at(); say(v.x === 3000 && !v.seen && v.side === 'left', `scrolled ahead: ${JSON.stringify(v)}`); await pg.screenshot({ path: `.ui-check/shots/buoy-row-${t.target}.png` });
      await pg.click('.cbuoy'); await wait(300); v = await at(); say(v.seen && !v.side && v.x < 1500, `the button: ${JSON.stringify(v)}`); await wait(9000); v = await at(); say(v.seen && !v.side && v.x > 200, `it goes with the marker again: ${JSON.stringify(v)}`);
      { await pg.locator('.composer').focus(); await pg.keyboard.press('ArrowRight'); await wait(200); const ring = await pg.evaluate(() => { const c = getComputedStyle(document.querySelector('.composer'), '::after'); return `${c.content !== 'none' && c.boxShadow !== 'none'} ${c.zIndex}`; }); say(ring === 'true 7', `the ring of the Composer at hand does not lie over the timeline: ${ring}`); await pg.locator('.composer').screenshot({ path: `.ui-check/shots/ring-${t.target}.png` }); }
      await scroll(4200, 0); await wait(200); await scroll(v.x, 0); await wait(200); say((await at()).seen, 'scrolled back to it, it is not in sight'); await pg.click('.cbar button.play'); await wait(300);
      await scroll(0, 0); await wait(200); v = await at(); if (!v.seen) { say(v.side === 'right', `paused: ${JSON.stringify(v)}`); await pg.click('.cbuoy'); await wait(200); say((await at()).seen, 'paused, the button does not bring it back'); }
      await pg.click('[aria-label="In rows, as on a page"]'); await wait(300); await pg.click('.cbar button.play'); await wait(500); say((await at()).seen, 'on the page it is not in sight');
      await scroll(0, 9999); await wait(900); const down = await at(); say(!down.seen && down.side === 'up', `down the page: ${JSON.stringify(down)}`); await pg.screenshot({ path: `.ui-check/shots/buoy-page-${t.target}.png` }); await wait(600); say((await at()).y === down.y, 'the page does not stay where it was put'); await pg.click('.cbuoy'); await wait(200); v = await at(); say(v.seen && !v.side, `on the page, the button: ${JSON.stringify(v)}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'click-to', finding: 'F303', does: 'With Cadd9 chosen in a song that has G in two shapes, hold ⌘ (Ctrl) and click the second G, up the neck, in the Composer: Cadd9 stays the one chosen, G is in “To” in that very shape, and its box has the blue edge of a chord gone to. ⌘ and a click on the first G: the same chord, in the first one’s shape. On the map: the chord clicked is in “To”. In the panel, on a move and on a chord of the key: the same. ⌘ on the chord chosen changes nothing. With nothing chosen, ⌘ and a click chooses. ⌘ and a click on a note still builds the chord. While the song plays, ⌘ and a click on a chord pauses it, and goes from the chord that sounded. In the Blues too.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=Cadd9.4.x32033_G.4.320033_Em.4_G.4.355433_D.4&bpm=60#7', { viewport: { width: 1440, height: 900 }, level: 'intermediate' }), key = process.platform === 'darwin' ? 'Meta' : 'Control', wait = () => pg.waitForTimeout(400); await pg.waitForTimeout(600);
      const cmd = async (l, o = {}) => { await l.click({ modifiers: [key], ...o }); await wait(); }, slot = i => pg.locator(`.cslot[data-i="${i}"]`).first(), is = () => pg.evaluate(() => { const g = [...document.querySelectorAll('.ds-subject .pc[data-grip]')].map(x => x.dataset.grip).join(' '); return `${document.querySelector('#chord-in').value} → ${document.querySelector('#chord-to').value} | ${g} | ${[...document.querySelectorAll('.cslot.sel')].map(x => x.dataset.i)} ${[...document.querySelectorAll('.cslot.to')].map(x => x.dataset.i)}`; });
      await cmd(slot(1)); say(/^G → {1,2}\|/.test(await is()) || /^G →  \|/.test(await is()), `nothing chosen: ${await is()}`);
      await slot(0).click(); await wait(); await cmd(slot(3)); say(await is() === 'Cadd9 → G | x32033 355433 | 0 3', `the second G: ${await is()}`); await pg.screenshot({ path: `.ui-check/shots/click-to-${t.target}.png` });
      await cmd(slot(1)); say(await is() === 'Cadd9 → G | x32033 320033 | 0 1', `the first G: ${await is()}`); await cmd(slot(0)); say(await is() === 'Cadd9 → G | x32033 320033 | 0 1', `the chord chosen itself: ${await is()}`);
      await slot(2).click(); await wait(); say(/^Em → G \| \S+ 320033 \| 2 1$/.test(await is()), `then from Em: ${await is()}`);
      const tri = n => pg.evaluate(n => { const g = [...document.querySelectorAll('svg.map g.tri')].find(g => new RegExp(`^${n}( |$|\\()`).test((g.getAttribute('aria-label') || g.textContent).trim())); const r = g?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, n);
      const p = await tri('Am'); if (p) { await pg.keyboard.down(key); await pg.mouse.click(p.x, p.y); await pg.keyboard.up(key); await wait(); say(/^Em → Am /.test(await is()), `on the map: ${await is()}`); } else bad.push('no Am on the map');
      await pg.locator('.panel .partbar button, .panel [role=tab]').first().click().catch(() => {}); await wait(); const row = pg.locator('.panel [data-move^="out|"]:visible').first(); if (await row.count()) { const n = (await row.getAttribute('data-move')).split('|')[1]; await cmd(row); say((await is()).startsWith(`Em → ${n} `), `a move in the panel, ${n}: ${await is()}`); } else bad.push('no move in the panel');
      await slot(0).click(); await wait(); await pg.click('.cbar button.play'); await pg.waitForTimeout(5200); await cmd(slot(4)); say(/^G → D \| 320033 .* \| 1 4$/.test(await is()) && await pg.locator('.cslot.sounding').count() === 0, `while it plays: ${await is()}`);
      const b = await t.open('/?view=blues&row=A7_D7.4.x54535_E7#A', { viewport: { width: 1440, height: 900 } }); await b.waitForTimeout(600); await b.locator('.cslot[data-i="0"]').first().click(); await b.waitForTimeout(400); await b.locator('.cslot[data-i="1"]').first().click({ modifiers: [key] }); await b.waitForTimeout(400); say(await b.inputValue('#chord-to') === 'D7' && await b.locator('.ds-subject .pc[data-grip="x54535"]').count() === 1, `in the Blues: ${await b.inputValue('#chord-to')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'other-system', finding: 'F303', does: 'On Windows (the browser says so): Ctrl and a click on a chord of the Composer, and on one in the panel, puts it in “To”; Ctrl+Z takes the last change back; and the keys are called by their names there: Ctrl+Z on Undo, Ctrl+C and Shift+Backspace in a chord’s menu, no sign of a Mac’s keyboard anywhere on the page.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_Am_F_G7#0', { viewport: { width: 1440, height: 900 }, init: () => Object.defineProperty(navigator, 'platform', { get: () => 'Win32' }) }), wait = () => pg.waitForTimeout(400); await pg.waitForTimeout(600); await pg.locator('.cslot[data-i="0"]').first().click(); await wait();
      const press = (q, kinds) => pg.evaluate(([q, kinds]) => { const e = [...document.querySelectorAll(q)].find(x => x.offsetParent !== null), r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, ctrlKey: true, button: 0, detail: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; for (const k of kinds) e.dispatchEvent(new (k.startsWith('pointer') ? PointerEvent : MouseEvent)(k, o)); }, [q, kinds]), to = () => pg.inputValue('#chord-to');
      await press('.cslot[data-i="2"]', ['pointerdown', 'pointerup', 'click']); await wait(); say(await to() === 'F' && await pg.inputValue('#chord-in') === 'C', `Ctrl and a click in the Composer: ${await pg.inputValue('#chord-in')} → ${await to()}`);
      await pg.locator('.panel [role=tab]').first().click().catch(() => {}); await wait(); const n = await pg.locator('.panel [data-move^="out|"]:visible').first().getAttribute('data-move'); await press('.panel [data-move^="out|"]', ['click']); await wait(); say(await to() === n.split('|')[1], `in the panel, ${n}: ${await to()}`);
      await pg.locator('.cslot[data-i="1"]').first().click(); await wait(); await pg.keyboard.press('Delete'); await wait(); const cut = await pg.locator('.cslot.rest').count(); await pg.keyboard.press('Control+z'); await wait(); say(cut === 1 && await pg.locator('.cslot.rest').count() === 0, `Ctrl+Z: ${cut} rests, then ${await pg.locator('.cslot.rest').count()}`);
      say(await pg.locator('.cbar [aria-label="Undo"]').getAttribute('title') === 'Undo (Ctrl+Z)', `Undo says ${await pg.locator('.cbar [aria-label="Undo"]').getAttribute('title')}`); await pg.locator('.cslot[data-i="1"]').first().click({ button: 'right' }); await wait(); const ks = await pg.locator('.ctx-menu kbd').allTextContents(); say(ks.includes('Ctrl+C') && ks.includes('Shift+Backspace'), `the menu: ${ks.join(', ')}`);
      const signs = await pg.evaluate(() => [...document.querySelectorAll('*')].flatMap(e => [e.title, e.getAttribute('aria-label'), ...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data)]).filter(x => typeof x === 'string' && /[⇧⌫⌥⌃]|⌘(?! or Ctrl)/.test(x))); say(!signs.length, `a Mac’s signs: ${signs.slice(0, 3).join(' · ')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'bar-and-handle', finding: 'F307', does: 'Open a song longer than the window, in one long row, with the neck under it. The song\'s scrollbar and the handle for the neck\'s height do not look or act alike: the handle is a small tab with an arrow both ways, the scrollbar stands wholly over it with a gap between, and takes hold over its whole thickness: drag it by its lowest edge and the song scrolls, the neck keeps its height. Drag the handle: the neck\'s height changes, the song stays where it is. The right panel\'s edge has the same handle, lying down.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open(`/?chord=G&row=${Array(6).fill('G_Cadd9_Em7_D').join('_')}#7`, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(700);
      const see = () => pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), s = document.querySelector('.cscroll'), b = s.getBoundingClientRect(), g = r('.dock-neck > .dock-grip svg'), e = r('.rc-edge svg'), hit = [1, 3, 5, 8].filter(d => !s.contains(document.elementFromPoint(b.left + 60, b.bottom - d))); return { gap: Math.round((g.top - b.bottom) * 10) / 10, hit, tab: [g.width, g.height].map(Math.round).join('x'), edge: [e.width, e.height].map(Math.round).join('x'), bar: s.offsetHeight - s.clientHeight, x: Math.round(s.scrollLeft), neck: Math.round(r('.dock-body').height), low: b.bottom, left: b.left }; });
      const drag = async (x, y, dx, dy) => { await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx / 2, y + dy / 2); await pg.mouse.move(x + dx, y + dy); await pg.mouse.up(); await pg.waitForTimeout(300); };
      const a = await see(); say(a.gap >= 0 && !a.hit.length && a.tab === '30x16' && a.edge === '16x30', JSON.stringify(a)); await pg.screenshot({ path: `.ui-check/shots/bar-and-handle-${t.target}.png` });
      await drag(a.left + 60, a.low - 2, 200, -20); const b = await see(); say(b.neck === a.neck && (!a.bar || b.x > 100), `the scrollbar dragged: ${JSON.stringify(b)}`);      // (a browser that draws no bar when unseen has none to drag)
      const g = await pg.locator('.dock-neck > .dock-grip svg').boundingBox(); await drag(g.x + 15, g.y + 8, 0, -40); const c = await see(); say(c.neck > b.neck + 20 && c.x === b.x, `the handle dragged: ${JSON.stringify(c)}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-restless', finding: 'F311', does: 'Work on four songs as an impatient user does, some 70 things each, in an order that is the same every time (a number in .ui-check/restless for another): click, ⇧ and ⌘ click, drag chords and their edges, clear, delete, copy, paste, move, the chord\'s menu, another meter, another strum, rows, undo and redo, and play, pause and stop in the middle of it all. After each one: no error; no two chords over one another, none outside the timeline or with no width; the marker on the timeline; the tools in one row; the song kept in the browser is the song on the screen. At the end undo takes it back to what it was, step by step, and redo brings it all again; a reload shows the same song.',
    async run(t) { let restless = 0; try { restless = Number(readFileSync('.ui-check/restless', 'utf8')) || 0; } catch { /* the usual order */ } const bad = [], say = (ok, m) => { if (!ok && bad.length < 8) bad.push(m); }, rows = ['C_Am_F_G7', 'm.8_s.8:D-DUDUD--UDUDUDU_Cadd9.3h.x32033_D%20F%23%20G%20E%20A.4h.x54055.sl_G.8.355433_m.2_D.2_m.8_Em7.8', 'k.G_G_x3_D.2_C.2_end_Em_k.Bb_Bb_F.2_r.2_E7b9%2FG%23.4_Am.4', 'x2_C.2_G.2_Am.8_end_' + Array(9).fill('F_G.2_C.6').join('_')];
      for (const [k, row] of rows.entries()) { let seed = 11 + k * 97 + restless; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); }, pg = await t.open(`/?row=${row}&bpm=200#7`, { viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(e.message)); await pg.waitForTimeout(500); await foldPanel(pg); const log = [];
        const cmd = await pg.evaluate(() => /Mac/.test(navigator.platform) ? 'Meta' : 'Control'), song = () => pg.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label')).join(' | '));
        const see = () => pg.evaluate(() => { const T = document.querySelector('.ctrack').getBoundingClientRect(), b = [...document.querySelectorAll('.cslot')].map(e => { const r = e.getBoundingClientRect(); return [r.left - T.left, r.right - T.left, Math.round(r.top - T.top), Math.round(r.width)]; }), over = b.filter((a, i) => b.some((c, j) => j > i && a[2] === c[2] && a[0] < c[1] - 1 && c[0] < a[1] - 1)).length, h = document.querySelector('.chead'), hr = h && !h.hidden ? h.getBoundingClientRect() : null, g = [...document.querySelectorAll('.cbar .cgrp')].map(e => Math.round(e.getBoundingClientRect().top));
          let kept = 0; try { kept = JSON.parse(sessionStorage.getItem('tonnetz-row') || '{}').row?.split('_').filter(x => !/^(x\d+|end|s(\..*)?|m(\.\d+)?|k(\..*)?)$/.test(x) && x).length ?? 0; } catch { /* none */ }
          return { n: document.querySelectorAll('.cslot[role=option]').length, over, thin: b.filter(x => x[3] < 3).length, out: b.filter(x => x[0] < -1 || x[1] > T.width + 1).length, head: !hr || hr.left >= T.left - 2 && hr.left <= T.right + 2, rows: new Set(g).size, kept }; });
        const first = await song(); let worked = false;
        for (let step = 0; step < 70 && bad.length < 8; step++) { const n = await pg.locator('.cslot[role=option]').count(), at = () => pg.locator('.cslot[role=option]').nth(rnd(Math.max(1, n))), key = x => pg.keyboard.press(x), focus = () => pg.locator('.composer').focus(); let did = '';
          const acts = [['click', 6, async () => { await at().click({ timeout: 1500, position: { x: 12, y: 11 }, force: true }); }], ['reach', 2, async () => { await at().click({ timeout: 1500, modifiers: ['Shift'], force: true }); }], ['go to', 1, async () => { await at().click({ timeout: 1500, modifiers: [cmd], force: true }); }],
            ['drag', 4, async () => { const e = at(); await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (!b) return; await pg.mouse.move(b.x + b.width / 2, b.y + 11); await pg.mouse.down(); await pg.mouse.move(b.x + b.width / 2 + rnd(300) - 150, b.y + 11, { steps: 3 }); await pg.mouse.up(); }],
            ['edge', 4, async () => { const e = at(); await e.scrollIntoViewIfNeeded(); const b = await e.boundingBox(); if (!b) return; await pg.mouse.move(b.x + b.width - 3, b.y + 11); await pg.mouse.down(); await pg.mouse.move(b.x + b.width - 3 + rnd(160) - 80, b.y + 11, { steps: 3 }); await pg.mouse.up(); }],
            ['clear', 1, async () => { await focus(); await key('Delete'); }], ['delete', n > 3 ? 1 : 0, async () => { await focus(); await key('Shift+Delete'); }], ['copy', 2, async () => { await focus(); await key(`${cmd}+c`); }], ['paste', 3, async () => { await focus(); await key(`${cmd}+v`); }], ['earlier', 1, async () => { await focus(); await key('Shift+ArrowLeft'); }], ['later', 1, async () => { await focus(); await key('Shift+ArrowRight'); }], ['next', 1, async () => { await focus(); await key('ArrowRight'); }], ['end', 1, async () => { await focus(); await key('End'); }], ['escape', 1, async () => { await focus(); await key('Escape'); }],
            ['menu', 4, async () => { await at().click({ timeout: 1500, button: 'right', force: true }); await pg.waitForTimeout(40); const m = pg.locator('.ctx-menu button:not(:disabled)'), c = await m.count(); if (!c) return; const b = m.nth(rnd(c)); did = (await b.textContent() || await b.getAttribute('aria-label') || '').trim(); await b.click({ timeout: 1500 }); await pg.waitForTimeout(40); if (await pg.locator('.ctx-menu').count()) await key('Escape'); }],
            ['meter', 1, async () => { await pg.locator('.cmeter').selectOption(String(2 + rnd(7))); }], ['strum', 1, async () => { await pg.locator('.cstrum').click(); await pg.waitForTimeout(60); const m = pg.locator('.cmenu button[role=menuitemradio]'); await m.nth(rnd(await m.count())).click({ timeout: 1500 }); await key('Escape'); }],
            ['rest', 1, async () => { await pg.locator('.cbar [aria-label="Insert a rest"]').click(); }], ['rows', 1, async () => { const b = pg.locator('.cbar [aria-label^="In "]'); if (await b.count()) await b.first().click(); }], ['undo', 2, async () => { await focus(); await key(`${cmd}+z`); }], ['redo', 1, async () => { await focus(); await key(`Shift+${cmd}+z`); }], ['play', 3, async () => { const b = pg.locator('.cbar button.play'); if (await b.isEnabled()) { await b.click(); await pg.waitForTimeout(150); } }], ['stop', 2, async () => { const b = pg.locator('.cbar [aria-label^="Stop"]'); if (await b.isEnabled()) await b.click(); }]].flatMap(a => Array(a[1]).fill(a));
          const [name, , go] = n ? acts[rnd(acts.length)] : ['undo', 1, async () => { await focus(); await key(`${cmd}+z`); }]; try { await go(); } catch (e) { say(/not attached/.test(e.message), `${k}/${step} ${name} ${did}: ${String(e.message).replace(/\s+/g, ' ').slice(0, 700)} of ${n}; before: ${log.slice(-5).join(', ')}`); await key('Escape'); } log.push(did ? `${name} (${did})` : name); await pg.waitForTimeout(25);
          const v = await see(); worked ||= v.kept > 0; const tail = log.slice(-4).join(', '); say(!errs.length, `${k}/${step}, an error after ${tail}: ${errs[0]}`); say(!v.over && !v.thin && !v.out && v.head && v.rows === 1 && (!worked || v.kept === v.n), `${k}/${step}, after ${tail}: ${JSON.stringify(v)}`); }
        await pg.keyboard.press('Escape'); const stop = pg.locator('.cbar [aria-label^="Stop"]'); if (await stop.isEnabled()) await stop.click(); const last = await song(), undo = pg.locator('.cbar [aria-label="Undo"]'), redo = pg.locator('.cbar [aria-label="Redo"]'); let u = 0, r = 0; while (await redo.isEnabled() && r < 120) { await redo.click(); r++; } const full = await song(); while (await undo.isEnabled() && u < 120) { await undo.click(); u++; }
        say(await song() === first, `${k}: ${u} steps undone, not what it was: ${(await song()).slice(0, 160)}, not ${first.slice(0, 160)}`); for (let i = 0; i < u; i++) await redo.click(); say(await song() === full, `${k}: done again, it is ${(await song()).slice(0, 160)}, not ${full.slice(0, 160)}`);
        await pg.screenshot({ path: `.ui-check/shots/composer-restless-${k}-${t.target}.png` }); say(!errs.length, `${k}: ${errs[0]}`); await pg.waitForTimeout(300); await pg.reload(); await pg.waitForTimeout(900); say(await song() === full, `${k}: after a reload ${(await song()).slice(0, 160)}, not ${full.slice(0, 160)}`); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'type-a-chart', finding: 'F313', does: 'With the Composer empty, press Type chords: a line opens over the timeline with the cursor in it. Type Dm7 G7 | Cmaj7 and press Enter: Dm7 and G7 have two beats each, Cmaj7 a bar, and the line is empty and ready. Type Am 2, Enter, then D7, Enter: D7 has the two beats left of its bar. Type H: nothing is called wrong yet; H7 and Enter: it says why, and adds nothing. Esc closes it. With the timeline chosen, the key F opens the line with an F in it. A 3 pressed on a chord makes it three beats long. Undo takes back one line at a time. The line covers no chord',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1280, height: 800 } }); await pg.waitForTimeout(400); if (!(await pg.locator('.cempty').count())) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label').replace(/ beats?/, '')).join(' ')), box = pg.locator('.ctype'), hint = () => pg.textContent('.ctype-said'), enter = async s => { await pg.keyboard.type(s); const h = await hint(); await pg.keyboard.press('Enter'); await pg.waitForTimeout(350); return h; }, on = () => pg.evaluate(() => document.activeElement?.className);
      await pg.locator('.cempty button', { hasText: 'Type chords' }).click(); say(await on() === 'ctype', `the cursor is in ${await on()}`); await pg.screenshot({ path: `.ui-check/shots/type-a-chart-empty-${t.target}.png` });
      const h = await enter('Dm7 G7 | Cmaj7'); say(h === 'Enter adds Dm7 2, G7 2, Cmaj7 4 beats', `it says: ${h}`); say(await row() === 'Dm7, 2 G7, 2 Cmaj7, 4', `the first line: ${await row()}`); say(await box.count() === 1 && await box.inputValue() === '' && await on() === 'ctype', 'the line is not ready for the next');
      await enter('Am 2'); await enter('D7'); say(/Am, 2 D7, 2$/.test(await row()), `the bar filled: ${await row()}`); const was = await row();
      await pg.keyboard.type('H7'); say(!(await pg.locator('.ctype-said.bad').count()), 'called wrong while it is being typed'); await pg.keyboard.press('Enter'); say(/^H7: A chord starts/.test(await hint()) && await pg.locator('.ctype-said.bad').count() === 1 && await row() === was, `H7: ${await hint()}, ${await row()}`); await pg.screenshot({ path: `.ui-check/shots/type-a-chart-wrong-${t.target}.png` });
      const over = await pg.evaluate(() => { const m = document.querySelector('.cg-add .cmenu').getBoundingClientRect(); return [...document.querySelectorAll('.cslot')].some(x => { const r = x.getBoundingClientRect(); return r.bottom > m.top && r.top < m.bottom && r.right > m.left && r.left < m.right; }); }); say(!over, 'the line lies over a chord');
      await pg.keyboard.press('Escape'); say(!(await box.count()), 'Esc leaves it open'); await pg.locator('.cslot[data-i="2"]').first().click(); await pg.waitForTimeout(350); await pg.keyboard.press('3'); await pg.waitForTimeout(350); say(/Cmaj7, 3 /.test(await row()), `3 pressed: ${await row()}`);
      await pg.keyboard.press('f'); await pg.waitForTimeout(150); say(await box.count() === 1 && await box.inputValue() === 'F' && await on() === 'ctype', `F pressed: ${await box.count()}`); await pg.keyboard.type('6'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); say(/F6/.test(await row()), `F6: ${await row()}`); await pg.keyboard.press('Escape');
      for (let i = 0; i < 4; i++) { await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(250); } say(await row() === 'Dm7, 2 G7, 2 Cmaj7, 4', `four undone: ${await row()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'capo', finding: 'F314, F334', does: 'A song in G with open shapes of its own. The guitar says No capo. Put one on at fret 2 by its menu: the button says Capo 2: sounds in A, a capo stands where the nut is, with its handle and its name under it, and the dots on the neck move two frets toward it, as the wood does, the names, the key and the shapes are as they were, and the first note of G sounds two half steps higher, in the song and from the neck. The page loaded again keeps it, and so does a link. Then a song in E♭: The same sound, other shapes offers C major with capo 3; chosen, the song is in C in open shapes, the button says it sounds in E♭, and it sounds as before. Undo brings E♭ back, and no capo. Tuned down by half a step in the same menu, twice: the button says 1 step down and what it sounds in, the nut is a nut with an arrow down at each string, and the chord sounds two half steps lower; one step of the capo and the strings are back up (F334). Moved to another key, a song whose open shapes cannot go along says so, and offers to keep them over a capo. In the Blues the button names the blues it sounds in. The whole name of the button is in sight on a laptop',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, spy = () => { localStorage.setItem('tonnetz-sound', 'synth'); const f = window.__hz = [], old = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { f.push(this.frequency.value); return old.apply(this, a); }; };
      const pg = await t.open('/?row=G.4.320033_Cadd9.4.x32033_D.4.xx0232&strum=once#7', { viewport: { width: 1280, height: 800 }, init: spy }), b = pg.locator('.capo-b'), wait = (ms = 350) => pg.waitForTimeout(ms), names = p => p.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label').split(',')[0]).join(' ')); await wait(600);
      await pg.selectOption('.dsound select', 'synth'); const low = async p => { await p.evaluate(() => { window.__hz.length = 0; }); await p.click('.cbar [aria-label="To the start"]'); await p.waitForTimeout(200); await p.click('.cbar .play'); await p.waitForTimeout(500); await p.click('.cbar .play'); await p.waitForTimeout(150); return p.evaluate(() => Math.round(69 + 12 * Math.log2(Math.min(...window.__hz.slice(0, 6)) / 440))); };
      say(/^No capo/.test(await b.innerText()), `at first: ${await b.innerText()}`); const at0 = await low(pg); say(at0 === 43, `G sounds ${at0}`);
      await b.click(); await wait(150); const more = pg.locator('.ctx-menu [aria-label="One fret higher"]'); await more.click(); await more.click(); await pg.screenshot({ path: `.ui-check/shots/capo-menu-${t.target}.png` }); await pg.keyboard.press('Escape'); await wait();
      say(/^Capo 2: sounds in A$/.test((await b.innerText()).trim()), `on: ${await b.innerText()}`); say(await pg.locator('.fd-capo .body').count() === 1 && await pg.locator('.fd-capo text').textContent() === 'Capo 2', 'no capo at the nut'); { const dots = await pg.$$eval('.fd-inlay', e => e.slice(0, 2).map(x => +x.getAttribute('cx'))), nums = await pg.$$eval('.fd-num', e => +e[0].getAttribute('x')); say(dots[0] < nums && Math.abs(dots[1] - nums) < 1, `the dots at ${dots}, fret 3 at ${nums}`); } say(await names(pg) === 'G Cadd9 D' && (await pg.locator('.map-title').innerText()).startsWith('G major'), `the names moved: ${await names(pg)}`); const at2 = await low(pg); say(at2 === 45, `over the capo G sounds ${at2}`);
      await pg.locator('.cslot[role=option]').first().click(); await wait(); if (!(await pg.locator('.ds-subject button.hear').count())) await pg.locator('.cslot[role=option]').first().click(); await wait(); await pg.evaluate(() => { window.__hz.length = 0; }); await pg.locator('.ds-subject .pc-puts button.hear').first().click(); await wait(300); say(await pg.evaluate(() => Math.round(69 + 12 * Math.log2(Math.min(...window.__hz) / 440))) === 45, 'the neck plays it without the capo');
      const cut = await pg.evaluate(() => { const r = document.querySelector('.capo-b').getBoundingClientRect(); return [...document.querySelectorAll('.dock-neck svg.boxneck, .ds-tabs, .boxnames, .nk-boxes')].some(x => { const q = x.getBoundingClientRect(); return q.width && r.right > q.left && r.left < q.right && r.bottom > q.top + 1 && r.top < q.bottom - 1; }); }); say(!cut, 'the button lies over something'); await pg.screenshot({ path: `.ui-check/shots/capo-on-${t.target}.png` });
      await pg.reload(); await wait(900); say(/^Capo 2/.test(await b.innerText()), `loaded again: ${await b.innerText()}`);
      const e = await t.open('/?row=Eb.4.x68886_Ab.4.466544_Bb7_Eb&strum=once#3', { viewport: { width: 1280, height: 800 }, init: spy }); await e.waitForTimeout(600); await e.selectOption('.dsound select', 'synth'); const was = await low(e); await e.locator('.capo-b').click(); await e.waitForTimeout(150); await e.getByText('The same sound, other shapes').click(); await e.waitForTimeout(150); await e.screenshot({ path: `.ui-check/shots/capo-keys-${t.target}.png` });
      await e.getByRole('menuitem', { name: 'Played in C major, capo 3' }).click(); await e.waitForTimeout(500); say(await names(e) === 'C F G7 C' && /^Capo 3: sounds in E♭$/.test((await e.locator('.capo-b').innerText()).trim()), `in C: ${await names(e)}, ${await e.locator('.capo-b').innerText()}`); say(/played x32010/.test(await e.locator('.cslot[role=option]').first().getAttribute('title')), 'C is not the open one'); const now = await low(e); say(now === was, `it sounded ${was}, now ${now}`);
      await e.click('.cbar [aria-label="Undo"]'); await e.waitForTimeout(400); say(await names(e) === 'E♭ A♭ B♭7 E♭' && /^No capo/.test(await e.locator('.capo-b').innerText()), `undone: ${await names(e)}, ${await e.locator('.capo-b').innerText()}`);
      { const d = await t.open('/?row=G.4.320033_Cadd9.4.x32033&strum=once#7', { viewport: { width: 1280, height: 800 }, init: spy }); await d.waitForTimeout(600); await d.selectOption('.dsound select', 'synth'); await d.locator('.capo-b').click(); await d.waitForTimeout(150); const half = d.locator('.ctx-menu [aria-label="Half a step more"]'); await half.click(); await d.screenshot({ path: `.ui-check/shots/tuned-menu-${t.target}.png` }); await half.click(); await d.keyboard.press('Escape'); await d.waitForTimeout(300);
        const says = async () => (await d.locator('.capo-b').innerText()).trim(); say(await says() === '1 step down: sounds in F', `tuned down: ${await says()}`); say(await d.locator('.fd-down path').count() === 6 && !await d.locator('.fd-capo').count(), 'the strings tuned down are not shown so'); const z = await low(d); say(z === 41, `tuned down G sounds ${z}`); await d.screenshot({ path: `.ui-check/shots/tuned-down-${t.target}.png` });
        await d.reload(); await d.waitForTimeout(800); say(/^1 step down/.test(await says()), `loaded again: ${await says()}`); await d.locator('.capo-b').click(); await d.waitForTimeout(150); await d.locator('.ctx-menu [aria-label="One fret higher"]').click(); await d.keyboard.press('Escape'); await d.waitForTimeout(200); say(/^Capo 1:/.test(await says()), `a capo instead: ${await says()}`); await d.close(); }
      const m = await t.open('/?row=G.4.320033_Cadd9.4.x32033_D&capo=1#7', { viewport: { width: 1280, height: 800 } }); await m.waitForTimeout(600); say(/^Capo 1: sounds in A♭/.test(await m.locator('.capo-b').innerText()), `from a link: ${await m.locator('.capo-b').innerText()}`); await m.click('.cg-view [aria-label^="More"]'); await m.locator('.cmove').selectOption({ label: 'A major' }); await m.waitForTimeout(500);
      const told = await m.textContent('.cfile > div'); say(/2 shapes you chose have open strings/.test(told), `told: ${told}`); await m.screenshot({ path: `.ui-check/shots/capo-moved-${t.target}.png` }); await m.locator('.cfile button', { hasText: 'Keep the shapes: capo 3' }).click(); await m.waitForTimeout(400); say(await names(m) === 'G Cadd9 D' && /^Capo 3/.test(await m.locator('.capo-b').innerText()) && /320033/.test(await m.locator('.cslot[role=option]').first().getAttribute('title')), `kept: ${await names(m)}, ${await m.locator('.capo-b').innerText()}`);
      const z = await t.open('/?view=blues&row=E7_A7_B7&capo=3', { viewport: { width: 1280, height: 800 } }); await z.waitForTimeout(700); say(/sounds in/.test(await z.locator('.capo-b').innerText()), `the blues: ${await z.locator('.capo-b').innerText()}`); await z.screenshot({ path: `.ui-check/shots/capo-blues-${t.target}.png` });
      check(!bad.length, bad.join('; ')); } },
  { name: 'chart-page', finding: 'F315', does: 'With a song of 20 bars in G over a capo at fret 2, with a repeat, a held chord, a chord half a beat early, a passage in another key and a bar of 2/4, open More and press A page to print. A white page lies over the app, in the dark theme too: the key, the meter, the tempo, the capo and what it sounds in, the strum, the shapes with their fingers, and the bars four to a row, no name over another or over the paper’s edge. Type a title: it is the song’s from then on, in the file’s name too. Chord shapes off: they go. Print: only the page is on the paper, black on white, on the pages it needs, under the song’s title. Esc closes it, and Space played nothing meanwhile',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, row = 'k.G_G.4.320033_x3_Cadd9.4.x32033_G.2.320033_D.2_Em7.4.022033_D.3_C.1_end_G.8_Am7.3h_D7.4h_k.Bb_Bb_F%2FA_Gm7_Eb.2_F.2_k.G_m.2_D7sus4.2_m_G.4.320033_Cadd9.4.x32033_G.4.320033_D_F%23m7b5.1_B7b9.1_Em.1_A7.1_D_G';
      const pg = await t.open(`/?row=${row}&capo=2&bpm=96#7`, { viewport: { width: 1280, height: 800 } }), wait = (ms = 350) => pg.waitForTimeout(ms), more = async () => { await pg.click('.cg-view [aria-label^="More"]'); await wait(150); }; await wait(600); await more(); say(await pg.evaluate(() => { const r = document.querySelector('.cg-view .cmenu').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'the menu runs off the window'); await pg.screenshot({ path: `.ui-check/shots/chart-menu-${t.target}.png` }); await pg.locator('.cmenu button', { hasText: 'A page to print' }).click(); await pg.waitForSelector('.cp-paper'); await wait(200);
      const facts = await pg.locator('.cp-facts').innerText(); say(facts === 'G major · 4/4 · 96 bpm · Capo 2, sounds in A major', `it says: ${facts}`); say(await pg.locator('.cp-shape').count() > 8 && /[1-4]/.test(await pg.locator('.cp-shape').first().locator('svg').textContent()), `shapes: ${await pg.locator('.cp-shape').count()}`);
      const see = () => pg.evaluate(() => { const P = document.querySelector('.cp-paper').getBoundingClientRect(), box = e => e.getBoundingClientRect(), bs = [...document.querySelectorAll('.cp-m')].map(e => { const c = e.lastElementChild.getBoundingClientRect(); return { l: c.left, r: c.right, t: c.top, name: e.textContent }; }), over = bs.filter((a, i) => { const b = bs[i + 1]; return b && Math.abs(a.t - b.t) < 12 && a.r > b.l + 0.5; }).map(a => a.name), out = bs.filter(a => a.r > P.right - 20 || a.l < P.left + 20).map(a => a.name), c = getComputedStyle(document.querySelector('.cp-paper'));
        return { rows: [...document.querySelectorAll('.cp-row')].map(r => r.children.length).join(), over, out, ink: c.color, paper: c.backgroundColor, keys: [...document.querySelectorAll('.cp-key')].map(e => e.textContent).join(), reps: document.querySelectorAll('.cp-rep').length, times: document.querySelector('.cp-times')?.textContent, count: document.querySelector('.cp-count')?.textContent, meters: [...document.querySelectorAll('.cp-meter')].map(e => e.getAttribute('aria-label')).join() }; });
      const v = await see(); say(!v.over.length && !v.out.length, `names over one another: ${v.over}, out: ${v.out}`); say(v.ink === 'rgb(23, 24, 26)' && v.paper === 'rgb(255, 255, 255)', `${v.ink} on ${v.paper}`); say(v.reps === 2 && v.times === '×3' && v.count === '4 &' && v.meters === '4/4,2/4,4/4' && v.keys === 'B♭ major,G major', JSON.stringify(v));
      await pg.locator('.cp-title').fill('Morning song'); await pg.screenshot({ path: `.ui-check/shots/chart-page-${t.target}.png` }); await pg.locator('.cp-scroll').evaluate(e => { e.scrollTop = 9999; }); await pg.screenshot({ path: `.ui-check/shots/chart-page-end-${t.target}.png` });
      await pg.evaluate(() => { window.print = () => { dispatchEvent(new Event('beforeprint')); window.__title = document.title; dispatchEvent(new Event('afterprint')); }; }); const own = await pg.title(); await pg.locator('.cp-print').click(); say(await pg.evaluate(() => window.__title) === 'Morning song' && await pg.title() === own, `printed as ${await pg.evaluate(() => window.__title)}, the page then ${await pg.title()}`);
      await pg.emulateMedia({ media: 'print' }); await wait(200); const seen = await pg.evaluate(() => [...document.body.children].filter(e => e.getBoundingClientRect().height > 0).map(e => e.className).join()); say(seen === 'chart-page' && await pg.locator('.cp-bar-top').isHidden(), `on the paper: ${seen}`); say(await pg.evaluate(() => document.documentElement.scrollHeight > innerHeight), 'the paper stops at the window’s height'); await pg.screenshot({ path: `.ui-check/shots/chart-print-${t.target}.png`, fullPage: true }); if (t.target === 'chromium') await pg.pdf({ path: '.ui-check/shots/chart.pdf', format: 'A4' }); await pg.emulateMedia({ media: null });
      await pg.locator('.cp-bar-top input').uncheck(); say(await pg.locator('.cp-shapes').isHidden(), 'the shapes stay'); await pg.locator('.cp-bar-top input').check(); await pg.locator('.cp-scroll').focus(); await pg.keyboard.press(' '); await wait(200); await pg.keyboard.press('Escape'); await wait(200); say(!(await pg.locator('.chart-page').count()), 'Esc leaves it open'); say(await pg.locator('.cbar .play[aria-label^="Play"]').count() === 1, 'it plays'); say(await pg.locator('.cslot').first().isVisible() && await pg.evaluate(() => ![...document.body.children].some(e => e.inert && !e.hidden && e.matches('.dock, main, header'))), 'the app is left asleep');
      await more(); const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.locator('.csaves button', { hasText: 'MusicXML' }).click()]); say(d.suggestedFilename() === 'Morning song.musicxml', `the file is ${d.suggestedFilename()}`); await pg.reload(); await wait(800); await more(); await pg.locator('.cmenu button', { hasText: 'A page to print' }).click(); await pg.waitForSelector('.cp-paper'); say(await pg.locator('.cp-title').inputValue() === 'Morning song', 'the title is lost');
      check(!bad.length, bad.join('; ')); } },
  { name: 'song-as-played', does: 'Open G (320033), Cadd9, D (x57775), Em, click D and load the page again: D is still the one chosen, on the timeline and in the box, and the guitar has x57775, the shape it has in the song; the same with G. In E, E/G♯, F♯m, G5, C7♯5♯9 every chord has a shape, the bass goes down from the 6th string, none is marked a triad, and each one clicked is on the neck in the shape the timeline has. In the Blues view move the song from A to E♭: the menu says Blues in E♭, and the chords are E♭7, A♭7, A°7, C7, Fm7, B♭7.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, tight = s => s.replace(/-/g, '');
      const pg = await t.open('/?row=G.4.320033_Cadd9.4.x32033_D.4.x57775_Em.4#7', { viewport: { width: 1440, height: 900 } }), slot = i => pg.locator('.cslot[role=option]').nth(i), wait = (ms = 350) => pg.waitForTimeout(ms), chosen = () => pg.$$eval('.cslot[role=option]', e => e.flatMap((x, i) => (/\bsel\b/.test(x.className) ? [i] : [])).join()), shape = () => pg.evaluate(() => document.querySelector('.ds-subject .pc[data-grip]')?.dataset.grip ?? '');
      for (const [i, name, want] of [[2, 'D', 'x57775'], [0, 'G', '320033']]) { await choose(pg, slot(i)); await wait(); await pg.reload(); await wait(900); const now = `${await chosen()} ${await pg.inputValue('#chord-in')} ${await shape()}`; say(now === `${i} ${name} ${want}`, `${name} loaded again: ${now}`); }
      const q = await t.open('/?row=E_E%2FG%23_F%23m_G5_C7%235%239#4', { viewport: { width: 1440, height: 900 } }), at = i => q.locator('.cslot[role=option]').nth(i); say(!/triad/i.test(await q.locator('.ctrack').innerText()), 'a chord nobody made a triad is marked one');
      for (const [i, want] of [[1, '4x2400'], [2, '244222'], [3, '355xxx'], [4, 'x32344'], [0, '022100']]) { await choose(q, at(i)); await q.waitForTimeout(300); const on = await q.evaluate(() => document.querySelector('.ds-subject .pc[data-grip]')?.dataset.grip ?? ''), said = `${await at(i).getAttribute('title')} ${await at(i).getAttribute('aria-label')}`; say(tight(on) === want, `chord ${i + 1} on the neck: ${on}, not ${want}`); say(said.includes(want), `chord ${i + 1} on the timeline: ${said}`); }
      const b = await t.open('/?view=blues&row=A7_D7_Ebdim7_F%237_Bm7_E7#9', { viewport: { width: 1440, height: 900 } }); await b.click('.cg-view [aria-label^="More"]'); await b.waitForTimeout(150); const o = b.locator('.cmove option', { hasText: 'Blues in E♭' }); say(await o.count() === 1, 'no Blues in E♭ in the menu');
      if (await o.count()) { await b.locator('.cmove').selectOption({ label: 'Blues in E♭' }); await b.waitForTimeout(500); const n = (await b.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label').split(',')[0]))).join(' '); say(n === 'E♭7 A♭7 A°7 C7 Fm7 B♭7', `the blues in E♭: ${n}`); await b.screenshot({ path: `.ui-check/shots/song-as-played-${t.target}.png` }); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'songs-kept', finding: 'F320', does: 'Write G, D, Em, C in G major at 120 and name it Low tide: the name stands first in the Composer\'s bar. New song: the Composer is empty and untitled, in the key the page is in. In C major write Dm7, G7, Cmaj7. Open Your songs: Low tide is listed with G major and its four chords; press it: its chords, its tempo and G major are back, and the other is now in the list by its first chords. Load the page again: Low tide is still open and both are kept. Take the other off the list: one press asks, the second removes it.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#7', { viewport: { width: 1440, height: 900 } }), row = () => pg.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'rest').join(' ')), home = () => pg.textContent('.map-title'), name = () => pg.textContent('.cbar .csongs b');
      if (!await pg.locator('.cbar').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const write = async chords => { await pg.click('.cbar [aria-label^="Add a chord"]'); await pg.fill('.ctype', chords); await pg.keyboard.press('Enter'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); };
      await write('G | D | Em | C'); await pg.fill('.cbpm', '120'); await pg.keyboard.press('Enter'); await pg.click('.cbar .csongs'); await pg.fill('.ctitle', 'Low tide'); say(await name() === 'Low tide', `the bar names it ${await name()}`); await pg.keyboard.press('Enter'); say(!await pg.locator('.cmenu').count(), 'Enter does not close the menu');
      await pg.click('.cbar .csongs'); await pg.locator('.cmenu button', { hasText: 'New song' }).click(); await pg.waitForTimeout(300); say(await row() === '' && await name() === 'Untitled' && /^G major/.test(await home()), `a new song: "${await row()}", ${await name()}, ${await home()}`);
      await pg.click('header button[data-r="0"][data-k=""]'); await slid(pg); await write('Dm7 | G7 | Cmaj7'); await pg.click('.cbar .csongs'); const listed = await pg.$$eval('.csong [role=menuitem]', e => e.map(x => x.textContent)); say(listed.length === 1 && /Low tide/.test(listed[0]) && /G major · 4 chords · today/.test(listed[0]), `listed: ${listed.join(' | ')}`);
      await pg.locator('.csong [role=menuitem]').first().click(); await slid(pg); await pg.waitForTimeout(300); say(await row() === 'G D Em C' && await pg.inputValue('.cbpm') === '120' && /^G major/.test(await home()) && await name() === 'Low tide', `opened: ${await row()}, ${await pg.inputValue('.cbpm')}, ${await home()}, ${await name()}`);
      say(await pg.locator('.cbar [aria-label="Undo"]').isDisabled(), 'Undo reaches into the other song');
      await pg.reload(); await pg.waitForTimeout(700); if (!await pg.locator('.cbar').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300); say(await row() === 'G D Em C' && await name() === 'Low tide', `after a reload: ${await row()}, ${await name()}`);
      await pg.click('.cbar .csongs'); const other = await pg.$$eval('.csong [role=menuitem]', e => e.map(x => x.textContent)); say(other.length === 1 && /Dm7\s+G7\s+Cmaj7/.test(other[0]) && /C major · 3 chords/.test(other[0]), `the other: ${other.join(' | ')}`);
      await pg.click('.csong-off'); say(await pg.locator('.csong').count() === 1 && await pg.locator('.csong-sure').count() === 1, 'one press took it off, or did not ask'); await pg.click('.csong-sure'); await pg.waitForTimeout(200); say(await pg.locator('.csong').count() === 0 && await pg.locator('.cmenu').count() === 1, 'the second press did not take it off, or closed the menu');
      say(await pg.evaluate(() => JSON.parse(localStorage.getItem('tonnetz-songs')).length) === 1, 'the list kept is not one song');
      check(!bad.length, bad.join('; ')); } },
  { name: 'songs-file', finding: 'F321', does: 'With two songs kept, Low tide in G major and another, press Save all my songs in Your songs: one file is saved. In a browser that has none, Your songs offers no saving, only Open saved songs; open the file: both are added, and Low tide opens in G major with its chords and tempo. Change it, and open the file again: your later version stays, and it says every song is already here. Open it where an older version is on show: the later one takes its place. A file that is not one says so and changes nothing.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, view = { viewport: { width: 1440, height: 900 } };
      const kept = (id, o) => ({ id, title: '', row: 'C_F_G7', meter: 4, bpm: 92, strum: 'usual', shuffle: false, capo: 0, where: '0', when: 1000, ...o }), tide = kept('tide', { title: 'Low tide', row: 'G_D_Em_C', bpm: 120, where: '7', when: 2000 });
      const open = async songs => { const pg = await t.open('/#0', view); if (songs) { await pg.evaluate(s => { localStorage.setItem('tonnetz-songs', s); }, JSON.stringify(songs)); await pg.reload(); await pg.waitForTimeout(600); } if (!await pg.locator('.cbar').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300); return pg; };
      const row = pg => pg.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'rest').join(' ')), said = pg => pg.textContent('.cfile'), list = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('tonnetz-songs') ?? '[]'));
      const give = async (pg, file) => { await pg.click('.cbar .csongs'); const [c] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 5000 }), pg.locator('.cmenu button', { hasText: 'Open saved songs' }).click()]); await c.setFiles(file); await pg.waitForTimeout(500); };
      const a = await open([tide, kept('two')]); await a.click('.cbar .csongs'); await a.screenshot({ path: `.ui-check/shots/songs-file-${t.target}.png` }); const [d] = await Promise.all([a.waitForEvent('download', { timeout: 5000 }), a.locator('.cmenu button', { hasText: 'Save all my songs' }).click()]);
      say(/^Tonnetz songs \d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()), `the file is called ${d.suggestedFilename()}`); const text = await (async () => { const s = await d.createReadStream(), all = []; for await (const c of s) all.push(c); return Buffer.concat(all); })(), file = { name: 'songs.json', mimeType: 'application/json', buffer: text }; await a.close();
      const b = await t.open('/#0', view); await b.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await b.reload(); await b.waitForTimeout(600); if (!await b.locator('.cbar').isVisible()) await b.click('[data-dock=composer]'); await b.waitForTimeout(300);
      await b.click('.cbar .csongs'); say(!await b.locator('.cmenu button', { hasText: 'Save all' }).count(), 'with no song, it offers to save them'); await b.keyboard.press('Escape'); await give(b, file); say(/2 songs added/.test(await said(b)), `said: ${await said(b)}`); await b.screenshot({ path: `.ui-check/shots/songs-file-opened-${t.target}.png` });
      await openSong(b, 'Low tide'); say(await row(b) === 'G D Em C' && await b.inputValue('.cbpm') === '120' && /^G major/.test(await b.textContent('.map-title')), `opened: ${await row(b)}, ${await b.inputValue('.cbpm')}`);
      await b.fill('.cbpm', '77'); await b.keyboard.press('Enter'); await b.waitForTimeout(200); await give(b, file); say(/already here/.test(await said(b)) && (await list(b)).find(k => k.id === 'tide').bpm === 77, `the later version here: ${await said(b)}`);
      const later = JSON.parse(text.toString()); Object.assign(later.songs.find(k => k.id === 'tide'), { row: 'A_E', when: Date.now() }); await give(b, { ...file, buffer: Buffer.from(JSON.stringify(later)) }); say(/brought up to date/.test(await said(b)) && await row(b) === 'A E', `the later version in the file: ${await said(b)}, ${await row(b)}`);
      const was = JSON.stringify(await list(b)); await give(b, { ...file, name: 'other.json', buffer: Buffer.from('{"a":1}') }); say(/is not a file of songs/.test(await said(b)) && JSON.stringify(await list(b)) === was, `another file: ${await said(b)}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'older-song', finding: 'F311', does: 'With a song of your own in 3/4 at 70, shuffled, try a song: yours is kept. Undo: it is back with its count and tempo, and redo brings the song tried once more with its own. Open yours from Your songs: there again, 3/4 at 70, shuffled.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.evaluate(() => { const s = JSON.stringify({ row: 'C_F_G7', meter: 3, bpm: 70, strum: 'downs', flat: false, shuffle: true }); localStorage.setItem('tonnetz-row', s); sessionStorage.setItem('tonnetz-row', s); }); await pg.reload(); await pg.waitForTimeout(600); if (!await pg.locator('.cbar').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const see = async () => `${await pg.locator('.cmeter').inputValue()} ${await pg.locator('.cbpm').inputValue()} ${/shuffle/.test(await pg.locator('.cstrum').getAttribute('aria-label'))} ${await pg.locator('.cslot[role=option]').count()}`, more = async x => { await pg.click('.cg-view [aria-label^="More"]'); await pg.waitForTimeout(150); await pg.locator('.cmenu button', { hasText: x }).click(); await pg.waitForTimeout(900); };
      const mine = await see(); say(mine === '3 70 true 3', `mine: ${mine}`); await more('A song to try'); const tried = await see(); say(tried !== mine, 'the song to try did not come'); await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(300); say(await see() === mine, `undone: ${await see()}, not ${mine}`); await pg.click('.cbar [aria-label="Redo"]'); await pg.waitForTimeout(300); say(await see() === tried, `redone: ${await see()}, not ${tried}`);
      await openSong(pg, 'C F G7'); say(await see() === mine, `mine from Your songs: ${await see()}, not ${mine}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'stroke-window', finding: 'F305', does: 'Open a song in 8/4 with a strum of sixteen places and a bar of 2/4 in it, on a laptop and on a wide screen: in the window on the Strum button every stroke stands clear of the next, at least a stroke’s width between them, and under each of the eight beats is a mark that is plain to see, below the strokes (F306). Play it: as the bar of 2/4 comes the window keeps its width and the buttons beside it stay where they are. The toolbar is one row, nothing over anything else, down to the width where the window gives way to an icon.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const [w, h] of [[1290, 800], [1440, 900], [1980, 1000]]) { const pg = await t.open('/?row=G.8_Cadd9.8_m.2_D.2_m_Em7.8&meter=8&bpm=240&strum=8:D-DUDUD--UDUDUDU#7', { viewport: { width: w, height: h } }); await pg.waitForTimeout(700);
        const v = await pg.evaluate(() => { const f = document.querySelector('.cstrum .face'); if (!f || !f.getBoundingClientRect().width) return null; const xs = [...f.querySelectorAll('.ss')].map(e => e.getBoundingClientRect()), g = [...document.querySelectorAll('.cbar .cgrp')].map(e => e.getBoundingClientRect()); return { n: xs.length, stroke: Math.round(Math.max(...xs.map(r => r.width)) * 10) / 10, gap: Math.round(Math.min(...xs.slice(1).map((r, i) => r.left - xs[i].right)) * 10) / 10, wide: Math.round(f.getBoundingClientRect().width), rows: new Set(g.map(r => Math.round(r.top))).size, over: g.slice(1).some((r, i) => r.left < g[i].right - 1), out: g.at(-1).right > document.querySelector('.cbar').getBoundingClientRect().right + 1 }; });
        const bar = await pg.evaluate(() => Math.round(document.querySelector('.dock-comp').getBoundingClientRect().width)); if (!v) { say(bar <= 1200, `${w}: no window, with ${bar} px`); await pg.close(); continue; } { const m = await pg.evaluate(() => { const f = document.querySelector('.cstrum .face'), rgb = c => c.match(/[\d.]+/g).slice(0, 3).map(Number), lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, bg = rgb(getComputedStyle(f).backgroundColor), low = Math.max(...[...f.querySelectorAll('.ss')].map(e => e.getBoundingClientRect().bottom)); return [...f.querySelectorAll('.sb')].map(e => { const c = getComputedStyle(e), o = +c.opacity, ink = rgb(c.stroke).map((v, i) => v * o + bg[i] * (1 - o)), [a, b] = [lum(ink), lum(bg)].sort((x, y) => y - x), r = e.getBoundingClientRect(); return { wide: r.width, thick: parseFloat(c.strokeWidth), ratio: Math.round((a + .05) / (b + .05) * 10) / 10, under: r.top > low }; }); });
          say(m.length === 8 && m.every(x => x.wide >= 5 && x.thick >= 2 && x.ratio >= 4.5 && x.under), `${w}, the beats: ${JSON.stringify(m)}`); }
        say(v.n === 13 && v.gap >= v.stroke && v.rows === 1 && !v.over && !v.out, `${w}: ${JSON.stringify(v)}`); await pg.screenshot({ path: `.ui-check/shots/stroke-window-${w}-${t.target}.png` });
        const at = () => pg.evaluate(() => [document.querySelector('.cstrum .face').getBoundingClientRect().width, document.querySelector('.cbar [aria-label="Undo"]').getBoundingClientRect().left].map(Math.round).join()), was = await at(), seen = new Set(); await pg.click('.cbar button.play'); for (let i = 0; i < 24; i++) { await pg.waitForTimeout(220); seen.add(await at()); } say(seen.size === 1 && seen.has(was), `${w}, played: ${was}, then ${[...seen].join(' ')}`); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'song-tracks', finding: 'F299', does: 'Open a file with two guitars: the one with most chords is in the Composer, and it alone; where it rests there is a rest, and what is said of it is one short line. Choose the other in the list beside the song’s name: its chords take the place of the first’s, and one Undo brings the first back. Close the line: Another track of the file, in the More menu, opens it again, and the first can be chosen. A song of one track has no list, and no such line in the menu.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, bar = (r, i) => `<measure number="${i + 1}">${i ? '' : '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>'}${r ? `<harmony><root><root-step>${r}</root-step></root><kind>major</kind></harmony>` : '<harmony><root><root-step>C</root-step></root><kind text="N.C.">none</kind></harmony>'}<note><rest/><duration>4</duration></note></measure>`;
      const xml = (...ps) => ({ name: 'two.musicxml', mimeType: 'application/octet-stream', buffer: Buffer.from(`<?xml version="1.0"?><score-partwise version="4.0"><part-list>${ps.map((p, i) => `<score-part id="P${i}"><part-name>${p[0]}</part-name></score-part>`).join('')}</part-list>${ps.map((p, i) => `<part id="P${i}">${p[1].map(bar).join('')}</part>`).join('')}</score-partwise>`) });
      const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(400); if (!(await pg.locator('.cempty').count())) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => x.querySelector('b')?.textContent || '–').join(' ')), more = async () => { await pg.click('.cg-view [aria-label^="More"]'); await pg.waitForTimeout(150); }, open = async f => { await more(); const [c] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 5000 }), pg.locator('.cmenu button', { hasText: 'Open a file' }).click()]); await c.setFiles(f); await pg.waitForTimeout(900); }, list = pg.locator('.cfile select'), other = pg.locator('.cmenu button', { hasText: 'Another track of the file' });
      await open(xml(['First', ['C', 'F', '', '', 'G']], ['Second', ['', '', 'D', 'A', '']])); const one = await row(); say(/^C F –.* G$/.test(one) && !/[DA]/.test(one), `the first alone: ${one}`); say((await list.locator('option').allTextContents()).join('; ') === 'First, 3 chords; Second, 2 chords', `the list: ${(await list.locator('option').allTextContents()).join('; ')}`);
      say((await pg.locator('.cfile p').textContent()).length < 130, `said: ${await pg.locator('.cfile p').textContent()}`); await pg.screenshot({ path: `.ui-check/shots/song-tracks-${t.target}.png` });
      await list.selectOption({ label: 'Second, 2 chords' }); await pg.waitForTimeout(500); const two = await row(); say(/D A/.test(two) && !/[CFG]/.test(two), `the second: ${two}`);
      await more(); say(!(await other.count()), 'the menu offers the tracks beside the open list'); await pg.keyboard.press('Escape'); await pg.locator('.cfile [aria-label=Close]').click(); await more(); say(await other.count() === 1, 'closed, the tracks are gone'); await other.click(); await pg.waitForTimeout(200); say(await list.isVisible(), 'the line does not open again');
      await list.selectOption({ label: 'First, 3 chords' }); await pg.waitForTimeout(500); say(await row() === one, `the first again: ${await row()}`); await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(300); say(!(await row()).includes('F'), `undone: ${await row()}`);
      await open(xml(['Alone', ['C', 'G']])); say(!(await list.count()), 'one track has a list'); await pg.locator('.cfile [aria-label=Close]').click(); await more(); say(!(await other.count()), 'one track offers another');
      check(!bad.length, bad.join('; ')); } },
  { name: 'grip-from-none', finding: 'F309', does: 'In G, with nothing picked, open the neck\'s Chord tab and click x54055 on the strings, the G string open: it is named Dadd9add11 as the last note goes on, and Done keeps it in those frets. Typed in the Chord box, it is on the neck at once in x54055, an open string among notes at frets 4 and 5, the neck turned to the box that has it (F310). Then type Fadd9add11: the neck has no shape of its own for it, and the button beside its name puts it on the strings by hand from an empty neck: x87086 clicked, Done, and it is there and can be heard.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, grip = '.ds-subject [data-grip]';
      { const pg = await t.open('/?chord=Dadd9add11#7', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600); say(await pg.locator(grip).count() > 0 && await pg.locator(grip).first().getAttribute('data-grip') === 'x54055' && await pg.locator('.ds-subject .pc-puts button.hear').first().isEnabled(), 'typed, Dadd9add11 is not on the neck as x54055'); await pg.screenshot({ path: `.ui-check/shots/open-among-${t.target}.png` }); await pg.close(); }
      for (const typed of [false, true]) { const what = typed ? 'Fadd9add11' : 'Dadd9add11', want = typed ? 'x87086' : 'x54055', pg = await t.open(typed ? '/?chord=Fadd9add11#7' : '/#7', { viewport: { width: 1440, height: 900 } }), wait = () => pg.waitForTimeout(300); await pg.waitForTimeout(500); await foldPanel(pg); const who = typed ? 'typed first' : 'from nothing';
        if (typed) { say(!await pg.locator(grip).count(), 'it has a shape of its own now: choose another chord for this check'); const b = pg.locator('.ds-subject .pc-puts button.build'); say(!await b.getAttribute('aria-disabled') && /^Put Fadd9add11 on the strings/.test(await b.getAttribute('title')), `its button: ${await b.getAttribute('title')}`); await b.click(); }
        else await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click();
        await wait(); const put = async (s, f) => { await pg.locator(`.gr-at[data-at="${s}-${f}"], .gr-note[data-at="${s}-${f}"]`).first().click(); await wait(); };
        for (const [s, f] of typed ? [[1, 8], [2, 7], [4, 8], [5, 6], [3, 0]] : [[1, 5], [2, 4], [4, 5], [5, 5], [3, 0]]) await put(s, f);
        const name = await pg.textContent('.gr-name'), text = await pg.locator('.gr-text').inputValue(); say(name === what && text === want, `${who}: ${name}, ${text}`); await pg.screenshot({ path: `.ui-check/shots/grip-from-none-${typed ? 'typed' : 'empty'}-${t.target}.png` });
        await pg.locator('.gr-btn.go').click(); await wait(); await wait(); say(await pg.locator('#chord-in').inputValue() === what && await pg.locator(grip).first().getAttribute('data-grip') === want, `${who}, done: ${await pg.locator('#chord-in').inputValue()}, ${await pg.locator(grip).count()}`);
        say(!await pg.locator('.ds-subject .pc-puts button.hear').first().getAttribute('aria-disabled') && await pg.locator('.ds-subject .pc-puts button.hear').first().isEnabled(), `${who}: it cannot be heard`); await pg.screenshot({ path: `.ui-check/shots/grip-from-none-done-${t.target}.png` }); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'song-shapes', finding: 'F298', does: 'Open a song whose chords have shapes of their own, one of them written as its notes (D F♯ G E A, x54055), which is called Dadd9add11 (F308), another far up the neck. Choose Cadd9, and in its menu Show the change to Dadd9add11: both are on the neck in the song’s own frets, x32033 and x54055, each named by them, both can be heard, and every finger’s way is two frets. Choose the second of the two: still x54055, and back. Turned round, each keeps its shape. Choose the chord itself in the Composer: x54055 again. Then G to Em, in the shapes the song has just there, not the usual ones. The same with Transition off, and at Beginner. A chord with no name (D F♯ G E, x54030) is shown in its frets all the same.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const lv of ['advanced', 'beginner']) {
        const pg = await t.open('/?row=Cadd9.3h.x32033_D%20F%23%20G%20E%20A.4h.x54055.sl_G.4.355433_Em.4.x79987&bpm=60#7', { viewport: { width: 1440, height: 900 }, level: lv }); await pg.waitForTimeout(600); await pg.click(`button[data-level="${lv}"]`).catch(() => {}); await pg.waitForTimeout(300);
        const grips = () => pg.$$eval('.ds-subject .pc[data-grip], .ds-subject [data-grip]', e => [...new Set(e.map(x => x.getAttribute('data-grip')))].join(' ')), slot = i => pg.locator(`.cslot[data-i="${i}"]`).first(), wait = () => pg.waitForTimeout(450), shot = n => pg.screenshot({ path: `.ui-check/shots/song-shapes-${n}-${lv}-${t.target}.png` });
        const change = async (i, to) => { await slot(i).click(); await wait(); await slot(i).click({ button: 'right' }); await pg.waitForTimeout(250); await pg.locator('.ctx-menu button', { hasText: `Show the change to ${to}` }).click(); await wait(); };
        await change(0, 'Dadd9add11'); say(await grips() === 'x32033 x54055', `${lv}: the change shows ${await grips()}`); await shot('change');
        say(await pg.locator('.ds-subject .pc-puts button.hear:disabled, .ds-subject .pc-puts [aria-disabled="true"]').count() === 0, `${lv}: one of the two cannot be heard`);
        await pg.locator('.ds-subject .pc-cell.c1 .pc').first().click(); await wait(); say(await grips() === 'x32033 x54055', `${lv}: the second chosen, ${await grips()}`); await shot('second');
        await pg.locator('.ds-subject .pc-cell.c0 .pc').first().click(); await wait(); say(await grips() === 'x32033 x54055', `${lv}: the first again, ${await grips()}`);
        const tr = pg.locator('.ds-subject button', { hasText: 'Transition' }); await tr.click(); await wait(); say(await grips() === 'x32033 x54055', `${lv}: Transition off, ${await grips()}`); await shot('off'); await tr.click(); await wait();
        await pg.locator('button.swap').click(); await wait(); say(await grips() === 'x54055 x32033', `${lv}: turned round, ${await grips()}`);
        await slot(1).click(); await wait(); say(/x54055/.test(await grips()), `${lv}: chosen itself, ${await grips()}`); await shot('itself');
        await change(2, 'Em'); say(await grips() === '355433 x79987', `${lv}: G to Em shows ${await grips()}`); await shot('g-em');
        await pg.goto(pg.url().split('/?')[0].split('/#')[0] + '/?row=Cadd9.3h.x32033_D%20F%23%20G%20E.4h.x54030_G.4.355433&bpm=60#7'); await pg.waitForTimeout(900); await change(0, 'D F♯ G E'); say(await grips() === 'x32033 x54030', `${lv}: with no name, ${await grips()}`); await shot('no-name'); await pg.close();
      }
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-open', finding: 'F272', does: 'With the Composer empty, press "open a Guitar Pro or MusicXML file" and open a song saved from the app as Guitar Pro in 3/4 at 100: its chords are there, with its count and tempo, and a line says what came in, its key too, and home is G major. Open a MusicXML file from the More menu: its chords take the place of the first, and one Undo brings the first back with its own count. A song of the user’s own that a file takes the place of can still be had from the More menu after a reload, and after a second file. Drop a file that is no song: the line says so and the song stays. The line closes by its cross. In the Blues view a file opens too.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, size = { viewport: { width: 1440, height: 900 } }, saved = {};
      await Promise.all([['Guitar Pro', '/?row=C_F_G7.2h_C.0h_Em&meter=3&bpm=100#7', 'gp'], ['MusicXML', '/?row=Am_Dm7_E7_Am&bpm=80#9m', 'musicxml']].map(async ([what, url, ext]) => { const pg = await t.open(url, size); await pg.waitForTimeout(500); await pg.click('.cg-view [aria-label^="More"]'); const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.locator('.csaves button', { hasText: what }).click()]); saved[ext] = { name: `my song.${ext}`, mimeType: 'application/octet-stream', buffer: readFileSync(await d.path()) }; }));
      const pg = await t.open('/#0', size); await pg.waitForTimeout(400); if (!(await pg.locator('.cempty').count())) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const row = p => p.$$eval('.cslot[role=option] b', e => e.map(x => x.textContent).join(' ')), told = p => p.locator('.cfile').textContent(), choose = async (p, open, f) => { const [c] = await Promise.all([p.waitForEvent('filechooser', { timeout: 5000 }), open()]); await c.setFiles(f); await p.waitForTimeout(900); };
      const count = async () => `${await pg.locator('.cmeter').inputValue()} ${await pg.locator('.cbpm').inputValue()}`, more = p => async () => { await p.click('.cg-view [aria-label^="More"]'); await p.locator('.cmenu button', { hasText: 'Open a file' }).click(); };
      await choose(pg, () => pg.locator('.cempty button >> text=Guitar Pro').first().click(), saved.gp); say(await row(pg) === 'C F G7 C Em', `the chords: ${await row(pg)}`); say(await count() === '3 100', `the count: ${await count()}`); say(/Guitar, 5 chords/.test(await told(pg)), `the line: ${await told(pg)}`);
      say(/ · G major/.test(await told(pg)) && /^G major/.test(await pg.textContent('.map-title')), `opened, home is ${await pg.textContent('.map-title')}, the line: ${await told(pg)}`); say(await row(pg) === 'C F G7 C Em', 'the chords change with the home');
      await choose(pg, more(pg), saved.musicxml); say(await row(pg) === 'Am Dm7 E7 Am' && await count() === '4 80', `the second: ${await row(pg)}, ${await count()}`); await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(300); say(await row(pg) === 'C F G7 C Em' && await count() === '3 100' && /^G major/.test(await pg.textContent('.map-title')), `undone: ${await row(pg)}, ${await count()}, home ${await pg.textContent('.map-title')}`);
      await pg.evaluate(() => { const d = new DataTransfer(); d.items.add(new File(['x'], 'notes.pdf')); document.querySelector('.mapwrap').dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); }); await pg.waitForTimeout(500); say(/notes\.pdf is not a file the Composer reads/.test(await told(pg)) && await row(pg) === 'C F G7 C Em', `a PDF dropped: ${await told(pg)}`);
      await pg.locator('.cfile [aria-label=Close]').click(); say(!(await pg.locator('.cfile').isVisible()), 'the line does not close');
      const bl = await t.open('/?view=blues#A', size); await bl.waitForTimeout(400); if (!(await bl.locator('.cempty').count())) await bl.click('[data-dock=composer]'); await bl.waitForTimeout(300); await choose(bl, more(bl), saved.gp); say(await row(bl) === 'C F G7 C Em' && !/home/.test(await told(bl)), `in the Blues: ${await row(bl)}, ${await told(bl)}`);
      // (V2W5: the user's own song outlives the visit in which a file took its place, and a second file)
      const own = await t.open('/#0', { ...size, init: () => { if (!localStorage.getItem('tonnetz-test')) { localStorage.setItem('tonnetz-test', '1'); localStorage.setItem('tonnetz-row', '{"row":"C_Am","meter":4,"bpm":120}'); } } }), again = async () => { await own.goto(own.url().split('/?')[0].split('/#')[0] + '/?x=' + Math.random() + '#0'); await own.waitForTimeout(800); if (!await own.locator('.composer').isVisible()) await own.click('[data-dock=composer]'); await own.waitForTimeout(300); };
      if (!await own.locator('.composer').isVisible()) await own.click('[data-dock=composer]'); await own.waitForTimeout(300); say(await row(own) === 'C Am', `the user's own: ${await row(own)}`); await choose(own, more(own), saved.gp); say(/Undo brings your earlier song back/.test(await told(own)), 'the line does not say how to have it back'); await again(); await choose(own, more(own), saved.musicxml); await again();
      await openSong(own, 'C Am'); say(await row(own) === 'C Am', `had back after two files and two visits: ${await row(own)}`);
      if (t.target === 'webkit') { await pg.screenshot({ path: '.ui-check/shots/open-empty.png' }); await choose(pg, more(pg), saved.gp); await pg.screenshot({ path: '.ui-check/shots/open-key.png' }); await bl.screenshot({ path: '.ui-check/shots/open-blues.png' }); await pg.click('.cg-view [aria-label^="More"]'); await pg.screenshot({ path: '.ui-check/shots/open-menu.png' }); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'own-strum', finding: 'F276', does: 'With C, Am, F and G in the Composer, open the Strum menu and press Make your own: boxes appear, one for each eighth. Empty the first and mute the third: the button in the bar shows it, the address keeps it, and played, a muted stroke is heard where it stands. Choose F and G together, and in their menu Strum them another way: the menu says it is for the 2 chosen; choose Down and up, steady: a line stands under those two alone, with a tab at its end that opens their strum again, clear of the marker, the arrow and the bar numbers, and the song’s own strum has not changed. Undo takes the line away, Redo brings it back, and it is there after a reload. As the song takes it away. In 3/4 there are six boxes; in sixteenths twice as many. The same in the Blues view.',
    async run(t) { const bad = [];
      await Promise.all([['key', '/?row=C_Am_F_G#0'], ['blues', '/?view=blues&row=C_Am_F_G#0']].map(async ([w, url]) => { const say = (ok, m) => { if (!ok) bad.push(`${w}: ${m}`); };
        const pg = await t.open(url, { viewport: { width: 1440, height: 900 }, init: () => { window.__f = 0; const P = AudioBufferSourceNode.prototype, go = P.start, end = P.stop; P.start = function (at) { this.__at = at; return go.apply(this, arguments); }; P.stop = function (to) { if (to - this.__at < 0.2) window.__f++; return end.apply(this, arguments); }; /* (a muted string: choked as it begins, F340) */ } }); await pg.waitForTimeout(700);
        const kept = async k => new URL(await linkTo(pg)).searchParams.get(k), box = n => pg.locator('.cboxes button').nth(n), shot = n => pg.screenshot({ path: `.ui-check/shots/strum-${n}-${w}-${t.target}.png` });
        await pg.click('.cstrum'); await pg.locator('.cmenu button', { hasText: 'Make your own' }).click(); await pg.waitForTimeout(200); say(await pg.locator('.cboxes button').count() === 8, `${await pg.locator('.cboxes button').count()} boxes`);
        await box(0).click(); await box(0).click(); await box(0).click(); await box(2).click(); await box(2).click(); await pg.waitForTimeout(150); say(await kept('strum') === '--dU-UDU', `kept as ${await kept('strum')}`); await shot('edit');
        const inside = await pg.evaluate(() => { const m = document.querySelector('.cmenu'), r = m.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && m.scrollHeight <= m.clientHeight + 1; }); say(inside, 'the menu does not stand whole in the window');
        await pg.keyboard.press('Escape'); await pg.evaluate(() => { window.__f = 0; }); await pg.click('.cbar button.play'); await pg.waitForTimeout(1600); say(await pg.evaluate(() => window.__f) > 0, 'no muted stroke is heard'); await pg.click('.cbar button.play'); await pg.waitForTimeout(100);
        const chord = n => pg.locator('.cslot[role=option]', { has: pg.locator('b', { hasText: new RegExp(`^${n}$`) }) }).first(); await chord('F').click(); await chord('G').click({ modifiers: ['Shift'] }); await chord('G').click({ button: 'right' }); await pg.locator('.ctx-menu button', { hasText: 'Strum them another way' }).click(); await pg.waitForTimeout(200);
        say(/2 chosen/.test(await pg.textContent('.cscope')), 'it does not say what it is for'); await pg.locator('.cmenu button', { hasText: 'Down and up, steady' }).click(); await pg.waitForTimeout(200); await shot('two');
        const line = () => pg.locator('.cown').count(); say(await line() === 1 && await kept('row') === 'C_Am_s.eighths_F_G' && await kept('strum') === '--dU-UDU', `${await line()} lines, ${await kept('row')}, ${await kept('strum')}`);
        const spans = await pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), l = r('.cown'), b = [...document.querySelectorAll('.cslot[role=option]')].map(x => x.getBoundingClientRect()); return [l.left - b[2].left, l.right - b[3].right, l.top - b[2].bottom]; }); say(Math.abs(spans[0]) < 3 && Math.abs(spans[1]) < 3 && spans[2] >= 0, `the line lies ${spans.map(Math.round)} off its chords`);
        await pg.keyboard.press('Escape'); await pg.click('.cbar [aria-label="Undo"]'); say(await line() === 0, 'Undo leaves the line'); await pg.click('.cbar [aria-label="Redo"]'); say(await line() === 1, 'Redo does not bring it back'); await pg.reload(); await pg.waitForTimeout(900); say(await line() === 1 && await kept('row') === 'C_Am_s.eighths_F_G', 'gone after a reload');
        const covers = await pg.evaluate(() => { const r = e => e.getBoundingClientRect(), t = r(document.querySelector('.cownb')); return [...document.querySelectorAll('.cmore, .cslot b, .cline')].filter(e => { const b = r(e); return b.width && b.left < t.right - 1 && b.right > t.left + 1 && b.top < t.bottom - 1 && b.bottom > t.top + 1; }).map(e => e.className || e.textContent); }); say(!covers.length, `the tab of its strum covers ${covers}`);
        await pg.click('.cownb'); await pg.waitForTimeout(500); say(/2 chosen/.test(await pg.textContent('.cscope')), 'the mark does not open its strum'); await pg.locator('.cmenu button', { hasText: 'As the song' }).click(); await pg.waitForTimeout(150); say(await line() === 0 && await kept('row') === 'C_Am_F_G', `as the song: ${await kept('row')}`); await pg.keyboard.press('Escape');
        await pg.locator('.cslot[role=option]').first().click(); await pg.click('.cstrum'); await pg.waitForTimeout(150); await pg.locator('.cedit button', { hasText: 'Sixteenths' }).click(); await pg.waitForTimeout(150); say(await pg.locator('.cboxes button').count() === 16, 'no sixteen boxes'); await shot('sixteen'); await pg.keyboard.press('Escape'); await pg.selectOption('.cmeter', '3'); await pg.click('.cstrum'); await pg.waitForTimeout(150); say(await pg.locator('.cboxes button').count() === 12, `in 3/4: ${await pg.locator('.cboxes button').count()} boxes`);
      })); check(!bad.length, bad.join('; ')); } },
  { name: 'book-section-link', finding: 'F280', does: 'Search the book for chord family and open what comes first: Chapter 10 opens at The key’s chord family. Press its link to the three jobs: the next chapter opens at the heading Three jobs, near the top of the page. No link in the chapter is left in raw brackets. The same in the Blues view.',
    async run(t) { const bad = [];
      for (const url of ['/?kb=book:ch01#0', '/?view=blues&kb=book:ch01#9']) { const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }), say = (ok, m) => { if (!ok) bad.push(`${url}: ${m}`); }; await pg.waitForTimeout(700);
        const top = w => pg.evaluate(w => { const h = [...document.querySelectorAll('h2, h3, h4')].find(e => e.textContent.trim().startsWith(w) && e.getClientRects().length); return h ? Math.round(h.getBoundingClientRect().top) : null; }, w), seen = y => y !== null && y > 150 && y < 500;
        await pg.fill('input[placeholder="Search the book"]', 'chord family'); await pg.waitForTimeout(300); await pg.locator('.kb-hit').first().click(); await pg.waitForTimeout(700); say(seen(await top('The key')), `the section stands at ${await top('The key')}`);
        say(!await pg.locator('p, li', { hasText: '[[' }).count(), 'a link in raw brackets'); await pg.locator('li a.kb-link', { hasText: 'Home, away' }).first().click(); await pg.waitForTimeout(700); say(seen(await top('Three jobs')), `Three jobs stands at ${await top('Three jobs')}`);
        if (/blues/.test(url)) await pg.screenshot({ path: `.ui-check/shots/section-link-${t.target}.png` }); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'short-address', finding: 'F284', does: 'In the Key view and in the Blues, open a link to a song: it stays in the address, and is still there after a reload. Change a chord’s length: the song goes from the address, which then holds only the key, the view and what is picked, and a reload brings the song back as it was left, with its tempo and strum. A second tab with a song of its own does not touch the first one’s. In the More menu, Copy a link to it: the link holds the whole song, and opens it in another browser. A new tab opens with the song worked on last.',
    async run(t) { const bad = [];
      for (const [w, url] of [['key', '/?row=C_Am_F.2_G.2&bpm=150&strum=downs#0'], ['blues', '/?view=blues&row=A7_D7_E7.2_A7.2&bpm=150&strum=downs#9']]) { const say = (ok, m) => { if (!ok) bad.push(`${w}: ${m}`); }, init = () => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async x => { window.__copied = x; } } }); };
        const pg = await t.open(url, { init }), row = p => p.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label')).join('; ')), held = () => [...new URL(pg.url()).searchParams.keys()].filter(k => /row|meter|bpm|strum|feel/.test(k)).join(); await pg.waitForTimeout(600);
        const first = await row(pg); say(new URL(pg.url()).searchParams.get('bpm') === '150', 'a link opened loses its song from the address before it is worked on'); await pg.reload(); await pg.waitForTimeout(700); say(await row(pg) === first, 'the link’s song is gone after a reload');
        await onChord(pg, 'Shorter'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); const own = await row(pg); say(own !== first, 'nothing was changed'); say(held() === '', `the address still holds ${held()}`); await pg.reload(); await pg.waitForTimeout(700); say(await pg.locator('.composer').isVisible(), 'the Composer is folded after a reload'); say(await row(pg) === own && await pg.inputValue('.cbar input') === '150', `after a reload: ${await row(pg)}`);
        const two = await pg.context().newPage(); await two.goto(new URL(pg.url()).origin + '/#0'); await two.waitForTimeout(700); say(await row(two) === own, `a new tab opens with ${await row(two)}`); await two.goto(new URL(pg.url()).origin + '/?row=Dm_G7#0'); await two.waitForTimeout(700); await onChord(two, 'Shorter'); await two.waitForTimeout(200); await two.close(); await pg.reload(); await pg.waitForTimeout(700); say(await row(pg) === own, `another tab’s song took its place: ${await row(pg)}`);
        await pg.click('.cbar [aria-label^="More"]'); await pg.locator('.cmenu button', { hasText: 'Copy a link to it' }).click(); await pg.waitForTimeout(150); const link = await pg.evaluate(() => window.__copied ?? ''); say(/strum=downs/.test(link) && link === await linkTo(pg), `the link copied: ${link}`); const q = await t.open(link.replace(/^https?:\/\/[^/]+/, '')); await q.waitForTimeout(700); say(await row(q) === own, `the link opens ${await row(q)}`); await q.close(); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'song-keys', finding: 'F286, F287, F333, F367', does: 'Open a file that plays G, Cadd9, Em7 and D four times, then Gm, Cm7, F and B♭ four times: its line says its keys, G major and from bar 17 G minor, as its chords are heard; the strip under the bass has them, pink and blue with a broken edge, and home is G major at once; played over the change, home goes to G minor with it (F367). A press on the strip sets them, or leaves them out, and left out they stay out after a reload, and home stays put. Set, a strip under the bass names each key over its own bars, pink for major and blue for minor. In rows each row says its key, and only where a key begins is it marked in red and bold (F328). Choose the Gm: home is G minor; the first G again: G major. Played over the change, home changes as the Gm sounds, and each stroke lights in the Strum button in the color of its kind. Where a chord has a strum of its own the button shows that one while it plays, and lights it: a bar of eighths, then one with muted strokes, then one stroke, lit for half a beat. Undo takes the keys away; the page loaded again, the strip has them in outline still, and the More menu has them to set, and no longer once they are (F325). The bass under the chords has its name where it changes, then a thin line while it stays. In a song of one key, choose its last two chords and in their menu Their key, Minor, A minor: the strip shows both, and a reload keeps it. A press on the strip: One key for the whole song takes it away.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, size = { viewport: { width: 1440, height: 900 } }, x4 = s => Array(4).fill(s).join('_');
      const from = await t.open(`/?row=${x4('G_Cadd9_Em7_D')}_${x4('Gm_Cm7_F_Bb')}&bpm=240#7`, size); await from.waitForTimeout(700); await from.click('.cbar [aria-label^="More"]'); const [dl] = await Promise.all([from.waitForEvent('download'), from.locator('.csaves button', { hasText: 'Guitar Pro' }).click()]), at = await dl.path(); await from.close();
      const pg = await t.open('/#0', size), home = () => pg.textContent('.map-title').then(x => x.trim()), slot = i => pg.locator(`.cslot[data-i="${i}"]`).first(), strip = () => pg.$$eval('.ckey', e => e.map(x => x.textContent).join()); await pg.waitForTimeout(600); if (!await pg.locator('.cempty').count()) await pg.click('[data-dock=composer]');
      const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('.cempty button >> text=Guitar Pro').first().click()]); const { readFileSync } = await import('node:fs'); await fc.setFiles({ name: 'two.gp', mimeType: 'application/octet-stream', buffer: readFileSync(at) }); await pg.waitForTimeout(1500);
      say(/G major, G minor from bar 17, as its chords are heard/.test(await pg.textContent('.cfile')), `its keys said: ${await pg.textContent('.cfile')}`); const outline = () => pg.locator('.ckey.found').count(); say(/^G major/.test(await home()) && await strip() === 'G major,G minor' && await outline() === 2, `before they are set: ${await home()}, ${await strip()}, ${await outline()} in outline`); { const shade = await pg.evaluate(() => [...document.querySelectorAll('.ckey.found')].map(k => getComputedStyle(k).backgroundColor)); say(shade[0] !== shade[1] && !shade.some(c => /, 0\)$|transparent/.test(c)), `a heard key has no color of its own: ${shade}`); } await pg.screenshot({ path: `.ui-check/shots/song-keys-found-${t.target}.png` });
      { await slot(14).click(); await pg.click('.cbar button.play'); await pg.waitForTimeout(3600); await pg.click('.cbar button.play'); say(/^G minor/.test(await home()), `heard, not set, and played over the change: home is ${await home()}`); await slot(0).click(); await pg.waitForTimeout(300); say(/^G major/.test(await home()), `its first chord again: ${await home()}`); }
      { await pg.locator('.ckey').first().click(); await pg.locator('.ctx-menu button', { hasText: 'Set these keys' }).click(); await pg.waitForTimeout(500); say(/^G major/.test(await home()), `set, home is ${await home()}`); say(await strip() === 'G major,G minor' && await outline() === 0, `the strip: ${await strip()}`);
        const lies = await pg.evaluate(() => { const r = e => e.getBoundingClientRect(), k = [...document.querySelectorAll('.ckey')].map(r), b = i => r(document.querySelector(`.cslot[data-i="${i}"]`)); return [k[0].left - b(0).left, k[1].left - b(16).left, k[0].top - Math.max(...[...document.querySelectorAll('.cbassn')].map(x => r(x).bottom)), r(document.querySelector('.cscroll')).bottom - k[0].bottom].map(Math.round); }); say(Math.abs(lies[0]) < 3 && Math.abs(lies[1]) < 3 && lies[2] >= 0 && lies[3] >= 0, `the strip lies ${lies}`); { const low = await pg.$$eval('.cbassn', e => e.slice(0, 5).map(x => x.textContent).join()); say(low === 'G,C,E,D,G', `the bass: ${low}`); }
        if (await pg.locator('.cbar [aria-label="In rows, as on a page"]').count()) { await pg.click('.cbar [aria-label="In rows, as on a page"]'); await pg.mouse.move(700, 250); await pg.waitForTimeout(300); const ks = await pg.$$eval('.ckey', e => e.map(x => ({ k: x.textContent, mark: getComputedStyle(x).borderLeftWidth, bold: getComputedStyle(x).fontWeight, fill: getComputedStyle(x).backgroundColor }))), marked = ks.filter(x => x.mark === '5px'); say(ks.length > 2 && marked.length === 2 && marked.map(x => x.k).join() === 'G major,G minor' && marked[0].fill !== marked[1].fill && ks.every(x => (x.mark === '5px') === (x.bold === '700')) && ks.every(x => x.fill === marked[x.k === 'G major' ? 0 : 1].fill), `in rows the keys: ${JSON.stringify(ks)}`); await pg.locator('.cscroll').evaluate(e => { e.scrollTop = 999; }); await pg.screenshot({ path: `.ui-check/shots/song-keys-rows-${t.target}.png` }); await pg.click('.cbar [aria-label="In one long row"]'); await pg.waitForTimeout(300); } else say(false, 'no button for rows');
        await slot(16).click(); await pg.waitForTimeout(400); say(/^G minor/.test(await home()), `on Gm home is ${await home()}`); await pg.screenshot({ path: `.ui-check/shots/song-keys-${t.target}.png` }); await slot(0).click(); await pg.waitForTimeout(400); say(/^G major/.test(await home()), `on G again: ${await home()}`);
        await slot(14).click(); await pg.waitForTimeout(300); await pg.evaluate(() => { window.__l = new Set(); window.__k = []; const f = () => { const s = document.querySelector('.cslot.sounding')?.dataset.i, h = document.querySelector('.map-title').textContent.trim(); if (s) window.__k.push([+s, h]); const o = document.querySelector('.cstrum .ss.on'); if (o) window.__l.add(`${o.classList[1]} ${getComputedStyle(o).color}`); requestAnimationFrame(f); }; f(); }); await pg.click('.cbar button.play'); await pg.waitForTimeout(2700);
        await pg.screenshot({ path: `.ui-check/shots/strokes-lit-${t.target}.png`, clip: { x: 20, y: 440, width: 900, height: 200 } }); await pg.waitForTimeout(900); await pg.click('.cbar button.play'); const k = await pg.evaluate(() => ({ k: window.__k, l: [...window.__l].sort() })), wrong = k.k.filter(([i, h]) => !h.startsWith(i < 16 ? 'G major' : 'G minor')); say(wrong.length < 3 && k.k.some(([i]) => i > 16), `played: ${wrong.length} frames with another home, ${JSON.stringify(wrong[0])}`); say(k.l.length === 2 && k.l[0].startsWith('d ') && k.l[1].startsWith('u ') && k.l[0].slice(2) !== k.l[1].slice(2), `lit: ${k.l}`);
        await pg.click('.cbar [aria-label="Undo"]'); say(await outline() === 2, 'Undo leaves the keys set');
        await pg.reload(); await pg.waitForTimeout(800); say(await outline() === 2, 'loaded again, the strip has no keys'); await pg.locator('.ckey').first().click(); await pg.locator('.ctx-menu button', { hasText: 'One key for the whole song' }).click(); say(await strip() === '', 'left out, the strip stays'); { const h = await home(); await slot(/^G minor/.test(h) ? 0 : 16).click(); await pg.waitForTimeout(300); say(await home() === h, `left out, home still goes along: ${h}, ${await home()}`); } await pg.reload(); await pg.waitForTimeout(800); say(await strip() === '', 'left out, the strip is back after a reload'); await pg.click('.cbar [aria-label^="More"]'); const again = pg.locator('.cmenu button', { hasText: 'Set its keys' }); say(await again.count() === 1 && /^Set its keys: G, Gm/.test(await again.textContent()), 'loaded again, the keys are no longer to be had'); await pg.screenshot({ path: `.ui-check/shots/song-keys-menu-${t.target}.png` }); if (await again.count()) await again.click(); await pg.waitForTimeout(300); say(await strip() === 'G major,G minor', `set from the menu: ${await strip()}`); await pg.click('.cbar [aria-label^="More"]'); say(!await again.count(), 'set, they are offered still'); await pg.keyboard.press('Escape'); }
      { const w = await t.open('/?row=C_s.DdUuDdUu_G_s.once_Am&bpm=120&strum=eighths#0', { viewport: { width: 1900, height: 950 } }); await w.waitForTimeout(600); await w.evaluate(() => { window.__s = []; const f = () => { const i = document.querySelector('.cslot.sounding')?.dataset.i, v = document.querySelector('.cstrum .face'); if (i) window.__s.push([i, v.querySelectorAll('.ss').length, [...v.querySelectorAll('.ss.on')].map(x => `${x.classList[1]}${x.dataset.k}`).join()].join(' ')); requestAnimationFrame(f); }; f(); }); await w.click('.cbar button.play'); await w.waitForTimeout(3150);
        await w.screenshot({ path: `.ui-check/shots/strokes-lit-${t.target}.png`, clip: { x: (await w.locator('.cstrum').boundingBox()).x - 60, y: (await w.locator('.cstrum').boundingBox()).y - 12, width: 420, height: 56 } }); await w.waitForTimeout(3300); const saw = new Set(await w.evaluate(() => window.__s)), miss = ['0 8 d0', '0 8 u1', '0 8 d6', '1 8 d0', '1 8 d1', '1 8 u2', '1 8 u7', '2 1 d0', '2 1 '].filter(x => !saw.has(x)); say(!miss.length, `strokes not lit as they sound: ${miss.join('; ')} of ${[...saw].join('; ')}`); say(await w.locator('.cstrum .face .ss').count() === 8, 'after the song the button does not show its strum again'); await w.close(); }
      const own = await t.open('/?row=C_F_Am_E7#0', size); await own.waitForTimeout(600); await own.locator('.cslot[data-i="2"]').click(); await own.locator('.cslot[data-i="3"]').click({ modifiers: ['Shift'] }); await own.locator('.cslot[data-i="3"]').click({ button: 'right' });
      for (const n of ['Their key', 'Minor', 'A minor']) { await own.locator('.ctx-menu button', { hasText: n }).first().click(); await own.waitForTimeout(150); } const keys = () => own.$$eval('.ckey', e => e.map(x => x.textContent).join()); say(await keys() === 'C major,A minor', `marked by hand: ${await keys()}`); await own.reload(); await own.waitForTimeout(700); say(await keys() === 'C major,A minor', `after a reload: ${await keys()}`);
      await own.locator('.ckey').first().click(); await own.locator('.ctx-menu button', { hasText: 'One key for the whole song' }).click(); say(await keys() === '', 'the strip stays'); { const h = await t.open('/?row=C_Am/C_C_G#0', size); await h.waitForTimeout(600); const low = await h.$$eval('.cbassn', e => e.map(x => x.textContent).join()); say(low === 'C,,,G', `a bass that stays: ${low}`); } check(!bad.length, bad.join('; ')); } },
  { name: 'flat-key', finding: 'F371', does: 'Open a song of four bars in F and four in G♭ major (G♭, E♭m, C♭, D♭7). On its G♭ the home is G♭ major, the key row reads G♭ and E♭m in place of F♯ and D♯m, the neck shows no sharp, and each chord of the song has the same name on the map, the neck, in the panel and in the song; on its F the row reads F♯ again. Then press F♯ in the key row: home is F♯ major, and its panel says it is also written G♭ major; pressed, home is G♭ major, in the address too and after a reload, and the map has not moved by a pixel; E♭m beside it is E♭ minor. The key of a passage can be set to either name.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, size = { viewport: { width: 1440, height: 900 } }, pg = await t.open('/?row=k.F_F_Dm_Bb_C7_k.Gb_Gb_Ebm_Cb_Db7&bpm=240#5', size); await pg.waitForTimeout(700);
      const home = (p = pg) => p.textContent('.map-title').then(x => x.trim()), row = (p = pg) => p.$$eval('.keygrid [data-map="6"] button', b => b.map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '!' : '')).join()), slot = i => pg.locator(`.cslot[data-i="${i}"]`).first();
      for (let i = 4; i < 8; i++) { await slot(i).click(); await pg.waitForTimeout(350); say(/^G♭ major/.test(await home()), `on chord ${i + 1} home is ${await home()}`); for (const x of await pg.evaluate(() => window.__apartNow())) bad.push(`chord ${i + 1}: ${x}`); const sharp = await pg.$$eval('.dock-neck svg text', e => e.map(x => x.textContent).filter(x => x.includes('♯'))); say(!sharp.length, `chord ${i + 1}: on the neck ${[...new Set(sharp)]}`); if (i === 4 || i === 6) await pg.screenshot({ path: `.ui-check/shots/flat-key-${i}-${t.target}.png` }); }
      say(await row() === 'G♭!,E♭m', `the key row: ${await row()}`); await slot(0).click(); await pg.waitForTimeout(350); say(/^F major/.test(await home()) && await row() === 'F♯,D♯m', `on the F again: ${await home()}, ${await row()}`);
      await slot(1).click({ button: 'right' }); for (const n of ['The key from here', 'Major']) { const b = pg.locator('.ctx-menu button', { hasText: n }).first(); say(await b.count() === 1, `no “${n}” in the chord's menu`); if (await b.count()) await b.click(); await pg.waitForTimeout(150); } say(await pg.locator('.ctx-menu button', { hasText: /^F♯ major|^G♭ major/ }).count() === 2, 'a passage cannot be set to both names'); await pg.close();
      const k = await t.open('/#0', size); await k.waitForTimeout(600); await k.click('button[data-level=intermediate]'); await k.locator('.keygrid [data-map="6"] button').first().click(); await k.waitForTimeout(1200); say(/^F♯ major/.test(await home(k)), `F♯ pressed: ${await home(k)}`);
      await k.click('.keyname'); await k.waitForTimeout(900); const at = () => k.evaluate(() => { const r = document.querySelector('svg.map .star, svg.map g.tri.home, svg.map g.tri').getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round).join(); }), was = await at(), twin = k.locator('.ktwin'); say(await twin.textContent() === 'G♭ major', 'the panel does not say its other name'); await k.screenshot({ path: `.ui-check/shots/flat-key-sharp-${t.target}.png` });
      await twin.click(); await k.waitForTimeout(1200); say(/^G♭ major/.test(await home(k)) && /#6b$/.test(k.url()) && await row(k) === 'G♭!,E♭m', `the other name pressed: ${await home(k)}, ${k.url()}, ${await row(k)}`); say(await at() === was, `the map moved: ${was} to ${await at()}`); await k.screenshot({ path: `.ui-check/shots/flat-key-flat-${t.target}.png` });
      await k.reload(); await k.waitForTimeout(800); say(/^G♭ major/.test(await home(k)) && await twin.textContent() === 'F♯ major', `after a reload: ${await home(k)}`); await k.locator('.keygrid [data-map="6"] button').nth(1).click(); await k.waitForTimeout(600); say(/^E♭ minor/.test(await home(k)) && /#3bm$/.test(k.url()), `E♭m pressed: ${await home(k)}, ${k.url()}`);
      await k.goBack().catch(() => {}); check(!bad.length, bad.slice(0, 12).join('; ')); } },
  { name: 'names-agree', finding: 'F332', does: 'In five keys and a mode, type every usual chord of the key and the altered and extended ones, click chords on the map, and choose the chords of a song: each time the chord has one name on the map, in the box, on the neck, in the panel and in the song, and each of its notes one name on the map, the neck and in the panel, sharps and flats included.',
    async run(t) { const { sweptChords } = await import('../sweepList.mjs'), bad = new Set(), MORE = ['6/9', '13', '7♯9', '7♭5', '7♯5', 'mMaj7', 'm11', '9', 'm9', 'm6', '7♭9', 'm7♭5']; let n = 0;
      const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600); const look = async () => { await pg.waitForTimeout(150); n++; for (const x of await pg.evaluate(() => window.__apartNow())) bad.add(x); };
      for (const [r, m, mode, level] of [[0, '', '', 'intermediate'], [3, '', '', 'beginner'], [6, '', '', 'intermediate'], [1, 'm', '', 'intermediate'], [9, 'm', '', 'advanced'], [2, 'm', 'dorian', 'intermediate']]) {
        await pg.click(`button[data-level=${level}]`); await pg.goto(`${pg.url().split(/[?#]/)[0]}#${r}${m}${mode ? `-${mode}` : ''}`); await pg.waitForTimeout(900); const tonic = (await pg.textContent('.map-title')).trim().split(' ')[0];
        for (const c of [...new Set([...sweptChords(tonic, !!m).map(x => x.chord), ...(level === 'beginner' ? [] : MORE.map(x => tonic + x))])]) { await pg.fill('#chord-in', c); await look(); }
        const many = await pg.locator('svg.map g.tri:not(.rep)').count(); for (let i = 0; i < many; i += 3) { await pg.evaluate(i => { const g = document.querySelectorAll('svg.map g.tri:not(.rep)')[i]; (g.querySelector('polygon, path') ?? g).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, i); await look(); }
      }
      await pg.close(); const song = await t.open('/?row=Dbm7_Gb7_Ab_Gb/Bb_E%23dim7_F%23m_B%2B_Cb_D7%239_G7b9/B#8', { viewport: { width: 1440, height: 900 } }); await song.waitForTimeout(800); const slots = song.locator('.cslot[role=option]'); for (let i = 0; i < await slots.count(); i++) { await slots.nth(i).click(); await song.waitForTimeout(250); n++; for (const x of await song.evaluate(() => window.__apartNow())) bad.add(x); }
      check(n > 250 && !bad.size, `${n} chords; ${[...bad].slice(0, 14).join('; ')}`); return `${n} chords`; } },
  { name: 'strokes-sync', finding: 'F287', does: 'Play G, Em7, G and C at 120 beats a minute on the recorded guitar, each with a strum of its own, muted strokes and sixteenths among them. Each stroke\'s start on the audio clock, put at the moment it is heard, against the moment its light is drawn: never more than 50 ms apart, half of them within 25. When a stroke lights, the one before it is out within a tenth of a second, so that one light is seen at a time.',
    async run(t) { const bad = [], pg = await t.open('/?row=s.D-DuUD-U_G_s.D--UDuD-DuDUD-DU_Em7_s_G_s.DuDUDuDU_C&bpm=120#7', { viewport: { width: 1900, height: 950 }, init: `window.__s = []; window.__v = []; window.__g = []; { const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (w, ...r) { window.__c = this.context; if (w) window.__s.push(w); return go.call(this, w, ...r); }; }` });
      await pg.waitForTimeout(2500); await pg.evaluate(() => { let was = ''; const glow = () => [...document.querySelectorAll('.cstrum .face .sg')].filter(x => getComputedStyle(x).opacity > 0.08).length;
        new MutationObserver(() => { const o = document.querySelector('.cstrum .face .ss.on'), k = o ? `${o.dataset.k}@${document.querySelector('.cslot.sounding')?.dataset.i}` : ''; if (k === was) return; was = k; if (!k) return; const m = new MessageChannel(); requestAnimationFrame(() => { m.port1.onmessage = () => { const c = window.__c, perf = performance.now(), s = c.getOutputTimestamp?.(), lag = Math.max(c.baseLatency + (c.outputLatency || 0), s?.performanceTime ? c.currentTime - s.contextTime - (perf - s.performanceTime) / 1000 : 0); window.__v.push(c.currentTime - lag); }; m.port2.postMessage(0); }); setTimeout(() => window.__g.push(glow()), 100); }).observe(document.querySelector('.cbar'), { subtree: true, attributes: true, childList: true, attributeFilter: ['class'] }); });
      await pg.click('.cbar button.play'); await pg.waitForTimeout(8400); const r = await pg.evaluate(() => ({ s: window.__s.sort((a, b) => a - b), v: window.__v, g: window.__g })), on = r.s.filter((x, i, l) => !i || x - l[i - 1] > 0.02);
      const off = r.v.map(v => Math.round(1000 * on.map(o => v - o).reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a, 9))), mid = off.map(Math.abs).sort((a, b) => a - b), say = `lit after heard: ${mid[mid.length >> 1]} ms, at most ${mid.at(-1)}, of ${off.length}`;
      if (off.length < 25) bad.push(`${off.length} strokes lit`); if (mid.at(-1) > 50 || mid[mid.length >> 1] > 25) bad.push(say); const two = r.g.filter(n => n > 1).length; if (two > 2) bad.push(`${two} times of ${r.g.length} two strokes glow together`); check(!bad.length, bad.join(' · ')); return say; } },
  { name: 'try-a-song', finding: 'F288', does: 'On a first visit, press Try a song beside the folded Composer: it opens with While My Guitar Gently Weeps, 22 chords, a note on what to listen for, the verse in A minor and the bridge in A major, home A minor and the first chord chosen; nothing plays by itself. Space plays it: the note stays, the strokes light. Played from the last bar of the verse, home turns to A major as the bridge comes. Undo empties the Composer, where the line in it offers the song again. With a song of one\'s own there, the button is gone and the More menu has the song; Undo brings one\'s own back. In the Blues view it is not offered.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const [w, h] of [[1440, 900], [1280, 720]]) { const pg = await t.open('/', { viewport: { width: w, height: h } }), home = () => pg.textContent('.map-title').then(x => x.trim()), n = () => pg.locator('.cslot[role=option]').count(); await pg.waitForTimeout(700); const b = pg.locator('.btn.try'); say(await b.isVisible(), `${w}: no button on the first view`); await pg.screenshot({ path: `.ui-check/shots/try-first-${w}-${t.target}.png` });
        const over = await pg.evaluate(() => { const r = e => e.getBoundingClientRect(), a = r(document.querySelector('.btn.try')), c = r(document.querySelector('[data-dock=composer]')), d = r(document.querySelector('.dock-comp')); return [a.left - c.right, a.top - d.top, d.bottom - a.bottom].map(Math.round); }); say(over.every(x => x >= 0 && x < 14), `${w}: the button lies ${over}`);
        await b.click(); await pg.waitForTimeout(900); say(await n() === 22, `${await n()} chords`); say(/^A minor/.test(await home()), `home is ${await home()}`); say(await pg.$$eval('.ckey', e => [...new Set(e.map(x => x.textContent))].join()) === 'A minor,A major', 'the strip of keys'); say(/While My Guitar Gently Weeps/.test(await pg.textContent('.cfile')) && !/0 chords/.test(await pg.textContent('.cfile')), 'the note'); say(await b.isHidden() && !await pg.locator('.cslot.sounding').count(), 'it plays by itself, or the button stays'); await pg.screenshot({ path: `.ui-check/shots/try-open-${w}-${t.target}.png` });
        if (w === 1440) { await pg.keyboard.press('Space'); await pg.waitForTimeout(1500); say(await pg.locator('.cslot.sounding').count() > 0, 'Space does not play it'); await pg.keyboard.press('Space'); await pg.locator('.cslot[data-i="15"]').first().click(); await pg.waitForTimeout(200); await pg.keyboard.press('Space'); await pg.waitForTimeout(4200); say(/^A major/.test(await home()), `in the bridge home is ${await home()}`); await pg.screenshot({ path: `.ui-check/shots/try-bridge-${t.target}.png` }); await pg.keyboard.press('Space');
          await pg.click('.cbar [aria-label="Undo"]'); await pg.waitForTimeout(300); say(await n() === 0, 'Undo leaves it'); await pg.locator('.cempty button', { hasText: 'try a song' }).click(); await pg.waitForTimeout(600); say(await n() === 22, 'the line in the empty Composer does not bring it'); }
        await pg.close(); }
      const own = await t.open('/?row=C_F#0'), count = () => own.locator('.cslot[role=option]').count(); await own.waitForTimeout(600); await own.click('.cbar [aria-label^="More"]'); await own.locator('.cmenu button', { hasText: 'A song to try' }).click(); await own.waitForTimeout(700); say(await count() === 22, 'the More menu does not bring it'); await own.click('.cbar [aria-label="Undo"]'); say(await count() === 2, 'one’s own song does not come back');
      const bl = await t.open('/?view=blues#A'); await bl.waitForTimeout(500); say(await bl.locator('.btn.try').isHidden(), 'offered in the Blues view'); check(!bad.length, bad.join('; ')); } },
  { name: 'click-playing', finding: 'V2C18', does: 'Play C, Am, F, G, two bars of each, and click F on the timeline while C sounds: it plays on from F, and the map shows F. The right arrow goes on to G, still playing. Stop, choose Am to F with shift and a click, loop it and play: a click on F goes on from F and the passage stays chosen, round again to Am, never G; a click on G leaves the passage and plays on from G. A chord dragged while it plays stops it, as an edit does.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C.8_Am.8_F.8_G.8&bpm=150#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600); if (!await pg.locator('.cbar').isVisible()) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300);
      const slot = n => pg.locator('.cslot[role=option]', { has: pg.locator('b', { hasText: new RegExp(`^${n}$`) }) }).first(), playing = () => pg.locator('.cbar button[aria-label^="Pause"]').count(), now = () => pg.evaluate(() => document.querySelector('.cslot.now b, .cslot.sel b')?.textContent ?? ''), map = () => pg.evaluate(() => document.querySelector('svg.map').dataset.on ?? '');
      await choose(pg, slot('C')); await pg.click('.cbar button.play'); await pg.waitForTimeout(500); await slot('F').click(); await pg.waitForTimeout(500); say(await playing() === 1 && await now() === 'F', `clicked while it plays: ${await playing()}, ${await now()}`); say(/^F\b/.test(await map()), `the map has ${await map()}`);
      await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(400); say(await playing() === 1 && await now() === 'G', `the right arrow: ${await playing()}, ${await now()}`); await pg.click('.cbar [aria-label^="Stop"]'); await pg.waitForTimeout(200); say(!await playing(), 'Stop does not stop it');
      await choose(pg, slot('Am')); await slot('F').click({ modifiers: ['Shift'] }); await pg.click('.cbar [aria-label^="Loop"]'); await pg.click('.cbar button.play'); await pg.waitForTimeout(400); await slot('F').click(); await pg.waitForTimeout(400); say(await playing() === 1 && await now() === 'F' && await pg.locator('.cslot.among').count() >= 2, `in the passage: ${await now()}, ${await pg.locator('.cslot.among').count()} chosen`);
      const seen = new Set(); for (let k = 0; k < 24; k++) { seen.add(await now()); await pg.waitForTimeout(200); } say(seen.has('Am') && !seen.has('G') && !seen.has('C'), `round it came to ${[...seen].join(' ')}`);
      await slot('G').click(); await pg.waitForTimeout(400); say(await playing() === 1 && await now() === 'G' && !await pg.locator('.cslot.among').count(), `out of the passage: ${await playing()}, ${await now()}`);
      const a = await slot('C').boundingBox(), b = await slot('F').boundingBox(); await pg.mouse.move(a.x + 20, a.y + 10); await pg.mouse.down(); await pg.mouse.move(b.x + b.width - 5, b.y + 10, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(300); say(!await playing(), 'a chord dragged, and it plays on'); const row = await pg.$$eval('.cslot[role=option]:not(.held) b', e => e.map(x => x.textContent).join(' ')); say(/^Am C F G/.test(row), `dragged: ${row}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'panel-rests', finding: 'F289', does: 'Play C, Am, F and G from C: the map and the neck follow, the panel holds still on C, too quick to read otherwise. Paused on F, the panel shows F; stopped, C again, where it was started. The Composer folded while it plays: the panel shows the chord it was folded on.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }; for (const how of ['pause', 'stop', 'fold']) { const pg = await t.open('/?row=C_Am_F_G&bpm=120#0'), panel = () => pg.inputValue('#chord-in'), at = () => pg.evaluate(() => (document.querySelector('.cslot.sounding') ?? document.querySelector('.cslot[aria-selected=true]'))?.dataset.i); await pg.waitForTimeout(500); await pg.locator('.cslot[data-i="0"]').first().click(); await pg.click('.cbar button.play'); await pg.waitForFunction(() => document.querySelector('.cslot.sounding')?.dataset.i === '2', null, { timeout: 9000 }); await pg.waitForTimeout(300); say(await panel() === 'C', `playing, the panel has gone to ${await panel()}`);
        if (how === 'fold') await pg.click('[data-dock=composer]'); else await pg.click(how === 'pause' ? '.cbar button.play' : '.cbar [aria-label^="Stop"]'); await pg.waitForTimeout(400); const want = how === 'stop' ? 'C' : 'F'; say(await panel() === want, `${how}: the panel shows ${await panel()}, not ${want}`); if (how !== 'fold') say(await at() === (how === 'stop' ? '0' : '2'), `${how}: the chord chosen is ${await at()}`); await pg.close(); } check(!bad.length, bad.join('; ')); } },
  { name: 'tour', finding: 'F290, F353, F354, F355, F357, F361, F362, F370', does: 'On a first visit a small card says: three chords of a famous song, can you find the missing one? Try it: A minor is home, Am, G and F are in the Composer, and E glows, in a pool of light with soft edges; the rest of the app is dark. Another triangle clicked is named and heard, and goes in nowhere. Click E: it is heard, and the card asks for it to be added; press the add mark, which glows: it is in. Play, by its button or the Space bar: after one time round the card names the song, and asks why E, with a note outside the scale, leads home so smoothly. Click Em: it takes E\'s place as the song goes round; then one button makes it E7. Open the panel by its tab: E7, its first move home to Am; click it: the move is drawn on the map; press Transition: the fingers on the neck; open E7 and pick another shape: it is heard; its button puts it in the song, which is played again from the top, and the card asks whether the difference was heard. The last card, with nothing dark: a file, a song, the strum, what else fits, why it works. The card drags anywhere, over every pane, never out of the window, and its handle moves it with the arrow keys. At any step Show me draws a circle round what to press, whole in sight and clear of the card, and does nothing else. Gone to another move or another chord, the card says nothing of E7 any more and has a button back to it (F370). Back and Next go back to the steps done and on again as far as one has been, never further, and each stands as it did: the song, the sound, the panel, the move, the fingers. Done: the card is gone, the song stays, and it does not come back on the next visit; the help card starts it again, and one\'s own song is kept for Undo.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const [w, h, lv, watch] of [[1440, 900, 'intermediate', false], [1280, 720, 'beginner', true], [1680, 1000, 'advanced', false]]) { const pg = await t.open('/', { viewport: { width: w, height: h }, tour: true }), text = () => pg.textContent('.tour'), row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => x.dataset.i && x.querySelector('b')?.textContent).join(' ')), shot = n => pg.screenshot({ path: `.ui-check/shots/tour-${n}-${w}-${t.target}.png` }), wait = ms => pg.waitForTimeout(ms), S = (ok, m) => say(ok, `${w}: ${m}`);
        const until = (what, m) => pg.waitForFunction(x => document.querySelector('.tour').textContent.includes(x), what, { timeout: 9000 }).then(() => true, async () => { S(false, `${m}: the card says "${await text()}"`); return false; });
        // (what stands in the light, each at its middle)
        const lit = (...qs) => pg.evaluate(qs => { const d = document.querySelector('.tour-dim'), hs = [...d.querySelectorAll('mask g > *')]; return !d.classList.contains('on') ? 'none dark' : qs.map(q => { const e = document.querySelector(q); if (!e) return `no ${q}`; const r = e.getBoundingClientRect(), p = new DOMPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 120)); return hs.some(x => x.isPointInFill(p)) ? 'lit' : 'dark'; }).join(); }, qs);
        const press = async () => { const c = await pg.evaluate(() => { const p = document.querySelector('.tour-glow polygon'), v = p.points, m = p.getScreenCTM(), x = (v[0].x + v[1].x + v[2].x) / 3, y = (v[0].y + v[1].y + v[2].y) / 3; return [m.a * x + m.e, m.d * y + m.f]; }); S(await pg.evaluate(() => { const r = document.querySelector('.tour-glow polygon').getBoundingClientRect(), top = document.querySelector('.maptop').getBoundingClientRect().bottom, foot = document.querySelector('.dock').getBoundingClientRect().top, c = document.querySelector('.tour').getBoundingClientRect(); return r.top >= top - 2 && r.bottom <= foot + 2 && r.left >= c.right - 2; }), `what glows is partly out of sight at "${await text()}"`); S(await pg.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('g.tri'), c), 'something covers the triangle that glows'); await pg.mouse.click(...c); await wait(900); };
        // (Show me: a circle round what to press, in sight, clear of the card, and nothing done by it; the arrow does not go where one has not been)
        const shown = async (q, m) => { if (!watch) return; const was = await text(), songWas = await row(), open = await pg.locator('.chord-card:not([hidden])').count(); await pg.click('.tour-show'); await wait(900);
          const p = await pg.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getBoundingClientRect().width), c = document.querySelector('.tour-point .line'); if (!e || !c) return `${e ? '' : 'nothing to press, '}${c ? '' : 'no circle'}`; const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(), k = document.querySelector('.tour').getBoundingClientRect(), bad = []; if (a.left < b.left || a.right > b.right || a.top < b.top || a.bottom > b.bottom) bad.push(`it is round ${[b.left, b.top, b.right, b.bottom].map(Math.round)}, not ${[a.left, a.top, a.right, a.bottom].map(Math.round)}`); if (a.right > k.left && a.left < k.right && a.bottom > k.top && a.top < k.bottom) bad.push('the card lies over it'); if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) bad.push('it is cut off'); if (!c.getAnimations().some(x => x.effect.getTiming().iterations === Infinity)) bad.push('it does not go on flashing'); return bad.join(', '); }, q);
          S(!p, `Show me, ${m}: ${p}`); S(await text() === was && await row() === songWas && await pg.locator('.chord-card:not([hidden])').count() === open, `Show me, ${m}: it did it itself`); S(await pg.locator('.tour-turn.next[disabled]').count() === 1, `${m}: Next is there before it is done`); await pg.screenshot({ path: `.ui-check/shots/tour-show-${m.replace(/ /g, '-')}-${t.target}.png` }); };
        const go = async act => { await act(); await wait(500); S(await pg.locator('.tour-point rect').count() === 0, 'the circle stays after the press'); };
        await pg.waitForSelector('.tour:not([hidden])'); S(/the one that’s missing/.test(await text()), 'the offer'); await shot('0'); if (lv !== 'intermediate') { await pg.click(`.levels button:has-text("${lv[0].toUpperCase() + lv.slice(1)}"), [role=group] button:has-text("${lv[0].toUpperCase() + lv.slice(1)}")`); await wait(300); } await pg.click('.tour .tour-go'); await wait(1300);
        S(/^A minor/.test((await pg.textContent('.map-title')).trim()), 'A minor is not home'); S(await row() === 'Am G F', `to begin with: ${await row()}`); await until('Click E.', 'the first step'); S(await lit('.tour-glow polygon', '#chord-in', '.dock-neck') === 'lit,dark,dark', `finding E: ${await lit('.tour-glow polygon', '#chord-in', '.dock-neck')}`); await shot('1');
        await pg.evaluate(() => { const g = [...document.querySelectorAll('g.tri')].find(x => /^C(?![♯#m])/.test(x.querySelector('text')?.textContent ?? '') && x.querySelector('polygon').getBoundingClientRect().top > 190), r = g.querySelector('polygon').getBoundingClientRect(); g.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); await wait(1200); S(/That’s C\./.test(await text()) && /Click E/.test(await text()) && await row() === 'Am G F', `another one clicked: ${await text()}, ${await row()}`);
        await shown('.tour-glow polygon', 'the chord'); await press(); S((await text()).includes('Now add it') && await row() === 'Am G F', `E picked: ${await text()}, ${await row()}`); await shot('2'); await shown('svg.map .addb.tour-lit', 'the add mark'); await pg.click('svg.map .addb.tour-lit'); await wait(500); S(await row() === 'Am G F E', `added: ${await row()}`);
        await until('Space bar', 'play'); S(await lit('.cbar button.play', '.cslot', 'svg.map', '.dock-neck') === 'lit,lit,dark,dark', `play asked for: ${await lit('.cbar button.play', '.cslot', 'svg.map', '.dock-neck')}`); await shot('3'); await shown('.cbar button.play', 'play'); if (watch) await pg.keyboard.press('Space'); else await pg.click('.cbar button.play');
        await until('Hit the Road Jack', 'once round'); await wait(400); S(await pg.evaluate(() => !!document.querySelector('.cslot.sounding')), 'it stops when the card changes'); S(await lit('svg.map', '.cbar button.play', '.dock-neck') === 'lit,lit,dark', 'the song named, what is dark'); await shot('4');
        await shown('.tour-glow polygon', 'the other chord'); await go(press); S(await row() === 'Am G F Em', `without it: ${await row()}`); await until('fell to G', 'Em in its place'); S(await pg.evaluate(() => !!document.querySelector('.cslot.sounding')), 'Em is not heard'); await shot('5');
        await pg.click('.tour >> text=Make it E7'); await wait(500); S(await row() === 'Am G F E7', `back: ${await row()}`); await until('Chord/Note', 'the panel'); S((await lit('[data-tab=pick]')) === 'lit', 'its tab is dark'); await shot('6');
        await shown('.rightcol [data-tab=pick]', 'the tab'); await go(() => pg.click('[data-tab=pick]')); await until('Click Am', 'its moves'); S(!await pg.locator('.rightcol.folded').count() && /^E7/.test((await pg.textContent('aside.panel .pane:not([hidden])')).trim()), 'the panel does not show E7'); S(/^Am/.test((await pg.locator('.panel .mrow').first().textContent()).trim()), `its first move: ${await pg.locator('.panel .mrow').first().textContent()}`); await shot('7');
        await shown('.panel .mrow', 'the move'); await go(() => pg.locator('.panel .mrow').first().click()); await until('press Transition', 'the move'); S(await pg.locator('.line-card').count() === 1, 'the move is not drawn'); await shot('8');
        // (the user looks at another move, then at another chord: the card says nothing of E7 and Am then, and leads back; and back at it by themselves, it goes on)
        if (watch) { await pg.locator('.panel .mrow').nth(1).click(); await until('Looking around?', 'at another move'); S(!/Nothing jumps/.test(await text()), 'it speaks of a move that is not shown'); await shot('15'); await pg.locator('.panel .mrow').first().click(); await until('press Transition', 'the move again'); await type(pg, 'C'); await until('Looking around?', 'at another chord'); await pg.click('.tour >> text=Return to E7'); await until('press Transition', 'led back'); await wait(1200); S(await pg.locator('.line-card').count() === 1 && /^E7/.test((await pg.textContent('aside.panel .pane:not([hidden])')).trim()), 'led back, E7 and its move are not there'); }
        await shown('.dock-neck button.tour-lit', 'Transition'); await go(() => pg.locator('.dock-neck button', { hasText: /^Transition$/ }).click()); await until('beside its name', 'the fingers'); await shot('9');
        await shown('.dock-neck .pc-open[aria-label^="E7:"]', 'its arrow'); await go(() => pg.click('.dock-neck .pc-open[aria-label^="E7:"]')); await until('Pick another', 'the card of E7'); S(await pg.evaluate(() => { const a = document.querySelector('.chord-card').getBoundingClientRect(), b = document.querySelector('.tour').getBoundingClientRect(); return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top; }), 'the card of E7 and the demo’s lie over each other'); await shot('10');
        await shown('.chord-card .tour-lit', 'another shape'); await pg.locator('.chord-card button[title*="xx2130"]').click(); await until('no low E', 'the small shape'); await pg.locator('.chord-card button[title*="020100"]').click(); await until('Pick another and hear it', 'back at the first shape'); S(!/no low E/.test(await text()), 'of the shape with the low E it says that it has none'); await pg.click('.chord-card .tour-lit'); await until('How would the song sound', 'another shape'); await wait(500); S(!await pg.evaluate(() => !!document.querySelector('.cslot.sounding')), 'the song plays by itself'); const inSong = () => pg.locator('.cslot[role=option]').nth(3).getAttribute('title'), g0 = await inSong(); await shot('12');
        await shown('.dock-neck .swapin', 'the shape into the song'); await go(() => pg.click('.dock-neck .swapin')); await until('Play it again', 'the shape in the song'); S(await inSong() !== g0 && await row() === 'Am G F E7', `the song has ${await inSong()}, as before`); await shot('13');
        await shown('.cbar button.play', 'play again'); await pg.keyboard.press('Space'); await pg.waitForSelector('.cslot.sounding', { timeout: 5000 }).catch(() => {}); S(/Play it again/.test(await text()) && /^Am/.test(await pg.evaluate(() => document.querySelector('.cslot.sounding')?.textContent ?? '')), 'it does not begin at the top'); await until('Did you hear the difference', 'played again'); S(await pg.evaluate(() => !!document.querySelector('.cslot.sounding')), 'it stops when the question comes'); await shot('14');
        await pg.click('.tour >> text=What else is there?'); await until('Keep exploring', 'the last card'); await wait(400);
        S(await lit() === 'none dark', 'still dark at the end'); S(await pg.locator('.tour-on button').count() === 6, 'the ways on'); S(/stay on your computer/.test(await pg.textContent('.tour-local')), 'nothing on where files and songs stay (F385)');
        await pg.click('.tour-local button'); await pg.waitForTimeout(400); S(await pg.evaluate(() => { const c = document.querySelector('.ver-card')?.getBoundingClientRect(), p = document.querySelector('.ver-privacy')?.getBoundingClientRect(); return !!p && p.top >= c.top && p.bottom <= c.bottom + 1 && document.querySelector('.ver-privacy').contains(document.elementFromPoint(p.right - 30, p.top + p.height / 2)); }), 'its link does not show the privacy words'); await shot('11-privacy'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); S(await pg.isVisible('.tour-on'), 'Esc closes the Demo\'s card with the privacy card'); await shot('11'); S(await pg.evaluate(() => { const c = document.querySelector('.tour').getBoundingClientRect(); return [...document.querySelectorAll('.tour button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= c.left + 6 && r.right <= c.right - 6 && r.bottom <= c.bottom - 6; }); }), 'a button sticks out of the card');
        // (back to the start and forward again, by Back and Next alone: each step as it was)
        if (watch) { const state = () => pg.evaluate(() => [[...document.querySelectorAll('.cslot[role=option] b')].map(b => b.textContent).join(' '), !!document.querySelector('.cslot.sounding'), !document.querySelector('.rightcol.folded'), !!document.querySelector('.line-card'), [...document.querySelectorAll('.dock-neck button')].find(b => b.textContent.trim() === 'Transition')?.getAttribute('aria-pressed') === 'true', !!document.querySelector('.chord-card:not([hidden])')].map(x => (x === true ? 1 : x === false ? 0 : x)).join(' '));
          const want = ['Am G F 0 0 0 0 0', 'Am G F E 0 0 0 0 0', 'Am G F E 1 0 0 0 0', 'Am G F Em 1 0 0 0 0', 'Am G F E7 1 0 0 0 0', 'Am G F E7 0 1 0 0 0', 'Am G F E7 0 1 1 0 0', 'Am G F E7 0 1 1 1 0', 'Am G F E7 0 1 1 1 1', 'Am G F E7 0 1 1 1 1', 'Am G F E7 0 1 0 0 0', 'Am G F E7 1 1 0 0 0'];
          for (let k = 11; k >= 0; k--) { await pg.click('.tour-turn.back'); await wait(1100); S(await state() === want[k], `back to step ${k + 1}: ${await state()}, not ${want[k]}`); } S(await pg.locator('.tour-turn.back[disabled]').count() === 1, 'there is a way back from the first step');
          for (let k = 1; k <= 11; k++) { await pg.click('.tour-turn.next'); await wait(1100); S(await state() === want[k], `on to step ${k + 1}: ${await state()}, not ${want[k]}`); } await pg.click('.tour-turn.next'); await wait(400); S(/Keep exploring/.test(await text()), 'Next does not lead to the end'); }
        await pg.click('.tour-on >> text=Change the strum'); await wait(400); S(await pg.locator('.cg-count .cmenu').count() === 1, 'the strum menu does not open'); await pg.keyboard.press('Escape');
        { const at = () => pg.evaluate(() => { const r = document.querySelector('.tour').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }), drag = async (x, y) => { const r = await at(); await pg.mouse.move(r[0] + 20, r[1] + 30); await pg.mouse.down(); await pg.mouse.move(x, y, { steps: 6 }); await pg.mouse.up(); await wait(250); return at(); };
          const a = await drag(w / 2, h - 130); S(Math.abs(a[0] - (w / 2 - 20)) < 3 || a[3] >= h - 6, `dragged to ${a}`); S(await pg.evaluate(() => { const r = document.querySelector('.tour').getBoundingClientRect(); return [0.1, 0.5, 0.9].every(k => document.elementFromPoint(r.left + r.width * k, r.top + r.height * k)?.closest('.tour')); }), 'something lies over the card');
          const b = await drag(w + 300, h + 300); S(b[2] <= w && b[3] <= h, `out of the window: ${b}`); await pg.focus('.tour-grip'); await pg.keyboard.press('ArrowLeft'); await wait(150); S((await at())[0] === b[0] - 20, 'the arrow keys do not move it'); await drag(40, 120); }
        await pg.click('.tour-on >> text=What else fits'); await wait(500); S(/After F/.test(await pg.locator('.ctx-menu').last().textContent()), 'no list of what else fits'); await pg.keyboard.press('Escape');
        await pg.click('.tour >> text=Done'); await wait(200); S(await pg.locator('.tour').isHidden() && !await pg.locator('.tour-glow').count() && !await pg.locator('.tour-lit').count(), 'the demo stays'); S((await row()).startsWith('Am G F'), 'the song does not stay'); await pg.close(); }
      const again = await t.open('/?row=C_F#0'); await again.waitForTimeout(900); say(!await again.locator('.tour:not([hidden])').count(), 'offered over a link'); await again.click('.mapwrap .gd-head'); await again.locator('.gd-links button', { hasText: 'demo' }).click(); await again.waitForTimeout(900); say(/Click E/.test(await again.textContent('.tour')), 'the help card does not start it'); await again.click('.tour > button'); await again.click('.cbar [aria-label="Undo"]'); say(await again.locator('.cslot[role=option]').count() === 2, 'one’s own song is lost');
      check(!bad.length, bad.join('; ')); } },
  { name: 'late-parts', finding: 'V2W4, V2W6', expects: /Importing a module script failed|ERR_FAILED|dynamically imported module|Failed to load resource/, does: 'With the connection gone after the page has opened, choose Save as a file: one line says that part of the app did not load, with a button that loads the page again; the song is still there after it. With the guitar’s recording never arriving, Play is heard on the synth after three seconds.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_F#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(1200); await pg.route(/files[^/]*\.(js|ts)/, r => r.abort());
      await pg.click('.cg-view [aria-label^="More"]'); await pg.locator('.csaves button', { hasText: 'MIDI' }).click(); await pg.waitForTimeout(500); const n = await pg.locator('.late-part').count(); say(n === 1, `${n} lines say that a part did not load`);
      if (n) { await pg.screenshot({ path: `.ui-check/shots/late-part-${t.target}.png` }); await pg.unroute(/files[^/]*\.(js|ts)/); await pg.click('.late-part button'); await pg.waitForTimeout(1200); say(await pg.locator('.late-part').count() === 0 && await pg.locator('.cslot[role=option]').count() === 2, 'loaded again, the song is not there'); }
      const s = await t.open('/#0', { viewport: { width: 1440, height: 900 }, init: () => { window.__o = 0; const go = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function () { window.__o++; return go.apply(this, arguments); }; } }); await s.route('**/*.mp3', () => {}); await s.waitForTimeout(400);
      if (!await s.locator('.cempty').count()) await s.click('[data-dock=composer]'); await type(s, 'Am'); await s.waitForTimeout(300); await s.locator('.pc-puts .put').first().click(); await s.waitForTimeout(300); await s.click('.cbar button.play'); await s.waitForTimeout(1500); say(await s.evaluate(() => window.__o) === 0, 'it does not wait for the guitar at all'); await s.waitForTimeout(2600); say(await s.evaluate(() => window.__o) > 0, 'the guitar never comes, and nothing is heard');
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-push', finding: 'F269', does: 'In the Key view and in the Blues, four bars of C, Am, F and G. On F, choose Push: F comes in half a beat before its bar, Am gives up that half beat, G never moves, the name F stays at the barline and its arrow with it, and the address keeps it. Come in on the beat puts all back. Drag F by its left edge with ⌥ or Alt held: half a beat; without it: whole beats. Reload: the same song. Played, straight and as a shuffle, it goes from chord to chord to the end. In rows the name still stands at the barline.',
    async run(t) { const bad = [];
      await Promise.all([['key', '/?row=C_Am_F_G&bpm=240#0'], ['blues', '/?view=blues&row=C_Am_F_G&bpm=240#0']].map(async ([w, url]) => { const say = (ok, m) => { if (!ok) bad.push(`${w}: ${m}`); };
        const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600);
        const row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label').replace(/ beats?.*/, '')).join('; ')), box = n => pg.locator('.cslot b', { hasText: new RegExp(`^${n}$`) }).first().boundingBox(), kept = async () => new URL(await linkTo(pg)).searchParams.get('row');
        const f = pg.locator('.cslot', { has: pg.locator('b', { hasText: /^F$/ }) }).first(), was = await row(), x0 = (await box('F')).x, g0 = (await box('G')).x; await f.click(); await pg.waitForTimeout(150);
        await onChord(pg, 'Push'); say(await row() === 'C, 4; Am, 3½; F, 4½; G, 4', `pushed: ${await row()}`); say(await kept() === 'C_Am.3h_F.4h_G', `kept as ${await kept()}`);
        say(Math.abs((await box('F')).x - x0) < 6 && Math.abs((await box('G')).x - g0) < 2, 'the names moved'); const p = await pg.locator('.cslot.push').boundingBox(), m = await pg.locator('.cmore').boundingBox(), h = await f.boundingBox();
        say(p.width >= 6 && p.x + p.width <= h.x + 1, `the piece before the barline: ${JSON.stringify(p)}, the named one ${JSON.stringify(h)}`); say(m.x + m.width / 2 > h.x && m.x < h.x + h.width, 'the arrow is not on the piece with the name');
        await onChord(pg, 'Come in on the beat'); say(await row() === was, `back: ${await row()}`);
        const pull = async (beats, alt) => { const s = await pg.locator('.cslot[role=option]').nth(2).boundingBox(), one = (await box('G')).x - (await box('F')).x, x = s.x + 3, y = s.y + s.height / 2; if (alt) await pg.keyboard.down('Alt'); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + beats * one / 8, y, { steps: 3 }); await pg.mouse.move(x + beats * one / 4, y, { steps: 4 }); await pg.mouse.up(); if (alt) await pg.keyboard.up('Alt'); await pg.waitForTimeout(200); };
        await pull(-0.55, false); const whole = await row(); if (whole !== was) await pg.click('.cbar [aria-label^="Undo"]'); say(whole === was || whole === 'C, 4; Am, 3; F, 5; G, 4', `dragged by whole beats: ${whole}`);
        await pull(-0.5, true); say(await row() === 'C, 4; Am, 3½; F, 4½; G, 4', `dragged by halves: ${await row()}`); await pull(0.5, true); say(await row() === 'C, 4; Am, 3½; A rest, ½; F, 4; G, 4', `dragged later by half a beat: ${await row()}`); await pg.click('.cbar [aria-label^="Undo"]');
        await pg.reload(); await pg.waitForTimeout(700); say(await row() === 'C, 4; Am, 3½; F, 4½; G, 4', `reloaded: ${await row()}`);
        for (const sh of ['', '&feel=shuffle']) { if (sh) { await pg.goto((await linkTo(pg)).replace('#', `${sh}#`)); await pg.waitForTimeout(700); }
          await pg.evaluate(() => { window.__on = []; new MutationObserver(() => { const e = document.querySelector('.cslot.sounding[role=option], .cslot[role=option][aria-selected=true]'), n = e?.getAttribute('aria-label').replace(/,.*/, ''); if (n && window.__on.at(-1) !== n) window.__on.push(n); }).observe(document.querySelector('.composer') ?? document.body, { subtree: true, childList: true, attributes: true }); });
          await pg.locator('.cslot').first().click(); await pg.keyboard.press('Home'); await pg.keyboard.press('Space'); await pg.waitForTimeout(5200); const on = await pg.evaluate(() => window.__on.join(' ')); say(/C Am F G/.test(on), `played ${sh || 'straight'}: ${on}`); }
        await t.close?.(pg); }));
      check(!bad.length, bad.join('; ')); return 'half a beat early and back, by the menu and by the edge, kept, played straight and shuffled'; } },
  { name: 'late-styles', finding: 'F269', does: 'The page opened with a chord picked and four bars in the Composer, in the Key view and in the Blues, its styles coming most of a second after its code: the Composer has its tools in one row and its chords in sight beside the panel, as when nothing is late.',
    async run(t) { const bad = []; for (const [w, url] of [['key', '/?row=C_Am_F_G&chord=F#0'], ['blues', '/?view=blues&row=C_Am_F_G&chord=F#0']]) {
      const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(900);
      const see = () => pg.evaluate(() => { const c = document.querySelector('.cscroll').getBoundingClientRect(), p = document.querySelector('.rightcol').getBoundingClientRect(), e = document.querySelector('.cslot').getBoundingClientRect(); return { width: Math.round(c.width), clear: c.right <= p.left + 1, hit: !!document.elementFromPoint(e.left + e.width / 2, e.top + e.height / 2)?.closest('.cslot'), rows: new Set([...document.querySelectorAll('.cbar .cgrp')].map(x => Math.round(x.getBoundingClientRect().top))).size, map: document.querySelector('svg.map').getAttribute('viewBox') }; });
      const was = await see(); let held = 0; await pg.route('**/*.css', async r => { held++; await new Promise(k => setTimeout(k, 700)); await r.continue().catch(() => {}); });
      await pg.reload(); await pg.waitForSelector('.cslot'); await pg.waitForTimeout(1500); const now = await see();
      if (!held) bad.push(`${w}: no style sheet was held back`); if (!was.hit || was.rows !== 1 || !was.clear) bad.push(`${w}, at first: ${JSON.stringify(was)}`); if (JSON.stringify(now) !== JSON.stringify(was)) bad.push(`${w}: ${JSON.stringify(was)}, late ${JSON.stringify(now)}`); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-edges', finding: 'F214', does: 'Four bars of C, G, Am and F. Make C a beat longer and then a beat shorter: a rest of one beat stands before G. ⌫ on that rest takes it out: G starts on its barline again, and so does Delete the rest in its menu: the four bars are as they were. Undo, and drag G there by its left edge: the same. Drag it further left: C gives up the beat; to the right: a rest; Am and F never move. One undo takes a drag back. In rows it goes the same.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_G_Am_F#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600);
      const row = () => pg.$$eval('.cslot[role=option]', e => e.map(x => `${x.querySelector('b')?.textContent ?? 'r'}${x.getAttribute('aria-label').match(/(\d+) beat/)[1]}`).join(' ').replace(/(F4).*/, '$1')), tool = n => pg.click(`.cbar [aria-label^="${n}"]`);
      const pull = async (name, beats) => { const s = pg.locator('.cslot[role=option]', { hasText: name }).first(), h = await s.locator('.clen.a').boundingBox(), am = await pg.locator('.cslot[role=option]', { hasText: 'Am' }).first().boundingBox(), f = await pg.locator('.cslot[role=option]', { hasText: /^F$/ }).first().boundingBox(), one = rowed ? am.width / 4 : (f.x - am.x) / 4;
        const x = h.x + 3, y = h.y + h.height / 2; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + beats * one / 2, y, { steps: 4 }); await pg.mouse.move(x + beats * one, y, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(200); };
      let rowed = false; const round = async w => {
        await choose(pg, pg.locator('.cslot').first()); await onChord(pg, 'Longer'); say(await row() === 'C5 G3 Am4 F4', `${w}longer: ${await row()}`); await onChord(pg, 'Shorter'); say(await row() === 'C4 r1 G3 Am4 F4', `${w}shorter: ${await row()}`);
        await choose(pg, pg.locator('.cslot.rest')); await pg.keyboard.press('Backspace'); await pg.waitForTimeout(150); say(await row() === 'C4 G4 Am4 F4', `${w}⌫ on the rest: ${await row()}`); await tool('Undo'); await choose(pg, pg.locator('.cslot.rest')); await onChord(pg, 'Delete the rest'); say(await row() === 'C4 G4 Am4 F4', `${w}Delete on the rest: ${await row()}`); await tool('Undo');
        await pull('G', -1); say(await row() === 'C4 G4 Am4 F4', `${w}back to the barline: ${await row()}`); say(await pg.$eval('.cslot.sel b', e => e.textContent) === 'G', `${w}G is not the one chosen`); };
      await round(''); await pull('G', 2); say(await row() === 'C4 r2 G2 Am4 F4', `later: ${await row()}`); await tool('Undo'); say(await row() === 'C4 G4 Am4 F4', `undone: ${await row()}`);
      await pull('G', -1); say(await row() === 'C3 G5 Am4 F4', `earlier: ${await row()}`); await tool('Undo');
      await pg.goto(new URL(pg.url()).origin + `/?row=${Array(12).fill('C_G_Am_F').join('_')}#0`); await pg.waitForTimeout(700); await tool('In rows'); rowed = true; await pg.waitForTimeout(300); await round('in rows, ');
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-triad', finding: 'F211, F363', does: 'In C at Intermediate, type C and show its triads on the neck: the add button there is dim, says to press Full, and adds nothing. Add C from the map: it goes in with its usual shape, not the three strings on the neck. Press Full and add it from the neck. A link whose song has a shape on three strings opens as it was: no mark on it, it is struck like any other, and the strum menu has nothing about triads.',
    async run(t) { const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), bad = [], say = (ok, m) => { if (!ok) bad.push(m); }; await pg.click('button[data-level=intermediate]'); await type(pg, 'C');
      const songs = p => p.$$eval('.cslot[role=option]', e => e.map(b => `${b.textContent} ${b.dataset.grip}`).join('; '));
      if (!await pg.locator('.composer .cbar').isVisible().catch(() => false)) await pg.click('[data-dock=composer]'); await pg.locator('.ds-both button', { hasText: 'Triads' }).click(); const put = pg.locator('.pc-puts .put').first(); say(await put.getAttribute('aria-disabled') === 'true' && /press Full/.test(await put.getAttribute('title')), `the neck's add button: ${await put.getAttribute('title')}`); await put.click({ force: true }); await pg.waitForTimeout(200); say(await songs(pg) === '', `it added ${await songs(pg)}`);
      await pg.locator('svg.map .addb').first().click(); await pg.waitForTimeout(300); say(await songs(pg) === 'C x 3 2 0 1 0', `from the map: ${await songs(pg)}`);
      await pg.locator('.ds-both button', { hasText: 'Full' }).click(); await pg.waitForTimeout(150); await put.click(); await pg.waitForTimeout(300); say((await songs(pg)).split('; ').length === 2, `with Full: ${await songs(pg)}`);
      const q = await t.open('/?row=G_C%2FG.4.xx555x_Am&bpm=120#0', { viewport: { width: 1440, height: 900 } }); await q.waitForTimeout(400); say(/C\/G x x 5 5 5 x/.test(await songs(q)) && !/triad/i.test(await q.locator('.ctrack').innerText()), `from the link: ${await songs(q)}`);
      await q.click('.cstrum'); await q.locator('.cmenu > [role=menuitemradio]').first().waitFor({ timeout: 4000 }); say(!/triad/i.test(await q.locator('.cmenu').innerText()), 'the strum menu speaks of triads'); await q.keyboard.press('Escape'); await q.click('.cbar .play'); await q.waitForTimeout(700); say(await q.locator('.cslot.sounding').count() > 0, 'nothing sounds'); await q.click('.cbar .play');
      check(!bad.length, bad.join('; ')); } },
  { name: 'composer-strum', finding: 'F212', does: 'With G, C and Am in the Composer: the strum button beside the meter shows a bar of down, down-up, up-down-up, six strokes. Press it: five patterns, each drawn; choose the steady one: it is marked, the button shows eight strokes, the address keeps it, and the menu stays to try another. Play: the strokes light up in turn. In 3/4 each pattern has its three beats. Opened again from the link, the same strum. In a small window the button is an icon, and the tools keep one row.',
    async run(t) { const pg = await t.open('/?row=G_C_Am&bpm=120#0', { viewport: { width: 1440, height: 900 } }), bad = [], say = (ok, m) => { if (!ok) bad.push(m); }; await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      const face = () => pg.locator('.cstrum .face .ss').count(), item = n => pg.locator('.cmenu [role=menuitemradio]', { hasText: n }); say(await face() === 6, `at first ${await face()} strokes`); say((await pg.locator('.cstrum').getAttribute('aria-label')).includes('Down, down-up, up-down-up'), 'the button does not say its strum');
      await pg.click('.cstrum'); await pg.locator('.cmenu > [role=menuitemradio]').first().waitFor({ timeout: 4000 }); say(await pg.locator('.cmenu > [role=menuitemradio]').count() === 5, 'not five patterns'); const fits = await pg.locator('.cmenu').evaluate(e => { const r = e.getBoundingClientRect(), b = [...e.querySelectorAll('button')].every(x => x.scrollWidth <= x.clientWidth + 1), m = document.elementFromPoint(r.left + 20, r.bottom - 12); return b && r.bottom < innerHeight && r.right < innerWidth && e.contains(m); }); say(fits, 'the menu is cut off');
      await item('steady').click(); say(await item('steady').getAttribute('aria-checked') === 'true', 'the pattern chosen is not marked'); say(await face() === 8, 'the button does not follow'); say((await linkTo(pg)).includes('strum=eighths'), 'not in the address');
      const link = await linkTo(pg);
      await pg.keyboard.press('Escape'); say(await pg.locator('.cmenu').count() === 0, 'Escape does not close it'); await pg.locator('.cbar .play').click(); const seen = new Set(); for (let i = 0; i < 40; i++) { const k = await pg.locator('.cstrum .ss.on').first().getAttribute('data-k', { timeout: 400 }).catch(() => null); if (k) seen.add(k); await pg.waitForTimeout(60); } say(seen.size >= 6, `strokes lit: ${[...seen]}`); await pg.locator('.cbar .play').click();
      await pg.locator('.cmeter').selectOption('3'); say(await face() === 6, `in 3/4 ${await face()} strokes`);
      const two = await t.open(link.replace(/^https?:\/\/[^/]+/, ''), { viewport: { width: 1280, height: 800 } }); await two.waitForTimeout(400); say((await two.locator('.cstrum').getAttribute('aria-label')).includes('steady'), 'the link lost the strum');
      const row = await two.$$eval('.cbar .cgrp', e => new Set(e.map(x => Math.round(x.getBoundingClientRect().top))).size); say(row === 1, `the tools stand in ${row} rows`);
      await type(two, 'G'); for (const w of [1280, 1366, 1440, 1600]) { await two.setViewportSize({ width: w, height: 850 }); await two.waitForTimeout(350); const beside = await two.$$eval('.cbar .cgrp', e => new Set(e.map(x => Math.round(x.getBoundingClientRect().top))).size); say(beside === 1, `at ${w}, beside the panel, the tools stand in ${beside} rows`); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'whats-new', finding: 'F140', does: 'First visit: no card, the version stands beside the name, and says that it is a beta. Someone who used 0.1 here comes back: the card says what is new in a few short lines what does not work yet (F380: every issue in sight without scrolling, on a small laptop too) what comes next (F330), where it runs and the one thing it sends (F381), whole in the window, and only once; Esc, its ✕ and a click outside close it; opened by a link that shows a chord, it waits for the next visit. The version opens it again, earlier versions a click away. The header keeps its height.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, card = pg => pg.locator('.ver-card'), used = () => { if (!localStorage.getItem('tonnetz-test')) { localStorage.setItem('tonnetz-test', '1'); localStorage.setItem('harmonica-settings-v2', '{"level":"beginner"}'); } };
      const a = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await a.waitForTimeout(300); say(await card(a).count() === 0, 'a first visit gets the card'); say(await a.evaluate(() => { const m = [...document.querySelectorAll('.strip-host .mode-line .mode-chip')], h = document.querySelector('.hd-tools').getBoundingClientRect(); return m.length > 6 && m.every(x => { const r = x.getBoundingClientRect(), e = document.elementFromPoint(r.right - 4, r.top + 8); return r.right <= h.left && x.contains(e); }); }), 'the modes are cut off in the header'); say((await a.textContent('.ver')) === 'v0.2 (beta)', 'no version by the name, or not said to be a beta');
      await a.click('.ver'); await a.waitForTimeout(300); say(await card(a).count() === 1, 'the version does not open it'); say(/^Coming next/.test(await a.textContent('.ver-next')), 'nothing on what comes next'); say(/no server.*anonymous usage count/.test(await a.textContent('.ver-privacy')), 'nothing on where it runs and what it sends (F381)'); await a.screenshot({ path: `.ui-check/shots/whats-new-${t.target}.png` }); await a.click('.ver-card .linklike'); say(await a.locator('.ver-card h3').count() > 1, 'no earlier versions'); await a.locator('.ver-card .x-close').click(); say(await card(a).count() === 0, 'its ✕ does not close it');
      for (const [w, h] of [[1440, 900], [1280, 800], [1366, 650]]) { const b = await t.open('/#0', { viewport: { width: w, height: h }, init: used, news: true }); await b.waitForTimeout(400); say(await card(b).count() === 1, `at ${w}: someone coming back is not told`);
        const r = await card(b).evaluate(e => { const q = e.getBoundingClientRect(), top = [[q.left + 9, q.top + 9], [q.right - 9, q.bottom - 9], [q.right - 9, q.top + 9]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))); return { q: [q.left, q.top, q.right, q.bottom].map(Math.round), top }; }); say(r.q[0] >= 0 && r.q[1] >= 0 && r.q[2] <= w && r.q[3] <= h && r.top, `at ${w} the card is cut off or covered: ${JSON.stringify(r)}`);
        const low = await b.evaluate(() => { const end = document.querySelector('.ver-card').getBoundingClientRect().bottom; return [...document.querySelectorAll('.ver-issues li')].map(e => end - e.getBoundingClientRect().bottom); }); say(low.length > 0 && low.every(d => d >= 0), `at ${w}×${h} the known issues are not all in sight: ${low.map(Math.round)}`);
        if (w === 1440) await b.mouse.click(1000, 400); else await b.keyboard.press('Escape'); say(await card(b).count() === 0, `at ${w} it does not close`); await b.reload(); await b.waitForTimeout(300); say(await card(b).count() === 0, 'told twice'); }
      const c = await t.open('/?chord=G#0', { viewport: { width: 1440, height: 900 }, init: used, news: true }); await c.waitForTimeout(300); say(await card(c).count() === 0, 'in the way of a link'); await c.goto(c.url().replace(/\?[^#]*/, '')); await c.waitForTimeout(400); say(await card(c).count() === 1, 'not told on the visit after the link');
      check(!bad.length, bad.join('; ')); } },
  { name: 'nothing-by-itself', finding: 'F138', does: 'What the user chose stays as it is. In G Mixolydian, to Blues and back: G Mixolydian again. A press on the view already open changes nothing. Am with D7 in "To": Circle of 5ths on and off, both still there. A C major address opened where Blues was last on show: the Key view in C; an address copied in Blues opens Blues.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } }, pg = await t.open('/#0-mixolydian', vp), title = p => p.locator('.map-title, .mtitle').first().textContent();
      await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400); const was = pg.url().split('#')[1]; await pg.click('[data-m=blues]'); await pg.waitForTimeout(400); say(pg.url().includes('view=blues'), 'the address does not say Blues'); const blues = pg.url(); await pg.click('[data-m=key]'); await pg.waitForTimeout(400); say(pg.url().split('#')[1] === was, `back from Blues: ${pg.url().split('#')[1]}, was ${was}`); say(!pg.url().includes('view='), 'the address still says Blues');
      const k = await t.open('/?chord=Am&to=D7#0', vp), two = async () => [await k.inputValue('#chord-in'), await k.inputValue('#chord-to')].join(); await k.click('button[data-level=intermediate]'); await k.waitForTimeout(500); say(await two() === 'Am,D7', `at first ${await two()}`);
      await k.click('[data-m=key]'); say(await two() === 'Am,D7', 'a press on the open view took the chords away');
      for (const on of ['on', 'off']) { await k.click('[data-circle]'); await k.waitForFunction(() => document.querySelector('#chord-in').value === 'Am', null, { timeout: 12000 }).catch(() => {}); say(await two() === 'Am,D7', `the circle ${on}: ${await two()}`); await k.waitForTimeout(300); }
      const last = () => localStorage.setItem('harmonica-settings-v2', '{"mode":"blues","bluesRoot":9}'), m = await t.open('/#0', { ...vp, init: last }); await m.waitForTimeout(300); say(await m.locator('[data-m=key][aria-selected=true]').count() === 1 && m.url().endsWith('#0'), `a C major address opened ${m.url()}`); const b = await t.open(blues.replace(/^https?:\/\/[^/]+/, ''), vp); await b.waitForTimeout(300); say(await b.locator('[data-m=blues][aria-selected=true]').count() === 1, 'a Blues address did not open Blues');
      check(!bad.length, bad.join('; ')); } },
  { name: 'added-as-drawn', finding: 'F138', does: 'C in another shape on the neck, added from the map: the Composer has that shape. With All boxes on, the neck’s own add button is dim and says why.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } };
      const c = await t.open('/?chord=C#0', vp); await c.click('button[data-level=intermediate]'); await foldPanel(c); await c.waitForTimeout(400); const first = await c.locator('.pc[data-grip]').first().getAttribute('data-grip'); await c.locator('.boxlab').nth(1).click(); await c.waitForTimeout(300);
      const drawn = await c.locator('.pc[data-grip]').first().getAttribute('data-grip'); await c.locator('svg.map .addb.sel').click(); await c.waitForTimeout(300); const slot = new URL(await linkTo(c)).searchParams.get('row') ?? await c.evaluate(() => JSON.parse(localStorage.getItem('tonnetz-row')).row); say(drawn !== first, `the other box shows the same shape, ${drawn}`); say(!!drawn && slot.includes(drawn), `drawn ${drawn}, added ${slot}`);
      await c.locator('.boxlab.all').click(); await c.waitForTimeout(300); say(await c.locator('.pc-puts .put.off').count() > 0 && !await c.locator('.pc-puts .put:not(.off)').count(), 'with all boxes on the add button is not dim');
      check(!bad.length, bad.join('; ')); } },
  { name: 'own-comes-back', finding: 'F138', does: 'A 4/4 song of one’s own, a 3/4 link opened and worked on, then one’s own opened from Your songs: every bar as it was, in 4/4.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } };
      const own = () => { if (!localStorage.getItem('tonnetz-test')) { localStorage.setItem('tonnetz-test', '1'); localStorage.setItem('tonnetz-row', '{"row":"Dm7_G7_Cmaj7","meter":4,"bpm":92}'); } }, l = await t.open('/?row=G_C&meter=3#0', { ...vp, init: own }); await l.waitForTimeout(300); await onChord(l, 'Longer by a beat'); await l.keyboard.press('Escape'); await openSong(l, 'Dm7 G7 Cmaj7');
      say(await l.inputValue('.cmeter') === '4', 'the meter did not come back'); const lens = await l.$$eval('.cslot[role=option]', e => e.map(x => x.getAttribute('aria-label'))); say(lens.length === 3 && lens.every(x => x.includes('4 beats')), `your own came back as ${lens.join('; ')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'blues-boxes', finding: 'F213', does: 'In the blues in A the Chord and To boxes stand in its bar. Type D7: the D7 of the map is picked, as by a click, and the Blues tab is its panel; type E9: it is drawn, and told as E7 with a note on top. Write D7 in To: the panel has three parts, E9 → D7 in the middle, no card on the map. Turn it round. Build: a click on A, C♯, E and G on the map makes A7, one of the three. On the guitar a chord can be built too. Back and Forward go through the chords, and leave those of the Key view alone; the address opens the same two chords. Esc lets the chord go.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } }, pg = await t.open('/?view=blues#9m', vp), wait = () => pg.waitForTimeout(450), box = () => pg.inputValue('#chord-in'), addr = q => pg.evaluate(q => new URL(location.href).searchParams.get(q), q), tab = () => pg.$eval('.rc-tab[aria-selected=true]', e => e.dataset.tab), text = () => pg.textContent('aside.panel');
      await pg.click('button[data-level=intermediate]'); await wait(); const type = async (id, s) => { await pg.fill(id, s); await wait(); };
      await type('#chord-in', 'D7'); say(await addr('chord') === 'D7' && await tab() === 'home' && await pg.locator('svg.map .pick circle').count() > 3, `D7 typed: ${await addr('chord')}, the tab ${await tab()}`);
      await type('#chord-in', 'E9'); say(await tab() === 'pick' && /E7, the V7, with one more note on top/.test(await text()), `E9: ${(await text()).slice(0, 80)}`);
      await type('#chord-to', 'D7'); say(await pg.getAttribute('[data-part=way]', 'aria-selected') === 'true' && /V9 → IV7/.test(await text()) && !await pg.locator('.line-card').count(), `E9 to D7: ${(await text()).slice(0, 120)}`);
      await pg.click('.ricon.swap'); await wait(); say(await box() === 'D7' && await pg.inputValue('#chord-to') === 'E9', `turned round: ${await box()} to ${await pg.inputValue('#chord-to')}`);
      const link = await t.open((await linkTo(pg)).replace(/^https?:\/\/[^/]+/, ''), vp); await link.waitForTimeout(700); say(await link.inputValue('#chord-in') === 'D7' && await link.inputValue('#chord-to') === 'E9', 'the link does not open the two chords');
      await pg.click('.cclear'); await wait(); await pg.click('.mapnav button:first-child'); await wait(); say(await box() === 'E9', `Back: ${await box()}`); await pg.click('.mapnav button:last-child'); await wait(); say(await box() === 'D7', `Forward: ${await box()}`);
      await type('#chord-in', ''); say(!await addr('chord'), 'emptied, a chord is still picked'); await pg.locator('.build').first().click();
      const note = async f => { const p = await pg.evaluate(f => [...document.querySelectorAll('svg.map g.note')].filter(n => new RegExp(`^${f} ?\\(`).test(n.textContent.replace('★', '').trim())).map(n => { const b = n.querySelector('circle').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }).find(p => document.elementFromPoint(...p)?.closest('g.note')), f); if (!p) { bad.push(`no note ${f} in sight`); return; } await pg.mouse.click(...p); await pg.waitForTimeout(650); };
      for (const n of ['A', 'C♯', 'E', 'G']) await note(n); say(await box() === 'A7' && await addr('chord') === 'A7', `built: ${await box()}`); await pg.locator('.build').first().click();
      await pg.click('[data-m=key]'); await wait(); say(await pg.isDisabled('.mapnav button:first-child') && await box() === '', 'the Key view goes back into the blues'); await pg.click('[data-m=blues]'); await wait(); say(!await pg.isDisabled('.mapnav button:first-child'), 'the blues has lost its trail');
      await type('#chord-in', 'A7'); await pg.keyboard.press('Escape'); await wait(); await pg.keyboard.press('Escape'); await wait(); say(!await addr('chord'), 'Esc does not let the chord go');
      check(!bad.length, bad.join('; ')); } },
  { name: 'blues-forms', finding: 'F213', does: 'Blues in A at Intermediate: the 12-bar form has a play button, whose bars light as they sound, and an add button: twelve bars in the Composer, A7 to E7. Under it, with nothing picked, the quick change, the minor and the jazz blues, each with its chart; the jazz blues added has 14 chords in 12 bars. At Beginner the quick change alone. A move of D7 has an add button: its two chords go in, in order. In the Strum menu, Shuffle: the button says so and the address keeps it. An address copied with D7 picked opens on D7, and one with a note on the note.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, vp = { viewport: { width: 1440, height: 900 } }, pg = await t.open('/?view=blues#9m', vp), row = () => pg.$$eval('.cslot[role=option] b', e => e.map(x => x.textContent).join(' ')); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      if (!await pg.locator('.bars').isVisible()) await pg.locator('aside [role=tab]', { hasText: 'Blues' }).click();
      say(await pg.$$eval('.bform', e => e.map(x => x.dataset.form).join()) === 'quick,minor,jazz', 'the other forms are not there'); const cut = await pg.$$eval('.fchart span', e => e.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent)); say(!cut.length, `the chart is cut: ${cut}`);
      await pg.locator('.ftools .playb').click(); await pg.waitForTimeout(500); say(await pg.locator('.bars .sounding').count() === 1, 'no bar lights'); await pg.locator('.ftools .playb').click();
      await pg.locator('.ftools .takeb').click(); await pg.waitForTimeout(300); await pg.click('[data-dock=composer]').catch(() => {}); await pg.waitForTimeout(300); say(await row() === 'A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7', `added: ${await row()}`);
      await pg.locator('.cbar [aria-label^="More"]').click(); await pg.locator('.cmenu button', { hasText: 'Take everything out' }).click(); await pg.locator('[data-form=jazz] .takeb').click(); await pg.waitForTimeout(300); const lens = await pg.$$eval('.cslot[role=option]', e => e.map(x => Number(/(\d+) beat/.exec(x.getAttribute('aria-label'))[1]))); say(lens.length === 14 && lens.reduce((a, b) => a + b, 0) === 48, `the jazz blues: ${lens}`);
      await pg.click('.cstrum'); await pg.locator('.cmenu [role=menuitemradio]', { hasText: 'Shuffle' }).click(); say((await pg.getAttribute('.cstrum', 'aria-label')).endsWith('shuffle') && (await linkTo(pg)).includes('feel=shuffle'), 'the shuffle is not kept'); await pg.keyboard.press('Escape');
      await pg.locator('.cbar [aria-label^="More"]').click(); await pg.locator('.cmenu button', { hasText: 'Take everything out' }).click(); await pg.locator('.bars button').nth(4).click(); await pg.waitForTimeout(300); say(new URL(pg.url()).searchParams.get('chord') === 'D7', 'the chord is not in the address'); const link = (await linkTo(pg)).replace(/^https?:\/\/[^/]+/, '');
      const first = pg.locator('.moves .mline').first(), what = await first.locator('.ihead b').textContent(); await first.locator('.takeb').click(); await pg.waitForTimeout(300); say(await row() === what.replace(' → ', ' '), `${what} added as ${await row()}`);
      const two = await t.open(link, vp); await two.waitForTimeout(400); say(await two.locator('.gtitle', { hasText: 'D7' }).count() === 1, 'the link does not open on D7'); const n = await t.open('/?view=blues&note=C#9m', vp); await n.waitForTimeout(400); say(new URL(n.url()).searchParams.get('note') === 'C', `a note: ${n.url()}`);
      await two.click('button[data-level=beginner]'); await two.goto(two.url().split('?')[0] + '?view=blues#9m'); await two.waitForTimeout(400); say(await two.$$eval('.bform', e => e.map(x => x.dataset.form).join()) === 'quick', 'Beginner has more than the quick change');
      check(!bad.length, bad.join('; ')); } },
  { name: 'space-plays', finding: 'F187', does: 'With C, Am and F in the Composer, click a chord on the map and press Space: it plays; Space again: it pauses. Click a button (Fingers) and press Space: it plays, and the button is not pressed again. In the Chord box Space types. Reach a button with Tab: Space presses it and nothing plays. Fold the Composer, press Space: it opens and plays. With nothing in it Space does nothing. To the end: the marker stands after the last chord, and the next chord added goes there. The same Space in the Blues view.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=G&row=C_Am_F&bpm=60#0', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(500);
      const on = () => pg.locator('.cbar [aria-label="Pause"]').count(), space = async () => { await pg.keyboard.press('Space'); await pg.waitForTimeout(300); }, tri = () => pg.locator('.ds-both button', { hasText: 'Fingers' }).getAttribute('aria-pressed');
      await pg.locator('svg.map .tri').nth(40).click({ force: true }); await space(); say(await on() === 1, 'after a click on the map Space does not play'); await space(); say(await on() === 0, 'Space does not pause');
      await pg.locator('.ds-both button', { hasText: 'Fingers' }).click(); await space(); say(await on() === 1 && await tri() === 'true', `after a click on a button: playing ${await on()}, Fingers ${await tri()}`); await space();
      await pg.click('#chord-in'); await pg.keyboard.press('End'); const was = await pg.inputValue('#chord-in'); await space(); say(await on() === 0 && await pg.inputValue('#chord-in') === was + ' ', 'in the Chord box Space does not type');
      await pg.locator('button[data-level=advanced]').focus(); await pg.keyboard.press('Shift+Tab'); await pg.keyboard.press('Tab'); const to = await pg.evaluate(() => document.activeElement?.closest('button, a, [role=button]')?.tagName ?? ''); if (to) { await space(); say(await on() === 0, 'on a button reached with Tab Space plays'); }
      await pg.mouse.click(5, 5); await pg.click('[data-dock=composer]'); await pg.waitForTimeout(300); await space(); say(await on() === 1 && await pg.locator('.composer:visible').count() === 1, 'folded, it does not open and play'); await space();
      await pg.click('.cbar [aria-label="To the end"]'); await pg.waitForTimeout(200); const end = await pg.evaluate(() => { const h = document.querySelector('.chead').getBoundingClientRect(), z = [...document.querySelectorAll('.cslot')].pop().getBoundingClientRect(); return Math.round(h.left + h.width / 2 - z.right); }); say(Math.abs(end) < 8, `the marker is ${end}px from the end`);
      await pg.locator('.pc-puts .put').first().click(); await pg.waitForTimeout(300); const row = await pg.$$eval('.cslot b', e => e.map(x => x.textContent)); say(row.length === 4 && row.slice(0, 3).join() === 'C,Am,F', `added at the end: ${row.join()}`);
      await pg.click('button[data-m=blues]'); await pg.waitForTimeout(500); await space(); say(await on() === 1, 'not in the Blues'); await space();
      const e = await t.open('/#0'); await e.waitForTimeout(400); await e.keyboard.press('Space'); await e.waitForTimeout(300); say(!await e.locator('.composer:visible').count(), 'with nothing to play Space opens the Composer'); check(!bad.length, some(bad, 9)); } },
  { name: 'composer-play', finding: 'F122, F125', does: 'Open C and Am, two beats each, at 240 beats a minute. Space plays: the cursor runs, the chord sounding is lit in the Composer and drawn on the map. Space pauses where it is and Stop goes back to the start. Loop: it goes round. Without it, it ends by itself. A 3 in the meter makes bars of three. The Blues view has the same Composer.',
    async run(t) { const bad = [], pg = await t.open('/?row=C.2_Am.2&bpm=240#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const cur = () => pg.$eval('.chead', e => parseFloat(e.style.left)), on = () => pg.$$eval('.cslot.sounding b', e => e.map(x => x.textContent).join()), playing = () => pg.locator('.cbar [aria-label="Pause"]').count();
      await pg.locator('.cslot').first().click(); const c0 = await cur(); await pg.keyboard.press('Space'); await pg.waitForFunction(() => document.querySelector('.cslot.sounding b')?.textContent === 'Am', null, { timeout: 3000 }).catch(() => bad.push('Am is never lit')); say(await cur() > c0 && await pg.locator('svg.map g.sel, svg.map g.chord').count() > 0, 'the cursor or the map stands still');
      if (await playing()) await pg.keyboard.press('Space'); say(!await playing() && !await on(), 'Space does not pause'); if (await pg.isEnabled('.cbar [aria-label="Stop, and back to where it started"]')) await pg.click('.cbar [aria-label="Stop, and back to where it started"]'); say(await cur() === c0, 'Stop does not go back');
      await pg.click('.cbar [aria-label^="Loop"]'); await pg.keyboard.press('Space'); await pg.waitForTimeout(1800); say(await playing() === 1, 'the loop ends'); await pg.click('.cbar [aria-label^="Loop"]'); await pg.waitForTimeout(1600); say(!await playing() && await cur() === c0, 'it does not end by itself');
      await pg.selectOption('.cmeter', '3'); say(await pg.locator('.cline').count() === 3, `${await pg.locator('.cline').count()} barlines for four beats in three`);
      await pg.click('button[data-m=blues]'); await pg.waitForTimeout(500); await pg.locator('.cslot', { hasText: 'Am' }).first().click(); await pg.waitForTimeout(300); say(await pg.locator('.cslot').count() >= 2, 'the Blues view has no Composer');
      check(!bad.length, bad.join('; ')); } },
  { name: 'neck-to-composer', finding: 'F125, F136, F144', does: 'In C pick F and turn the neck to its second box: press + over the neck, and the Composer holds F in exactly that shape. Pick it there again later: the neck shows that shape. Choose A for its bass on the neck and press the swap: the chord in the Composer is F/A, its bass line starts on A.',
    async run(t) { const bad = [], pg = await t.open('/?chord=F#0'), say = (ok, m) => { if (!ok) bad.push(m); }; await pg.waitForTimeout(500);
      const dots = () => pg.$$eval('svg.fd.neck .sc-note:not(.again) title', e => e.map(x => x.textContent.match(/string (\d), fret (\d+)/).slice(1).join(':')).sort().join(' ')), small = () => pg.getAttribute('.cslot', 'title');
      await pg.locator('svg.fd.neck .boxlab').nth(1).click(); await pg.waitForTimeout(400); const d = await dots(); await pg.click('.pc-puts .takeb.put'); await pg.click('[data-dock=composer]');
      const w = (await small()).match(/played ([\dx-]+)/)[1], g = w.includes('-') ? w.split('-') : [...w], same = g.flatMap((f, i) => f === 'x' ? [] : [`${6 - i}:${f}`]).sort().join(' '); say(same === d, `the neck has ${d}, the Composer ${same}`);
      await type(pg, 'C'); await pg.waitForTimeout(300); await pg.locator('.cslot').first().click(); await pg.waitForTimeout(400); say(await dots() === d, `picked again, the neck has ${await dots()}`);
      await cardOn(pg); await pg.selectOption('.dbass select', { label: 'A' }); await pg.waitForTimeout(500); await pg.click('.pc-puts .takeb.swapin'); await pg.waitForTimeout(200); say(await pg.textContent('.cslot b') === 'F/A' && await pg.textContent('.cbassn') === 'A', `swapped: ${await pg.textContent('.cslot b')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'mode-home', finding: 'F100', does: 'With F picked in C major and its move to G shown, press Mixolydian under Modes: the title reads G Mixolydian, the notes of C major; the star is on G, F is ♭7 on the map and on the neck, the panel says ♭VII in G Mixolydian, the map has not moved, F and its move are still shown. Press the C button: C major again, F still picked. Press Aeolian: it is A minor. Home has a solid red frame, F\'s Lydian a broken one, and so has Locrian when pressed, home\'s staying; no mode loses its color. At Beginner the mode waits, and it is back at Intermediate; the address brings it back in a new window.',
    async run(t) { const bad = [], pg = await t.open('/?chord=F#0'); await pg.waitForTimeout(500);
      const chip = n => pg.locator('header .mode-chip', { hasText: n }).first(), say = (ok, m) => { if (!ok) bad.push(m); };
      const s = (p = pg) => p.evaluate(() => ({ title: document.querySelector('.map-title').textContent, panel: document.querySelector('.panel').textContent, half: document.querySelector('.panel .phalf')?.textContent ?? '', vb: document.querySelector('svg.map').getAttribute('viewBox'), map: document.querySelector('svg.map').textContent, arrows: [...document.querySelectorAll('svg.map g.trans path')].filter(p => p.getAttribute('marker-end')).length }));
      await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(700); const a = await s();
      await chip('Mixolydian').click(); await pg.waitForTimeout(700); const b = await s();
      say(/^G Mixolydian/.test(b.title) && /the notes of C major/.test(b.title), `the title reads "${b.title}"`);
      say(/^♭VII in G Mixolydian/.test(b.half), `the panel says "${b.half}"`); say(b.vb.split(' ').every((x, i) => Math.abs(x - a.vb.split(' ')[i]) < 0.02), `the map moved: ${a.vb} → ${b.vb}`); say(a.arrows > 0 && b.arrows === a.arrows, 'the move is gone');
      say(/F\s*\(♭7\)/.test(b.map), 'F is not ♭7 on the map');
      await pg.click('header button[data-r="0"][data-k=""]'); await pg.waitForTimeout(500); const c = await s(); say(c.title === 'C major' && /^F/.test(c.panel), `the C button gives "${c.title}", ${c.panel.slice(0, 5)}`);
      await chip('Aeolian').click(); await pg.waitForTimeout(400); say((await s()).title === 'A minor', `Aeolian gives "${(await s()).title}"`);
      { const f = () => pg.$$eval('.mode-line .mode-chip', e => e.map(b => { const c = getComputedStyle(b), a = getComputedStyle(b, '::after'); return `${b.querySelector('b').textContent}${/rgb\(197, 48, 48\)/.test(c.boxShadow) ? ' solid' : ''}${a.content !== 'none' && a.borderTopStyle === 'dashed' ? ' broken' : ''}`; }).filter(x => / /.test(x)).sort().join(', ')), kinds = () => pg.$$eval('.mode-line .mode-chip', e => new Set(e.map(b => getComputedStyle(b).backgroundColor)).size);
        await pg.mouse.move(5, 5); say(await f() === 'A solid, F broken', `frames: ${await f()}`); await chip('Locrian').click(); await pg.waitForTimeout(400); await pg.mouse.move(5, 5); say(await f() === 'A solid, B broken, F broken' && await kinds() === 3, `with Locrian: ${await f()}, ${await kinds()} colors`); await chip('Aeolian').click(); await pg.waitForTimeout(400); }
      const q = await t.open('/?chord=F#0-mixolydian'); await q.waitForTimeout(500); say(/^G Mixolydian/.test((await s(q)).title), 'the address does not bring the mode back');
      await q.click('button[data-level=beginner]'); await q.waitForTimeout(400); say((await s(q)).title === 'C major', `Beginner reads "${(await s(q)).title}"`);
      await q.click('button[data-level=intermediate]'); await q.waitForTimeout(400); say(/^G Mixolydian/.test((await s(q)).title), 'the mode is not back at Intermediate');
      check(!bad.length, bad.join('; ')); } },
  { name: 'drag-selects-nothing', finding: 'F104', does: 'Drag the map from an empty place, from a chord\'s triangle and from a note, right across the names and back, in the Key and Blues views and on the circle of fifths; drag a move\'s card by its head and the neck\'s edge up and down: no text on the page is ever selected.',
    async run(t) { const bad = [];
      const sel = pg => pg.evaluate(() => { const g = getSelection(); return g.rangeCount && !g.isCollapsed ? String(g).replace(/\s+/g, ' ').trim().slice(0, 40) || 'names on the map' : ''; });
      const drag = async (pg, what, [x, y], [X, Y]) => { await pg.evaluate(() => getSelection().removeAllRanges());
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(X, Y, { steps: 12 }); const mid = await sel(pg);
        await pg.mouse.move((x + X) / 2, (y + Y) / 2, { steps: 6 }); await pg.mouse.up(); const end = await sel(pg);
        if (mid || end) bad.push(`${what}: selects "${mid || end}"`); };
      const mid = (pg, q) => pg.evaluate(q => { const r = [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()).find(r => r.width && r.left > 300 && r.left < 900 && r.top > 200 && r.top < 500); return r && [r.left + r.width / 2, r.top + r.height / 2]; }, q);
      for (const [name, url] of [['Key', '/#0'], ['Blues', '/?view=blues'], ['circle', '/#0']]) { const pg = await t.open(url); await pg.waitForTimeout(600);
        if (name === 'circle') { await pg.click('button[data-circle]'); await pg.waitForTimeout(3000); }
        const m = await pg.evaluate(() => { const r = document.querySelector('svg.map').getBoundingClientRect(); return [r.left, r.top, r.width]; });
        await drag(pg, `${name}, from an empty place`, [m[0] + 12, m[1] + 90], [m[0] + m[2] * 0.6, m[1] + 330]);
        for (const [what, q] of [['a chord', 'svg.map g.tri text'], ['a note', 'svg.map g.note text']]) { const p = await mid(pg, q); if (!p) { if (name !== 'circle') bad.push(`${name}: no ${what.slice(2)} in view to drag`); continue; } await drag(pg, `${name}, from ${what}`, p, [p[0] + 260, p[1] + 90]); }
        await pg.context().close(); }
      const pg = await t.open('/?chord=Dm#0'); await pg.waitForTimeout(500); await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(700);
      const h = await pg.locator('.line-card .lc-head').boundingBox(); await drag(pg, 'the move\'s card', [h.x + 60, h.y + 12], [h.x - 140, h.y + 130]);
      const g = await pg.locator('.dock-neck > .dock-grip').boundingBox(); await drag(pg, 'the neck\'s edge', [g.x + g.width * 0.3, g.y + g.height / 2], [g.x + g.width * 0.3, g.y + 90]);
      check(!bad.length, bad.join('; ')); } },
  { name: 'move-ends', finding: 'F107', does: 'Pick Dm and show its move to G, then the move from A7 into Dm: the chord a move leaves has one color and the chord it lands on another, the same two on the map (outline and rings), in the move\'s window (title, names, dots, arrows) and over the neck, whichever of the two is the chord picked. Close the window: the chord picked has the first color again, its outline, tint and rings, as before any move. Type F♯dim7, which has no triangle: its line and its four rings are in that color too, and so is its name over the neck.',
    async run(t) { const pg = await t.open('/?chord=Dm#0'), bad = []; await pg.waitForTimeout(500);
      const look = () => pg.evaluate(() => { const css = (q, k) => [...new Set([...document.querySelectorAll(q)].map(e => getComputedStyle(e)[k]))].join(' + ');
        const probe = v => { const e = document.createElement('i'); e.style.color = v; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
        return { from: probe('var(--mv-from)'), to: probe('var(--mv-to)'), ink: probe('var(--map-ink)'), picked: css('svg.map g.sel line', 'stroke'), other: css('svg.map g.trans-base line', 'stroke'), arrows: css('svg.map g.trans path', 'stroke'), rings: css('svg.map g.trans circle', 'stroke'),
          left: [css('.line-card .mv-from', 'color'), css('.line-diagram .cn.src', 'fill'), css('.line-diagram .n.src', 'fill'), css('.pc-grid :is(.pc-own, .pc-temp).from', 'borderTopColor')], lands: [css('.line-card .mv-to', 'color'), css('.line-diagram .cn.dst', 'fill'), css('.line-diagram .n.dst', 'stroke'), css('.line-diagram .mv', 'stroke'), css('.pc-grid :is(.pc-own, .pc-temp).to', 'borderTopColor')] }; });
      for (const [key, out] of [['out|G', true], ['in|A7', false]]) { const b = pg.locator(`[data-move="${key}"]`).first(); if (!(await b.count())) { bad.push(`no move ${key}`); continue; }
        if (!(await b.isVisible())) await openLists(pg); await b.click(); await pg.waitForTimeout(700); const c = await look();
        if (c.from === c.to || c.from === c.ink || c.to === c.ink) bad.push('the two ends and the grid are not three colors');
        if (c.picked !== (out ? c.from : c.to)) bad.push(`${key}: the chord picked is ${c.picked}`); if (c.other !== (out ? c.to : c.from)) bad.push(`${key}: the other chord is ${c.other}`);
        if (c.arrows !== c.to) bad.push(`${key}: the arrows are ${c.arrows}`); if (c.rings.split(' + ').sort().join() !== [c.from, c.to].sort().join()) bad.push(`${key}: the rings are ${c.rings}`);
        if (c.left.some(x => x !== c.from)) bad.push(`${key}: the chord left is ${c.left.join(', ')}`); if (c.lands.some(x => x !== c.to)) bad.push(`${key}: the chord it lands on is ${c.lands.join(', ')}`); }
      await pg.click('.line-card .x-close'); await pg.waitForTimeout(200); const e = await look(); const rest = () => pg.evaluate(() => { const c = (q, k) => [...new Set([...document.querySelectorAll(q)].filter(x => x.getClientRects().length).map(x => getComputedStyle(x)[k]))].join(' + '); return { rings: c('svg.map .body circle', 'stroke'), n: [...document.querySelectorAll('svg.map .body circle')].filter(x => x.getClientRects().length).length, line: c('svg.map g.pick line', 'stroke'), chip: c('.pc-grid .pc-own', 'borderTopColor') }; });
      if (e.picked !== e.from) bad.push(`with no move shown the chord picked is ${e.picked}`); let r = await rest(); if (r.rings !== e.from || r.n !== 3) bad.push(`Dm at rest: ${r.n} rings, ${r.rings}`);
      await pg.fill('#chord-in', 'F#dim7'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); r = await rest(); if (r.rings !== e.from || r.n !== 4 || r.line !== e.from || r.chip !== e.from) bad.push(`F♯dim7: ${r.n} rings ${r.rings}, line ${r.line}, over the neck ${r.chip}`);
      // a name with no triangle to sit in covers no name of the map's
      for (const c of ['F#dim7', 'Bdim', 'Gsus4']) {
        await pg.fill('#chord-in', c); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
        const hit = await pg.evaluate(() => { const p = [...document.querySelectorAll('svg.map .plate rect')].find(x => x.getClientRects().length)?.getBoundingClientRect(); if (!p) return 'no plate'; return [...document.querySelectorAll('svg.map text')].filter(t => !t.closest('.plate') && t.getClientRects().length && +getComputedStyle(t).opacity > 0).filter(t => { const b = t.getBoundingClientRect(), h = b.height * 0.25; return b.width && b.left < p.right && b.right > p.left && b.top + h < p.bottom && b.bottom - h > p.top; }).map(t => t.textContent).join(', '); });
        if (hit) bad.push(`${c}: its name covers ${hit}`);
      }
      check(!bad.length, bad.join('; ')); } },
  { name: 'map-badges', finding: 'F109', does: 'Pick Dm: P, R and L sit on its three edges. Type G7, then G13, at Intermediate and at Advanced: no arrow and no badge sits on the notes; the panel lists the half-step moves with ↑ or ↓, and a click on one shows it on the map.',
    async run(t) { const pg = await t.open('/?chord=Dm#0'), bad = [], badges = () => pg.evaluate(() => [...document.querySelectorAll('svg.map .badge')].map(b => b.textContent.trim()[0] ?? '?').sort().join('')); await pg.waitForTimeout(400);
      if (await badges() !== 'LPR') bad.push(`Dm's badges are "${await badges()}"`);
      for (const lv of ['intermediate', 'advanced']) { await pg.click(`button[data-level=${lv}]`); for (const c of ['G7', 'G13']) { await pg.fill('#chord-in', c); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); if (await badges()) bad.push(`${lv}: ${c} has badges "${await badges()}"`); } }
      await pg.fill('#chord-in', 'G7'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); const row = pg.locator('.panel [data-move]').filter({ hasText: /[↑↓]/ }).first();
      if (!(await row.count())) bad.push('the panel lists no half-step move of G7'); else { await row.click(); await pg.waitForTimeout(500); if (!(await pg.$('svg.map g.trans path[marker-end]'))) bad.push('the move is not shown on the map'); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'map-names', finding: 'F103', does: 'On the map in C major every name is one line: G (V), Dm (ii), the note D (2). A chord or note with two spellings has the other one under it, smaller: E♭ over D♯, F♯ over G♭, D♭ (♭2) over C♯, never "E♭ / D♯". No name leaves its triangle or its circle, at three window sizes and in E♭ minor; the Blues map the same.',
    async run(t) { const bad = [];
      const read = pg => pg.evaluate(() => { const r = e => e.getBoundingClientRect(), out = { chords: [], notes: [], bad: [] };
        for (const [k, sel] of [['chords', 'g.tri'], ['notes', 'g.note']]) for (const g of document.querySelectorAll('svg.map ' + sel)) { const ts = [...g.querySelectorAll('text')].filter(x => !/^[★\s]*$/.test(x.textContent)); if (!ts.length) continue;
          out[k].push(ts.map(x => x.textContent.trim()).join('|')); if (ts.length > 2 || ts.some(x => x.textContent.includes('/') && k === 'chords')) out.bad.push(`"${out[k].at(-1)}"`);
          if (ts[1] && (r(ts[1]).height >= r(ts[0]).height || r(ts[1]).top < r(ts[0]).top + 1)) out.bad.push(`${ts[1].textContent} is not smaller, under ${ts[0].textContent}`);
          const c = r(g.querySelector(k === 'notes' ? 'circle' : 'polygon')); for (const x of ts) if (r(x).left < c.left - 1 || r(x).right > c.right + 1 || r(x).bottom > c.bottom + 1) out.bad.push(`${x.textContent} leaves its ${k === 'notes' ? 'circle' : 'triangle'}`); }
        return out; });
      for (const [url, w, h] of [['/#0', 1440, 900], ['/#0', 1366, 650], ['/#0', 1800, 1100], ['/#3m', 1440, 900], ['/?view=blues', 1440, 900]]) { const pg = await t.open(url, { viewport: { width: w, height: h } }); await pg.waitForTimeout(500); const o = await read(pg);
        if (o.bad.length) bad.push(`${url} ${w}×${h}: ${[...new Set(o.bad)].slice(0, 4).join(', ')}`);
        if (url === '/#0') { for (const c of ['G (V)', 'Dm (ii)', 'E♭|D♯', 'D']) if (!o.chords.includes(c)) bad.push(`${w}×${h}: no chord reads "${c}"`); for (const n of ['D (2)', 'F♯ (♯4)|G♭']) if (!o.notes.includes(n)) bad.push(`${w}×${h}: no note reads "${n}": ${[...new Set(o.notes)].filter(x => /F♯|G♭/.test(x)).join(' ; ')}`); }
        await pg.context().close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'chord-label', finding: 'F103', does: 'The name of a 7th or larger chord on the map is clear of every note and of every other name: type A♭7, E♭m7 and G7 in C, then show G7 going to Gmaj7, G13 and C7 where the panel offers them.',
    async run(t) { const pg = await t.open('/#0'), bad = []; await pg.click('button[data-level=advanced]');
      const hits = () => pg.evaluate(() => { const r = e => e.getBoundingClientRect(), own = [...document.querySelectorAll('svg.map g.pick > text, svg.map g.trans > text, svg.map g.tri .worn > text')].filter(e => /^[A-G]/.test(e.textContent) && !e.classList.contains('past')), out = [];
        const rest = [...document.querySelectorAll('svg.map g.tri text, svg.map g.note circle')].filter(e => !own.includes(e) && !e.closest('.worn') && e.getBoundingClientRect().width).filter(e => !/^[★\s]+$/.test(e.textContent)), cut = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
        for (const e of own) for (const o of [...rest, ...own]) { if (o === e) continue; const a = r(e), b = r(o); if (o.tagName === 'circle') { const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2, x = Math.max(a.left, Math.min(cx, a.right)), y = Math.max(a.top + 2, Math.min(cy, a.bottom - 2)); if (Math.hypot(x - cx, y - cy) < b.width / 2 - 1) out.push(`${e.textContent} is on a note`); } else if (cut(a, b)) out.push(`${e.textContent} is on ${o.textContent}`); }
        return { n: own.length, out: [...new Set(out)] }; });
      for (const c of ['A♭7', 'E♭m7', 'G7']) { await pg.fill('#chord-in', c); await pg.keyboard.press('Enter'); await pg.waitForTimeout(350); const h = await hits(); if (!h.n) bad.push(`${c} has no name on the map`); bad.push(...h.out.map(x => `${c}: ${x}`)); }
      for (const to of ['Gmaj7', 'G13', 'C7']) { const b = pg.locator(`[data-move="out|${to}"]`).first(); if (!(await b.count())) continue; await b.click(); await pg.waitForTimeout(700); bad.push(...(await hits()).out.map(x => `G7 → ${to}: ${x}`)); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'book-follows-panel', finding: 'F105', does: 'Open the book, then drag the right panel wider by its edge, narrower again, fold it and open it: the book is exactly the panel\'s width and place at each step, also while the edge is still held, and folds away with it.',
    async run(t) { const bad = [], pg = await t.open('/', { viewport: { width: 1700, height: 950 } });
      await pg.click('[data-tab=book]'); await pg.waitForSelector('html.kb-tabbed', { timeout: 6000 }); await pg.waitForTimeout(500);
      const at = () => pg.evaluate(() => { const k = document.querySelector('aside.kb').getBoundingClientRect(), c = document.querySelector('.rightcol').getBoundingClientRect(); return { k: [k.left, k.width], c: [c.left, c.width] }; });
      const fits = async (what, wide) => { const o = await at(); if (Math.abs(o.k[0] - o.c[0]) > 2 || Math.abs(o.k[1] - o.c[1]) > 3) bad.push(`${what}: the book is ${Math.round(o.k[1])}px at ${Math.round(o.k[0])}, the panel ${Math.round(o.c[1])}px at ${Math.round(o.c[0])}`); return o.c[1]; };
      const w0 = await fits('opened'), e = await pg.locator('.rc-edge').boundingBox(), x = e.x + 6, y = e.y + e.height * 0.3;
      await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x - 160, y, { steps: 8 }); await pg.waitForTimeout(120); const w1 = await fits('dragged wider, still held'); await pg.mouse.up(); if (w1 < w0 + 100) bad.push(`the panel went from ${Math.round(w0)} to ${Math.round(w1)}px only`);
      const e2 = await pg.locator('.rc-edge').boundingBox(); await pg.mouse.move(e2.x + 6, y); await pg.mouse.down(); await pg.mouse.move(e2.x + 86, y, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(120); await fits('dragged narrower');
      await pg.click('.rc-fold'); await pg.waitForTimeout(300); if (await pg.isVisible('aside.kb')) bad.push('the panel folded, the book stays on screen');
      await pg.click('.rc-fold'); await pg.waitForTimeout(300); if (!(await pg.isVisible('aside.kb'))) bad.push('the panel opened again, the book does not come back'); else await fits('opened again');
      check(!bad.length, bad.join('; ')); } },
  { name: 'shape-leaves-out', finding: 'F111, F165', does: 'Type G13 in C: its card on the neck says its grip is "without its 9th"; C and G7, whose shapes hold every note: nothing is said to be missing.',
    async run(t) { const pg = await t.open('/#0'), bad = [];
      for (const [c, want] of [['G13', '9th'], ['G7', ''], ['C', '']]) { await type(pg, c); await pg.waitForTimeout(350); const w = await pg.textContent('.chord-card .ds-grip'), got = w.match(/without its (.*)$/)?.[1] ?? ''; if (got !== want) bad.push(`${c}: "${w}"`); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'outside-named', finding: 'F91, F100', does: 'In C at Intermediate, pick chords from outside the key: each is lettered on the map with its numeral and why it is there: Fm (iv) borrowed, A♭ (♭VI) borrowed, D♭ (♭II) Neapolitan, D7 (II7) V of G, D♭7 (♭II7) tritone sub, F♯m outside; its notes have their numbers in the key. The panel says the same after "Outside C major". D♭7\'s C♭ is on the map as C♭ over B (7); with the pick gone the map reads B (7) again. G7 → G13: one name in the triangle.',
    async run(t) { const pg = await t.open('/#0'), bad = []; const worn = sel => pg.evaluate(sel => [...document.querySelectorAll(`svg.map ${sel} .worn`.replace('g.tri .worn', 'g.tri .worn, svg.map g.pick .worn, svg.map g.trans-base .worn'))].map(w => [...w.querySelectorAll('text')].map(x => x.textContent.trim()).join('|')), sel);
      const type = async c => { await pg.fill('#chord-in', c); await pg.keyboard.press('Enter'); await pg.waitForTimeout(350); };
      for (const [c, map, panel] of [['Fm', 'Fm (iv)|borrowed', 'iv · borrowed'], ['Ab', 'A♭ (♭VI)|borrowed', '♭VI · borrowed'], ['Db', 'D♭ (♭II)|Neapolitan', '♭II · Neapolitan'], ['D7', 'D7 (II7)|V of G', 'II7 · dominant of G'], ['E7', 'E7 (III7)|V of Am', 'III7 · dominant of Am'], ['Bb7', 'B♭7 (♭VII7)|borrowed', '♭VII7 · borrowed'], ['Db7', 'D♭7 (♭II7)|tritone sub', '♭II7 · tritone substitute, to C'], ['F7', 'F7 (IV7)|from the blues', 'IV7 · from the blues'], ['F#m', '|outside', '']]) {
        await type(c); const w = await worn('g.tri'), why = await pg.$$eval('svg.map g.why text', e => e.map(x => x.textContent)); if (w.length > 1 || `${w[0] ?? ''}|${why.join('|')}` !== map) bad.push(`${c}: the map reads "${w.join('", "')}" with "${why.join('", "')}", not "${map}"`);
        const p = ((await pg.locator('aside.panel .pkey').first().textContent()) ?? '').trim(); if (!p.endsWith(panel || 'Outside C major')) bad.push(`${c}: the panel reads "${p}"`);
        if (c === 'Db7') { const n = [...await worn('g.note'), ...await pg.evaluate(() => [...document.querySelectorAll('svg.map g.past')].map(w => [...w.querySelectorAll('text')].map(x => x.textContent.trim()).join('|')))]; if (!n.includes('C♭|B (7)')) bad.push(`D♭7's notes read "${n.join('", "')}"`); const words = ((await pg.locator('aside.panel .pnotes').first().textContent()) ?? ''); if (!/C♭ \(B\)/.test(words)) bad.push(`the panel's notes read "${words}"`); if (n.some(x => /♭1\)|♭4\)/.test(x))) bad.push('a number no player uses'); } }
      await type('G7'); await pg.click('button[data-level=advanced]'); await pg.waitForTimeout(200); const go = pg.locator('[data-move="out|G13"]').first(); if (await go.count()) { await go.click(); await pg.waitForTimeout(500); const w = await worn('g.tri'); if (w.length !== 1 || !/^G13/.test(w[0])) bad.push(`G7 → G13: the triangle reads "${w.join('", "')}"`); }
      await pg.click('button[data-level=intermediate]'); await type('Dm'); if ((await worn('g.note')).length || (await worn('g.tri')).length) bad.push('a chord of the key changes the map\'s own names');
      // the key's own G♯°7, typed B°7 in A minor: the same four frets, so nowhere "outside"
      const am = await t.open('/#9m'); await am.fill('#chord-in', 'Bdim7'); await am.keyboard.press('Enter'); await am.waitForTimeout(350);
      const said = `${await am.locator('aside.panel .pkey').first().textContent()} ${await am.locator('.ds-subject').textContent()}`, mark = await am.locator('.ds-subject .pc svg').count();
      if (!/G♯°7 in A minor/.test(said) || /outside/i.test(said) || mark) bad.push(`B°7 in A minor: "${said}"${mark ? ', with a warning on the neck' : ''}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'why-tags', finding: 'F141', does: 'In C, pick chords from outside the key (Fm, A♭, D7, B♭7, D♭7, F♯m) at Beginner and Intermediate, from the usual zoom to far out, and show a move between two of them: why each is there ("borrowed", "V of G") stands on a tag in the chord\'s color, outside its triangle, over no note, no badge and no name of a lit chord, and never under 11 px on screen. A chord of the key has no tag.',
    async run(t) { const bad = [], pg = await t.open('/#0');
      const look = () => pg.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, s: e.textContent.trim() }; }, hit = (a, b, m = 1.5) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > m && Math.min(a.b, b.b) - Math.max(a.t, b.t) > m, seen = e => e.getClientRects().length && getComputedStyle(e).display !== 'none';
        const tags = [...document.querySelectorAll('svg.map g.why')].map(g => ({ ...R(g.querySelector('rect')), s: g.textContent, px: parseFloat(g.querySelector('text').getAttribute('font-size')) * g.getScreenCTM().a })), out = [];
        const names = [...document.querySelectorAll('svg.map g.worn text, svg.map .badge circle, svg.map g.pick .pname, svg.map g.trans .pname')].filter(seen).map(R);
        const rings = [...document.querySelectorAll('svg.map g.note')].map(g => { const c = [...g.querySelectorAll("circle")].find(seen); return c && { ...R(c), n: g.dataset.n + g.textContent.trim() }; }).filter(Boolean);
        for (const a of tags) { if (a.px < 11) out.push(`"${a.s}" is ${a.px.toFixed(1)}px`); for (const n of names) if (hit(a, n)) out.push(`"${a.s}" covers "${n.s || 'a badge'}"`);
          for (const c of rings) { const x = (c.l + c.r) / 2, y = (c.t + c.b) / 2, rad = (c.r - c.l) / 2 * 0.92, dx = Math.max(a.l - x, 0, x - a.r), dy = Math.max(a.t - y, 0, y - a.b); if (Math.hypot(dx, dy) < rad) out.push(`"${a.s}" covers note ${c.n} (${Math.round(dx)},${Math.round(dy)} r${Math.round(rad)})`); } }
        for (const a of tags) for (const o of document.querySelectorAll('.dock, .line-card')) if (seen(o) && hit(a, R(o))) out.push(`"${a.s}" is under ${o.className}`);
        for (let i = 0; i < tags.length; i++) for (let j = i + 1; j < tags.length; j++) if (hit(tags[i], tags[j])) out.push('two tags overlap');
        return { n: tags.length, out }; });
      for (const lv of ['beginner', 'intermediate']) { await pg.click(`button[data-level=${lv}]`); await pg.click('[data-z="0"]'); await pg.waitForTimeout(500);
        for (const far of [0, 1, 2]) { if (far) { await pg.click('[data-z="-1"], button[aria-label="Zoom out"]'); await pg.waitForTimeout(500); }
          for (const [c, to] of [['Fm'], ['Ab'], ['D7'], ['Bb7'], ['Db7'], ['F#m'], ['Fm', 'Db7'], ['D7', 'Ab']]) { await type(pg, c); if (to) await pg.fill('#chord-to', to); await pg.waitForTimeout(350); const r = await look(); if (!r.n) bad.push(`${lv}: ${c} has no tag`); bad.push(...r.out.map(x => `${lv}, ${far} out, ${c}${to ? ' to ' + to : ''}: ${x}`)); } }
        await type(pg, 'Dm'); await pg.waitForTimeout(200); if ((await look()).n) bad.push(`${lv}: Dm has a tag`); }
      check(!bad.length, some(bad, 6)); } },
  { name: 'map-readable', finding: 'U1', does: 'At the default view on a desktop screen (1440 × 900) the map opens on the key, and every chord name and note name on it is large enough to read; it stays so with the details panel open, and with the neck folded and opened again.',
    async run(t) { const pg = await t.open('/'), want = t.cfg.readable, bad = [];
      const measure = async where => { await pg.waitForTimeout(450);
        const h = await pg.evaluate(() => { const hs = sel => [...document.querySelectorAll(sel)].filter(e => !/^[★\s]*$/.test(e.textContent)).map(e => e.getBoundingClientRect().height).filter(x => x > 0);
          return { chord: Math.min(...hs('.mapwrap svg g.tri text')), note: Math.min(...hs('.mapwrap svg g.note text')) }; });
        // (a thousandth of a pixel to spare: Chromium draws a name's box to the whole pixel, and reads 11 as 10.99997)
        if (!(h.chord >= want.chord_name_px - 0.001 && h.note >= want.note_name_px - 0.001)) bad.push(`${where}: the smallest chord name is ${h.chord.toFixed(1)}px high (at least ${want.chord_name_px}) and the smallest note name ${h.note.toFixed(1)}px (at least ${want.note_name_px})`); };
      await measure('as it opens');
      await pg.click('.rightcol .rc-fold'); await measure('with the details panel open');
      await pg.click('[data-dock=neck]'); await measure('with the neck folded');
      await pg.click('[data-dock=neck]'); await measure('with the neck open again');
      check(!bad.length, some(bad, 4)); } },

  { name: 'pick-key', does: 'Click each of the 24 keys: the map, the neck, the address and the map’s screen-reader name (spelled as the key) follow, with no error.',
    async run(t) { const pg = await t.open('/');
      for (const k of await pg.$$eval('header button[data-r][data-k]', els => els.map(e => ({ r: e.dataset.r, k: e.dataset.k, label: e.textContent.trim() })))) {
        await pg.click(`header button[data-r="${k.r}"][data-k="${k.k}"]`);
        check(await pg.evaluate(() => location.hash) === `#${k.r}${k.k}`, `${k.label}: the address did not follow`);
        check(await pg.$$eval('.mapwrap svg g.tri', e => e.length) >= 20, `${k.label}: the map is not drawn`);
        const bar = await pg.getAttribute('svg.fd.neck', 'aria-label'), tonic = k.k === 'm' ? k.label.slice(0, -1) : k.label;
        check(bar.includes(`${tonic} ${k.k === 'm' ? 'minor' : 'major'}`), `${k.label}: the neck is titled "${bar.trim()}"`);
        // (the map's accessible name spells the key as the key list does: D♭ major, not C♯: M7)
        const aria = await pg.getAttribute('svg.map', 'aria-label');
        check(aria?.endsWith(`of ${tonic} ${k.k === 'm' ? 'minor' : 'major'}`), `${k.label}: the map is named "${aria}"`); } } },

  { name: 'pick-chord', does: 'Click the G chord on the map of C major: the panel opens on G with where it goes and what leads here; click a move and it is drawn on the map.',
    async run(t) { const pg = await t.open('/');
      await pg.locator('.mapwrap svg g.tri', { hasText: /^G \(V\)$/ }).first().click();
      check(await title(pg) === 'G', `the panel opened on "${await title(pg)}", not G`);
      const heads = await pg.$$eval('aside.panel h3', e => e.map(x => x.textContent.trim()));
      for (const h of ['Where it goes', 'What leads here']) check(heads.includes(h), `the panel has no "${h}"`);
      await pg.click('aside.panel .mrow');
      check(await pg.getAttribute('aside.panel .mrow', 'aria-pressed') === 'true', 'the move row does not show as picked');
      check(await pg.$$eval('.mapwrap svg g.trans *', e => e.length) > 0, 'the move is not drawn on the map'); } },

  { name: 'type-chord', finding: 'K41', does: 'Type G7, then F#m7b5, then the notes C E G Bb: each opens in the panel. The spelling typed is the one shown: Cb stays C♭, F##dim7 is F𝄪dim7, Ebb is E𝄫. Cmadd9 is read. C2, C4 and C7+ are refused with the two ways to write them. Type H7: the box says why it cannot be read, and the panel does not guess. Type F/G in C: it is read as G9sus4, V9sus4 in C major.',
    async run(t) { const pg = await t.open('/');
      for (const [typed, want] of [['G7', 'G7'], ['F#m7b5', null], ['C E G Bb', 'C7'], ['Cb', 'C♭'], ['Cbm', 'C♭m'], ['F##dim7', 'F𝄪dim7'], ['Ebb', 'E𝄫'], ['Cmadd9', 'Cmadd9']]) { await type(pg, typed);
        check(!(await pg.textContent('.cerr')).trim(), `${typed}: refused`); const h = await title(pg);
        check(want ? h === want : h.startsWith('F♯'), `${typed}: the panel is titled "${h}"`); }
      for (const [typed, ways] of [['C2', /Csus2.*Cadd9/], ['C4', /Csus4.*Cadd4/], ['C7+', /C7♯5.*Cmaj7/]]) { await type(pg, typed);
        const e = (await pg.textContent('.cerr')).trim(); check(ways.test(e), `${typed}: the box says "${e}"`); }
      await type(pg, 'H7'); check((await pg.textContent('.cerr')).trim().length > 10, 'H7: no reason given');
      check(!/^H/.test(await pg.textContent('aside.panel')) && !(await pg.$('aside.panel .cjob')), 'H7: the panel shows a chord all the same');
      // (a slash chord read as the sus dominant on its bass, in C: F/G is G9sus4, V9sus4: decision 32)
      await type(pg, 'F/G'); await pg.waitForTimeout(100);
      const fg = ((await pg.textContent('aside.panel')) ?? '').replace(/\s+/g, ' ');
      check((await title(pg)).startsWith('F/G') && fg.includes('G9sus4') && fg.includes('V9sus4 in C major'), `F/G: "${fg.slice(0, 120)}"`); } },

  { name: 'typed-says-less', finding: 'K38', does: 'Type notes that spell no named chord (C Db D; the open strings E A D G B) at each level: the panel shows the notes and their intervals and claims no numeral, role or resolution; the neck gives them no scale.',
    async run(t) { const pg = await t.open('/'), bad = [];
      for (const lv of LEVELS) { await pg.click(`button[data-level=${lv}]`);
        for (const typed of ['C Db D', 'E A D G B', 'C F# B F']) { await type(pg, typed);
          const r = await pg.evaluate(() => ({ rows: document.querySelectorAll('aside.panel .mrow, aside.panel .mchip').length, text: document.querySelector('aside.panel').innerText,
            neck: [...document.querySelectorAll('.ds-what, .cc-notes')].map(e => e.textContent).join(' ') }));
          if (r.rows || /secondary dominant|\btonic\b|subdominant|\bV of\b|\bin [A-G]\S* (major|minor)\b/i.test(r.text)) bad.push(`${lv}, ${typed}: ${r.rows} moves, and "${(r.text.match(/[^\n]*(secondary dominant|tonic|V of| in [A-G])[^\n]*/i) || [''])[0].slice(0, 90)}"`);
          if (/its scale/i.test(r.neck)) bad.push(`${lv}, ${typed}: the neck says "${r.neck.slice(0, 90)}"`); } }
      check(!bad.length, some(bad, 3)); } },

  { name: 'note-names', finding: 'N3', does: 'Click every note drawn on the map in C, E and D♭ major, in A and D♯ minor, and in each of the 12 blues: the note panel is titled by the name the map shows there (C♯ in a blues in A, never D♭; G in E major, never F𝄪), and no degree carries a caret.',
    async run(t) { const bad = [];
      const clickAll = async (pg, where) => {
        const n = await pg.$$eval('svg.map g.note:not(.rep)', gs => gs.length);
        for (let i = 0; i < n; i++) {
          const label = await pg.$$eval('svg.map g.note:not(.rep)', (gs, i) => gs[i].querySelector('text:not(:empty)')?.textContent.replace(/ \(.*\)$/, '').trim() ?? '', i);
          if (!label || label === '★') continue;
          await pg.$$eval('svg.map g.note:not(.rep)', (gs, i) => gs[i].querySelector('circle[pointer-events=all]').dispatchEvent(new MouseEvent('click', { bubbles: true })), i);
          await pg.waitForTimeout(30);
          const h = await title(pg), text = await panelText(pg);
          if (h !== label) bad.push(`${where}: clicked ${label}, the panel says ${h}`);
          if (/\u0302/.test(text)) bad.push(`${where} ${label}: a degree with a caret`);
        } };
      for (const path of ['/', '/#4', '/#1', '/#9m', '/#3m']) { const pg = await t.open(path); await clickAll(pg, path); }
      const pg = await t.open('/?view=blues'); const roots = await pg.$$eval('button.root[data-r]', e => e.map(x => x.dataset.r));
      for (const r of roots) { await pg.click(`button.root[data-r="${r}"]`); await clickAll(pg, `blues ${(await pg.textContent(`button.root[data-r="${r}"]`)).trim()}`); }
      check(!bad.length, some([...new Set(bad)], 4)); } },

  { name: 'minor-function-colors', finding: 'R7E11', does: 'In A minor, color by function: the legend gives V the full dominant color and v, ♭VII a softer pull with no leading tone; in C major the legend keeps its three rows.',
    async run(t) { const pg = await t.open('/#9m'); await pg.click('button[data-level=intermediate]'); await pg.click('button[data-c=fn]');
      const txt = await pg.evaluate(() => document.querySelector('.legend')?.textContent ?? '');
      check(/dominant \(V\): tension, pulls home/.test(txt), `A minor legend: ${txt.slice(0, 200)}`);
      check(/v, ♭VII: a softer pull, no leading tone/.test(txt), `A minor legend lacks the softer row: ${txt.slice(0, 200)}`);
      const pc = await t.open('/#0'); await pc.click('button[data-level=intermediate]'); await pc.click('button[data-c=fn]');
      const c = await pc.evaluate(() => document.querySelector('.legend')?.textContent ?? '');
      check(/dominant: tension, pulls home/.test(c) && /tonic: home, at rest/.test(c) && !/softer/.test(c), `C major legend: ${c.slice(0, 200)}`); } },   // (one colon a row: RR2E16)

  { name: 'levels', does: 'Switch between Beginner, Intermediate and Advanced with G7 open in C major: the panel changes, and Beginner reads shortest. The level chosen is kept after a reload.',
    async run(t) { const pg = await t.open('/?chord=G'); await type(pg, 'G7'); const len = {};
      for (const lv of LEVELS) { await pg.click(`button[data-level=${lv}]`); check(await pg.evaluate(() => document.body.dataset.level) === lv, `${lv}: not applied`); len[lv] = (await panelText(pg)).length; }
      check(len.beginner < len.intermediate, `Beginner (${len.beginner} characters) is not shorter than Intermediate (${len.intermediate})`);
      await pg.click('button[data-level=beginner]'); await pg.reload(); await pg.waitForSelector('svg.map');
      check(await pg.evaluate(() => document.body.dataset.level) === 'beginner', 'the level chosen was not kept after a reload'); } },

  { name: 'sweep-no-errors', does: 'Open every chord of every swept key at every level: each is read, and the browser logs no error.',
    async run(t) { const bad = (await t.sweep()).filter(p => p.err); check(!bad.length, 'not read: ' + some(bad.map(where))); } },

  { name: 'sweep-home', does: 'In every swept key, at every level, the key\'s own tonic chord is called the home chord.',
    async run(t) { const bad = notHome(await t.sweep()); check(!bad.length, 'not called home: ' + some(bad)); } },

  { name: 'sweep-superset', does: 'A higher level only adds: every move a chord\'s panel lists at Beginner is listed at Intermediate, and every Intermediate one at Advanced (compared by pitch and type: Beginner reads G♯m where Intermediate reads A♭m).',
    async run(t) { const bad = lostAtHigher(await t.sweep()); check(!bad.length, some(bad)); } },

  { name: 'sweep-duplicates', finding: 'K29', does: 'No panel section lists the same chord twice under two spellings (A♭m and G♯m).',
    async run(t) { const bad = duplicates(await t.sweep()); check(!bad.length, some(bad)); } },

  { name: 'sweep-spelling', finding: 'K30', does: 'No panel names a chord on a root players do not write: a double flat or sharp (B𝄫7, E𝄫7), or an F♭, C♭, E♯ or B♯ the key does not have (F♭7 in E♭). Players write A7, D7, E7.',
    async run(t) { const bad = oddSpellings(await t.sweep()); check(!bad.length, some(bad)); } },

  { name: 'sweep-beginner-words', finding: 'K35', does: 'A Beginner panel uses none of the listed theory terms (audit.json, beginner_jargon).',
    async run(t) { const panels = await t.sweep(), j = jargonIn(panels, t.cfg.beginner_jargon.words);
      if (process.argv.includes('--examples')) for (const [w, ls] of Object.entries(j.examples)) console.log(`    ${w}:\n` + [...ls].slice(0, 12).map(l => `      ${l}`).join('\n'));
      check(!j.panels, `${j.panels} of ${panels.filter(p => p.lv === 'beginner').length} Beginner panels: ` + Object.entries(j.hits).sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w} ×${c}`).join(', ')); } },

  { name: 'info-popups', does: 'Click every ⓘ on screen (G open in C major): each opens a popup with a one-line answer and, where an article fits, a way into the knowledge base, and Esc closes it. "More" opens the article.',
    async run(t) { const pg = await t.open('/?chord=G'), n = await pg.$$eval('button.info', e => e.filter(x => x.getClientRects().length).length);
      check(n >= 10, `only ${n} ⓘ marks on screen`);
      for (let i = 0; i < n; i++) { const b = pg.locator('button.info:visible').nth(i), label = await b.getAttribute('aria-label') || await b.textContent();
        await b.scrollIntoViewIfNeeded(); await b.click();
        check(!(await pg.evaluate(() => document.querySelector('.info-pop').hidden)), `${label}: no popup`);
        check((await pg.textContent('.info-pop .info-lead')).trim().length > 8, `${label}: the popup has no answer`);
        const kb = await b.getAttribute('data-kb');      // an ⓘ with an article has "More"; one where no article fits has none
        check(!!(await pg.$('.info-pop .info-more')) === !!kb, `${label}: ${kb ? 'no way into the knowledge base' : '"More" with no article behind it'}`);
        await pg.keyboard.press('Escape'); check(await pg.evaluate(() => document.querySelector('.info-pop').hidden), `${label}: Esc does not close it`); }
      await pg.locator('button.info:visible').first().click(); await pg.click('.info-pop .info-more'); await pg.waitForTimeout(150);
      check(!(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length)) && (await pg.textContent('.kb-page h2')).trim(), '"More" did not open an article'); } },

  { name: 'kb-articles', finding: 'U7', does: 'Open the knowledge base: it opens on the book’s own opening, with its contents and places to begin, and one of them opens its chapter (Back returns to the start). The help cards’ links read as the titles of the articles they open. Open the lookup’s A–Z: every term is listed, and each opens its card (its title and its one-line summary) with the way to where the book tells it; search finds "tritone"; Esc closes the drawer. A draft article is not opened by its address.',
    async run(t) { const pg = await t.open('/'); await pg.click('button.kb-open');
      const h2 = async () => (await pg.textContent('.kb-page h2')).trim();
      check(await h2() === 'The book', `it opens on "${await h2()}", not the book’s opening`);
      check(await pg.$$eval('.kb-page .book-toc-row', e => e.length) >= 20, 'the opening has no contents');
      const starts = pg.locator('.kb-start-item'); check(await starts.count() >= 3, `the start page offers ${await starts.count()} places to begin`);
      const first = (await starts.first().locator('span').textContent()).trim(); await starts.first().click();
      check(first.endsWith(await h2()), `a place to begin, "${first}", opens "${await h2()}"`);
      await pg.click('aside.kb button[aria-label=Back]'); check(await h2() === 'The book', 'Back does not return to the start page');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      // the help cards' links read as their articles' titles (U7): the link's text opens its tooltip, "<title>: <summary>"
      for (const label of ['Help with the map', 'Help with the neck']) { await pg.click(`button.gd-head[aria-label="${label}"]`); await pg.waitForTimeout(120);
        for (const [txt, tip] of await pg.$$eval('.guide .gd-links .kb-term', e => e.filter(x => x.getClientRects().length).map(x => [x.textContent.trim(), x.title])))
          check(tip.startsWith(txt + ': '), `${label}: the link "${txt}" opens "${tip.split(': ')[0]}"`);
        await pg.click(`button.gd-head[aria-label="${label}"]`); await pg.waitForTimeout(80); }
      await pg.click('button.kb-open'); await pg.waitForTimeout(120);
      await toc(pg); await pg.click('.kb-list button[data-look="book:terms"]'); await pg.waitForTimeout(120);
      check(await h2() === 'The A–Z of terms', `the A–Z opens "${await h2()}"`);
      const n = await pg.$$eval('.kb-list .kb-item[data-term]', e => e.length); check(n >= 50, `only ${n} terms listed`);
      for (let i = 0; i < n; i++) { const it = pg.locator('.kb-list .kb-item[data-term]').nth(i), id = await it.getAttribute('data-term'), name = (await it.textContent()).trim(); await toc(pg); await it.click();
        const card = await pg.$eval(`.kb-page .kb-card[data-term="${id}"]`, c => ({ title: c.querySelector('b').textContent.trim(), text: c.textContent, top: c.getBoundingClientRect().top, go: c.querySelector('a.kb-link')?.textContent ?? '' })).catch(() => null);
        check(card && card.title === name, `${name}: no card, or a card titled otherwise`);
        check(card.text.length > name.length + 20 && /Read it in the book|The full entry/.test(card.go), `${name}: the card has no summary, or no way on`);
        check(card.top > 0 && card.top < 790, `${name}: its card is not in view`); }
      await pg.fill('.kb-search', 'tritone'); await pg.waitForTimeout(120);
      const found = await pg.$$eval('.kb-list .kb-hit', e => e.filter(x => x.getClientRects().length).length);
      check(found >= 1, `searching "tritone" lists ${found}`);
      await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      check(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length), 'Esc does not close the drawer');
      // a draft is not opened by its address (decision 13): the drawer shows the book's opening instead
      const d = await t.open('/?kb=kingdoms'); await d.waitForTimeout(150);
      check(!/kingdoms/i.test(await d.textContent('.kb-page h2').catch(() => '')), 'the draft "kingdoms" opens by its address'); } },

  // (decision 39, F38)
  { name: 'kb-is-book', does: 'The knowledge base is the book. An ⓘ’s "More" from the chord panel (G in C major) lands where the book tells it: on its section, lit and in view, with the explorer’s row for it lit; or, while no chapter tells it, on its entry in the lookup. The Key basics’ link "3rd harmonic" lands on Chapter 1’s section on the harmonics, in view. The explorer lists the open chapter’s sections, and its chevron folds them away and back without moving the page; clicking one scrolls the page to it, and clicking a folded Intermediate one at Beginner opens it. Scrolling the page lights the section being read. A section’s address (?kb=book:ch01#…) opens it. Search finds a section of Chapter 1 and opens it. Back returns to the page before.',
    async run(t) { const pg = await t.open('/?chord=G');
      const h2 = async () => (await pg.textContent('.kb-page h2')).trim();
      /** the element a section id names: its top within the page's view */
      const inView = sec => pg.evaluate(s => { const p = document.querySelector('.kb-page'), el = p.querySelector(`[data-sec="${s}"]`); if (!el) return null;
        const r = el.getBoundingClientRect(), q = p.getBoundingClientRect(); return r.top >= q.top - 2 && r.top < q.bottom - 40; }, sec);
      const lit = () => pg.evaluate(() => document.querySelector('.kb-list .kb-sec[aria-current="true"]')?.dataset.sec ?? '');
      // an ⓘ in the chord panel: "More" lands where the book tells it
      const b = pg.locator('aside.panel button.info[data-kb]:visible').first(); await b.scrollIntoViewIfNeeded(); await b.click();
      const title = (await pg.textContent('.info-pop h3')).trim(); await pg.click('.info-pop .info-more'); await pg.waitForTimeout(200);
      check(!(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length)), '"More" did not open the book');
      if (await pg.$('.kb-page.book-page')) { const s = await lit(); check(s && await inView(s), `"More" on ${title}: no section lit in the explorer, or its section is not in view`); }
      else check(await h2() === title, `"More" on ${title} opens "${await h2()}", neither a section nor its entry`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(80);
      // a term in the Key basics lands on Chapter 1's section
      await pg.click('button[data-level=beginner]');
      const k = await t.open('/?kb=entry:keyBasics'); await k.waitForTimeout(150);   // (the article's own page: its link now opens Chapter 9, which tells it)
      await k.click('button[data-level=beginner]').catch(() => {});
      const term = k.locator('.kb-page .kb-term[data-kb=harmonics]').first(); await term.click(); await k.waitForTimeout(250);
      const kh2 = (await k.textContent('.kb-page h2')).trim();
      check(kh2 === 'One string, many notes', `"3rd harmonic" opens "${kh2}", not Chapter 1`);
      const sec = await k.evaluate(() => document.querySelector('.kb-list .kb-sec[aria-current="true"]')?.dataset.sec ?? '');
      const view = s => k.evaluate(s => { const p = document.querySelector('.kb-page'), el = p.querySelector(`[data-sec="${s}"]`); if (!el) return false;
        const r = el.getBoundingClientRect(), q = p.getBoundingClientRect(); return r.top >= q.top - 2 && r.top < q.bottom - 40; }, s);
      check(sec && await view(sec), `Chapter 1 opens with "${sec}" lit, or not in view`);
      // the explorer: the open chapter's sections; a click scrolls to one
      const rows = await k.$$eval('.kb-list .kb-sec', e => e.map(x => x.dataset.sec)); check(rows.length >= 5, `the explorer lists ${rows.length} sections of Chapter 1`);
      const last = rows[rows.length - 1]; await toc(k); await k.click(`.kb-list .kb-sec[data-sec="${last}"]`); await k.waitForTimeout(250);
      check(await view(last), `clicking "${last}" in the explorer does not bring it into view`);
      // a folded section (Intermediate, at Beginner) opens when its row is clicked
      const folded = await k.evaluate(() => [...document.querySelectorAll('.kb-page details.book-sec[data-mark=intermediate]')].find(d => !d.open)?.dataset.sec ?? '');
      if (folded) { await toc(k); await k.click(`.kb-list .kb-sec[data-sec="${folded}"]`); await k.waitForTimeout(250);
        check(await k.$eval(`.kb-page details[data-sec="${folded}"]`, d => d.open), `clicking the folded "${folded}" does not open it`);
        check(await view(folded), `the folded "${folded}" is not brought into view`); }
      // scrolling lights the section being read
      const mid = rows[Math.floor(rows.length / 2)];
      await k.evaluate(s => { const p = document.querySelector('.kb-page'), el = p.querySelector(`[data-sec="${s}"]`); p.scrollTop += el.getBoundingClientRect().top - p.getBoundingClientRect().top; }, mid);
      await k.waitForTimeout(700); await k.evaluate(() => document.querySelector('.kb-page').scrollBy(0, 1)); await k.waitForTimeout(200);
      check(await k.evaluate(() => document.querySelector('.kb-list .kb-sec[aria-current="true"]')?.dataset.sec) === mid, `scrolled to "${mid}", the explorer lights another`);
      // the open chapter's chevron folds its sections away and back, the page staying where it is
      const top0 = await k.evaluate(() => document.querySelector('.kb-page').scrollTop);
      await toc(k); await k.click('.kb-list .kb-ch[aria-current="true"] .kb-fold'); await k.waitForTimeout(150);
      check(!(await k.$('.kb-list .kb-sec')) && await k.$eval('.kb-list .kb-ch[aria-current="true"]', b => b.getAttribute('aria-expanded')) === 'false', 'the open chapter\'s chevron does not fold its sections');
      await k.locator('.kb-tabs .kb-tab', { hasText: 'Reading' }).click().catch(() => {}); await k.waitForTimeout(100);   // (floating, Contents is a tab of its own: back to the page to look)
      check((await k.textContent('.kb-page h2')).trim() === 'One string, many notes' && Math.abs(await k.evaluate(() => document.querySelector('.kb-page').scrollTop) - top0) < 2, 'folding the sections moved the page');
      await toc(k); await k.click('.kb-list .kb-ch[aria-current="true"] .kb-fold'); await k.waitForTimeout(150);
      check((await k.$$('.kb-list .kb-sec')).length === rows.length, 'the chevron does not unfold the sections again');
      // search finds a section and opens it; Back returns
      await toc(k); await k.click('.kb-list button[data-look="book:symbols"]'); await k.waitForTimeout(120);
      await k.fill('.kb-search', 'harmonic'); await k.waitForTimeout(150);
      const hit = k.locator('.kb-list .kb-hit[data-go^="book:ch01#"]').first(); check(await hit.count(), 'searching "harmonic" finds no section of Chapter 1');
      const go = await hit.getAttribute('data-go'); await hit.click(); await k.waitForTimeout(250);
      check((await k.textContent('.kb-page h2')).trim() === 'One string, many notes' && await view(go.split('#')[1]), `the search's "${go}" does not open it in view`);
      await k.click('aside.kb button[aria-label=Back]'); await k.waitForTimeout(150);
      check((await k.textContent('.kb-page h2')).trim() === 'Reading the symbols', `Back returns to "${(await k.textContent('.kb-page h2')).trim()}", not the page before`);
      // a section's address opens it
      const d = await t.open(`/?kb=${encodeURIComponent('book:ch01#' + last)}`); await d.waitForTimeout(300);
      check(await d.evaluate(s => { const p = document.querySelector('.kb-page'), el = p.querySelector(`[data-sec="${s}"]`); if (!el) return false;
        const r = el.getBoundingClientRect(), q = p.getBoundingClientRect(); return r.top >= q.top - 2 && r.top < q.bottom - 40; }, last), `?kb=book:ch01#${last} does not open at it`); } },

  // (F30)
  { name: 'book-background', finding: '', does: 'Open the app: the map is drawn, then the book loads by itself in the background, as a file of its own (F47, PERF-6). Then, with the background load held back and the book slow to arrive, click "Knowledge base": a spinner says "Opening the book…" at once, and goes when the book opens.',
    async run(t) { const bad = [], BOOK = /\/assets\/kb-[\w-]+\.js|\/src\/view\/kb\.ts/;
      const pg = await t.open('/');
      const loaded = () => pg.evaluate(src => performance.getEntriesByType('resource').some(e => new RegExp(src).test(e.name)), BOOK.source);
      for (let i = 0; i < 30 && !(await loaded()); i++) await pg.waitForTimeout(200);
      if (!(await loaded())) bad.push('the book did not load in the background within 6 s of the map');
      const slow = await t.open('/', { init: () => { window.requestIdleCallback = () => 0; } });
      await slow.route(BOOK, async r => { await new Promise(f => setTimeout(f, 1200)); await r.continue(); });
      await slow.click('button.kb-open');
      if (!(await slow.waitForSelector('.busy-over .spin', { timeout: 1000 }).then(() => true, () => false))) bad.push('no spinner while the book arrives');
      else if (!((await slow.textContent('.busy-over')) ?? '').includes('Opening the book')) bad.push('the spinner has no label');
      else await slow.screenshot({ path: `.ui-check/shots/book-spinner-${t.target}.png`, clip: { x: 520, y: 300, width: 400, height: 140 } }).catch(() => {});
      if (!(await slow.waitForSelector('aside.kb:not([hidden])', { timeout: 8000 }).then(() => true, () => false))) bad.push('the book did not open once it arrived');
      if (await slow.$('.busy-over')) bad.push('the spinner stays after the book opened');
      check(!bad.length, bad.join(' · ')); } },

  { name: 'book-ch1', does: 'Open the knowledge base and, from its contents, Chapter 1 of the book: the string and the harmonic rows are drawn. Drag the string and let go: it moves, then comes to rest and nothing animates any more. Switch harmonic 2 off: its bar drops to nothing. At Beginner no marked section is drawn (F65); at Advanced the Intermediate and Advanced ones are open and the math is still folded, and opens on a click. A play button plays (the click allows the sound, nothing is logged as an error) and shows it is playing; the mute switch mutes it. "Show me on the map" closes the book on A major with the A chord picked.',
    async run(t) { const pg = await t.open('/', { init: COUNT });
      const chapter = async () => { await pg.click('button.kb-open'); await toc(pg); await pg.click('button[data-chapter="ch01"]'); await pg.waitForTimeout(150); };
      await pg.click('button[data-level=beginner]'); await chapter();
      check((await pg.textContent('.kb-page h2')).trim() === 'One string, many notes', `the chapter opens "${(await pg.textContent('.kb-page h2')).trim()}"`);
      check(await pg.$('figure[data-fig=string] svg.book-string') && await pg.$$eval('figure[data-fig=string] .book-row', e => e.length) === 8, 'the string figure, with its eight harmonics, is not drawn');
      check(await pg.$$eval('figure[data-fig=harmonic-rows] rect.book-hbar', e => e.length) === 8, 'the harmonic rows are not drawn');
      check(!(await pg.$('figure[data-fig=plate]')), 'the recorded plate is shown with no recording supplied');
      check(await pg.$$eval('details.book-sec', e => e.length === 0), 'at Beginner a section above the level is drawn (F65: hidden)');
      // pluck: drag the string down and let go
      const line = () => pg.getAttribute('figure[data-fig=string] path.book-line', 'd');
      await pg.locator('figure[data-fig=string] rect.book-grab').scrollIntoViewIfNeeded(); await pg.waitForTimeout(80);
      const g = await pg.locator('figure[data-fig=string] rect.book-grab').boundingBox();
      await pg.mouse.move(g.x + g.width * 0.3, g.y + g.height / 2); await pg.mouse.down(); await pg.mouse.move(g.x + g.width * 0.3, g.y + g.height * 0.85, { steps: 4 }); await pg.mouse.up();
      await pg.waitForTimeout(250); const a = await line(); await pg.waitForTimeout(120); const b = await line();
      check(a !== b, 'the plucked string does not move');
      await pg.waitForTimeout(5600); const r0 = await pg.evaluate(() => window.__p.raf), l0 = await line(); await pg.waitForTimeout(600);
      check(await pg.evaluate(() => window.__p.raf) === r0, 'the string still animates 6 s after the pluck');
      check(l0 === await line() && (l0.match(/ -?[\d.]+/g) || []).every(y => Math.abs(+y - 78) < 0.01), 'the string does not come to rest, straight');
      // a harmonic switched off: its bar drops to nothing
      const bar2 = () => pg.getAttribute('figure[data-fig=harmonic-rows] rect.book-hbar[data-n="2"]', 'data-v');
      check(+(await bar2()) > 0.05, `harmonic 2's bar is ${await bar2()} before it is switched off`);
      await pg.click('figure[data-fig=string] button.book-switch[aria-label="Harmonic 2"]'); await pg.waitForTimeout(80);
      check(+(await bar2()) === 0, `harmonic 2's bar is ${await bar2()} once it is off`);
      // a play button: sounds, shows it plays, and the mute holds it
      const play = pg.locator('button.book-listen[data-listen="solo-3"]'); await play.click(); await pg.waitForTimeout(200);
      check(await play.getAttribute('aria-pressed') === 'true', 'the play button does not show it is playing');
      check(await play.getAttribute('data-sounding') === 'true', 'the play button made no sound');
      check(await pg.evaluate(() => !!(window.AudioContext || window.webkitAudioContext)), 'no Web Audio');
      await play.click(); await pg.waitForTimeout(80); check(await play.getAttribute('aria-pressed') === 'false', 'a second click does not stop it');
      await pg.click('button.kb-mute'); check(await pg.getAttribute('button.kb-mute', 'aria-pressed') === 'true', 'the mute switch does not show it is on');
      check(await pg.evaluate(() => localStorage.getItem('tonnetz-book-mute')) === '1', 'the mute is not remembered');
      await play.click(); await pg.waitForTimeout(120);
      check(await play.getAttribute('aria-pressed') === 'true' && await play.getAttribute('data-sounding') === 'false', 'muted, the play button still sounds (or shows nothing)');
      await play.click(); await pg.click('button.kb-mute');
      // the level decides which layers start open
      await pg.keyboard.press('Escape'); await pg.click('button[data-level=advanced]'); await chapter();
      check(await pg.$$eval('details.book-sec', e => e.every(d => d.open === (d.dataset.mark !== 'math'))), 'at Advanced a level’s section starts closed, or the math open');
      const math = 'details.book-sec[data-mark=math]';
      await pg.click(`${math} > summary`); check(await pg.$eval(math, d => d.open), 'a math section does not open on a click');
      await pg.click(`${math} > summary`); check(!(await pg.$eval(math, d => d.open)), 'a math section does not fold');
      // Show me on the map
      await pg.click('button.book-show[data-view=map]'); await pg.waitForTimeout(250);
      check(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length), '"Show me on the map" leaves the book open');
      check(await pg.evaluate(() => location.hash) === '#9', `the map is in ${await pg.evaluate(() => location.hash)}, not A major`);
      check(await title(pg) === 'A', `the chord picked is "${await title(pg)}", not A`); } },

  // (F31, decisions 33–34)
  { name: 'layout-laptop', finding: 'F62', does: 'On a 1440×790 laptop the map and the neck share the height so that the names of the neck\'s picked notes are as large as the map\'s smallest names, and at least the readable 9px; its legend button sits right under its help mark (?), as the map\'s legend button sits under the map\'s; and the book, opened from its icon on the map, widens when its right edge is dragged, and keeps that width the next time; the book icon shows a closed book while the book is closed and an open one while it is open, and a click on it opens or closes the book, in step with Esc, the book having no ✕ of its own beside the map; its scrollbar is a slim one at its left; in its Contents tab a chapter\'s chevron unfolds the chapter\'s sections there, and a section opens in Reading.',
    async run(t) { const pg = await t.open('/?chord=Fm#0', { viewport: { width: 1440, height: 790 } }); await pg.waitForTimeout(600);
      const m = await pg.evaluate(() => {
        // (a name's height from its font's size as drawn, 1.2 of it: Chromium gives a text's box in whole pixels)
        const tall = e => (e.getBoundingClientRect().height > 0 ? parseFloat(getComputedStyle(e).fontSize) * e.getScreenCTM().d * 1.2 : 0);
        const hs = [...document.querySelectorAll('.ds-neck .sc-lab:not(.dim)')].map(tall).filter(x => x > 0);
        const b = document.querySelector('.nk-legend .lg-btn')?.getBoundingClientRect(), a = document.querySelector('.ds-marks .guide .gd-head')?.getBoundingClientRect(), d = document.querySelector('.dock')?.getBoundingClientRect();
        const mb = document.querySelector('.mapside .lg-btn')?.getBoundingClientRect(), mh = document.querySelector('.mapwrap > .guide .gd-head, .mapwrap .gd-head')?.getBoundingClientRect();
        const m0 = { mb: mb && { l: mb.left, r: mb.right, t: mb.top }, mh: mh && { l: mh.left, r: mh.right, bo: mh.bottom } };
        const mp = [...document.querySelectorAll('svg.map text:not(.sub)')].filter(e => (e.textContent ?? '').trim()).map(tall).filter(x => x > 0);
        return { lab: Math.min(...hs), map: Math.min(...mp), b: b && { l: b.left, r: b.right, t: b.top }, a: a && { l: a.left, r: a.right, bo: a.bottom }, d: d && { r: d.right }, ...m0 };
      });
      const full = await pg.evaluate(() => { const n = document.querySelector('.ds-neck'), w = document.querySelector('.dock-scale').getBoundingClientRect(), c = document.querySelector('.ds-side').getBoundingClientRect(); return n.getBoundingClientRect().width >= w.right - c.right - 72 - 3; });
      check(m.lab >= 8.5 && (full || m.lab - m.map <= 2.5 && m.map - m.lab <= 1.5), `the neck's picked notes' names are ${m.lab.toFixed(1)}px, the map's smallest ${m.map.toFixed(1)}px: not alike with width to spare, or under the readable 9px`);
      const under = (b, h) => b && h && b.t >= h.bo && b.t - h.bo < 20 && b.l < h.r && b.r > h.l;
      check(under(m.b, m.a), `the neck's legend button is not right under the neck's help mark: ${JSON.stringify({ b: m.b, a: m.a })}`);
      check(await pg.$eval('.ds-both', g => [...g.querySelectorAll('button')].some(b => b.textContent.trim() === 'Fingers')), 'Fingers is not with what holds for both chords (F182)');
      check(m.mb.l > m.mh.r && m.mb.l < m.mh.r + 20 && Math.abs(m.mb.t + 34 - m.mh.bo) < 3, `the map's legend button is not right beside the map's help mark: ${JSON.stringify({ b: m.mb, h: m.mh })}`);
      check(!(await pg.isVisible('.mapwrap > .bk-btn')), 'beside its tab the book has an icon on the map too (F225)');
      await pg.click('[data-tab=book]'); await pg.waitForSelector('html.kb-tabbed'); await pg.waitForTimeout(300);
      // in Contents, a chapter's chevron unfolds its sections there; a section opens in Reading
      await pg.click('.kb-tab:has-text("Contents")'); await pg.waitForTimeout(120);
      await pg.evaluate(() => { const l = document.querySelector('.kb-list'), r = l.querySelector('.kb-ch[data-chapter="ch03"]'); l.scrollTop += r.getBoundingClientRect().top - l.getBoundingClientRect().top - 40; });
      const st0 = await pg.$eval('.kb-list', l => l.scrollTop);
      await pg.click('.kb-list .kb-ch[data-chapter="ch03"] .kb-fold'); await pg.waitForTimeout(150);
      check(Math.abs(await pg.$eval('.kb-list', l => l.scrollTop) - st0) < 2, 'unfolding a chapter in Contents scrolled the list');
      check(await pg.isVisible('.kb-list') && await pg.$eval('.kb-list .kb-ch[data-chapter="ch03"]', b => b.getAttribute('aria-expanded')) === 'true', 'a chapter\'s chevron in Contents left the tab or did not unfold it');
      const sec = pg.locator('.kb-list .kb-ch[data-chapter="ch03"] + .kb-secs .kb-sec').first(); check(await sec.count(), 'the unfolded chapter shows no sections');
      await sec.click(); await pg.waitForTimeout(250);
      check(await pg.isVisible('.kb-page') && (await pg.textContent('.kb-page h2'))?.trim().length, 'a section clicked in Contents does not open in Reading');
      check(!(await pg.isVisible('aside.kb .x-close')), 'the book in the panel has a ✕ of its own: it folds with the panel (F66)');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
      check(!(await pg.isVisible('aside.kb')) && await pg.isVisible('.rightcol.folded [data-tab=book] svg'), 'Esc does not fold the book away with the panel, its tab left on the rail'); } },

  { name: 'demo-leaves-nothing', finding: 'F369', does: 'In A minor add E and then E7 from the map: E7 is 020100, its low E the same as E\'s. Run the demo till the new shape of E7 is in its song: it is 022130, on the same low E, so that the bass still walks down A G F E. Close the demo and add E and E7 from the map: E7 is 020100.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#9m', { viewport: { width: 1440, height: 900 } }), wait = ms => pg.waitForTimeout(ms); await wait(600); await pg.click('button[data-level=intermediate]');
      if (!await pg.locator('.composer .cbar').isVisible().catch(() => false)) await pg.click('[data-dock=composer]'); await wait(200);
      const grips = () => pg.$$eval('.cslot[role=option]', e => e.map(b => `${b.dataset.name} ${b.dataset.grip}`)), put = async n => { await type(pg, n); await wait(350); await pg.locator('svg.map .addb').first().click(); await wait(300); }, E = 'E 0 2 2 1 0 0', E7 = 'E7 0 2 0 1 0 0';
      await put('E'); await put('E7'); say((await grips()).join('; ') === `${E}; ${E7}`, `before the demo: ${(await grips()).join('; ')}`);
      // (the demo's own part with E7, done as the user does it there)
      await pg.click('.demo-go'); await wait(1300); const until = x => pg.waitForFunction(x => document.querySelector('.tour').textContent.includes(x), x, { timeout: 9000 }), tri = async () => { const c = await pg.evaluate(() => { const p = document.querySelector('.tour-glow polygon'), v = p.points, m = p.getScreenCTM(); return [m.a * (v[0].x + v[1].x + v[2].x) / 3 + m.e, m.d * (v[0].y + v[1].y + v[2].y) / 3 + m.f]; }); await pg.mouse.click(...c); await wait(900); };
      await until('Click E.'); await wait(1200); await tri(); await pg.click('svg.map .addb.tour-lit'); await until('Space bar'); await pg.click('.cbar button.play'); await until('Hit the Road Jack'); await wait(1200); await tri(); await until('fell to G'); await pg.click('.tour >> text=Make it E7'); await until('Chord/Note'); await wait(300); await pg.click('[data-tab=pick]'); await until('Click Am'); await wait(400); await pg.locator('.panel .mrow').first().click(); await until('press Transition'); await wait(400); await pg.locator('.dock-neck button', { hasText: /^Transition$/ }).click(); await until('beside its name'); await wait(400); await pg.click('.dock-neck .pc-open[aria-label^="E7:"]'); await until('Pick another'); await wait(400); await pg.click('.chord-card .tour-lit'); await until('How would the song sound'); await wait(300); await pg.click('.dock-neck .swapin'); await until('Play it again'); { const g = (await grips()).at(-1); say(g === 'E7 0 2 2 1 3 0', `the demo put in ${g}`); }
      await pg.click('.tour .x-close'); await wait(400); await pg.keyboard.press('Escape'); await pg.locator('.cslot[role=option]').nth(0).click(); await wait(200); const n = (await grips()).length; await put('E'); await put('E7'); const all = await grips(); say(all.length === n + 2 && all.slice(0, 2).join('; ') === `${E}; ${E7}`, `after the demo: ${all.join('; ')}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'popups-on-top', finding: 'F368', does: 'With a long song in the Composer that changes key (its key bar, its scrollbar, and its marker under the neck\'s cards), a chord picked and the right panel open, at two window sizes, in one long row and in rows: open every window that floats, one after another: the help and the legend of the map and of the neck, a chord\'s window on the neck, its words in full, the Compare list, the colors, the Composer\'s songs, strum and More, a chord\'s menu there, the capo, the version, and each ⓘ. Nothing of the app lies over any part of it, each is whole in the window, and each has a layer of its own, so that Safari draws no scrollbar over it.',
    async run(t) { const bad = [], x4 = s => Array(4).fill(s).join('_'), row = `${x4('G_Cadd9_Em7_D')}_${x4('Gm_Cm7_F_Bb')}`;
      for (const [w, h] of [[1280, 720], [1440, 900]]) for (const rows of [false, true]) { const at = `${w}${rows ? ' in rows' : ''}`, pg = await t.open(`/?row=${row}&chord=C#7`, { viewport: { width: w, height: h } }), wait = ms => pg.waitForTimeout(ms); await wait(700); await pg.click('button[data-level=intermediate]'); await wait(250);
        if (rows) { await pg.click('.cbar [aria-label="In rows, as on a page"]'); await wait(300); }
        // (what is found at each point of it, with nothing let through: even what takes no click is seen)
        const over = sel => pg.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); if (!e) return 'it does not open'; const st = document.createElement('style'); st.textContent = '*, *::before, *::after { pointer-events: auto !important; }'; document.head.append(st);
          const r = e.getBoundingClientRect(), hit = new Map(); for (let y = r.top + 4; y < r.bottom - 4; y += 3) for (let x = r.left + 6; x < r.right - 6; x += 9) { const o = document.elementFromPoint(x, y); if (o && !e.contains(o)) { const n = `${o.tagName.toLowerCase()}.${String(o.className?.baseVal ?? o.className).split(' ').join('.')}`; if (!hit.has(n)) hit.set(n, `${Math.round(x)},${Math.round(y)}`); } } st.remove();
          const out = []; if (hit.size) out.push(`under ${[...hit].slice(0, 3).map(([n, p]) => `${n} at ${p}`).join(', ')}`); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`cut off by the window: ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); if (!/transform/.test(getComputedStyle(e).willChange)) out.push('it has no layer of its own'); return out.join('; '); }, sel);
        const see = async (what, open, sel) => { try { await open(); } catch (e) { bad.push(`${at}, ${what}: cannot be opened (${String(e.message).split('\n')[0]})`); return; } await wait(220); const o = await over(sel); if (o) { bad.push(`${at}, ${what}: ${o}`); await pg.screenshot({ path: `.ui-check/shots/on-top-${what.replace(/[^a-z]+/gi, '-')}-${w}${rows ? 'r' : ''}-${t.target}.png` }); } await pg.keyboard.press('Escape'); await wait(120); }, press = q => () => pg.locator(q).first().click({ timeout: 2500 });
        // (the marker, which stands over everything in the Composer, under the neck's cards: on the chord that lies there)
        const under = async () => { await pg.locator('.ds-marks .guide .gd-head').click(); await wait(150); const i = await pg.evaluate(() => { const r = document.querySelector('.ds-marks .guide .gd-body').getBoundingClientRect(); return [...document.querySelectorAll('.cslot[role=option]')].find(b => { const q = b.getBoundingClientRect(); return q.left > r.left + 12 && q.left < r.right - 12 && q.top < r.bottom && q.bottom > r.top; })?.dataset.i; }); await pg.keyboard.press('Escape'); if (i === undefined) { if (!rows) bad.push(`${at}: no chord lies under the neck's help`); return; } await pg.locator(`.cslot[data-i="${i}"]`).first().click(); await wait(250); }; await under();
        await see('the map’s help', press('.mapwrap > .guide .gd-head'), '.mapwrap > .guide .gd-body'); await see('the map’s legend', press('.mapside .lg-btn'), '.mapside .legend'); await see('the neck’s help', press('.ds-marks .guide .gd-head'), '.ds-marks .guide .gd-body'); await see('the neck’s legend', press('.nk-legend .lg-btn'), '.nk-legend .nk-card');
        await see('a chord’s window', press('.dock-neck .pc-open'), '.card-host'); if (await pg.locator('.nk-more:visible').count()) await see('the neck’s words in full', press('.nk-more'), '.nk-note.open .ds-what'); await see('the colors', press('.dist-more, [aria-controls=dist-menu], .colors [aria-haspopup]'), '.dist-menu');
        await see('the songs', press('.cbar .csongs'), '.cmenu'); await see('the strum', press('.cbar .cstrum'), '.cmenu'); await see('More', press('.cbar [aria-label^="More"]'), '.cmenu'); await see('a chord’s menu', () => pg.locator('.cslot[role=option]').nth(1).click({ button: 'right', timeout: 2500 }), '.ctx-menu'); await see('the version', press('.ver'), '.ver-card');
        await see('the capo', press('.dock-neck button:has-text("No capo")'), '.ctx-menu, .cmenu');
        await pg.locator('.ds-tabs button', { hasText: 'Scale' }).click(); await wait(200); await see('Compare', press('.ds-compare'), '.ctx-menu');
        const n = await pg.locator('button.info:visible, .info:visible').count(); for (let i = 0; i < n; i++) { const b = pg.locator('button.info:visible, .info:visible').nth(i), box = await b.boundingBox().catch(() => null); if (!box || box.y < 0 || box.y > h - 10) continue; await see(`ⓘ ${i + 1}`, () => b.click({ timeout: 2500 }), '.info-pop'); }
        await pg.close(); }
      check(!bad.length, bad.join(' | ')); } },
  { name: 'safari-sound', finding: 'F373, F275', does: 'In Safari the map\'s help card ends with one line: no sound? quit Safari and open it again. In another browser the line is not there, nor is it in the neck\'s card.',
    async run(t) { const pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(400); const bad = [];
      await pg.click('.mapwrap > .guide .gd-head'); await pg.waitForTimeout(200);
      const on = await pg.evaluate(() => { const e = document.querySelector('.mapwrap > .guide .gd-sound'), r = e?.getBoundingClientRect(), b = document.querySelector('.mapwrap > .guide .gd-body').getBoundingClientRect(); return { said: e?.textContent ?? '', seen: !!r && r.height > 0 && r.bottom <= b.bottom + 1, neck: !!document.querySelector('.ds-marks .gd-sound') }; });
      const safari = t.target === 'webkit';
      if (safari ? !(on.seen && on.said === 'No sound in Safari? Quit Safari and open it again.') : on.said) bad.push(`${t.target}: the map's help card says "${on.said}"${on.seen ? '' : ', out of sight'}`);
      if (on.neck) bad.push('the line is in the neck\'s card too');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'popups', finding: 'F66, F78, F83', does: 'A move\'s card on the map is in the same color as every other card. The map\'s help mark (?), the neck\'s, the map\'s legend and the neck\'s legend each open a card from their button, closed at first: the button closes it again, and so do a click elsewhere and Esc. With the book open and a legend open, Esc closes the legend first and then folds the panel with the book. A help card\'s topic and an ⓘ\'s "More in the book" open the book in the panel\'s Book tab, as the tab does (F78, F225). A help card closes once its link has opened the book, so one Esc then folds the book away.',
    async run(t) { const pg = await t.open('/?chord=G#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(500); const bad = [];
      const kinds = [['the map\'s help', '.mapwrap > .guide .gd-head', '.mapwrap > .guide .gd-body'], ['the neck\'s help', '.ds-marks .guide .gd-head', '.ds-marks .guide .gd-body'],
        ['the map\'s legend', '.mapside .lg-btn', '.mapside .legend'], ['the neck\'s legend', '.nk-legend .lg-btn', '.nk-legend .nk-card']];
      const shown = sel => pg.evaluate(sel => { const e = document.querySelector(sel); return !!e && !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; }, sel);
      // (a click that cannot land says where, and what is in the way)
      const tap = (name, sel) => pg.click(sel, { timeout: 2500 }).catch(e => { bad.push(`${name}: ${sel} cannot be clicked (${String(e.message).split('\n').filter(l => /intercept|not visible|waiting/.test(l)).slice(-1)[0] ?? ''})`); });
      for (const [name, btn, card] of kinds) {
        if (await shown(card)) bad.push(`${name}: open at first`);
        await tap(name, btn); await pg.waitForTimeout(120); if (!(await shown(card))) { bad.push(`${name}: its button does not open it`); continue; }
        await tap(name, btn); await pg.waitForTimeout(120); if (await shown(card)) bad.push(`${name}: its button does not close it`);
        await tap(name, btn); await pg.waitForTimeout(120); await pg.mouse.click(720, 12); await pg.waitForTimeout(120); if (await shown(card)) bad.push(`${name}: a click elsewhere does not close it`);
        await tap(name, btn); await pg.waitForTimeout(120); await pg.keyboard.press('Escape'); await pg.waitForTimeout(120); if (await shown(card)) bad.push(`${name}: Esc does not close it`);
      }
      // (the legend open, the book opened from the keyboard: its tab focused, Enter)
      await tap('the neck\'s legend', '.nk-legend .lg-btn'); await pg.waitForTimeout(120); await pg.focus('[data-tab=book]'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
      if (await shown('.nk-legend .nk-card')) bad.push('with the book open, Esc does not close the legend');
      if (await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length)) bad.push('Esc closed the book with a legend open: the legend goes first');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
      if (!(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length))) bad.push('the second Esc does not close the book');
      // the book opened from a help card's link: the card closes, so one Esc closes the book (it took two, the card
      // lying hidden under the book)
      await pg.click('.mapwrap > .guide .gd-head'); await pg.waitForTimeout(150); await pg.locator('.mapwrap .gd-links .kb-term').first().click(); await pg.waitForTimeout(400);
      if (await shown('.mapwrap > .guide .gd-body')) bad.push('a help card stays open once its link has opened the book');
      // (opened from a help card's topic, the book is in its tab: never the old drawer from the right edge, F78)
      const how = () => pg.evaluate(() => { const c = document.documentElement.classList; return !document.querySelector('aside.kb').getClientRects().length ? 'closed' : c.contains('kb-tabbed') && !c.contains('kb-on') ? 'its tab' : 'the drawer'; });
      { const h = await how(); if (h !== 'its tab') bad.push(`a help card's topic opens the book as ${h}, not in its tab`); }
      await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !document.querySelector('aside.kb').getClientRects().length, null, { timeout: 3000 }).catch(() => {});      // (one press; a busy machine may take a while to draw it)
      if (!(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length))) bad.push('opened from a help card\'s link, the book does not close on one Esc');
      // and from an ⓘ's "More in the book" alike
      await pg.locator('button.info:visible').first().click({ timeout: 3000 }).catch(() => bad.push('no ⓘ to click')); await pg.waitForTimeout(150); await pg.click('.info-pop .info-more', { timeout: 3000 }).catch(() => bad.push('no ⓘ with More in the book')); await pg.waitForTimeout(400);
      { const h = await how(); if (h !== 'its tab') bad.push(`an ⓘ's More opens the book as ${h}, not in its tab`); }
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
      // the map's legend button stays put as its card opens and closes, by its button or Esc (it jumped 214px left
      // when the card closed: placed by its left edge, for the card's width)
      const lb = () => pg.evaluate(() => { const r = document.querySelector('.mapside .lg-btn').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
      const lb0 = await lb(); await tap('the map\'s legend', '.mapside .lg-btn'); await pg.waitForTimeout(150); const lb1 = await lb();
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); const lb2 = await lb();
      if (String(lb0) !== String(lb1) || String(lb0) !== String(lb2)) bad.push(`the map's legend button moves: ${lb0} closed, ${lb1} open, ${lb2} after Esc`);
      // (F83) a move's card is in the theme's card color, as every other card: the legend's
      const pm = await t.open('/?chord=Em', { viewport: { width: 1440, height: 900 } }); await pm.locator('[data-move]:visible').first().click(); await pm.waitForTimeout(200);
      { const [mv, card] = await pm.evaluate(() => ['.line-card', '.mapside .legend'].map(q => { const e = document.querySelector(q); return e ? getComputedStyle(e).backgroundColor : ''; }));
        if (!mv || mv !== card) bad.push(`the move's card is ${mv || 'not shown'}, the other cards ${card}`); }
      check(!bad.length, bad.join(' · ')); } },

  { name: 'move-card', finding: 'F101', does: 'Pick Em in C and show a move: its card opens at the top right of the map\'s free part, left of the floating panel and under the zoom buttons, no more than 350 px wide and 196 high. Fold it with its chevron: only the move\'s name is left, the chevron has not moved. Drag it by its head: it goes along. Show another move: its card is folded too, in the same place. Reload: still folded. Open it again: the diagram is back, whole inside the map.',
    async run(t) { const bad = [], pg = await t.open('/?chord=Em#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(400);
      const show = async i => { await pg.locator('aside.panel [data-move]:visible').nth(i).click(); await pg.waitForTimeout(500); };
      const at = () => pg.evaluate(() => { const R = q => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.left, y: r.top, b: r.bottom, r: r.right, h: r.height }; };
        return { card: R('.line-card'), fold: R('.lc-fold'), map: R('.mapwrap'), panel: R('.rightcol'), dia: !!document.querySelector('.line-card svg.line-diagram')?.getClientRects().length, name: document.querySelector('.line-card .lc-head b')?.textContent }; });
      await show(0); const a = await at(); if (!a.dia) bad.push('the card opens without its diagram');
      if (Math.abs(a.panel.x - a.card.r - 10) > 2 || Math.abs(a.card.y - a.map.y - 56) > 3) bad.push(`the card opens ${Math.round(a.panel.x - a.card.r)}px from the panel, ${Math.round(a.card.y - a.map.y)} from its top`);
      if (a.card.r - a.card.x > 350 || a.card.h > 196) bad.push(`the card is ${Math.round(a.card.r - a.card.x)} by ${Math.round(a.card.h)}`);
      await pg.click('.lc-fold'); await pg.waitForTimeout(100); const b = await at();
      if (b.dia || b.card.h > 50) bad.push(`folded, the card is ${Math.round(b.card.h)}px high`);
      if (Math.hypot(b.fold.x - a.fold.x, b.fold.y - a.fold.y) > 1.5) bad.push('the chevron moves as the card folds');
      await pg.mouse.move(b.card.x + 80, b.card.y + 18); await pg.mouse.down(); await pg.mouse.move(b.card.x - 120, b.card.y + 98, { steps: 6 }); await pg.mouse.up(); const c = await at();
      if (Math.abs(b.card.x - c.card.x - 200) > 2 || Math.abs(c.card.y - b.card.y - 80) > 2) bad.push(`folded, a drag of 200, 80 moves it ${Math.round(b.card.x - c.card.x)}, ${Math.round(c.card.y - b.card.y)}`);
      await show(1); const d = await at(); if (d.dia || d.name === a.name || Math.abs(d.card.y - c.card.y) > 2) bad.push('the next move does not keep the card folded and in place');
      await pg.reload(); await pg.waitForTimeout(500); await show(0); if ((await at()).dia) bad.push('after a reload the card is not folded');
      await pg.click('.lc-fold'); await pg.waitForTimeout(100); const e = await at();
      if (!e.dia || e.card.b > e.map.b + 1 || e.card.y < e.map.y - 1) bad.push('opened again, the card is not whole inside the map');
      check(!bad.length, bad.join('; ')); } },

  { name: 'map-drag-release', finding: 'F71', does: 'Press the mouse on the map, move it a little (less than a drag) and release it over the header, off the map: moving the mouse over the map afterwards, with no button down, does not move the map. A real drag still moves it.',
    async run(t) { const pg = await t.open('/?chord=C#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(400);
      const vb = () => pg.evaluate(() => document.querySelector('svg.map').getAttribute('viewBox'));
      const r = await pg.evaluate(() => { const b = document.querySelector('svg.map').getBoundingClientRect(); return [b.left + b.width * 0.6, b.top + 60]; });
      const v0 = await vb();
      await pg.mouse.move(r[0], r[1]); await pg.mouse.down(); await pg.mouse.move(r[0] + 2, r[1] + 2); await pg.mouse.move(r[0], 30); await pg.mouse.up();
      await pg.mouse.move(r[0], r[1] + 40, { steps: 8 }); await pg.mouse.move(r[0] + 120, r[1] + 80, { steps: 8 }); await pg.waitForTimeout(150);
      const v1 = await vb();
      check(v1 === v0, `with no button down, moving the mouse over the map moves it (${v0} → ${v1}): a release off the map was missed`);
      await pg.mouse.move(r[0], r[1] + 60); await pg.mouse.down(); await pg.mouse.move(r[0] + 80, r[1] + 100, { steps: 8 }); await pg.mouse.up(); await pg.waitForTimeout(150);
      check((await vb()) !== v1, 'a real drag no longer moves the map'); } },

  { name: 'map-copies', finding: 'F87, F96', does: 'In C, the map holds Dm three times, as the whole torus does. Pick one: that one is outlined, with one set of P, L and R badges. Point at it: it lights, alone. Show its move to G: one G is marked, the one that shares its D, and the arrows go to it, not across the map. Pick the note D: one ring, on the D picked, and so in the Blues view. On the circle of fifths a chord picked is outlined in both its places, outside and inside. Whatever lights has its name (F88): at Beginner every copy is named; E♭m7 typed in C is drawn with all four of its notes named.',
    async run(t) { const bad = [], pg = await t.open('/', { viewport: { width: 1600, height: 1000 } }); await pg.waitForTimeout(500);
      const triIs = (g, nm) => [...g.querySelectorAll('text')].some(x => x.textContent.replace(/ \(.*\)$/, '') === nm);
      const inPage = `window.__tris = nm => [...document.querySelectorAll('svg.map g.tri')].filter(g => (${triIs})(g, nm));
        window.__notes = nm => [...document.querySelectorAll('svg.map g.note')].filter(g => [...g.querySelectorAll('text')].some(x => x.textContent.replace(/ \\(.*\\)$/, '') === nm));`;
      await pg.evaluate(inPage);
      const clickTri = nm => pg.evaluate(nm => window.__tris(nm).find(g => !g.classList.contains('rep')).dispatchEvent(new MouseEvent('click', { bubbles: true })), nm);
      const lines = () => pg.$$eval('svg.map g.sel line', e => e.map(x => [x.getAttribute('stroke'), x.getAttribute('stroke-opacity')].join()));
      const dms = await pg.evaluate(() => window.__tris('Dm').length); if (dms !== 3) bad.push(`C: ${dms} Dm triangles drawn, not 3`);
      await clickTri('Dm'); await pg.waitForTimeout(200);
      const l = await lines(); if (l.length !== 3 || new Set(l).size !== 1) bad.push(`Dm picked: ${l.length} outline edges in ${new Set(l).size} looks, not 3 in one (the triangle picked)`);
      const badges = await pg.$$eval('svg.map g.badges .badge', e => e.length); if (badges !== 3) bad.push(`Dm picked: ${badges} badges, not one set of 3`);
      // pointing at the chord: a real mouse, on its name
      const at = await pg.evaluate(() => { const b = window.__tris('Dm').find(g => !g.classList.contains('rep')).querySelector('text').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      await pg.mouse.move(at[0], at[1]); await pg.waitForTimeout(100);
      const lit = await pg.$$eval('svg.map g.tri.hov', e => e.length); if (lit !== 1) bad.push(`pointing at Dm lights ${lit} triangles, not the one pointed at`);
      await pg.mouse.move(5, 5); await pg.waitForTimeout(100);
      if (await pg.$$eval('svg.map .hov', e => e.length)) bad.push('the light stays after the mouse has left');
      await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(300);
      const mv = await pg.evaluate(() => { const o = document.querySelector('svg.map g.trans-base'), s = [...document.querySelectorAll('svg.map g.sel line')];
        const x = s.slice(0, 3).flatMap(e => [+e.getAttribute('x1'), +e.getAttribute('x2')]), edge = Math.max(...s.slice(0, 3).map(e => Math.hypot(e.x2.baseVal.value - e.x1.baseVal.value, e.y2.baseVal.value - e.y1.baseVal.value)));
        return { tris: o.querySelectorAll('polygon').length, edge, arrows: [...document.querySelectorAll('svg.map g.trans path')].filter(p => p.getAttribute('marker-end')).map(p => { const n = p.getAttribute('d').match(/-?[\d.]+(e-?\d+)?/g).map(Number); return Math.hypot(n[4] - n[0], n[5] - n[1]); }) }; });
      if (mv.tris !== 2) bad.push(`Dm → G: ${mv.tris} triangles tinted, not one Dm and one G`);
      if (mv.arrows.length !== 2 || mv.arrows.some(a => a > 1.6 * mv.edge)) bad.push(`Dm → G: arrows ${mv.arrows.map(a => (a / mv.edge).toFixed(1)).join(', ')} edges long: not to the G next to it`);
      const ds = where => pg.evaluate(() => { const n = window.__notes('D'); (n.find(g => !g.classList.contains('rep')) ?? n[0]).querySelector('circle[pointer-events=all]').dispatchEvent(new MouseEvent('click', { bubbles: true })); return n.length; })
        .then(async n => { await pg.waitForTimeout(250); const k = await pg.$$eval('svg.map g.sel circle', e => e.length); if (n < 2 || k !== 1) bad.push(`${where}: the note D picked rings ${k} of the map's ${n}, not the one picked`); });
      await ds('C');
      await pg.click('button.toggle[data-circle]'); await pg.waitForFunction(() => document.querySelectorAll('svg.map g.tri').length === 72 && /^Circle/.test(document.querySelector('svg.map').getAttribute('aria-label')) && !document.querySelector('.map.circling'), null, { timeout: 15000 }); await pg.waitForTimeout(500);
      await clickTri('F'); await pg.waitForTimeout(200);
      const c = await lines(); if (c.length !== 3) bad.push(`on the circle, F picked: ${c.length} outline edges, not 3 (the one picked)`);
      const bl = await t.open('/?view=blues', { viewport: { width: 1600, height: 1000 } }); await bl.waitForTimeout(500); await bl.evaluate(inPage);
      const b = await bl.evaluate(() => { const n = window.__notes('D'); n.find(g => !g.classList.contains('rep')).querySelector('circle[pointer-events=all]')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return n.length; });
      await bl.waitForTimeout(300); const k = await bl.$$eval('svg.map g.sel circle', e => e.length); if (b < 2 || k !== 1) bad.push(`Blues in A: the note D picked rings ${k} of the map's ${b}, not the one picked`);
      // whatever is lit is named (F88)
      const bg = await t.open('/', { viewport: { width: 1600, height: 1000 }, level: 'beginner' }); await bg.click('button:text-is("Beginner")'); await bg.waitForTimeout(400); await bg.evaluate(inPage);
      const blank = await bg.$$eval('svg.map g.tri, svg.map g.note', gs => gs.filter(g => ![...g.querySelectorAll('text')].some(x => getComputedStyle(x).display !== 'none' && x.textContent.trim())).length);
      if (blank) bad.push(`Beginner: ${blank} chords or notes on the map with no name`);
      const eb = await t.open('/', { viewport: { width: 1600, height: 1000 } }); await eb.fill('#chord-in', 'Ebm7'); await eb.waitForTimeout(400);
      const four = await eb.evaluate(() => { const ends = [...document.querySelectorAll('svg.map g.pick line')].flatMap(l => [[+l.getAttribute('x1'), +l.getAttribute('y1')], [+l.getAttribute('x2'), +l.getAttribute('y2')]]), rings = [...new Map(ends.map(q => [q.map(v => v.toFixed(2)).join(), q])).values()], notes = [...document.querySelectorAll('svg.map g.note')];
        return rings.map(([x, y]) => notes.find(g => { const c = g.querySelector('circle'); return Math.hypot(+c.getAttribute('cx') - x, +c.getAttribute('cy') - y) < 0.01; })?.textContent.trim() || [...document.querySelectorAll('svg.map g.pick text.past')].map(e => e.textContent).join(' ')); });
      if (four.length < 4 || four.some(x => !x)) bad.push(`E♭m7 in C: its notes on the map read "${four.join(', ')}", not four names`);
      check(!bad.length, bad.join('; ')); } },

  { name: 'full-torus', finding: 'F89, F96, F97', does: 'The map is the whole torus, 12 notes across and 3 bands up, 72 triangles, every one named, at Beginner too. Pick Dm: that one copy is outlined, with its P, L and R; the move to G is drawn once, from it. Drag the map sideways more than two full turns, then up and down more than two: there is always a whole torus round the view, Dm still picked and its move still shown, and no redraw is slow. D♭7 → C stands on the tritone it shares: D♭ straight above C, the line of minor 3rds drawn. Pick a copy: it is picked where it is. Another key, and the circle of fifths and back, all work. In the Blues view the three chords stay whole on the torus wherever it is dragged.',
    async run(t) { const bad = [], pg = await t.open('/?chord=Dm#0', { viewport: { width: 1600, height: 1000 } }); await pg.waitForTimeout(600);
      const look = () => pg.evaluate(() => { const vb = document.querySelector('svg.map').getAttribute('viewBox').split(' ').map(Number), ts = [...document.querySelectorAll('svg.map g.tri')];
        const xs = [...document.querySelectorAll('svg.map g.note circle')].map(c => +c.getAttribute('cx'));
        return { tris: ts.length, blank: ts.filter(g => ![...g.querySelectorAll('text')].some(x => getComputedStyle(x).display !== 'none' && x.textContent.trim())).length,
          sel: document.querySelectorAll('svg.map g.sel line').length / 3, badges: document.querySelectorAll('svg.map g.badges .badge').length, arrows: [...document.querySelectorAll('svg.map g.trans path')].filter(p => p.getAttribute('marker-end')).length,
          off: (vb[0] + vb[2] / 2 - (Math.min(...xs) + Math.max(...xs)) / 2) / 1.585, x: vb[0], title: document.querySelector('.panel')?.textContent.slice(0, 2) }; });
      const say = (what, v, want) => { for (const k in want) if (v[k] !== want[k]) bad.push(`${what}: ${k} ${v[k]}, not ${want[k]}`); };
      say('Dm picked', await look(), { tris: 72, blank: 0, sel: 1, badges: 3 });
      await pg.click('[data-move="out|G"]'); await pg.waitForTimeout(250); say('Dm → G', await look(), { sel: 1, arrows: 2 });
      const x0 = (await look()).x; await pg.evaluate(() => { window.__slow = 0; const o = new PerformanceObserver(l => l.getEntries().forEach(e => { window.__slow = Math.max(window.__slow, e.duration); })); try { o.observe({ type: 'longtask' }); } catch {} });
      for (let i = 0; i < 6; i++) { await pg.mouse.move(700, 560); await pg.mouse.down(); await pg.mouse.move(150, 560, { steps: 25 }); await pg.mouse.up(); await pg.waitForTimeout(60);
        const v = await look(); if (Math.abs(v.off) > 1.6) bad.push(`dragged ${i + 1}: the torus drawn is ${v.off.toFixed(1)} fifths off the view`); if (v.sel !== 1 || v.arrows !== 2 || v.tris !== 72) bad.push(`dragged ${i + 1}: ${v.tris} triangles, ${v.sel} outlined, ${v.arrows} arrows`); }
      const turns = ((await look()).x - x0) / (12 * 1.585); if (Math.abs(turns) < 2) bad.push(`six drags went ${turns.toFixed(1)} turns, not over two`);
      // up and down, more than two turns (three rows each)
      const row = () => pg.evaluate(() => { const vb = document.querySelector('svg.map').getAttribute('viewBox').split(' ').map(Number), r = document.querySelector('svg.map').getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect();
        const ys = [...document.querySelectorAll('svg.map g.note circle')].map(c => +c.getAttribute('cy')), h = (Math.max(...ys) - Math.min(...ys)) / 3, s = vb[3] / r.height, mid = vb[1] + (d.top - r.top) / 2 * s;
        return { y: vb[1] / h, off: (mid - (Math.min(...ys) + Math.max(...ys)) / 2) / h }; });
      const y0 = (await row()).y;
      for (let i = 0; i < 12; i++) { await pg.mouse.move(420, 240); await pg.mouse.down(); await pg.mouse.move(420, 520, { steps: 15 }); await pg.mouse.up(); await pg.waitForTimeout(60);
        const v = await look(), q = await row(); if (Math.abs(q.off) > 1.1) bad.push(`dragged down ${i + 1}: the torus drawn is ${q.off.toFixed(1)} rows off the view`); if (v.sel !== 1 || v.arrows !== 2 || v.tris !== 72) bad.push(`dragged down ${i + 1}: ${v.tris} triangles, ${v.sel} outlined, ${v.arrows} arrows`); }
      const rows = Math.abs((await row()).y - y0); if (rows < 6) bad.push(`twelve drags went ${rows.toFixed(1)} rows, not two turns`);
      const slow = await pg.evaluate(() => window.__slow); if (slow > 120) bad.push(`a redraw while dragging took ${Math.round(slow)}ms`);
      // a copy is picked where it is, no arrow to another (once the last drag's glide has come to rest)
      await pg.waitForTimeout(1500);
      const at = await pg.evaluate(() => { const m = document.querySelector('.mapwrap').getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect();
        for (const g of document.querySelectorAll('svg.map g.tri.rep')) { if (!/^[A-G]m$/.test(g.textContent.trim()) || g.textContent.trim() === 'Dm') continue; const b = g.querySelector('text').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
          if (x > m.left + 20 && x < m.right - 20 && y > m.top && y < d.top && g.contains(document.elementFromPoint(x, y))) return [x, y, g.textContent.trim()]; } return null; });
      if (!at) bad.push('no copy of a minor chord in view to click'); else await pg.mouse.click(at[0], at[1]); await pg.waitForTimeout(250);
      const am = await look(); if (am.sel !== 1 || am.title !== at?.[2] || await pg.$$eval('svg.map .map-link', e => e.length)) bad.push(`a copy of ${at?.[2]} clicked: panel "${am.title}", ${am.sel} outlined`);
      await pg.click('header button[data-r="4"][data-k=""]'); await pg.waitForTimeout(1200); const e = await look(); if (e.tris !== 72 || Math.abs(e.off) > 1.6) bad.push(`E major: ${e.tris} triangles, ${e.off.toFixed(1)} fifths off the view`);
      if (!(await pg.evaluate(() => /E \(I\)/.test(document.querySelector('svg.map').textContent)))) bad.push('E major: no E (I) on the torus');
      await pg.click('button[data-circle]'); await pg.waitForFunction(() => document.querySelectorAll('svg.map g.tri').length === 72 && /^Circle/.test(document.querySelector('svg.map').getAttribute('aria-label')) && !document.querySelector('.map.circling'), null, { timeout: 15000 }).catch(() => bad.push('the circle of fifths does not open from the torus')); await pg.waitForTimeout(400);
      await pg.click('button[data-circle]'); await pg.waitForFunction(() => document.querySelectorAll('svg.map g.tri').length === 72 && /^Neigh/.test(document.querySelector('svg.map').getAttribute('aria-label')) && !document.querySelector('.map.circling'), null, { timeout: 15000 }).catch(() => bad.push('the circle does not go back to the map')); await pg.waitForTimeout(900);
      const tt = await t.open('/?chord=C#0', { viewport: { width: 1600, height: 1000 } }); await tt.click('button[data-level="advanced"]'); await tt.waitForTimeout(500); await openLists(tt); await tt.click('[data-move="in|D♭7"]'); await tt.waitForTimeout(300);
      const s = await tt.evaluate(() => { const rings = [...document.querySelectorAll('svg.map g.trans circle')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]).sort((a, b) => a[1] - b[1]), line = document.querySelector('svg.map .tt-line');
        const sel = [...document.querySelectorAll('svg.map g.sel line')].flatMap(l => [[+l.getAttribute('x1'), +l.getAttribute('y1')], [+l.getAttribute('x2'), +l.getAttribute('y2')]]);
        return { line: !!line, over: rings.filter(r => sel.some(q => Math.abs(q[0] - r[0]) < 0.01 && q[1] - r[1] > 2)).length }; });
      if (!s.line || s.over < 3) bad.push(`D♭7 → C: ${s.over} of its notes straight above C's, the shared line ${s.line ? 'drawn' : 'missing'}`);
      // the band marks the substitute's own tritone, its 3rd to its 7th, and no other chord's (F108); from G7 to D♭7, both chords'
      const band = () => tt.evaluate(() => { const l = document.querySelector('svg.map .tt-line'); if (!l) return null; const ps = l.getAttribute('points').trim().split(/\s+/).map(q => q.split(',').map(Number)), rings = [...document.querySelectorAll('svg.map g.trans circle')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
        const on = q => rings.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 0.01); return { n: ps.length, ends: on(ps[0]) && on(ps[ps.length - 1]) }; });
      const b1 = await band(); if (b1?.n !== 3 || !b1.ends) bad.push(`D♭7 → C: the tritone band is ${JSON.stringify(b1)}, not D♭7's own F to C♭`);
      await tt.fill('#chord-in', 'G7'); await tt.keyboard.press('Enter'); await tt.waitForTimeout(500); await openLists(tt); const both = tt.locator('[data-move$="|D♭7"]').first();
      if (await both.count()) { await both.click(); await tt.waitForTimeout(400); const b2 = await band(); if (b2?.n !== 5 || !b2.ends) bad.push(`G7 → D♭7: the band is ${JSON.stringify(b2)}, not both chords' tritones`); } else bad.push('G7 offers no D♭7');
      const bg = await t.open('/', { viewport: { width: 1600, height: 1000 } }); await bg.click('button:text-is("Beginner")'); await bg.waitForTimeout(400);
      const blank = await bg.$$eval('svg.map g.tri', gs => gs.filter(g => ![...g.querySelectorAll('text')].some(x => getComputedStyle(x).display !== 'none' && x.textContent.trim())).length); if (blank) bad.push(`Beginner: ${blank} triangles with no name`);
      // the blues on it: dragged about, its three chords stay whole on the torus drawn, each once
      const bl = await t.open('/?view=blues', { viewport: { width: 1600, height: 1000 } }); await bl.waitForTimeout(500);
      const three = () => bl.evaluate(() => { const at = [...document.querySelectorAll('svg.map g.note circle')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
        const cs = [...document.querySelectorAll('svg.map polygon.bchord')].map(p => p.getAttribute('points').trim().split(/\s+/).map(q => q.split(',').map(Number)));
        return { tris: document.querySelectorAll('svg.map g.tri').length, chords: cs.length, off: cs.filter(c => !c.every(q => at.some(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.01))).length }; });
      for (let i = 0; i < 9; i++) { const v = await three(); if (v.tris !== 72 || v.chords !== 3 || v.off) bad.push(`Blues, dragged ${i}: ${v.tris} triangles, ${v.chords} blues chords, ${v.off} of them off the notes drawn`);
        await bl.mouse.move(700, 330); await bl.mouse.down(); await bl.mouse.move(700 - (i % 2 ? 0 : 420), 330 + (i % 2 ? 190 : 0), { steps: 12 }); await bl.mouse.up(); await bl.waitForTimeout(60); }
      check(!bad.length, bad.join('; ')); } },

  { name: 'no-page-scroll', finding: 'F62', does: 'On a wide screen the app fills the window and no more: at 1366 × 650, 1440 × 790, 1440 × 900 and 1920 × 1080, in the Key view with a chord picked and in the Blues view, and at 1920 × 1080 with the book open in the side panel, the page itself never scrolls, down or sideways.',
    async run(t) { const bad = [];
      const over = pg => pg.evaluate(() => [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]);
      for (const [w, h] of [[1366, 650], [1440, 790], [1440, 900], [1920, 1080]]) for (const a of ['/?chord=Fm#0', '/?view=blues']) {
        const pg = await t.open(a, { viewport: { width: w, height: h } }); await pg.waitForTimeout(700);
        const [dy, dx] = await over(pg); if (dy > 0 || dx > 0) bad.push(`${w}×${h} ${a}: the page scrolls ${dy}px down, ${dx}px across`); await pg.context().close(); }
      const pg = await t.open('/?chord=Fm#0', { viewport: { width: 1920, height: 1080 } });
      await pg.click('[data-tab=book]'); await pg.waitForSelector('html.kb-tabbed', { timeout: 5000 }).catch(() => bad.push('on a big screen the book is not a tab of the panel')); await pg.waitForTimeout(700);
      const [dy, dx] = await over(pg); if (dy > 0 || dx > 0) bad.push(`1920×1080 with the book open: the page scrolls ${dy}px down, ${dx}px across`);
      check(!bad.length, some(bad, 6)); } },

  { name: 'panel-crunch', finding: 'F62, F156, F253', does: 'On a 1700 × 790 window the floating panel, dragged as wide as it goes, stops at 60% of the window. The map, the neck and the names of the neck\'s picked notes have the same size as with the panel at its usual width, the neck\'s controls stay beside it, and the page does not scroll.',
    async run(t) { const bad = [], see = async w => { const pg = await t.open('/?chord=Fm#0', { viewport: { width: 1700, height: 790 }, ...(w ? { init: `localStorage.setItem('harmonica-settings-v2', JSON.stringify({ panelW: ${w} }))` } : {}) }); await pg.waitForTimeout(900);
        const m = await pg.evaluate(() => { const R = q => document.querySelector(q).getBoundingClientRect(), s = R('.ds-side'), n = R('.ds-neck > svg.fd');
          return { map: Math.round(R('.diagram').width), neck: Math.round(n.width), panel: Math.round(R('.rightcol').width), beside: s.right <= n.left + 1, dy: document.documentElement.scrollHeight - innerHeight,
            lab: Math.min(...[...document.querySelectorAll('.ds-neck .sc-lab:not(.dim)')].map(e => e.getBoundingClientRect().height).filter(x => x > 0)) }; }); await pg.context().close(); return m; };
      const a = await see(0), b = await see(1200);
      if (b.panel > 1021 || b.panel < a.panel + 200) bad.push(`dragged wide the panel is ${b.panel}px, not at most 60% of 1700`); if (a.map !== b.map || a.neck !== b.neck) bad.push(`the panel's width changes the map or the neck: ${JSON.stringify([a, b])}`);
      for (const m of [a, b]) { if (!m.beside) bad.push('the controls are not beside the neck'); if (!(m.lab >= 8.5)) bad.push(`the neck's picked notes' names are ${m.lab}px, under the readable size`); if (m.dy > 0) bad.push(`the page scrolls ${m.dy}px`); }
      check(!bad.length, some(bad, 6)); } },
  { name: 'borrowed-numbers', finding: 'F386', does: 'A chord from outside a flat key is counted one way on the whole screen, at all three levels: pick B in B♭ minor (♭II) and its notes read B over C♭ (♭2), D♯ over E♭ (4), F♯ over G♭ (♭6); in A♭ major (♭III) C♭ (♭3), E♭ (5), G♭ (♭7); E in G♭ major (♭VII) F♭ (♭7), A♭ (2), C♭ (4). In C, A♭ has the key\'s own letters: A♭ (♭6), C (1), E♭ (♭3).',
    async run(t) { const bad = [];
      for (const [url, want] of [['/?chord=B#10m', ['B|C♭ (♭2)', 'D♯|E♭ (4)', 'F♯|G♭ (♭6)']], ['/?chord=B#8', ['B|C♭ (♭3)', 'D♯|E♭ (5)', 'F♯|G♭ (♭7)']], ['/?chord=E#6b', ['E|F♭ (♭7)', 'G♯|A♭ (2)', 'B|C♭ (4)']], ['/?chord=Ab#0', ['A♭ (♭6)', 'C (1)', 'E♭ (♭3)']]]) { const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(400);
        for (const lv of ['beginner', 'intermediate', 'advanced']) { await pg.click(`button[data-level="${lv}"]`); await pg.waitForTimeout(350);
          const got = await pg.evaluate(() => [...document.querySelectorAll('svg.map g.note[data-sel]')].map(g => [...g.querySelectorAll('text')].filter(x => x.style.display !== 'none' && !/^[★\s]*$/.test(x.textContent)).map(x => x.textContent.trim()).join('|')));
          for (const w of want) if (!got.some(x => x === w || w.startsWith('C (1)') && x.startsWith('C') || x.startsWith(w))) bad.push(`${url} ${lv}: no "${w}" among ${[...new Set(got)].join(' ; ')}`); } }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'one-chord-name', finding: 'F254', does: 'At Intermediate in C minor, click A major on the map: the panel is headed A with the notes A C♯ E, the chord box says A, and no B𝄫 is read in the panel; reloaded, its panel is the same, its place in the key too. In D♭, click B: headed B, and told it is written C♭ there. Type Cb: headed C♭, as typed.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, head = pg => pg.evaluate(() => document.querySelector('.phead h2')?.firstChild?.textContent), text = pg => pg.evaluate(() => document.querySelector('aside.panel .pane:not([hidden])').innerText);
      const tap = async (pg, name) => { const at = await pg.evaluate(n => { const g = [...document.querySelectorAll('svg.map g.tri')].find(g => g.querySelector('text')?.textContent.trim().split(/[\s(]/)[0] === n); if (!g) return null; const r = g.querySelector('text').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, name); if (!at) { bad.push(`no ${name} on the map`); return; } await pg.mouse.click(...at); await pg.waitForTimeout(400); };
      const pg = await t.open('/?level=intermediate#0m', { viewport: { width: 1440, height: 850 } }); await pg.waitForTimeout(600); await pg.click('button[data-level=intermediate]').catch(() => {}); if (await pg.locator('.rightcol:not(.folded) .rc-fold').count()) await pg.click('.rc-fold'); await pg.waitForTimeout(300);
      await tap(pg, 'A'); say(await head(pg) === 'A' && await pg.inputValue('#chord-in') === 'A', `in C minor A is headed ${await head(pg)}, the box says ${await pg.inputValue('#chord-in')}`); say(!/B𝄫|B♭♭/.test(await text(pg)), 'B𝄫 is read in its panel');
      const was = await text(pg); say(/From Cm/.test(was), 'its place in the key is not told'); await pg.waitForTimeout(300); await pg.reload(); await pg.waitForTimeout(800); say(await text(pg) === was, `reloaded, its panel differs, headed ${await head(pg)}`);
      const d = await t.open('/#1', { viewport: { width: 1440, height: 850 } }); await d.waitForTimeout(600); await d.click('button[data-level=intermediate]'); await d.waitForTimeout(300); await tap(d, 'B'); say(await head(d) === 'B' && /written C♭/.test(await text(d)), `in D♭ B is headed ${await head(d)}`);
      await type(d, 'Cb'); await d.waitForTimeout(300); say(await head(d) === 'C♭', `C♭ typed is headed ${await head(d)}`);
      check(!bad.length, bad.join(' · ')); } },

  { name: 'book-tab', finding: 'F62, F84, F225', does: 'The book has one place, a tab of the right panel, always there beside Chord/Note and Key, on the folded rail too, with its picture; the map has no icon for it. On a 1440 × 790 laptop, Book pressed on the rail opens the panel at the book\'s width with the book in it, its search and Contents · Reading, its scrollbar at its right. A chord picked on the map leaves the book in front and puts a dot on Chord/Note; Chord/Note shows the chord\'s panel, Book the book again where it was. With Chord/Note in front, a help card\'s topic brings the Book tab to the front, on that topic (F84). Esc folds the panel, and Book on the rail brings the book back. Under 1100 px, with no side panel, an icon on the map opens it as a drawer.',
    async run(t) { const bad = [];
      const pg = await t.open('/', { viewport: { width: 1440, height: 790 } });
      if (!(await pg.isVisible('.rightcol.folded [data-tab=book] svg')) || await pg.isVisible('.mapwrap > .bk-btn')) bad.push('the folded rail has no Book tab with its picture, or the map still has the book\'s icon');
      await pg.click('[data-tab=book]'); await pg.waitForSelector('html.kb-tabbed', { timeout: 5000 }).catch(() => bad.push('on a laptop, the book is not a tab of the panel'));
      await pg.waitForTimeout(500);
      const g = await pg.evaluate(() => { const k = document.querySelector('aside.kb').getBoundingClientRect(), c = document.querySelector('.rightcol').getBoundingClientRect(), tb = document.querySelector('.rc-tabs');
        return { inside: k.left >= c.left - 1 && k.right <= c.right + 1 && k.top >= c.top - 1, tabs: [...tb.querySelectorAll('.rc-tab')].map(x => x.textContent).join(), w: c.width, map: document.querySelector('.diagram').getBoundingClientRect().width, search: !!document.querySelector('aside.kb .kb-search') }; });
      if (g.tabs !== 'Chord/Note,Key,Book') bad.push(`the panel's tabs are ${g.tabs}`);
      if (!g.inside) bad.push('the book is not in the panel\'s box');
      if (g.w < 540) bad.push(`with the book in front the panel is ${Math.round(g.w)}px wide, under the book's 544`);
      if (g.map < 695) bad.push(`the map keeps ${Math.round(g.map)}px, under 700`);
      const side = () => pg.evaluate(() => { const k = document.querySelector('aside.kb').getBoundingClientRect(), b = document.querySelector('.kb-page + .kb-bar:not([hidden])')?.getBoundingClientRect();
        return { bar: b ? (b.left - k.left < k.width / 2 ? 'left' : 'right') : 'none'}; });
      const s1 = await side();
      if (s1.bar !== 'right') bad.push(`the book's scrollbar is at its ${s1.bar}, not its right`);
      await pg.locator('.mapwrap svg g.tri').filter({ hasText: 'Dm' }).first().click({ force: true }); await pg.waitForTimeout(300);
      if (!(await pg.isVisible('aside.kb'))) bad.push('a chord picked on the map took the book away');
      if (!(await pg.$('.rc-tab.new'))) bad.push('a chord picked while reading puts no dot on Chord/Note');
      await pg.click('[data-tab=pick]'); await pg.waitForTimeout(250);
      if (await pg.isVisible('aside.kb')) bad.push('Chord/Note does not bring the panel in front');
      if (!/Dm/.test((await pg.textContent('aside.panel')) ?? '')) bad.push('Chord/Note does not show the chord picked');
      // (F84) with Chord/Note in front, a help card's topic brings the Book tab to the front, on that article
      await pg.click('.mapwrap > .guide .gd-head'); await pg.waitForTimeout(150);
      { const at = () => pg.evaluate(() => (document.querySelector('.kb-page h2')?.textContent ?? '') + '|' + (document.querySelector('.kb-list [aria-current="true"]')?.textContent ?? ''));
        const before = await at(), lk = pg.locator('.mapwrap .gd-links .kb-term').first(), want = ((await lk.textContent()) ?? '').trim(); await lk.click(); await pg.waitForTimeout(300);
        if (!(await pg.isVisible('aside.kb')) || await pg.getAttribute('[data-tab=book]', 'aria-selected') !== 'true') bad.push('with Chord/Note in front, a help card\'s topic does not bring the Book tab to the front');
        else if (await at() === before) bad.push(`the book did not turn to "${want}"`); }
      await pg.click('[data-tab=pick]'); await pg.waitForTimeout(250);
      await pg.click('[data-tab=book]'); await pg.waitForTimeout(250);
      if (!(await pg.isVisible('aside.kb'))) bad.push('Book does not bring the book back');
      // (F224) the panel floats with the book in it, as with its other tabs: Esc folds it, its Book tab brings the book back where it was
      const m1 = await pg.evaluate(() => Math.round(document.querySelector('svg.map').getBoundingClientRect().width)); if (await pg.locator('.stage.float').count() !== 1) bad.push('with the book in it the panel does not float');
      await pg.click('aside.kb .kb-page'); await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !document.querySelector('aside.kb').getClientRects().length, null, { timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(300);
      if (await pg.isVisible('aside.kb') || await pg.locator('.rightcol.folded').count() !== 1) bad.push('Esc does not fold the panel with the book in it');
      if (await pg.evaluate(() => Math.round(document.querySelector('svg.map').getBoundingClientRect().width)) !== m1) bad.push('the map changes its width as the book folds away');
      await pg.click('[data-tab=book]'); await pg.waitForTimeout(300); if (!(await pg.isVisible('aside.kb'))) bad.push('folded, the Book tab on the rail does not bring the book back');
      const small = await t.open('/', { viewport: { width: 1000, height: 800 } }); await small.click('.ss-go'); await small.waitForTimeout(300); if (await small.isVisible('.mapwrap > .bk-btn')) { await small.click('.mapwrap > .bk-btn'); await small.waitForTimeout(600); if (!(await small.isVisible('html.kb-on aside.kb'))) bad.push('on a narrow screen the icon does not open the drawer'); await small.click('aside.kb .x-close'); await small.waitForTimeout(200); if (await small.isVisible('aside.kb')) bad.push('its ✕ does not close the drawer'); } else bad.push('on a narrow screen there is no way into the book');
      check(!bad.length, some(bad, 8)); } },

  { name: 'book-resume', does: 'Open the knowledge base, open Chapter 5 and read part way down. Press a "Show me on the map": the book gives way to the app, on the chord. Turn back to it: it is at the same chapter, at the same place on the page. Reload the app and open it again: it is still at that chapter. Close it and open a term from the app instead: Back returns to the place left (F61).',
    async run(t) { const pg = await t.open('/', { init: COUNT });
      const at = () => pg.evaluate(() => ({ h: document.querySelector('.kb-page h2')?.textContent.trim(), y: document.querySelector('.kb-page').scrollTop, open: document.querySelector('aside.kb').getClientRects().length > 0 }));
      await pg.click('button.kb-open'); await toc(pg); await pg.click('button[data-chapter="ch05"]'); await pg.waitForTimeout(200);
      const show = pg.locator('.kb-page button.book-show').first();
      await show.scrollIntoViewIfNeeded(); await pg.waitForTimeout(250);
      const before = await at();
      check(before.y > 200, `the chapter did not scroll down (${before.y}px)`);
      await show.click(); await pg.waitForTimeout(300);
      check(!(await at()).open, 'the "Show me" did not close the book');
      await pg.click('button.kb-open'); await pg.waitForTimeout(300);
      const again = await at();
      check(again.h === before.h, `the book reopened at "${again.h}", not "${before.h}"`);
      check(Math.abs(again.y - before.y) < 40, `the book reopened at ${again.y}px down the page, not ${before.y}px`);
      await pg.reload(); await pg.waitForTimeout(400);
      await pg.click('button.kb-open'); await pg.waitForTimeout(400);
      check((await at()).h === before.h, `after a reload the book opened at "${(await at()).h}", not "${before.h}"`);
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      await pg.locator('button.info').first().click(); await pg.waitForTimeout(200);
      const more = pg.locator('.info-pop button.info-more');
      check(await more.isVisible(), 'the first ⓘ has no "More in the book"');
      await more.click(); await pg.waitForTimeout(400);
      const back = pg.locator('aside.kb button[aria-label="Back"]');
      check(await back.isVisible(), 'opened from the app at a term, the book has no Back to the place left');
      await back.click(); await pg.waitForTimeout(300);
      check((await at()).h === before.h, `Back went to "${(await at()).h}", not the place left ("${before.h}")`); } },

  { name: 'book-levels', finding: 'F65', does: 'Open Chapter 2 at Beginner: no section or exercise above the level is drawn, and the contents carry no level tags. With the book open, switch to Intermediate: the page is drawn again at once with the Intermediate sections, open, and still no Advanced one or math; at Advanced every section shows, the math folded to its heading, its tag and its teaser in italics behind a drawn chevron, one click opening it. There is no "Open everything". Once a math section is opened, the math starts open the next time; closing one folds it again. A "Show me on the neck", where the chapter has one, opens the neck with the chord.',
    async run(t) { const pg = await t.open('/');
      const chapter = async () => { await pg.click('button.kb-open'); await toc(pg); await pg.click('button[data-chapter="ch02"]'); await pg.waitForTimeout(150); };
      const again = async () => { await pg.keyboard.press('Escape'); await pg.waitForTimeout(60); await chapter(); };
      const states = () => pg.$$eval('details.book-sec', e => e.map(d => `${d.dataset.mark}:${d.open ? 'open' : 'shut'}`));
      const marks = async () => [...new Set((await states()).map(x => x.split(':')[0]))].sort().join(',');
      await pg.click('button[data-level=beginner]'); await chapter();
      check((await states()).length === 0, `at Beginner the page draws sections above the level: ${(await states()).join(', ')}`);
      check(!(await pg.$('.book-tries .book-tag')), 'at Beginner an exercise above the level is shown');
      check(!(await pg.$('button.book-openall')), 'there is an "Open everything"');
      // a reading measure: the story's paragraphs hold about 65–75 characters a line
      const measure = await pg.$$eval('.kb-page.book-page > p', ps => { const c = document.createElement('canvas').getContext('2d');
        return ps.filter(p => p.textContent.length > 160).map(p => { const st = getComputedStyle(p); c.font = `${st.fontSize} ${st.fontFamily}`;
          return p.clientWidth / (c.measureText(p.textContent).width / p.textContent.length); }); });
      check(measure.length && measure.every(n => n >= 60 && n <= 80), `the story's lines hold ${measure.map(Math.round).join(', ')} characters`);
      // the level switched with the book open: drawn again at once
      await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(250);
      check(await marks() === 'intermediate' && (await states()).every(x => x.endsWith('open')), `switched to Intermediate, the open page shows ${(await states()).join(', ') || 'no section'}`);
      await pg.click('button[data-level=advanced]'); await pg.waitForTimeout(250);
      check((await marks()).includes('advanced') && (await marks()).includes('math'), `switched to Advanced, the page shows ${await marks()}`);
      const sec = 'details.book-sec[data-mark=math]';
      check((await states()).filter(x => x.startsWith('math')).every(x => x.endsWith('shut')), 'at Advanced a math section starts open');
      const head = await pg.$eval(`${sec} > summary`, s => { const box = e => e && e.getBoundingClientRect(), ch = box(s.querySelector('.book-chev')), te = s.querySelector('.book-teaser');
        return { tag: s.querySelector('.book-tag')?.textContent.trim(), title: s.querySelector('.book-sec-title')?.textContent.trim(), teaser: te?.textContent.trim() ?? '',
          italic: te ? getComputedStyle(te).fontStyle === 'italic' : false, shown: te ? box(te).height > 0 : false, chev: ch ? Math.min(ch.width, ch.height) : 0,
          body: box(s.parentElement).height - box(s).height }; });
      check(head.tag && head.title && head.title.length > 2, `the folded math has no heading or tag ("${head.title}", "${head.tag}")`);
      check(head.shown && head.italic && /\?$/.test(head.teaser), `the folded math's teaser is not shown as an italic question ("${head.teaser}")`);
      check(head.chev >= 7, `the folded math's chevron is ${head.chev}px`);
      check(head.body < 4, 'the folded math shows its text');
      // the math, remembered
      await pg.click(`${sec} > summary`); await pg.waitForTimeout(60);
      check(await pg.$eval(sec, d => d.open && d.querySelector('.book-sec-body').getBoundingClientRect().height > 20), 'one click does not open the folded math');
      check(await pg.evaluate(() => localStorage.getItem('tonnetz-book-math')) === '1', 'opening a math section is not remembered');
      await again(); check((await states()).filter(x => x.startsWith('math')).every(x => x.endsWith('open')), 'after a math section was opened, the math starts folded');
      await pg.click(`${sec} > summary`); await again();
      check((await states()).filter(x => x.startsWith('math')).every(x => x.endsWith('shut')), 'after a math section was closed, the math still starts open');
      // Show me on the neck
      const neck = await pg.$('button.book-show[data-view=neck]');
      if (neck) { const chord = await neck.getAttribute('data-chord'); await neck.click(); await pg.waitForTimeout(250);
        check(await pg.evaluate(() => !document.querySelector('aside.kb').getClientRects().length), '"Show me on the neck" leaves the book open');
        check(await pg.$eval('.dock-body', e => !e.hidden && e.getBoundingClientRect().height > 60), '"Show me on the neck" leaves the neck folded');
        check(await title(pg) === chord, `the chord picked is "${await title(pg)}", not ${chord}`); } } },

  // (Part I's figures and sounds, Chapters 2 to 8: docs/BOOK_FIGURES.md)
  { name: 'book-figures', does: 'At Advanced (every section drawn), at 1440×790, open each of Chapters 2 to 8: every figure is drawn, no two of its labels overlap or touch, and its main control answers (a stop picked, a degree clicked, a step pressed, the finger moved, a lap played): what it shows changes. Nothing makes a sound, or even starts the browser\'s audio, until a click asks for it; a figure\'s play button then starts it. Each figure is saved as a picture under .ui-check/shots/book-figures/.',
    async run(t) {
      const pg = await t.open('/', { viewport: { width: 1440, height: 790 }, init: () => { window.__ac = 0; for (const k of ['AudioContext', 'webkitAudioContext']) { const A = window[k]; if (A) window[k] = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } } });
      await pg.click('button[data-level=advanced]');   // (Advanced: every section drawn, so every figure, F65)
      const { mkdirSync } = await import('node:fs'), dir = new URL('../../../.ui-check/shots/book-figures/', import.meta.url).pathname; mkdirSync(dir, { recursive: true });
      // each figure's main control: what to do, in the figure
      const MAIN = { 'two-notes': f => f.locator('.book-stops button[data-stop=M3]').click(), 'roughness-curve': f => f.locator('.book-seg button[data-v="1"]').click(),
        platform: f => f.locator('.book-chip button').first().click(), 'triad-family': f => f.locator('.book-seg button[data-v=frets]').click(),
        'fold-twos': f => f.locator('.book-figbar .book-btn').first().click(), ruler: async f => { await f.locator('.book-finger').focus(); await pg.keyboard.press('ArrowRight'); },
        'open-strings': f => f.locator('.book-ostr').first().click(), 'twelve-ties': f => f.locator('.book-deg[data-fret="4"]').click(),
        'tie-steps': f => f.locator('g.note').nth(2).click(), 'comma-loop': f => f.locator('.book-btn-play').click(), 'price-list': f => f.locator('.book-price').nth(3).click(),
        walk: f => f.locator('.book-btn[aria-label^="A step right"], .book-btn:has-text("Both Ds")').first().click(), 'map-piece': f => f.locator('g.note').first().click(),
        window: f => f.locator('.book-seg button[data-v=frets]').click() };   // (the intervals at a glance has no control: a lookup, F53)
      const overlaps = el => { const ts = [...el.querySelectorAll('svg text')].filter(x => x.textContent.trim() && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'), bad = [];
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { if (ts[i].parentNode === ts[j].parentNode && ts[i].parentNode.matches?.('g[data-n], g.note')) continue;   // (one note's two spellings, stacked by design)
          const a = ts[i].getBoundingClientRect(), c = ts[j].getBoundingClientRect();
          if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > -1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2) bad.push(`"${ts[i].textContent}" over "${ts[j].textContent}"`); }
        return bad; };
      let seen = 0;
      for (const ch of ['ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08']) {
        await pg.goto(new URL(pg.url()).origin + `/?kb=book:${ch}`); await pg.waitForSelector('.kb-page.book-page h2'); await pg.waitForTimeout(250);
        check(!(await pg.$('.book-missing')), `${ch}: a figure or a sound is still a placeholder`);
        await pg.evaluate(() => document.querySelectorAll('details.book-sec').forEach(d => { d.open = true; }));   // (the figures in folded sections too)
        const figs = await pg.$$('figure.book-fig');
        check(figs.length > 0, `${ch}: no figure drawn`);
        // first every figure looked at, scrolled past, and nothing clicked: drawn, no labels overlapping, no audio
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue; seen++;
          await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(120);
          const box = await f.boundingBox(); check(box && box.height > 80 && box.width > 300, `${ch}: the figure ${id} is not drawn (${JSON.stringify(box)})`);
          const bad = await f.evaluate(overlaps); check(!bad.length, `${ch}: in ${id}, ${bad.slice(0, 3).join('; ')}`);
          await f.screenshot({ path: `${dir}${ch}-${k + 1}-${id}-${t.target}.png`, timeout: 4000 }).catch(e => check(false, `${ch}: ${id} cannot be pictured: ${String(e.message).split('\n')[0]}`));
        }
        check(await pg.evaluate(() => window.__ac) === 0, `${ch}: the audio started before any click`);
        // then each one's main control
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue;
          await f.scrollIntoViewIfNeeded();
          const before = await f.innerHTML(); await MAIN[id](pg.locator('figure.book-fig').nth(k)); await pg.waitForTimeout(350);
          check(await f.innerHTML() !== before, `${ch}: the figure ${id} does not answer its main control`);
        }
        for (const s of await pg.$$('.book-stripbox')) { await s.scrollIntoViewIfNeeded(); await s.screenshot({ path: `${dir}${ch}-listen-${await s.getAttribute('data-strip')}-${t.target}.png` }); }
      }
      check(seen >= 17, `only ${seen} of Part I's figures were found`);
      // a figure's play button starts the sound
      await pg.goto(new URL(pg.url()).origin + '/?kb=book:ch03'); await pg.waitForSelector('figure[data-fig=triad-family]');
      const ac = await pg.evaluate(() => window.__ac); await pg.locator('figure[data-fig=triad-family] .book-btn-play').click(); await pg.waitForTimeout(150);
      check(await pg.evaluate(() => window.__ac) >= Math.max(1, ac), 'a figure\'s play button starts no sound'); } },

  { name: 'book-figures-2', does: 'At Advanced (every section drawn), at 1440×790, open each of Chapters 9 to 13 and Breakout A: no placeholder; every figure is drawn, no two of its own labels overlap or touch, and its main control answers (Next pressed, a note or a grid played, the home switched, a chord clicked, a move played, the 7 added, a switch thrown, a tuning picked): what it shows changes. Nothing makes a sound, or even starts the browser\'s audio, until a click asks for it; a chord grid then starts it. Each figure, before and after its control, and the ring of 5ths are saved as pictures under .ui-check/shots/book-figures-2/.',
    async run(t) {
      const pg = await t.open('/', { viewport: { width: 1440, height: 790 }, init: () => { window.__ac = 0; for (const k of ['AudioContext', 'webkitAudioContext']) { const A = window[k]; if (A) window[k] = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } } });
      await pg.click('button[data-level=advanced]');   // (Advanced: every section drawn, so every figure, F65)
      const { mkdirSync } = await import('node:fs'), dir = new URL('../../../.ui-check/shots/book-figures-2/', import.meta.url).pathname; mkdirSync(dir, { recursive: true });
      const next = f => f.locator('.book-btn:has-text("Next")').click();
      const MAIN = { 'key-build': next, 'key-chords': next, 'scale-string': f => f.locator('.book-snote').nth(2).click(), 'chord-grids': f => f.locator('.book-grid').first().click(),
        'two-homes': f => f.locator('.book-seg button').nth(1).click(), functions: f => f.locator('g.tri').first().click(), move: f => f.locator('.book-btn-play').first().click(),
        'add-seventh': f => f.locator('.book-seg button[data-v=on]').click(), 'two-switches': f => f.locator('.book-seg').nth(1).locator('button').nth(1).click(),
        platform: f => f.locator('.book-seg').first().locator('button').nth(1).click() };
      // (the figure's own drawings: the map's labels are the app's, checked by its own scenarios)
      const overlaps = el => { const ts = [...el.querySelectorAll('svg:not(.book-map) text')].filter(x => x.textContent.trim() && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'), bad = [];
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { if (ts[i].parentNode === ts[j].parentNode && ts[i].parentNode.matches?.('g[data-n], g.note')) continue;   // (one note's two spellings, stacked by design)
          const a = ts[i].getBoundingClientRect(), c = ts[j].getBoundingClientRect();
          if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > -1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2) bad.push(`"${ts[i].textContent}" over "${ts[j].textContent}"`); }
        return bad; };
      let seen = 0;
      for (const ch of ['ch09', 'ch10', 'brA', 'ch11', 'ch12', 'ch13']) {
        await pg.goto(new URL(pg.url()).origin + `/?kb=book:${ch}`); await pg.waitForSelector('.kb-page.book-page h2'); await pg.waitForTimeout(250);
        check(!(await pg.$('.book-missing')), `${ch}: a figure or a sound is still a placeholder`);
        await pg.evaluate(() => document.querySelectorAll('details.book-sec').forEach(d => { d.open = true; }));
        const figs = await pg.$$('figure.book-fig');
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue; seen++;
          await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(120);
          const box = await f.boundingBox(); check(box && box.height > 80 && box.width > 300, `${ch}: the figure ${id} is not drawn (${JSON.stringify(box)})`);
          const bad = await f.evaluate(overlaps); check(!bad.length, `${ch}: in ${id}, ${bad.slice(0, 3).join('; ')}`);
          await f.screenshot({ path: `${dir}${ch}-${k + 1}-${id}-${t.target}.png`, timeout: 4000 }).catch(e => check(false, `${ch}: ${id} cannot be pictured: ${String(e.message).split('\n')[0]}`));
        }
        check(await pg.evaluate(() => window.__ac) === 0, `${ch}: the audio started before any click`);
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue;
          await f.scrollIntoViewIfNeeded();
          const before = await f.innerHTML(); await MAIN[id](pg.locator('figure.book-fig').nth(k)); await pg.waitForTimeout(350);
          check(await f.innerHTML() !== before, `${ch}: the figure ${id} does not answer its main control`);
          // (RR3C2, RR3C1) with A minor as home the button names what it plays; the key's F is said against plank 7
          if (id === 'two-homes') { const b = (await f.$eval('.book-btn-play', e => e.textContent)).trim(); check(b === 'Play i–iv–v–i', `${ch}: with A minor as home the play button reads "${b}"`); }
          if (id === 'platform' && ch === 'ch10') { const r = await f.$eval('.book-readout', e => e.textContent); check(/The key’s F is 27\.3¢ above plank 7\./.test(r), `${ch}: the key’s F is not said against plank 7: "${r}"`); }
          await f.screenshot({ path: `${dir}${ch}-${k + 1}-${id}-after-${t.target}.png`, timeout: 4000 }).catch(() => {});
        }
        for (const s of await pg.$$('.book-stripbox[data-strip=around-the-circle]')) { await s.scrollIntoViewIfNeeded(); await s.screenshot({ path: `${dir}${ch}-ring-${t.target}.png` }); }
      }
      check(seen >= 17, `only ${seen} of Part II's figures were found`);
      await pg.goto(new URL(pg.url()).origin + '/?kb=book:ch09'); await pg.waitForSelector('figure[data-fig=chord-grids]');
      const ac = await pg.evaluate(() => window.__ac); await pg.locator('figure[data-fig=chord-grids] .book-grid').first().click(); await pg.waitForTimeout(150);
      check(await pg.evaluate(() => window.__ac) >= Math.max(1, ac), 'a chord grid starts no sound'); } },

  { name: 'book-figures-3', does: 'At Advanced (every section drawn), at 1440×790, open each of Chapters 14 to 22 and Breakouts A and B: every figure and play button is built (none a placeholder; Part II\'s chord grids aside), every figure is drawn, no two of its labels overlap or touch, and its main control answers (an edge flipped, a chord picked, a step taken, a box or a bar picked, a ruler pressed): what it shows changes. Nothing makes a sound, or starts the browser\'s audio, until a click asks for it; a figure\'s play button then starts it. Each figure is saved as a picture under .ui-check/shots/book-figures-3/.',
    async run(t) {
      const pg = await t.open('/', { viewport: { width: 1440, height: 790 }, init: () => { window.__ac = 0; for (const k of ['AudioContext', 'webkitAudioContext']) { const A = window[k]; if (A) window[k] = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } } });
      const errs = []; pg.on('pageerror', e => errs.push(`${String(e.message).split('\n')[0]} [${String(e.stack ?? '').split('\n').slice(1, 4).map(x => x.trim().replace(/https?:\/\/[^/]+/, '')).join(' < ')}]`));
      await pg.click('button[data-level=advanced]');   // (Advanced: every section drawn, so every figure, F65)
      const { mkdirSync } = await import('node:fs'), dir = new URL('../../../.ui-check/shots/book-figures-3/', import.meta.url).pathname; mkdirSync(dir, { recursive: true });
      const MAIN = { flip: f => f.locator('g.book-edge[data-move=R]').click(), 'move-diagram': f => f.locator('.book-btn-play').first().click(),
        'neck-triads': f => f.locator('.book-btn[aria-label^="Next"]').click(), 'neck-sixths': f => f.locator('.book-btn[aria-label^="Next"]').click(), 'dominant-of': f => f.locator('.book-seg button[data-v="Em"]').click(),
        'tritone-pull': f => f.locator('.book-seg button[data-v="Cm"]').click(), 'torus-3d': f => f.locator('input[type=range]').evaluate(e => { e.value = '1000'; e.dispatchEvent(new Event('input', { bubbles: true })); }), 'shared-tritone': f => f.locator('.book-btn:has-text("G7")').first().click(), rings: f => f.locator('.book-seg button[data-v="1"]').click(),
        'two-rulers': f => f.locator('.book-seg button[data-v="E♭"]').click(), 'five-boxes': f => f.locator('g.book-box.press text').nth(1).click(),
        'neck-box': f => f.locator('.book-seg button[data-v="A"]').click(), 'box-grips': f => f.locator('.book-grip').nth(1).click(),
        'chord-scale': f => f.locator('.book-seg button[data-v="G7"]').click(), 'added-note': f => f.locator('.book-seg button[data-v="D"]').click(),
        'upper-triads': f => f.locator('.book-grip').nth(2).click(), 'twelve-bars': f => f.locator('.book-bar').nth(4).click(),
        'blues-box': f => f.locator('.book-btn[aria-label^="Next"], g.book-bend .book-bend-t').first().click(), 'blues-fit': f => f.locator('.book-bar').nth(4).click(),
        'guide-tones': f => f.locator('.book-bar').nth(4).click(), 'two-shapes': f => f.locator('.book-two').nth(1).click(), platform: f => f.locator('.book-seg button[data-v=frets]').click() };
      const overlaps = el => { const ts = [...el.querySelectorAll('svg text')].filter(x => x.textContent.trim() && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[hidden]')), bad = [];
        for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) { if (ts[i].parentNode === ts[j].parentNode && ts[i].parentNode.matches?.('g[data-n], g.note')) continue;   // (one note's two spellings, stacked by design)
          const a = ts[i].getBoundingClientRect(), c = ts[j].getBoundingClientRect();
          if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > -1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 2) bad.push(`"${ts[i].textContent}" over "${ts[j].textContent}"`); }
        return bad; };
      let seen = 0; const waiting = [];
      // (BOOK35_CHAPTERS=ch20,ch21 walks only those, while a figure is being built)
      const only = process.env.BOOK35_CHAPTERS?.split(','), chs = only ?? ['ch08', 'brA', 'ch14', 'ch15', 'ch24', 'ch16', 'brB', 'ch17', 'ch18', 'ch23', 'ch19', 'ch20', 'ch21', 'ch22'];
      for (const ch of chs) {
        await pg.goto(new URL(pg.url()).origin + `/?kb=book:${ch}`);
        // (Chapters 15 and 20 also ask for Part II's chord grids: until those are built they are drafts, which the
        // built app leaves out; their figures are then checked in the unit tests only)
        const opened = await pg.waitForSelector('.kb-page.book-page h2', { timeout: 8000 }).then(() => true, () => false);
        if (!opened && ['ch15', 'ch24', 'ch20'].includes(ch)) { waiting.push(ch); continue; }
        check(opened, `${ch}: the page did not open${errs.length ? `: ${errs.join('; ')}` : ''}`); await pg.waitForTimeout(250);
        check(!errs.length, `${ch}: ${errs.join('; ')}`);
        const missing = (await pg.$$eval('.book-missing', e => e.map(x => x.textContent))).filter(x => !/chord-grids/.test(x));
        check(!missing.length, `${ch}: still placeholders: ${missing.join('; ')}`);
        await pg.evaluate(() => document.querySelectorAll('details.book-sec').forEach(d => { d.open = true; }));
        const figs = await pg.$$('figure.book-fig');
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue; seen++;
          await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(120);
          const box = await f.boundingBox(); check(box && box.height > 80 && box.width > 300, `${ch}: the figure ${id} is not drawn (${JSON.stringify(box)})`);
          await f.screenshot({ path: `${dir}${ch}-${k + 1}-${id}-${t.target}.png`, timeout: 4000 }).catch(e => check(false, `${ch}: ${id} cannot be pictured: ${String(e.message).split('\n')[0]}`));
          const bad = await f.evaluate(overlaps); check(!bad.length, `${ch}: in ${id}, ${bad.slice(0, 3).join('; ')}`);
        }
        check(await pg.evaluate(() => window.__ac) === 0, `${ch}: the audio started before any click`);
        for (const [k, f] of figs.entries()) {
          const id = await f.getAttribute('data-fig'); if (!MAIN[id]) continue;
          await f.scrollIntoViewIfNeeded();
          const before = await f.innerHTML(); await MAIN[id](pg.locator('figure.book-fig').nth(k)).catch(e => check(false, `${ch}: ${id}'s main control: ${String(e.message).split('\n')[0]}`)); await pg.waitForTimeout(350);
          check(await f.innerHTML() !== before, `${ch}: the figure ${id} does not answer its main control`);
          await f.screenshot({ path: `${dir}${ch}-${k + 1}-${id}-after-${t.target}.png`, timeout: 4000 }).catch(() => {});
          const bad = await f.evaluate(overlaps); check(!bad.length, `${ch}: in ${id}, after its control, ${bad.slice(0, 3).join('; ')}`);
        }
        for (const s of await pg.$$('.book-stripbox')) { await s.scrollIntoViewIfNeeded(); await s.screenshot({ path: `${dir}${ch}-listen-${await s.getAttribute('data-strip')}-${t.target}.png` }); }
      }
      check(only || seen >= 25 - (waiting.includes('ch15') ? 3 : 0) - (waiting.includes('ch20') ? 2 : 0), `only ${seen} of the figures of Parts III to V were found`);
      await pg.goto(new URL(pg.url()).origin + '/?kb=book:ch14'); await pg.waitForSelector('figure[data-fig=move-diagram]');
      const ac = await pg.evaluate(() => window.__ac); await pg.locator('figure[data-fig=move-diagram] .book-btn-play').first().click(); await pg.waitForTimeout(150);
      check(await pg.evaluate(() => window.__ac) >= Math.max(1, ac), 'a figure\'s play button starts no sound'); } },

  { name: 'blues', does:'Open the Blues view and each of its 12 roots: the 12 bars are laid out, the neck is titled for that blues, and clicking a bar opens its chord. Each of the three 7th chords, picked, is lit whole on the map, as in the Key view: four notes ringed, the ♭7 too, and joined by four lines, its name there once (F216).',
    async run(t) { const pg = await t.open('/?view=blues'); const roots = await pg.$$eval('button.root[data-r]', e => e.map(x => x.dataset.r));
      check(roots.length === 12, `${roots.length} roots offered`);
      for (const r of roots) { await pg.click(`button.root[data-r="${r}"]`); const name = (await pg.textContent(`button.root[data-r="${r}"]`)).trim();
        check(await pg.$$eval('button.bar', e => e.length) === 12, `${name}: not 12 bars`);
        check((await pg.getAttribute('svg.fd.neck', 'aria-label')).includes(`The ${name} blues neck`), `${name}: the neck is "${await pg.getAttribute('svg.fd.neck', 'aria-label')}"`);
        const first = (await pg.textContent('button.bar')).trim(); check(first.startsWith(`${name}7`), `${name}: bar 1 reads "${first}"`);
        for (const b of [0, 4, 8]) { const bar = pg.locator('button.bar').nth(b); if (await bar.getAttribute('aria-pressed') !== 'true') await bar.click(); await pg.waitForTimeout(40);
          const s = await pg.evaluate(() => { const n = q => document.querySelectorAll(`svg.map g.pick ${q}`).length; return `${n('.body circle')} rings, ${n('line')} lines, ${n('.pname')} more names`; }); check(s === '4 rings, 4 lines, 0 more names', `${name}, bar ${b + 1}: ${s}`); } }
      await pg.click('button.bar'); check((await panelText(pg)).length > 100, 'clicking a bar opens nothing'); } },

  { name: 'neck-boxes', does: 'With G open in C major, the neck offers the key\'s five boxes (all but the D box, 9–13, with a second button 12 frets up) and all of them together; clicking a box picks it. A box\'s barre shape shows the barre\'s line; with all boxes on, no barre lines are drawn. Along the board\'s top edge, a guitar\'s position markers: one dot at frets 3, 5, 7, 9, 15, 17, 19 and 21, two at the 12th. All 22 frets are equally wide.',
    async run(t) { const pg = await t.open('/?chord=G'); await foldPanel(pg);
      check(await pg.$$eval('.dock-body g.boxlab:not(.all):not(.again)', e => e.length) === 5, 'the neck does not offer five boxes');
      check(await pg.$$eval('.dock-body g.boxlab.again', e => e.length) === 4, 'not four boxes again 12 frets up'); check(await pg.$$eval('.dock-body .fd-fret', e => { const x = e.map(l => +l.getAttribute('x1')); return x.length === 22 && x.every((v, i) => i < 2 || Math.abs(v - x[i - 1] - x[i - 1] + x[i - 2]) < 0.01); }), 'not 22 frets, all equally wide'); check(await pg.$('.dock-body g.boxlab.all'), 'no "all boxes"');
      const other = pg.locator('.dock-body g.boxlab:not(.all):not(.on)').first(), label = await other.textContent(); await other.click(); await pg.waitForTimeout(100);
      check((await pg.textContent('.dock-body g.boxlab.on')) === label, 'the clicked box is not the picked one');
      // the picked box's frame is rounded and floats clear of the board, off the markers and the fret numbers (F190)
      const fr = await pg.$eval('.dock-body svg.neck', s => { const b = q => s.querySelector(q).getBBox(), f = b('.fd-box'), n = b('.fd-nut'), num = b('.fd-num'), dot = b('.fd-inlay');
        return +s.querySelector('.fd-box').getAttribute('rx') > 4 && f.y < n.y - 2 && f.y + f.height > n.y + n.height + 2 && f.y > dot.y + dot.height && f.y + f.height < num.y + num.height / 2; });
      check(fr, 'the picked box has no rounded frame clear of the board');
      // a barre is drawn in one box (the hand's grip), never with all boxes on, where its line would join far notes
      let barres = 0; const n = await pg.locator('.dock-body g.boxlab:not(.all):not(.again)').count();
      for (let i = 0; i < n; i++) { await pg.locator('.dock-body g.boxlab:not(.all):not(.again)').nth(i).click(); await pg.waitForTimeout(80); barres += await pg.$$eval('.dock-body .fd-barre', e => e.length); }
      check(barres > 0, 'no box of G draws a barre');
      await pg.click('.dock-body g.boxlab.all'); await pg.waitForTimeout(100);
      check(!(await pg.$$eval('.dock-body .fd-barre', e => e.length)), 'with all boxes on, barre lines are drawn');
      // (no frames with all boxes on: they made a second layer of lines beside the frets, F68)
      check(!(await pg.$$eval('.dock-body svg .fd-box', e => e.length)), 'with all boxes on, box frames or shading are drawn');
      // the position markers, as on the side of a guitar's neck: under the fret numbers, one dot at 3, 5, 7, 9, 15, 17
      // and two at the 12th
      const mk = await pg.$eval('.dock-body svg.neck', s => { const nums = [...s.querySelectorAll('.fd-num')].map(t => [t.textContent, t.getBBox()]);
        return [...s.querySelectorAll('.fd-inlay')].map(c => { const cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
          const n = nums.reduce((b, x) => Math.abs(x[1].x + x[1].width / 2 - cx) < Math.abs(b[1].x + b[1].width / 2 - cx) ? x : b);
          const top = Math.min(...[...s.querySelectorAll('.fd-str')].map(l => +l.getAttribute('y1')));
          return [n[0], cy < top - 11.5]; }); });
      const per = mk.reduce((m, [f]) => (m[f] = (m[f] ?? 0) + 1, m), {});
      check(JSON.stringify(per) === JSON.stringify({ 3: 1, 5: 1, 7: 1, 9: 1, 12: 2, 15: 1, 17: 1, 19: 1, 21: 1 }), `the fret markers are not one at 3, 5, 7, 9, 15, 17, 19, 21 and two at 12: ${JSON.stringify(per)}`);
      // (the board's edge not where the small notes end: touching it, they look as if they collide with it)
      const touch = await pg.$eval('.dock-body svg.neck', s => { const ys = [...s.querySelectorAll('.fd-str')].map(l => +l.getAttribute('y1')), r = Math.max(0, ...[...s.querySelectorAll('circle.sc-dot.dim')].map(c => +c.getAttribute('r')));
        return [...s.querySelectorAll('.fd-edge')].map(e => +e.getAttribute('y1')).filter(e => ys.some(y => Math.abs(Math.abs(e - y) - r) < 2)).length; });
      check(!touch, 'the board\'s edge lies where the small notes end, as if they collided with it');
      check(mk.every(([, over]) => over), 'a fret marker is not along the board\'s top edge, clear of the top string\'s notes'); } },

  { name: 'box-repeat', does: 'In C major pick the C box: it is lit twice, at frets 0–3 and again at 12–15 (the 12th fret its new nut), the scale drawn in both, dot for dot; type C and the open C, x32010, is drawn again 12 frets up, x-15-14-12-13-12. The row over the neck has nine box buttons, the C box\'s copy\'s over frets 12–15 with the same name and number, "C (3) box", and the chord\'s shape under it; with the scale both show as picked together; with the chord\'s shape the one clicked is lit and the other, an octave away, is quieter (F153). In G major the G box (0–4) comes again whole at 12–16, every note of the nut picture there, the D chord\'s xx0232 drawn as x-x-12-14-15-14; the neck runs to fret 22 in every key, its numbers 3 5 7 9 12 15 17 19 21. In D♭ the first box (the C box, 1–4) comes again whole at 13–16. All boxes draws no frames (the box names say where each lies).',
    async run(t) { const bad = [];
      const dotsOf = (pg, sel) => pg.evaluate(s => [...document.querySelectorAll(`.dock-body g.sc-note${s} > title`)].map(t => { const m = t.textContent.match(/\(string (\d), fret (\d+)\)/); return [6 - +m[1], +m[2]]; }), sel);
      const span = xs => xs.length ? `${Math.min(...xs)}–${Math.max(...xs)}` : 'none';
      const same = async (pg, what) => { const a = (await dotsOf(pg, ':not(.again)')).map(([s, f]) => `${s},${f + 12}`).sort().join(' '), b = (await dotsOf(pg, '.again')).map(([s, f]) => `${s},${f}`).sort().join(' ');
        if (!b || a !== b) bad.push(`${what}: the copy is not the nut picture moved 12 frets`); };
      const shape = (pg, sel) => pg.evaluate(s => { const fr = [null, null, null, null, null, null];
        for (const t of document.querySelectorAll(`.dock-body g.sc-note${s} > title`)) { const m = t.textContent.match(/\(string (\d), fret (\d+)\)/); if (m) fr[6 - +m[1]] = +m[2]; }
        return fr.map(f => (f === null ? 'x' : String(f))).join(fr.some(f => f > 9) ? '-' : ''); }, sel);
      const pg = await t.open('/#0');
      const first = pg.locator('.dock-body g.boxlab:not(.all)').first();
      if (((await first.locator('.l').textContent()) ?? '').trim() !== 'C') bad.push('C major’s first box is not the C box');
      await first.click(); await pg.waitForTimeout(120);
      if ((await pg.$$eval('.dock-body g.boxlab:not(.all)', e => e.length)) !== 9) bad.push('not nine box buttons');
      const ons = await pg.$$eval('.dock-body g.boxlab.on:not(.all)', e => e.map(x => x.querySelector('text').textContent.replace(/\s+/g, '')));
      if (ons.length !== 2 || ons.some(x => x !== 'C(3)box')) bad.push(`picked together: ${ons.join(', ') || 'none'}, not the C (3) box twice`);
      if ((await pg.$$eval('.dock-body svg .fd-box', e => e.length)) !== 2) bad.push('the C box is not lit twice');
      const nums = await pg.$$eval('.dock-body svg .fd-num', e => e.map(x => x.textContent).join(' '));
      if (nums !== '3 5 7 9 12 15 17 19 21') bad.push(`the neck's fret numbers read ${nums}`);
      const lo = span((await dotsOf(pg, ':not(.again)')).map(d => d[1])), hi = span((await dotsOf(pg, '.again')).map(d => d[1]));
      if (lo !== '0–3' || hi !== '12–15') bad.push(`the C box's scale at ${lo} and ${hi}, not 0–3 and 12–15`);
      await same(pg, 'C major, the C box');
      await type(pg, 'C'); await pg.waitForTimeout(150);
      const a = await shape(pg, ':not(.tri):not(.again)'), b = await shape(pg, '.again:not(.tri)');
      const upSh = ((await pg.textContent('.dock-body g.boxlab.again .sh')) ?? '').trim();
      if (upSh !== 'C shape') bad.push(`the copy's button says "${upSh}" under it, not "C shape"`);
      // (its button picks the box: pick another box, then the copy's button)
      await pg.locator('.dock-body g.boxlab:not(.all):not(.again)').nth(2).click(); await pg.waitForTimeout(100);
      await pg.locator('.dock-body g.boxlab.again').first().click(); await pg.waitForTimeout(120);
      if ((await pg.$$eval('.dock-body g.boxlab.on:not(.all)', e => e.map(x => x.classList.contains('again')).join())) !== 'true' || !await pg.locator('.dock-body g.sc-note.away:not(.again)').count()) bad.push('the copy’s button does not choose the shape up there');
      if (a !== 'x32010' || b !== 'x-15-14-12-13-12') bad.push(`C in the C box: ${a} and ${b}, not x32010 and x-15-14-12-13-12`);
      const g = await t.open('/#7');
      await g.locator('.dock-body g.boxlab:not(.all)').first().click(); await g.waitForTimeout(120);
      const ghi = span((await dotsOf(g, '.again')).map(d => d[1]));
      if (ghi !== '12–16') bad.push(`G's G box again at ${ghi}, not 12–16`);
      await same(g, 'G major, the G box');
      await type(g, 'D'); await g.waitForTimeout(150);
      const gd = await shape(g, '.again:not(.tri)');
      if (gd !== 'x-x-12-14-15-14') bad.push(`D in G's G box, 12 frets up: ${gd}, not x-x-12-14-15-14`);
      const d = await t.open('/#1');
      await d.locator('.dock-body g.boxlab:not(.all)').first().click(); await d.waitForTimeout(120);
      const dhi = span((await dotsOf(d, '.again')).map(d => d[1]));
      if (dhi !== '13–16') bad.push(`D♭'s copy drawn at ${dhi}, not 13–16`);
      await same(d, 'D♭ major, the C box');
      await d.click('.dock-body g.boxlab.all'); await d.waitForTimeout(150);
      const n = await d.$$eval('.dock-body svg .fd-box', e => e.length);
      if (n) bad.push(`All boxes draws ${n} box frames: none, the box names say where they lie (F68)`);
      check(!bad.length, some(bad, 8)); } },

  { name: 'neck-open-grips', finding: 'G4', does: 'Type each of eight standard open chords in a key whose first box is at the nut, and pick that box: the neck draws the open grip players use, open strings ringing between fretted notes: A7 x02020, Gmaj7 320002, D6 xx0202, Em6 022020, E7sus4 020200, Bm7 x20202, D°7 xx0101, D/F♯ 200232.',
    async run(t) { const bad = [];
      for (const [key, typed, want] of [['2', 'A7', 'x02020'], ['7', 'Gmaj7', '320002'], ['2', 'D6', 'xx0202'], ['4m', 'Em6', '022020'], ['9', 'E7sus4', '020200'],
        ['2', 'Bm7', 'x20202'], ['4m', 'Ddim7', 'xx0101'], ['2', 'D/F#', '200232']]) {
        const got = await neckShape(t, key, typed, 0); if (got !== want) bad.push(`${typed} in #${key}: ${got}, not ${want}`); }
      check(!bad.length, some(bad, 8)); } },

  { name: 'neck-grips', finding: 'G8, G9, G10, G13, RNA4', does: 'In the first box of a key, type chords whose taught grips the neck must lead with: B7 in E major is x21202, C9 in C x32333 (the full chart grip; x3233x next), Bm7♭5 in C x2323x, Cadd9 in C x32030 (the 9 above the 3rd), E6 in A 022120, A6 in D x02222. Turn on Fingers for Dsus4 in D: 1 3 4, the D chord held and the little finger added. The line under the neck names the grip drawn and says whether it is a standard grip or a shape that fits.',
    async run(t) { const bad = [];
      for (const [key, typed, want] of [['4', 'B7', 'x21202'], ['0', 'C9', 'x32333'], ['0', 'Bm7b5', 'x2323x'], ['0', 'Cadd9', 'x32030'], ['9', 'E6', '022120'], ['2', 'A6', 'x02222']]) {
        const got = await neckShape(t, key, typed, 0); if (got !== want) bad.push(`${typed} in #${key}: ${got}, not ${want}`); }
      // the line under the neck says which grip is drawn, and whether players are taught it (RNA4)
      { const pg = await t.open('/#4'); await type(pg, 'B7'); await pg.waitForTimeout(150);
        await pg.locator('.dock-body g.boxlab:not(.all)').first().click(); await pg.waitForTimeout(120);
        const g = ((await pg.getAttribute('.ds-subject .pc[aria-pressed=true]', 'data-grip')) ?? '').trim();
        if (g !== 'x21202' || !/^A standard grip/.test(await pg.textContent('.dock-body .ds-grip'))) bad.push(`B7 in E: the line says "${g}"`);
        await type(pg, 'G#m'); await pg.waitForTimeout(150);
        const h = ((await pg.getAttribute('.ds-subject .pc[aria-pressed=true]', 'data-grip')) ?? '').trim();
        if (!/^[x\d-]+$/.test(h) || !/^A (standard grip|shape that fits)$/.test(await pg.textContent('.dock-body .ds-grip'))) bad.push(`G♯m in E: the line says "${h}"`); }
      const pg = await t.open('/#2'); await type(pg, 'Dsus4'); await pg.waitForTimeout(150);
      await pg.locator('.dock-body g.boxlab:not(.all)').first().click(); await pg.waitForTimeout(120);
      const fb = pg.locator('.dock-body button', { hasText: /^Fingers$/ });
      if (await fb.count() && (await fb.first().getAttribute('aria-pressed')) !== 'true') { await fb.first().click(); await pg.waitForTimeout(120); }
      const f = await pg.evaluate(() => [...document.querySelectorAll('.dock-body g.sc-note:not(.again) > title')].map(t => t.textContent.match(/\(string (\d), fret (\d+)\); finger (\d)/)).filter(Boolean).sort((a, b) => b[1] - a[1]).map(m => m[3]).join(''));
      if (f !== '134') bad.push(`Dsus4 xx0233 fingered ${f || 'not shown'}, not 1 3 4`);
      check(!bad.length, some(bad, 8)); } },

  { name: 'neck-choices', finding: 'G11, G15, G16', does: 'In C major at Intermediate type G7 and pick the box at frets 2–6: the shell 3x343x is among its shapes; at Beginner it is not. Press Triads: they open on strings 3–1. B♭ on the neck is B♭ Lydian, B♭7 B♭ Lydian dominant, E♭ E♭ Lydian and Gm G Dorian (decision 16), D♭7 a tritone substitute. At Beginner the neck\'s caption names the C major scale, with no mode and no word of numbers.',
    async run(t) { const bad = [];
      const shapesOf = async pg => pg.$$eval('.dock-body button[title^="Shape "]', e => e.map(b => b.title));
      for (const lv of ['intermediate', 'beginner']) {
        const pg = await t.open('/#0'); await pg.click(`button[data-level=${lv}]`); await type(pg, 'G7'); await pg.waitForTimeout(150);
        await pg.locator('.dock-body g.boxlab:not(.all)').nth(1).click(); await pg.waitForTimeout(120);
        const has = (await shapesOf(pg)).some(x => x.includes('3x343x'));
        if (has !== (lv === 'intermediate')) bad.push(`${lv}: the shell 3x343x is ${has ? '' : 'not '}offered`);
        if (lv === 'intermediate') {
          await pg.locator('.dock-body button', { hasText: /^Triads$/ }).first().click(); await pg.waitForTimeout(120);
          const on = await pg.$$eval('.dock-body select[aria-label="Strings"] option:checked', e => e.map(b => b.textContent.trim()));
          if (!on.includes('3–1')) bad.push(`triads open on ${on.join(', ') || 'nothing'}, not 3–1`);
          for (const [c, want] of [['Bb', 'B♭ Lydian'], ['Bb7', 'B♭ Lydian dominant'], ['Eb', 'E♭ Lydian'], ['Gm', 'G Dorian'], ['Db7', 'tritone substitute']]) { await type(pg, c); await pg.waitForTimeout(150);
            const w = ((await pg.textContent('.dock-body .cc-notes')) ?? '').replace(/\s+/g, ' ');
            if (!w.includes(want) || /borrowed/.test(w)) bad.push(`${c}: "${w.slice(0, 110)}"`); }
        } else {
          await pg.fill('#chord-in', ''); await pg.waitForTimeout(100);
          const toScale = pg.locator('.dock-body button', { hasText: /^Scale$/ });
          if (await toScale.count()) { await toScale.first().click(); await pg.waitForTimeout(100); }
          const w = (await pg.evaluate(() => ['.dock-body .ds-subject', '.dock-body .ds-what'].map(q => document.querySelector(q)?.textContent ?? '').join(' '))).replace(/\s+/g, ' ');
          if (/Ionian|numbered/i.test(w)) bad.push(`Beginner caption: "${w.slice(0, 100)}"`);
        }
      }
      check(!bad.length, some(bad, 6)); } },

  { name: 'dim-stretch', finding: 'RR2A4, decision 29', does: 'In C major at Intermediate type B° and show its triads on strings 6–4 across all boxes: the root-position shape at 7–5–3 is drawn like every other inversion, and the line under the neck says "Root position on strings 6–4: a five-fret stretch near the nut, easier higher up."',
    async run(t) { const pg = await t.open('/#0'); await pg.click('button[data-level=intermediate]'); await foldPanel(pg); await type(pg, 'B°'); await pg.waitForTimeout(150);
      await pg.locator('.dock-body button', { hasText: /^Triads$/ }).first().click(); await pg.waitForTimeout(120);
      await pg.click('.dock-body g.boxlab.all'); await pg.waitForTimeout(150);
      await cardOn(pg); await pg.selectOption('.chord-card select[aria-label="Strings"]', { label: '6–4' }); await pg.waitForTimeout(150);
      const titles = await pg.$$eval('.dock-body polyline.fd-link > title', e => e.map(x => x.textContent));
      const cap = ((await pg.textContent('.chord-card')) ?? '').replace(/\s+/g, ' ');
      check(titles.some(x => /^root position: a five-fret stretch/.test(x)) && cap.includes('Root position on strings 6–4: a five-fret stretch near the nut, easier higher up.'),
        `titles: ${titles.join(' | ')}`); } },

  { name: 'neck-held', finding: 'G5', does: 'In C major type Cmaj7 and pick the third box (frets 4–8): the neck draws the top-string form, xxx557, not the six-string barre 875557, whose notes two frets past the barre on both sides no hand reaches.',
    async run(t) { const got = await neckShape(t, '0', 'Cmaj7', 2); check(got === 'xxx557', `Cmaj7 in C's box at frets 4–8: ${got}`); } },

  { name: 'neck-box-names', finding: 'G6, G12', does: 'In C major type G and walk its five boxes: each box\'s label names the CAGED shape drawn in it, read from the strings its roots lie on (E 6 4 1, D 4 2, C 5 2, A 5 3, G 6 3 1). Pick a box\'s second shape: the label follows it. Then type F: on its first draw, and with All boxes on, every label names the shape drawn in that box, not a shape picked before. Em7 drawn as xx2433 is the Dm shape, not E (a minor chord\'s form by the players\' name: decision 28).',
    async run(t) { const bad = [], pg = await t.open('/#0'); await foldPanel(pg);
      const ROOTS = { E: { 0: 0, 2: 2, 5: 0 }, D: { 2: 0, 4: 3 }, C: { 1: 0, 4: -2 }, A: { 1: 0, 3: 2 }, G: { 0: 0, 3: -3, 5: 0 } }, TUN = [40, 45, 50, 55, 59, 64];
      const nameOf = (fr, root) => { const rs = fr.flatMap((f, s) => (f !== null && (TUN[s] + f) % 12 === root ? [[s, f]] : []));
        const fits = Object.keys(ROOTS).filter(n => rs.length && rs.every(([s]) => s in ROOTS[n]) && new Set(rs.map(([s, f]) => ((f - ROOTS[n][s]) % 12 + 12) % 12)).size === 1);
        return fits.length === 1 ? fits[0] : '?'; };
      const drawn = () => pg.evaluate(() => { const fr = [null, null, null, null, null, null];
        for (const t of document.querySelectorAll('.dock-body g.sc-note:not(.tri):not(.again) > title')) { const m = t.textContent.match(/\(string (\d), fret (\d+)\)/); if (m) fr[6 - +m[1]] = +m[2]; }
        return fr; });
      const label = async () => ((await pg.textContent('.dock-body g.boxlab.on:not(.all) .sh')) ?? '').replace(/ shape$/, '').trim();   // (the chord's shape, under the box's name: F19)
      const boxesN = async () => pg.$$eval('.dock-body g.boxlab:not(.all)', e => e.length);
      const pick = async i => { await pg.locator('.dock-body g.boxlab:not(.all)').nth(i).click(); await pg.waitForTimeout(120); };
      const agree = async (what, root) => { const fr = await drawn(), n = nameOf(fr, root), l = await label();
        if (n !== '?' && n !== l) bad.push(`${what}: labelled ${l}, drawn ${fr.map(f => f ?? 'x').join('')} (${n})`); };
      await type(pg, 'G'); await pg.waitForTimeout(150);
      let second = -1;
      for (let i = 0; i < await boxesN(); i++) { await pick(i); await agree(`G, box ${i + 1}`, 7); if (second < 0 && await pg.$('button[title^="Shape 2 of"]')) second = i; }
      if (second < 0) bad.push('no box of G offers a second shape');
      else { await pick(second); await cardOn(pg); await pg.click('button[title^="Shape 2 of"]'); await pg.waitForTimeout(120); await agree(`G, box ${second + 1}, its second shape`, 7);
        await type(pg, 'F'); await pg.waitForTimeout(150); await agree('F, its first draw after G’s second shape', 5); }
      const alone = [];
      for (let i = 0; i < await boxesN(); i++) { await pick(i); alone.push(await label()); }
      await pg.click('.dock-body g.boxlab.all'); await pg.waitForTimeout(150);
      const all = await pg.$$eval('.dock-body g.boxlab:not(.all) .sh', e => e.map(x => x.textContent.replace(/ shape$/, '').trim()));
      if (all.join('') !== alone.join('')) bad.push(`F, all boxes: labelled ${all.join(' ')}, each box alone ${alone.join(' ')}`);
      // a D-form grip is named the D shape, not E (RNA1): Em7 in C's box at frets 2–6 is xx2433, a minor chord's
      // form by the players' name, the Dm shape (decision 28)
      await pg.click('.dock-body g.boxlab.all'); await pg.waitForTimeout(100);
      await type(pg, 'Em7'); await pg.waitForTimeout(150); await pick(1);
      const em = (await drawn()).map(f => f ?? 'x').join(''), lem = await label();
      if (em === 'xx2433' && lem !== 'Dm') bad.push(`Em7 xx2433 labelled ${lem}, not Dm`);
      check(!bad.length, some(bad, 6)); } },

  { name: 'blues-scales', finding: 'G7, G14', does: 'In the Blues view in A, click the bars of A7, D7 and E7: the line under the neck names each chord\'s own scale as its Mixolydian (A, D, E Mixolydian) and its parent major scale, never a scale of A minor, and offers over all three chords only the minor pentatonic and the blues scale. Pick the major pentatonic and walk its five boxes: each holds two notes on every string (the box at the nut may carry one more, as the minor pentatonic\'s does).',
    async run(t) { const bad = [], pg = await t.open('/?view=blues');
      await pg.click('button.root[data-r="9"]').catch(() => {}); await pg.waitForTimeout(150);
      for (const [bar, want] of [[0, 'A Mixolydian'], [4, 'D Mixolydian'], [8, 'E Mixolydian']]) {
        await pg.locator('button.bar').nth(bar).click(); await pg.waitForTimeout(150);
        const how = ((await pg.textContent('.dock-body .cc-notes')) ?? '').replace(/\s+/g, ' ');
        // (the Mixolydian's parent scale named, and the major pentatonic not offered over all three: RNB4)
        if (!how.includes(want) || /minor scale|the pentatonics/.test(how) || !/the [A-G][♯♭]? major scale from/.test(how)) bad.push(`bar ${bar + 1}: "${how.slice(0, 160)}"`); }
      const chip = pg.locator('header .mode-chip', { hasText: 'major pentatonic' });
      if (!(await chip.count())) bad.push('no major pentatonic to pick');
      else { await chip.first().click(); await pg.waitForTimeout(150);
        const n = await pg.$$eval('.dock-body g.boxlab:not(.all):not(.again)', e => e.length);
        for (let i = 0; i < n; i++) { await pg.locator('.dock-body g.boxlab:not(.all):not(.again)').nth(i).click(); await pg.waitForTimeout(120);
          const per = await pg.evaluate(() => { const c = [0, 0, 0, 0, 0, 0];
            for (const t of document.querySelectorAll('.dock-body g.sc-note:not(.again) > title')) { const m = t.textContent.match(/\(string (\d), fret (\d+)\)/); if (m) c[6 - +m[1]]++; }
            return c; });
          const lab = ((await pg.textContent('.dock-body g.boxlab.on:not(.all) .l')) ?? '').trim();
          if (per.some(k => k < 2 || k > 3) || per.filter(k => k === 3).length > 2 || (i > 0 && per.some(k => k !== 2))) bad.push(`major pentatonic, box ${i + 1} (${lab}): ${per.join('')} notes per string`); } }
      check(!bad.length, some(bad, 6)); } },

  { name: 'blues-words', finding: 'B11, B8', does: 'In the Blues view in A at Beginner, with A7 picked, each chord change reads in plain words ("to the IV: the first change", "back home") and the panel uses none of the listed theory terms, nor "guide tones", "retrogression" or "leading tone". Also at Beginner: the legend reads "home: A, drawn on A minor\'s map" (a blues in A is not in A minor) and calls the ♭7\'s line a line, as Beginner draws it; with A7 picked, no move carries the tag "7th harmonic". At Intermediate, a note that rubs says "bend up 1 fret" or "2 frets", never "+2"; and after a move is shown, picking a note clears the move\'s two chords from under the neck.',
    async run(t) { const bad = [], pg = await t.open('/?view=blues');
      await pg.click('button.root[data-r="9"]').catch(() => {}); await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(150);
      const leg = ((await pg.textContent('.legend')) ?? '').replace(/\s+/g, ' ');
      if (!leg.includes('home: A, drawn on A minor’s map') || /A minor, the blues/.test(leg)) bad.push(`legend: "${leg.slice(0, 90)}"`);
      if (/dotted/.test(leg)) bad.push('Beginner legend calls the ♭7 line dotted');
      await pg.locator('button.bar').first().click(); await pg.waitForTimeout(150);
      if (/7th harmonic/.test(await panelText(pg))) bad.push('Beginner: a move carries "7th harmonic"');
      { const bt = await panelText(pg), words = [...t.cfg.beginner_jargon.words, 'guide tone', 'retrogression', 'leading tone'].filter(w => new RegExp(`\\b${w}`, 'i').test(bt));
        if (words.length) bad.push(`Beginner's Blues panel says: ${words.join(', ')}`);
        if (!/to the IV: the first change/.test(bt) || !/back home/.test(bt)) bad.push('Beginner: the moves are not in plain words ("to the IV: the first change", "back home")'); }
      await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(150);
      const mv = pg.locator('aside.panel button.move').first();
      if (await mv.count()) { await mv.click(); await pg.waitForTimeout(150);
        if (!(await pg.$('.dock-body .ds-subject .pc.other'))) bad.push('a move shows no pair over the neck'); }
      const notes = pg.locator('.mapwrap svg g.note circle'), n = await notes.count(); let rub = '';
      // the first note a user can click: on screen, not under the neck's dock (the map opens zoomed in: F16)
      const seen = await pg.evaluate(() => [...document.querySelectorAll('.mapwrap svg g.note circle')].findIndex(c => {
        const r = c.getBoundingClientRect(); return c.parentNode.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
      if (seen < 0) bad.push('no note on the map can be clicked');
      else { await notes.nth(seen).click(); await pg.waitForTimeout(60);
        if (await pg.$('.dock-body .ds-subject .pc.other')) bad.push('after a note is picked the move’s two chords stay under the neck'); }
      for (let i = 0; i < n && !rub; i++) { await notes.nth(i).click({ force: true }).catch(() => {}); await pg.waitForTimeout(60);
        const txt = await panelText(pg); if (/rubs: bend/.test(txt)) rub = txt.match(/rubs: bend[^\n]*/)[0]; }
      if (!rub) bad.push('no note that rubs found'); else if (!/bend up \d frets? to/.test(rub) || /\+\d/.test(rub)) bad.push(`"${rub}"`);
      check(!bad.length, some(bad, 6)); } },

  { name: 'td-words', finding: 'S2, RRA1, RRA5', does: 'In C at Advanced, with color set to Distances (TD₁₂ at first): the legend reads "tonal distance (TD₁₂), the app’s own measure", and the Distances color button, its menu\'s TD₁₂ and the legend each say, in their tooltip, that TD₁₂ is tonal distance on the frets, the app\'s own measure, with no log₂, odd limit or Partch. Picking a chord outside the key that is close by (C minor), its panel labels every tonal-distance figure "TD₁₂", never a bare "TD", its "Close by" line carries no definition, and nowhere in the panel or the ⓘ article on TD does the app say what the ear hears.',
    async run(t) { const bad = [], pg = await t.open('/'); const S = 'TD₁₂ is tonal distance on the frets', M = "this app's own measure";
      await pg.click('button[data-level=advanced]').catch(() => {}); await pg.click('button[data-c=dist]'); await pg.waitForTimeout(150);
      const leg = ((await pg.textContent('.legend')) ?? '').replace(/\s+/g, ' ');
      if (!leg.includes('tonal distance (TD₁₂), the app’s own measure')) bad.push(`legend: "${leg.slice(0, 120)}"`);
      for (const sel of ['button[data-c=dist]', '.dist-menu [data-d=td]', '.ckey .cb .k']) {
        const tt = (await pg.getAttribute(sel, 'title').catch(() => null)) ?? '';
        if (!tt.includes(S) || !tt.includes(M) || /log₂|odd limit|Partch/.test(tt)) bad.push(`${sel}: tooltip "${tt.slice(0, 80)}"`); }
      { const l = ((await pg.textContent('.dist-menu [data-d=td]')) ?? '').trim(); if (l !== 'TD₁₂') bad.push(`the Distances menu's choice reads "${l}"`); }
      const ab = pg.locator('.mapwrap svg g.tri', { hasText: /^Cm( |$)/ }).first();
      if (await ab.count()) { await ab.click({ force: true }); await pg.waitForTimeout(150);
        const txt = await panelText(pg);
        if (/\bTD(?!₁₂)\s*\d/.test(txt)) bad.push('the panel prints a figure as plain "TD"');
        if (!/TD₁₂ \d\.\d\d/.test(txt)) bad.push('the panel shows no TD₁₂ figure');
        if (!/Close by/.test(txt)) bad.push('Cm has no "Close by" line'); else if (/log₂|odd limit|Partch/.test(txt)) bad.push('the panel carries the definition (log₂, odd limit, Partch)');
        if (/by ear|to the ear|for the ear/i.test(txt)) bad.push('the panel says what the ear hears'); } else bad.push('no Cm triangle on the map');
      await pg.locator('aside.panel .pdist .info').last().click().catch(() => {}); await pg.waitForTimeout(150);
      const pop = ((await pg.textContent('body')) ?? '');
      if (/by ear|to the ear|what the ear hears/i.test(pop)) bad.push('the page says what the ear hears');
      check(!bad.length, some(bad, 6)); } },

  { name: 'blues-harmonics', finding: 'S1, B9, KB-harmonic7, KB-bluesScale, RRB3, RRB4, RRB5', does: 'In the Blues view, the picture of the blue areas names them blue 3rd, blue 5th and blue 7th (never "7th harmonic" as an area\'s name) and its key says "blue areas"; the chord table gives each root with its 3rd, 5th and ♭7 and, on its own row, the nearest harmonic; with A7 picked at Advanced the lead line says the pentatonic notes "fit A7", not that they "are harmonics of A", and no move is tagged "7th harmonic". Also: in the Blues view, the article Blues basics gives the harmonic series as one explanation ("One explanation: a dominant 7th is close to harmonics 4 : 5 : 6 : 7 of its root …", "The fretted ♭7 is 31¢ above harmonic 7", "Singers, slides and bends can reach the lower pitch") and never call the 7th harmonic "the true ♭7"; the picture of the blue areas between the frets prints no ratio (a blue note is an area, not a ratio).',
    async run(t) { const bad = [], pg = await t.open('/?view=blues&kb=entry:bluesBasics'); await pg.waitForTimeout(250);   // (the article's own page: its link opens Chapter 20, which tells it)
      const all = ((await pg.textContent('body')) ?? '').replace(/\s+/g, ' ');
      for (const w of ['One explanation: a dominant 7th is close to harmonics 4 : 5 : 6 : 7 of its root', 'The fretted ♭7 is 31¢ above harmonic 7', 'Singers, slides and bends can reach the lower pitch'])
        if (!all.includes(w)) bad.push(`missing: "${w}"`);
      if (/the true ♭7/i.test(all)) bad.push('"the true ♭7" is shown');
      const between = await pg.$$eval('svg.between text', ts => ts.map(t => t.textContent ?? ''));
      if (!between.length) bad.push('no picture of the blue areas'); else if (between.some(x => /\d\/\d/.test(x))) bad.push(`a ratio in the blue areas: ${between.filter(x => /\d\/\d/.test(x)).join(', ')}`);
      if (!between.includes('blue 7th') || between.includes('7th harmonic') || between.includes('between frets') || !between.includes('blue areas')) bad.push(`the picture's labels: ${between.filter(x => /blue|harmonic|frets/.test(x)).join(', ')}`);
      if (/Each root with its harmonics/.test(all) || !/Each root with its 3rd, 5th and ♭7: a dominant 7th/.test(all) || !/nearest harmonic/.test(all)) bad.push('the chord table states the chord as harmonics');
      await pg.click('[data-tab=home]'); await pg.click('button[data-level=advanced]').catch(() => {}); await pg.click('button.root[data-r="9"]').catch(() => {});
      await pg.locator('button.bar').first().click(); await pg.waitForTimeout(150);
      const pt = await panelText(pg);
      if (/are harmonics of/.test(pt) || !/pentatonic notes fit A7/.test(pt)) bad.push('Advanced: the lead line calls fretted notes harmonics');
      const tags = await pg.$$eval('aside.panel .moves-r .mline', ls => ls.map(l => l.textContent ?? ''));
      if (tags.some(x => /7th harmonic/.test(x))) bad.push('a move is tagged "7th harmonic"'); if (!tags.some(x => /blue 7th/.test(x))) bad.push('no move is tagged "blue 7th"');
      check(!bad.length, some(bad, 6)); } },

  { name: 'facts-on-screen', finding: 'F335, F337', does: 'With G Mixolydian as home, pick G7: the panel says it is home, with no way home from it. In C major set Cmaj7 beside A7: the page of the two gives their numerals, I and VI7, and never a letter for one. The same move, IVm6 to I, has one name in C and in D♭: the minor plagal cadence. In A minor pick AmMaj7: E7 leads to it, and nothing says it is in a natural-minor loop.',
    async run(t) { const bad = [], lv = async p => { await p.click('button[data-level=advanced]'); await p.waitForTimeout(350); return (await panelText(p)).replace(/\s+/g, ' '); };
      const m = await t.open('/?chord=G7#0-mixolydian'), home = await lv(m); if (!/\bhome\b/i.test(home.slice(0, 260)) || /secondary dominant|V7 of|V7\/|outside/i.test(home.slice(0, 260))) bad.push(`G7 in G Mixolydian: ${home.slice(0, 260)}`); await m.close().catch(() => {});
      const w = await t.open('/?chord=Cmaj7&to=A7#0'), two = await lv(w); if (!/\bI(maj7)?\b/.test(two.slice(0, 400)) || !/VI7/.test(two.slice(0, 400))) bad.push(`Cmaj7 → A7: ${two.slice(0, 400)}`); await w.close().catch(() => {});
      for (const [c, k] of [['Fm6', 0], ['G♭m6', 1]]) { const p = await t.open(`/?chord=${encodeURIComponent(c)}#${k}`), x = await lv(p); if (!/Minor plagal cadence/.test(x)) bad.push(`${c} in key ${k}: no minor plagal cadence in: ${x.slice(0, 300)}`); await p.close().catch(() => {}); }
      { const p = await t.open('/?chord=AmMaj7#9m'), x = await lv(p); if (!/E7 ?V7 → i\(maj7\)/.test(x) || /natural minor|Aeolian cadence/i.test(x)) bad.push(`AmMaj7 in A minor: ${x.slice(0, 600)}`); await p.close().catch(() => {}); }
      check(!bad.length, some(bad, 4)); } },
  { name: 'one-name', finding: 'S3, KB-kingdoms, RRA2, RRA3', does: 'In C major the neck names its five places "boxes" ("C (3) box"); type G and each box keeps its name and number, with the shape G takes there under it, with no number ("E shape": a number belongs to a box). In A minor, Key basics heads its first step "Three roots of C major (I, IV, V)" and calls C "C major\'s home", not "home". Pick the note F♯: it is "Outside C major". The legend\'s distance is in half steps, not frets. In the Blues view the legend and the blues basics call A, D and E "the three roots", never "the fundamentals" or a parent and a child, and nothing on screen says "the Blues Bend", "clashes" or "semitone".',
    async run(t) { const bad = [], pg = await t.open('/#C'); await pg.waitForTimeout(150);
      const words = async () => pg.$$eval('.dock-body g.boxlab:not(.all) .w', e => [...new Set(e.map(x => x.textContent.trim()))]);
      const w0 = await words(); if (w0.join() !== 'box') bad.push(`with no chord the boxes are called: ${w0.join(', ')}`);
      await type(pg, 'G'); await pg.waitForTimeout(150);
      // (with a chord, each box keeps its name and number, and the chord's shape there is under it, with no number: F19)
      const w1 = await words(); if (w1.join() !== 'box') bad.push(`with G on the neck the boxes are called: ${w1.join(', ')}`);
      const shs = await pg.$$eval('.dock-body g.boxlab:not(.all) .sh', e => e.map(x => x.textContent.trim()));
      if (shs.length !== 9 || shs.some(x => !/^[CAGED] shape$/.test(x))) bad.push(`with G on the neck the shapes under the boxes read: ${shs.join(', ') || 'nothing'}`);
      const onSh = await pg.evaluate(() => { const sh = document.querySelector('.dock-body g.boxlab.on .sh'), l = document.querySelector('.dock-body g.boxlab.on .l');
        return sh && l ? getComputedStyle(sh).fill !== getComputedStyle(l).fill : false; });
      if (!onSh) bad.push('with G on the neck the picked box’s shape is missing, or drawn in the pill’s own white');
      const boxNums = await pg.$$eval('.dock-body g.boxlab:not(.all) .n', e => e.length);
      if (boxNums !== 9) bad.push(`with G on the neck ${boxNums} of the 9 box buttons (five boxes, four again 12 frets up) carry their number`);
      { const m = await t.open('/?kb=entry:keyBasics#9m'); await m.waitForFunction(() => /Three roots/.test(document.querySelector('aside.kb')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => {}); const kb = ((await m.textContent('aside.kb')) ?? '').replace(/\s+/g, ' ');
        if (!kb.includes('Three roots of C major (I, IV, V)')) bad.push('A minor: the first step is not headed "Three roots of C major (I, IV, V)"');
        if (!kb.includes('C major’s home')) bad.push('A minor: C is not called "C major’s home"'); await m.close().catch(() => {}); }
      const fs = pg.locator('.mapwrap svg g.note', { hasText: /^F♯/ }).first();
      if (await fs.count()) { await fs.click({ force: true }); await pg.waitForTimeout(150);
        const txt = await panelText(pg); if (!/Outside C major/.test(txt) || /Off the/.test(txt)) bad.push(`F♯: "${txt.slice(0, 80)}"`); } else bad.push('no F♯ on the map');
      await pg.click('.dist-more').catch(() => {}); await pg.click('.dist-menu [data-d=vl]').catch(() => {}); await pg.waitForTimeout(120);
      const leg = ((await pg.textContent('.legend')) ?? '').replace(/\s+/g, ' ');
      if (!/voice-leading distance \(VL, half steps\)/.test(leg) || /in frets|VL, frets/.test(leg)) bad.push(`VL legend: "${leg.slice(0, 120)}"`);
      const b = await t.open('/?view=blues&kb=bluesBasics'); await b.waitForTimeout(250);
      const all = ((await b.textContent('body')) ?? '').replace(/\s+/g, ' ');
      if (!/the three roots/.test(all)) bad.push('the Blues view never says "the three roots"');
      for (const re of [/\bfundamentals\b/i, /the parent/i, /the Blues Bend/, /\bclash/i, /semitone/i]) if (re.test(all)) bad.push(`the Blues view says ${re}`);
      check(!bad.length, some(bad, 6)); } },

  { name: 'beginner-map', finding: 'M3, M6', does: 'In E♭ major at Beginner every chord on the map has one name (the home chord reads "E♭ (I)", never "E♭ / D♯"), and no note carries a caret. Turn Scale boundary on: the legend says what the red band is ("D°, the scale\'s diminished chord"), the map does not say "tritone", and a click on the name "D° (vii°)" opens that chord\'s panel, as a click on any of the other six does. At Intermediate the same click works too.',
    async run(t) { const bad = [], pg = await t.open('/#3'); await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(150);
      const labels = await pg.$$eval('.mapwrap svg g.tri text', e => e.map(x => x.textContent ?? '').filter(x => x && x !== '★'));
      const two = labels.filter(x => / \/ /.test(x)); if (two.length) bad.push(`chords with two names: ${two.slice(0, 4).join(', ')}`);
      if (!labels.includes('E♭ (I)')) bad.push(`the home chord is not "E♭ (I)": ${labels.filter(x => /\(I\)/.test(x)).join(', ')}`);
      const all = (await pg.textContent('.mapwrap svg')) ?? ''; if (/\u0302/.test(all)) bad.push('a caret degree on the map');
      await pg.click('button.toggle[data-l=scale]'); await pg.waitForTimeout(150);
      const leg = ((await pg.textContent('.legend')) ?? '').replace(/\s+/g, ' ');
      if (!/D°, the scale’s diminished chord/.test(leg)) bad.push(`the legend does not explain the red band: "${leg.slice(0, 140)}"`);
      if (/tritone/i.test(((await pg.textContent('.mapwrap svg')) ?? '') + leg)) bad.push('Beginner’s map or legend says "tritone"');
      for (const lv of ['beginner', 'intermediate']) { await pg.click(`button[data-level=${lv}]`); await pg.waitForTimeout(120);
        const dim = pg.locator('.mapwrap svg g.dimlab'); if (!(await dim.count())) { bad.push(`${lv}: no label for the diminished chord`); continue; }
        await dim.click({ force: true }); await pg.waitForTimeout(200);
        const head = ((await pg.textContent('aside.panel h2').catch(() => '')) ?? '').trim();
        if (!/^D°/.test(head)) bad.push(`${lv}: a click on "D° (vii°)" opened "${head.slice(0, 30)}"`); await pg.fill('#chord-in', ''); await pg.waitForTimeout(80); }
      check(!bad.length, some(bad, 6)); } },

  { name: 'beginner-popups', finding: 'H4', does: 'At Beginner, click every ⓘ on screen in the Key view (C major, then with G typed, then with A♭, a chord from outside the key, then with Am picked on the map, where "What leads here" says "…leads into Am is E7. Its own pull chord." with no numeral) and in the Blues view (A, then with A7 picked): no popup uses one of the listed theory terms, or a measure Beginner is not shown (TD, VL), or a thing Beginner\'s screen lacks (guide tones, the harmonic numbers of a fit, a mode, All boxes, triads on the neck, the major pentatonic), and each still gives a one-line answer.',
    async run(t) { const bad = new Set(), words = t.cfg.beginner_jargon.words; let seen = 0;
      const sweep = async (pg, where) => { const n = await pg.$$eval('button.info', e => e.filter(x => x.getClientRects().length).length);
        for (let i = 0; i < n; i++) { const b = pg.locator('button.info:visible').nth(i); if (!(await b.count())) break;
          await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click({ force: true }).catch(() => {}); await pg.waitForTimeout(40);
          if (await pg.evaluate(() => document.querySelector('.info-pop').hidden)) continue;
          const head = ((await pg.textContent('.info-pop h3')) ?? '').trim(), txt = ((await pg.innerText('.info-pop')) ?? '').replace('More in the book', '').replace(/\s+/g, ' '); seen++;
          const hit = [...words.filter(w => new RegExp(`\\b${w}`, 'i').test(txt)), ...(/\bTD\b|TD₁₂|\bVL\b/.test(txt) ? ['TD or VL'] : []),
            ...(txt.match(/guide tones?|harmonic 1, 3|\ba mode\b|All boxes|or all five|shapes and triads|the major pentatonic/gi) ?? [])];   // (RSB4, RSB7: what Beginner's screen lacks)
          if (hit.length) { bad.add(`${where}, "${head}": ${hit.join(', ')}`); if (process.argv.includes('--examples')) console.log(`    ${where} · ${head} [${hit.join(', ')}]\n      ${txt.slice(0, 400)}`); }
          if (((await pg.textContent('.info-pop .info-lead')) ?? '').trim().length < 9) bad.add(`${where}, "${head}": no answer`);
          await pg.keyboard.press('Escape'); } };
      const k = await t.open('/'); await k.click('button[data-level=beginner]'); await k.waitForTimeout(150); await sweep(k, 'Key');
      await type(k, 'G'); await k.waitForTimeout(150); await sweep(k, 'Key, G');
      await type(k, 'Ab'); await k.waitForTimeout(150); await sweep(k, 'Key, A♭');
      // a chord picked on the map: "What leads here" answers in the panel's plain words, with no numeral (RSB2)
      await type(k, ''); await k.locator('.mapwrap svg g.tri', { hasText: /^Am/ }).first().click(); await k.waitForTimeout(200); await sweep(k, 'Key, Am picked');
      { const i = k.locator('section.csec', { hasText: 'What leads here' }).locator('button.info').first();
        if (await i.count()) { await i.click({ force: true }); await k.waitForTimeout(60); const txt = ((await k.innerText('.info-pop')) ?? '').replace(/\s+/g, ' ');
          if (!/leads into Am is C\. Its relative/.test(txt) || /\(V7\/vi\)|secondary dominant|pulls toward/i.test(txt)) bad.add(`"What leads here" with Am picked: "${txt.slice(0, 140)}"`);
          await k.keyboard.press('Escape'); } else bad.add('no ⓘ beside "What leads here" with Am picked'); }
      const b = await t.open('/?view=blues'); await b.click('button.root[data-r="9"]').catch(() => {}); await b.click('button[data-level=beginner]'); await b.waitForTimeout(150); await sweep(b, 'Blues');
      await b.locator('button.bar').first().click(); await b.waitForTimeout(150); await sweep(b, 'Blues, A7');
      // a blues in E♭ is spelled in flats everywhere: the map's chords and every popup (RSB1, RSA3)
      await b.click('button.root[data-r="3"]'); await b.waitForTimeout(200); const before = bad.size; await sweep(b, 'Blues in E♭');
      const mapNames = await b.$$eval('.mapwrap svg g.tri text', e => e.map(x => x.textContent ?? '')), sharp = mapNames.filter(x => /^(D♯|G♯|A♯|E♯)/.test(x));
      if (sharp.length) bad.add(`Blues in E♭: the map names ${sharp.slice(0, 4).join(', ')}`);
      { const n = await b.$$eval('button.info', e => e.filter(x => x.getClientRects().length).length);
        for (let i = 0; i < n; i++) { const x = b.locator('button.info:visible').nth(i); if (!(await x.count())) break; await x.click({ force: true }).catch(() => {}); await b.waitForTimeout(40);
          const txt = (await b.innerText('.info-pop').catch(() => '')) ?? ''; if (/D♯|G♯7|A♯7|E♯|𝄪/.test(txt)) bad.add(`Blues in E♭: a popup spells in sharps: "${txt.replace(/\s+/g, ' ').slice(0, 90)}"`);
          await b.keyboard.press('Escape'); } }
      check(seen >= 15, `only ${seen} popups opened`); check(!bad.size, some([...bad], 8)); } },

  { name: 'beginner-prl', finding: 'RSB12', does: 'In C major at Beginner pick Am on the map: the map shows a P, an R and an L badge on its edges, and each of the panel\'s three "Smoothest moves" rows carries one of those letters beside its plain words, so a badge can be matched to its row.',
    async run(t) { const pg = await t.open('/?chord=Am'); await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(250);
      const map = (await pg.$$eval('.mapwrap svg g.badge', e => e.map(x => (x.querySelector('text')?.textContent ?? '').trim()))).filter(x => /^[PRL]$/.test(x)).sort();
      const rows = await pg.locator('section.csec', { hasText: 'Smoothest moves' }).locator('button.mrow').evaluateAll(e => e.map(x => ({ b: (x.querySelector('.mbadge')?.textContent ?? '').trim(), t: (x.querySelector('.term')?.textContent ?? '').trim() })));
      const letters = rows.map(r => r.b).filter(x => /^[PRL]$/.test(x)).sort();
      check(map.join() === 'L,P,R', `the map shows the badges ${map.join() || 'none'}`);
      check(letters.join() === 'L,P,R', `the rows carry ${letters.join() || 'no letter'}: ${rows.map(r => `${r.b} ${r.t}`).join(' · ')}`);
      check(rows.every(r => r.t.length > 5), 'a row lost its plain words'); } },

  { name: 'beginner-tips', finding: 'H5', does: 'At Beginner the controls a tip may not point at are indeed not offered: no VL or TD layer, no Triads and no modes on the neck, and in the Blues view no "Lead over the chord" and no scale choice beside the neck; the ones Beginner\'s tips do point at are there (Scale boundary, Circle of 5ths, the Chord box, the Scale and Chord tabs, Fingers, the box names, the 12 bars). The tip each help card shows points at none of the missing ones (nor at All boxes).',
    async run(t) { const bad = [];
      const labels = async pg => pg.$$eval('button, summary, label', e => e.filter(x => x.getClientRects().length).map(x => (x.textContent ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean));
      const k = await t.open('/?chord=G'); await k.click('button[data-level=beginner]'); await k.waitForTimeout(200);
      const kl = await labels(k);
      for (const w of [/^VL$/, /^TD/, /^Triads?$/, /^6–4$/, / (Dorian|Lydian|Mixolydian|Phrygian|Locrian)$/]) if (kl.some(x => w.test(x))) bad.push(`Key view at Beginner offers ${w}`);
      for (const w of [/^Scale boundary$/, /^Circle of 5ths$/, /^Scale$/, /^Chord$/, /^Fingers$/]) if (!kl.some(x => w.test(x))) bad.push(`Key view at Beginner lacks ${w}`);
      if (!(await k.$('#chord-in'))) bad.push('no Chord box');
      if (!(await k.$$('.dock-body g.boxlab')).length) bad.push('no box names over the neck');
      const b = await t.open('/?view=blues'); await b.click('button[data-level=beginner]'); await b.waitForTimeout(200);
      const bl = await labels(b);
      for (const w of [/^Lead over the chord$/, /blues scale$/, /major pentatonic$/]) if (bl.some(x => w.test(x))) bad.push(`Blues view at Beginner offers ${w}`);
      if ((await b.$$('button.bar')).length !== 12) bad.push('the Blues view does not offer 12 bars');
      for (const pg of [k, b]) { const tips = await pg.$$eval('.gd-text', e => e.map(x => (x.textContent ?? '').trim()).filter(Boolean));
        if (!tips.length) bad.push('a view shows no tip');
        for (const tip of tips) if (/\bVL\b|\bTD\b|Triads 6–4|another mode|Lead over the chord|both pentatonics|Pick a scale|tritone|All boxes|marks the seventh/.test(tip)) bad.push(`a Beginner tip points at a control Beginner lacks: "${tip.slice(0, 70)}"`); }
      check(!bad.length, some(bad, 6)); } },

  { name: 'key-roles', finding: 'K33', does: 'In C major at Intermediate, pick the note F: the panel names it "Subdominant: tends down a half step to 3." and has no "Key role" line. Pick B: "Leading tone". Type each of the key\'s chords (C, Dm, Em, F, G, Am, G7): no panel says "Key role", and no line uses the notes\' private words (the engine, the parent, the sibling, the house, the shadow tonic, the away world). In A minor, the note G is "Subtonic".',
    async run(t) { const bad = [], pg = await t.open('/'); await pg.click('button[data-level=intermediate]').catch(() => {}); await pg.waitForTimeout(150);
      const MET = /Key role|\bengine\b|\bparent\b|\bsibling\b|\bhouse\b|shadow tonic|away world|doorknob|doorbell|semitone/i;
      const note = async (p, name, want) => { const n = p.locator('.mapwrap svg g.note', { hasText: new RegExp(`^${name}( \\(|$)`) }).first();
        if (!(await n.count())) { bad.push(`no ${name} on the map`); return; }
        await n.click({ force: true }); await p.waitForTimeout(150); const txt = await panelText(p);
        if (!txt.includes(want)) bad.push(`${name}: no "${want}"`); if (MET.test(txt)) bad.push(`${name}: "${txt.match(MET)[0]}"`); };
      await note(pg, 'F', 'Subdominant: tends down a half step to 3.');
      await note(pg, 'B', 'Leading tone: a half step under the tonic; tends up to 1.');
      for (const c of ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'G7']) { await type(pg, c); await pg.waitForTimeout(150); const txt = await panelText(pg);
        if (MET.test(txt)) bad.push(`${c}: "${txt.match(MET)[0]}"`); }
      const am = await t.open('/'); await am.click('header button[data-r="9"][data-k="m"]'); await am.click('button[data-level=intermediate]').catch(() => {}); await am.waitForTimeout(150);
      await note(am, 'G', 'Subtonic: a whole step under the tonic; no leading-tone pull.');
      check(!bad.length, some(bad, 6)); } },

  { name: 'circle', finding: 'F23, F247, F251, F252', does: 'Turn on the circle of fifths. The view eases out until the whole map, the torus laid flat, is on screen, all 72 chords of it, and what lies past it goes; it stands a moment; then all of it bends as one piece, no row moving on another and no chord coming or going, till its left and right ends meet and it is the circle, all 72 chords on it, C (I) at the top. The view holds still while it bends, the shape whole on screen with room round it all the way; once it has closed the view eases in once, smoothly, till the circle nearly fills the screen, with some room round it, and rests; the frames come evenly. With G7 picked, turn it off: the same way back, as smooth, ending on the whole map. Press the button again half way: it turns back from where it is.',
    async run(t) { const pg = await t.open('/'), btn = 'button.toggle[data-circle]', bad = [];
      await pg.evaluate(() => { const s = document.querySelector('.mapwrap svg'); window.__film = () => { const f = window.__f = [];
        const tick = n => { if (window.__f !== f || f.length > 1500) return; const r = s.getBoundingClientRect(), dock = document.querySelector('.dock')?.getBoundingClientRect(), foot = dock?.height ? Math.min(r.bottom, dock.top) : r.bottom, g = s.querySelector(':scope > g'), b = g.querySelector('.tris').getBoundingClientRect();
          f.push({ at: n, vb: (s.getAttribute('viewBox') ?? '').split(' ').map(Number), way: s.dataset.way === 'bend', tris: g.querySelectorAll('g.tri').length, halo: g.querySelectorAll('.halo path').length, wide: b.width / b.height, out: Math.max(r.left - b.left, b.right - r.right, r.top - b.top, b.bottom - foot) }); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }; });
      const settled = label => pg.waitForFunction(l => !document.querySelector('.mapwrap svg.circling') && (document.querySelector('.mapwrap svg').getAttribute('aria-label') ?? '').startsWith(l), label, { timeout: 9000 }).then(() => true, () => false);
      const read = async what => { const f = await pg.evaluate(() => { const f = window.__f; window.__f = null; return f; }), way = f.filter(x => x.way), end = f.indexOf(way.at(-1));
        if (way.length < 40) bad.push(`${what}: ${way.length} frames of the way`); if (way.some(x => x.tris !== 72)) bad.push(`${what}: ${[...new Set(way.map(x => x.tris))]} chords on the way, not 72`); if (way.some(x => x.halo)) bad.push(`${what}: the plane past the map is still drawn`);
        const slow = way.slice(3).filter((x, i, a) => i && x.at - a[i - 1].at > 40).length; if (slow > way.length * 0.05) bad.push(`${what}: ${slow} of ${way.length} frames took over 40 ms`);
        // (per frame of 1/60 s: a frame the browser dropped under load doubles a step without being a jump)
        const step = (a, b) => Math.max(...a.vb.map((v, k) => Math.abs(b.vb[k] - v))) / a.vb[2] / Math.max(1, (b.at - a.at) / (1000 / 60)); let worst = 0, during = 0, after = 0; const first = way.findIndex((x, i) => i && x.at - way[0].at > 1250), t1 = way.at(-1).at; for (let i = 1; i < f.length; i++) { const d = step(f[i - 1], f[i]); worst = Math.max(worst, d); if (f[i].way && f[i - 1].way && f[i - 1].at >= way[first].at) during = Math.max(during, d); if (f[i - 1].at > t1 + 1100) after = Math.max(after, d); }
        if (during > 0.0001) bad.push(`${what}: the view moves while it bends, by ${(during * 100).toFixed(2)}% a frame`); { const w = f.slice(end + 1).map(x => x.vb[2]); if (!(w.at(-1) < way.at(-1).vb[2] * 0.99) || w.some((x, i) => i && x > w[i - 1] * 1.0001)) bad.push(`${what}: the view does not ease in once at the end`); if (f.at(-1).out > -4) bad.push(`${what}: no room round it at the end (${Math.round(-f.at(-1).out)}px)`); }
        if (worst > 0.05) bad.push(`${what}: the view jumps by ${(worst * 100).toFixed(1)}% of its width in one frame`); if (after > 0.001) bad.push(`${what}: the view moves by ${(after * 100).toFixed(1)}% after the way has ended`); return way; };
      await pg.evaluate(() => window.__film()); await pg.click(btn); if (!(await settled('Circle'))) bad.push('the circle never closes'); await pg.waitForTimeout(1500);
      { const way = await read('on'), still = way.filter(x => x.wide > 2.5 && x.out < -2); if (still.length < 10) bad.push('the whole flat torus is never on screen before it bends');
        const from = way.indexOf(still[0]), out = Math.max(...way.slice(from).map(x => x.out)); if (out > -2) bad.push(`the shape runs ${Math.round(out)}px off the screen on the way`);
        const w = way.slice(from).map(x => x.wide); if (w.some((x, i) => i && x > w[i - 1] * 1.05)) bad.push('it does not close steadily'); if (Math.abs(w.at(-1) - 1) > 0.06) bad.push(`it ends ${w.at(-1).toFixed(2)} times as wide as tall`); }
      { const c = await pg.evaluate(() => { const R = e => e.getBoundingClientRect(), all = R(document.querySelector('.mapwrap svg .tris')), t = [...document.querySelectorAll('.mapwrap svg g.tri')], h = t.filter(g => g.textContent.replace('★', '').trim().startsWith('C (I)')).map(g => R(g.querySelector('polygon')));
          return { n: t.length, names: new Set(t.map(g => g.querySelector('text').textContent.split(' ')[0])).size, h: h.length, up: h[0] && h[0].bottom < all.top + all.height / 2, off: h[0] && Math.abs(h[0].left + h[0].width / 2 - all.left - all.width / 2) / all.width, seam: document.querySelectorAll('.mapwrap svg .seam').length }; });
        if (c.n !== 72 || c.h !== 1 || !c.up || c.off > 0.1) bad.push(`the circle: ${JSON.stringify(c)}`); }
      // (back with a chord picked: as smooth with all that it draws, F268)
      await pg.fill('#chord-in', 'G7'); await pg.waitForTimeout(900);
      await pg.evaluate(() => window.__film()); await pg.click(btn); if (!(await settled('Neighborhood'))) bad.push('the flat map is not back'); await pg.waitForTimeout(1500); await read('off');
      if (await pg.$$eval('.mapwrap svg g.tri', e => e.length) !== 72) bad.push('the flat map is not whole after turning it off');
      // turned back half way: from where it is
      await pg.click(btn); await pg.waitForTimeout(2300); await pg.evaluate(() => window.__film()); await pg.waitForTimeout(100); await pg.click(btn); if (!(await settled('Neighborhood'))) bad.push('turned back half way, the flat map does not return');
      { const w = (await pg.evaluate(() => { const f = window.__f; window.__f = null; return f; })).filter(x => x.way).map(x => x.wide); if (!w.length || w.some((x, i) => i && Math.abs(Math.log(x / w[i - 1])) > 0.25)) bad.push('turned back half way, it jumps'); }
      check(!bad.length, some(bad, 8)); } },

  { name: 'circle-picked', finding: 'F268', does: 'Pick a chord, a note, a 7th with a move to go to, or a chord with no triangle, and turn on the circle of fifths: it stays picked all the way. In every frame its rings, and the ring of a minor key\'s raised 7th, stand on their notes, its outline ends on them, P, L and R stand on its edges and the + by its name; on the circle it is still picked, and the same on the way back. Chosen on the way, a chord is on the bent map at once. The panel never leaves it.',
    async run(t) { const bad = [];
      await Promise.all([['Am', '/?chord=Am#0'], ['E7 to Am', '/?chord=E7&to=Am#9m'], ['the note G', '/?note=G#0'], ['Fsus4', '/?chord=Fsus4#0'], ['B°', '/?chord=B°#0']].map(async ([what, url]) => {
        const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }), btn = 'button.toggle[data-circle]', name = () => pg.inputValue('#chord-in'), was = await (await pg.waitForTimeout(600), name());
        const where = () => pg.evaluate(() => { const c = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, notes = [...document.querySelectorAll('.mapwrap svg .notes > g')].map(n => [n.dataset.n, c(n.querySelector('circle'))]); return [...document.querySelectorAll('.mapwrap svg :is(.sel, .pick, .trans) circle')].filter(e => e.getBoundingClientRect().width).map(e => { const p = c(e); return notes.map(([n, q]) => [Math.hypot(q[0] - p[0], q[1] - p[1]), n]).sort((a, b) => a[0] - b[0])[0][1]; }).sort().join(' '); });
        const film = async (label, mid) => { await pg.evaluate(() => { const svg = document.querySelector('.mapwrap svg'), out = window.__off = { n: 0, none: 0, far: {} }, tick = () => { if (window.__off !== out) return; requestAnimationFrame(tick); if (svg.dataset.way !== 'bend') return; out.n++;
            const g = [...svg.children].filter(e => e.tagName === 'g').find(e => e.querySelector(':scope > .notes')), to = e => { const m = e.getScreenCTM(); return (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }, num = (e, k) => Number(e.getAttribute(k));
            const notes = [...g.querySelectorAll('.notes > g')].map(n => { const c = n.querySelector('circle'); return to(c)(num(c, 'cx'), num(c, 'cy')); }), near = p => Math.min(...notes.map(n => Math.hypot(n[0] - p[0], n[1] - p[1]))), note = (k, p) => { out.far[k] = Math.max(out.far[k] ?? 0, near(p)); };
            const rings = [...g.querySelectorAll('.sel circle, .pick .body circle, .trans > circle, .blues > circle, .back > circle')]; if (!g.querySelector('.sel :is(circle, line), .pick :is(circle, line)')) out.none++;
            for (const c of rings) note(`ring ${c.closest('.sel, .pick, .trans, .blues, .back').getAttribute('class')}`, to(c)(num(c, 'cx'), num(c, 'cy')));
            for (const l of g.querySelectorAll('.sel line, .pick line, .trans-base line')) { note('outline', to(l)(num(l, 'x1'), num(l, 'y1'))); note('outline', to(l)(num(l, 'x2'), num(l, 'y2'))); }
            const lines = [...g.querySelectorAll('.sel line, .pick line')].map(l => to(l)((num(l, 'x1') + num(l, 'x2')) / 2, (num(l, 'y1') + num(l, 'y2')) / 2));
            for (const b of g.querySelectorAll('.badges .badge circle')) { const p = to(b)(num(b, 'cx'), num(b, 'cy')); out.far.badge = Math.max(out.far.badge ?? 0, Math.min(...lines.map(l => Math.hypot(l[0] - p[0], l[1] - p[1])))); } }; requestAnimationFrame(tick); });
          await pg.click(btn); if (mid) { await pg.waitForFunction(() => { const b = document.querySelector('.mapwrap svg .tris').getBoundingClientRect(); return document.querySelector('.mapwrap svg.circling') && b.width / b.height < 2.4; }, null, { timeout: 9000, polling: 'raf' }); await mid(); }
          await pg.waitForFunction(() => { const b = document.querySelector('.mapwrap svg .tris').getBoundingClientRect(); return document.querySelector('.mapwrap svg.circling') && b.width / b.height < 2; }, null, { timeout: 9000, polling: 'raf' }); const on = await where();
          await pg.waitForFunction(l => !document.querySelector('.mapwrap svg.circling') && document.querySelector('.mapwrap svg').getAttribute('aria-label').startsWith(l), label, { timeout: 12000 }); await pg.waitForTimeout(1200); { const at = await where(); if (at !== on) bad.push(`${what}, ${label}: on ${on} on the way, on ${at} at the end`); }
          const o = await pg.evaluate(() => { const o = window.__off; window.__off = null; return o; }), far = Object.entries(o.far).filter(([, v]) => v > 1.5).map(([k, v]) => `${k} ${v.toFixed(1)}px`); if (o.n < 40) bad.push(`${what}, ${label}: ${o.n} frames`); if (o.none) bad.push(`${what}, ${label}: nothing picked in ${o.none} of ${o.n} frames`); if (far.length) bad.push(`${what}, ${label}: off its place by ${far.join(', ')}`); };
        const still = async w => { const s = await pg.evaluate(() => !!document.querySelector('.mapwrap svg :is(.sel, .pick) :is(circle, line)')); if (!s || await name() !== was) bad.push(`${what}: ${w} "${await name()}" is chosen, ${s ? 'drawn' : 'not drawn'}`); };
        await film('Circle'); await still('on the circle'); await film('Neighborhood'); await still('back on the map');
        if (what === 'Am') { await film('Circle', async () => { await pg.fill('#chord-in', 'Dm'); await pg.waitForTimeout(300); }); if (await name() !== 'Dm') bad.push(`chosen on the way: "${await name()}"`); } }));
      check(!bad.length, some(bad, 8)); } },

  { name: 'torus-3d', finding: 'F248, F250', does: 'Open the ⓘ beside Circle of 5ths: its button offers the whole map rolled up into a torus, in 3D. Click it: the book opens on that figure, drawn in 3D: the app\'s map, flat. Press Roll it up: its top and bottom rows meet in front and it is a tube, the view rises above it, then its ends meet in front and it is a torus, and the view goes in to it, the frames coming evenly, and the words beside it say each step; the button then offers to unroll it. Drag it: it turns, and stops by itself. Click a note: that note is named and lit. Unrolled and turned right round with the arrow keys, its back carries the same names as its front. Turn the wheel over it: the page scrolls. The map behind keeps its place.',
    async run(t) { const pg = await t.open('/'), bad = []; const errs = []; pg.on('pageerror', e => errs.push(e.message.split('\n')[0]));
      const view0 = await pg.getAttribute('.mapwrap svg', 'viewBox');
      await pg.click('button.info[data-kb=circle]'); const tease = pg.locator('.info-pop .info-more'); if (!/torus, in 3D/.test(await tease.textContent())) bad.push('the ⓘ does not offer the torus'); await tease.click();
      const fig = pg.locator('.book-fig-torus').first(); await fig.waitFor({ timeout: 8000 }); await pg.waitForTimeout(600);
      const box = await fig.locator('canvas, svg').first().boundingBox(), size = pg.viewportSize(); if (!box || box.y < 0 || box.y + box.height > size.height) bad.push(`the figure is not on screen where the book opens (${JSON.stringify(box)})`);
      if (!(await fig.locator('canvas').count())) bad.push('drawn without WebGL'); const said = () => fig.locator('.book-readout').textContent(), pic = async () => (await fig.locator('canvas').screenshot()).toString('base64');
      if (!/^Flat/.test(await said())) bad.push(`it opens as "${await said()}"`); const flat = await pic();
      await pg.evaluate(() => { const f = window.__fr = []; let l = 0; const tick = n => { if (l) f.push(n - l); l = n; if (f.length < 900 && !window.__stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        const s = window.__said = [], r = document.querySelector('.book-fig-torus .book-readout'); new MutationObserver(() => s.push(r.textContent.split(/[.:]/)[0])).observe(r, { childList: true, characterData: true, subtree: true }); });
      await fig.locator('.book-btn-play').click(); if (!(await pg.waitForFunction(() => /^A torus/.test(document.querySelector('.book-fig-torus .book-readout').textContent), null, { timeout: 12000 }).then(() => true, () => false))) bad.push('it never becomes a torus');
      const { f, s } = await pg.evaluate(() => { window.__stop = true; return { f: window.__fr.slice(5), s: window.__said }; }), slow = f.filter(x => x > 40).length; // (a test browser with no graphics processor draws 3D in software: its frames say nothing about a reader's)
      const soft = await fig.locator('canvas').evaluate(c => { const g = c.getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software/i.test(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''); });
      if (slow > f.length * (soft ? 0.5 : 0.05)) bad.push(`${slow} of ${f.length} frames took over 40 ms`);
      if (s.join('|') !== 'The top and bottom rows come round to meet|A tube|The tube’s ends come round to meet|A torus') bad.push(`the steps said: ${s.join(' | ')}`);
      if (!(await pg.waitForFunction(() => document.querySelector('.book-fig-torus .book-btn-play').textContent.trim() === 'Unroll it', null, { timeout: 4000 }).then(() => true, () => false))) bad.push('the button does not offer to unroll it');
      const ring = await pic(); if (ring === flat) bad.push('the picture did not change');
      // (home, lit at first, is the map's red, flat and rolled up; another note clicked is not: F387)
      const reds = async src => pg.evaluate(async src => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 197) < 9 && Math.abs(d[i + 1] - 48) < 9 && Math.abs(d[i + 2] - 48) < 9) n++; return n; }, src);
      { const a = await reds(flat), b = await reds(ring); if (a < 100 || b < 20) bad.push(`home is not red: ${a} red points flat, ${b} rolled up`); }
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2; await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 60, cy + 10, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(2500);
      const turned = await pic(); if (turned === ring) bad.push('a drag does not turn it'); await pg.waitForTimeout(300); if (await pic() !== turned) bad.push('it does not come to rest');
      await fig.locator('.book-seg button[data-v=all]').click(); const was = await said(); let lit = was;
      for (let i = 0; i < 60 && lit === was; i++) { await pg.mouse.click(cx - 110 + (i % 12) * 20, cy + box.height * (0.12 + 0.07 * Math.floor(i / 12))); lit = await said(); } if (lit === was) bad.push('no click lights a note'); else { const n = await reds(await pic()); if (n > 20) bad.push(`another note lit, ${n} points are still home's red`); }
      // the back of the sheet (F250): flat, then turned half way round: as much written on it as on the front
      { const p2 = await t.open('/?kb=circle#0'); const f2 = p2.locator('.book-fig-torus canvas').first(); await f2.waitFor({ timeout: 8000 }); await p2.waitForTimeout(600); const front = (await f2.screenshot()).toString('base64');
        const count = async src => p2.evaluate(async src => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 270) n++; return n; }, src);
        await p2.focus('.book-fig-torus canvas'); for (let i = 0; i < 21; i++) await p2.keyboard.press('ArrowRight'); await p2.waitForTimeout(300); const a = await count(front), b = await count((await f2.screenshot({ path: `.ui-check/shots/torus-back-${t.target}.png` })).toString('base64')); if (b < a * 0.75) bad.push(`the back of the sheet is not named as the front is (${b} dark pixels, ${a} on the front)`); }
      const top = () => pg.evaluate(() => { let e = document.querySelector('.book-fig-torus'); while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e ? e.scrollTop : -1; });
      const y0 = await top(); await pg.mouse.move(cx, cy); await pg.mouse.wheel(0, 120); await pg.waitForTimeout(300); if (await top() === y0) bad.push('the wheel over it does not scroll the page');
      if (await pg.getAttribute('.mapwrap svg', 'viewBox') !== view0) bad.push('the app\'s map moved'); if (errs.length) bad.push(errs[0]);
      check(!bad.length, some(bad, 6)); } },

  { name: 'phone', finding: 'U3', does: 'On a phone (390 × 844): the page does not scroll sideways, and after picking a chord its panel is on screen.',
    async run(t) { const pg = await t.open('/?chord=G', { viewport: PHONE, mobile: true }); await pg.waitForTimeout(300);
      const r = await pg.evaluate(() => ({ wide: document.documentElement.scrollWidth, w: innerWidth, top: document.querySelector('aside.panel').getBoundingClientRect().top, h: innerHeight }));
      check(r.wide <= r.w + 1 && r.top < r.h, `${r.wide > r.w + 1 ? `the page is ${r.wide}px wide on a ${r.w}px screen; ` : ''}${r.top >= r.h ? `the chord's panel starts ${Math.round(r.top)}px down, below the ${r.h}px screen` : ''}`); } },

  { name: 'keyboard', finding: 'U5', does: 'Without a mouse: Tab reaches the map\'s chords, and every control shows where the focus is.',
    async run(t) { const pg = await t.open('/');
      check(await pg.$$eval('.mapwrap svg g.tri', e => e.filter(x => x.tabIndex >= 0).length) > 0, 'no chord on the map can be reached with Tab'); } },

  { name: 'ui-rules', finding: 'U6', does: 'Every control on screen follows the rules for small controls: big enough to see and hit, the pointer cursor on what acts on click, an icon drawn (not a text glyph), and a "?" cursor only on what explains itself on click.',
    async run(t) { const min = t.cfg.small_control_px, all = [];
      for (const path of ['/?chord=G', '/?view=blues']) { const pg = await t.open(path);
        all.push(...await pg.evaluate(([min, path]) => { const out = [], seen = new Set();
          const say = (e, what) => { const k = what + '|' + (e.getAttribute('aria-label') || e.title || e.textContent || e.className).trim().slice(0, 40); if (!seen.has(k)) { seen.add(k); out.push(`${path} ${k.split('|')[1] || e.tagName}: ${what}`); } };
          for (const e of document.querySelectorAll('button, [role=button], summary, a[href]')) { const r = e.getBoundingClientRect(); if (!r.width || e.disabled) continue;
            const cs = getComputedStyle(e), txt = e.textContent.trim();
            if (Math.min(r.width, r.height) < min) say(e, `${Math.round(r.width)}×${Math.round(r.height)}px, smaller than ${min}px`);
            if (!['pointer', 'help'].includes(cs.cursor) && !/resize/.test(cs.cursor) && !['aria-pressed', 'aria-current', 'aria-selected'].some(a => e.getAttribute(a) === 'true') && !e.classList.contains('off')) say(e, `acts on click but has the ${cs.cursor} cursor`);
            if (txt.length === 1 && /[^\w+−-]/u.test(txt) && !e.querySelector('svg')) say(e, `its icon is the text glyph "${txt}"`);
            if (parseFloat(cs.fontSize) < 11 && txt) say(e, `its text is ${cs.fontSize}`); }
          for (const e of document.querySelectorAll('*')) if (getComputedStyle(e).cursor === 'help' && !e.closest('button, [role=button], a') && e.getClientRects().length && ![...e.children].some(c => getComputedStyle(c).cursor === 'help')) say(e, 'has the "?" cursor but is not a control that explains itself on click');
          for (const e of document.querySelectorAll('details > summary')) if (getComputedStyle(e).listStyleType !== 'none') say(e, 'uses the browser\'s default disclosure marker');
          return out; }, [min, path])); }
      for (const r of all) t.rule(r); check(!all.length, `${all.length} findings: ` + some(all, 3)); } },

  { name: 'layout-steady', finding: 'U4, U6', does: 'Switch between the Key and Blues views: the level switch stays in the same place. In E♭ major at Advanced with Scale boundary on (the longest legend), the legend card, opened, ends above the neck. Open an ⓘ, and the book over the page from a help card\'s link: every close button is the same drawn ✕, the same size.',
    async run(t) { const pg = await t.open('/#3'), bad = [];
      const lv = () => pg.evaluate(() => { const r = document.querySelector('.seg.level').getBoundingClientRect(); return [r.left, r.top]; });
      const k = await lv(); await pg.click('button[data-m="blues"]'); await pg.waitForTimeout(250); const b = await lv();
      if (Math.hypot(b[0] - k[0], b[1] - k[1]) > 1) bad.push(`the level switch moves from ${k.map(Math.round)} (Key) to ${b.map(Math.round)} (Blues)`);
      await pg.click('button[data-m="key"]'); await pg.waitForTimeout(250);
      await pg.click('button[data-level=advanced]'); await pg.click('button.toggle[data-l=scale]'); await pg.click('.mapside .lg-btn'); await pg.waitForTimeout(300);
      const lg = await pg.evaluate(() => { const l = document.querySelector('.mapside .legend')?.getBoundingClientRect(), d = document.querySelector('.dock')?.getBoundingClientRect();
        return l && d && l.height && d.height ? [l.bottom, d.top] : null; });
      if (lg && lg[0] > lg[1] + 0.5) bad.push(`the legend runs ${Math.round(lg[0] - lg[1])}px under the neck`);
      await pg.locator('button.info').first().click(); await pg.waitForTimeout(150);
      const pop = await closes(pg);
      await pg.keyboard.press('Escape'); await pg.click('.mapwrap > .guide .gd-head'); await pg.waitForTimeout(150);
      await pg.locator('.mapwrap .gd-links .kb-term').first().click(); await pg.waitForTimeout(200); const kb = await closes(pg);
      for (const c of [...pop, ...kb]) if (!c.shared || c.w !== 28 || c.icon !== 16) bad.push(`"${c.label}": ${c.shared ? '' : 'not the shared close button, '}${c.w}px with a ${c.icon}px icon`);
      // (the book opens floating from a help card's topic, F78, and has no ✕ there: its icon closes it, KB-19)
      if (!pop.length) bad.push('no close button on the ⓘ');
      check(!bad.length, bad.join(' · ')); } },

  { name: 'short-window-song', finding: 'F383', does: 'On a small laptop\'s window (1366 × 650, 1280 × 690), press Try a song: the neck folds to its bar, so that at least 130px of the map stays in sight, with the chord chosen whole on it. One click opens the neck again, and it stays open. Closing the Composer brings a neck that folded by itself back, and after a reload the map has its room too. On a 1440 × 900 window the neck stays open.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const [w, h] of [[1366, 650], [1280, 690], [1440, 900]]) { const at = `${w}×${h}`, pg = await t.open('/', { viewport: { width: w, height: h } }); await pg.waitForTimeout(400);
        const look = () => pg.evaluate(() => { const R = e => e?.getBoundingClientRect(), m = R(document.querySelector('svg.map')), d = R(document.querySelector('.dock')), a = [...document.querySelectorAll('svg.map g.tri')].filter(g => /^★?Am(\(|$|★)/.test(g.textContent.replace(/\s/g, ''))).map(g => R(g.querySelector('polygon'))); return { map: Math.round(d.top - m.top), neck: !!R(document.querySelector('.dock svg.fd.neck'))?.height, am: a.some(r => r.top >= m.top - 12 && r.bottom <= d.top + 1) }; });
        const comp = pg.locator('[data-dock=composer]');
        const song = async () => { await pg.click('.btn.try'); await pg.waitForTimeout(1200); }; await song(); const s = await look(); say(s.map >= 130 && s.am, `${at}: ${s.map}px of map, Am ${s.am ? 'whole' : 'not whole'}`); say(s.neck === (h === 900), `${at}: the neck is ${s.neck ? 'open' : 'folded'}`); if (h === 900) continue;
        await comp.click(); await pg.waitForTimeout(500); say((await look()).neck, `${at}: the Composer closed, the neck does not come back`);
        await pg.reload(); await pg.waitForTimeout(700); await comp.click(); await pg.waitForTimeout(600); const r = await look(); say(r.map >= 130, `${at}, opened again after a reload: ${r.map}px of map`);
        const by = await t.open('/', { viewport: { width: w, height: h } }); await by.waitForTimeout(400); await by.click('.btn.try'); await by.waitForTimeout(1200); const open = () => by.evaluate(() => !!document.querySelector('.dock svg.fd.neck')?.getBoundingClientRect().height); say(!await open(), `${at}: a second time it stays open`);
        await by.click('[data-dock=neck]'); await by.waitForTimeout(500); say(await open(), `${at}: the neck does not open by hand`); await by.locator('.cslot[data-i="2"]').first().click(); await by.waitForTimeout(500); say(await open(), `${at}: opened by hand, it folds again`); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'beginner-open-chord', finding: 'F382', does: 'In G♭ major at Beginner, pick E: the neck gives the open E, 022100, as at the other levels, with its play button; picked at Intermediate and then turned to Beginner, the neck still has a shape of it.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=E#6', { viewport: { width: 1440, height: 900 } }), level = async l => { await pg.click(`button[data-level="${l}"]`); await pg.waitForTimeout(400); }, seen = () => pg.evaluate(() => document.querySelector('.dock-neck').innerHTML);
      for (const l of ['beginner', 'intermediate', 'beginner', 'advanced', 'beginner']) { await level(l); say(/022100/.test(await seen()), `${l}: no open E on the neck`); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'laptop-sizes', finding: 'U4', does: 'On a laptop\'s window (1280 × 690, 1366 × 650, 1440 × 790 and 1536 × 860: a 13" to 15" screen less the browser\'s own bars), in C major at Intermediate, type G7: the page does not scroll sideways; the key\'s six chords, C (I) to Am (vi), are each whole on the map above the neck, their names at the readable size, with nothing over them (the legend, the help, the zoom buttons); and the neck is whole in its dock, its dots at least 8.5px across (the neck is drawn no narrower than 420px, where they are 8.7px).',
    async run(t) { const bad = [], want = t.cfg.readable;
      for (const [w, h] of [[1280, 690], [1366, 650], [1440, 790], [1536, 860]]) {
        const pg = await t.open('/', { viewport: { width: w, height: h } }); await type(pg, 'G7'); await pg.waitForTimeout(600);
        const m = await pg.evaluate(() => {
          const R = e => e?.getBoundingClientRect(), svg = R(document.querySelector('svg.map')), dock = R(document.querySelector('.dock'));
          const free = { t: svg.top, b: dock && dock.height ? Math.min(svg.bottom, dock.top) : svg.bottom, l: svg.left, r: svg.right };
          const inside = (r, f) => r.top >= f.t - 0.5 && r.bottom <= f.b + 0.5 && r.left >= f.l - 0.5 && r.right <= f.r + 0.5;
          const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
          // what floats over the map: the legend (its button and card), the help, the back/forward and zoom buttons
          const over = ['.mapside .legend', '.mapside .lg-btn', '.mapwrap > .guide', '.mapwrap .zoom', '.mapwrap .mapnav']
            .map(s => [s, R(document.querySelector(s))]).filter(([, r]) => r && r.width && r.height);
          const six = ['I', 'ii', 'iii', 'IV', 'V', 'vi'], tris = [...document.querySelectorAll('svg.map g.tri')]
            .map(g => ({ n: (g.textContent.match(/\(([ivIV]+)\)/) || [])[1], r: g.getBoundingClientRect() })).filter(x => six.includes(x.n));
          const whole = six.map(n => tris.find(x => x.n === n && inside(x.r, free) && !over.some(([, c]) => hit(c, x.r))));
          const names = [...document.querySelectorAll('svg.map g.tri text')].filter(e => !/^[★\s]*$/.test(e.textContent)).map(e => ({ r: e.getBoundingClientRect(), n: e.textContent + (e.classList.contains('sub') ? ', its second name' : '') }))
            .filter(({ r }) => r.height > 0 && inside(r, free)).sort((a, b) => a.r.height - b.r.height);
          const neck = R(document.querySelector('.dock svg.fd.neck')), body = R(document.querySelector('.dock-body'));
          const dot = R(document.querySelector('.dock svg.fd.neck .sc-dot'));
          return { freeH: Math.round(free.b - free.t), missing: six.filter((n, i) => !whole[i]), chordPx: names[0]?.r.height ?? 0, least: names[0]?.n,
            under: whole.filter(Boolean).flatMap(x => over.filter(([, c]) => hit(c, x.r)).map(([s]) => s)),
            wide: document.documentElement.scrollWidth - innerWidth, neck: neck && body ? inside(neck, { t: Math.max(0, body.top), b: Math.min(innerHeight, body.bottom), l: body.left, r: body.right }) : false,
            neckW: Math.round(neck?.width ?? 0), dot: dot?.width ?? 0 }; });
        const at = `${w}×${h}`;
        if (m.wide > 0) bad.push(`${at}: the page scrolls ${m.wide}px sideways`);
        if (m.missing.length) bad.push(`${at}: ${m.missing.map(n => `(${n})`).join(' ')} not whole on the map above the neck, clear of what floats over it (the map's free height ${m.freeH}px)`);
        if (!(m.chordPx >= want.chord_name_px - 0.2)) bad.push(`${at}: chord names ${m.chordPx.toFixed(1)}px high (at least ${want.chord_name_px}): ${m.least}`);
        if (!m.neck) bad.push(`${at}: the neck is not whole in its dock`);
        if (!(m.dot >= 8.5)) bad.push(`${at}: the neck's dots are ${m.dot.toFixed(1)}px (at least 8.5)`);
      }
      check(!bad.length, bad.join(' · ')); } },

  // ---- fast and light (GOALS G10): timed on the production build; the budgets are in audit.json, `budgets`
  { name: 'speed-first-view', does: 'Open the app: the map is drawn within the budget, also on a processor four times slower (the slow run in Chromium only).',
    async run(t) { const b = t.cfg.budgets, bad = [];
      for (const cpu of t.target === 'chromium' ? [1, b.slow_cpu] : [1]) { const pg = await t.open('/', { cpu, init: COUNT });
        const ms = Math.round(await pg.evaluate(() => window.__p.drawn)), max = cpu > 1 ? b.first_view_slow_ms : b.first_view_ms;
        if (!(ms > 0 && ms <= max)) bad.push(`${ms}ms${cpu > 1 ? ` on a ${cpu}× slower processor` : ''} (budget ${max}ms)`); }
      check(!bad.length, 'the map is drawn after ' + bad.join(' and ')); } },

  { name: 'map-note-names', finding: 'M4, M5', does: 'In every key: on the map a note\'s second name (C♯ under D♭) carries no degree, the key\'s own double sharp leads (C𝄪 (7), the raised 7th of D♯ minor), and at Advanced the hover over a note measures it from the key\'s tonic as the note panel does, its ratio folded into the octave, in one tooltip per note (E major: E is 1/1 above E, 0.0¢; G♯ is 5/4 above E, 386.3¢, the pure note 13.7¢ below its fret), and never says "a comma" of a gap that is not one.',
    async run(t) { const bad = [];
      for (let r = 0; r < 12; r++) for (const k of ['', 'm']) {
        const pg = await t.open(`/#${r}${k}`);
        const names = await pg.$$eval('.mapwrap svg g.note', gs => gs.map(g => [...g.querySelectorAll('text')].map(x => x.textContent.trim()).filter(x => !/^[★\s]*$/.test(x))));
        for (const l of names) if (l.slice(1).some(x => x.includes('('))) bad.push(`key ${r}${k}: "${l.join(' / ')}"`);
        // the key's own double sharp leads (RB1): D♯ minor's raised 7th is C𝄪 (7), G♯ minor's F𝄪 (7), never "D (♭1)"
        const lt = { 3: 'C𝄪 (7)', 8: 'F𝄪 (7)' }[k ? r : -1];
        if (lt && !names.some(l => l[0] === lt)) bad.push(`key ${r}${k}: no note drawn as ${lt}`);
        await pg.click('button[data-level=advanced]');
        const tips = await pg.$$eval('.mapwrap svg g.note circle > title', e => e.map(x => x.textContent));
        const tonic = await pg.evaluate(() => document.querySelector('svg.fd.neck')?.getAttribute('aria-label').match(/^The ([A-G][♯♭]?) (major|minor)/)?.[1] ?? '');
        if (!tips.some(x => new RegExp(`^${tonic}: 1/1 \\(1 on the lattice\\) above ${tonic}, 0\\.0¢`).test(x))) bad.push(`key ${r}${k}: no hover reads ${tonic} as 1/1 above ${tonic}`);
        // one tooltip per note, and every ratio folded into the octave, as the panel gives it (RB5)
        const many = await pg.$$eval('.mapwrap svg g.note circle', cs => cs.filter(c => c.querySelectorAll(':scope > title').length > 1).length);
        if (many) bad.push(`key ${r}${k}: ${many} notes carry more than one tooltip`);
        for (const x of tips) { const m = x.match(/^\S+: (\d+)\/(\d+) /); if (m && !(+m[1] >= +m[2] && +m[1] < 2 * +m[2])) bad.push(`key ${r}${k}: an unfolded ratio "${x.slice(0, 40)}"`); }
        if (tips.some(x => /above C,/.test(x)) && tonic !== 'C') bad.push(`key ${r}${k}: a hover measures from C`);
        if (tips.some(x => /a comma/.test(x))) bad.push(`key ${r}${k}: a hover says "a comma"`);
        if (r === 4 && !k && !tips.some(x => x.startsWith('G♯: 5/4 (5 on the lattice) above E, 386.3¢, octaves folded; its fret is 400¢: the pure note is 13.7¢ below it'))) bad.push('E major: G♯ is not read as 5/4 above E, 13.7¢ below its fret'); }
      check(!bad.length, some([...new Set(bad)], 4)); } },

  { name: 'borrowed-goes', finding: 'K32', does: 'In every major key at Intermediate, type the borrowed ♭VI (A♭ in C, A in D♭) and ♭II (D♭ in C): "Where it goes" lists ♭VI → V, ♭VI → ♭VII and ♭VI → I, and ♭II → V, each to the right chord.',
    async run(t) { const bad = [], pg = await t.open('/');
      await pg.click('button[data-level=intermediate]');
      const goes = async () => pg.$$eval('aside.panel section', ss => ss.filter(s => s.querySelector('h3')?.textContent.trim().startsWith('Where it goes'))
        .flatMap(s => [...s.querySelectorAll('.mrow')].map(r => `${r.querySelector('.nums')?.textContent.trim()}|${r.querySelector('.mhead b')?.textContent.trim()}`)));
      for (const r of [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]) {
        await pg.click(`header button[data-r="${r}"][data-k=""]`);
        const tonic = (await pg.textContent(`header button[data-r="${r}"][data-k=""]`)).trim();
        // (♭VII as the key writes it, C♭ in D♭, unless that needs a double flat: RR2D3, decision 23)
        const keyName = x => /𝄫/.test(x) ? played(x) : x;
        const V = played(up(tonic, 4, 7)), bVII = keyName(up(tonic, 6, 10)), bVI = played(up(tonic, 5, 8)), bII = played(up(tonic, 1, 1));
        await pg.fill('#chord-in', ''); await pg.fill('#chord-in', bVI); await pg.waitForTimeout(30);
        const g6 = await goes();
        for (const [n, to] of [['♭VI → V', V], ['♭VI → ♭VII', bVII], ['♭VI → I', tonic]])
          if (!g6.includes(`${n}|${to}`)) bad.push(`${bVI} in ${tonic}: no "${n}" to ${to}`);
        await pg.fill('#chord-in', ''); await pg.fill('#chord-in', bII); await pg.waitForTimeout(30);
        if (!(await goes()).includes(`♭II → V|${V}`)) bad.push(`${bII} in ${tonic}: no "♭II → V" to ${V}`); }
      check(!bad.length, some(bad, 4)); } },

  { name: 'aug-second', finding: 'K16', does: 'In A minor and in F♯ minor, type the ii° chord: at Intermediate its row to V says "F → G♯ is an augmented 2nd. In part-writing F falls to E and the leading tone is reached from above." (in F♯ minor D → E♯, falling to C♯); at Beginner it says nothing of it.',
    async run(t) { const bad = [], pg = await t.open('/');
      // (Beginner shows no numerals, decision 25: its row to V is found by V's name, E or E7 in A minor)
      const row = (lv, V) => pg.$$eval('aside.panel .mrow', (rs, [lv, V]) => rs.map(r => r.textContent.replace(/\s+/g, ' ').trim())
        .find(x => lv === 'beginner' ? new RegExp(`^${V}7?(?![m♯♭0-9°ø])`).test(x) : x.includes('ii° → V')) ?? '', [lv, V]);
      for (const [r, ii, b6, lt, five] of [[9, 'B°', 'F', 'G♯', 'E'], [6, 'G♯°', 'D', 'E♯', 'C♯']]) {
        await pg.click(`header button[data-r="${r}"][data-k="m"]`);
        for (const lv of ['intermediate', 'beginner']) {
          await pg.click(`button[data-level=${lv}]`); await pg.fill('#chord-in', ''); await pg.fill('#chord-in', ii); await pg.waitForTimeout(30);
          const x = await row(lv, five), says = x.includes(`${b6} → ${lt} is an augmented 2nd. In part-writing ${b6} falls to ${five} and the leading tone is reached from above.`);
          if (!x) bad.push(`${ii} (${lv}): no row to V`);
          else if (lv === 'intermediate' && !says) bad.push(`${ii} (${lv}): the row does not say ${b6} → ${lt} is an augmented 2nd`);
          else if (lv === 'beginner' && x.includes('augmented')) bad.push(`${ii} (beginner): the row speaks of an augmented 2nd`); } }
      check(!bad.length, bad.join(' · ')); } },

  { name: 'note-pure-pitch', finding: 'N5', does: 'In C major, click every note on the map at each level: at Beginner and Intermediate no note panel gives cents; at Advanced the two Ds read their own ratios, 9/8 (203.9¢, the D of V) and 10/9 (182.4¢, the D of ii); on the circle of fifths, whose rings close only in 12-TET, no note gives cents.',
    async run(t) { const bad = [], pg = await t.open('/'), ds = new Set();
      for (const lv of ['beginner', 'intermediate', 'advanced']) {
        await pg.click(`button[data-level=${lv}]`);
        const n = await pg.$$eval('svg.map g.note:not(.rep)', gs => gs.length);
        for (let i = 0; i < n; i++) {
          await pg.$$eval('svg.map g.note:not(.rep)', (gs, i) => gs[i].querySelector('circle[pointer-events=all]').dispatchEvent(new MouseEvent('click', { bubbles: true })), i);
          await pg.waitForTimeout(20);
          const h = await title(pg), text = await panelText(pg);
          if (lv !== 'advanced' && /¢/.test(text)) bad.push(`${lv}: the panel of ${h} gives cents`);
          if (lv === 'advanced' && h === 'D') ds.add(text.match(/From C: (\d+\/\d+)[^,]*, ([\d.]+)¢/)?.slice(1).join(' ') ?? 'none'); } }
      check(ds.has('9/8 203.9') && ds.has('10/9 182.4'), `the Ds at Advanced read ${[...ds].join(', ') || 'nothing'}`);
      // on the circle of fifths no point has a pure pitch: its rings close only in 12-TET (RB4)
      await pg.emulateMedia({ reducedMotion: 'reduce' }); await pg.click('button.toggle[data-circle]'); await pg.waitForTimeout(300);
      await pg.$$eval('svg.map g.note:not(.rep)', gs => gs[0].querySelector('circle[pointer-events=all]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await pg.waitForTimeout(30);
      if (/¢/.test(await panelText(pg))) bad.push('on the circle, a note panel gives cents');
      if (await pg.$$eval('svg.map g.note circle > title', e => e.some(x => /¢/.test(x.textContent)))) bad.push('on the circle, a hover gives cents');
      check(!bad.length, some([...new Set(bad)], 4)); } },

  { name: 'circle-names', finding: 'M2', does: 'In every key, turn on the circle of fifths and click each chord name on it that is in view: the panel opens on that chord (in C, "G (V)" opens G, not Em).',
    async run(t) { const bad = []; let seen = 0;
      for (let r = 0; r < 12; r++) for (const k of ['', 'm']) {
        const pg = await t.open(`/#${r}${k}`); await pg.emulateMedia({ reducedMotion: 'reduce' }); await pg.click('.rc-fold'); await pg.keyboard.press('Escape'); await pg.click('button.toggle[data-circle]'); await pg.waitForTimeout(300);   // (the panel folded for good, so that the circle stays where it is)
        // each name the pointer can reach at its middle (not under the legend or the neck), measured afresh before
        // each click (a pick may pan the map), and clicked as a user would
        const where = i => pg.$$eval('.mapwrap svg g.tri', (gs, i) => { const g = gs[i], tx = g?.querySelector('text[font-weight="700"]');
          if (!tx || g.classList.contains('rep')) return null;
          const b = tx.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
          return b.width && document.elementFromPoint(x, y)?.closest('.mapwrap svg') ? { name: [tx, ...g.querySelectorAll('text.sub')].map(e => e.textContent).join(' / '), x, y } : null; }, i);
        const count = await pg.$$eval('.mapwrap svg g.tri', gs => gs.length);
        for (let i = 0; i < count; i++) {
          const n = await where(i); if (!n) continue;
          await pg.mouse.click(n.x, n.y); await pg.waitForTimeout(30); seen++;
          const want = n.name.replace(/ \(.*?\)/, '').split(' / '), got = await title(pg);
          if (!want.includes(got)) bad.push(`key ${r}${k}: a click on "${n.name}" opens ${got || 'nothing'}`);
          await pg.keyboard.press('Escape'); } }
      check(seen > 24 * 10, `only ${seen} names in view`);
      check(!bad.length, some([...new Set(bad)], 4)); } },

  { name: 'speed-response', does: 'Pick a key, type a chord, switch level, pick a move, turn the circle on, open an ⓘ and the knowledge base: each answers on screen within the budget, also on a processor four times slower.',
    async run(t) { const b = t.cfg.budgets, bad = [];
      for (const cpu of t.target === 'chromium' ? [1, b.slow_cpu] : [1]) { const pg = await t.open('/', { cpu }), max = cpu > 1 ? b.response_slow_ms : b.response_ms, slow = [];
        // one reading can catch a pause of the browser's own (about one in ten, 180–240ms on the slow processor, as
        // often before F76 as after; the median of a key or a chord is ~50ms): an action that can be undone is timed
        // three times, each after its undo (not timed), and the middle reading counted. The budget is unchanged.
        const once = (sel, value) => pg.evaluate(async ([sel, value]) => { const e = document.querySelector(sel), t0 = performance.now();
            if (value === null) e.click(); else { e.value = value; e.dispatchEvent(new Event('input', { bubbles: true })); }
            await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); return performance.now() - t0; }, [sel, value ?? null]);
        const act = async (what, sel, value, undo) => { const ms = [];
          for (let k = 0; k < (undo ? 3 : 1); k++) { if (undo && k) { await undo(); await pg.waitForTimeout(80); } ms.push(await once(sel, value)); }
          const mid = ms.sort((a, b) => a - b)[ms.length >> 1]; if (mid > max) slow.push(`${what} ${Math.round(mid)}ms`); };
        const key = (r, k) => `header button[data-r="${r}"][data-k="${k}"]`, back = sel => () => pg.click(sel);
        await act('the key of E', key(4, ''), null, back(key(0, ''))); await act('the key of C♯ minor', key(1, 'm'), null, back(key(4, '')));
        await act('the key of C', key(0, ''), null, back(key(1, 'm')));
        const typed = (what, value) => act(what, '#chord-in', value, () => pg.fill('#chord-in', ''));
        await pg.fill('#chord-in', ''); await typed('typing G7', 'G7'); await typed('typing F♯ø7', 'F#m7b5');
        await act('Beginner', 'button[data-level=beginner]', null, back('button[data-level=intermediate]')); await act('Advanced', 'button[data-level=advanced]', null, back('button[data-level=beginner]')); await act('a move', 'aside.panel .mrow');
        await act('the circle', 'button.toggle[data-circle]'); await act('the flat map', 'button.toggle[data-circle]');
        await act('an ⓘ', 'button.info', null, () => pg.keyboard.press('Escape')); await pg.keyboard.press('Escape'); await act('the knowledge base', 'button.kb-open'); await toc(pg); await act('a chapter', '.kb-list button.kb-ch[data-chapter]');
        if (slow.length) bad.push(`${cpu > 1 ? `on a ${cpu}× slower processor ` : ''}over ${max}ms: ${slow.join(', ')}`); }
      check(!bad.length, bad.join('; ')); } },

  { name: 'idle-quiet', does: 'Open the app and leave it alone for three seconds: nothing animates, redraws or runs on a timer.',
    async run(t) { const pg = await t.open('/?chord=G', { init: COUNT }), b = t.cfg.budgets; await pg.waitForTimeout(600);
      await pg.evaluate(() => { window.__p.raf = 0; window.__p.timers = 0; }); await pg.waitForTimeout(3000);
      const r = await pg.evaluate(() => ({ ...window.__p, anim: document.getAnimations().filter(a => a.playState === 'running').length }));
      check(r.raf <= b.idle_frames && r.timers <= b.idle_timers && r.anim === 0, `in 3 idle seconds: ${r.raf} redraws, ${r.timers} timers fired, ${r.anim} animations running`); } },

  { name: 'smooth-pan-zoom', does: 'Drag the map and zoom it: every frame arrives in time for a smooth 60 a second.',
    async run(t) { const pg = await t.open('/'), b = t.cfg.budgets, box = await pg.locator('svg.map').boundingBox();
      await pg.evaluate(() => { window.__f = []; let last = performance.now(); const tick = now => { window.__f.push(now - last); last = now; if (!window.__stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await pg.mouse.move(box.x + 300, box.y + 300); await pg.mouse.down(); for (let i = 0; i < 60; i++) await pg.mouse.move(box.x + 300 + i * 4, box.y + 300 + i * 2); await pg.mouse.up();
      for (let i = 0; i < 20; i++) { await pg.keyboard.down('Control'); await pg.mouse.wheel(0, -30); await pg.keyboard.up('Control'); }
      const f = (await pg.evaluate(() => { window.__stop = true; return window.__f; })).slice(2).sort((x, y) => x - y), mid = f[f.length >> 1], worst = f[f.length - 1];
      check(f.length > 10 && mid <= b.frame_median_ms && worst <= b.frame_worst_ms, `${f.length} frames: the median took ${mid?.toFixed(1)}ms (budget ${b.frame_median_ms}) and the worst ${worst?.toFixed(0)}ms (budget ${b.frame_worst_ms})`); } },

  { name: 'no-growth', does: 'Walk all 24 keys with a chord open, three times over: the page holds no more after the third walk than after the first, and stays small.',
    async run(t) { const pg = await t.open('/'), b = t.cfg.budgets, keys = await pg.$$eval('header button[data-r][data-k]', e => e.map(x => [x.dataset.r, x.dataset.k]));
      const walk = async () => { for (const k of keys) { await pg.evaluate(([r, m]) => document.querySelector(`header button[data-r="${r}"][data-k="${m}"]`).click(), k); await pg.fill('#chord-in', 'G7'); } };
      const size = async () => { await slid(pg); let heap = null; if (pg.cdp) { await pg.cdp.send('HeapProfiler.collectGarbage'); heap = (await pg.cdp.send('Runtime.getHeapUsage')).usedSize / 1e6; }
        return { nodes: await pg.evaluate(() => document.querySelectorAll('*').length), heap }; };
      await walk(); const a = await size(); await walk(); await walk(); const z = await size(), bad = [];
      if (z.nodes > a.nodes * 1.02) bad.push(`${a.nodes} elements after one walk, ${z.nodes} after three`);
      if (z.nodes > b.max_elements) bad.push(`${z.nodes} elements on the page (budget ${b.max_elements})`);
      if (z.heap !== null && (z.heap > a.heap * 1.2 + 1 || z.heap > b.max_heap_mb)) bad.push(`memory ${a.heap.toFixed(1)}MB after one walk, ${z.heap.toFixed(1)}MB after three (budget ${b.max_heap_mb}MB, and no growth past a fifth)`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'themes', finding: 'F15, F22', does: 'The app opens on its one look, Nouveau (cream paper, sage, upright old-style serif titles): no theme switcher shows, not even with ?themes in the address, and ?theme=bauhaus changes nothing.',
    async run(t) { const bad = [];
      for (const path of ['/', '/?themes', '/?theme=bauhaus&chord=G']) { const pg = await t.open(path);
        if (await pg.locator('.theme-switch, [data-theme-id]').count()) bad.push(`${path}: a theme switcher shows`);
        const look = await pg.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, h1: getComputedStyle(document.querySelector('h1')).fontStyle, fam: getComputedStyle(document.querySelector('h1')).fontFamily,
          drawn: document.querySelectorAll('svg.map g.tri').length }));
        if (look.bg !== 'rgb(245, 240, 228)' || look.h1 !== 'normal' || !/Iowan Old Style/.test(look.fam)) bad.push(`${path}: the page is ${look.bg} with ${look.h1} ${look.fam} titles, not Nouveau's cream and upright Iowan Old Style`);
        if (look.drawn < 20) bad.push(`${path}: the map is not drawn`); }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'neck-card', finding: 'F228, F230', does: 'In C major type G7 and put C in "to". Each of the two names on the neck has an arrow: it opens that chord\'s card, with its bass, its shapes and its notes, clear of the frets; a right click on the name opens it too. Trying one shape after another leaves the card open. Esc or a click elsewhere closes it. Under each name are its own two buttons: one plays that chord in the shape shown (it turns to Stop while it sounds), one adds it; with all boxes on, both are dim.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), wait = () => pg.waitForTimeout(300);
      await pg.click('button[data-level=intermediate]'); await type(pg, 'G7'); await pg.fill('#chord-to', 'C'); await pg.keyboard.press('Enter'); await foldPanel(pg); await wait();
      const card = () => pg.evaluate(() => { const e = document.querySelector('.card-host .chord-card'); if (!e) return null; const r = e.getBoundingClientRect(), n = document.querySelector('.ds-neck > svg.fd').getBoundingClientRect(); return { name: e.querySelector('.cc-name').textContent, text: e.textContent, clear: r.bottom <= n.top + 1 || r.right <= n.left + 1, in: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
      const grips = () => pg.$$eval('.pc-cell .pc', e => e.map(x => x.getAttribute('data-grip')));
      say(await card() === null, 'a card is open from the start'); say(await pg.locator('.pc-open').count() === 2, 'not an arrow on each name');
      for (const [i, n] of [[1, 'C'], [0, 'G7']]) { await pg.locator('.pc-open').nth(i).click(); await wait(); const c = await card(); say(c?.name === n && /Bass/.test(c.text) && /Notes: /.test(c.text), `${n}'s arrow: ${JSON.stringify(c)}`); say(c?.clear && c.in, `${n}'s card lies over the frets or off the screen`); await pg.locator('.pc-open').nth(i).click(); await wait(); say(await card() === null, `${n}'s arrow does not close its card`); }
      await pg.locator('.pc-cell .pc').nth(1).click({ button: 'right' }); await wait(); say((await card())?.name === 'C', `a right click on C: ${JSON.stringify(await card())}`); await pg.keyboard.press('Escape'); await wait(); say(await card() === null, 'Esc leaves it open');
      for (let b = 0; b < 5; b++) { await pg.locator('.dock-body g.boxlab:not(.all)').nth(b).click(); await wait(); if (await pg.locator('.chord-card [aria-label="Shape"] button').count() > 1) break; } await pg.locator('.pc-open').nth(0).click(); await wait(); const g0 = await grips(); await pg.locator('.chord-card [aria-label="Shape"] button').nth(1).click(); await wait(); const g1 = await grips(); say(g1[0] !== g0[0] && g1[1] === g0[1], `another shape for G7: ${g0} then ${g1}`); say((await card())?.name === 'G7', 'trying a shape closes the card');
      await pg.locator('.dock-body g.boxlab:not(.all)').nth(1).click(); await wait(); say(await card() === null, 'a click elsewhere leaves it open');
      const g2 = await grips(), hear = pg.locator('.pc-puts .playb'); say(await hear.count() === 2 && (await pg.$$eval('.pc-puts .hear', e => e.map(x => x.dataset.hear.split(' ')[1]))).join() === g2.join(), 'a sound button plays another shape than the one named');
      await hear.nth(1).click(); await pg.waitForFunction(() => document.querySelectorAll('.pc-puts .playb')[1].getAttribute('aria-pressed') === 'true', null, { timeout: 5000 }).catch(() => say(false, 'nothing sounds')); say(await hear.nth(0).getAttribute('aria-pressed') === 'false', 'both chords sound'); await hear.nth(1).click(); await wait(); say(await hear.nth(1).getAttribute('aria-pressed') === 'false', 'a second click does not stop it');
      await pg.locator('.dock-body g.boxlab.all').click(); await wait(); say(await pg.locator('.pc-puts [aria-disabled=true]').count() === 6, 'with all boxes on the buttons are not dim');
      check(!bad.length, bad.join('; ')); } },
  { name: 'neck-grip', finding: 'F229, F232, F234, F235', does: 'In C major, with nothing picked, open the neck\'s Chord tab and put a chord on the strings: C, E, G on three strings reads C, and with a B♭ C7; a click on a note takes it off, a click on a string\'s × lets it ring open. The map draws it as it changes and nothing is chosen until Done; Cancel and Esc leave everything as it was, on the Scale tab; the Scale tab opened halfway draws the scale, and the shape waits in the Chord tab; A double click on the last note keeps it and is Done (F235). Undo takes one step back. Change a chord\'s own shape by its button or by a right click on one of its notes. Set a finger by a right click: it stays with that shape. Notes that make no chord are shown as notes. A hand cannot reach 11 frets: Done says so. Typed, 10-12-12-11-10-10 is drawn as it is written, 13211 is offered both ways it can be meant, and Enter takes 133211. Added to the Composer, the shape is there after a reload.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), wait = () => pg.waitForTimeout(250);
      await pg.click('button[data-level=intermediate]'); await foldPanel(pg);
      const at = (s, f) => pg.locator(`.gr-note[data-at="${s}-${f}"]`), put = async (s, f) => { await (await at(s, f).count() ? at(s, f) : pg.locator(`.gr-at[data-at="${s}-${f}"]`)).first().click(); await pg.waitForTimeout(80); };
      const see = () => pg.evaluate(() => ({ name: document.querySelector('.gr-name')?.textContent ?? '', text: document.querySelector('.gr-text')?.value ?? '', notes: document.querySelector('.gr-side .cc-notes')?.textContent ?? '', fingers: [...document.querySelectorAll('.gr-finger .fd-finger-n')].map(e => e.textContent).join(''), box: document.querySelector('#chord-in').value, to: document.querySelector('#chord-to').value, title: document.querySelector('.ds-neck > svg.fd').getBoundingClientRect().top }));
      const top0 = (await see()).title; await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); let q = await see(); say(q.text === '' && await pg.evaluate(() => document.activeElement.matches('.gr-text')) && Math.abs(q.title - top0) < 1.5, `opened: ${JSON.stringify(q)}, the neck was at ${top0}`); say(await pg.locator('.gr-btn.go').isDisabled(), 'Done with nothing on the neck');
      const tabs = () => pg.$$eval('.ds-tabs button', e => e.map(b => (b.getAttribute('aria-selected') === 'true' ? '*' : '') + (b.hasAttribute('aria-disabled') ? '-' : '') + b.textContent).join(' ')); say(await tabs() === 'Scale *Chord', `the tabs while building: ${await tabs()}`);
      await pg.keyboard.type('x32310'); await wait(); await pg.locator('.ds-tabs button', { hasText: 'Scale' }).click(); await wait(); say(await tabs() === '*Scale Chord' && !await pg.locator('.gr-side').count() && /C Ionian/.test(await pg.getAttribute('.ds-neck > svg.fd', 'aria-label')), `the scale halfway: ${await tabs()}`); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); q = await see(); say(q.name === 'C7' && q.text === 'x32310' && q.box === '', `back in the Chord tab: ${JSON.stringify(q)}`);
      await pg.keyboard.press('Escape'); await wait(); say(await tabs() === '*Scale Chord', `Esc: ${await tabs()}`); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); say((await see()).text === '', 'a shape given up comes back');
      { const twice = async (s, f) => { const b = await pg.locator(`.gr-at[data-at="${s}-${f}"] rect`).boundingBox(); await pg.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2); await wait(); return see(); };
        q = await twice(1, 3); say(q.text === 'x3xxxx' && q.box === '', `one note, clicked twice: ${JSON.stringify(q)}`); await put(2, 2); q = await twice(3, 0); say(q.box === 'C' && !await pg.locator('.gr-side').count(), `C E and G twice: ${JSON.stringify(q)}`);
        await pg.locator('.pc-puts .ricon.build').first().click(); await wait(); say((await see()).text === 'x320xx', 'the shape is not the one built'); q = await twice(2, 2); say(q.box === 'C' && !await pg.locator('.gr-side').count() && await pg.getAttribute('.pc-cell .pc', 'data-grip') === 'x320xx', `a note of it clicked twice: ${JSON.stringify(q)}, ${await pg.getAttribute('.pc-cell .pc', 'data-grip')}`);
        await pg.fill('#chord-in', ''); await wait(); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); }
      // typed as a player writes it (F232): drawn as it is typed, one step for Undo, never guessed at when short, Enter takes it
      await pg.keyboard.type('13211'); await wait(); q = await see(); say(/5 of 6 strings/.test(q.notes) && /x13211/.test(q.notes) && /13211xFmMaj7/.test(q.notes) && q.text === '13211' && await pg.locator('.gr-btn.go').isDisabled(), `13211: ${JSON.stringify(q)}`);
      await pg.fill('.gr-text', ''); await pg.keyboard.type('10-12-12-11-10-10'); await wait(); q = await see(); say(q.name === 'D' && await at(0, 10).count() === 1 && q.text === '10-12-12-11-10-10', `10-12-12-11-10-10: ${JSON.stringify(q)}`);
      await pg.click('.gr-undo'); await wait(); q = await see(); say(q.text === '' && await pg.locator('.gr-note').count() === 0, `Undo takes back what was typed: ${JSON.stringify(q)}`);
      await pg.fill('.gr-text', '133211'); await pg.keyboard.press('Enter'); await wait(); q = await see(); say(q.box === 'F' && !await pg.locator('.gr-text').count(), `133211, Enter: ${JSON.stringify(q)}`); await pg.fill('#chord-in', ''); await wait();
      await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait();
      await put(1, 3); q = await see(); say(/^C/.test(q.name) && await pg.locator('.gr-btn.go').isDisabled(), `one note: ${q.name}`); await put(2, 2); await put(3, 0); q = await see(); say(q.name === 'C' && q.text === 'x320xx' && q.box === '', `three notes: ${JSON.stringify(q)}`);
      await put(3, 3); await put(4, 1); await put(5, 0); q = await see(); say(q.name === 'C7' && q.text === 'x32310' && /Without its 5th/.test(q.notes) && q.fingers === '3241', `x32310: ${JSON.stringify(q)}`);
      await put(4, 1); say((await see()).text === 'x323x0', 'a click on a note leaves it'); await pg.click('.gr-undo'); await wait(); say((await see()).text === 'x32310', 'Undo'); await pg.keyboard.press('Escape'); await wait(); q = await see(); say(!q.text && q.box === '', `Esc: ${JSON.stringify(q)}`);
      await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await wait(); await pg.fill('.gr-text', 'x32310'); await wait(); await at(4, 1).click({ button: 'right' }); await wait(); say(await pg.locator('.finger-menu').count() === 1, 'no finger menu by a right click'); await pg.locator('.finger-menu button', { hasText: '2' }).click(); await wait(); q = await see(); say(q.fingers === '3142', `finger 2 on the B string: ${q.fingers}`);
      { const ink = () => pg.$eval('.gr-btn.go', e => `${getComputedStyle(e).color} on ${getComputedStyle(e).backgroundColor}`), a = await ink(); await pg.hover('.gr-btn.go'); await wait(); say(await ink() === a, `Done under the pointer: ${await ink()}, not ${a}`); }
      await pg.click('.gr-btn.go'); await wait(); const drawn = () => pg.$$eval('.pc-cell .pc', e => e.map(x => `${x.textContent} ${x.dataset.grip ?? ''}`).join(' | ')); say((await see()).box === 'C7' && /^C7.*x32310/.test(await drawn()), `Done: ${(await see()).box}, ${await drawn()}`);
      say(!await pg.locator('.ds-both button[aria-pressed=true]', { hasText: 'Fingers' }).count() ? (await pg.locator('.ds-both button', { hasText: 'Fingers' }).click(), await wait(), true) : true, ''); say(await pg.$$eval('.ds-neck .sc-note:not(.again) .fd-finger-n', e => e.map(x => x.textContent).sort().join('')) === '1234' && await pg.evaluate(() => [...document.querySelectorAll('.ds-neck .sc-note:not(.again) title')].some(e => /string 2, fret 1\); finger 2/.test(e.textContent))), 'the finger set by hand is not on the neck');
      await pg.locator('.pc-puts .put').first().click(); await wait(); await pg.fill('#chord-to', 'F'); await pg.keyboard.press('Enter'); await wait();
      await pg.locator('.pc-cell.c1 .ricon.build').click(); await wait(); q = await see(); say(q.name === 'F', `F's own: ${q.name}`); await pg.fill('.gr-text', 'x32210'); await wait(); q = await see(); say(q.name === 'Am/C' && /Also C6/.test(q.notes) && q.to === 'F', `Am/C: ${JSON.stringify(q)}`); await pg.click('.gr-btn.go'); await wait(); q = await see(); say(q.to === 'Am/C' && q.box === 'C7' && /x32310.*x32210/.test(await drawn()), `the second chord: ${q.box} to ${q.to}, ${await drawn()}`);
      await pg.locator('.ds-neck .sc-note:not(.again) .sc-dot').first().click({ button: 'right' }); await wait(); say(!!(await see()).text, 'a right click on a note does not open its shape'); await pg.fill('.gr-text', 'x54030'); await wait(); q = await see(); say(/^D F♯ G E$/.test(q.name) && /No chord/.test(q.notes), `no chord: ${JSON.stringify(q)}`);
      await pg.fill('.gr-text', 'x-3-14-0-1-0'); await wait(); say(await pg.locator('.gr-btn.go').isDisabled() && /No hand reaches/.test((await see()).notes), 'eleven frets apart'); await pg.locator('.gr-btn', { hasText: 'Cancel' }).click(); await wait(); q = await see(); say(q.to === 'Am/C' && q.box === 'C7' && !q.text, `Cancel: ${JSON.stringify(q)}`);
      const row = () => pg.evaluate(() => JSON.parse(localStorage.getItem('tonnetz-row') ?? '{}').row ?? ''); say(/x32310/.test(await row()), `the Composer: ${await row()}`); await pg.reload(); await pg.waitForTimeout(900); say(/x32310/.test(await row()), `after a reload: ${await row()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'right-click', finding: 'F233', does: 'In C, a right click on G on the map opens a menu headed G and chooses nothing; Choose it chooses G, and on F the menu then offers to go from G to F, which fills To. Add it to the Composer adds. On the note E, with G on show, Add it to G names what it makes (Em7/G or G6) and makes it; Build a chord from it starts one. Esc, a click elsewhere and the arrow keys work as in any menu. In the Composer a right click on a chord chooses it: copy, paste before it, clear, delete, repeat, and, where the neck shows it in another shape, that shape. In the Blues view a chord of the map has its menu too.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), wait = () => pg.waitForTimeout(300);
      await pg.click('button[data-level=intermediate]'); await foldPanel(pg);
      const menu = () => pg.evaluate(() => { const m = document.querySelector('.ctx-menu'); if (!m) return null; const r = m.getBoundingClientRect(); return { of: m.querySelector('.ctx-of').textContent, items: [...m.querySelectorAll('button span')].map(b => b.textContent), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
      const at = () => pg.evaluate(() => ({ box: document.querySelector('#chord-in').value, to: document.querySelector('#chord-to').value })), pickItem = async n => { await pg.locator('.ctx-menu button', { hasText: n }).first().click(); await wait(); };
      const tri = async nm => { await pg.locator('svg.map g.tri', { hasText: nm }).first().locator('polygon').first().click({ button: 'right' }); await wait(); return menu(); };
      let m = await tri(/^G \(V\)/); say(m?.of === 'G' && m.inside && m.items.join() === 'Hear it,Choose it,Add it to the Composer,Make it home: G major' && (await at()).box === '', `G: ${JSON.stringify(m)}, chosen ${(await at()).box}`);
      await pg.keyboard.press('Escape'); await wait(); say(!await menu(), 'Esc leaves the menu'); await tri(/^G \(V\)/); for (let i = 0; i < 3; i++) await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await wait(); say((await at()).box === 'G' && !await menu(), `by the keys, Choose it: ${(await at()).box}`);
      m = await tri(/^F \(IV\)/); say(m?.items.includes('Go from G to F'), `F after G: ${JSON.stringify(m)}`); await pickItem('Go from'); let q = await at(); say(q.box === 'G' && q.to === 'F', `Go from G to F: ${JSON.stringify(q)}`);
      await tri(/^F \(IV\)/); await pickItem('Composer'); say(await pg.textContent('.dcount') === '1', 'the Composer has nothing');
      const note = async n => { await pg.locator('svg.map g.note', { hasText: n }).first().locator('circle').first().click({ button: 'right' }); await wait(); return menu(); };
      m = await note(/^E \(3\)/); say(m?.of === 'E' && m.items.some(x => /^Add it to G: (G6|Em7\/G)$/.test(x)), `the note E: ${JSON.stringify(m)}`); await pickItem('Add it to G'); say(/^(G6|Em7\/G)$/.test((await at()).box), `E added: ${(await at()).box}`);
      m = await note(/^E \(3\)/); say(m.items.includes(`Take it out of ${(await at()).box}: G`), `E again: ${JSON.stringify(m)}`); await pickItem('Build a chord'); say(/^E …/.test((await at()).box) && await pg.locator('.chordbox .build[aria-pressed=true], .ricon.build[aria-pressed=true]').count() === 1, `built from E: ${(await at()).box}`); await pg.keyboard.press('Escape');
      const c = await t.open('/?row=C_Am_F_G#0', { viewport: { width: 1440, height: 900 } }); if (!await c.locator('.ctrack .cslot').count()) await c.click('[data-dock=composer]'); await c.waitForTimeout(400);
      const row = () => c.$$eval('.ctrack .cslot:not(.held)', e => e.map(x => x.querySelector('b')?.textContent ?? 'rest').join(' ')), slot = async i => { await c.locator(`.cslot[data-i="${i}"]`).first().click({ button: 'right' }); await c.waitForTimeout(300); return c.$$eval('.ctx-menu button span', e => e.map(x => x.textContent)); }, go = async n => { await c.locator('.ctx-menu button', { hasText: n }).first().click(); await c.waitForTimeout(300); };
      let it = await slot(1); say(it.join() === 'Hear it,Show the change to F,What else fits here,Push: come in half a beat early,Split in two,Repeat this bar,Strum it another way,The key from here …,The meter from here …,Copy,Clear: leave a rest,Delete' && await c.textContent('.cslot.sel b') === 'Am' && await c.inputValue('#chord-in') === 'Am', `Am in the Composer: ${it}`);
      await go('Copy'); it = await slot(3); say(it.includes('Paste Am before it'), `after a copy: ${it}`); await go('Paste'); say(await row() === 'C Am F Am G', `pasted: ${await row()}`); await slot(0); await go('Delete'); say(await row() === 'Am F Am G', `deleted: ${await row()}`);
      await slot(1); await go('Clear'); say(await row() === 'Am rest Am G', `cleared: ${await row()}`); it = await slot(1); say(it.some(x => /^Put .+ here$/.test(x)) && it.includes('Paste Am here') && it.includes('Delete the rest'), `on the rest: ${it}`); await go('Paste'); say(await row() === 'Am Am Am G', `pasted on the rest: ${await row()}`);
      await slot(3); await go('Repeat this bar'); say(await c.locator('.crep').count() === 2 , 'no repeat');
      await c.fill('#chord-in', 'C'); await c.waitForTimeout(300); await c.fill('#chord-in', 'G'); await c.waitForTimeout(300); await c.locator('.pc-puts .ricon.build').first().click(); await c.waitForTimeout(400); await c.fill('.gr-text', '355433'); await c.keyboard.press('Enter'); await c.waitForTimeout(400); it = await slot(3); say(it.includes('Use the guitar’s shape: 355433'), `the neck's shape: ${it}`); await go('Use the guitar'); say(/355433/.test(await linkTo(c)), 'the shape is not in the Composer');
      const b = await t.open('/?view=blues'); await b.waitForTimeout(400); await b.locator('svg.map g.tri').filter({ hasText: /^D/ }).first().locator('polygon').first().click({ button: 'right' }); await b.waitForTimeout(300); say(/Hear it.*Choose it.*Composer/.test(await b.locator('.ctx-menu').textContent().catch(() => '')), 'no menu in the Blues view');
      check(!bad.length, bad.join('; ')); } },
  { name: 'no-system-menu', finding: 'F261', does: 'Right-click the empty map, a button, the panel\'s text, and, in the book, a word and a figure: the browser\'s own menu does not open, and no word is left selected. Right-click a chord box: the browser\'s menu opens there, to paste. Select a sentence of the book and right-click it: the browser\'s menu opens, to copy, and the sentence stays selected.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=G#0', { viewport: { width: 1440, height: 900 } });
      // (the last to hear of it says whether the browser's menu would open, and stops it: a test has nobody to close it)
      // (the app's own rule comes a moment after the page: heard after it, never before)
      const watch = async p => { await p.waitForLoadState('networkidle'); await p.waitForTimeout(300); await p.evaluate(() => { window.__open = null; addEventListener('contextmenu', e => { window.__open = !e.defaultPrevented; e.preventDefault(); }); }); };
      const press = async (p, l, o = {}) => { await p.evaluate(() => { window.__open = null; }); await l.click({ button: 'right', ...o }); await p.waitForTimeout(120); return p.evaluate(() => ({ open: window.__open, sel: String(getSelection()) })); };
      await watch(pg); let r = await press(pg, pg.locator('svg.map'), { position: { x: 6, y: 6 }, force: true }); say(!r.open, 'over the empty map');
      r = await press(pg, pg.locator('button[data-level=advanced]')); say(r.open === false, 'on a button'); r = await press(pg, pg.locator('aside.panel .pane:not([hidden]) h2:visible').first()); say(!r.open && !r.sel, `on the panel: ${JSON.stringify(r)}`);
      r = await press(pg, pg.locator('#chord-in')); say(r.open === true, 'not in the chord box, where one pastes');
      const b = await t.open('/?kb=book:ch08'); await b.waitForSelector('.kb-page.book-page h2', { timeout: 8000 }); await b.waitForTimeout(500); await watch(b);
      const p = b.locator('.kb-page.book-page p:visible').first(); r = await press(b, p, { position: { x: 30, y: 10 } }); say(r.open === false && !r.sel, `on a word of the book: ${JSON.stringify(r)}`);
      r = await press(b, b.locator('.book-fig svg:visible, .book-fig canvas:visible').first(), { force: true }); say(r.open === false, 'on a figure');
      await p.evaluate(e => { const s = getSelection(), g = document.createRange(); g.selectNodeContents(e); s.removeAllRanges(); s.addRange(g); }); r = await press(b, p, { position: { x: 30, y: 10 } }); say(r.open === true && r.sel.length > 10, `on selected text: ${JSON.stringify(r)}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'menu-name', finding: 'F255', does: 'The panel folded, right-click G on the map: the menu\'s name, G, is a button with a drawn panel beside it, and a press on it chooses G and opens the panel on it. The same for a note, for the chord on display, for a chord of the Composer, with the book in front, and in the Blues, where A7, chosen, stays chosen. With G to go to F, the name on F opens F\'s own part of the panel and G stays the chord on display. A rest\'s name is no button. By the keys the name is the first thing reached.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?row=C_Am_r_F#0', { viewport: { width: 1440, height: 900 } }), wait = (n = 350) => pg.waitForTimeout(n);
      await pg.click('button[data-level=intermediate]'); await foldPanel(pg); await wait();
      const see = p => p.evaluate(() => ({ open: !document.querySelector('.rightcol').classList.contains('folded'), book: document.querySelector('.rightcol').classList.contains('book-front'), tab: document.querySelector('.rc-tab[aria-selected=true]')?.dataset.tab, head: [...document.querySelectorAll('aside.panel .pane:not([hidden]) h2')].find(e => e.offsetWidth)?.textContent ?? '', box: document.querySelector('#chord-in').value, to: document.querySelector('#chord-to').value, menu: !!document.querySelector('.ctx-menu') }));
      const tri = async (p, re) => { await p.locator('svg.map g.tri').filter({ hasText: re }).first().locator('polygon').first().click({ button: 'right' }); await p.waitForTimeout(250); }, name = async p => { await p.click('.ctx-menu > button.ctx-of'); await p.waitForTimeout(450); return see(p); }, fold = async p => { await p.click('.rc-fold'); await p.waitForTimeout(300); };
      await tri(pg, /^G \(V\)/); { const g = await pg.evaluate(() => { const b = document.querySelector('.ctx-menu > button.ctx-of'), i = b.querySelector('svg').getBoundingClientRect(); return { cur: getComputedStyle(b).cursor, w: i.width, title: b.title }; }); say(g.cur === 'pointer' && g.w >= 14 && /^About G/.test(g.title), `the name: ${JSON.stringify(g)}`); }
      let s = await name(pg); say(s.open && !s.menu && s.tab === 'pick' && /^G/.test(s.head) && s.box === 'G', `G: ${JSON.stringify(s)}`);
      await fold(pg); await tri(pg, /^G \(V\)/); s = await name(pg); say(s.open && /^G/.test(s.head) && s.box === 'G', `G again: ${JSON.stringify(s)}`);
      await fold(pg); await pg.fill('#chord-to', 'F'); await wait(); await tri(pg, /^F \(IV\)/); s = await name(pg); say(s.open && /^F/.test(s.head) && s.box === 'G' && s.to === 'F', `F in To: ${JSON.stringify(s)}`);
      await tri(pg, /^G \(V\)/); s = await name(pg); say(/^G/.test(s.head) && s.to === 'F', `G, with F to go to: ${JSON.stringify(s)}`); await pg.fill('#chord-to', ''); await wait();
      await pg.click('.rightcol [data-tab=book]'); await wait(900); await tri(pg, /^Am \(vi\)/); s = await name(pg); say(s.open && !s.book && s.tab === 'pick' && /^Am/.test(s.head), `Am over the book: ${JSON.stringify(s)}`);
      await fold(pg); await pg.locator('svg.map g.note', { hasText: /^E \(3\)/ }).first().locator('circle').first().click({ button: 'right' }); await wait(); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await wait(); s = await see(pg); say(s.open && /^E/.test(s.head) && s.box === '', `the note E, by the keys: ${JSON.stringify(s)}`); await fold(pg);
      if (!await pg.locator('.ctrack .cslot').count()) { await pg.click('[data-dock=composer]'); await wait(); }
      const slot = i => pg.locator(`.cslot[data-i="${i}"]`).first().click({ button: 'right' }); await slot(3); await wait(); s = await name(pg); say(s.open && /^F/.test(s.head) && s.box === 'F', `F in the Composer: ${JSON.stringify(s)}`);
      await slot(2); await wait(); say(await pg.locator('.ctx-menu > b.ctx-of').textContent() === 'Rest', 'a rest\'s name is a button'); await pg.keyboard.press('Escape');
      const b = await t.open('/?view=blues&chord=A7', { viewport: { width: 1440, height: 900 } }); await b.waitForTimeout(600); await foldPanel(b); const lit = () => b.evaluate(() => new URL(location.href).searchParams.get('chord')); await tri(b, /^A($|[^♯♭m])/); say(!/Choose it/.test(await b.textContent('.ctx-menu')), 'in the Blues A, chosen, is offered to choose'); s = await name(b); const group = () => b.evaluate(() => { const e = document.querySelector('aside.panel .pane:not([hidden]) h2.gtitle'), p = document.querySelector('aside.panel'); if (!e) return ''; const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); return r.top >= q.top && r.bottom <= q.bottom ? e.textContent : 'out of sight'; }); say(s.open && /^A7/.test(await group()) && await lit() === 'A7', `A in the Blues: ${await group()}, ${await lit()}`);
      await fold(b); await tri(b, /^D($|[^♯♭m])/); s = await name(b); say(s.open && /^D7/.test(await group()) && await lit() === 'D7', `D in the Blues: ${await group()}, ${await lit()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'hear-change', finding: 'F242', does: 'G7 with C to go to: on the guitar, a play button stands on the arrow between them, clear of both names; it plays G7 then C in the two shapes shown, lit until it ends, and pressed again it stops. A right click on F on the map offers to hear G7 → F; on a move of the panel, to hear that change or add both. In the Blues with A7 chosen, a right click on D offers to hear the change, and a move of the panel too. At Beginner as well.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); };
      for (const [name, url, lv, tri, want] of [['key', '/?chord=G7&to=C#0', 'intermediate', /^F \(IV\)/, 'Hear G7 → F'], ['beginner', '/?chord=G7&to=C#0', 'beginner', /^F/, /^Hear G7 → F/], ['blues', '/?view=blues&chord=A7', 'intermediate', /^D/, /^Hear A7 → D/]]) {
        const pg = await t.open(url, { viewport: { width: 1440, height: 900 } }), wait = (n = 300) => pg.waitForTimeout(n); await pg.click(`button[data-level=${lv}]`); await wait(600);
        const items = () => pg.$$eval('.ctx-menu button span', e => e.map(x => x.textContent)), playing = () => pg.locator('.pc-arrow .playb[aria-pressed="true"]').count();
        if (name !== 'blues') { const gap = await pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), b = r('.pc-arrow .playb'), l = r('.pc-cell.c0 .pc-top > :first-child'), m = r('.pc-cell.c1 .pc-top > :first-child'); const i = r('.pc-arrow .playb svg'); return [b.left - l.right, m.left - b.right, b.width, Math.max(Math.abs(i.left + i.width / 2 - b.left - b.width / 2), Math.abs(i.top + i.height / 2 - b.top - b.height / 2))]; }); say(gap[3] < 1, `${name}: its sign is ${gap[3]} off the middle`); say(gap[0] >= 4 && gap[1] >= 4 && gap[2] >= 24, `${name}: the button on the arrow: ${gap.map(Math.round)}`);
          await pg.click('.pc-arrow .playb'); await wait(500); say(await playing() === 1, `${name}: not lit while it plays`); await wait(4600); say(await playing() === 0, `${name}: still lit`); await pg.click('.pc-arrow .playb'); await wait(500); await pg.click('.pc-arrow .playb'); await wait(); say(await playing() === 0, `${name}: does not stop`); }
        await pg.locator('svg.map g.tri').filter({ hasText: tri }).first().locator('polygon').first().click({ button: 'right' }); await wait(); let it = await items(); say(it.some(x => (typeof want === 'string' ? x === want : want.test(x))), `${name}: on the map: ${it}`); await pg.locator('.ctx-menu button', { hasText: '→' }).first().click(); await wait(200);
        if (name === 'key') await pg.click('[data-part=from]'); await wait(); await pg.locator('aside.panel .pane:not([hidden]) .mline').first().click({ button: 'right' }); await wait(); it = await items(); say(it.join() === 'Hear the change,Add both to the Composer', `${name}: on a move: ${it}`); await pg.keyboard.press('Escape');
      }
      check(!bad.length, bad.join('; ')); } },
  { name: 'chord-stays-key', finding: 'F245', does: 'Choose Am in C, then the key G: Am is still the chord chosen, on the map, in the box, on the neck and in the panel, now ii. With G7 to go to written in "To", it stays too. A note chosen stays in the same way, and A♯ minor is read as B♭ minor in a key of flats. A right click on F offers to make it home: F major is the key, and Am, still chosen, is iii; on the key’s own chord it is not offered. Back goes to the chord and the key before. In the Blues in A with D7 chosen, the blues in D: D7 is still chosen, now I7; a right click on A offers Blues in A.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } }), wait = (n = 1100) => pg.waitForTimeout(n); await pg.click('button[data-level=intermediate]'); await wait(300);
      const tri = (p, re) => p.locator('svg.map g.tri').filter({ hasText: re }).first().locator('polygon').first(), box = () => pg.inputValue('#chord-in'), panel = () => pg.evaluate(() => document.querySelector('aside.panel .pane:not([hidden])').innerText.replace(/\s+/g, ' ').slice(0, 260)), name = p => p.textContent('.map-title');
      await tri(pg, /^Am \(vi\)/).click(); await wait(300); await pg.fill('#chord-to', 'G7'); await wait(300); const pick = async (p, id) => { await p.evaluate(i => { location.hash = i; }, id); await wait(); };
      await pick(pg, '#7'); say(/^G major/.test(await name(pg)), `the key: ${await name(pg)}`); say(await box() === 'Am' && await pg.inputValue('#chord-to') === 'G7', `in G: ${await box()} to ${await pg.inputValue('#chord-to')}`); await pg.click('[data-part=from]').catch(() => {}); await wait(300); say(/\bii\b/.test(await panel()), `the panel in G: ${await panel()}`); say((await pg.getAttribute('svg.fd.neck', 'aria-label')).includes('Am'), 'the neck has lost it');
      await pg.fill('#chord-to', ''); await wait(300); await tri(pg, /^F($|[^♯♭m])/).click({ button: 'right' }); await wait(300); const it = await pg.$$eval('.ctx-menu button span', e => e.map(x => x.textContent)); say(it.includes('Make it home: F major'), `offered: ${it}`); await pg.locator('.ctx-menu button', { hasText: 'Make it home' }).click(); await wait(); say(/^F major/.test(await name(pg)) && await box() === 'Am', `made home: ${await name(pg)}, ${await box()}`); say(/\biii\b/.test(await panel()), `the panel in F: ${await panel()}`);
      await tri(pg, /^F \(I\)/).click({ button: 'right' }); await wait(300); say(!(await pg.$$eval('.ctx-menu button span', e => e.map(x => x.textContent))).some(x => /home/.test(x)), 'home is offered as home'); await pg.keyboard.press('Escape');
      await pg.locator('.mapnav button').first().click(); await wait(); say(/^G major/.test(await name(pg)) && await box() === 'Am', `back: ${await name(pg)}, ${await box()}`);
      const n = await t.open('/?note=E#0', { viewport: { width: 1440, height: 900 } }); await n.waitForTimeout(400); await pick(n, '#5'); say(/^E/.test(await n.evaluate(() => document.querySelector('aside.panel .pane:not([hidden]) h2')?.textContent ?? '')), 'the note is lost');
      const s = await t.open('/#9', { viewport: { width: 1440, height: 900 } }); await s.waitForTimeout(400); await tri(s, /^A♯m|^B♭m/).click(); await s.waitForTimeout(300); await pick(s, '#5'); say(/^B♭m/.test(await s.inputValue('#chord-in')), `in F: ${await s.inputValue('#chord-in')}`);
      const b = await t.open('/?view=blues&chord=D7', { viewport: { width: 1440, height: 900 } }); await b.waitForTimeout(500); await tri(b, /^D/).click({ button: 'right' }); await b.waitForTimeout(300); await b.locator('.ctx-menu button', { hasText: 'Make it home: Blues in D' }).click(); await wait(); say(/^Blues in D/.test(await name(b)) && new URL(b.url()).searchParams.get('chord') === 'D7', `the blues: ${await name(b)}, ${b.url()}`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'neck-steady', finding: 'F20', does: 'In C major and in E♭ major, at Intermediate, type one chord after another (C, Dm, G7, E7, A♭, F♯m7♭5, B♭, Cmaj7): the neck keeps its size and its place on screen, to the pixel, whatever the lines about it say (under it, or beside it over the key’s column where the dock is wide), and those lines stay whole in the dock (none hidden under its edge); after the first pick (which opens the chord panel and so narrows the map once) the map does not move or zoom.',
    async run(t) { const bad = [];
      for (const k of ['C', '3']) { const pg = await t.open('/#' + k); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(150);
        let first = null, vb0 = null;
        for (const c of ['C', 'Dm', 'G7', 'E7', 'Ab', 'F#m7b5', 'Bb', 'Cmaj7']) { await type(pg, c); await pg.waitForTimeout(200);
          const m = await pg.evaluate(() => { const sv = document.querySelector('.dock-body .ds-neck > svg.fd'), body = document.querySelector('.dock-body'), ft = document.querySelector('.dock-body .nk-note');
            if (!sv || !body) return null; const r = sv.getBoundingClientRect(), b = body.getBoundingClientRect(), f = ft?.getBoundingClientRect();
            return { at: [r.x, r.y, r.width, r.height].map(Math.round).join(','), cut: f ? Math.round(f.bottom - b.bottom) : 0, vb: document.querySelector('.mapwrap svg')?.getAttribute('viewBox') }; });
          if (!m) { bad.push(`${k}: no neck with ${c}`); continue; }
          if (first === null) first = m.at; else if (Math.abs(+m.at.split(',')[2] - +first.split(',')[2]) > 1 || m.at.split(',').some((v, i) => Math.abs(+v - +first.split(',')[i]) > 1)) bad.push(`${k}: the neck moved or resized with ${c}: ${first} → ${m.at}`);
          if (c === 'C') {} else if (vb0 === null) vb0 = m.vb; else if (m.vb !== vb0) bad.push(`${k}: the map moved or zoomed with ${c}: ${vb0} → ${m.vb}`);
          if (m.cut > 1) bad.push(`${k}: with ${c} the lines under the neck run ${m.cut}px past the dock`); }
        await pg.close().catch(() => {}); }
      check(!bad.length, some(bad, 6)); } },
  { name: 'dock-steady', finding: 'F199', does: 'At 1280 × 800, 1366 × 650 and 1440 × 900, at Intermediate, with the Composer open: the scale on the neck, a chord picked, a move to a second, the second turned to, the transition shown, in one box after another. The dock keeps its height and the neck its place, so neither the map nor the Composer moves under the pointer; so with Triads, whose strings are a menu where the bass is; the two chords\' controls never lie over each other, the arrow reaches from the one name to the other, and each name with its grip fits in its chip. The words before the menus (Bass, Shape, Strings) stay with two chords as with one, inside the column (F218).',
    async run(t) { const bad = [];
      for (const [width, height] of [[1280, 800], [1366, 650], [1440, 900]]) for (const pair of [['F7', 'Bbmaj7'], ['Dm7', 'G7']]) { const pg = await t.open('/?row=Dm.4_G7.4#0', { viewport: { width, height } }); await pg.click('button[data-level=intermediate]'); await pg.click('.rc-fold'); await pg.waitForTimeout(400);   // (the panel open already: a first pick opens it, and takes its room)
        const at = () => pg.evaluate(() => { const spill = [], r = q => document.querySelector(q)?.getBoundingClientRect(), d = r('.dock'), n = r('.ds-neck > svg.fd'), k = [...document.querySelectorAll('.pc-grid > .pc-cell')].map(e => e.getBoundingClientRect());
          for (const e of document.querySelectorAll('.pc-grid .pc')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) spill.push(`${e.textContent} ${e.dataset.grip ?? ''}`);
          { const g = r('.ds-side'); for (const e of document.querySelectorAll('.pc-grid .pc-puts > *')) { const b = e.getBoundingClientRect(); if (b.width && g && (b.left < g.left - 1 || b.right > g.right + 14)) spill.push(`${e.textContent.slice(0, 12)} (${Math.round(b.left - g.left)} to ${Math.round(b.right - g.right)})`); } }
          const w = r('.pc-arrow'), c0 = r('.pc-cell.c0 .pc-top > :first-child'), c1 = r('.pc-cell.c1 .pc-top > :first-child');
          return { spill, gap: w && [w.left - c0.right, c1.left - w.right, w.width], d: Math.round(d.height), n: Math.round(n.top), over: k.length > 1 && k[0].left < k[1].right - 1 && k[1].left < k[0].right - 1 }; }); let a = await at();
        const see = async what => { await pg.waitForTimeout(250); const s = await at(); if (Math.abs(s.d - a.d) > 1 || Math.abs(s.n - a.n) > 1) bad.push(`${width} ${pair[0]}, ${what}: the dock ${a.d} → ${s.d}, the neck ${a.n} → ${s.n}`); if (s.gap && (s.gap[0] < 3 || s.gap[0] > 12 || s.gap[1] < 3 || s.gap[1] > 12 || s.gap[2] < 11)) bad.push(`${width} ${pair[0]}, ${what}: the arrow is ${s.gap.map(Math.round)} from the names, long`); if (s.spill.length) bad.push(`${width} ${what}: ${s.spill} spills out of its chip`); if (s.over) bad.push(`${width} ${pair[0]}, ${what}: the controls of the two lie over each other`); };
        await type(pg, pair[0]); await see('picked'); await pg.fill('#chord-to', pair[1]); await pg.keyboard.press('Enter'); await see('a second');
        for (const b of [0, 2, 4]) { await pg.locator('.dock-body g.boxlab:not(.all)').nth(b).click(); await see(`box ${b}`); await pg.locator('.ds-both button', { hasText: 'Transition' }).click(); await see(`box ${b}, both`);
          await pg.locator('.ds-subject .pc').nth(b % 4 ? 0 : 1).click(); await see(`box ${b}, both, the other`); await pg.locator('.ds-both button', { hasText: 'Transition' }).click(); }
        await pg.locator('.ds-both button', { hasText: 'Triads' }).click(); await pg.waitForTimeout(250); await see('triads'); await pg.locator('.ds-subject .pc').nth(0).click(); await see('triads, the first'); await pg.locator('.ds-subject .pc').nth(1).click(); await see('triads, the second'); await pg.locator('.ds-both button', { hasText: 'Transition' }).click(); await see('triads, both'); await pg.fill('#chord-to', ''); await pg.keyboard.press('Enter'); await pg.locator('.ds-both button', { hasText: 'Full' }).click(); await pg.waitForTimeout(300);
        await pg.locator('aside.panel [data-move]:visible').first().click(); await pg.waitForTimeout(300); if (await pg.locator('.ds-both button[aria-pressed=false]', { hasText: 'Transition' }).count()) await pg.locator('.ds-both button', { hasText: 'Transition' }).click(); await pg.locator('.dock-body g.boxlab:not(.all)').nth(4).click(); await pg.waitForTimeout(300); { const s = await at(); const under = await pg.evaluate(() => [...document.querySelectorAll('.pc-grid button')].filter(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.right - 4, r.top + r.height / 2); return !b.contains(e); }).map(b => b.getAttribute('aria-label') ?? b.textContent)); if (under.length) bad.push(`${width} covered: ${under}`); if (s.spill.length || !s.gap || s.gap[1] < 3) bad.push(`${width} a move only looked at: ${s.spill} spills, the arrow ${s.gap}`); }
        await pg.close(); }
      check(!bad.length, some(bad, 14)); } },
  { name: 'key-keeps-zoom', finding: 'F24', does: 'In C major, zoom in twice with +, then pick G major and then A minor: the map keeps the zoom (the view is as wide as before), and G\'s home chord, G (I), sits where C (I) was (A minor shares C\'s map, so nothing moves).',
    async run(t) { const pg = await t.open('/'), bad = [];
      const w = () => pg.evaluate(() => +(document.querySelector('.mapwrap svg').getAttribute('viewBox') ?? '0 0 0').split(' ')[2]);
      const at = (name) => pg.evaluate(name => { const g = [...document.querySelectorAll('.mapwrap svg g.tri')].find(x => x.textContent.replace('★', '').trim().startsWith(name));
        const r = g?.getBoundingClientRect(); return r ? [r.left, r.top] : null; }, name);
      const plus = pg.locator('.zoom button[data-z="1.4"]').first();
      await plus.click(); await pg.waitForTimeout(350); await plus.click(); await pg.waitForTimeout(350);
      const w0 = await w(), c = await at('C (I)');
      await pg.click('header button[data-r="7"][data-k=""]'); await slid(pg);
      if (Math.abs(await w() - w0) > w0 * 0.01) bad.push(`G major: the view is ${(await w()).toFixed(2)} wide, it was ${w0.toFixed(2)}`);
      const g = await at('G (I)');
      if (!c || !g || Math.hypot(g[0] - c[0], g[1] - c[1]) > 3) bad.push(`G (I) is at ${g?.map(Math.round)}, C (I) was at ${c?.map(Math.round)}`);
      await pg.click('header button[data-r="9"][data-k="m"]'); await slid(pg);
      if (Math.abs(await w() - w0) > w0 * 0.01) bad.push(`A minor: the view is ${(await w()).toFixed(2)} wide, it was ${w0.toFixed(2)}`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'reset-zoom', finding: 'F26, F27', does: 'In C major, turn the circle of fifths on and off, then pick G major: the zoom the way left stays (the view is as wide as before) and G (I) sits where C (I) was. Press ⤢: the top three rows of chords and their notes are whole on screen (on a screen too short for that at a readable size, the names are at the readable size, the key\'s seven notes are whole and the outer rows\' edges go, the view sliding off the middle only as far as that needs), G (I) and Em (vi) meeting in the middle of the map\'s free space; pick E minor, then press ⤢ again: the map does not move. Turn the circle on, zoom in twice with +, press ⤢: the whole circle is on screen, clear of the legend and the neck, in the middle of the map\'s free space.',
    async run(t) { const pg = await t.open('/'), btn = 'button.toggle[data-circle]', bad = [];
      const w = () => pg.evaluate(() => +(document.querySelector('.mapwrap svg').getAttribute('viewBox') ?? '0 0 0').split(' ')[2]);
      const at = (name) => pg.evaluate(name => { const g = [...document.querySelectorAll('.mapwrap svg g.tri')].find(x => x.textContent.replace('★', '').trim().startsWith(name));
        const r = g?.getBoundingClientRect(); return r ? [r.left, r.top] : null; }, name);
      const settle = (label) => pg.waitForFunction(label => !document.querySelector('.mapwrap svg.circling') && (document.querySelector('.mapwrap svg')?.getAttribute('aria-label') ?? '').startsWith(label), label, { timeout: 9000 }).then(async () => { await pg.waitForTimeout(1200); return true; }, () => false);   // (and the view's last easing in, F252)
      // the map's free space: above the neck (the legend floats over the map and takes no room of it, F62)
      const free = () => pg.evaluate(() => { const svg = document.querySelector('svg.map').getBoundingClientRect(), dock = document.querySelector('.dock')?.getBoundingClientRect();
        return { l: svg.left, r: svg.right, t: svg.top, b: dock && dock.height ? Math.min(svg.bottom, dock.top) : svg.bottom }; });
      await pg.click(btn); if (!(await settle('Circle'))) bad.push('the circle never settles');
      await pg.click(btn); if (!(await settle('Neighborhood'))) bad.push('the map never comes back');
      await pg.waitForTimeout(300);
      const w1 = await w(), c = await at('C (I)');
      await pg.click('header button[data-r="7"][data-k=""]'); await slid(pg);
      if (Math.abs(await w() - w1) > w1 * 0.01) bad.push(`G major after the circle: the view is ${(await w()).toFixed(2)} wide, it was ${w1.toFixed(2)}`);
      const g = await at('G (I)');
      if (!c || !g || Math.hypot(g[0] - c[0], g[1] - c[1]) > 3) bad.push(`G (I) is at ${g?.map(Math.round)}, C (I) was at ${c?.map(Math.round)}`);
      const fit = pg.locator('.zoom button[data-z="0"]').first(), plus = pg.locator('.zoom button[data-z="1.4"]').first();
      await fit.click(); await pg.waitForTimeout(450);
      const fr = await free();
      const top3 = await pg.evaluate(fr => { const gs = [...document.querySelectorAll('svg.map g[data-n]')], top = Math.max(...gs.map(g => +g.dataset.n.split(',')[1]));
        return gs.filter(g => +g.dataset.n.split(',')[1] >= top - 3).map(g => [g.dataset.n, g.querySelector('circle').getBoundingClientRect()])
          .filter(([, r]) => !(r.top >= fr.t - 0.5 && r.bottom <= fr.b + 0.5 && r.left >= fr.l - 0.5 && r.right <= fr.r + 0.5)).map(([n]) => n); }, fr);
      // on a short screen the three rows would need names too small to read: then the names are at the readable size,
      // the key's own seven notes are whole and the outer rows' edges go (LAYOUT-1 before F27)
      const want = t.cfg.readable, rd = await pg.evaluate(fr => { const hs = sel => [...document.querySelectorAll(sel)].filter(e => !/^[★\s]*$/.test(e.textContent)).map(e => e.getBoundingClientRect().height).filter(x => x > 0);
        // (the map repeats notes: each of the seven degrees needs one whole copy, as in opening-fit)
        const whole = [...document.querySelectorAll('svg.map g.note:not(.rep)')].filter(g => /\([1-7]\)/.test(g.textContent)).map(g => [g.textContent.match(/\(([1-7])\)/)[1], g.querySelector('circle').getBoundingClientRect()])
          .filter(([, r]) => r.top >= fr.t - 0.5 && r.bottom <= fr.b + 0.5 && r.left >= fr.l - 0.5 && r.right <= fr.r + 0.5).map(([d]) => d);
        return { chord: Math.min(...hs('.mapwrap svg g.tri text')), note: Math.min(...hs('.mapwrap svg g.note text')), key: 7 - new Set(whole).size }; }, fr);
      if (!(rd.chord >= want.chord_name_px - 0.2 && rd.note >= want.note_name_px - 0.2)) bad.push(`⤢ on the map: names too small to read (chord ${rd.chord.toFixed(1)}px, note ${rd.note.toFixed(1)}px)`);
      if (top3.length && !(rd.chord < want.chord_name_px * 1.03 || rd.note < want.note_name_px * 1.03)) bad.push(`⤢ on the map: notes of the top three rows not whole on screen, with room to zoom out: ${top3.join(' ')}`);
      if (rd.key) bad.push(`⤢ on the map: ${rd.key} of the key's seven notes have no whole copy on screen`);
      const mid = await pg.evaluate(() => { const rs = ['G (I)', 'Em (vi)'].map(n => [...document.querySelectorAll('.mapwrap svg g.tri')].find(x => x.textContent.replace('★', '').trim().startsWith(n))?.getBoundingClientRect());
        if (rs.some(r => !r)) return null; return [(Math.min(...rs.map(r => r.left)) + Math.max(...rs.map(r => r.right))) / 2, (Math.min(...rs.map(r => r.top)) + Math.max(...rs.map(r => r.bottom))) / 2]; });
      // (cut by the readable size, the view may slide off the middle just enough to keep the key's chords whole)
      if (!top3.length && (!mid || Math.hypot(mid[0] - (fr.l + fr.r) / 2, mid[1] - (fr.t + fr.b) / 2) > 0.02 * (fr.r - fr.l))) bad.push(`⤢ on the map: G (I) and Em (vi) meet at ${mid?.map(Math.round)}, not the middle of the free space (${Math.round((fr.l + fr.r) / 2)}, ${Math.round((fr.t + fr.b) / 2)})`);
      const vb = () => pg.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ').map(Number));
      const v0 = await vb();
      await pg.click('header button[data-r="4"][data-k="m"]'); await slid(pg);
      const v1 = await vb(); await fit.click(); await pg.waitForTimeout(450); const v2 = await vb();
      const off = (u) => Math.max(...u.map((x, i) => Math.abs(x - v0[i]))) / v0[2];
      if (off(v1) > 0.001 || off(v2) > 0.001) bad.push(`E minor (G's relative) moved the map: ${off(v1) > 0.001 ? 'on picking it' : 'on ⤢ after it'}`);
      await pg.click(btn); if (!(await settle('Circle'))) bad.push('the circle never settles');
      await plus.click(); await pg.waitForTimeout(350); await plus.click(); await pg.waitForTimeout(350);
      await fit.click(); await pg.waitForTimeout(450);
      const ring = await pg.evaluate(fr => { const rs = [...document.querySelectorAll('svg.map g.note circle')].map(c => c.getBoundingClientRect());
        const l = Math.min(...rs.map(r => r.left)), r = Math.max(...rs.map(r => r.right)), t = Math.min(...rs.map(r => r.top)), b = Math.max(...rs.map(r => r.bottom));
        return { l, r, t, b, inside: l >= fr.l - 0.5 && r <= fr.r + 0.5 && t >= fr.t - 0.5 && b <= fr.b + 0.5 }; }, await free());
      const f2 = await free(), dx = (ring.l + ring.r) / 2 - (f2.l + f2.r) / 2, dy = (ring.t + ring.b) / 2 - (f2.t + f2.b) / 2;
      if (!ring.inside) bad.push(`⤢ on the circle: the circle (${[ring.l, ring.t, ring.r, ring.b].map(Math.round)}) is not whole in the free space (${[f2.l, f2.t, f2.r, f2.b].map(Math.round)})`);
      if (Math.hypot(dx, dy) > 0.04 * (f2.r - f2.l)) bad.push(`⤢ on the circle: its center is ${Math.round(dx)}, ${Math.round(dy)} px from the middle of the free space`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'map-no-size', finding: 'F227', does: 'In C the map loses its size for a moment (its pane hidden, as while a page is laid out on a busy computer), while the window changes, a key is pressed or the view is switched, and comes back: nothing errors, and home is in view.',
    async run(t) { const pg = await t.open('/#0', { viewport: { width: 1440, height: 790 } }), bad = [], errs = []; pg.on('pageerror', e => errs.push(String(e.message).split('\n')[0])); await pg.waitForTimeout(500);
      const vb = () => pg.evaluate(() => document.querySelector('svg.map').getAttribute('viewBox').split(' ').map(Number)), hide = on => pg.evaluate(on => { document.querySelector('.mapwrap').style.display = on ? 'none' : ''; }, on);
      for (const act of [() => pg.setViewportSize({ width: 1400, height: 780 }), () => pg.click('header button[data-r="7"][data-k=""]'), () => pg.click('button[data-m="blues"]'), () => pg.click('button[data-m="key"]')]) { await hide(true); await act(); await pg.waitForTimeout(400); if ((await vb()).some(x => !Number.isFinite(x))) bad.push('the map\'s view is not a number'); await hide(false); await pg.waitForTimeout(400); }
      const at = await pg.evaluate(() => { const m = document.querySelector('svg.map').getBoundingClientRect(), n = [...document.querySelectorAll('svg.map g.note:not(.rep)')].find(g => /\(1\)/.test(g.textContent))?.querySelector('circle').getBoundingClientRect(); return !!n && n.left > m.left && n.right < m.right && n.top > m.top && n.bottom < m.bottom; }); if (!at) bad.push('back in sight, the map does not show home');
      if (errs.length) bad.push(`errors: ${[...new Set(errs)].join('; ')}`); check(!bad.length, [...new Set(bad)].join(' · ')); } },
  { name: 'view-switch-reset', finding: 'F28', does: 'In C major, zoom in twice with +, then switch to the Blues view: it opens as its ⤢ shows it (pressing ⤢ does not move it). Zoom in twice, switch back to the Key view: it opens as its ⤢ shows it, on the map and, with the circle of fifths on, on the circle.',
    async run(t) { const pg = await t.open('/'), bad = [];
      const vb = () => pg.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ').map(Number));
      const plus = pg.locator('.zoom button[data-z="1.4"]').first(), fit = pg.locator('.zoom button[data-z="0"]').first();
      const zoomIn = async () => { await plus.click(); await pg.waitForTimeout(350); await plus.click(); await pg.waitForTimeout(350); };
      const same = async (label) => { const v0 = await vb(); await fit.click(); await pg.waitForTimeout(450); const v1 = await vb();
        const off = Math.max(...v1.map((x, i) => Math.abs(x - v0[i]))) / v0[2]; if (off > 0.002) bad.push(`${label}: ⤢ moves the view (by ${(off * 100).toFixed(1)}% of its width), so the switch did not open on it`); };
      await zoomIn(); await pg.click('button[data-m="blues"]'); await pg.waitForTimeout(400); await same('Key → Blues');
      await zoomIn(); await pg.click('button[data-m="key"]'); await pg.waitForTimeout(400); await same('Blues → Key (map)');
      await pg.click('button.toggle[data-circle]');
      await pg.waitForFunction(() => !document.querySelector('.mapwrap svg.circling') && /^Circle/.test(document.querySelector('.mapwrap svg')?.getAttribute('aria-label') ?? ''), null, { timeout: 9000 }).catch(() => bad.push('the circle never settles'));
      await pg.click('button[data-m="blues"]'); await pg.waitForTimeout(400); await zoomIn();
      await pg.click('button[data-m="key"]'); await pg.waitForTimeout(400); await same('Blues → Key (circle)');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'blues-scales-steady', finding: 'F74, F165', does: 'At 1440 × 900 and 1920 × 1080, press each of the Blues\' three scales, then each mode in the Key view: no button moves (but the 1px a pressed one goes down), nor the neck, however long the words beside it are. With the blues scale shown, which scale to use over which chords is said beside the neck, and stays with a bar picked; in the Chord tab it is not.',
    async run(t) { const bad = [];
      for (const [width, height] of [[1440, 900], [1920, 1080]]) for (const [url, n] of [['/?view=blues', 3], ['/', 7]]) {
        const pg = await t.open(url, { viewport: { width, height } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(500);
        const at = () => pg.$$eval('header .mode-chip, .ds-neck > svg.fd', e => e.map(b => { const r = b.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)}`; }).join(' ')), has = await pg.locator('header .mode-chip').count(); if (has !== n) { bad.push(`${url}: ${has} buttons, not ${n}`); continue; }
        const a0 = await at(); for (let i = 0; i < n; i++) { await pg.locator('header .mode-chip').nth(i).click(); await pg.waitForTimeout(250); const a = await at(), n0 = a0.split(/[ ,]/), far = a.split(/[ ,]/).some((v, k) => Math.abs(v - n0[k]) > 1); if (far) bad.push(`${width} ${url}: pressing ${i + 1} moves things (${a0} → ${a})`); }
        if (n === 3) { const w = () => pg.textContent('.nk-note .ds-what'); if (!/Over all three chords/.test(await w())) bad.push('the advice on the scales is not said'); await pg.locator('button.bar').first().click(); await pg.waitForTimeout(250); if (!/Over all three/.test(await w())) bad.push('the scale or its advice goes as a bar is picked'); await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); await pg.waitForTimeout(250); if (/Over all three/.test(await w())) bad.push('the chord\'s words carry the advice on scales'); }
        await pg.close(); }
      check(!bad.length, bad.join(' · ')); } },

  { name: 'views-same-zoom', finding: 'F72', does: 'With G picked in C major (the panel open), switch to the Blues and back, at 1440 × 900 and 1920 × 1080: both views open at the same zoom (a triangle is as large in both), so the switch does not zoom in or out. The blues chords are in the Key view\'s major color, all at full strength, on a solid base; with a bar picked the other two lighter.',
    async run(t) { const bad = [];
      for (const [w, h] of [[1440, 900], [1920, 1080]]) {
        // (the panel open in both: the Blues shows its panel, and an open panel narrows the map and the neck)
        const pg = await t.open('/?chord=G#0', { viewport: { width: w, height: h } }); await pg.waitForTimeout(700);
        const upx = () => pg.evaluate(() => { const s = document.querySelector('svg.map'); return +s.getAttribute('viewBox').split(' ')[2] / s.getBoundingClientRect().width; });
        const k = await upx(); await pg.click('button[data-m="blues"]'); await pg.waitForTimeout(900); const b = await upx();
        await pg.click('button[data-m="key"]'); await pg.waitForTimeout(900); const k2 = await upx();
        if (Math.abs(b / k - 1) > 0.03) bad.push(`${w}×${h}: the Blues opens at ${(k / b).toFixed(2)}× the Key view's zoom`);
        if (Math.abs(k2 / k - 1) > 0.03) bad.push(`${w}×${h}: back in the Key view the zoom is ${(k / k2).toFixed(2)}× what it opened at`);
      }
      // the blues chords in the Key view's major color (each a major triad with its ♭7): one color code (F73)
      const pg = await t.open('/?view=blues'); await pg.waitForTimeout(400);
      const fills = await pg.$$eval('svg.map .bchord', e => e.map(p => [p.getAttribute('fill'), +p.getAttribute('fill-opacity')]));
      const kp = await t.open('/'); await kp.waitForTimeout(300);
      const major = await kp.evaluate(() => [...document.querySelectorAll('svg.map g.tri')].find(g => /\(I\)/.test(g.textContent))?.querySelector('polygon.fill')?.getAttribute('fill'));
      if (fills.length !== 3 || fills.some(([f]) => f !== major)) bad.push(`the blues chords are not in the Key view's major color (${major}): ${JSON.stringify(fills)}`);
      if (fills.some(([, o]) => o !== 1)) bad.push('with no bar picked, a blues chord is not at full strength (faint)');
      // (on a solid base: the map's own name for the triangle, dimmed under it, never shows through the lighter fill)
      const solid = await pg.$$eval('svg.map .bchord', e => e.every(p => { const b = p.previousElementSibling;
        return b?.getAttribute('points') === p.getAttribute('points') && !b.getAttribute('fill-opacity') && getComputedStyle(b).fill === getComputedStyle(document.querySelector('svg.map')).getPropertyValue('--map-bg').trim().replace(/^#(..)(..)(..)$/, (_, r, g, bb) => `rgb(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(bb, 16)})`); }));
      if (!solid) bad.push('a blues chord has no solid base: the map under it shows through');
      await pg.locator('button.bar').nth(4).click(); await pg.waitForTimeout(200);   // (bar 5: D7)
      const on = await pg.$$eval('svg.map .bchord', e => e.filter(p => +p.getAttribute('fill-opacity') === 1).length);
      if (on !== 1) bad.push(`with a bar picked, ${on} blues chords at full strength, not the one in play`);
      check(!bad.length, bad.join(' · ')); } },

  { name: 'opening-fit', finding: 'F16, F17, F29', does: 'Open the Key view in C major: every note of the scale (C D E F G A B) is whole on screen, clear of the legend and the neck, and pressing ⤢ does not move the view (the app opens on what ⤢ shows). Open the Blues view in A: A7, D7 and E7, their ♭7s and the pentatonic\'s notes are whole on screen. Pick D7 in the 12-bar form: its outline is heavier than the blues chords\' own outlines.',
    async run(t) { const bad = [];
      const key = await t.open('/'); await key.waitForTimeout(400);
      const kNotes = await key.evaluate(() => [...document.querySelectorAll('svg.map g.note:not(.rep)')].filter(g => /\([1-7]\)/.test(g.textContent)).length);
      if (kNotes < 7) bad.push(`Key view: ${kNotes} scale notes drawn`);
      const cut = await key.evaluate(() => { const svg = document.querySelector('svg.map').getBoundingClientRect(), dock = document.querySelector('.dock')?.getBoundingClientRect();
        const side = document.querySelector('.mapside .legend')?.getBoundingClientRect(), bottom = dock && dock.height ? Math.min(svg.bottom, dock.top) : svg.bottom;
        const left = side && side.width ? Math.max(svg.left, side.right) : svg.left;
        return [...document.querySelectorAll('svg.map g.note:not(.rep)')].filter(g => /\([1-7]\)/.test(g.textContent)).map(g => [g.textContent, g.querySelector('circle').getBoundingClientRect()])
          .filter(([, r]) => r.top >= svg.top - 0.5 && r.bottom <= bottom + 0.5 && r.left >= left - 0.5 && r.right <= svg.right + 0.5).map(([n]) => n.match(/\(([1-7])\)/)[1]); });
      // (the map repeats notes: each of the seven degrees needs one whole copy)
      const missing = ['1', '2', '3', '4', '5', '6', '7'].filter(d => !cut.includes(d));
      if (missing.length) bad.push(`Key view: no whole copy of degree ${missing.join(', ')}`);
      const vb = () => key.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ').map(Number));
      const v0 = await vb(); await key.locator('.zoom button[data-z="0"]').first().click(); await key.waitForTimeout(450); const v1 = await vb();
      const off = Math.max(...v1.map((x, i) => Math.abs(x - v0[i]))) / v0[2];
      if (off > 0.002) bad.push(`Key view: ⤢ moves the opening view (by ${(off * 100).toFixed(1)}% of its width)`);
      const bl = await t.open('/?view=blues'); await bl.waitForTimeout(400);
      const bcut = await bl.evaluate(() => { const svg = document.querySelector('svg.map').getBoundingClientRect(), dock = document.querySelector('.dock')?.getBoundingClientRect();
        const side = document.querySelector('.mapside .legend')?.getBoundingClientRect(), bottom = dock && dock.height ? Math.min(svg.bottom, dock.top) : svg.bottom;
        const left = side && side.width ? Math.max(svg.left, side.right) : svg.left;
        return [...document.querySelectorAll('svg.map .bchord, svg.map .bsev')].map(e => e.getBoundingClientRect())
          .filter(r => r.top < svg.top - 0.5 || r.bottom > bottom + 0.5 || r.left < left - 0.5 || r.right > svg.right + 0.5).length; });
      if (bcut) bad.push(`Blues view: ${bcut} of the chords and ♭7s cut off`);
      await bl.locator('button.bar').nth(4).click(); await bl.waitForTimeout(150);
      const w = await bl.evaluate(() => { const px = e => e ? parseFloat(getComputedStyle(e).strokeWidth) * (e.getScreenCTM()?.a ?? 1) : 0;
        return { own: Math.max(...[...document.querySelectorAll('svg.map .bchord')].map(px)), sel: Math.max(0, ...[...document.querySelectorAll('svg.map g.pick *')].map(px)) }; });
      if (!(w.sel > w.own * 1.8)) bad.push(`Blues view: the pick's outline (${w.sel.toFixed(1)}px) does not stand out from the chords' (${w.own.toFixed(1)}px)`);
      check(!bad.length, bad.join(' · ')); } },
  { name: 'map-halo', finding: 'F32', does: 'Open the Key view in C major: past the drawn notes the lattice goes on, lines and small dots only, fading out on every side (no names, nothing to Tab to). A click on it selects nothing and leaves the panel as it was; the opening view is what ⤢ shows, and the halo reaches past the drawn notes on both sides. Turn on the circle of fifths: on the rings the halo is gone; turn it off: it is back. The Blues view has it too.',
    async run(t) { const bad = [], pg = await t.open('/'); await pg.waitForTimeout(400);
      const info = () => pg.evaluate(() => { const g = document.querySelector('svg.map g.halo'); if (!g) return null;
        const n = document.querySelector('svg.map g.notes').getBBox(), h = g.getBBox();
        return { paths: g.querySelectorAll('path').length, text: g.querySelectorAll('text, title, [tabindex]').length, fills: [...g.querySelectorAll('path')].filter(p => p.getAttribute('fill') !== 'none').length,
          left: n.x - h.x, right: h.x + h.width - (n.x + n.width), top: n.y - h.y, bottom: h.y + h.height - (n.y + n.height),
          op: [...g.querySelectorAll('path')].map(p => +p.getAttribute('stroke-opacity')) }; });
      const h = await info();
      if (!h || !h.paths) bad.push('no halo past the map\'s window');
      else {
        if (h.text) bad.push(`the halo has ${h.text} names, titles or focusable parts`);
        if (h.fills) bad.push('the halo has fills');
        if (!(h.left > 1 && h.right > 1 && h.top > 1 && h.bottom > 1)) bad.push(`the halo does not reach past the notes on every side (${['left', 'right', 'top', 'bottom'].map(k => `${k} ${h[k].toFixed(1)}`).join(', ')})`);
        if (Math.max(...h.op) > 0.6 || Math.min(...h.op) > 0.1) bad.push(`the halo does not fade out (opacities ${Math.min(...h.op).toFixed(2)} … ${Math.max(...h.op).toFixed(2)})`);
      }
      // a click on the halo, where it is on screen and clear of the legend: it takes no click
      const at = await pg.evaluate(() => { const svg = document.querySelector('svg.map'), r = svg.getBoundingClientRect(), side = document.querySelector('.mapside .legend')?.getBoundingClientRect();
        const dock = document.querySelector('.dock')?.getBoundingClientRect(), bottom = dock && dock.height ? Math.min(r.bottom, dock.top) : r.bottom, left = side && side.width ? side.right + 8 : r.left;
        const notes = document.querySelector('svg.map g.notes').getBoundingClientRect();
        for (const p of document.querySelectorAll('svg.map g.halo path')) { const m = p.getScreenCTM(), d = p.getAttribute('d');
          if (!/h0\.001/.test(d)) continue;
          for (const [, x, y] of d.matchAll(/M(-?[\d.]+) (-?[\d.]+)h/g)) { const sx = m.a * +x + m.c * +y + m.e, sy = m.b * +x + m.d * +y + m.f;
            if (sx > left && sx < r.right - 60 && sy > r.top + 10 && sy < bottom - 10 && (sx < notes.left - 10 || sx > notes.right + 10)) {
              const hit = document.elementFromPoint(sx, sy); return { sx, sy, hit: hit?.closest('g.halo') ? 'halo' : hit?.closest('g.tri, g.note') ? 'map' : 'none' }; } } }
        return null; });
      if (!at) bad.push('no halo point on screen to click');
      else {
        if (at.hit !== 'none') bad.push(`a click on the halo lands on ${at.hit === 'halo' ? 'the halo' : 'a chord or note'}`);
        const before = await panelText(pg); await pg.mouse.click(at.sx, at.sy); await pg.waitForTimeout(200);
        const sel = await pg.evaluate(() => document.querySelectorAll('svg.map g.sel > *').length);
        if (sel || (await panelText(pg)) !== before) bad.push('a click on the halo selects something');
      }
      // the opening view is ⤢'s: the halo is not in the fit
      const vb = () => pg.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ').map(Number));
      const v0 = await vb(); await pg.locator('.zoom button[data-z="0"]').first().click(); await pg.waitForTimeout(450); const v1 = await vb();
      if (Math.max(...v1.map((x, i) => Math.abs(x - v0[i]))) / v0[2] > 0.002) bad.push('⤢ moves the opening view');
      // the rings: no halo; back on the flat map, it returns
      await pg.emulateMedia({ reducedMotion: 'reduce' }); await pg.click('button.toggle[data-circle]');
      await pg.waitForFunction(() => !document.querySelector('.mapwrap svg.circling') && document.querySelectorAll('.mapwrap svg g.tri').length === 72 && /^Circle/.test(document.querySelector('svg.map').getAttribute('aria-label')), null, { timeout: 9000 }).catch(() => {});
      const onRings = await pg.evaluate(() => document.querySelectorAll('svg.map g.halo path').length);
      if (onRings) bad.push(`the rings carry ${onRings} halo paths`);
      await pg.click('button.toggle[data-circle]');
      await pg.waitForFunction(() => !document.querySelector('.mapwrap svg.circling') && document.querySelectorAll('svg.map g.halo path').length > 0, null, { timeout: 9000 }).catch(() => {});
      if (!(await pg.evaluate(() => document.querySelectorAll('svg.map g.halo path').length))) bad.push('the halo is not back on the flat map');
      const bl = await t.open('/?view=blues'); await bl.waitForTimeout(300);
      if (!(await bl.evaluate(() => document.querySelectorAll('svg.map g.halo path').length))) bad.push('Blues view: no halo');
      check(!bad.length, bad.join(' · ')); } },
  { name: 'key-slide', finding: 'F34, F39', does: 'In C major pick G major, then F♯ major while the view is still on its way: the view glides across the plane (on the way it lies between the two homes), the zoom unchanged; the old key\'s map fades out where it stood as the new one\'s comes in, both showing on the way, and every frame in time on a slower processor; and ends exactly where the instant move puts it (F♯ (I) where C (I) was); ⤢ then does not move the map. With reduced motion the view moves at once.',
    async run(t) { const bad = [], G = 'header button[data-r="7"][data-k=""]', Fs = 'header button[data-r="6"][data-k=""]';
      const vb = p => p.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ').map(Number));
      const film = p => p.evaluate(() => { const f = window.__vb = [], s = document.querySelector('.mapwrap svg');
        const tick = () => { f.push(s.getAttribute('viewBox').split(' ').map(Number)); if (f.length < 600) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      const frames = p => p.evaluate(() => window.__vb);
      const off = (u, v) => Math.max(...u.map((x, i) => Math.abs(x - v[i]))) / v[2];
      const inside = (f, a, b, m = 0.02) => f.filter(v => Math.abs(v[2] - a[2]) < a[2] * 0.001 && [0, 1].every(k => Math.abs(b[k] - a[k]) < 1e-6 || (v[k] - a[k]) * (b[k] - v[k]) > 0) && off(v, a) > m && off(v, b) > m).length;
      // the instant move, as before F34: reduced motion
      const rm = await t.open('/'); await rm.emulateMedia({ reducedMotion: 'reduce' }); await rm.waitForTimeout(300);
      const r0 = await vb(rm); await film(rm); await rm.click(G); await rm.waitForTimeout(150); const rG = await vb(rm);
      if (inside(await frames(rm), r0, rG)) bad.push('with reduced motion the view does not move at once');
      await rm.click(Fs); await rm.waitForTimeout(150); const rF = await vb(rm);
      // the slide, retargeted on the way
      const pg = await t.open('/'); await pg.waitForTimeout(300);
      const v0 = await vb(pg); if (off(v0, r0) > 0.001) bad.push('the two pages do not open on the same view');
      // (on its way: a third of the way gone, then F♯ is picked, which retargets the slide)
      await film(pg); await pg.click(G);
      await pg.waitForFunction(([x0, x1]) => Math.abs(+document.querySelector('.mapwrap svg').getAttribute('viewBox').split(' ')[0] - x0) > 0.3 * Math.abs(x1 - x0), [v0[0], rG[0]], { polling: 'raf', timeout: 3000 }).catch(() => {});
      const mid = await vb(pg), way = await frames(pg);
      // (the frames so far: some of them between the two homes, whenever this page was sampled)
      if (inside(way, v0, rG, 0.002) < 3) bad.push(`C → G: the view does not pass between the two homes on the way (now ${mid.map(x => x.toFixed(2)).join(' ')}; from ${v0.map(x => x.toFixed(2)).join(' ')} to ${rG.map(x => x.toFixed(2)).join(' ')})`);
      await pg.click(Fs); await slid(pg);
      const end = await vb(pg), f = await frames(pg);
      if (off(end, rF) > 0.001) bad.push(`G → F♯ (retargeted): the view ends at ${end.map(x => x.toFixed(2)).join(' ')}, the instant move at ${rF.map(x => x.toFixed(2)).join(' ')}`);
      if (f.some(v => Math.abs(v[2] - v0[2]) > v0[2] * 0.001)) bad.push('the zoom changes on the way');
      if (inside(f, v0, rF) < 5) bad.push('the view does not glide across the plane');
      await pg.locator('.zoom button[data-z="0"]').first().click(); await pg.waitForTimeout(450);
      if (off(await vb(pg), end) > 0.002) bad.push('⤢ after the slide moves the map');
      const fresh = await t.open('/#6'); await fresh.waitForTimeout(400);
      // the halo spans the way while it lasts (no empty page), and settles back to the window's own after it
      const hw = p => p.evaluate(() => document.querySelector('svg.map g.halo').getBBox().width);
      if (Math.abs(await hw(pg) - await hw(fresh)) > 0.01) bad.push(`after the slide the halo is ${(await hw(pg)).toFixed(1)} wide, not the window's own ${(await hw(fresh)).toFixed(1)}`);
      { const p2 = await t.open('/'); await p2.waitForTimeout(300); const w0 = await hw(p2); await p2.click(Fs); await p2.waitForTimeout(80);
        const w1 = await hw(p2); if (!(w1 > w0 + 3)) bad.push(`on the way to F♯ the halo is ${w1.toFixed(1)} wide, no wider than at rest (${w0.toFixed(1)})`); }
      // (F39) mid-way both maps show, the old one fading out; at the end one map is left
      { const p3 = await t.open('/'); await p3.waitForTimeout(300);
        await p3.click(Fs); await p3.waitForTimeout(200);
        const g = await p3.evaluate(() => { const svg = document.querySelector('.mapwrap svg'), roots = [...svg.children].filter(e => e.tagName === 'g');
          return { out: roots.slice(1).map(e => +getComputedStyle(e).opacity) }; });
        await slid(p3);
        if (!g.out.some(o => o > 0.02 && o < 0.98)) bad.push(`C → F♯ on the way: the old map at ${g.out.map(o => o.toFixed(2)).join(', ') || 'none'}, not fading out over the new one`);
        const left = await p3.evaluate(() => { const svg = document.querySelector('.mapwrap svg');
          return [...svg.children].filter(e => e.tagName === 'g').length; });
        if (left !== 1) bad.push(`after the slide: ${left} maps drawn, not one`);
      }
      // smooth, also on a slower processor (Chromium; WebKit at its own speed): every frame of the glide in time, the
      // first (the new map drawn) apart
      { const b = t.cfg.budgets, cpu = t.target === 'chromium' ? b.slow_cpu : 1, p4 = await t.open('/', { cpu }); await p4.waitForTimeout(400);
        for (const [k, sel] of [['C → G', G], ['G → F♯', Fs]]) {
          await p4.evaluate(() => { const f = window.__f = [], run = window.__run = {}; let last = 0; const tick = now => { if (last) f.push([now, now - last]); last = now; if (!run.stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
            // (the frames while the view moves: up to the frame the slide ends in, the tidying after it apart)
            const svg = document.querySelector('.mapwrap svg'); new MutationObserver((_, o) => { if (run.started && !svg.classList.contains('sliding')) { run.end = performance.now(); o.disconnect(); } else if (svg.classList.contains('sliding')) run.started = true; }).observe(svg, { attributes: true, attributeFilter: ['class'] }); });
          const t0 = await p4.evaluate(sel => { const t = performance.now(); document.querySelector(sel).click(); return t; }, sel);
          await slid(p4);
          const [all, tEnd] = await p4.evaluate(() => { window.__run.stop = true; return [window.__f, window.__run.end ?? Infinity]; });
          const raw = all.filter(([at]) => at > t0 && at <= tEnd);
          const f = raw.slice(2).map(([, d]) => d).sort((x, y) => x - y);
          const mid = f[f.length >> 1], worst = f[f.length - 1];
          if (!(f.length > 5 && mid <= b.frame_median_ms && worst <= b.frame_worst_ms)) bad.push(`${k}${cpu > 1 ? ` on a ${cpu}× slower processor` : ''}: ${f.length} frames, the median ${mid?.toFixed(1)}ms (budget ${b.frame_median_ms}), the worst ${worst?.toFixed(0)}ms (budget ${b.frame_worst_ms})`);
        } }
      check(!bad.length, bad.join(' · ')); } },
  { name: 'key-turn', finding: 'F34', does: 'On the circle of fifths in C major, pick D major: the circle turns (two fifths, 60°) till D (I) stands where C (I) stood, at 12 o\'clock, the names upright on the way; the zoom does not change.',
    async run(t) { const bad = [], pg = await t.open('/'), btn = 'button.toggle[data-circle]';
      await pg.click(btn);
      if (!(await pg.waitForFunction(() => !document.querySelector('.mapwrap svg.circling') && /^Circle/.test(document.querySelector('.mapwrap svg')?.getAttribute('aria-label') ?? ''), null, { timeout: 9000 }).then(() => true, () => false))) { check(false, 'the circle never settles'); }
      await pg.waitForTimeout(1300);
      const at = name => pg.evaluate(name => { const g = [...document.querySelectorAll('.mapwrap svg g.tri')].find(x => x.textContent.replace('★', '').trim().startsWith(name));
        const r = g?.querySelector('polygon')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, name);
      const vb = () => pg.evaluate(() => document.querySelector('.mapwrap svg').getAttribute('viewBox'));
      const c = await at('C (I)'), v0 = await vb();
      await pg.click('header button[data-r="2"][data-k=""]'); await pg.waitForTimeout(150);
      const mid = await at('D (I)'), turning = await pg.evaluate(() => !!document.querySelector('.mapwrap svg.sliding'));
      if (!turning || !mid || Math.hypot(mid[0] - c[0], mid[1] - c[1]) < 4) bad.push(`the circle does not turn (D (I) at ${mid?.map(Math.round)} on the way, C (I) was at ${c?.map(Math.round)})`);
      if (await pg.evaluate(() => [...document.querySelectorAll('.mapwrap svg text')].some(e => /rotate/.test(e.getAttribute('transform') ?? '')))) bad.push('names turn with the circle');
      await slid(pg);
      const d = await at('D (I)');
      if (!d || Math.hypot(d[0] - c[0], d[1] - c[1]) > 3) bad.push(`D (I) ends at ${d?.map(Math.round)}, not where C (I) stood (${c?.map(Math.round)})`);
      { const u = (await vb()).split(' ').map(Number), w = v0.split(' ').map(Number);
        if (Math.abs(u[2] - w[2]) > w[2] * 0.001) bad.push('the zoom changes as the circle turns'); }
      check(!bad.length, bad.join(' · ')); } },

  { name: 'neck-subject', finding: 'F77, F165, F166, F180, F181, F182, F183, F237', does: 'In C major at Intermediate, pick Em: beside the name On guitar the sound (F222); under it two tabs, Scale and Chord (the one open). In the Chord tab: Full or Triads and Fingers, which hold for both chords, then Em, its bass and shapes with the add button, and its words, its notes among them. Over the frets the rows are named, quietly, Key’s CAGED boxes and Chord’s CAGED shapes, with a faint line between and one ⓘ, which tells of the five CAGED boxes; each name stands level with its row. Show the move to Am: the tab reads Em → Am; press Am: the neck draws Am and the words are Am\'s. Triads: Am\'s triads, the strings to choose from over the names. Scale: the neck draws C Ionian, the chord\'s controls go, and only the key\'s row is left. The scale stays while G is typed, a move is shown and a chord is pressed in the Composer (F237). The Chord tab opened, and Em typed: its shapes. With no chord picked, the neck shows the scale, and the Chord tab builds one (neck-grip). In the Blues, a bar picked opens the Chord tab on A7, and the Scale tab holds the blues scale.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/#0', { viewport: { width: 1440, height: 900 } });
      await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(300);
      const st = p => p.evaluate(() => ({ tabs: [...document.querySelectorAll('.ds-tabs button')].map(e => (e.getAttribute('aria-selected') === 'true' ? '*' : '') + (e.getAttribute('aria-disabled') ? '-' : '') + e.textContent).join(' '), of: [...document.querySelectorAll('.ds-subject .pc')].map(x => x.textContent.trim()).join(' '),
        neck: document.querySelector('.dock-body .ds-neck > svg.fd')?.getAttribute('aria-label') ?? '', first: [...document.querySelectorAll('.ds-line > *')].map(e => e.querySelector('[role=group], select')?.getAttribute('aria-label') ?? e.className).join('+'), words: [...document.querySelectorAll('.ds-what, .cc-notes')].map(e => e.textContent).join(' ').replace(/\s+/g, ' '),
        rows: [...document.querySelectorAll('.boxhead')].map(e => e.querySelector('span').textContent).join() }));
      const see = async (what, tabs, of, neck, p = pg) => { const s = await st(p); say(s.tabs === tabs && s.of === of, `${what}: "${s.tabs}", "${s.of}"`); say(s.neck.includes(`neck: ${neck},`), `${what}: ${s.neck}`); return s; }, tab = (n, p = pg) => p.locator('.ds-tabs button', { hasText: n }).click();
      await see('no chord', '*Scale Chord', 'C Ionian', 'C Ionian'); await type(pg, 'Em'); await pg.waitForTimeout(250);
      let s = await see('Em picked', 'Scale *Chord', 'Em', 'Em'); say(/^The note in the bass(\+Shape)?$/.test(s.first), `the controls: "${s.first}"`); say(/Notes: E G B/.test(s.words), `the words: ${s.words}`); say(s.rows === 'Key’s CAGED boxes,Chord’s CAGED shapes', `the rows: ${s.rows}`);
      say(await pg.evaluate(() => { const y = q => { const r = document.querySelector(q).getBoundingClientRect(); return r.top + r.height / 2; }, r = document.querySelector('.boxrule').getBoundingClientRect().top; return Math.abs(y('.boxhead.of-key') - y('.boxlab rect')) < 2 && Math.abs(y('.boxhead.of-chord') - y('.boxlab .sh')) < 2.5 && r > document.querySelector('.boxlab rect').getBoundingClientRect().bottom && r < document.querySelector('.boxlab .sh').getBoundingClientRect().top + 1; }), 'the rows\' names or the line between them are off their rows');
      say(await pg.locator('.boxhead .info').count() === 1, 'not one ⓘ'); await pg.click('.boxhead .info'); await pg.waitForTimeout(200); say(/CAGED/.test(await pg.textContent('.info-pop')), 'the ⓘ does not tell of the boxes'); await pg.keyboard.press('Escape');
      await pg.locator('[data-move="out|Am"]').first().click(); await pg.waitForTimeout(250); await see('the move shown', 'Scale *Chord', 'Em Am', 'Em');
      await pg.click('.ds-subject .pc.other'); await pg.waitForTimeout(250); s = await see('Am pressed', 'Scale *Chord', 'Em Am', 'Am'); say(/Notes: A C E/.test(s.words), `Am's words: ${s.words}`);
      await pg.locator('.ds-both button', { hasText: 'Triads' }).click(); await pg.waitForTimeout(250); s = await see('Triads', 'Scale *Chord', 'Em Am', 'Am'); say(await pg.locator('.ds-subject .chord-card select[aria-label="Strings"]').count() === 1 && /^[x\d-]+$/.test(await pg.getAttribute('.ds-subject .pc.other', 'data-grip')), `Triads: "${s.words}"`); await pg.locator('.ds-both button', { hasText: 'Full' }).click(); await pg.waitForTimeout(200);
      await tab('Scale'); await pg.waitForTimeout(250); s = await see('Scale', '*Scale Chord', 'C Ionian', 'C Ionian'); say(!s.first && !await pg.locator('.ds-side button', { hasText: 'Fingers' }).count() && s.rows === 'Key’s CAGED boxes', `the scale shown: controls "${s.first}", rows ${s.rows}`);
      await type(pg, 'G'); await pg.waitForTimeout(250); await see('G picked with the scale on show', '*Scale Chord', 'C Ionian', 'C Ionian'); await pg.locator('[data-move="out|C"]').first().click(); await pg.waitForTimeout(250); await see('a move shown over the scale', '*Scale Chord', 'C Ionian', 'C Ionian');
      await tab('Chord'); await type(pg, 'Em'); await pg.waitForTimeout(250); await see('Em again', 'Scale *Chord', 'Em', 'Em');
      const pb = await t.open('/?view=blues#9', { viewport: { width: 1440, height: 900 } }); await pb.click('button[data-level=intermediate]'); await pb.locator('button.bar').first().click(); await pb.waitForTimeout(300);
      const b = await st(pb); say(b.tabs === 'Scale *Chord' && b.of === 'A7', `in the Blues: "${b.tabs}", "${b.of}"`); await tab('Scale', pb); await pb.waitForTimeout(200); say((await st(pb)).of === 'A minor pentatonic', `its scale: "${(await st(pb)).of}"`); await pb.locator('button.bar').nth(4).click(); await pb.waitForTimeout(300); say((await st(pb)).tabs === '*Scale Chord', `another bar with the scale on show: "${(await st(pb)).tabs}"`);
      const pc = await t.open('/?row=C_G7#0', { viewport: { width: 1440, height: 900 } }); await pc.waitForTimeout(500); await tab('Scale', pc); await pc.waitForTimeout(200); await pc.locator('.cslot').nth(1).click(); await pc.waitForTimeout(300); say((await st(pc)).tabs === '*Scale Chord' && await pc.inputValue('#chord-in') === 'G7', `G7 pressed in the Composer with the scale on show: "${(await st(pc)).tabs}"`);
      check(!bad.length, some(bad, 8)); } },
  { name: 'neck-compare', finding: 'F182, F183, F184', does: 'In C pick F and show its move to C: on the neck C has a broken outline and a ✕, F has neither. Pick F\'s second shape, turn to C, choose E for its bass: C/E, and the move is still shown; turn back: F in the shape picked. Press the ✕: the move is gone from the neck, the map and the panel. Write G in "To": it has no ✕ on the neck, and no card on the map; look at the move to C, press its ✕: G is back, with no card on the map; put F and G each in a box of its own: turning between them, a look at C and the Scale tab leave each where it was; the ✕ in the "To" box takes G away. Pick Dm and press D Dorian in its words: it stands beside C Ionian with a ✕, the key and the map stay; press ✕: C Ionian alone. Press Triads and add one: the Composer holds it on just those three strings; chosen there, the neck shows it again.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=F#0', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      const wait = () => pg.waitForTimeout(350), chips = () => pg.$$eval('.ds-subject .pc', e => e.map(b => (b.closest('.pc-temp') ? '~' : '') + b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' ')), is = async (want, what) => { const c = await chips(); say(c === want, `${what}: "${c}", not "${want}"`); }, grip = async () => await pg.getAttribute('.ds-subject .pc[aria-pressed=true]', 'data-grip'), card = () => pg.$$eval('.line-card .lc-head b', e => e[0]?.textContent ?? '');
      const C = () => pg.locator('[data-move="out|C"]').first().click().then(wait);
      await C(); await is('F* ~C', 'the move shown'); { const gap = await pg.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('.pc-temp .pc')); return [r('.pc-temp .x-close svg').left - g.getBoundingClientRect().right, r('.pc-temp .x-close').width]; }); say(gap[0] >= 15 && gap[1] >= 26, `the ✕ is ${gap[0]}px from the name, ${gap[1]}px wide`);
        const lefts = () => pg.$$eval('.ds-subject .pc', e => e.map(b => Math.round(b.getBoundingClientRect().left)).join()), l0 = await lefts(); await pg.click('.ds-subject .pc.other'); await wait(); say(await lefts() === l0 && await pg.$$eval('.pc-cell', e => e.every(c => Math.abs(c.querySelector('.pc-puts > *').getBoundingClientRect().left - c.querySelector('.pc-top > *').getBoundingClientRect().left) < 6)), 'the names move, or the buttons are not under their own chord'); await pg.click('.ds-subject .pc.sel'); await wait(); } const f1 = await grip(); await cardOn(pg); await pg.locator('[aria-label="Shape"] button', { hasText: '2' }).click(); await wait(); const f2 = await grip(); say(f1 !== f2, 'the second shape is the first');
      await pg.click('.ds-subject .pc.other'); await wait(); await cardOn(pg); await pg.selectOption('.dbass select', { label: 'E' }); await wait(); await is('F ~C/E*', 'another bass'); say(await card() === 'F → C', `the card: ${await card()}`); await pg.click('.ds-subject .pc.sel'); await wait(); say(await grip() === f2, `F again: ${await grip()}, not ${f2}`); await is('F* ~C/E', 'back on F');
      await cardOn(pg); await pg.selectOption('.dbass select', { label: 'A' }); await wait(); await is('F/A* ~C/E', 'F over A'); say(await pg.locator('.card-host .chord-card').count() === 1, 'the card closes as its bass is changed'); await pg.selectOption('.dbass select', { label: 'F' }); await wait();
      await pg.click('.ds-subject .x-close'); await wait(); await is('F*', 'the ✕'); say(await card() === '' && !await pg.locator('aside.panel [data-move][aria-pressed="true"]').count(), 'the move is left on the map or in the panel');
      await pg.fill('#chord-to', 'G'); await wait(); await is('F* G', 'my own'); say(await card() === '' && await pg.textContent('[data-part=way]') === 'F → G', `a card for my own: ${await card()}`); await pg.click('[data-part=from]'); await wait();
      await C(); await is('F* ~C', 'a look beside my own'); await pg.click('.ds-subject .x-close'); await wait(); await is('F* G', 'my own back');
      // (each of the two keeps its own box and shape: through turning, a look at a third chord, and the Scale tab, F192)
      { const box = i => pg.locator('.dock-body g.boxlab:not(.all):not(.again)').nth(i).click().then(wait), at = async () => `${await grip()} in ${await pg.$eval('.dock-body g.boxlab.on', e => e.textContent)}`, turn = r => pg.click(`.ds-subject .pc.${r}`).then(wait);
        await box(3); const f = await at(); await turn('other'); await box(1); const g = await at(); await turn('sel'); say(await at() === f, `F again: ${await at()}, not ${f}`); await turn('other'); say(await at() === g, `G again: ${await at()}, not ${g}`);
        await turn('sel'); await C(); await pg.click('.ds-subject .x-close'); await wait(); await turn('other'); say(await at() === g, `G after a look: ${await at()}, not ${g}`); await turn('sel'); const tab = n => pg.locator('.ds-tabs button', { hasText: n }).click().then(wait); await tab('Scale'); await box(0); await tab('Chord'); say(await at() === f, `F after the scale: ${await at()}, not ${f}`); }
      await pg.click('.cclear'); await wait(); await is('F*', 'taken out of its box'); say(await pg.inputValue('#chord-to') === '', 'the box keeps it');
      await type(pg, 'Dm'); await wait(); const map = await pg.textContent('.map-title'); await cardOn(pg); await pg.locator('.chord-card .mode-chip').click(); await wait(); await is('C Ionian ~D Dorian*', 'a scale to compare'); say(await pg.textContent('.map-title') === map && /#0$/.test(pg.url()), 'the scale moves home');
      await pg.click('.ds-subject .x-close'); await wait(); await is('C Ionian*', 'the scale away');
      await pg.locator('.ds-tabs button', { hasText: 'Chord' }).click(); const g = await grip(); await pg.click('.pc-cell:has(.pc[aria-pressed=true]) .put'); await pg.click('[data-dock=composer]'); await wait(); say((await pg.getAttribute('.cslot', 'title')).includes(` ${g}.`), `the Composer: ${await pg.getAttribute('.cslot', 'title')}, the neck ${g}`);
      await type(pg, 'G'); await wait(); await pg.locator('.ds-both button', { hasText: 'Full' }).click(); await pg.locator('.cslot').first().click(); await wait(); say(await grip() === g, `chosen again: ${await grip()}`);
      check(!bad.length, some(bad, 9)); } },
  { name: 'neck-transition', finding: 'F188, F201, F204, F205', does: 'In A minor pick E7 and show its move to Am; press Transition beside the neck: E7 020100 in orange and Am x02210 in blue, the high E in both rings, and an arrow for each finger that moves, with its number: the middle finger from the A string to the D, the index from the G to the B, and the ring finger coming down on the G; Fingers is on and held. The words say that G♯ → A resolves and that D\'s C comes an octave higher, and how far the voices move, and a table of every voice opens whole and closes with Esc; the smoothest Am, asked for, is shown, and moves just as far as was said. Click Am and give it another shape: the arrows change, both chords stay. Press Triads: three strings each. Press Transition again: one chord alone. Close the move: no Transition button; show another: as it was left.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=E7#9m', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      const wait = () => pg.waitForTimeout(350), tr = () => pg.locator('.ds-both button', { hasText: 'Transition' }), see = () => pg.evaluate(() => { const n = c => document.querySelectorAll(`.ds-neck .sc-note.${c}`).length, col = q => { const e = document.querySelector(q); return e && getComputedStyle(e).stroke; }; return { from: n('from'), to: n('to'), held: n('held'), by: [...document.querySelectorAll('.ds-neck .tr-arrow title, .ds-neck .tr-finger title')].map(e => e.textContent).join(' · '), a: col('.ds-neck .from .sc-dot'), b: col('.ds-neck .to .sc-dot'), words: `${[...document.querySelectorAll('.ds-subject .pc[data-grip]')].map(e => `${e.textContent} ${e.dataset.grip}`).join(' → ')} · ${document.querySelector('.ds-what').textContent}` }; });
      say(!await tr().count(), 'one chord has a Transition button'); await pg.locator('[data-move="out|Am"]').first().click(); await wait(); await tr().click(); await wait(); let v = await see();
      say(v.from === 5 && v.to === 4 && v.held === 1 && v.by === 'Finger 1: string 3, fret 1 → string 2, fret 1 · Finger 2: string 5, fret 2 → string 4, fret 2 · Finger 3 comes down: string 3, fret 2', `E7 → Am: ${JSON.stringify(v)}`); say(/E7 020100 → Am x02210/.test(v.words), v.words); say(/G♯ → A resolves/.test(v.words) && /D → C: the C comes an octave higher/.test(v.words) && /Voice leading.*total \d+ half steps/.test(v.words), `the voices: ${v.words}`); say(await pg.locator('.ds-both button[aria-pressed=true][aria-disabled=true]', { hasText: 'Fingers' }).count() === 1, 'Fingers is not held on'); const cols = await pg.evaluate(() => ['from', 'to'].map(c => getComputedStyle(document.querySelector(`.line-card .mv-${c}`)).color)); say(v.a === cols[0] && v.b === cols[1], `the colors ${v.a}, ${v.b}, not the move's ${cols}`);
      await pg.click('.ds-subject .pc.other'); await wait(); await cardOn(pg); await pg.locator('[aria-label="Shape"] button', { hasText: '2' }).click(); await wait(); const u = await see(); say(u.from + u.held === 6 && u.words !== v.words && /E7 020100/.test(u.words), `Am in another shape: ${u.words}`); await pg.keyboard.press('Escape'); await wait();
      await pg.locator('.ds-both button', { hasText: 'Triads' }).click(); await wait(); v = await see(); say(v.from + v.held === 3 && v.to + v.held === 3, `triads: ${JSON.stringify(v)}`); await pg.locator('.ds-both button', { hasText: 'Full' }).click(); await wait();
      await pg.locator('svg.fd.neck .boxlab:not(.all)').nth(3).click(); await wait(); if (await pg.locator('.nk-note .least').count()) { if (await pg.locator('.nk-more:visible').count()) await pg.click('.nk-more'); for (const of of ['hand', 'voices']) { await pg.click(`.vl-see[data-of=${of}]`); await wait(); say(await pg.locator('.vl-why.open tr.sum').count() === 1, `no table for the ${of}`); if (of === 'hand') { await pg.keyboard.press('Escape'); await wait(); if (await pg.locator('.nk-more:visible').count() && !await pg.locator('.nk-note.open').count()) await pg.click('.nk-more'); } } await wait(); say(await pg.locator('.vl-why.open tr.sum').count() === 1 && await pg.evaluate(() => { const r = document.querySelector('.vl-why').getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect(); return r.top >= d.top && r.right <= d.right && r.bottom <= d.bottom + 1; }), 'the table behind the total does not open whole'); await pg.keyboard.press('Escape'); await wait(); say(!await pg.locator('.vl-why.open').count(), 'Esc leaves the table open'); if (await pg.locator('.nk-more:visible').count() && !await pg.locator('.nk-note.open').count()) await pg.click('.nk-more'); const t0 = Number(await pg.getAttribute('.nk-note .least[data-kind^=smoothest]', 'data-total')); const both = /easiest/.test(await pg.getAttribute('.nk-note .least[data-kind^=smoothest]', 'data-kind')); await pg.click('.nk-note .least[data-kind^=smoothest]'); await wait(); const t1 = Number(((await see()).words.match(/total (\d+) half/) ?? [])[1]); say((both || t0 === t1) && !await pg.locator('.nk-note .least[data-kind^=smoothest]').count(), `the least shape: ${t0} said, ${t1} shown`); await pg.keyboard.press('Escape'); await wait(); } else say(false, 'no shape is named as moving least');
      await tr().click(); await wait(); v = await see(); say(!v.from && !v.to, 'it does not go'); await tr().click(); await wait(); await pg.click('.ds-subject .x-close'); await wait(); say(!await tr().count() && !(await see()).to, 'the move closed, its transition stays'); await pg.locator('[data-move="out|Am"]').first().click(); await wait(); say((await see()).to > 0, 'the next move does not show its transition'); check(!bad.length, some(bad, 8)); } },
  { name: 'chord-view', finding: 'F98', does: 'In C at Intermediate pick Dm: its view has two halves, "ii in C major" and "Dm on its own, in any key"; "Where it goes" shows its first rows and "N more" opens the rest; no progressions are listed there (F142); D Dorian is outlined among the modes and C Ionian is still the one shown. Play ii–V–I in the Key tab: its chords light in turn, the map and the neck follow, and a second click stops it and brings Dm back.',
    async run(t) { const bad = [], pg = await t.open('/?chord=Dm'); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(200);
      const heads = await pg.$$eval('aside.panel .phalf', e => e.map(x => x.textContent.trim()));
      if (!/^ii in C major/.test(heads[0] ?? '') || heads[1] !== 'Dm on its own, in any key') bad.push(`the halves read ${heads.join(' / ')}`);
      if (await pg.locator('.pane-pick section.csec h3', { hasText: 'Progressions' }).count()) bad.push('the chord\'s view lists progressions');
      for (const h of ['Where it goes']) { const sec = pg.locator('section.csec', { hasText: h }).first(), rows = sec.locator('.mrow, .prow'), all = await rows.count(), vis = async () => rows.evaluateAll(e => e.filter(x => x.getClientRects().length).length);
        const v0 = await vis(); await sec.locator('.mmore').click(); if (!(v0 < all) || await vis() !== all) bad.push(`"${h}": ${v0} of ${all} rows, then ${await vis()}`); }
      const chips = await pg.$$eval('.mode-chip', e => e.map(x => [x.textContent.trim(), x.classList.contains('chord'), x.getAttribute('aria-pressed')].join()));
      if (!chips.includes('D Dorian,true,false') || !chips.includes('C Ionian,false,true')) bad.push(`the modes: ${chips.join(' ')}`);
      await pg.click('[data-tab=home]'); await pg.locator('.pane-home .genre > summary', { hasText: 'Jazz' }).click(); const row = pg.locator('.pane-home .prow[data-prog="ii7–V7–Imaj7"]').first(), play = row.locator('.playb'); await play.click(); await pg.waitForTimeout(1500);
      const lit = await row.locator('.pchip.sounding b').allTextContents(), neck = await pg.locator('.ds-subject .pc').first().textContent().catch(() => '');
      if (lit.join() !== 'G7') bad.push(`after a beat ${lit.join() || 'nothing'} is lit, not G7`);
      if ((neck ?? '').trim() !== 'G7') bad.push(`the neck shows "${neck}" while G sounds`);
      await play.click(); await pg.waitForTimeout(150);
      if (await pg.locator('.pchip.sounding').count()) bad.push('stopped, a chord is still lit');
      if (((await pg.locator('.ds-subject .pc').first().textContent().catch(() => '')) ?? '').trim() !== 'Dm') bad.push('stopped, the neck does not come back to Dm');
      check(!bad.length, bad.join(' · ')); } },

  { name: 'two-heights', finding: 'F194', does: 'In C open the Composer with 40 bars and press In rows: at 1440 × 900 at most three rows are in sight, the rest scroll, and most of the window over them is still the map. The Composer and the neck each have a grip on their own top edge. Drag the Composer\'s up: more rows, the neck as tall as before; drag it far down: one row. Drag the neck\'s up: the neck grows, the Composer keeps its rows. Reload: both as left. Double-click each: the usual heights. In one long row the Composer has no grip.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, row = Array(10).fill('C_Am_F_G7').join('_'), url = `/?row=${row}#0`, pg = await t.open(url, { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(600);
      if (!await pg.isVisible('.composer')) await pg.click('[data-dock=composer]'); await pg.waitForTimeout(400); const comp = '.dock-comp > .dock-grip', neck = '.dock-neck > .dock-grip';
      say(!await pg.isVisible(comp), 'a grip on one long row'); await pg.click('.cg-view [aria-label="In rows, as on a page"]'); await pg.waitForTimeout(400);
      const h = () => pg.evaluate(() => { const H = q => Math.round(document.querySelector(q).getBoundingClientRect().height), s = document.querySelector('.cscroll'); return { rows: H('.cscroll'), all: s.scrollHeight, neck: H('.dock-body'), dock: Math.round(document.querySelector('.dock').getBoundingClientRect().top - document.querySelector('svg.map').getBoundingClientRect().top) }; });
      const drag = async (q, dy) => { const b = await pg.locator(q).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y + dy / 2); await pg.mouse.move(x, y + dy); await pg.mouse.up(); await pg.waitForTimeout(300); };
      const a = await h(), one = 75; say(a.rows >= 2 * one && a.rows <= 3 * one && a.all > a.rows + 50, `${a.rows}px of ${a.all}px of rows in sight`); say(a.dock > 230, `the map keeps ${a.dock}px`); say(await pg.isVisible(comp) && await pg.isVisible(neck), 'not a grip each');
      await drag(comp, -60); const b = await h(); say(Math.abs(b.rows - a.rows - 60) < 3 && b.neck === a.neck, `the Composer dragged: ${JSON.stringify(b)} from ${JSON.stringify(a)}`);
      await drag(comp, 500); const c = await h(); say(c.rows === one && c.neck === a.neck, `dragged down: ${JSON.stringify(c)}`);
      await drag(neck, -50); const d = await h(); say(d.neck >= c.neck + 40 && d.rows === c.rows, `the neck dragged: ${JSON.stringify(d)}`);
      await pg.reload(); await pg.waitForTimeout(800); const e = await h(); say(Math.abs(e.neck - d.neck) < 3 && e.rows === d.rows, `reloaded: ${JSON.stringify(e)}`);
      await pg.dblclick(comp); await pg.dblclick(neck); await pg.waitForTimeout(300); const f = await h(); say(f.rows === a.rows && Math.abs(f.neck - a.neck) < 3, `the usual: ${JSON.stringify(f)}, not ${JSON.stringify(a)}`);
      check(!bad.length, some(bad, 8)); } },
  { name: 'your-pair', finding: 'F189', does: 'In C pick G7 and write C in "to": the panel shows three parts, G7, G7 → C and C, and opens the middle one: V7 → I, what each note does, the distances, a scale over each; no card lies on the map. Beginner reads it in plain words; Advanced adds the tritone, the guide tones and what can stand in for G7. Press C: its own view; look at C → F there: the map, the neck and the card show C → F, with one line and Keep; its ✕ brings G7 → C back, on the map too. Look again and press Keep: the boxes say C and F, and their way is open. Pick another first chord: the way stays open. Empty "to": one view, no parts.',
    async run(t) { const bad = [], say = (ok, m) => { if (!ok) bad.push(m); }, pg = await t.open('/?chord=G7#0', { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(400);
      const wait = () => pg.waitForTimeout(450), parts = () => pg.$$eval('.way-tabs button', e => e.map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' | ')), pane = () => pg.textContent('.pane-pick'), card = () => pg.$$eval('.line-card .lc-head b', e => e[0]?.textContent ?? ''), rings = () => pg.$$eval('svg.map .trans circle, svg.map .sel circle, svg.map .pick circle', e => e.length);
      const chips = () => pg.$$eval('.ds-subject .pc', e => e.map(b => b.textContent.trim()).join(' ')), level = async l => { await pg.click(`button[data-level=${l}]`); await wait(); };
      say(await parts() === '', 'parts with one chord'); await pg.fill('#chord-to', 'C'); await wait(); say(await parts() === 'G7 | G7 → C* | C', `the parts: ${await parts()}`); let p = await pane();
      say(/V7 → I · Authentic cadence/.test(p) && /The 7th falls to the 3rd/.test(p) && /VL 4/.test(p) && /G Mixolydian/.test(p) && !/Guide tones/.test(p), `the way: ${p.slice(0, 300)}`); say(await card() === '', `a card on the map: ${await card()}`); const lit = await rings();
      await level('beginner'); p = await pane(); say(/goes up 1 fret to/.test(p) && !/V7|Mixolydian|TD/.test(p), `Beginner: ${p.slice(0, 200)}`); await level('advanced'); p = await pane(); say(/B rises to C, F falls to E/.test(p) && /Guide tones/.test(p) && /In place of G7/.test(p) && /D♭7/.test(p), `Advanced: ${p.slice(-300)}`);
      await pg.locator('.pane-pick [data-move="in|D♭7"]').click(); await wait(); say(await card() === 'D♭7 → C' && await chips() === 'D♭7 C', `a stand-in: ${await card()}, ${await chips()}`); await pg.click('.line-card .x-close'); await wait(); say(await card() === '' && await chips() === 'G7 C', 'the stand-in stays');
      await level('intermediate'); await pg.click('[data-part=to]'); await wait(); say(await parts() === 'G7 | G7 → C | C*' && /^C/.test(await pg.textContent('.pane-pick .phead h2')) && await pg.inputValue('#chord-in') === 'G7', `C's part: ${await parts()}`);
      const look = async () => { await pg.locator('.pane-pick [data-move="out|F"]').first().click(); await wait(); }; await look(); say(await card() === 'C → F' && await chips() === 'C F' && /I → IV · /.test(await pg.textContent('.lc-say')), `a look from C: ${await card()}, ${await chips()}`);
      await pg.click('.line-card .x-close'); await wait(); say(await card() === '' && await chips() === 'G7 C' && await rings() === lit && await parts() === 'G7 | G7 → C | C*', `after it: ${await chips()}, ${await rings()} rings, not ${lit}`);
      await look(); await pg.click('.lc-keep'); await wait(); await wait(); say(await pg.inputValue('#chord-in') === 'C' && await pg.inputValue('#chord-to') === 'F' && await parts() === 'C | C → F* | F' && await card() === '', `kept: ${await parts()}`);
      await pg.fill('#chord-in', 'Dm'); await wait(); say(await parts() === 'Dm | Dm → F* | F', `another first chord: ${await parts()}`); await pg.click('.cclear'); await wait(); say(await parts() === '' && /^Dm/.test(await pg.textContent('.pane-pick .phead h2')), `emptied: ${await parts()}`);
      check(!bad.length, some(bad, 8)); } },

  { name: 'neck-row', finding: 'F114, F165', does: 'At four window sizes, from 1280 × 720 to 1920 × 1080, at Advanced, type short and long chords and show a move of each: the sound, the tabs, the chord\'s controls, the words and the fretboard with its ? and legend never lie over each other or past the dock, the ? and the legend stand a clear step off the fretboard (16 to 48px), under the rows\' names, the neck is in the middle of the room right of the controls, and does not move. With Triads on the strings stand open, and 4–2 picks those.',
    async run(t) { const bad = [];
      for (const [width, height] of [[1280, 720], [1366, 650], [1440, 900], [1920, 1080]]) {
        const pg = await t.open('/#0', { viewport: { width, height } }); await pg.click('button[data-level=advanced]'); await pg.waitForTimeout(300); await type(pg, 'C'); await pg.waitForTimeout(300); const tops = new Set();
        for (const c of ['Dm', 'F#m7b5', 'Gmaj7', 'Dbmaj7#11']) for (const mv of [false, true]) {
          if (mv) { const b = pg.locator('aside.panel [data-move]:visible'); if (!(await b.count())) continue; await b.first().click(); } else await type(pg, c);
          await pg.waitForTimeout(250);
          const o = await pg.evaluate(() => { const R = e => e.getBoundingClientRect(), dock = R(document.querySelector('.dock')), neck = R(document.querySelector('.ds-neck > svg.fd')), hit = [];
            const kids = [...document.querySelectorAll('.dock-bar > *, .ds-tabs, .ds-subject > .ds-row, .ds-both > *, .ds-subject .pc, .pc-puts > *, .nk-note, .boxhead, .ds-marks')].filter(e => e.getClientRects().length);
            kids.forEach((e, i) => { const a = R(e), n = e.textContent.slice(0, 24); if (a.right > dock.right + 1 || a.bottom > dock.bottom + 1) hit.push(`${n} past the dock`);
              for (const k of kids.slice(i + 1)) { const b = R(k); if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) hit.push(`${n} over ${k.textContent.slice(0, 24)}`); } });
            const g = neck.left - R(document.querySelector('.ds-marks')).right; if (g < 16 || g > 48) hit.push(`the ? is ${Math.round(g)}px off the neck`); const cell = R(document.querySelector('.dock-scale')), names = R(document.querySelector('.ds-side')).right + 72, off = Math.round((neck.left - names) - (cell.right - neck.right)); if (names < neck.left + 1 && Math.abs(off) > 3) hit.push(`the neck is ${off}px off the middle of its room`); return { hit, top: [neck.left, neck.top, neck.width].map(Math.round).join() }; });
          tops.add(o.top); if (o.hit.length) bad.push(`${width} ${c}${mv ? ' →' : ''}: ${o.hit.join(', ')}`);
        }
        if (tops.size > 1) bad.push(`${width}: the neck at ${[...tops].join(' / ')}`);
        if (width === 1440) { await type(pg, 'Dm'); await pg.locator('.ds-both button', { hasText: 'Triads' }).click(); await cardOn(pg); await pg.selectOption('select[aria-label="Strings"]', { label: '4–2' }); await pg.waitForTimeout(200);
          const on = await pg.$$eval('select[aria-label="Strings"] option:checked', e => e.map(b => b.textContent).join()); if (on !== '4–2') bad.push(`${width}: 4–2 picked: ${on}`); }
        await pg.close();
      }
      check(!bad.length, some(bad, 14)); } },
  { name: 'move-steps-back', finding: 'F115', does: 'In C with nothing picked, or the note D alone, the map is at full strength. Pick Dm: everything but Dm and its three notes steps back one notch (F217). Show its move to G: everything but the two chords steps back one notch, the two chords and their notes do not; with the scale boundary on, what is outside it is further back than what is inside, and the boundary itself goes back with the inside. Close the card: Dm alone stands out again. The same in the Blues view and on the circle of fifths. A move\'s card never lies over the move\'s notes, where the map has room beside it.',
    async run(t) { const bad = [];
      const back = pg => pg.evaluate(() => { const n = document.querySelectorAll('svg.map .back circle').length, p = document.querySelector('svg.map .back path'); 
        return { n, p: !!p, holes: p ? p.getAttribute('d').split('M').length - 2 : 0, notes: document.querySelectorAll('svg.map g.notes g.note').length }; });
      const hidden = pg => pg.evaluate(() => { const c = document.querySelector('.line-card')?.getBoundingClientRect(); return c ? [...document.querySelectorAll('svg.map .trans circle, svg.map .sel circle, svg.map .pick circle')].map(e => e.getBoundingClientRect()).filter(b => b.width && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top).length : -1; });
      const pg = await t.open('/?chord=Dm#0', { viewport: { width: 1440, height: 900 } }); await pg.waitForTimeout(300);
      let b = await back(pg); if (b.holes !== 1 || b.notes - b.n !== 3) bad.push(`Dm: ${b.holes} chords and ${b.notes - b.n} notes stay forward, not 1 and 3`);
      { const no = await t.open('/#0', { viewport: { width: 1440, height: 900 } }); await no.waitForTimeout(300); let x = await back(no); if (x.p || x.n) bad.push('with nothing picked the map is set back'); await type(no, 'G7'); await no.waitForTimeout(300); x = await back(no); if (x.notes - x.n !== 4) bad.push(`G7: ${x.notes - x.n} notes stay forward, not 4`); }
      const n = await pg.locator('aside.panel [data-move]:visible').count();
      for (let i = 0; i < Math.min(n, 8); i++) { await pg.locator('aside.panel [data-move]:visible').nth(i).click(); await pg.waitForTimeout(900); const h = await hidden(pg); if (h) bad.push(`move ${i}: the card over ${h} of its notes`); }
      await pg.locator('aside.panel [data-move]:visible').first().click(); await pg.waitForTimeout(900); b = await back(pg);
      if (b.holes !== 2 || b.notes - b.n !== 5) bad.push(`Dm → G: ${b.holes} chords and ${b.notes - b.n} notes stay forward, not 2 and 5`);
      await pg.click('.line-card .x-close'); await pg.waitForTimeout(200); b = await back(pg); if (b.holes !== 1 || b.notes - b.n !== 3) bad.push('the card closed, Dm alone does not stand out');
      // with the scale boundary: the boundary under the veil, what is outside it set back already
      await pg.click('button.toggle[data-l=scale]'); await pg.waitForTimeout(300); await pg.locator('aside.panel [data-move]:visible').first().click(); await pg.waitForTimeout(900);
      const o = await pg.evaluate(() => { const ls = [...document.querySelector('svg.map g.back').parentElement.children], at = c => ls.findIndex(x => x.classList.contains(c)); return { under: at('key') >= 0 && at('key') < at('back'), out: document.querySelectorAll('svg.map g.note[style*="opacity"]').length }; });
      if (!o.under || !o.out) bad.push(`scale boundary: ${JSON.stringify(o)}`);
      const bl = await t.open('/?view=blues', { viewport: { width: 1440, height: 900 } }); await bl.locator('button.bar').first().click(); await bl.waitForTimeout(200);
      { const at = async () => { const x = await back(bl); return x.notes - x.n; }, a = await at(); if (a !== 4) bad.push(`Blues: ${a} notes stay forward with A7, not 4`); const pent = bl.locator('button.toggle', { hasText: 'Minor pentatonic' }); await pent.click(); await bl.waitForTimeout(300); const p = await at(); if (p !== 7) bad.push(`Blues: with the minor pentatonic on ${p} notes stay forward, not 7`); await pent.click(); await bl.waitForTimeout(200); }
      await bl.locator('aside.panel button.move').first().click(); await bl.waitForTimeout(700); if (!(await back(bl)).p) bad.push('Blues: a move does not set the map back');
      const ci = await t.open('/?chord=Dm#0', { viewport: { width: 1440, height: 900 } }); await ci.click('button.toggle[data-circle]'); await ci.waitForFunction(() => document.querySelectorAll('svg.map g.tri').length === 72 && /^Circle/.test(document.querySelector('svg.map').getAttribute('aria-label')) && !document.querySelector('.map.circling'), null, { timeout: 15000 }); await ci.waitForTimeout(300); await type(ci, 'Dm'); await ci.waitForTimeout(300);
      await ci.locator('aside.panel [data-move]:visible').first().click(); await ci.waitForTimeout(500); if (!(await back(ci)).p) bad.push('circle of fifths: a move does not set it back');
      check(!bad.length, some(bad, 8)); } },
  { name: 'distances', finding: 'F79, F80, F103', does: 'In C major at Intermediate, no switch puts distances on the map and no number of theirs is on it. Pick Em: its details read "From C: VL 1 · TD₁₂ 4.04"; pick the note E: "From C: VL 4 · TD₁₂ 2.37"; at Beginner neither. Color offers function, major/minor and Distances; Distances colors by TD₁₂, and its menu (a chevron) switches to VL, which the legend then names; Esc closes the menu, and the choice is kept after a reload. At Beginner there is no Distances. The map\'s legend always shows ▲ major and ▼ minor: in their red and blue with major/minor, outlined with function; the Blues legend too.',
    async run(t) { const bad = [], pg = await t.open('/'); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(150);
      const toggles = await pg.$$eval('.layers .toggle', e => e.filter(x => x.getClientRects().length).map(x => x.textContent.trim()));
      if (toggles.some(x => /Distances|VL|TD/.test(x))) bad.push(`the bar's switches: ${toggles.join(', ')}`);
      if (/\d \| \d|\d\.\d/.test(await pg.textContent('svg.map'))) bad.push('a distance is written on the map');
      const dist = async () => ((await pg.locator('aside.panel .pdist').first().textContent({ timeout: 1500 }).catch(() => '')) ?? '').replace(/\s+/g, ' ').trim();
      await pg.locator('.mapwrap svg g.tri:not(.rep)', { hasText: /^Em \(iii\)$/ }).first().click(); await pg.waitForTimeout(150); if (!/^From C: VL 1.*TD₁₂ 4\.04/.test(await dist())) bad.push(`Em's details: "${await dist()}"`);
      const e3 = pg.locator('.mapwrap svg g.note', { hasText: /^E \(3\)$/ }).first(); await e3.click(); await pg.waitForTimeout(150); if (!/^From C: VL 4.*TD₁₂ 2\.37/.test(await dist())) bad.push(`the note E's details: "${await dist()}"`);
      await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(150); if (await dist()) bad.push(`Beginner's note details give distances: "${await dist()}"`); await pg.click('button[data-level=intermediate]'); await pg.waitForTimeout(150);
      const colors = await pg.$$eval('.layers .color .seg button[data-c]', e => e.filter(x => x.getClientRects().length).map(x => x.textContent.trim()));
      if (colors.join(',') !== 'Functions,Major/Minor,Distances') bad.push(`Color: ${colors.join(', ')}`);
      await pg.click('button[data-c=dist]'); await pg.waitForTimeout(150);
      if (!/tonal distance \(TD₁₂\)/.test(await pg.textContent('.legend'))) bad.push('Distances does not color by TD₁₂ at first');
      await pg.click('.dist-more'); await pg.waitForTimeout(100);
      if (!(await pg.isVisible('.dist-menu'))) bad.push('the chevron opens no menu');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
      if (await pg.isVisible('.dist-menu')) bad.push('Esc leaves the menu open');
      await pg.click('.dist-more'); await pg.click('.dist-menu [data-d=vl]'); await pg.waitForTimeout(150);
      if (!/voice-leading distance \(VL/.test(await pg.textContent('.legend'))) bad.push('VL from the menu: the legend does not name VL');
      await pg.reload(); await pg.waitForSelector('svg.map'); await pg.waitForTimeout(200);
      if (!/voice-leading distance \(VL/.test(await pg.textContent('.legend')) || await pg.getAttribute('button[data-c=dist]', 'aria-pressed') !== 'true') bad.push('after a reload the VL choice is lost');
      const tris = () => pg.evaluate(() => [...document.querySelectorAll('.legend .item')].filter(i => /^(major|minor)$/.test(i.textContent.trim())).map(i => i.textContent.trim() + ':' + i.querySelector('polygon')?.getAttribute('fill')));
      await pg.click('button[data-c=fn]'); await pg.waitForTimeout(150);
      let tr = await tris(); if (tr.length !== 2 || tr.some(x => !x.endsWith(':none'))) bad.push(`function: the legend's triangles ${tr.join(', ') || 'missing'}`);
      await pg.click('button[data-c=mm]'); await pg.waitForTimeout(150);
      tr = await tris(); if (tr.length !== 2 || tr.some(x => x.endsWith(':none'))) bad.push(`major/minor: the legend's triangles ${tr.join(', ') || 'missing'}`);
      await pg.click('button[data-level=beginner]'); await pg.waitForTimeout(150);
      if (await pg.isVisible('button[data-c=dist]')) bad.push('Beginner is offered Distances');
      const pb = await t.open('/?view=blues'); await pb.waitForTimeout(200);
      const bt = await pb.evaluate(() => [...document.querySelectorAll('.legend .item')].filter(i => /^(major|minor)$/.test(i.textContent.trim())).length);
      if (bt !== 2) bad.push(`the Blues legend shows ${bt} of ▲ major, ▼ minor`);
      check(!bad.length, some(bad, 6)); } },
  { name: 'book-show-does', finding: 'F85', does: 'A Show me does what its caption says, with nothing more to press. In G major at Intermediate, open Breakout A (the circle of fifths) and press its Show me: the map goes to C and rolls into the circle, "Circle of 5ths" pressed. Open Chapter 18 and press its Show me: the neck shows C\'s triads, on strings 3–1, in all boxes.',
    async run(t) { const bad = []; let pg;
      const go = async (id) => { pg = await t.open(`/?kb=book:${id}#7`, { viewport: { width: 1440, height: 900 } }); await pg.click('button[data-level=intermediate]').catch(() => {}); await pg.waitForTimeout(500); };
      await go('brA');
      const b1 = pg.locator('.kb-page .book-show').first();
      if (!(await b1.count())) bad.push('Breakout A has no Show me');
      else { await b1.scrollIntoViewIfNeeded(); await b1.click(); await pg.waitForTimeout(7500);
        if (await pg.getAttribute('button[data-circle]', 'aria-pressed') !== 'true') bad.push('Breakout A\'s Show me does not roll the map into the circle');
        const aria = (await pg.getAttribute('.mapwrap svg.map', 'aria-label')) ?? ''; if (!/C major/.test(aria)) bad.push(`Breakout A\'s Show me lands on "${aria}"`); }
      await go('ch18');
      const b2 = pg.locator('.kb-page .book-show[data-view=neck]').last();
      if (!(await b2.count())) bad.push('Chapter 18 has no Show me on the neck');
      else { await b2.scrollIntoViewIfNeeded(); await b2.click(); await pg.waitForTimeout(500);
        const on = await pg.$$eval('.dock-body .ds-both button[aria-pressed="true"]', e => e.map(b => b.textContent.trim()));
        const all = await pg.evaluate(() => document.querySelector('.dock-body .boxlab.all')?.getAttribute('aria-pressed'));
        on.push(...await pg.$$eval('select[aria-label="Strings"] option:checked', e => e.map(o => o.textContent))); if (!on.includes('Triads') || !on.includes('3–1') || all !== 'true') bad.push(`Chapter 18\'s Show me: pressed ${on.join(', ')}; All boxes ${all}`); }
      check(!bad.length, some(bad, 4)); } },
  { name: 'small-screen', finding: 'F86', does: 'On a phone (390 × 844) a notice covers the app at once: "Tonnetz needs a bigger screen", a laptop or desktop at least 1280 × 720, best at 1920 × 1080. "Continue anyway" lets the visitor in, and the notice stays away for the visit (after a reload too). A laptop\'s window (1280 × 690, 1366 × 650) never sees it. A window too narrow (1000 × 800) gets it, and loses it once widened. A laptop\'s window zoomed to 150 % does not (F322): the page is one column, nothing runs off its side, and the neck has the whole width, its controls over it.',
    async run(t) { const bad = [], pg = await t.open('/', { viewport: PHONE, mobile: true }); await pg.waitForTimeout(300);
      const st = p => p.evaluate(() => { const e = document.querySelector('.small-screen'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect();
        return { text: e.textContent.replace(/\s+/g, ' '), covers: r.left <= 0 && r.top <= 0 && r.width >= innerWidth && r.height >= innerHeight }; });
      let n = await st(pg);
      if (!n) bad.push('a phone gets no notice');
      else { if (!/Tonnetz needs a bigger screen/.test(n.text) || !/1280 × 720/.test(n.text) || !/1920 × 1080/.test(n.text)) bad.push(`the notice says "${n.text}"`);
        if (!n.covers) bad.push('the notice does not cover the screen');
        await pg.click('.ss-go'); await pg.waitForTimeout(150); if (await st(pg)) bad.push('"Continue anyway" does not let the visitor in');
        await pg.reload(); await pg.waitForTimeout(300); if (await st(pg)) bad.push('after "Continue anyway" a reload brings the notice back'); }
      for (const vp of [{ width: 1280, height: 690 }, { width: 1366, height: 650 }]) { const p = await t.open('/', { viewport: vp }); await p.waitForTimeout(200);
        if (await st(p)) bad.push(`a ${vp.width} × ${vp.height} window gets the notice`); await p.close().catch(() => {}); }
      const w = await t.open('/', { viewport: { width: 1000, height: 800 } }); await w.waitForTimeout(200);
      if (!(await st(w))) bad.push('a 1000px window gets no notice');
      await w.setViewportSize({ width: 1300, height: 800 }); await w.waitForTimeout(200);
      if (await st(w)) bad.push('widened to 1300px, the window keeps the notice');
      // (150 % on a 1440 × 900 laptop: the page is 960 px wide, the window still 1440)
      const z = await t.open('/?row=C_Am7_F_G7&chord=Am7', { viewport: { width: 960, height: 542 }, init: () => { Object.defineProperty(window, 'outerWidth', { get: () => 1440 }); Object.defineProperty(window, 'outerHeight', { get: () => 900 }); } }); await z.waitForTimeout(500);
      if (await st(z)) bad.push('a laptop zoomed to 150 % gets the notice');
      const q = await z.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, neck: r('.ds-neck > svg.fd').width, dock: r('.ds-neck').top - r('.ds-side').bottom }; });
      if (q.over > 1 || q.neck < 820 || q.dock < -1) bad.push(`zoomed: ${q.over}px off the side, the neck ${Math.round(q.neck)}px wide, ${Math.round(q.dock)}px under its controls`);
      check(!bad.length, some(bad, 6)); } },
  { name: 'turn-tablet', finding: 'F274', does: 'An iPad mini and an iPad Air held upright: the notice says "Turn your screen sideways", with a picture of it, and nothing about a laptop. Turned: the notice goes by itself, and the map, the neck and the panel stand as if the page had been opened that way. A 10.2-inch iPad, too narrow either way, is asked for a bigger screen.',
    async run(t) { const bad = [], says = p => p.evaluate(() => { const e = document.querySelector('.small-screen'); return !e || e.hidden ? '' : e.innerText.replace(/\s+/g, ' ').trim(); });
      const spots = p => p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, map: document.querySelector('svg.map').getAttribute('viewBox').split(' ').map(Number), at: ['svg.map', '.dock', '.ds-neck > svg.fd', '.rightcol', '.hd-tools'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(x => Math.round(x)); }) })), near = (a, b, d) => a.flat().every((x, i) => Math.abs(x - b.flat()[i]) <= d);
      for (const [w, h] of [[744, 1133], [820, 1180]]) { const up = await t.open('/#0', { viewport: { width: w, height: h }, mobile: true }); await up.waitForTimeout(300); const n = await says(up);
        if (!/^Turn your screen sideways/.test(n) || /laptop/.test(n)) bad.push(`${w} × ${h}: "${n}"`); if (!await up.locator('.ss-art svg').isVisible()) bad.push('no picture');
        await up.setViewportSize({ width: h, height: w - 74 }); await up.waitForTimeout(900); if (await says(up)) bad.push(`turned, ${h} wide, it still says "${await says(up)}"`);
        const side = await t.open('/#0', { viewport: { width: h, height: w - 74 }, mobile: true }); await side.waitForTimeout(900); const [a, b] = [await spots(up), await spots(side)]; if (a.wide > 0 || !near(a.map, b.map, 0.3) || !near(a.at, b.at, 8)) bad.push(`turned at ${h}, and opened so: ${a.wide > 0 ? `${a.wide}px too wide; ` : ''}${near(a.map, b.map, 0.3) ? '' : `the map at ${a.map.map(x => x.toFixed(2))} and ${b.map.map(x => x.toFixed(2))}; `}${a.at.map((r, i) => near([r], [b.at[i]], 8) ? '' : `part ${i} at ${r} and ${b.at[i]}`).filter(Boolean).join('; ')}`); }
      // (as if opened so, to the eye: Chromium gives a name's box to the whole pixel, and the sizes read from it part by a hundredth)
      const old = await t.open('/#0', { viewport: { width: 810, height: 1080 }, mobile: true }); await old.waitForTimeout(300); if (!/^Tonnetz needs a bigger screen/.test(await says(old))) bad.push(`810 × 1080: "${await says(old)}"`);
      check(!bad.length, bad.join('; ')); } },
  { name: 'contribute', finding: 'F273', does: 'At seven widths from 1110 to 1920, in the Key view and in the Blues: Demo, Contribute with GitHub\'s mark (the mark alone under 1700) and "Send feedback" stand side by side on one line, level and over nothing else, and the key\'s modes are whole beside them. Demo starts the minute\'s tour, from the Blues too (F350). Contribute opens the project on GitHub, at how to contribute, in a new tab.',
    async run(t) { const bad = []; for (const url of ['/#0', '/?view=blues#0']) { const pg = await t.open(url); for (const w of [1110, 1280, 1366, 1440, 1560, 1700, 1920]) { await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(300);
      const r = await pg.evaluate(() => { const [d, g, f] = ['.demo-go', 'a.gh-link', '.fb-link:not(.gh-link)'].map(q => document.querySelector('header ' + q)), z = d.getBoundingClientRect(), a = g.getBoundingClientRect(), b = f.getBoundingClientRect(), hit = e => { const r = e.getBoundingClientRect(); return [r.left + 3, r.right - 3].every(x => e.contains(document.elementFromPoint(x, r.top + r.height / 2))); };
        const over = [...document.querySelectorAll('header button, header a, header select')].filter(e => e !== d && e !== g && e !== f && e.getClientRects().length).filter(e => { const r = e.getBoundingClientRect(); return [z, a, b].some(q => r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1); }).map(e => e.textContent);
        return { words: [d, g, f].map(e => e.innerText.trim()).join('|'), named: g.getAttribute('aria-label'), level: [z, a].every(q => Math.abs(q.top - b.top) < 1 && Math.abs(q.height - b.height) < 1), beside: z.right <= a.left && a.left - z.right < 16 && a.right <= b.left && b.left - a.right < 16, oneLine: a.height < 34, inside: b.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth, hit: hit(d) && hit(g) && hit(f), icon: g.querySelector('svg').getBoundingClientRect().width >= 14, over: over.join(), modes: [...document.querySelectorAll('.strip-host .mode-chip')].filter(e => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || ![r.left + 2, r.right - 2].every(x => e.contains(document.elementFromPoint(x, r.top + 8))); }).map(e => e.textContent).join(), href: g.href, tab: g.target === '_blank' && /noopener/.test(g.rel) }; });
      if (r.words !== (w < 1700 ? 'Demo||Send feedback' : 'Demo|Contribute|Send feedback') || r.named !== 'Contribute' || !r.level || !r.beside || !r.oneLine || !r.inside || !r.hit || !r.icon || r.over || r.modes || !r.tab || r.href !== 'https://github.com/mdzahidh/tonnetz#contributing') bad.push(`${url} at ${w}: ${JSON.stringify(r)}`); }
      await pg.click('.demo-go'); await pg.waitForTimeout(1600); const on = await pg.evaluate(() => [!!document.querySelector('.touring'), document.querySelector('.map-title')?.textContent ?? '']); if (!on[0] || !/^A minor/.test(on[1])) bad.push(`${url}: Demo leads to ${on.join(', ')}`); await pg.close(); }
      check(!bad.length, bad.join('; ')); } },
  { name: 'feedback', finding: 'F76', does: 'In G major at Beginner, type Em, then go to "Send feedback" at the header\'s right: it is in plain view and stands out (the one filled button there, its words and bubble in the fill\'s light ink, at the text\'s size), and it opens the feedback form in a new tab, already filled in with "Key view · G major · Beginner · Em" and this page\'s address, and with the app\'s version and the browser. Switch to the Blues view: the form then says "Blues view". Nothing is sent until the user submits the form.',
    async run(t) { const pg = await t.open('/#7'); await slid(pg);
      await pg.click('button[data-level=beginner]'); await type(pg, 'Em'); await pg.waitForTimeout(100);
      const a = pg.locator('header a.fb-link:not(.gh-link)'); check(await a.isVisible(), 'no Feedback link in the header');
      const look = await a.evaluate(e => { const r = e.getBoundingClientRect(), i = e.querySelector('svg').getBoundingClientRect();
        return { inView: r.right <= innerWidth && r.bottom <= innerHeight && r.width > 0, icon: i.width, target: r.height, ink: getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(e).color !== getComputedStyle(e).backgroundColor && e.textContent.trim() === 'Send feedback',
          tab: e.target === '_blank' && /noopener/.test(e.rel), cursor: getComputedStyle(e).cursor }; });
      check(look.inView, 'the Feedback link is off the screen'); check(look.icon >= 14, `its bubble is ${look.icon}px, under 14px`);
      check(look.target >= 24, `its target is ${look.target}px tall`); check(look.ink, 'it is not a filled button reading "Send feedback"'); check(look.tab, 'it does not open in a new tab');
      check(look.cursor === 'pointer', 'no pointer cursor');
      await a.focus(); const q = await a.evaluate(e => [...new URL(e.href).searchParams.values()]);
      check(new URL(await a.getAttribute('href')).host === 'docs.google.com', 'it does not go to the form');
      check(q.some(v => v.startsWith('Key view · G major · Beginner · Em · ') && v.endsWith('#7')), `the page is not filled in: ${q.join(' | ')}`);
      check(q.some(v => /^Tonnetz \S+ · (Safari|Chrome)/.test(v)), `the app and browser are not filled in: ${q.join(' | ')}`);
      await pg.click('header .tabs button[data-m=blues]'); await pg.waitForTimeout(150);
      await a.focus(); const b = await a.evaluate(e => [...new URL(e.href).searchParams.values()]);
      check(b.some(v => v.startsWith('Blues view · blues in ')), `the Blues view is not named: ${b.join(' | ')}`); } },
];
