// One owner for each thing, and one way down (ARCH D8, F319): the map says what a chord is and which is at hand, the instrument how it is held and
// what then sounds, the Composer when. Held here on the code itself, so that a second owner cannot come in unseen.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SRC = `${process.cwd()}/src/`, here = (d: string) => readdirSync(SRC + d).filter(f => f.endsWith('.ts')), MODELS = here('models'), files = [...here('view'), ...MODELS];
const text = (f: string) => readFileSync(`${SRC}${MODELS.includes(f) ? 'models' : 'view'}/${f}`, 'utf8'), code = (f: string) => text(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const imports = (f: string) => [...code(f).matchAll(/^import (?!type)[^;]*? from '\.{1,2}\/(?:models\/|view\/)?([\w]+)';/gm)].map(m => m[1]), users = (word: RegExp) => files.filter(f => word.test(code(f))).sort();
/** all a module leans on, near and far */
const all = (f: string, seen = new Set<string>()): Set<string> => { for (const m of imports(f)) if (!seen.has(m) && files.includes(`${m}.ts`)) { seen.add(m); all(`${m}.ts`, seen); } return seen; };

describe('one owner for each thing (UXC-9)', () => {
  it('each layer leans only on those above it: names on no shape and no song, the instrument on no song', () => {
    for (const f of ['chordText.ts', 'chordRead.ts', 'naming.ts']) for (const below of ['instrument', 'neckDock', 'capo', 'song', 'composer']) expect([...all(f)], f).not.toContain(below);
    for (const f of ['instrument.ts', 'capo.ts', 'neckDock.ts', 'gripRead.ts']) for (const below of ['song', 'composer', 'timed']) expect([...all(f)], f).not.toContain(below);
    expect([...all('song.ts')]).not.toContain('composer');
  });
  it('a shape is given its chord by one reader, for the hand and for a file; its notes come from one place', () => {
    expect(users(/\bnameGrip\(/)).toEqual(['gripEdit.ts', 'gripRead.ts', 'sheet.ts']);
    expect(files.filter(f => /\[TUNING\[\w+\] \+ f\]/.test(code(f))).sort()).toEqual(['pitch.ts', 'voicings.ts']);
  });
  it('a chord’s own shape, where none is asked for, is the instrument’s to give', () => { expect(users(/(export )?function usualGrip\b|const usualGrip\b/)).toEqual(['instrument.ts']); expect(code('composer.ts')).not.toMatch(/usualGrip|voicings\(/); });
  it('the chord at hand is set in one place, whole', () => {
    const s = code('main.ts').replace(/^let .*$/gm, ''), from = s.indexOf('function hold('), rest = s.slice(0, from) + s.slice(s.indexOf('\n}', from));
    expect([...rest.matchAll(/(?<!let |[\w.])(selected|typed|selNote|bluesChord|bluesBarIdx)(?:: [^=;]+)? = /g)].map(m => rest.slice(m.index, m.index + 60))).toEqual([]);
  });
  it('the capo is put on in one place, and the song only keeps it', () => { expect(users(/\bsetCapo\b/)).toEqual(['capo.ts', 'composer.ts']); });
  it('the mark on the song’s chord is read off the chord at hand, not kept', () => { expect(code('composer.ts')).toMatch(/function markAt\(\)[^\n]*host\.shows\(c\)/); });
});

// ARCH D9 (F335): what is said of a chord has one owner. The facts are worked out on the sound and never ask for a letter; a move's name is made true or
// let go in one place; and no view reads a name or a sentence back to learn a fact.
describe('one owner for what is said of a chord (SAY-8)', () => {
  it('the facts lean on nothing that names, words or draws, and never on how the key is written', () => {
    expect(imports('facts.ts').sort()).toEqual(['note', 'numerals', 'scales']); expect(imports('moves.ts')).toEqual(['facts']);
    // (a note's letter is read only against the chord's own root)
    expect([...code('facts.ts').matchAll(/lettersUp\(([^)]*)\)/g)].map(m => m[1])).toEqual(['notes[0], n']); expect(code('facts.ts')).not.toMatch(/spellUp|pretty|keyNotes/);
  });
  it('the job, home, a dominant 7th, a diminished 7th and why an outside chord is there are each decided in one place', () => {
    for (const f of ['functionIn', 'functionAt', 'isHome', 'isTonic', 'isDim7', 'triadOf', 'sourcesOf', 'within', 'actsAsDominant', 'isSixFour']) expect(users(new RegExp(`(function|const) ${f}\\b`)).filter(x => x !== 'facts.ts'), f).toEqual([]);
    expect(files.filter(f => f !== 'facts.ts' && /includes\('3'\) && [\w.!]*includes\('♭7'\)|has\((\w+), '3'\) && has\(\1, '♭7'\)/.test(code(f)))).toEqual([]);
  });
  it('no view matches the words of a move’s name, or of a reading’s head, to learn what it is: it asks the register', () => {
    const bad = files.filter(f => f !== 'moves.ts').flatMap(f => [...code(f).matchAll(/\/(?:\\.|[^/\n])+\/[gimu]*\.test\((?:\w+[.!?]*)*\.?(?:term|head)\)|\b(?:term|head)\b\.(?:startsWith|includes|match)\(/g)].map(m => `${f}: ${m[0]}`));
    expect(bad).toEqual([]);
  });
  it('a row’s name goes through the one door', () => { expect(users(/\bdoor\(m,/)).toEqual(['chordRead.ts']); expect(code('chordRead.ts').match(/\bdoor\(m,/g)).toHaveLength(1); });
});

// ARCH D9 (F337): names, spelling, scales, numerals, chords, registers and shapes come from one set of models, which the views and the book ask. Held on
// the code: the models lean on the locked core and on each other and on nothing else, and nobody outside keeps a table or an arithmetic of their own.
describe('one set of models for everything that is said (SAY-10)', () => {
  const rel = (d: string) => here(d).map((f): [string, string] => [`${d}/${f}`, readFileSync(`${SRC}${d}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')]);
  const outside = [...rel('view'), ...rel('book'), ...rel('book/figures')], all = [...outside, ...rel('models')], who = (re: RegExp, l = all) => l.filter(([, s]) => re.test(s)).map(([f]) => f);
  it('the models lean on the core and on each other only, from the written note up, and on no page', () => {
    for (const [f, s] of rel('models')) { expect([...s.matchAll(/from '([^']+)'/g)].map(m => m[1]).filter(x => !/^\.\/\w+$|^\.\.\/core\/cd$/.test(x)), f).toEqual([]); expect(s, f).not.toMatch(/\bdocument\b|\bwindow\.|localStorage/); }
    const ORDER = ['note', 'scales', 'numerals', 'pitch', 'chordTypes', 'chordText', 'facts', 'moves', 'naming', 'grips', 'voicings', 'instrument', 'chordScale', 'blues', 'bluesContext', 'bluesMoves'];
    expect(MODELS.map(f => f.replace('.ts', '')).sort()).toEqual([...ORDER].sort());
    for (const f of ORDER) for (const on of imports(`${f}.ts`).filter(x => x !== 'cd' && x !== 'core')) expect(ORDER.indexOf(on), `${f} leans on ${on}`).toBeLessThan(ORDER.indexOf(f));
  });
  it('no table of the twelve notes, no scale, no list of numerals and no tuning is kept anywhere else, the book included', () => {
    expect(who(/CDEFGAB|'C', ?'D', ?'E', ?'F'/)).toEqual(['models/note.ts']);
    expect(who(/'C', ?'(C♯|D♭)', ?'D'|'A', ?'(A♯|B♭)', ?'B'/)).toEqual(['models/note.ts', 'models/scales.ts'].filter(f => who(/'C', ?'(C♯|D♭)'/).includes(f)));
    expect(who(/\[0, ?2, ?4, ?5, ?7, ?9, ?11\]/)).toEqual(['models/note.ts']);
    expect(who(/\[0, ?2, ?3, ?5, ?7, ?8, ?1[01]\]/)).toEqual(['models/scales.ts']);
    expect(who(/'I', ?'(♭II', ?')?II', ?'(♭III', ?')?III'/)).toEqual(['models/numerals.ts']);
    // (the blues' scale, its pentatonics and its form: F339)
    expect(who(/\[0, ?3, ?5, ?(6, ?)?7, ?10\]|\[0, ?2, ?4, ?7, ?9\]/)).toEqual(['models/scales.ts']); expect(who(/0, 0, 0, 0, 1, 1, 0, 0/)).toEqual(['models/blues.ts']);
    expect(who(/'1', ?'♭3', ?'4', ?('♭5', ?)?'5', ?'♭7'/)).toEqual(['models/blues.ts']);
    expect(who(/40, ?45, ?50|'E', ?'A', ?'D', ?'G'/)).toEqual(['models/pitch.ts']);
    expect(who(/\b440 \* 2|\/ 440\)|\b261\.6|A4 = 440/)).toEqual(['models/pitch.ts']);
  });
  it('no one outside reads a letter, a sharp or an octave by hand', () => {
    expect(who(/\|♯♯\|♭♭|♯♯\|♭♭\||E♯\|B♯|\[EB\]♯/, outside)).toEqual([]);
    expect(who(/\/ ?12\) ?- ?1\b/)).toEqual(['models/pitch.ts']);
    for (const f of ['pcOf', 'spellUp', 'plainName', 'pretty', 'midiHz', 'pitchName', 'tonicName', 'keyNotes', 'scaleOf', 'numeralOf', 'calledIn', 'nameIn', 'noteIn', 'degreeOver', 'bluesRoot', 'harmonicOf', 'markOf', 'noteInBlues', 'chordInBlues', 'bluesMoves']) expect(who(new RegExp(`(?:function|const) ${f}\\b|, ${f} = (?!\\[)`), outside).filter(x => !(f === 'scaleOf' && x.startsWith('book/'))), f).toEqual([]);
  });
});
