// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { onSpace, spaceIsTaken } from '../src/view/spaceKey';

describe('Space plays from anywhere (F187, DO-19)', () => {
  document.body.innerHTML = '<input id="i"><textarea id="t"></textarea><select id="s"></select><button id="b"><svg id="in"></svg></button><g id="g" role="button" tabindex="0"></g><p id="p"></p>';
  const at = (id: string) => document.getElementById(id)!;
  it('it keeps its own work in a text box always, and on a control only when reached with the keyboard', () => {
    for (const k of [true, false]) for (const id of ['i', 't']) expect(spaceIsTaken(at(id), k)).toBe(true);
    for (const id of ['b', 'in', 's', 'g']) { expect(spaceIsTaken(at(id), true), id).toBe(true); expect(spaceIsTaken(at(id), false), id).toBe(false); }
    expect(spaceIsTaken(at('p'), true)).toBe(false); expect(spaceIsTaken(null, true)).toBe(false);
  });
  it('one press is one play, however long it is held; with nothing to play the key is left alone', () => {
    let n = 0, some = true; onSpace(() => { if (some) n++; return some; });
    const key = (type: string, k: string, id: string, more = {}) => { const e = new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true, ...more }); at(id).dispatchEvent(e); return e.defaultPrevented; };
    expect(key('keydown', ' ', 'p')).toBe(true); expect(key('keydown', ' ', 'p', { repeat: true })).toBe(true); expect(key('keyup', ' ', 'p')).toBe(true); expect(n).toBe(1);
    expect(key('keydown', ' ', 'b')).toBe(true); expect(key('keyup', ' ', 'b')).toBe(true); expect(n).toBe(2);       // (clicked, not reached by Tab)
    key('keydown', 'Tab', 'b'); expect(key('keydown', ' ', 'b')).toBe(false); expect(n).toBe(2);
    some = false; expect(key('keydown', ' ', 'p')).toBe(false); expect(key('keyup', ' ', 'p')).toBe(false);
  });
});
