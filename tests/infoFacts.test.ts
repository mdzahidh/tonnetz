import { describe, expect, it } from 'vitest';
import { INFO, openRoots, type InfoContext, keyAs, loopPL } from '../src/view/infoFacts';
import { keySpelled, tonicName } from '../src/models/scales';
import { triadAt, triadName, type Triad, moves, moveTip } from '../src/view/theory';
import { blues, bluesRoot, markOver } from '../src/models/blues';
import { pcOf, plainName, spellUp } from '../src/models/note';

const ctx = (home: [number, '' | 'm'], sel: Triad | null = null): InfoContext => ({
  home, homeName: tonicName(...home) + home[1], keyName: `${tonicName(...home)} ${home[1] ? 'minor' : 'major'}`, rows: [], sel, selRow: null,
});
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const scale = (tonic: string) => new Set(MAJOR_SCALE.map(s => (pcOf(tonic) + s) % 12));
// the 24 major and minor triads, one of each
const TRIADS: Triad[] = [];
for (const k of ['up', 'dn'] as const) for (let a = -7; a <= 7; a++) {
  const t = triadAt(k, a, 0);
  if (!TRIADS.some(x => x.kind === t.kind && pcOf(x.names[0]) === pcOf(t.names[0]))) TRIADS.push(t);
}

// RR1.2 H1: Am is vi of C major and ii of G major; C and G differ by one note (F, F♯). The old fact named the keys
// where Am is ii and iii, G and F, which differ by two (F♯ and B against F and B♭).
describe('ⓘ facts: the keys a chord links', () => {
  it('for all 24 triads the two keys named both hold the triad and differ by exactly one note', () => {
    expect(TRIADS.length).toBe(24);
    for (const t of TRIADS) {
      const f = INFO.keys.fact(ctx([0, ''], t));
      // (the keys by their names in the key list, the chord as they spell it: R7E3, R7E8)
      // (named from the chord's own spelling where that names two written keys, with the key list's name once: RR2E11)
      const m = f.match(/^(\S+)(?: \(written \S+ there\))? is in (\S+) major(?: \(listed here as \S+ major\))? and (\S+) major/);
      expect(m, f).not.toBeNull();
      expect(m![1]).toBe(triadName(t));
      const a = scale(m![2]), b = scale(m![3]);
      for (const n of t.names) { expect(a.has(pcOf(n)), `${f}: ${n}`).toBe(true); expect(b.has(pcOf(n)), `${f}: ${n}`).toBe(true); }
      expect([...a].filter(x => !b.has(x)).length, f).toBe(1);
    }
  });
  it('Am: C and G', () => expect(INFO.keys.fact(ctx([0, ''], triadAt('dn', -1, 0)))).toMatch(/^Am is in C major and G major/));
  it('RR2E11: G♭ is in G♭ major and D♭ major, named from its own spelling, the key list’s name said once', () => {
    const gb = TRIADS.find(t => triadName(t) === 'G♭');
    if (gb) expect(INFO.keys.fact(ctx([0, ''], gb))).toMatch(/^G♭ is in G♭ major \(listed here as F♯ major\) and D♭ major, /);
    for (const t of TRIADS) expect(INFO.keys.fact(ctx([0, ''], t)).match(/listed here as/g)?.length ?? 0, triadName(t)).toBeLessThan(2);
  });
});

// RR1.2 H2, RR5.7 RSB9: the open strings are E A D G B E. In A the roots D A E are all open bass strings; in E the
// roots are E, A and B, and B is not an open string. The fact is said of the root on screen, and of no other.
describe('ⓘ facts: open bass strings in the blues', () => {
  const OPEN = new Set(['E', 'A', 'D'].map(pcOf));
  it('in every blues root the fact names that root, and exactly its roots that are open bass strings', () => {
    for (let r = 0; r < 12; r++) {
      const root = tonicName(r, 'm'), b = blues(root), open = b.chords.filter(c => OPEN.has(pcOf(c.root))).map(c => c.root);
      const f = openRoots(root);
      for (const id of ['twelveBar', 'fundamentals']) {
        const x = INFO[id].fact(ctx([r, 'm']));
        expect(x.endsWith(f), x).toBe(true);
        expect(x).not.toMatch(/A or E,? all three|in A and E|In E all three/);
        if (root !== 'A') expect(x, x).not.toMatch(/In A,/);
      }
      if (!open.length) { expect(f).toBe(''); continue; }
      expect(f.startsWith(`In ${root}, ${['', 'one of the three', 'two of the three', 'all three'][open.length]} roots (`), f).toBe(true);
      const named = f.match(/\(([^)]*)\)/)![1].split(/, | and /);
      expect(named).toEqual(open);
    }
    expect(openRoots('A')).toBe('In A, all three roots (A, D and E) are open bass strings.');
    expect(openRoots('E')).toBe('In E, two of the three roots (E and A) are open bass strings. B7 is an easy open chord.');
    expect(openRoots('C')).toBe('');
    expect(INFO.twelveBar.fact(ctx([5, 'm']))).toBe('');
  });
});

// RR1.2 H3: a minor key is its relative major's seven notes counted from its own tonic. A minor = F C G D A E B:
// F is four fifths below A (F C G D A), B two above (A E B). Its neighbor clockwise is E minor, a 5th above.
describe('ⓘ facts: the circle of fifths in a minor key', () => {
  it('in all 12 minor keys the arc has the tonic 5th, and the neighbor clockwise is the minor key a 5th above', () => {
    for (let r = 0; r < 12; r++) {
      const f = INFO.circle.fact(ctx([r, 'm']));
      const arc = f.match(/is the arc ((?:\S+ ){6}\S+):/)![1].split(' ');
      expect(pcOf(arc[4]), f).toBe(r);
      expect(f).toContain('four fifths below the tonic to two above');
      const next = f.match(/One step clockwise is (\S+) minor(?: \(listed here as \S+ minor\))?, one step back (\S+) minor/)!;
      expect(pcOf(next[1]), f).toBe((r + 7) % 12);
      expect(pcOf(next[2]), f).toBe((r + 5) % 12);
    }
    expect(INFO.circle.fact(ctx([9, 'm']))).toMatch(/^A minor is the arc F C G D A E B: .* One step clockwise is E minor, one step back D minor/);
  });
  it('in the 12 major keys the arc runs from a fifth below the tonic, and clockwise is the key a 5th above', () => {
    for (let r = 0; r < 12; r++) {
      const f = INFO.circle.fact(ctx([r, '']));
      const arc = f.match(/is the arc ((?:\S+ ){6}\S+):/)![1].split(' ');
      expect(pcOf(arc[1]), f).toBe(r);
      expect(pcOf(f.match(/One step clockwise, (\S+) major/)![1]), f).toBe((r + 7) % 12);
    }
  });
});

import { readFileSync } from 'node:fs';
import type { Row } from '../src/core/cd';
// RR1.8 (H7, H8, H9, B10): tooltips, facts and tips
describe('the P, R and L badges say what each move is, from the move itself', () => {
  // P keeps the root and swaps major and minor; R goes to the relative (C → Am, Am → C); L to the chord a major 3rd
  // up from a major one (C → Em), a major 3rd down from a minor one (Em → C)
  const STEP: Record<string, [number, number]> = { P: [0, 0], R: [9, 3], L: [4, 8] };
  it('for the 24 triads, each badge names its move and the two chords, and the move does what it says', () => {
    for (const t of TRIADS) for (const m of moves(t)) {
      const tip = moveTip(t, m), word = { P: 'parallel', R: 'relative', L: 'leading-tone exchange' }[m.key];
      expect(tip).toBe(`${m.key}: ${word} (${triadName(t)} → ${triadName(m.target)})`);
      expect(m.target.kind).not.toBe(t.kind);
      expect((pcOf(m.target.names[0]) - pcOf(t.names[0]) + 12) % 12, tip).toBe(STEP[m.key][t.kind ? 1 : 0]);
    }
    expect(moves(triadAt('up', 0, 0)).map(m => moveTip(triadAt('up', 0, 0), m)).sort())
      .toEqual(['L: leading-tone exchange (C → Em)', 'P: parallel (C → Cm)', 'R: relative (C → Am)']);
  });
});

describe('ⓘ facts and tips: the small errors are gone', () => {
  it('G7 → C in A minor is not "from outside the key": G7 (G B D F) is in A natural minor', () => {
    const C = triadAt('up', 0, 0), row = { key: 'III' } as Row;
    const f = INFO.v7.fact({ ...ctx([9, 'm'], C), selRow: row });
    expect(f).not.toMatch(/outside the key/);
    expect(f).toMatch(/G7 is the key’s own chord/);
    // in C major, A7 → Dm still brings C♯ from outside
    expect(INFO.v7.fact({ ...ctx([0, ''], triadAt('dn', -2, 0)), selRow: { key: 'ii' } as Row })).toMatch(/A7 → Dm borrows a dominant from outside the key/);
  });
  it('the blues on home has one name in every ⓘ of a key: in D♭ major none says a blues in D♭, which the Blues view calls C♯ (V2T43)', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) for (const [id, e] of Object.entries(INFO)) { let t = ''; try { t = e.fact(ctx([r, k])); } catch { continue; } for (const m of t.matchAll(/blues in ([A-G][♯♭]?)/g)) expect(m[1], `${id} in ${tonicName(r, k)}: ${t}`).toBe(bluesRoot(r)); }
  });
  it('the blue note’s fact names the three marks the panel draws, in every blues key', () => {
    for (let r = 0; r < 12; r++) {
      const f = INFO.fit.fact(ctx([r, 'm'])), b = blues(tonicName(r, 'm')), n = b.note('♭3');
      expect(b.chords.map(ch => markOver(n, ch))).toEqual(['blue', 'fit', 'rub']);
      expect(f).toMatch(/is the blue note \(~\).*fits \(✓\).*rubs \(X\)/);
      expect(f).not.toMatch(/grinds/);
    }
  });
  it('the 7th harmonic: 69¢ above the 6th’s fret, 31¢ under the ♭7’s; no "Blues Bend", no beating that stops', () => {
    const h7 = 1200 * Math.log2(7 / 4), f = INFO.harmonic7.fact(ctx([9, 'm']));
    expect(f).toContain(`${Math.round(h7 - 900)}¢`);
    expect(f).toContain(`${Math.round(1000 - h7)}¢`);
    expect(f).not.toMatch(/Blues Bend|beating|true 7\/4/);
  });
  it('with a typed chord on show, "What leads here" gives no instruction to click', () => {
    expect(INFO.into.fact(ctx([0, '']))).toBe('');
  });
  it('the comma is 21.5¢ in every fact and tip; the doubtful tips are fixed; VL is half steps, not fingers', () => {
    const src = ['infoFacts', 'guide', 'tips', 'main'].map(f => readFileSync(`src/view/${f}.ts`, 'utf8')).join('\n');
    expect(src).not.toMatch(/\b22¢/);
    expect(src).not.toMatch(/Simpsons|Every movable chord shape|green fits the chord|where players look first|how far the fingers move/);
    expect(src).toContain('The movable major chord shapes players learn');
    expect(src).toContain('usually heard as D Mixolydian');
    expect(src).toContain('✓ fits the chord (at Advanced, its harmonic number), ~ is the blue note, X rubs');   // (R7B6)
    expect(src).not.toMatch(/how many frets the hand moves|before the usual four bars of I|how far it sounds from home/);   // (R7B13, R7B2, R7B4)
    expect(src).toContain('(VL) from home: the half steps the notes move');   // (the Distances color)
  });
});

// the key's own triads, by pitch: the natural scale's six (and a minor key's major V)
const INFO_KEY_CHORDS = ([r, k]: [number, '' | 'm']) => {
  const nat = (k ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => (r + x) % 12), out: { pc: number; minor: boolean }[] = [];
  for (const pc of nat) for (const m of [false, true]) if ([0, m ? 3 : 4, 7].every(x => nat.includes((pc + x) % 12))) out.push({ pc, minor: m });
  if (k) out.push({ pc: (r + 7) % 12, minor: false });
  return out;
};
// RR5.6 (RSB2, RSB3, RSB8): the popups name chords and keys as the screen does
import { calledIn } from '../src/models/naming';
describe('ⓘ facts: popups name chords and keys as the screen does (RR5.6)', () => {
  const JARGON: string[] = JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words;
  const KEYS: [number, '' | 'm'][] = [];
  for (let r = 0; r < 12; r++) KEYS.push([r, ''], [r, 'm']);
  const at = (home: [number, '' | 'm'], t: Triad, level: InfoContext['level']) => ({ ...ctx(home, t), level });
  const keyOf = (home: [number, '' | 'm']) => ({ tonic: tonicName(...home), kind: home[1] });

  it('RSB2: at Beginner "What leads here" has no listed term, no numeral, and the map’s chord names (24 keys × 24 chords)', () => {
    let n = 0;
    for (const home of KEYS) for (const t of TRIADS) {
      const f = INFO.into.plain!.fact!(at(home, t, 'beginner'));
      if (!f) continue;
      n++;
      expect(JARGON.filter(w => new RegExp(`\\b${w}`, 'i').test(f)), f).toEqual([]);
      expect(f, f).not.toMatch(/\/|\b[♭♯]?(?:[IV]+|[iv]+)7?\)|pulls toward|𝄫|𝄪|♭♭|♯♯/);
      const m = f.match(/leads into (\S+) is (\S+)\. /)!;
      expect(m, f).not.toBeNull();
      expect(m[1]).toBe(calledIn(triadName(t), keyOf(home)));
      // (a chord's own pull chord is spelled from it, C♯7 → F♯m in C major, R7E8; any other by the map's name)
      // (its root one players write; its 3rd may take a double sharp, D♯7's F𝄪 into G♯: RR2C4)
      const v7 = spellUp(m[1].replace(/m$/, ''), 4, 7), plain = !/^(E♯|B♯|F♭|C♭)$|♯♯|♭♭|𝄪|𝄫/.test(v7);
      if (/Its own pull chord/.test(f) && plain) expect(m[2]).toBe(v7 + '7');
      else expect(m[2]).toBe(calledIn(m[2], keyOf(home)));
    }
    expect(n).toBeGreaterThan(500);
    // C major: the key's own chords lead into Am first, in the panel's words (ARCH D5, rule 7)
    expect(INFO.into.plain!.fact!(at([0, ''], triadAt('dn', -1, 0), 'beginner'))).toBe('In C major, the first chord that leads into Am is C. Its relative: most notes shared, other mood.');
  }, 240000);
  it('RSB2: at every level a move "leads to" its chord; none "pulls toward" it (G7 pulls toward C, and lands on Am)', () => {
    for (const home of KEYS) for (const t of TRIADS) expect(INFO.into.fact(ctx(home, t))).not.toMatch(/pulls toward/);
    expect(INFO.into.fact(ctx([0, ''], triadAt('dn', -1, 0)))).toBe('In C major, the first move that leads to Am is C (I): relative minor.');
    // (the deceptive cadence still leads there, and still says "leads", not "pulls toward")
    expect(INFO.into.fact(ctx([0, ''], triadAt('dn', -1, 0)))).not.toMatch(/pulls toward/);
  }, 30_000);   // (a sweep: seconds alone, slower when the whole suite runs at once)

  it('RSB3, R7E4: the loop of P and L starts and ends on the picked chord, is a true loop, and is spelled from the key', () => {
    for (const home of KEYS) for (const t0 of TRIADS) for (const level of ['beginner', 'intermediate'] as const) {
      // (the app gives the facts the chord as the map names it: shownTriad)
      const t = { ...t0, names: [plainName(t0.names[0]), plainName(t0.names[1]), plainName(t0.names[2])] as [string, string, string] };
      const c = at(home, t, level), hex = loopPL(c, t), f = (level === 'beginner' ? INFO.moves.plain!.fact! : INFO.moves.fact)(c);
      const pc = (n: string) => pcOf(n.replace(/m$/, '')), minor = (n: string) => n.endsWith('m');
      expect(pc(hex[0]), f).toBe(pcOf(t.names[0]));
      expect(f).toContain(`from ${hex[0]} and`);
      expect(f).toContain(`: ${hex.join(' → ')} → ${hex[0]}.`);
      // P keeps the root (and its name) and swaps the mood; L: a major 3rd up from a major chord, down from a minor one
      expect(hex.length).toBe(6);
      const own = keySpelled(...home);
      for (let i = 0; i < 6; i++) {
        const a = hex[i], b = hex[(i + 1) % 6];
        expect(minor(b), f).toBe(!minor(a));
        expect((pc(b) - pc(a) + 12) % 12, f).toBe(i % 2 === 0 ? 0 : minor(a) ? 8 : 4);
        if (i % 2 === 0) expect(b.replace(/m$/, ''), f).toBe(a.replace(/m$/, ''));
        expect(a, f).not.toMatch(/𝄫|𝄪|♭♭|♯♯|^(E♯|B♯|F♭|C♭)m?$/);
        // a key's own chord carries the key's spelling (A major's iii is C♯m, never D♭m)
        const kc = INFO_KEY_CHORDS(home).find(x => x.pc === pc(a) && x.minor === minor(a));
        if (kc) expect(own, f).toContain(a.replace(/m$/, ''));
      }
    }
    expect(INFO.moves.fact(ctx([9, ''], triadAt('up', 3, 0)))).toContain('A → Am → F → Fm → C♯ → C♯m → A.');
    expect(INFO.moves.fact(ctx([0, ''], triadAt('up', 0, 0)))).toContain('C → Cm → A♭ → A♭m → E → Em → C.');
  });

  it('RSB8: a neighboring key is a 5th away as spelled, and a key listed under another name says so once', () => {
    const L = 'CDEFGAB';
    const fifthUp = (a: string, b: string) => (L.indexOf(b[0]) - L.indexOf(a[0]) + 7) % 7 === 4 && (pcOf(b) - pcOf(a) + 12) % 12 === 7;
    for (const home of KEYS) {
      const h = tonicName(...home), w = home[1] ? 'minor' : 'major';
      for (const f of [INFO.scale.fact(ctx(home)), INFO.scale.plain!.fact!(ctx(home))]) {
        const m = f.match(new RegExp(`you are in (\\S+) ${w}(?: \\(listed here as (\\S+) ${w}\\))?: only one note changes, (\\S+) becomes (\\S+)\\.`))!;
        expect(m, f).not.toBeNull();
        expect(fifthUp(h, m[1]), f).toBe(true);
        expect(m[2], f).toBe(tonicName(pcOf(m[1]), home[1]) === m[1] ? undefined : tonicName(pcOf(m[1]), home[1]));
        // the one note that changes: the old key's 4th (a minor key's 6th) rises a half step, on the same letter,
        // and becomes the new key's leading tone (a minor key's 2nd)
        expect((pcOf(m[3]) - pcOf(h) + 12) % 12, f).toBe(home[1] ? 8 : 5);
        expect(m[4][0], f).toBe(m[3][0]);
        expect((pcOf(m[4]) - pcOf(m[3]) + 12) % 12, f).toBe(1);
        expect(f).not.toMatch(/relative of/);
      }
      const c = INFO.circle.fact(ctx(home));
      const up = c.match(new RegExp(`One step clockwise,? (?:is )?(\\S+) ${w}`))!;
      expect(fifthUp(h, up[1]), c).toBe(true);
      if (home[1]) expect(fifthUp(c.match(/one step back (\S+) minor/)![1], h), c).toBe(true);
    }
    expect(INFO.scale.plain!.fact!(ctx([3, 'm']))).toMatch(/^Slide the outline one step right and you are in A♯ minor \(listed here as B♭ minor\): only one note changes, B becomes B♯\./);
    expect(INFO.scale.plain!.fact!(ctx([6, '']))).toMatch(/you are in C♯ major \(listed here as D♭ major\): only one note changes, B becomes B♯\./);
    expect(INFO.circle.fact(ctx([10, 'm']))).toMatch(/One step clockwise is F minor, one step back E♭ minor \(listed here as D♯ minor\)/);
    expect(keyAs('G', '')).toBe('G major');
  });
});

import { homeMap, shownTriad } from '../src/view/homeMap';
describe('ⓘ facts name a chord the way the map draws it (R7E8)', () => {
  // every chord on the map picked, in all 24 keys at the three levels: no fact spells a double sharp or flat (B𝄫 is
  // drawn A), and at Beginner a dominant is spelled from the chord it pulls into (C♯7 → F♯m, not D♭7)
  it('no double accidental in any fact, and a pull chord on the same side as its chord', () => {
    const L = 'CDEFGAB', bad: string[] = [];
    for (const k of ['', 'm'] as const) for (let r = 0; r < 12; r++) {
      const tonic = tonicName(r, k), m = homeMap(r, k);
      for (const t of m.triangles) for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
        const c: InfoContext = { home: [r, k], homeName: tonic + k, keyName: `${tonic} ${k ? 'minor' : 'major'}`, rows: m.neighbourhood, sel: shownTriad(t, r, k), selRow: t.row ?? null, level };
        for (const [name, e] of Object.entries(INFO)) {
          const f = level === 'beginner' && e.plain?.fact ? e.plain.fact(c) : e.fact(c);
          if (/𝄪|𝄫|♯♯|♭♭/.test(f)) bad.push(`${c.keyName} ${name}: ${f}`);
          const p = f.match(/leads into (\S+) is (\S+)\. Its own pull chord/);
          const v7 = p && spellUp(p[1].replace(/m$/, ''), 4, 7);
          if (p && v7 && !/^(E♯|B♯|F♭|C♭)$|♯♯|♭♭|𝄪|𝄫/.test(v7 + spellUp(v7, 2, 4)) && (L.indexOf(p[2][0]) - L.indexOf(p[1][0]) + 7) % 7 !== 4) bad.push(`${c.keyName} ${name}: ${f}`);
        }
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  }, 240000);
  it('the keys fact names keys as the key list does: D♭m is C♯m in E major and B major', () => {
    const m = homeMap(1, ''), t = m.triangles.find(x => x.place[0] === 'dn' && pcOf(shownTriad(x, 1, '').names[0]) === 1)!;
    expect(INFO.keys.fact({ home: [1, ''], homeName: 'D♭', keyName: 'D♭ major', rows: m.neighbourhood, sel: shownTriad(t, 1, ''), selRow: null }))
      .toMatch(/^D♭m \(written C♯m there\) is in E major and B major/);
  });
});

describe('the VL and color facts count and call things what they are (R7E9, R7E10)', () => {
  it('every outside chord in the VL list is named, and TD₁₂ is called the app’s own measure, not playing practice', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const m = homeMap(r, k), tonic = tonicName(r, k);
      const c: InfoContext = { home: [r, k], homeName: tonic + k, keyName: `${tonic} ${k ? 'minor' : 'major'}`, rows: m.neighbourhood, sel: null, selRow: null };
      const vl = INFO.vl.fact(c), color = INFO.color.fact(c);
      const outs = m.neighbourhood.filter(x => x.kind !== '°' && !x.home && x.vl <= 2 && x.order > 0
        && !(k === 'm' && x.kind === '' && x.root === (r + 7) % 12)).length;   // (a minor key's V is its own: RRA7)
      if (outs) expect(vl, vl).toMatch(new RegExp(outs === 1 ? 'One is outside' : `${outs} of them are outside`));
      expect(color).not.toMatch(/easiest|to borrow/);
    }
  });
});

describe('RRA7: a minor key’s V is its own in the ⓘ facts (decision 22)', () => {
  it('in all 12 minor keys the VL fact never calls V outside, the TD fact never takes i → V as far, and the function fact lists V beside v', () => {
    for (let r = 0; r < 12; r++) {
      const m = homeMap(r, 'm'), tonic = tonicName(r, 'm'), V = spellUp(tonic, 4, 7);
      const c: InfoContext = { home: [r, 'm'], homeName: tonic + 'm', keyName: `${tonic} minor`, rows: m.neighbourhood, sel: null, selRow: null };
      const outside = INFO.vl.fact(c).match(/outside the key \(([^)]*)\)/)?.[1] ?? '';
      expect(outside.split(/, | and /), `${tonic} minor`).not.toContain(V);
      expect(INFO.td.fact(c), `${tonic} minor`).not.toContain(`→ ${V} moves`);
      expect(INFO.function.fact(c), `${tonic} minor`).toContain(`${V}m (v), ${V} (V)`);
    }
  });
});

// RR6.19: the ⓘ facts of the second fresh read (audits/review-rr7r2-e.md), over every chord the map draws in all 24 keys
import { chordOf as chordOf6 } from '../src/models/chordText';
import { readIn as readIn6 } from '../src/view/chordRead';
import { FN_WORD } from '../src/view/mapView';
import { numeralOf as numeralOf6 } from '../src/models/numerals';
describe('ⓘ facts, RR6.19', () => {
  const picks = function* () {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const m = homeMap(r, k);
      for (const t of m.triangles.filter(x => !x.faded)) yield { home: [r, k] as [number, '' | 'm'], m, t, sel: shownTriad(t, r, k) };
    }
  };
  const at6 = (home: [number, '' | 'm'], rows: Row[], sel: Triad, selRow: Row, level: 'beginner' | 'intermediate' | 'advanced'): InfoContext =>
    ({ home, homeName: tonicName(...home) + home[1], keyName: `${tonicName(...home)} ${home[1] ? 'minor' : 'major'}`, rows, sel, selRow, level });
  it('RR2E6: the into fact quotes the chord panel’s first row: its chord, its numeral and its term', () => {
    let n = 0;
    for (const { home, m, t, sel } of picks()) for (const lv of ['intermediate', 'advanced'] as const) {
      const f = INFO.into.fact(at6(home, m.neighbourhood, sel, t.row, lv)), key = { tonic: tonicName(...home), kind: home[1] };
      const row = readIn6(chordOf6(triadName(sel))!, { key, keyName: '', homeName: '', triad: sel, row: t.row }, lv).leads[0];
      if (!row) { expect(f).toBe(''); continue; }
      n++;
      expect(f).toContain(` is ${row.other.name}`);
      // a secondary dominant only into a chord the key numbers; no numeral VII for a major chord on a major key's 7th
      if (/secondary dominant/.test(f)) expect(numeralOf6(key, sel.names[0], sel.kind), f).not.toBe('');
      expect(f, f).not.toMatch(/\/VII\b/);
    }
    expect(n).toBeGreaterThan(500);
    const c = (r: number, name: string) => { const m = homeMap(r, ''), t = m.triangles.find(x => !x.faded && triadName(shownTriad(x, r, '')) === name)!;
      return INFO.into.fact(at6([r, ''], m.neighbourhood, shownTriad(t, r, ''), t.row, 'advanced')); };
    expect(c(0, 'G♭')).toBe('In C major, the first move that leads to G♭ is D♭7: dominant 7th.');   // G♭: no chord C numbers
    expect(c(0, 'B')).toBe('In C major, the first move that leads to B is F♯7: dominant 7th.');   // B is V of iii, no VII
    expect(c(0, 'E')).toBe('In C major, the first move that leads to E is B7 (V7/III): secondary dominant.');
  }, 240000);
  it('RR2E8: every P–L loop is spelled with no double sharp or flat in a chord from outside the key', () => {
    for (const { home, sel } of picks()) {
      const hex = loopPL(at6(home, [], sel, null as unknown as Row, 'intermediate'), sel), own = keySpelled(...home);
      const notes = (ch: string) => { const root = ch.replace(/m$/, ''); return [root, spellUp(root, 2, ch.endsWith('m') ? 3 : 4), spellUp(root, 4, 7)]; };
      const keyChord = (ch: string) => notes(ch).every(x => own.includes(x.replace(/𝄪/g, '♯♯').replace(/𝄫/g, '♭♭')))
        || home[1] === 'm' && !ch.endsWith('m') && pcOf(ch) === (home[0] + 7) % 12;
      // (the picked chord's pair keeps its name, and a pair with one of the key's chords the key's spelling)
      for (const i of [2, 4]) if (!keyChord(hex[i]) && !keyChord(hex[i + 1]))
        expect([hex[i], hex[i + 1]].map(ch => notes(ch).join(' ')).join(' / '), hex.join(' → ')).not.toMatch(/𝄪|𝄫|♯♯|♭♭|^(E♯|B♯|F♭|C♭)/);
    }
    expect(loopPL(ctx([10, '']), homeTriadOf(10))).toEqual(['B♭', 'B♭m', 'F♯', 'F♯m', 'D', 'Dm']);
  });
  it('RR2E10: into a minor chord the progression is named iiø–V–i', () => {
    expect(INFO.sub.fact(ctx([0, 'm']))).toMatch(/^iiø–V–i into Cm: Dø7 → G7 → Cm\./);
    expect(INFO.sub.fact(ctx([0, '']))).toMatch(/^ii–V–I into C: Dm7 → G7 → C\./);
  });
  it('RR2E13: the key’s three roots are all a blues’ roots, said in a major home only', () => {
    expect(INFO.keyFundamentals.fact(ctx([0, '']))).toBe('In C major: F → C → G. They are the IV, I and V of a 12-bar blues in C.');
    expect(INFO.keyFundamentals.fact(ctx([0, 'm']))).toBe('In E♭ major: A♭ → E♭ → B♭.');
  });
  it('RR2E16: Beginner’s keyChords popup has no numeral and no “tritone”; the function legend one colon a row', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const f = INFO.keyChords.plain!.fact!({ ...ctx([r, k]), level: 'beginner' });
      expect(f).not.toMatch(/\b(ii|iii|vi|vii°)\b|tritone/);
    }
    expect(INFO.keyChords.plain!.lead).not.toMatch(/tritone|\bii\b/);
    for (const w of Object.values(FN_WORD)) expect(w).not.toMatch(/:/);
  });
});
const homeTriadOf = (r: number) => shownTriad(homeMap(r, '').triangles.find(x => x.home)!, r, '');
