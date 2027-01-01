// One chord and one home, the same in every view (UXC-9, F318). Each view says on itself what it drew: the map (data-on), the neck
// (data-chord, data-grip, data-home), the panel (data-chord), the timeline (data-name, data-grip, data-key), and the Chord box its text.
// Read just before each press or key of any scenario, once the one before has had its time, and at the end: so what is compared is what
// the user looked at. Runs in the page; nothing of the app is asked.
export function watchAgreement() {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, found = []; let last = 0, wrote = null, by = '', what = 'the page opened';
  const pc = n => [...n.slice(1)].reduce((p, c) => p + (/[♯#]/.test(c) ? 1 : /[♭b]/.test(c) ? -1 : c === '𝄪' ? 2 : c === '𝄫' ? -2 : 0), PC[n[0]] + 24) % 12;
  // (one chord by its sound: the root's pitch and the rest of the name; a chord with no name is its notes)
  const key = s0 => { const s = (s0 || '').replace(/(?<=.)b(?=[0-9/A-G+°øm]|$)/g, '♭').replace(/#/g, '♯'), m = /^([A-G](?:[♯♭#]+|b(?![0-9])|𝄪|𝄫)?)([^/]*)(?:\/(.+))?$/.exec(s); return !m || / /.test(s) ? s : `${pc(m[1])}|${m[2]}${m[3] ? '/' + pc(m[3]) : ''}`; };
  const q = s => document.querySelector(s), seen = e => !!e && e.getClientRects().length > 0;
  function apart() {
    const map = q('svg.map'), neck = q('[data-view][data-home]'), box = q('#chord-in'), pane = q('.pane-pick[data-chord]'), out = [];
    if (!map || !neck || q('svg.map.building')) return out;
    const looks = !!q('.pc-temp, .line-card') || !!q('[data-move][aria-pressed="true"]'), hand = !!q('.gr-side'), /* (a progression or a change played from the panel: the map and the neck show what sounds) */ heard = !!q('.panel .playb[aria-pressed="true"]');
    const on = map.dataset.on || '', at = neck.dataset.chord || '', said = box && !box.classList.contains('bad') && !/…$/.test(box.value) && box.value !== wrote ? box.value : null;
    const sounding = q('.cslot.sounding'), sel = sounding || q('.cslot.sel[data-name]:not(.aside)');
    const differ = (a, b, x, y) => { if (x && y && key(x) !== key(y)) out.push(`${a} has ${x}, ${b} ${y}`); else if (x && y && x.replace(/♭/g, 'b').replace(/♯/g, '#') !== y.replace(/♭/g, 'b').replace(/♯/g, '#')) out.push(`${a} calls it ${x}, ${b} ${y}`); };
    // (with a chord to go to, the neck is on either of the two)
    const to = q('#chord-to')?.value; if (!looks && !hand && !(to && key(to) === key(at))) differ('the map', 'the neck', on, at);
    if (!sounding && !looks && !hand && !heard && pane?.dataset.chord && seen(pane)) differ('the map', 'the panel', on, pane.dataset.chord);
    if (sounding) { differ('the timeline (playing)', 'the map', sounding.dataset.name, on); if (!hand) differ('the timeline (playing)', 'the neck', sounding.dataset.name, at); }
    else if (!looks && !hand && !heard && said !== null) { differ('the map', 'the Chord box', on, said); if (!on !== !said) out.push(on ? `the map has ${on}, the Chord box nothing` : `the Chord box has ${said}, the map nothing`); }
    // the chord marked in the song is the chord on show; and where the song was touched last, in the song's own shape and key
    if (sel && !sounding && !looks && !hand && !heard) { differ('the timeline', 'the map', sel.dataset.name, on); if (!on) out.push(`the timeline has ${sel.dataset.name} chosen, the map nothing`); }
    if (sel && (sounding || by === 'song') && !hand && !looks && key(sel.dataset.name) === key(at) && neck.dataset.grip && sel.dataset.grip && neck.dataset.grip !== sel.dataset.grip) out.push(`${at} is ${sel.dataset.grip} in the song, ${neck.dataset.grip} on the neck`);
    if (sel && (sounding || by === 'song') && sel.dataset.key && !q('.maptop .of') && key(sel.dataset.key) !== key(neck.dataset.home)) out.push(`the song is in ${sel.dataset.key} here, the neck in ${neck.dataset.home}`);
    // and its notes, each by one name (F332): the panel's, the neck's in the chord's view, the map's as the chord stands on it. By pitch, so only the spelling can part
    if (!looks && !hand && !heard && !sounding && pane && seen(pane) && key(pane.dataset.chord) === key(on)) { const bare = s => s.replace(/ ?\(.*$/, '').trim(), name = /^[A-G][♯♭𝄪𝄫]*$/, notes = [...pane.querySelectorAll('.pnotes b')].map(e => bare(e.textContent)).filter(n => name.test(n));
      const part = (where, labels) => { for (const n of notes) { const same = labels.filter(x => pc(x) === pc(n)); if (same.length && !same.includes(n)) out.push(`${on}: the panel writes ${n}, ${where} ${same[0]}`); } };
      if (neck.dataset.view === 'chord' && key(at) === key(on)) part('the neck', [...document.querySelectorAll('.ds-neck .sc-note:not(.again) .sc-lab:not(.dim)')].map(e => bare(e.textContent)).filter(n => name.test(n)));
      part('the map', [...document.querySelectorAll('svg.map g.note[data-sel] text')].filter(seen).map(e => bare(e.textContent)).filter(n => name.test(n))); }
    return out;
  }
  const look = () => { if (!last || performance.now() - last < 120) return; for (const x of apart()) if (!found.some(f => f.x === x)) { found.push({ x, after: what }); try { sessionStorage.setItem('__apart', JSON.stringify(found)); } catch { /* a page whose storage is blocked */ } } };
  // (a page loaded again keeps what was found before)
  try { found.push(...JSON.parse(sessionStorage.getItem('__apart') || '[]')); } catch { /* none */ }
  window.__apartNow = () => { look(); return found.map(f => `${f.x} (after ${f.after})`); };
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => { look(); last = performance.now(); const t = e.target; by = t.closest?.('.composer') && !e.button ? 'song' : 'else';
    what = k === 'keydown' ? `the key ${e.key}` : `a press on ${(t.closest?.('[aria-label], [title], button')?.getAttribute('aria-label') || t.closest?.('button')?.textContent || t.closest?.('[class]')?.getAttribute('class') || t.tagName).slice(0, 60)}`; }, { capture: true, passive: true });
  // (what the user writes in the box stands there as they wrote it: F/G is G9sus4)
  addEventListener('input', e => { last = performance.now(); if (e.target.id === 'chord-in') wrote = e.target.value; }, true);
  last = 1;
}
