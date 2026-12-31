// Shortcuts on every system (src/view/keys.ts): which key acts, and what it is called on screen.
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const on = async (platform: string) => { vi.resetModules(); vi.stubGlobal('navigator', { platform, userAgent: '' }); return import('../src/view/keys'); };
afterEach(() => vi.unstubAllGlobals());
const held = (o: Partial<Record<'metaKey' | 'ctrlKey', boolean>>) => ({ metaKey: false, ctrlKey: false, ...o });

describe('the keys, on every system (PLAT-11)', () => {
  it('⌘ on a Mac is Ctrl on Windows and Linux, and each has the name it has on the keyboard', async () => {
    const mac = await on('MacIntel'); expect([mac.withCmd(held({ metaKey: true })), mac.withCmd(held({ ctrlKey: true })), mac.isMacRight(held({ ctrlKey: true }))]).toEqual([true, false, true]);
    expect([mac.keys('cmd', 'C'), mac.keys('cmd', 'shift', 'Z'), mac.keys('shift', 'del'), mac.keys('shift', '←'), mac.keys('alt')]).toEqual(['⌘C', '⇧⌘Z', '⇧⌫', '⇧←', '⌥']);
    for (const p of ['Win32', 'Linux x86_64']) { const pc = await on(p); expect([pc.withCmd(held({ ctrlKey: true })), pc.withCmd(held({ metaKey: true })), pc.isMacRight(held({ ctrlKey: true }))]).toEqual([true, false, false]);
      expect([pc.keys('cmd', 'C'), pc.keys('shift', 'cmd', 'Z'), pc.keys('shift', 'del'), pc.keys('shift', '←'), pc.keys('alt')]).toEqual(['Ctrl+C', 'Ctrl+Shift+Z', 'Shift+Backspace', 'Shift+←', 'Alt']); }
  });
  it('no other file asks which system it is on, reads ⌘ or Ctrl by itself, or writes a Mac’s sign where the user sees it', () => {
    const bad = readdirSync('src/view').filter(f => f.endsWith('.ts') && f !== 'keys.ts').flatMap(f => readFileSync(`src/view/${f}`, 'utf8').split('\n').flatMap((l, i) => {
      const code = l.replace(/\/\*.*?\*\//g, '').replace(/^\s*(\/\/|\*|\/\*).*$/, '').replace(/\s\/\/ .*$/, '');
      return /\/Mac\|/.test(code) || /\.metaKey/.test(code) && !/if \(e\.key !== ' '|\|\| e\.metaKey \|\| e\.ctrlKey\) return/.test(code) || /[⇧⌫⌥⌃]/.test(code) || /⌘(?! or Ctrl)/.test(code) ? [`${f}:${i + 1}`] : []; }));
    expect(bad).toEqual([]);
  });
});
