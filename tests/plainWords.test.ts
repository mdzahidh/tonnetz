// The chord panel at Beginner (requirement LVL-3, finding K35): every line it can show, swept over every chord
// type on every root in all 24 keys, uses none of the terms a Beginner has not met (audit.json, beginner_jargon),
// and each plain line is true of what it stands for.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readChord, type TypedChord } from '../src/view/chordText';
import { readIn, type ChordCtx } from '../src/view/chordRead';
import { CHORD_TYPES } from '../src/view/notes';
import { PLAIN_FN, PLAIN_NAME, PLAIN_TERM, PLAIN_USE, plainHead, plainTerm } from '../src/view/plainWords';
import { halfSteps } from '../src/view/halfSteps';
import { pcOf, spellUp } from '../src/view/theory';
import { borrowsLine } from '../src/view/transitions';
import { MAP_TIPS, NECK_TIPS, tipFits, tipText } from '../src/view/tips';
import { INFO, type InfoContext } from '../src/view/infoFacts';
import { tonicName } from '../src/view/homeMap';
import { triadAt } from '../src/view/theory';

const JARGON: string[] = JSON.parse(readFileSync('audit.json', 'utf8')).beginner_jargon.words;
const jargon = (s: string) => JARGON.filter(w => new RegExp(`\\b${w}`, 'i').test(s));
const read = (s: string): TypedChord => { const r = readChord(s); if (!r.ok) throw new Error(`${s}: ${r.error}`); return r.chord; };
const ctx = (tonic: string, kind: '' | 'm'): ChordCtx => ({ key: { tonic, kind }, keyName: `${tonic} ${kind ? 'minor' : 'major'}`, homeName: tonic + kind, triad: null, row: null });
const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].flatMap(t => [ctx(t, ''), ctx(spellUp(t, 5, 9), 'm')]);
const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

describe('Beginner’s chord panel in plain, true words (RR5.1, K35)', () => {
  it('every chord type has a plain line, and none of them (nor a plain name) uses a listed term', () => {
    for (const t of CHORD_TYPES) {
      expect(PLAIN_USE[t.sym], t.name).toBeTruthy();
      expect(jargon(PLAIN_USE[t.sym] + ' ' + (PLAIN_NAME[t.sym] ?? t.name)), t.name).toEqual([]);
    }
    for (const l of Object.values(PLAIN_FN)) expect(jargon(l)).toEqual([]);
    for (const [, home, away] of PLAIN_TERM) expect(jargon(home + ' ' + away)).toEqual([]);
  });

  it('the plain lines are true of their types: the sus4’s 4th is a half step over the major 3rd, m7♭5 is ø7’s other name, the + has a raised note', () => {
    const tone = (sym: string, deg: string) => CHORD_TYPES.find(t => t.sym === sym)!.tones.find(t => t[0] === deg)![2];
    expect(tone('sus4', '4') - tone('', '3')).toBe(1);                 // "its 4th usually falls a half step, and the chord becomes major"
    expect(CHORD_TYPES.find(t => t.sym === 'ø7')!.tones.map(t => t[0])).toEqual(['1', '♭3', '♭5', '♭7']);   // a minor 7th with a flat 5
    expect(tone('+', '♯5') - tone('', '5')).toBe(1);                   // "one note is pushed up"
    expect(tone('add9', '9') % 12).toBe(2);
    expect(CHORD_TYPES.find(t => t.sym === '7♭9')!.tones.length).toBe(5);
  });

  it('in all 24 keys, for every chord type on every root: no row’s Beginner name, and no heading of a chord from outside, uses a listed term', () => {
    const bad = new Set<string>(); let rows = 0, heads = 0;
    for (const k of KEYS) for (const root of ROOTS) for (const t of CHORD_TYPES) {
      let c: TypedChord; try { c = read(root + t.sym); } catch { continue; }
      const r = readIn(c, k, 'beginner');
      for (const m of [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs]) {
        rows++;
        for (const home of [true, false]) { const j = jargon(plainTerm(m.term, home)); if (j.length) bad.add(`${m.term} → "${plainTerm(m.term, home)}" (${j})`); }
      }
      if (r.job && !r.job.inside && r.job.why.length) {
        heads++;
        const line = `${plainHead(r.job.why[0].head, k.key.tonic)}: ${borrowsLine(k.key, c.notes)}.`, j = jargon(line);
        if (j.length) bad.add(`${k.keyName} ${c.name}: "${line}" (${j})`);
      }
    }
    expect([...bad]).toEqual([]);
    expect(rows).toBeGreaterThan(5000); expect(heads).toBeGreaterThan(200);
  }, 60_000);

  it('"One note moves a half step" is true of every half-step row: one note of the chord, one fret', () => {
    for (const root of ROOTS) for (const t of CHORD_TYPES) {
      let c: TypedChord; try { c = read(root + t.sym); } catch { continue; }
      for (const h of halfSteps(c)) {
        const a = c.notes.map(pcOf), b = h.chord.notes.map(pcOf), moved = a.filter(p => !b.includes(p)), come = b.filter(p => !a.includes(p));
        expect(moved.length, `${c.name} → ${h.chord.name}`).toBe(1); expect(come.length).toBe(1);
        expect([1, 11]).toContain((come[0] - moved[0] + 12) % 12);
      }
    }
  });

  it('a borrowed chord is "Borrowed from C minor" only where C minor has it, and "from A major" where A major has it', () => {
    const NAT = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];
    for (const k of KEYS) for (const root of ROOTS) for (const sym of ['', 'm']) {
      const c = read(root + sym), r = readIn(c, k, 'beginner');
      if (!r.job || r.job.inside || !r.job.why.length) continue;
      const p = plainHead(r.job.why[0].head, k.key.tonic), rel = c.notes.map(n => (pcOf(n) - pcOf(k.key.tonic) + 12) % 12);
      if (p === `Borrowed from ${k.key.tonic} minor`) expect(rel.every(x => NAT.includes(x)), `${k.keyName} ${c.name}`).toBe(true);
      if (p === `Borrowed from ${k.key.tonic} major`) expect(rel.every(x => MAJ.includes(x)), `${k.keyName} ${c.name}`).toBe(true);
      if (p === 'Home, turned minor' || p === 'Home, turned major') expect(pcOf(c.root)).toBe(pcOf(k.key.tonic));
      if (p === 'A half step above home') expect((pcOf(c.root) - pcOf(k.key.tonic) + 12) % 12).toBe(1);
    }
  });
});

// RR5.4 (H5): a tip is shown only at a level that has the control it points at
describe('Beginner’s tips (RR5.4, H5)', () => {
  // what Beginner's screen does not offer (the ui-check scenario `beginner-tips` holds that these are really absent)
  const MISSING = /\bVL\b|\bTD\b|TD₁₂|Triads 6–4|\bmodes?\b|Lead over the chord|both pentatonics|Pick a scale|blues scale or major pentatonic|Every number on the neck|All boxes|marks the seventh/;
  const ALL = [...MAP_TIPS, ...NECK_TIPS];
  it('no tip Beginner is offered points at a control Beginner lacks, or uses a listed term', () => {
    const offered = ALL.filter(t => tipFits(t, 'beginner'));
    expect(offered.length).toBeGreaterThan(8);
    for (const t of offered) { const x = tipText(t, 'beginner'); expect(x, x).not.toMatch(MISSING); expect(jargon(x), x).toEqual([]); }
  });
  it('each help card still has a tip at Beginner in each view, and the higher levels lose none', () => {
    for (const tips of [MAP_TIPS, NECK_TIPS]) for (const view of ['key', 'blues'] as const)
      expect(tips.filter(t => t.view === view && tipFits(t, 'beginner')).length, view).toBeGreaterThanOrEqual(1);
    // (the one tip in Advanced’s own words: the torus and its two commas, F87; the levels below have it in theirs)
    expect(ALL.filter(t => t.min === 'advanced').map(t => /torus/.test(t.text))).toEqual([true]);
    for (const t of ALL) { expect(tipFits(t, 'intermediate')).toBe(t.min !== 'advanced'); expect(tipFits(t, 'advanced')).toBe(true); expect(tipText(t, 'advanced')).toBe(t.text); }
  });
  it('the tips held back are the ones whose control or term Beginner lacks: the lead marks, both pentatonics, the triads, the modes, the scale choice, the ♯9', () => {
    expect(ALL.filter(t => t.min === 'intermediate').map(t => t.text.slice(0, 22))).toEqual([
      'Lead over the chord ma', 'Turn on both pentatoni', 'The “Hendrix chord”, E', 'Triads 6–4 puts the ch', 'The chord’s scale, nam',
      'Pick another mode besi', 'Santana’s “Oye Como Va', '“Scarborough Fair” is ', '“Sweet Home Alabama” c', 'Pick a scale beside th']);
  });
  // F14, goal G8, requirement DEEP-5: meaning sparks curiosity, in small doses, at every level
  it('DEEP-5: each view offers a Beginner at least one “why” about harmonics, in plain words, with its article', () => {
    for (const view of ['key', 'blues'] as const) {
      const why = ALL.filter(t => t.view === view && t.kind === 'lore' && tipFits(t, 'beginner') && /^harmonic/.test(t.kb ?? ''));
      expect(why.length, view).toBeGreaterThanOrEqual(1);
      for (const t of why) { const x = tipText(t, 'beginner'); expect(x).not.toMatch(/¢|\d\/\d/); expect(jargon(x)).toEqual([]); }
    }
    // the harmonics are said as near the notes, never as the notes: C's harmonics 3 and 5 are G (+2¢) and E (−14¢);
    // A's 7th is 31¢ under G
    const c = ALL.find(t => t.kb === 'harmonics' && t.kind === 'lore')!.text;
    expect(c).toContain('a G and a note very close to E'); expect(c).toContain('harmonics 3 and 5');
    expect(tipText(ALL.find(t => t.kb === 'harmonic7' && t.kind === 'lore')!, 'beginner')).toContain('a note just under G, its 7th harmonic');
  });
});

// RR5.4 (H4): a Beginner's ⓘ popup
describe('Beginner’s ⓘ popups (RR5.4, H4)', () => {
  const ctx = (home: [number, '' | 'm'], sel: InfoContext['sel'] = null): InfoContext => ({
    home, homeName: tonicName(...home) + home[1], keyName: `${tonicName(...home)} ${home[1] ? 'minor' : 'major'}`, rows: [], sel, selRow: null, level: 'beginner' });
  const hard = (x: string) => [...jargon(x), ...(/\bTD\b|TD₁₂|\bVL\b/.test(x) ? ['TD or VL'] : [])];
  it('in all 24 keys the plain answers for the scale boundary, the color code, the moves and the pentatonic use no listed term and no TD or VL', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) for (const key of ['scale', 'color', 'moves', 'pentatonic']) {
      const p = INFO[key].plain!;
      for (const sel of [null, triadAt('up', 1, 0), triadAt('dn', -1, 0)]) {
        const txt = `${p.lead ?? ''} ${p.fact ? p.fact(ctx([r, k], sel)) : ''}`;
        expect(hard(txt), `${key} in ${tonicName(r, k)}${k}: ${txt}`).toEqual([]);
      }
    }
  });
  it('RR5.7 (RSB4, RSB7): the blues moves, the lead, the neck, the Chord box and the bends answer Beginner without guide tones, harmonics, modes, All boxes, triads or a second pentatonic', () => {
    const LACKS = /guide tone|harmonic|\bmodes?\b|all five|All boxes|triads|major pentatonic|the two pentatonics/i;
    for (const key of ['bluesMoves', 'fit', 'keyNeck', 'chordText']) {
      const lead = INFO[key].plain?.lead;
      expect(lead, key).toBeTruthy();
      expect(lead!, key).not.toMatch(LACKS);
      expect(hard(lead!), key).toEqual([]);
    }
    for (let r = 0; r < 12; r++) for (const key of ['bluesMoves', 'fit', 'keyNeck', 'chordText', 'bends']) {
      const p = INFO[key].plain, f = p?.fact ? p.fact(ctx([r, 'm'])) : INFO[key].fact(ctx([r, 'm']));
      expect(f, `${key}: ${f}`).not.toMatch(LACKS);
    }
    // the ♭3 curl: a half step, from the ♭3 to the chord's 3rd
    expect(INFO.bends.fact(ctx([9, 'm']))).toContain('in the half step between the ♭3 and the chord’s 3rd');
  });
  it('RSB11: Beginner’s circle popup says "home", as the rest of its screen does, and is otherwise the standard fact', () => {
    for (let r = 0; r < 12; r++) for (const k of ['', 'm'] as const) {
      const f = INFO.circle.plain!.fact!(ctx([r, k]));
      expect(f).not.toMatch(/tonic/);
      expect(f).toMatch(k ? /four fifths below home to two above/ : /a fifth below home to five above/);
      expect(hard(f), f).toEqual([]);
    }
  });
  it('the pentatonic’s plain fact names the two notes the minor scale loses, and what is left has no half step', () => {
    for (let r = 0; r < 12; r++) {
      const c = ctx([r, 'm']), f = INFO.pentatonic.plain!.fact!(c), m = f.match(/scale, (\S+) and (\S+), and the pentatonic/)!;
      const rel = [m[1], m[2]].map(n => (pcOf(n) - r + 12) % 12);
      expect(rel).toEqual([2, 8]);                                               // the 2 and the ♭6
      const left = [0, 2, 3, 5, 7, 8, 10].filter(x => !rel.includes(x));
      expect(left).toEqual([0, 3, 5, 7, 10]);                                    // 1 ♭3 4 5 ♭7
      for (let i = 0; i < 5; i++) expect((left[(i + 1) % 5] - left[i] + 12) % 12).toBeGreaterThan(1);
    }
  });
  it('the moves’ plain fact is a true loop: six chords, P and L in turn, back to the start', () => {
    const f = INFO.moves.plain!.fact!(ctx([0, ''], triadAt('up', 1, 0)));
    expect(f).toMatch(/^Alternate P and L from G and after six chords you are back where you started: G → Gm → E♭ → E♭m → B → Bm → G\./);
    expect(f).not.toMatch(/hexatonic/);
  });
  it('the standard answers keep their terms at the higher levels (the scale’s tritone, the hexatonic cycle), and the color fact names TD₁₂', () => {
    expect(INFO.scale.fact({ ...ctx([0, '']), level: 'intermediate' })).toMatch(/The tritone here is B–F/);
    expect(INFO.moves.fact({ ...ctx([0, '']), level: 'advanced' })).toMatch(/hexatonic cycle/);
    expect(readFileSync('src/view/infoFacts.ts', 'utf8')).toMatch(/\(TD₁₂ < 5\.5\)/);
  });
});

// RR5.10 (RSA1, RSA2): "the tension chord" is the key's V and nothing else
describe('only the key’s V is "the tension chord" (RR5.10)', () => {
  const rel = (k: ChordCtx, root: string) => (pcOf(root) - pcOf(k.key.tonic) + 12) % 12;
  it('in all 24 keys, for every chord type on every root: a row named "…the tension chord" lands on the key’s V or its leading-tone chord', () => {
    const bad = new Set<string>(); let n = 0;
    for (const k of KEYS) for (const root of ROOTS) for (const t of CHORD_TYPES) {
      let c: TypedChord; try { c = read(root + t.sym); } catch { continue; }
      const r = readIn(c, k, 'beginner');
      for (const m of [...r.goes, ...r.leads]) {
        if (!/^(The run-up to|Straight to|On to) the tension chord/.test(plainTerm(m.term, m.landsHome ?? m.home))) continue;
        n++;
        const target = m.dir === 'out' ? m.other.root : c.root, at = rel(k, target);
        if (at !== 7 && at !== 11) bad.add(`${k.keyName}: ${c.name} ${m.dir === 'out' ? '→' : '←'} ${m.other.name} "${plainTerm(m.term)}" (${m.term})`);
      }
    }
    expect([...bad]).toEqual([]);
    expect(n).toBeGreaterThan(300);
  }, 60_000);
  it('a chord with a major 7th on the 5th degree takes no dominant move at any level: Gmaj7 = G B D F♯ has no tritone, and F♯ is outside C major', () => {
    for (const k of KEYS) for (const sym of ['maj7', 'maj9']) for (const lv of ['beginner', 'intermediate', 'advanced'] as const) {
      const five = spellUp(k.key.tonic, 4, 7), c = read(five + sym), r = readIn(c, k, lv);
      const notes = c.notes.map(pcOf), has = (a: number, b: number) => notes.includes((pcOf(five) + a) % 12) && notes.includes((pcOf(five) + b) % 12);
      expect(has(4, 10), c.name).toBe(false);                                  // no 3 with ♭7: no tritone
      for (const m of r.goes) expect(`${m.term} ${plainTerm(m.term, m.home)}`, `${k.keyName} ${c.name} → ${m.other.name} (${lv})`).not.toMatch(/cadence|strongest ending|tension/i);
      for (const m of r.leads) expect(`${m.term} ${plainTerm(m.term)}`, `${k.keyName} ${m.other.name} → ${c.name} (${lv})`).not.toMatch(/dominant|tension chord/i);
    }
    // the plain V, V7, V6 and Vadd9 keep them
    const C = KEYS[0];
    for (const s of ['G', 'G7', 'G6', 'Gadd9']) expect(readIn(read(s), C, 'intermediate').goes.some(m => m.other.name === 'C' && /cadence/i.test(m.term)), s).toBe(true);
  });
  it('an applied ii–V is named by its root motion, which is true of it: the root falls a 5th', () => {
    const C = KEYS[0], r = readIn(read('G°'), C, 'beginner'), row = r.goes.find(m => m.other.name === 'C');
    if (row) { expect(plainTerm(row.term, true)).not.toMatch(/tension chord/); expect((pcOf('C') - pcOf('G') + 12) % 12).toBe(5); }
    expect(plainTerm('Minor ii–V, applied')).toBe('Falls a 5th: a strong, natural move');
    expect(plainTerm('Minor ii–V')).toBe('The run-up to the tension chord');
  });
});

// RR5.11 (RSA5–RSA10, RSA12–RSA15, RSA19): each Beginner name is true of the row it is on, checked by the notes
import { plainJob, plainMove } from '../src/view/plainWords';
describe('Beginner’s move names, each true of its row (RR5.11)', () => {
  const pc = (ns: string[]) => new Set(ns.map(pcOf));
  const rootOf = (n: string) => n.match(/^[A-G](?:𝄪|𝄫|♯♯|♭♭|[♯♭])?/)![0];
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five'];
  it('in all 24 keys, every row of every chord type on every root', () => {
    const bad = new Set<string>(); let rows = 0;
    const no = (cond: boolean, why: string) => { if (!cond) bad.add(why); };
    for (const k of KEYS) for (const root of ROOTS) for (const t of CHORD_TYPES) {
      let c: TypedChord; try { c = read(root + t.sym); } catch { continue; }
      const r = readIn(c, k, 'beginner');
      for (const m of [...r.goes, ...r.leads, ...r.smooth, ...r.steps, ...r.rare, ...r.chroma, ...r.subs]) {
        rows++;
        const out = m.dir === 'out', from = out ? c.name : m.other.name, to = out ? m.other.name : c.name;
        const fn = out ? c.notes : m.other.notes, tn = out ? m.other.notes : c.notes;
        const name = plainMove(m.term, !!(m.landsHome ?? m.home), { dir: m.dir, from, to, fromNotes: fn, toNotes: tn, tonic: k.key.tonic });
        const fp = pc(fn), tp = pc(tn), shared = [...tp].filter(x => fp.has(x)).length;
        const gone = [...fp].filter(x => !tp.has(x)), come = [...tp].filter(x => !fp.has(x));
        const rise = (pcOf(rootOf(to)) - pcOf(rootOf(from)) + 12) % 12, at = `${k.keyName}: ${from} → ${to} "${name}" (${m.term})`;
        no(!jargon(name).length, `jargon: ${at}`);
        // "step": a half or a whole step, and only where one is
        const STEP: [RegExp, (() => boolean)][] = [
          [/Up a half step/, () => rise === 1], [/Up a whole step/, () => rise === 2], [/Down a half step/, () => rise === 11],
          [/Down a whole step/, () => rise === 10], [/^Steps up into/, () => rise === 1], [/steps up instead/, () => rise === 1 || rise === 2],
          [/from a step below/, () => rise === 2], [/from a half step above/, () => rise === 11],
          [/Every note moves a step/, () => [...fp].every(f => [...tp].some(x => [1, 2, 10, 11].includes((x - f + 12) % 12)))],
          [/One note moves a half step/, () => gone.length === 1 && come.length === 1 && [1, 11].includes((come[0] - gone[0] + 12) % 12)],
        ];
        if (/\bsteps?\b/i.test(name)) { const s = STEP.find(([re]) => re.test(name)); no(!!s && s[1](), `step: ${at}`); }
        if (/Falls a 5th/.test(name)) no(rise === 5, `5th: ${at}`);
        if (/Rises a 5th/.test(name)) no(rise === 7, `5th up: ${at}`);
        if (/Up a 4th/.test(name)) no(rise === 5, `4th: ${at}`);
        const cnt = name.match(/\b(no|one|two|three|four|five) notes shared/);
        if (cnt) no(WORD.indexOf(cnt[1]) === shared, `count: ${at}`);
        if (/Swap one note/.test(name)) no(gone.length === 1 && come.length === 1, `swap: ${at}`);
        if (/most notes shared/.test(name)) no(shared * 2 > Math.max(fp.size, tp.size), `most: ${at}`);
        if (/borrowed from the minor/.test(name)) { const nm = [0, 2, 3, 5, 7, 8, 10].map(s => (pcOf(k.key.tonic) + s) % 12); no([...tp].every(x => nm.includes(x)), `borrowed: ${at}`); }
        if (/Surprise: you expect home and get/.test(name)) no(name.endsWith(`get ${to} instead`), `deceptive: ${at}`);
        if (/sounds like home/.test(name)) bad.add(`deceptive says home: ${at}`);
        if (/a note left hanging/.test(name)) no(/sus/.test(to) && !/sus/.test(from), `sus in: ${at}`);
        if (/A held note settles/.test(name)) no(/sus/.test(from), `sus out: ${at}`);
        if (/’s own pull chord/.test(name) && !/^Its/.test(name)) no(name === `${from} is ${to}’s own pull chord` && rise === 5 && fp.has((pcOf(rootOf(from)) + 4) % 12), `pull: ${at}`);
        if (/^(Almost home|A darker chord|A passing chord)/.test(name)) bad.add(`names a chord, not a move: ${at}`);
        if (/rock way home/.test(name)) no(!/^[A-G][♯♭]?7$/.test(from), `backdoor: ${at}`);   // (a dominant ♭VII7 is the jazz backdoor)
        no(!/\b(V–IV–I|voice)\b/.test(name), `wording: ${at}`);
      }
      // the job line: no empty line; a minor key's VII7 points at the relative major; "V of" names its target
      if (r.job) {
        const line = plainJob(r.job, c, k.key);
        no(!jargon(line).length, `jargon in job: ${k.keyName} ${c.name}: ${line}`);
        no(!/^(V of|Close by)/.test(line), `heading: ${k.keyName} ${c.name}: ${line}`);
        const pull = line.match(/^The pull chord of (\S+):/);
        if (pull) no((pcOf(c.root) - pcOf(rootOf(pull[1])) + 12) % 12 === 7, `pull of: ${k.keyName} ${c.name}: ${line}`);
        if (k.key.kind === 'm' && r.job.inside && r.job.core === 'VII' && c.formula.includes('3') && c.formula.includes('♭7'))
          no(line === `The tension chord of ${spellUp(k.key.tonic, 2, 3)}, the relative major: it pulls there, not home.`, `VII7: ${k.keyName} ${c.name}: ${line}`);
      }
      // a sus chord's resolution is not listed twice
      const twice = r.steps.filter(s => r.goes.some(g => pcOf(g.other.root) === pcOf(s.other.root) && g.other.name.slice(g.other.root.length) === s.other.name.slice(s.other.root.length)));
      no(!twice.length, `twice: ${k.keyName} ${c.name}: ${twice.map(x => x.other.name)}`);
    }
    expect([...bad].slice(0, 30)).toEqual([]);
    expect(rows).toBeGreaterThan(5000);
  }, 120_000);
  it('the examples the review gave', () => {
    const A = KEYS.find(k => k.keyName === 'A minor')!, C = KEYS[0];
    const job = (k: ChordCtx, n: string) => plainJob(readIn(read(n), k, 'beginner').job!, read(n), k.key);
    expect(job(A, 'G7')).toBe('The tension chord of C, the relative major: it pulls there, not home.');
    expect(job(A, 'G')).toBe('Leans toward home, more softly than the major chord on the 5th.');
    expect(job(C, 'E')).toBe('The pull chord of Am: it borrows a note from outside the key.');
    expect(readIn(read('Am7'), A, 'beginner').job!.isHome).toBe(true);
    const e = (from: string, to: string) => ({ dir: 'out' as const, from, to, fromNotes: read(from).notes, toNotes: read(to).notes, tonic: 'C' });
    expect(plainMove('Suspension', false, e('C7', 'C7sus4'))).toBe('The 3rd lifts: a note left hanging');
    expect(plainMove('Suspension', true, e('Csus4', 'C'))).toBe('A held note settles');
    expect(plainMove('Deceptive cadence', false, e('G7', 'Am'))).toBe('Surprise: you expect home and get Am instead');
    expect(plainMove('relative step', false, e('Am', 'Fmaj7'))).toBe('A close neighbor: three notes shared');
    expect(plainMove('Secondary dominant', false, e('C7', 'F'))).toBe('C7 is F’s own pull chord');
  });
});

// Decision 19 (RSA11): Beginner's degree words count the root as the map counts its notes, against the major scale
import { plainDegree } from '../src/view/plainWords';
import { keyDegree } from '../src/view/homeMap';
import { chordNotes, numeralOf } from '../src/view/transitions';
describe('Beginner’s degree words match the map’s note numbers (decision 19, RSA11)', () => {
  it('in all 24 keys, for each of the key’s chords: the number in the words is the map’s number for its root', () => {
    for (const k of KEYS) {
      const t = k.key.tonic, r = pcOf(t);
      const chords: [string, '' | 'm' | '°'][] = k.key.kind
        ? [[t, 'm'], [spellUp(t, 1, 2), '°'], [spellUp(t, 2, 3), ''], [spellUp(t, 3, 5), 'm'], [spellUp(t, 4, 7), 'm'], [spellUp(t, 4, 7), ''], [spellUp(t, 5, 8), ''], [spellUp(t, 6, 10), ''], [spellUp(t, 6, 11), '°']]
        : [[t, ''], [spellUp(t, 1, 2), 'm'], [spellUp(t, 2, 4), 'm'], [spellUp(t, 3, 5), ''], [spellUp(t, 4, 7), ''], [spellUp(t, 5, 9), 'm'], [spellUp(t, 6, 11), '°'], [spellUp(t, 6, 10), '']];
      for (const [root, q] of chords) {
        const num = numeralOf(k.key, root, q), w = plainDegree(num, root, k.key), map = keyDegree(root, pcOf(root), r, k.key.kind);
        const said = w.match(/^the (\S+) chord$/)?.[1] ?? w.match(/^the chord on the (\S+)$/)?.[1];
        if (map === '7') expect(w, `${k.keyName} ${root}${q}`).toBe(k.key.kind ? 'the chord on the raised 7th' : 'the chord on the 7th degree');
        else expect(said, `${k.keyName} ${root}${q} (${num}): "${w}", the map says ${map}`).toBe(map);
        expect(chordNotes(root, q === '°' ? '°' : q).length).toBe(3);
      }
    }
  });
  it('A minor and C major, as the review read them', () => {
    const A = { tonic: 'A', kind: 'm' as const }, C = { tonic: 'C', kind: '' as const };
    expect(['C', 'F', 'G', 'G♯', 'D'].map((x, i) => plainDegree(['III', 'VI', 'VII', 'vii°', 'iv'][i], x, A)))
      .toEqual(['the ♭3 chord', 'the ♭6 chord', 'the chord on the ♭7', 'the chord on the raised 7th', 'the 4 chord']);
    expect(['F', 'B', 'B♭', 'A♭', 'D♭'].map((x, i) => plainDegree(['IV', 'vii°', '♭VII', '♭VI', '♭II'][i], x, C)))
      .toEqual(['the 4 chord', 'the chord on the 7th degree', 'the chord on the ♭7', 'the ♭6 chord', 'the ♭2 chord']);
  });
});
