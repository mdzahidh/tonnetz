// What is written by hand asks the models too (SAY-11, F342): the book and the articles spell every chord and scale as the models do, letter for letter; and no sentence
// of theirs is new or changed without its basis on record (audits/statements.json), so that none goes out that nobody derived.
//   A new sentence: ask the models (bash bin/ask G7 C in Am), derive it or open its source, then
//   (and when the models change what they answer, every recorded sentence that names what changed is read again: the same line records that)
//   STATED="F350: worked out with bin/ask" npx vitest run tests/statements.test.ts
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chordOf } from '../src/models/chordText';
import { claims } from './claims';
import { answers } from './modelAnswers';
import { keyNotes, type Key, type ModeName } from '../src/models/scales';

const LEDGER = 'audits/statements.json', ANSWERS = 'snapshots/models.txt', files = ['src/book', 'src/kb'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.md')).map(f => `${d}/${f}`));
const plain = (t: string) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\[[^\]|]*\|?([^\]]*)\]\]/g, '$1').replace(/\*\*?|`/g, '');
/** its sentences, as they stand: a line of a table, a caption and a heading are each one; the frame (ids, order, links) is none */
const sentences = (f: string) => readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').split('\n').filter(l => !/^(---|id:|order:|needs:|next:|absorbs:|terms:|see:|group:|part:|::\w+|:::$|\|[-| :]+\|$)/.test(l))
  .flatMap(l => (l.startsWith('|') ? [l] : l.split(/(?<=[.?!:])\s+/))).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => /[A-Za-z]/.test(s));
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 8);

const N = '[A-G](?:𝄪|𝄫|♯♯|♭♭|♯|♭)?', S = '(?:maj7|m7♭5|mMaj7|maj9|m7|m6|m9|7♭9|7♯5|7sus4|sus4|sus2|add9|ø7|°7|°|m|7|6|9|\\+)?', LIST = `${N}(?:(?:, and |, | and | · |–| )${N})`, notes = (x: string) => x.match(new RegExp(N, 'gu'))!;
const DOUBLE = (n: string) => n.replace('♯♯', '𝄪').replace('♭♭', '𝄫');
/** the chords and scales a text spells out, against the models: how many, and those written in other letters */
export function spelled(text: string) {
  const wrong: string[] = []; let read = 0;
  const same = (a: string[], b: string[], at: string) => { read++; if ([...a].sort().join() !== b.map(DOUBLE).sort().join()) wrong.push(`${at} (the models: ${a.join(' ')})`); };
  for (const m of text.matchAll(new RegExp(`(?<![A-Za-z♯♭/–→] ?|[A-G][♯♭]?,? (?:and )?)(${N}${S})( major| minor)?(?: is| has| holds|:| =| \\(| \\|(?: [A-G](?: [A-G])+ \\|)?) ?(?:the notes |spelled )?(${LIST}{2,5})(?![A-Za-z♯♭0-9°/–]| →|, ${N}’s| and [A-G])`, 'gu'))) {
    const c = chordOf(m[1] + (m[2] === ' minor' ? 'm' : '')), ns = notes(m[3]); if (c && ns.length === c.notes.length && !/\|.*,/.test(m[0]) /* (a table's list with commas is of notes that fit) */) same(c.notes, ns, m[0]); }
  for (const m of text.matchAll(new RegExp(`(?<![A-Za-z♯♭])(${N}) (major|minor|Dorian|Phrygian|Lydian|Mixolydian)(?: scale)?(?: is| has|:| =| \\()? ?(${LIST}{6,7})(?![A-Za-z♯♭])`, 'gu'))) {
    const mode = m[2].toLowerCase(), key: Key = { tonic: m[1], kind: /minor|dorian|phrygian/.test(mode) ? 'm' : '', ...(/major|minor/.test(mode) ? {} : { mode: mode as ModeName }) }; same(keyNotes(key), [...new Set(notes(m[3]))], m[0]); }
  return { read, wrong };
}

describe('what is written by hand asks the models (SAY-11)', () => {
  it('every chord and scale the book and the articles spell out has the models’ own letters', () => {
    expect(spelled('A♭m is A♭ B E♭. D major is D F♯ A.').wrong).toHaveLength(1);
    let n = 0; const wrong = files.flatMap(f => { const r = spelled(plain(readFileSync(f, 'utf8'))); n += r.read; return r.wrong.map(w => `${f}: ${w}`); });
    expect(wrong).toEqual([]); expect(n).toBeGreaterThan(50);
  });
  it('no sentence of theirs is new or changed without its basis on record', () => {
    const old: Record<string, string> = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : {}, known = new Set(Object.values(old).flatMap(x => x.split(' ')));
    const now = files.flatMap(f => sentences(f).map(s => ({ f, s, h: hash(s) }))), fresh = now.filter(x => !known.has(x.h)), why = process.env.STATED?.trim();
    if (why) {
      expect(fresh.flatMap(x => [...claims(plain(x.s)).wrong, ...spelled(plain(x.s)).wrong]), 'not recorded: the models say otherwise').toEqual([]);
      const here = new Set(now.map(x => x.h)), kept = Object.entries(old).map(([b, x]) => [b, x.split(' ').filter(h => here.has(h))] as [string, string[]]), add = [...new Set(fresh.map(x => x.h))], at = kept.find(([b]) => b === why);
      if (at) at[1].push(...add); else kept.push([why, add]);
      writeFileSync(LEDGER, JSON.stringify(Object.fromEntries(kept.filter(([, x]) => x.length).map(([b, x]) => [b, x.sort().join(' ')])), null, 1) + '\n'); return;
    }
    expect(fresh.map(x => { const c = claims(x.s), p = spelled(plain(x.s)), bad = [...c.wrong, ...p.wrong]; return `${x.f}: ${x.s} [${bad.length ? `WRONG: ${bad.join('; ')}` : c.read + p.read ? `${c.read + p.read} claims worked out and right; derive the rest` : 'nothing here a check can read: derive it, or open its source'}]`; }), 'ask the models (bash bin/ask …) or open the source, then record the basis: see the head of this file').toEqual([]);
  });
  it('when the models answer otherwise, what was written from the old answer is read again', () => {
    const now = answers(), had = existsSync(ANSWERS) ? readFileSync(ANSWERS, 'utf8').trim().split('\n') : [], of = (l: string) => l.slice(0, l.indexOf(' = '));
    if (process.env.STATED?.trim()) { writeFileSync(ANSWERS, now.join('\n') + '\n'); return; }
    const old = new Map(had.map(l => [of(l), l])), changed = [...now.filter(l => old.get(of(l)) !== l).map(of), ...had.filter(l => !now.some(x => of(x) === of(l))).map(of)];
    const names = new Set(changed), says = changed.length ? files.flatMap(f => sentences(f).filter(x => (x.match(/[A-G][♯♭]?(?:maj|m|ø|°|sus|add|[679]|1[13]|\+|[♯♭])*[\d♯♭/A-G]*(?: major| minor)?/gu) ?? []).some(w => names.has(w))).map(x => `read again: ${f}: ${x}`)) : [];
    expect([...changed.map(c => `the models now answer otherwise about ${c}`), ...says], 'read each sentence again against the new answer, put right what is no longer so, then record it: see the head of this file').toEqual([]);
  });
});
