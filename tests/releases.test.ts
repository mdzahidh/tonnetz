// @vitest-environment happy-dom
// The release log and what is shown of it (F140, DO-22).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRIVACY, releaseCard, RELEASES, unseen } from '../src/view/releases';
import { lacks, SAYS } from '../src/view/smallScreen';
import { SONGS } from '../src/view/songs';

describe('the release log (F140, DO-22)', () => {
  it('has the version being built on top, each with a date and three to six lines in a musician’s words', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(`${RELEASES[0].version}.0${RELEASES[0].beta ? '-beta' : ''}`);
    for (const r of RELEASES) { expect(r.date).toMatch(/^20\d\d-\d\d-\d\d$/); expect(r.lines.length).toBeGreaterThanOrEqual(3); expect(r.lines.length).toBeLessThanOrEqual(6); for (const [b, t] of r.lines) { expect(b).not.toBe(''); expect(b + t).not.toMatch(/\*|`|\bF\d+|refactor|\bbug|Zahid/i); } }
    expect(RELEASES.map(r => r.version)).toEqual([...RELEASES].map(r => r.version).sort((a, b) => Number(b.split('.')[1]) - Number(a.split('.')[1])));
  });
  it('is short on the card, led by what matters most, and says what comes next (F330); the rest is for the reader of the log', () => {
    const r = RELEASES[0]; expect(r.lines.length).toBeLessThanOrEqual(5); for (const [b, t] of r.lines) expect((b + t).length, b).toBeLessThan(115);
    expect(r.next.length).toBeGreaterThan(40); expect(r.next.length).toBeLessThan(190); expect(r.next).not.toMatch(/20\d\d|0\.\d/);      // (a plan, no date and no version)
    const card = releaseCard(false, () => {}, () => {}).textContent!; expect(card).toContain('Coming next'); expect(card).not.toContain('In detail'); expect(releaseCard(true, () => {}, () => {}).querySelectorAll('.ver-next').length).toBe(1);
  });
  it('says what does not work yet, each with what to do about it, and the README says the same words (F380)', () => {
    const r = RELEASES[0]; expect(r.issues.length).toBeGreaterThan(0); expect(r.issues.length).toBeLessThanOrEqual(5);
    for (const [b, t] of r.issues) { expect(b).not.toBe(''); expect((b + t).length, b).toBeLessThan(140); expect(b + t).not.toMatch(/\*|`|\bF\d+|\bbug|Zahid/i); }
    const readme = /^## Known issues\n\n((?:- .+\n)+)/m.exec(readFileSync('README.md', 'utf8'))?.[1].trim().split('\n'); expect(readme).toEqual(r.issues.map(([b, t]) => `- **${b}**${t}`));
    const said = (all: boolean) => [...releaseCard(all, () => {}, () => {}).querySelectorAll('.ver-issues li')].map(e => e.textContent); expect(said(false)).toEqual(r.issues.map(x => x.join(''))); expect(said(true)).toEqual(said(false));
  });
  it('says where the app runs and the one thing it sends, on the card and in the README in the same words (F381, PLAT-5, PLAT-6)', () => {
    expect(releaseCard(false, () => {}, () => {}).querySelector('.ver-privacy p')!.textContent).toBe(`${PRIVACY.where} ${PRIVACY.rest}`);
    expect(readFileSync('README.md', 'utf8')).toContain(`## Your privacy\n\n**${PRIVACY.where}** ${PRIVACY.rest}\n`); for (const w of ['Umami', 'no cookies', 'anonymous', 'songs and settings are stored there']) expect(PRIVACY.rest).toContain(w);
  });
  it('says what screen it is made for, in the log, on the card and in the README, with the sizes the small-screen notice gives (F384, PLAT-8)', () => {
    const s = RELEASES[0].screen; expect(readFileSync('README.md', 'utf8')).toContain(`**Screen size:** ${s}\n`); expect(releaseCard(false, () => {}, () => {}).querySelector('.ver-screen p')!.textContent).toBe(s);
    const sizes = SAYS.screen[1].match(/\d+ × \d+/g)!; expect(sizes).toHaveLength(2); for (const x of sizes) expect(s).toContain(x);
    // (an iPad of 10.9 inches, 1180 × 820, sideways under its browser's bars, is let in; a 10.2-inch one, 1080 wide, is not)
    expect(lacks(1180, 820 - 110, 820, 1180, true)).toBe(null); expect(lacks(1080, 810 - 110, 810, 1080, true)).not.toBe(null);
  });
  it('the README shows pictures that are there, each with words for who cannot see it, and light enough to load; none is left over (F407)', () => {
    const t = readFileSync('README.md', 'utf8'), shown = [...t.matchAll(/!\[([^\]]*)\]\((docs\/images\/[^)]+)\)/g)].map(m => [m[2], m[1]]), framed = [...t.matchAll(/<img src="(docs\/images\/[^"]+)"[^>]*alt="([^"]*)"/g)].map(m => [m[1], m[2]]), all = [...shown, ...framed];
    expect(all.length).toBe([...t.matchAll(/docs\/images\//g)].length); for (const [f, alt] of all) { expect(alt.length, f).toBeGreaterThan(30); expect(statSync(f).size, f).toBeLessThan(5e6); } expect(all.reduce((n, [f]) => n + statSync(f).size, 0)).toBeLessThan(9e6);
    expect(readdirSync('docs/images').filter(f => f.endsWith('.webp')).sort()).toEqual(all.map(([f]) => f.split('/').pop()).sort());
  });
  it('the number of songs is the number there are, here and in the README', () => { const n = new Set(SONGS.flatMap(s => s.title ?? [])).size; for (const f of ['RELEASES.md', 'README.md']) for (const m of readFileSync(f, 'utf8').matchAll(/(\d+) songs/g)) expect(Number(m[1]), f).toBe(n); });
  it('is news only to someone who was here before, and once', () => {
    expect(unseen(RELEASES, null, false)).toEqual([]); expect(unseen(RELEASES, null, true).map(r => r.version)).toEqual(RELEASES.map(r => r.version).filter(v => v !== '0.1')); expect(unseen(RELEASES, RELEASES[0].version, true)).toEqual([]);
  });
});
