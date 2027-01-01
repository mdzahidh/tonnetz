// @vitest-environment happy-dom
// The release log and what is shown of it (F140, DO-22).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { releaseCard, RELEASES, unseen } from '../src/view/releases';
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
    for (const [b, t] of r.issues) { expect(b).toMatch(/\.$/); expect((b + t).length, b).toBeLessThan(140); expect(b + t).not.toMatch(/\*|`|\bF\d+|\bbug|Zahid/i); }
    const readme = /^## Known issues\n\n((?:- .+\n)+)/m.exec(readFileSync('README.md', 'utf8'))?.[1].trim().split('\n'); expect(readme).toEqual(r.issues.map(([b, t]) => `- **${b}**${t}`));
    const said = (all: boolean) => [...releaseCard(all, () => {}, () => {}).querySelectorAll('.ver-issues li')].map(e => e.textContent); expect(said(false)).toEqual(r.issues.map(x => x.join(''))); expect(said(true)).toEqual(said(false));
  });
  it('the number of songs is the number there are, here and in the README', () => { const n = new Set(SONGS.flatMap(s => s.title ?? [])).size; for (const f of ['RELEASES.md', 'README.md']) for (const m of readFileSync(f, 'utf8').matchAll(/(\d+) songs/g)) expect(Number(m[1]), f).toBe(n); });
  it('is news only to someone who was here before, and once', () => {
    expect(unseen(RELEASES, null, false)).toEqual([]); expect(unseen(RELEASES, null, true).map(r => r.version)).toEqual(RELEASES.map(r => r.version).filter(v => v !== '0.1')); expect(unseen(RELEASES, RELEASES[0].version, true)).toEqual([]);
  });
});
