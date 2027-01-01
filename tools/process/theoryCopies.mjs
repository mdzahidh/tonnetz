// Theory kept outside the models (SAY-12): reads the code itself, not its text, and lists every place in the app, src/core and src/models apart, that holds
// a table, a list or a pattern of notes, degrees, numerals, chord symbols or half steps. Such a place is a copy: when a model changes it goes on saying the
// old thing. tests/theoryCopies.test.ts and bin/audit fail on any that audits/theory-in-code.json does not name with its reason.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync } from 'vite';
import { ROOT } from './lib.mjs';

const ACC = '(?:♯♯|♭♭|𝄪|𝄫|♯|♭|#)';
const SYM = 'maj7|maj9|maj13|m7♭5|mMaj7|m11|m13|m7|m6|m9|7♭9|7♯9|7♯11|7♯5|7♭5|7♭13|7sus4|9sus4|sus4|sus2|sus|add9|madd9|6/9|ø7|ø|°7|°|13|11|7|6|9|m|\\+7|\\+|dim7|dim|aug';
const KINDS = [
  ['note', new RegExp(`^[A-G]${ACC}?$`, 'u')],
  ['numeral', /^[♭♯]*(?:VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(?:ø7|°7|°|maj7|7|\+)?$/u],
  ['degree', /^[♭♯𝄫]?(?:[1-7]|9|11|13)$/u],
  ['chord type', new RegExp(`^(?:${SYM})$`, 'u')],
  ['mode', /^(?:Ionian|Dorian|Phrygian|Lydian|Mixolydian|Aeolian|Locrian)$/iu],
  ['chord', new RegExp(`^[A-G]${ACC}?(?:${SYM})$`, 'u')],
];
export const kindOf = s => KINDS.find(([, re]) => re.test(s))?.[0] ?? null;

const walk = d => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(ts|js|mjs)$/.test(e.name) ? [`${d}/${e.name}`] : []);
const str = n => n?.type === 'Literal' && typeof n.value === 'string' ? n.value : n?.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null;
const bare = n => { while (n && /^TS(As|Satisfies|NonNull)/.test(n.type)) n = n.expression; return n; };

// (a plain major chord has no symbol: '' beside other types is one of them)
const PLAIN = 'plain', kindIn = s => s === '' ? PLAIN : kindOf(s);

/** the places in one file's code: what each is, and how it is written */
export function copiesIn(code, file = 'x.ts') {
  const out = [], most = (ks, n) => ks.filter(Boolean).length >= Math.max(3, n * 0.75) ? ks.find(k => k && k !== PLAIN) ?? null : null;
  const go = (n, inside) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => go(x, inside)); return; }
    if (typeof n.type !== 'string') return;
    let found = null;
    if (n.type === 'ArrayExpression') {
      const xs = n.elements.map(bare), k = most(xs.map(x => { const s = str(x); return s === null ? null : kindIn(s); }), xs.length);
      const nums = xs.map(x => x?.type === 'Literal' && typeof x.value === 'number' ? x.value : null);
      // rows, each begun by a name (Dorian, …) or by a letter step and its half steps ([2, 4, …], [4, 7, …]: a 3rd, a 5th)
      const rows = xs.filter(x => x?.type === 'ArrayExpression' && x.elements.length >= 2).map(x => x.elements.map(bare)), head = rows.length >= 2 && rows.length === xs.length ? rows : [];
      const named = most(head.map(x => { const t = str(x[0]); return t === null ? null : kindIn(t); }), head.length), num = x => x?.type === 'Literal' && typeof x.value === 'number' ? x.value : NaN;
      const steps = head.length && head.every(x => num(x[0]) >= 0 && num(x[0]) < 7 && Math.abs([0, 2, 4, 5, 7, 9, 11][num(x[0])] - num(x[1])) <= 1) && head.some(x => num(x[1]) > num(x[0]) + 1);
      if (k) found = `a list of ${k}s`;
      else if (named) found = `rows by ${named}`;
      else if (steps) found = 'rows of steps';
      // half steps: rising from 0, and not an evenly counted list (0 1 2 3)
      else if (nums.length >= 3 && nums[0] === 0 && nums.every((x, i) => x !== null && x <= 24 && (!i || x > nums[i - 1])) && !nums.every((x, i) => x === i * nums[1])) found = 'a list of half steps';
    } else if (n.type === 'ObjectExpression') {
      const keys = n.properties.map(p => p.type === 'Property' && !p.computed ? (p.key.type === 'Identifier' ? p.key.name : String(p.key.value)) : '?');
      const k = most(keys.map(kindIn), keys.length); if (k) found = `a table by ${k}`;
    } else if (n.type === 'Literal' && n.regex) {
      const alts = n.regex.pattern.replace(/\\(.)/g, '$1').split(/[|()^$?:]+/).filter(Boolean);
      if (alts.filter(a => kindOf(a)).length >= 2) found = 'a pattern of names';
    } else {
      const s = str(n), w = s?.trim().split(/[\s,|–]+/) ?? [];
      if (w.length >= 4 && w.every(kindOf)) found = `a string of ${kindOf(w[0])}s`;
    }
    if (found && !inside) out.push({ what: found, text: code.slice(n.start, n.end).replace(/\s+/g, ' ') });
    for (const [key, v] of Object.entries(n)) if (key !== 'typeAnnotation' && key !== 'typeArguments') go(v, inside || found);
  };
  go(parseSync(file, code).program.body, null);
  return out;
}

/** every place in the app, outside the core and the models */
export const copies = () => walk('src').filter(f => !/^src\/(core|models)\//.test(f)).flatMap(f => copiesIn(readFileSync(join(ROOT, f), 'utf8'), f).map(x => ({ file: f, ...x })));

/** the ones on record (audits/theory-in-code.json: what each place is for, and the chord it must be where it has to be written out), by the longest match */
export const LEDGER = 'audits/theory-in-code.json';
export function audited(list = copies(), ledger = JSON.parse(readFileSync(join(ROOT, LEDGER), 'utf8'))) {
  const used = new Set(), held = list.map(c => {
    const e = ledger.filter(x => x.file === c.file && c.text.startsWith(x.starts ?? '')).sort((a, b) => (b.starts ?? '').length - (a.starts ?? '').length)[0];
    if (e) used.add(e); return { ...c, entry: e };
  });
  // (one reason for a whole file hides what is added to it: the list of a key's own chords stood under “the order pivots are tried in” until F344. Only a library may say so)
  const loose = ledger.filter(e => !e.library && (e.starts ?? '').length < 3 && held.filter(c => c.entry === e).length > 1);
  return { held, loose, fresh: held.filter(c => !c.entry), stale: ledger.filter(e => !used.has(e)) };
}
