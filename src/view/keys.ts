// The keys held with a click or another key, on every system (F303): ⌘ on a Mac is Ctrl on Windows and Linux, and each is called on screen by the
// name it has on the user's own keyboard. Every shortcut is read and written through this file, never by its own test of the system.
export const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
/** ⌘ on a Mac, Ctrl elsewhere. (On a Mac, ⌃ and a click is the right click) */
export const withCmd = (e: { metaKey: boolean; ctrlKey: boolean }) => (MAC ? e.metaKey : e.ctrlKey);
/** a click that is the Mac's right click, by ⌃ */
export const isMacRight = (e: { ctrlKey: boolean }) => MAC && e.ctrlKey;
const NAMES = MAC ? { cmd: '⌘', shift: '⇧', alt: '⌥', del: '⌫' } : { cmd: 'Ctrl', shift: 'Shift', alt: 'Alt', del: 'Backspace' };
/** keys pressed together, as they are written: ⇧⌘Z, Ctrl+Shift+Z */
export const keys = (...ks: string[]) => {
  const at = (k: string) => ['cmd', 'shift'].indexOf(k), xs = [...ks].sort((a, b) => (at(a) < 0 || at(b) < 0 ? 0 : MAC ? at(b) - at(a) : at(a) - at(b)));
  return xs.map(k => NAMES[k as keyof typeof NAMES] ?? k).join(MAC ? '' : '+');
};
