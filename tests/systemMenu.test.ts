// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { browserMenuHelps, noSystemMenu } from '../src/view/systemMenu';

describe('the browser’s own right-click menu (F261)', () => {
  noSystemMenu();
  document.body.innerHTML = '<svg><g id="map"></g></svg><p id="text">words</p><button id="b"><i id="in">x</i></button><input id="box" type="text"><input id="find" type="search"><input id="slide" type="range"><a id="away" target="_blank" href="#"><i id="mark">x</i></a><a id="here" href="#">x</a>';
  const at = (id: string) => document.getElementById(id)!;
  const shown = (id: string, touch = false) => { at(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 2, pointerType: touch ? 'touch' : 'mouse' })); const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); at(id).dispatchEvent(e); return !e.defaultPrevented; };
  it('stays away from the map, the text, the controls and the app’s own links', () => { for (const id of ['map', 'text', 'b', 'in', 'slide', 'here']) expect(shown(id), id).toBe(false); });
  it('is left in a box one types in, on a link out of the app, and on selected text', () => { for (const id of ['box', 'find', 'away', 'mark']) expect(shown(id), id).toBe(true); expect(browserMenuHelps(at('text'), true)).toBe(true); expect(browserMenuHelps(at('text'), false)).toBe(false); });
  it('leaves a finger’s long press on text alone', () => { expect(shown('text', true)).toBe(true); });
});
