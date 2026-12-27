// @vitest-environment happy-dom
// The release log and what is shown of it (F140, DO-22).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RELEASES, unseen } from '../src/view/releases';

describe('the release log (F140, DO-22)', () => {
  it('has the version being built on top, each with a date and three to six lines in a musician’s words', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(`${RELEASES[0].version}.0`);
    for (const r of RELEASES) { expect(r.date).toMatch(/^20\d\d-\d\d-\d\d$/); expect(r.lines.length).toBeGreaterThanOrEqual(3); expect(r.lines.length).toBeLessThanOrEqual(6); for (const [b, t] of r.lines) { expect(b).not.toBe(''); expect(b + t).not.toMatch(/\*|`|\bF\d+|refactor|\bbug|Zahid/i); } }
    expect(RELEASES.map(r => r.version)).toEqual([...RELEASES].map(r => r.version).sort((a, b) => Number(b.split('.')[1]) - Number(a.split('.')[1])));
  });
  it('is news only to someone who was here before, and once', () => {
    expect(unseen(RELEASES, null, false)).toEqual([]); expect(unseen(RELEASES, null, true).map(r => r.version)).toEqual(RELEASES.map(r => r.version).filter(v => v !== '0.1')); expect(unseen(RELEASES, RELEASES[0].version, true)).toEqual([]);
  });
});
