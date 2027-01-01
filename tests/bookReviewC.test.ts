// @vitest-environment happy-dom
// Review RR7.1 round 3, pass C (audits/review-rr7r3-c.md): Chapters 9, 10, 11 and Breakout A. What a control says is
// read from the figure and compared with what the key gives; what the text states is compared with the text as written.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from '../src/book/tuning';
import { program, type Step } from '../src/book/listen';
import { homeRound, homesOf } from '../src/book/figures/keyMaps';
import { RATIO_PRESETS, offPlanks, ratioPlatform, shownPlatform } from '../src/book/figures/platformTwo';
import { CIRCLE_ROW } from '../src/book/listenTwo';
import { ringMarks } from '../src/book/figures/circleStrip';
import { partTwo } from '../src/book/figures/partTwo';
import { BookState } from '../src/book/figures/state';
import { scaleOf } from '../src/book/keyTheory';
import { pcOf } from '../src/models/note';

const text = (file: string) => readFileSync(`src/book/${file}`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const CH10 = text('ch10-the-chords-between.md'), CH11 = text('ch11-home-away-and-the-pull-back.md'), BRA = text('brA-the-circle-of-fifths.md');
const say = (el: Element) => el.querySelector('.book-readout')!.textContent;

describe('RR3C2 (High): the two-homes button is named by the numerals of the chords it plays', () => {
  it('in every major key and its relative minor the label is the key’s own numerals for the chords on 1, 4, 5, 1', () => {
    for (const key of ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F']) {
      const h = homesOf(key);
      for (const [home, seven] of Object.entries(h.seven)) {
        const r = homeRound(seven), minor = home.endsWith('m'), sc = scaleOf(home);
        expect(r.label, home).toBe(minor ? 'Play i–iv–v–i' : 'Play I–IV–V–I');
        // a small numeral for a minor chord, a capital for a major one: the label never calls a minor chord "I"
        r.names.forEach((n, i) => expect(/m$/.test(n), `${home} ${n}`).toBe(r.numerals[i] === r.numerals[i].toLowerCase()));
        expect(r.names.map(n => pcOf(n.replace(/m$/, ''))), home).toEqual([0, 3, 4, 0].map(d => pcOf(sc[d])));
      }
    }
  });
  it('in the figure the label follows the switch, and what it plays is what it says', () => {
    const heard: Step[][] = [], st = new BookState();
    st.voice = (steps: Step[]) => { heard.push(steps); return { stop() {}, mask() {}, sounding: false }; };
    const el = partTwo('two-homes', st, { key: 'C' }, 'intermediate', 'ch10') as HTMLElement; document.body.append(el);
    const play = el.querySelector<HTMLButtonElement>('.book-btn-play')!, to = (k: string) => el.querySelector<HTMLButtonElement>(`.book-seg button[data-v="${k}"]`)!.click();
    expect(play.textContent).toBe('Play I–IV–V–I');
    to('Am'); expect(play.textContent).toBe('Play i–iv–v–i');
    play.click(); expect(heard.at(-1)!.map(s => s.label!.split(':')[0])).toEqual(['Am', 'Dm', 'Em', 'Am']); expect(say(el)).toBe('Am, Dm, Em, Am: home is A minor.');
    to('C'); expect(play.textContent).toBe('Play I–IV–V–I'); expect(play.getAttribute('aria-pressed')).toBe('false');
    play.click(); expect(heard.at(-1)!.map(s => s.label!.split(':')[0])).toEqual(['C', 'F', 'G', 'C']);
    st.dispose(); el.remove();
  });
});

describe('RR3C1: the platform figure draws the key’s F against G’s plank 7', () => {
  const pre = RATIO_PRESETS.diminished, v = (id: string) => pre.variants.find(x => x.id === id)!;
  it('the key’s F stays on G’s platform, 27.3¢ above plank 7; the fret’s, 31.2¢; the chord’s own platform is still found', () => {
    for (const id of ['h7', 'key', 'fret']) { const p = shownPlatform(pre, v(id)); expect(p.planks, id).toEqual([5, 6, 7]); expect(p.base).toBeCloseTo(98, 2); }
    expect(offPlanks(pre, v('h7'))).toEqual([]);
    const k = offPlanks(pre, v('key')), f = offPlanks(pre, v('fret'));
    expect(k.map(x => [x.who, x.name, x.plank, x.cents.toFixed(1)])).toEqual([['The key’s', 'F', 7, T.ct(64 / 63).toFixed(1)]]);
    expect(f.map(x => [x.who, x.name, x.plank, x.cents.toFixed(1)])).toEqual([['The fret’s', 'F', 7, '31.2']]);
    expect(ratioPlatform(pre, v('key')).planks).toEqual([45, 54, 64]);
  });
  it('the figure says so at every level, and the chapter’s numbers are the figure’s', () => {
    const st = new BookState(); st.voice = () => ({ stop() {}, mask() {}, sounding: false });
    for (const level of ['beginner', 'intermediate', 'advanced'] as const) {
      const el = partTwo('platform', st, { preset: 'diminished' }, level, 'ch10') as HTMLElement; document.body.append(el);
      const pick = (id: string) => el.querySelector<HTMLButtonElement>(`.book-seg button[data-v="${id}"]`)!.click();
      expect(say(el)).toBe('Planks 5 : 6 : 7 of 98.00 Hz (folded 5 : 3 : 7).');
      pick('key'); expect(say(el)).toBe('Planks 5 : 6 : 7 of 98.00 Hz (folded 5 : 3 : 7). The key’s F is 27.3¢ above plank 7.');
      expect(el.querySelector('[data-plank="45"]'), level).toBeNull();
      pick('frets'); expect(say(el)).toBe('On the frets: B 13.7¢ above plank 5, D 2.0¢ below plank 6, F 31.2¢ above plank 7.');
      pick('pure'); pick('fret'); expect(say(el)).toBe('Planks 5 : 6 : 7 of 98.00 Hz (folded 5 : 3 : 7). The fret’s F is 31.2¢ above plank 7.');
      // "Find the platform" still finds the three notes' own, the Advanced section's second reading
      pick('key'); [...el.querySelectorAll<HTMLButtonElement>('.book-btn')].find(b => b.textContent === 'Find the platform')!.click();
      expect(say(el)).toContain('The notes stand on planks 45 : 54 : 64.');
      el.remove();
    }
    st.dispose();
    const key = offPlanks(pre, v('key'))[0].cents.toFixed(1), fret = offPlanks(pre, v('fret'))[0].cents.toFixed(1);
    expect(CH10).toContain(`the key's 4, ${key}¢ above harmonic 7 (64/63)`); expect(CH10).toContain(`${fret}¢ above harmonic 7 |`);
    expect(CH11).toContain(`The key's own F is ${key}¢ above G's harmonic 7, and the fret's F is ${fret}¢ above it`);
    expect(CH10).not.toContain('Plank 7 is drawn where');
  });
});

describe('RR3C3: the row of 5ths is spelled as the app’s circle spells it', () => {
  it('sharps as far as F♯, flats from D♭: every name is its fret’s, and the text and the sound say the same row', () => {
    expect(CIRCLE_ROW.join(' ')).toBe('C G D A E B F♯ D♭ A♭ E♭ B♭ F C');
    CIRCLE_ROW.forEach((n, k) => expect(pcOf(n), n).toBe((7 * k) % 12));
    expect(BRA).toContain(`**${CIRCLE_ROW.join(' ')}**`);
    const steps = program('around-the-circle');
    expect(steps.slice(0, 13).map(s => s.label!.split(':')[0])).toEqual(CIRCLE_ROW.map(n => n + 4));
    expect(ringMarks(steps.slice(0, 13)).map(m => m.name.replace(/\d$/, ''))).toEqual(CIRCLE_ROW);
    // a 5th by name at every step but the one where the names change sides, which the text says
    const L = 'FCGDAEB', byName = CIRCLE_ROW.slice(0, 12).map((n, k) => (L.indexOf(CIRCLE_ROW[k + 1][0]) - L.indexOf(n[0]) + 7) % 7 === 1);
    expect(byName.flatMap((ok, k) => (ok ? [] : [CIRCLE_ROW[k]]))).toEqual(['F♯']);
    expect(BRA).toContain('At F♯ the names change sides');
    expect(BRA).not.toMatch(/C♯ G♯ D♯ A♯ F\b/);
  });
});

describe('RR3C4 to RR3C6: what the text no longer says', () => {
  it('the circle’s outline and red band are said to need Scale boundary', () => {
    expect(BRA).toContain('Turn on **Scale boundary** as well'); expect(BRA).toContain('With Scale boundary on, the key\'s diminished chord is the red band');
    expect(BRA).not.toContain('straight red line on the right');
  });
  it('home is not defined as a fused chord; the blues’ home 7th is one explanation and practice', () => {
    expect(CH11).not.toContain('Rest is a fused chord'); expect(CH11).not.toContain('there fusion wins');
    expect(CH11).toContain('{practice} What makes that chord home is that the music keeps returning to it.');
    expect(CH11).toContain('That it is home is the blues\' own practice');
  });
});
