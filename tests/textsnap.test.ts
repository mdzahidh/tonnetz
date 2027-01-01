// The text snapshot of the ⓘ popups and the tips: every popup's answer and its fact on screen, in all 24 keys at the
// three levels (no chord, then the key's home chord picked), and every tip as each level reads it. With the panels'
// snapshot (tests/panels.test.ts) it holds what users read: a change to the words fails until it is accepted on
// purpose (npx vitest run -u tests/textsnap.test.ts), and the file's diff is the change, seen in the commit.
import { HOMES } from './homes';
import { describe, expect, it } from 'vitest';
import { INFO, type InfoContext } from '../src/view/infoFacts';
import { article } from '../src/view/kbData';
import '../src/view/kbBodies';
import { homeMap, shownTriad } from '../src/view/homeMap';
import { tonicName } from '../src/models/scales';
import { MAP_TIPS, NECK_TIPS, tipFits, tipText } from '../src/view/tips';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
describe('the text snapshot: popups and tips', () => {
  it('every popup’s answer and fact, in all 24 keys at the three levels', async () => {
    // the one-line answers, once a level (they do not depend on the key)
    const out: string[] = LEVELS.flatMap(lv => [`### answers (${lv})`, ...Object.entries(INFO).map(([id, e]) =>
      `${id}: ${(lv === 'beginner' ? e.plain?.lead : undefined) ?? article(id)?.summary ?? ''}`)]);
    // the facts, which do
    for (const [r, k] of HOMES) {
      const tonic = tonicName(r, k), m = homeMap(r, k), home = m.triangles.find(t => t.home)!;
      for (const lv of LEVELS) for (const sel of [null, shownTriad(home, r, k)]) {
        const c: InfoContext = { home: [r, k], homeName: tonic + k, keyName: `${tonic} ${k ? 'minor' : 'major'}`, rows: m.neighbourhood, sel, selRow: sel ? home.row : null, level: lv };
        out.push(`### ${c.keyName} (${lv})${sel ? ', home chord picked' : ''}`);
        for (const [id, e] of Object.entries(INFO)) {
          const p = lv === 'beginner' ? e.plain : undefined;
          let fact = ''; try { fact = p?.fact ? p.fact(c) : e.fact(c); } catch (x) { fact = `ERROR ${String(x)}`; }
          if (fact) out.push(`${id}: ${fact}`);
        }
      }
    }
    await expect(out.join('\n') + '\n').toMatchFileSnapshot('../snapshots/popups.txt');
  });
  it('every tip, as each level reads it', async () => {
    const out = LEVELS.flatMap(lv => [`### ${lv}`, ...[...MAP_TIPS, ...NECK_TIPS].filter(t => tipFits(t, lv)).map(t => `${t.view} ${t.kind}: ${tipText(t, lv)}`)]);
    await expect(out.join('\n') + '\n').toMatchFileSnapshot('../snapshots/tips.txt');
  });
});
