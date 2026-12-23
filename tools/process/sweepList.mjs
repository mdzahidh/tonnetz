// The chords the panel sweeps open in every key, and the spelling helpers they are named with. One list for both
// sweeps: the unit sweep (tests/panels.test.ts, the real panel rendered in-process, every check on what it says) and
// the browser sweep (bin/ui-check, the same chords through the real page). Plain JavaScript, so both can import it.

const LETTERS = 'CDEFGAB', PC = [0, 2, 4, 5, 7, 9, 11], ACC = { '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 };
export const pcOf = n => ((PC[LETTERS.indexOf(n[0])] + [...n.slice(1)].reduce((s, c) => s + (ACC[c] ?? 0), 0)) % 12 + 12) % 12;
/** the note `steps` letters and `semis` half steps above n */
export const up = (n, steps, semis) => { const li = (LETTERS.indexOf(n[0]) + steps) % 7, acc = ((pcOf(n) + semis - PC[li] + 6) % 12 + 12) % 12 - 6;
  return LETTERS[li] + ({ 2: '𝄪', '-2': '𝄫' }[acc] ?? (acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc))); };
const NAT = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
/** a root as players write it: no double sharp or flat, no E♯ B♯ F♭ C♭ */
export const played = n => !/[𝄪𝄫]/.test(n) && !['E♯', 'B♯', 'F♭', 'C♭'].includes(n) ? n
  : NAT[pcOf(n)] ?? (/[♯𝄪]/.test(n) ? NAT[(pcOf(n) + 11) % 12] + '♯' : NAT[(pcOf(n) + 1) % 12] + '♭');
/** a chord name → [root name, the rest of the symbol] */
export const rootOf = name => { const m = name.match(/^([A-G][♯♭𝄪𝄫]*)(.*)$/); return m ? [m[1], m[2]] : null; };
export const LEVELS = ['beginner', 'intermediate', 'advanced'];

// [letter steps, half steps, symbol] from the tonic: the key's chords and 7ths, then the usual chords from outside
export const MAJ = [[0, 0, ''], [1, 2, 'm'], [2, 4, 'm'], [3, 5, ''], [4, 7, ''], [5, 9, 'm'], [6, 11, '°'],
  [0, 0, 'maj7'], [1, 2, 'm7'], [2, 4, 'm7'], [3, 5, 'maj7'], [4, 7, '7'], [5, 9, 'm7'], [6, 11, 'ø7'],
  [0, 0, 'm'], [3, 5, 'm'], [5, 8, ''], [6, 10, ''], [2, 3, ''], [1, 1, ''], [1, 2, ''], [2, 4, ''], [5, 9, ''], [6, 11, ''], [4, 7, 'm'],
  [1, 2, '7'], [2, 4, '7'], [5, 9, '7'], [0, 0, '7'], [1, 1, '7'], [5, 8, '7'], [3, 6, '°7'], [0, 0, '6'], [3, 5, '6'], [0, 0, 'add9'], [4, 7, 'sus4'], [4, 7, '7sus4'], [4, 7, '+']];
export const MIN = [[0, 0, 'm'], [1, 2, '°'], [2, 3, ''], [3, 5, 'm'], [4, 7, 'm'], [4, 7, ''], [5, 8, ''], [6, 10, ''],
  [0, 0, 'm7'], [1, 2, 'ø7'], [2, 3, 'maj7'], [3, 5, 'm7'], [4, 7, '7'], [5, 8, 'maj7'], [6, 10, '7'], [6, 11, '°'],
  [0, 0, ''], [3, 5, ''], [1, 1, ''], [1, 2, ''], [1, 2, '7'], [5, 8, '7'], [1, 1, '7'], [0, 0, 'm6'], [0, 0, 'mMaj7'], [6, 10, 'm']];

/** the chords swept in a key (tonic as spelled, minor or not): the key's own spelled from its scale (F𝄪° in G♯
 *  minor), one from outside as players write it (A, not B𝄫); `tonic` marks the key's home chord */
export function sweptChords(tonic, minor) {
  const list = minor ? MIN : MAJ, own = minor ? 16 : 14;
  return list.map(([steps, semis, sym], i) => ({ chord: (i < own ? up(tonic, steps, semis) : played(up(tonic, steps, semis))) + sym, tonic: i === 0 }));
}
/** the key's notes (a minor key's raised 7th too): a root on one of them may keep a spelling players do not write */
export const keyNotes = (tonic, minor) => {
  const s = (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map((f, i) => up(tonic, i, f));
  return minor ? [...s, up(tonic, 6, 11)] : s;
};

// ---- the checks both sweeps make on what the panels list. A panel is { key, lv, chord, tonic, text, rows: [{ sec, name }] }
const where = p => `${p.chord} in ${p.key} (${p.lv})`;
/** the key's own tonic chord is called the home chord */
export const notHome = panels => panels.filter(p => p.tonic && !/home chord/i.test(p.text)).map(where);
/** a higher level only adds: the rows, compared by pitch and type (Beginner reads G♯m where Intermediate reads A♭m) */
export function lostAtHigher(panels) {
  // (a °7 or + is one chord from any of its notes: G♯°7 is B♯°7, so it is matched by its notes, not its root)
  const byPitch = n => { const r = rootOf(n); return !r ? n : r[1] === '°7' ? `${pcOf(r[0]) % 3}°7` : r[1] === '+' ? `${pcOf(r[0]) % 4}+` : `${pcOf(r[0])}${r[1]}`; }, by = {}, bad = [];
  for (const p of panels) (by[p.key + '|' + p.chord] ??= {})[p.lv] = new Set(p.rows.map(r => byPitch(r.name)));
  for (const [k, v] of Object.entries(by)) for (const [lo, hi] of [['beginner', 'intermediate'], ['intermediate', 'advanced']]) {
    if (!v[lo] || !v[hi]) continue;
    // (a chord and its own 7th are one row: Gm says Gm7)
    const lost = [...v[lo]].filter(x => !v[hi].has(x) && !v[hi].has(x.replace(/(m)7$|maj7$/, '$1'))); if (lost.length) bad.push(`${k.replace('|', ': ')} loses ${lost.join(', ')} at ${hi}`); }
  return bad;
}
/** no section lists one chord twice under two spellings (A♭m and G♯m) */
export function duplicates(panels) {
  const bad = [];
  for (const p of panels) { const seen = {};
    for (const r of p.rows) { const c = rootOf(r.name); if (!c) continue; const k = `${r.sec}|${pcOf(c[0])}|${c[1]}`;
      if (seen[k] && seen[k] !== r.name) bad.push(`${where(p)}: ${seen[k]} and ${r.name} under "${r.sec}"`); seen[k] ??= r.name; } }
  return bad;
}
/** the key's own letter for a flat degree it numbers (♭II ♭III ♭VI ♭VII of a major key, ♭II of a minor one): C♭ is ♭VII
 *  of D♭, F♭ ♭II of E♭ (RR2D3) */
const onFlatDegree = (root, tonic, minor) => {
  const s = ((pcOf(root) - pcOf(tonic)) % 12 + 12) % 12, d = ((LETTERS.indexOf(root[0]) - LETTERS.indexOf(tonic[0])) % 7 + 7) % 7;
  return (minor ? { 1: 1 } : { 1: 1, 3: 2, 8: 5, 10: 6 })[s] === d;
};
/** the chord's notes above its root take no double sharp or flat (C♭ E♭ G♭ does; F♭7, with E𝄫, does not) */
const TONES = { '': [[2, 4], [4, 7]], m: [[2, 3], [4, 7]], '7': [[2, 4], [4, 7], [6, 10]], maj7: [[2, 4], [4, 7], [6, 11]], m7: [[2, 3], [4, 7], [6, 10]],
  '6': [[2, 4], [4, 7], [5, 9]], m6: [[2, 3], [4, 7], [5, 9]], add9: [[2, 4], [4, 7], [1, 2]], sus4: [[3, 5], [4, 7]], sus2: [[1, 2], [4, 7]],
  maj9: [[2, 4], [4, 7], [6, 11], [1, 2]], '9': [[2, 4], [4, 7], [6, 10], [1, 2]], m9: [[2, 3], [4, 7], [6, 10], [1, 2]], mMaj7: [[2, 3], [4, 7], [6, 11]],
  '13': [[2, 4], [4, 7], [6, 10], [1, 2], [5, 9]], '7♭9': [[2, 4], [4, 7], [6, 10], [1, 1]], '7sus4': [[3, 5], [4, 7], [6, 10]],
  '+': [[2, 4], [4, 8]], '+7': [[2, 4], [4, 8], [6, 10]], '+maj7': [[2, 4], [4, 8], [6, 11]], '7♭5': [[2, 4], [4, 6], [6, 10]], '°': [[2, 3], [4, 6]], 'ø7': [[2, 3], [4, 6], [6, 10]] };
const clean = (root, sym) => !!TONES[sym] && !/[𝄪𝄫]/.test(root) && TONES[sym].every(([st, f]) => !/[𝄪𝄫]|♯♯|♭♭/.test(up(root, st, f)));
/** no row names a chord on a root players do not write, unless the key has that note (F♭7 in E♭ is wrong; C♭ in G♭ is
 *  its IV) or it is the key's letter for a flat degree, with no double sharp or flat in the chord's name (C♭ in D♭) */
export function oddSpellings(panels) {
  const bad = new Set();
  for (const p of panels) { const minor = p.key.endsWith('m'), tonic = minor ? p.key.slice(0, -1) : p.key, own = keyNotes(tonic, minor);
    for (const r of p.rows) { const c = rootOf(r.name); if (c && played(c[0]) !== c[0] && !own.includes(c[0]) && !(onFlatDegree(c[0], tonic, minor) && clean(c[0], c[1]))) bad.add(`${where(p)}: ${r.name}`); } }
  return [...bad];
}
/** the Beginner panels that use a listed term: { panels: n, hits: { word: count }, examples: { word: [lines] } } */
export function jargonIn(panels, words) {
  const hits = {}, examples = {}; let n = 0;
  for (const p of panels.filter(x => x.lv === 'beginner')) { const found = words.filter(w => new RegExp(`\\b${w}`, 'i').test(p.text)); if (found.length) n++;
    for (const w of found) { hits[w] = (hits[w] || 0) + 1; const line = p.text.split('\n').find(l => new RegExp(`\\b${w}`, 'i').test(l)) ?? ''; (examples[w] ??= new Set()).add(line.trim().slice(0, 110)); } }
  return { panels: n, hits, examples };
}
export { where as panelWhere };
