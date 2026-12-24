// Space plays and pauses, wherever the user is (F187), except where it has work of its own: in a box one types in,
// and on a control or a menu reached with the keyboard, which it presses. A control only clicked with the mouse is
// not one the user is on: Space after a click plays, and does not press it again.
const TYPED = 'input, textarea, [contenteditable]', PRESSED = 'button, select, a[href], summary, audio, video, [role=button], [role=tab], [role^=menuitem], [role=option], [role=slider], [role=separator]';
/** has Space work of its own on this element? `byKey`: the user came to it with the keyboard */
export const spaceIsTaken = (on: Element | null, byKey: boolean) => !!on?.closest(TYPED) || byKey && !!on?.closest(PRESSED);
/** `play` says whether there was anything to play */
export function onSpace(play: () => boolean) {
  let byKey = false, ours = false;
  addEventListener('pointerdown', () => { byKey = false; }, true);
  addEventListener('keydown', e => {
    if (e.key === 'Tab') byKey = true;
    if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || spaceIsTaken(e.target instanceof Element ? e.target : null, byKey)) return;
    if (e.repeat ? !ours : !(ours = play())) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  // (a browser presses a button as the key comes up)
  addEventListener('keyup', e => { if (e.key === ' ' && ours) { ours = false; e.preventDefault(); e.stopPropagation(); } }, true);
}
