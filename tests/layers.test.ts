// One owner for each thing, and one way down (ARCH D8, F319): the map says what a chord is and which is at hand, the instrument how it is held and
// what then sounds, the Composer when. Held here on the code itself, so that a second owner cannot come in unseen.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = `${process.cwd()}/src/view/`, files = readdirSync(DIR).filter(f => f.endsWith('.ts')), text = (f: string) => readFileSync(DIR + f, 'utf8'), code = (f: string) => text(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const imports = (f: string) => [...code(f).matchAll(/^import (?!type)[^;]*? from '\.\/([\w]+)';/gm)].map(m => m[1]), users = (word: RegExp) => files.filter(f => word.test(code(f))).sort();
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
    expect(files.filter(f => /\[TUNING\[\w+\] \+ f\]/.test(code(f))).sort()).toEqual(['instrument.ts', 'voicings.ts']);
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
    expect(imports('facts.ts').sort()).toEqual(['modes', 'theory']); expect(imports('moves.ts')).toEqual(['facts']);
    // (a note's letter is read only against the chord's own root)
    expect([...code('facts.ts').matchAll(/letter\((?!n\)|notes\[0\]\))[^)]*\)/g)].map(m => m[0]).filter(x => !/^letter\(n/.test(x))).toEqual([]); expect(code('facts.ts')).not.toMatch(/key\.tonic\[|spellUp|pretty/);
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
