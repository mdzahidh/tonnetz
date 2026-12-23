// @vitest-environment happy-dom
// The key's view (PANEL-6) and changing key (COMP-3): checked by derivation in every key and between every two keys.
import { describe, expect, it } from 'vitest';
import { calledKey, nearKeys, noteChange, notesOf, routes, sharedChords, type KeyId } from '../src/view/changeKey';
import type { Level } from '../src/view/chordRead';
import { homeCalled, tonicName, type Home } from '../src/view/homeMap';
import { changeLine, chordsByJob, chordsFromOutside, renderKeyPanel } from '../src/view/keyPanel';
import { MODE, MODE_NAMES, modeStep } from '../src/view/modes';
import { pcOf, spellUp } from '../src/view/theory';
import type { Key } from '../src/view/transitions';

const LV: Level[] = ['beginner', 'intermediate', 'advanced'];
const KEYS: KeyId[] = [...Array(12).keys()].flatMap(r => (['', 'm'] as const).map(kind => ({ tonic: tonicName(r, kind), kind })));
const MODES: Home[] = [...Array(12).keys()].flatMap(r => MODE_NAMES.map((m): Home => [(r + modeStep(m)) % 12, MODE[m].kind, m]));
const same = (a: KeyId, b: KeyId) => a.tonic === b.tonic && a.kind === b.kind;
const pcs = (ns: string[]) => ns.map(pcOf).sort((a, b) => a - b).join();
const ways = LV.slice(0, 2).flatMap(lv => KEYS.flatMap(a => KEYS.filter(b => !same(a, b)).flatMap(b => routes(a, b, lv).map((r, i) => ({ a, b, r, i, lv, at: `${calledKey(a)} → ${calledKey(b)}: ${r.chords.map(c => c.name).join(' ')}` })))));

describe('changing key (COMP-3)', () => {
  it('there is a way between any two keys, from home to home, by the new key’s own V7', () => {
    expect(new Set(ways.filter(w => w.lv === 'intermediate').map(w => calledKey(w.a) + calledKey(w.b))).size).toBe(24 * 23);
    for (const { a, b, r, at } of ways) { const c = r.chords, n = c.length, v = c[n - 2];
      expect(c[0].name, at).toBe(a.tonic + a.kind); expect(pcOf(c[n - 1].root), at).toBe(pcOf(b.tonic)); expect(c[n - 1].formula.join(' '), at).toBe(b.kind ? '1 ♭3 5' : '1 3 5');
      expect((pcOf(v.root) - pcOf(b.tonic) + 12) % 12, at).toBe(7); expect(v.formula.join(' '), at).toBe('1 3 5 ♭7'); expect(r.nums.length).toBe(n); }
  });
  it('a pivot chord is in both keys, a borrowed one in one of them (or the new key’s ♭II), and the line says so', () => {
    const inside = (k: KeyId, ns: string[]) => ns.every(n => notesOf(k).some(x => pcOf(x) === pcOf(n)));
    for (const { a, b, r, at, lv } of ways) if (r.kind !== 'dominant') { const c = r.chords[1], both = inside(a, c.notes) && inside(b, c.notes);
      expect(both, at).toBe(r.kind === 'pivot'); if (r.kind === 'borrowed') { expect(inside(a, c.notes) || inside(b, c.notes), at).toBe(true); expect(lv, at).not.toBe('beginner'); }
      expect(/pivot/.test(r.about), at).toBe(both); }
  });
  it('a leading tone named in a line is one letter below the home it rises to', () => {
    for (const { r, at } of ways) { const m = r.about.match(/leading tone, ([A-G])\S*, rises to ([A-G])/); if (m) expect('CDEFGAB'['CDEFGAB'.indexOf(m[2]) - 1] ?? 'B', at).toBe(m[1]); }
  });
  it('the ways a teacher would show: C to G by Am, to F by its own V7, to E by a borrowed Am, to A♭ by Fm; C minor by G7', () => {
    const C: KeyId = { tonic: 'C', kind: '' }, way = (tonic: string, kind: '' | 'm' = '', from = C) => routes(from, { tonic, kind }, 'intermediate').map(r => r.chords.map(c => c.name).join(' '));
    expect(way('G')).toEqual(['C Am D7 G', 'C D7 G']); expect(way('F')[1]).toBe('C C7 F'); expect(way('E')[0]).toBe('C Am B7 E');
    expect(way('A♭')[0]).toBe('C Fm E♭7 A♭'); expect(way('B♭')[0]).toBe('C Cm F7 B♭'); expect(way('C', 'm')).toContain('C G7 Cm');
    expect(way('E', 'm', { tonic: 'A', kind: 'm' })).toEqual(['Am C B7 Em', 'Am B7 Em']);
  });
  it('the notes that change are the difference of the two scales, and the shared chords are in both', () => {
    for (const a of KEYS) for (const b of KEYS) { if (same(a, b)) continue; const d = noteChange(a, b), sh = sharedChords(a, b);
      expect(pcs([...notesOf(a).filter(n => !d.out.includes(n)), ...d.in])).toBe(pcs(notesOf(b))); expect(d.in.length).toBe(d.out.length);
      if (d.in.length > 2) expect(sh.length, `${calledKey(a)} ${calledKey(b)}`).toBe(0); if (!d.in.length) expect(sh.length).toBe(6); if (d.in.length === 1) expect(sh.length).toBe(4); }
    expect(changeLine({ tonic: 'C', kind: '' }, { tonic: 'G', kind: '' })).toBe('One note changes: F becomes F♯.');
    for (const k of KEYS) for (const n of nearKeys(k)) expect(noteChange(k, n).in.length).toBeLessThanOrEqual(1);
  });
});
describe('the key’s view (PANEL-6)', () => {
  it('shows each chord of the key once, by its job; those from outside are outside, and not at Beginner', () => {
    for (const k of KEYS) { const key: Key = k, own = chordsByJob(key).flatMap(r => r.chords.map(x => x.c));
      expect(new Set(own.map(c => c.name)).size).toBe(own.length); expect(own.length).toBe(k.kind ? 9 : 7); 
      const has = [...notesOf(k), ...(k.kind ? [spellUp(k.tonic, 6, 11)] : [])].map(pcOf); for (const c of own) expect(c.notes.every(n => has.includes(pcOf(n))), `${c.name} in ${calledKey(k)}`).toBe(true);
      expect(chordsFromOutside(key, 'beginner')).toEqual([]);
      for (const lv of LV.slice(1)) for (const r of chordsFromOutside(key, lv)) for (const { c } of r.chords) expect(c.notes.every(n => has.includes(pcOf(n))), `${c.name} in ${calledKey(k)}`).toBe(false); }
    const am = chordsByJob({ tonic: 'A', kind: 'm' }).map(r => r.chords.map(x => x.c.name).join(' '));
    expect(am).toEqual(['Am C', 'B° Dm F', 'E G♯°', 'Em G']);
  });
  it('in a mode the chords are told by the mode’s own note, and no function or change of key is claimed', () => {
    const box = document.createElement('aside');
    for (const h of MODES) { const key: Key = { tonic: tonicName(...h), kind: h[1], mode: h[2] }, l = chordsByJob(key).flatMap(r => r.chords); expect(l.length).toBe(7);
      renderKeyPanel(box, key, homeCalled(...h), 'advanced', { home() {} }); expect(/Dominant|Subdominant|Tonic|Change key/.test(box.textContent!), homeCalled(...h)).toBe(false); expect(box.querySelectorAll('.prow').length).toBeGreaterThan(1); }
    expect(chordsByJob({ tonic: 'G', kind: '', mode: 'mixolydian' }).map(r => r.chords.map(x => x.c.name).join(' '))).toEqual(['G', 'B° Dm F', 'Am C Em']);
  });
  it('what it says, at each level', async () => {
    const box = document.createElement('aside');
    for (const lv of LV) { const out: string[] = [];
      for (const [t, kind, to] of [['C', '', { tonic: 'G', kind: '' }], ['A', 'm', { tonic: 'C', kind: '' }], ['E♭', '', { tonic: 'G', kind: 'm' }]] as [string, '' | 'm', KeyId][]) {
        renderKeyPanel(box, { tonic: t, kind }, calledKey({ tonic: t, kind }), lv, { home() {} }, to);
        const line = (n: Element): string => { const ls: string[] = [], w = (x: Node) => { if (x.nodeType === 3) { const s = x.textContent!.trim(); if (s) ls.push(s); } else if ((x as Element).tagName !== 'SELECT') x.childNodes.forEach(w); }; w(n); return ls.join(' '); };
        const down = (n: Element) => { if (n.matches('.prow')) out.push(`  ${(n as HTMLElement).hidden ? '+ ' : ''}${line(n)}`); else if (n.children.length && !n.matches('p, h2, h3, .pchips')) [...n.children].forEach(down); else { const s = line(n); if (s) out.push(s); } };
        [...box.children].forEach(down); out.push('');
        if (lv === 'beginner') expect(box.textContent).not.toMatch(/(^|[\s(])[♭♯]?(VII|VI|IV|V|III|II|vii|vi|iv|iii|ii)(°|7|\b)/); }
      await expect(out.join('\n')).toMatchFileSnapshot(`../snapshots/key-${lv}.txt`); }
  });
});
