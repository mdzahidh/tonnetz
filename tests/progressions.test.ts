// @vitest-environment happy-dom
// The library of progressions and cadences (COMP-1), the sound of one (COMP-2), and the chord's lists read as one
// relation from both ends (THEORY-11 to THEORY-14, PANEL-5).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mod } from '../src/core/cd';
import { nearbyJob, renderChordPanel } from '../src/view/chordPanel';
import { LEVELS, family, keyChords, keySpelling, libraryLinks, readIn, type Level } from '../src/view/chordRead';
import { chordOf } from '../src/models/chordText';
import { tonicName, type Key } from '../src/models/scales';
import { voicing } from '../src/view/play';
import { CADENCES, PROGRESSIONS, chordAt, chordsOf, modeOf, progressionsOf, titleOf, upTo } from '../src/view/progressions';
import { progressionOf, SONGS, songSet, songsSaid, songsWith } from '../src/view/songs';
import { renderKeyPanel } from '../src/view/keyPanel';
import { pcOf } from '../src/models/note';
import { inKey, voiceMoves } from '../src/view/transitions';

const KEYS: Key[] = [...Array(12).keys()].flatMap(r => (['', 'm'] as const).map(kind => ({ tonic: tonicName(r, kind), kind })));
const READ = new Map<string, ReturnType<typeof readIn>>();
const read = (name: string, key: Key, lv: Level) => { const k = `${name}|${key.tonic}${key.kind}|${lv}`; let r = READ.get(k); if (!r) READ.set(k, r = readIn(keySpelling(chordOf(name)!, key, lv) ?? chordOf(name)!, { key } as Parameters<typeof readIn>[1], lv)); return r; };
/** a chord by its frets: a °7 is one chord from any of its notes, so it is matched by them */
const pid = (o: { name: string; root: string }) => { const q = o.name.slice(o.root.length).replace(/^m7♭5$/, 'ø7'); return q === '°7' ? `${pcOf(o.root) % 3}°7` : `${pcOf(o.root)}|${q}`; };
const fam = (o: { name: string; root: string; notes: string[] }, key: Key) => { const q = o.name.slice(o.root.length); return q === '°7' ? pid(o) : family(o, key); };
const SCALE: Record<string, number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10] };

describe('the library (COMP-1)', () => {
  it('each progression is there once in its mode, and every chord of every entry is a chord with a name, in 12 keys, with no double sharp or flat', () => {
    const ids = PROGRESSIONS.map(x => `${x.mode} ${titleOf(x)}`);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of [...PROGRESSIONS, ...CADENCES]) for (let r = 0; r < 12; r++) for (const c of chordsOf(x, tonicName(r, x.mode === 'major' ? '' : 'm'))) {
      expect(c.notes.length, `${titleOf(x)}: ${c.name}`).toBeGreaterThanOrEqual(3);
      expect(c.name, titleOf(x)).not.toMatch(/𝄪|𝄫|♯♯|♭♭/);
    }
  });
  it('a mode’s progressions use its own notes only, and each list holds the note that makes the mode', () => {
    const OWN: Record<string, number> = { dorian: 9, phrygian: 1, lydian: 6, mixolydian: 10 };
    for (const x of [...PROGRESSIONS, ...CADENCES]) if (OWN[x.mode] !== undefined) {
      const ns = chordsOf(x, 'C').flatMap(c => c.notes.map(pcOf));
      expect(ns.filter(n => !SCALE[x.mode].includes(n)), titleOf(x)).toEqual([]);
      expect(ns, titleOf(x)).toContain(OWN[x.mode]);
    }
  });
  it('a Beginner’s are of the key’s own chords, and no text counts, ranks or names a song', () => {
    for (const x of [...PROGRESSIONS, ...CADENCES]) {
      if (x.level === 'beginner') expect(chordsOf(x, 'C').flatMap(c => c.notes.map(pcOf)).filter(n => !SCALE[x.mode].includes(n)), titleOf(x)).toEqual([]);
      expect(x.about, titleOf(x)).not.toMatch(/most (common|popular|used)|\d+ ?%|hundreds|thousands|number one/i);
    }
  });
  it('spelled on its degree: iiø7–V7–i in C minor is Dø7 G7 Cm, the Andalusian cadence in A minor Am G F E', () => {
    expect(['iiø7', 'V7', 'i'].map(n => chordAt('C', n).name)).toEqual(['Dø7', 'G7', 'Cm']);
    expect(['i', '♭VII', '♭VI', 'V'].map(n => chordAt('A', n).name)).toEqual(['Am', 'G', 'F', 'E']);
  });
});

describe('one fact, both ways (THEORY-11, THEORY-12)', () => {
  it('a move under "Where it goes" of one chord is under "What leads here" of the other with one name, for every chord of the key and the library, in 24 keys', () => {
    const bad: string[] = [];
    for (const key of KEYS) for (const lv of LEVELS) {
      const pool = new Map<string, string>();
      for (const x of progressionsOf(modeOf(key), lv)) for (const c of chordsOf(x, key.tonic)) pool.set(pid(c), c.name);
      for (const n of pool.values()) {
        const me = chordOf(n)!, r = read(n, key, lv);
        for (const m of r.goes) { if (!pool.has(pid(m.other))) continue;
          const l = read(pool.get(pid(m.other))!, key, lv).leads, back = l.find(x => pid(x.other) === pid(me));
          if (back ? back.term !== m.term : !l.some(x => fam(x.other, key) === fam(me, key))) bad.push(`${key.tonic}${key.kind} ${lv}: ${n} → ${m.other.name} (${m.term}) from the other end: ${back?.term ?? 'missing'}`); }
        for (const m of r.leads) { if (!pool.has(pid(m.other))) continue;
          const g = read(pool.get(pid(m.other))!, key, lv).goes;
          if (!g.some(x => pid(x.other) === pid(me)) && !g.some(x => fam(x.other, key) === fam(me, key))) bad.push(`${key.tonic}${key.kind} ${lv}: ${m.other.name} → ${n} (${m.term}) is not where ${m.other.name} goes`); }
      }
    }
    expect(bad.slice(0, 20), String(bad.length)).toEqual([]);
  }, 180_000);
  it('every link of every progression is a row at both ends', () => {
    const bad: string[] = [];
    for (const key of KEYS) for (const lv of LEVELS) for (const id of libraryLinks(key, lv).keys()) {
      const [a, b] = id.split('>').map(x => { const [pc, q] = x.split('|'); return chordOf(tonicName(+pc, '') + q)!; });
      const has = (l: { other: { name: string; root: string; notes: string[] } }[], c: typeof a) => l.some(m => fam(m.other, key) === fam(c, key));
      if (!has(read(a.name, key, lv).goes, b)) bad.push(`${key.tonic}${key.kind} ${lv}: ${a.name} → ${b.name} (goes)`);
      if (!has(read(b.name, key, lv).leads, a)) bad.push(`${key.tonic}${key.kind} ${lv}: ${a.name} → ${b.name} (leads)`);
    }
    expect(bad.slice(0, 20), String(bad.length)).toEqual([]);
  }, 180_000);
  it('the changes players make (tests/stock-moves.txt, kept apart from the library) are listed both ways, in all 12 keys', () => {
    const rows = readFileSync('tests/stock-moves.txt', 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|').map(x => x.trim())), bad: string[] = [];
    expect(rows.length).toBeGreaterThan(80);
    for (const [k, change, where, lv0] of rows) for (let s = 0; s < 12; s++) {
      const kind = k === 'Am' ? 'm' as const : '' as const, home = kind ? 9 : 0, key: Key = { tonic: tonicName(mod(home + s, 12), kind), kind };
      const [a, b] = change.split(' → ').map(n => { const c = chordOf(n)!; return chordOf(tonicName(mod(pcOf(c.root) + s, 12), '') + c.name.slice(c.root.length))!; });
      for (const lv of LEVELS.slice(LEVELS.indexOf(lv0 as Level))) {
        if (!read(a.name, key, lv).goes.some(m => fam(m.other, key) === fam(b, key))) bad.push(`${change} (${where}) in ${key.tonic}${key.kind}, ${lv}: not where it goes`);
        if (!read(b.name, key, lv).leads.some(m => fam(m.other, key) === fam(a, key))) bad.push(`${change} (${where}) in ${key.tonic}${key.kind}, ${lv}: not what leads there`);
      }
    }
    expect(bad.filter(x => / in (C|Am),/.test(x)).slice(0, 40), String(bad.length)).toEqual([]);
    expect(bad.slice(0, 10)).toEqual([]);
  }, 180_000);
  it('in the key first, outside it after: the order of ARCH D5, rule 7', () => {
    for (const key of KEYS) for (const lv of LEVELS) for (const n of key.kind ? ['i', 'iv', 'V', '♭VI', '♭III', '♭VII'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi']) {
      const c = chordAt(key.tonic, n), sc = SCALE[key.kind ? 'minor' : 'major'].map(x => mod(pcOf(key.tonic) + x, 12));
      const inside = read(c.name, key, lv).leads.map(m => m.other.notes.every(x => sc.includes(pcOf(x))));
      expect(inside.lastIndexOf(true) < inside.length && inside.slice(inside.indexOf(false) < 0 ? inside.length : inside.indexOf(false)).every(x => !x), `${c.name} in ${key.tonic}${key.kind} ${lv}`).toBe(true);
    }
  });
});

describe('the lists in a musician’s order (F120)', () => {
  const C: Key = { tonic: 'C', kind: '' }, Am: Key = { tonic: 'A', kind: 'm' }, first = (n: string, key: Key, lv: Level, dir: 'goes' | 'leads', k = 3) => read(n, key, lv)[dir].slice(0, k).map(m => m.other.name);
  it('a move with a name of its own comes before one known only from a progression, in every key', () => {
    for (const key of KEYS) for (const lv of LEVELS) for (const n of key.kind ? ['i', 'iv', 'V', '♭VI', '♭III', '♭VII'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi']) for (const dir of ['goes', 'leads'] as const) {
      const c = chordAt(key.tonic, n), l = read(c.name, key, lv)[dir].filter(m => inKey(key, m.other.notes) && !/[°+]$/.test(m.other.name)).map(m => /^in /.test(m.term));
      expect(l.includes(true) ? l.slice(l.indexOf(true)).every(Boolean) : true, `${c.name} ${dir} in ${key.tonic}${key.kind} ${lv}`).toBe(true); }
  });
  it('the way to the dominant shows among the first', () => {
    for (const lv of LEVELS) { expect(first('Dm', C, lv, 'goes')).toContain('G'); expect(first('Am', C, lv, 'goes', 4)).toContain('G');
      expect(first('Dm', Am, lv, 'goes')[0]).toBe('E'); expect(first('Am', Am, lv, 'goes', 6)).toContain('E'); }
    expect(first('E7', Am, 'intermediate', 'leads', 5)).toContain('Am');
  });
  it('every Beginner row that is known by its use says where; none of them surprises from outside, none is augmented', () => {
    for (const key of KEYS) for (const y of keyChords(key)) { const r = read(y.root + y.q, key, 'beginner');
      for (const m of [...r.goes, ...r.leads]) if (/^in /.test(m.term)) expect(m.used?.length, `${y.root}${y.q}: ${m.other.name}`).toBeGreaterThan(0);
      for (const m of r.leads) { expect(m.other.name).not.toMatch(/\+$/); if (/^Deceptive resolution/.test(m.term)) expect(inKey(key, m.other.notes, true), `${m.other.name} → ${y.root}${y.q}`).toBe(true); } }
  });
  it('the first four progressions in major are four ideas: three chords, the loop, the 50s, ii–V–I; the blues is fifth', () => {
    expect(progressionsOf('major', 'beginner').slice(0, 4).map(titleOf)).toEqual(['I–IV–V7–I', 'I–V–vi–IV', 'I–vi–IV–V', 'ii–V–I']);
    expect(titleOf(progressionsOf('major', 'intermediate')[4])).toBe('I7–IV7–I7–V7–IV7–I7');
  });
});

describe('the Key tab’s songs (F142)', () => {
  it('each song’s progression is a row of the library, each song is there once, with who plays it, the part and its key', () => {
    const titled = SONGS.filter(x => x.title); expect(new Set(titled.map(x => x.title)).size).toBe(titled.length);
    for (const x of SONGS) expect(PROGRESSIONS.filter(p => p.mode === x.mode && p.nums === x.nums).length, `${x.title}: ${x.nums}`).toBe(1);
    for (const x of titled) { expect(x.by, x.title).toBeTruthy(); expect(x.part, x.title).toMatch(/^[A-Z][^.]*$/); expect(x.tonic, x.title).toMatch(/^[A-G][♭♯]?$/); }
  });
  it('in the song’s own key its chords are the ones its sources give', () => {
    const own: Record<string, string> = { 'Sweet Child o’ Mine': 'D C G D', 'You Shook Me All Night Long': 'G C G D', 'Crazy Little Thing Called Love': 'D B♭ C D', 'Crazy Train': 'A E D A', Black: 'E A', Creep: 'G B C Cm', 'Hey Joe': 'C G D A E',
      'With or Without You': 'D A Bm G', 'Every Breath You Take': 'A F♯m D E', 'Purple Rain': 'B♭ Gm F E♭', 'Key to the Highway': 'A E D A E A E', 'Breezin’': 'Dmaj7 Bm7 Em7 A7', 'Always with Me, Always with You': 'B E F♯', 'The Spirit Carries On': 'D G D Bm E A',
      'Stairway to Heaven': 'Am G F', 'I Love Rock ’n’ Roll': 'E A B', 'Ain’t Talkin’ ’bout Love': 'Am F G Am', 'Crazy on You': 'Am F Am G F', 'Sultans of Swing': 'Dm C B♭ A', 'Nothing Else Matters': 'Em D C', Paranoid: 'Em D G D', 'Hallowed Be Thy Name': 'Em C D Em', 'Cemetery Gates': 'F♯m A E D', 'A Tout le Monde': 'F♯m E Bsus4 G A', 'Johnny B. Goode': 'B♭7 E♭7 B♭7 F7 B♭7', 'Smells Like Teen Spirit': 'Fm B♭m A♭ D♭', 'Comfortably Numb': 'Bm A G Em Bm',
      'Oye Como Va': 'Am7 D7', 'The Thrill Is Gone': 'Bm7 Em7 Bm7 Gmaj7 F♯7 Bm7', 'Still Got the Blues': 'Dm7 G7 Cmaj7 Fmaj7 Bø7 E7 Am', 'Slow Dancing in a Burning Room': 'C♯m A E', 'Minor Swing': 'Am Dm E7 Am', 'Blue Bossa': 'Dø7 G7 Cm' };
    for (const [t, chords] of Object.entries(own)) { const x = SONGS.find(y => y.title === t)!; expect(chordsOf(progressionOf(x), x.tonic!).map(c => c.name).join(' '), t).toBe(chords); }
  });
  it('a song is named under a move only where its charts have the two chords side by side: no “As in You Shook Me” for IV → V, and none with a passing bass or a suspension between (V2T51)', () => {
    const all = new Set<string>(); for (const mode of ['major', 'minor'] as const) for (const x of SONGS.filter(y => y.mode === mode && y.title)) { const key = { tonic: 'C', kind: mode === 'minor' ? 'm' : '' } as Key, cs = chordsOf(x, 'C'); cs.forEach((c, i) => { if (cs[i + 1]) for (const y of songsWith(c, cs[i + 1], key, 'advanced')) all.add(y.title!); }); }
    expect(all.size).toBeGreaterThan(15); for (const t of ['The Spirit Carries On', 'Comfortably Numb', 'A Tout le Monde', 'Still Got the Blues', 'Paranoid', 'Always with Me, Always with You', 'Breezin’']) expect(all.has(t), t).toBe(false);
    const C = { tonic: 'C', kind: '' } as Key; expect(songsWith(chordsOf({ nums: 'IV' }, 'C')[0], chordsOf({ nums: 'V' }, 'C')[0], C, 'advanced').map(x => x.title)).not.toContain('You Shook Me All Night Long');
  });
  it('by genre at every level, more with each level and never fewer, a genre a few songs at most', () => {
    for (const mode of ['major', 'minor'] as const) { const n = LEVELS.map(lv => songSet(mode, lv).reduce((a, g) => a + g.songs.length, 0));
      expect(n[0]).toBeGreaterThanOrEqual(7); expect(n[1]).toBeGreaterThan(n[0]); expect(n[2]).toBeGreaterThanOrEqual(n[1]);
      for (const g of songSet(mode, 'advanced')) expect(g.songs.length, g.genre).toBeLessThanOrEqual(5); }
  });
  it('each says its original key: a button that makes it home, and in that key the words alone (F265)', () => {
    const went: string[] = [], draw = (key: Key) => { const b = document.createElement('div'); renderKeyPanel(b, key, 'x', 'intermediate', { home: (k: Key) => went.push(k.tonic + k.kind) } as unknown as Parameters<typeof renderKeyPanel>[4]); return (t: string) => [...b.querySelectorAll('.prow')].find(r => r.querySelector('.phd b')!.textContent === t)!.querySelector('.skey')!; };
    const c = draw({ tonic: 'C', kind: '' }), u2 = c('With or Without You'); expect(u2.textContent).toBe('Original key: D major'); u2.querySelector('button')!.click(); expect(went).toEqual(['D']);
    expect(c('Hey Joe').textContent).toBe('Original key: E major'); expect(c('Sweet Child o’ Mine').textContent).toBe('Original key: D majorOn the record it sounds a half step lower.'); expect(c('Johnny B. Goode').textContent).toBe('Original key: B♭');
    const d = draw({ tonic: 'D', kind: '' })('With or Without You'); expect(d.textContent).toBe('In its original key'); expect(d.querySelector('button')).toBeNull();
    const am = draw({ tonic: 'E', kind: 'm' }); expect(am('Autumn Leaves').textContent).toBe('Usual key: G minor'); expect(am('Oye Como Va').textContent).toBe('Original key: A minor (Dorian)');
  });
  it('in the panel one genre is open, and stays the one the user opened; a mode shows its own few progressions', () => {
    const draw = (key: Key) => { const b = document.createElement('div'); renderKeyPanel(b, key, 'x', 'intermediate', { home() {} } as unknown as Parameters<typeof renderKeyPanel>[4]); return b; }, open = (b: HTMLElement) => [...b.querySelectorAll<HTMLDetailsElement>('details.genre')].filter(d => d.open).map(d => d.querySelector('b')!.textContent);
    const b = draw({ tonic: 'C', kind: '' }); expect(open(b)).toEqual(['Classic and hard rock']);
    const jazz = [...b.querySelectorAll<HTMLDetailsElement>('details.genre')].find(d => /^Jazz/.test(d.textContent!))!; jazz.open = true; jazz.dispatchEvent(new Event('toggle')); expect(open(b)).toEqual(['Jazz']); expect(open(draw({ tonic: 'A', kind: 'm' }))).toEqual(['Jazz']);
    for (const m of ['dorian', 'phrygian', 'lydian', 'mixolydian'] as const) { const d = draw({ tonic: 'D', kind: m === 'dorian' || m === 'phrygian' ? 'm' : '', mode: m } as Key); expect(d.querySelectorAll('details.genre').length).toBe(0); expect(d.querySelectorAll('.prow').length).toBeGreaterThan(1); }
  });
});

describe('the chord’s view in two halves (PANEL-5)', () => {
  const box = () => document.createElement('aside'), ev = { preview() {}, close() {} };
  const own = (n: string, key: Key, lv: Level) => { const b = box(); renderChordPanel(b, chordOf(n)!, { key, keyName: 'x', homeName: 'x', triad: null, row: null }, lv, ev);
    const kids = [...b.children], at = kids.findIndex(x => x.classList.contains('phalf') && /on its own, in any key/.test(x.textContent!));
    expect(at, n).toBeGreaterThan(0);
    return kids.slice(at).map(x => x.textContent).join('\n'); };
  it('the second half says the same in every key: no numeral of the key, no word about it', () => {
    for (const n of ['C', 'Am', 'G7', 'Dm7', 'Fmaj7', 'Bm7b5', 'Csus4']) for (const lv of LEVELS) {
      const first = own(n, { tonic: 'C', kind: '' }, lv);
      for (const [t, k] of [['G', ''], ['F', ''], ['A', 'm'], ['E', 'm'], ['D', 'm']] as const) expect(own(n, { tonic: t, kind: k }, lv), `${n} in ${t}${k} ${lv}`).toBe(first);
    }
  });
  it('its cadences hold the chord, up to the level, a play button each; progressions are the key’s (F142)', () => {
    for (const lv of LEVELS) { const b = box(); renderChordPanel(b, chordOf('G7')!, { key: { tonic: 'C', kind: '' }, keyName: 'C major', homeName: 'C', triad: null, row: null }, lv, ev);
      const rows = [...b.querySelectorAll('.prow')];
      expect(rows.length).toBeGreaterThan(1); expect([...b.querySelectorAll('h3')].some(h => /^Progressions/.test(h.textContent!))).toBe(false);
      for (const r of rows) { expect(r.querySelector('.playb')).not.toBeNull(); expect(r.querySelectorAll('.pchip.here').length, r.textContent!).toBeGreaterThan(0);
        expect(CADENCES.some(x => titleOf(x) === (r as HTMLElement).dataset.prog && upTo(lv)(x))).toBe(true); } }
  });
  it('a chord’s job in a nearby key, with the way there: Am is also ii in G major (THEORY-14)', () => {
    expect(nearbyJob(chordOf('Am')!, { tonic: 'C', kind: '' })).toBe('Am is also ii in G major: Am → D7 → G.');
    expect(nearbyJob(chordOf('E♭')!, { tonic: 'C', kind: '' })).toBe('');
  });
});

describe('what is heard is what is said (COMP-2)', () => {
  it('from chord to chord each voice moves as the voice line says, over the chord’s root', () => {
    for (const x of PROGRESSIONS) { const cs = chordsOf(x, 'C'), vs = voicing(cs);
      vs.forEach((v, i) => {
        expect(mod(v[0], 12), `${titleOf(x)}: bass`).toBe(pcOf(cs[i].root));
        expect(new Set(v.slice(1).map(m => mod(m, 12))), `${titleOf(x)}: ${cs[i].name}`).toEqual(new Set(cs[i].notes.map(pcOf)));
        expect(Math.min(...v.slice(1)) > 43 && Math.max(...v) < 84, `${titleOf(x)}: ${v}`).toBe(true);
        if (i) { const vm = voiceMoves(cs[i - 1].notes, cs[i].notes), a = vs[i - 1].slice(1), b = v.slice(1);
          const shifted = [0, 12, -12].some(d => vm.held.every(n => a.some(m => mod(m, 12) === pcOf(n) && b.includes(m + d))) && vm.moves.every(mv => a.some(m => mod(m, 12) === pcOf(mv.from) && b.some(y => y === m + mv.frets + d))));
          expect(shifted, `${titleOf(x)}: ${cs[i - 1].name} → ${cs[i].name}: ${a} → ${b}`).toBe(true); }
      }); }
  });
});

it('a move names a song that makes it, exactly and in this key (F265)', () => {
  const c = (n: string) => chordOf(n)!, said = (a: string, b: string, key: Parameters<typeof songsWith>[2], lv: 'beginner' | 'intermediate' | 'advanced' = 'advanced') => songsSaid(songsWith(c(a), c(b), key, lv));
  expect(said('C', 'G', { tonic: 'E', kind: '' })).toBe('As in Hey Joe (Jimi Hendrix).');
  expect(said('F', 'Fm', { tonic: 'C', kind: '' })).toBe('As in Creep (Jonny Greenwood).');
  // (the same chords from another home, with a 7th more, or turned round, are not that move)
  expect(said('C', 'G', { tonic: 'C', kind: '' })).not.toContain('Hey Joe'); expect(said('C7', 'G', { tonic: 'E', kind: '' })).toBe(''); expect(said('Fm', 'F', { tonic: 'C', kind: '' })).toBe('');
  // (V2M2: Johnny B. Goode holds V and goes home; V2M3: a sharp root stays on its degree)
  expect(said('F7', 'E♭7', { tonic: 'B♭', kind: '' })).toBe('As in Pride and Joy (Stevie Ray Vaughan).'); expect(said('F7', 'B♭7', { tonic: 'B♭', kind: '' })).toContain('Johnny B. Goode');
  expect(['B', 'F♯'].map(t => chordsOf({ nums: 'I III IV iv' }, t).map(x => x.name).join(' '))).toEqual(['B D♯ E Em', 'F♯ A♯ B Bm']);
  // (none in a mode; none played in power chords, or with the chord changed)
  expect(said('G', 'F', { tonic: 'G', kind: '', mode: 'mixolydian' as never })).toBe('');
  for (const s of SONGS) for (const t of ['C', 'E♭', 'F♯']) { if (!s.title) continue; const cs = chordsOf(s, t); for (let i = 0; i + 1 < cs.length; i++) for (const x of songsWith(cs[i], cs[i + 1], { tonic: t, kind: s.mode === 'minor' ? 'm' : '' }, 'advanced')) { expect(x.mode).toBe(s.mode); expect(x.note ?? '').not.toMatch(/power chords|\bsus|only passes/); } }
});
