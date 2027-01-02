// @vitest-environment happy-dom
// The knowledge base is the book (decision 39, F38; KB-11, KB-12): every link in the app lands on a section of the
// book or a term's entry in the lookup; a section's address opens it, revealing a folded level section; the explorer
// lists every chapter the build shows, the open chapter's sections, and the lookup; the search finds sections; Back
// returns. Section ids are unique within their chapter.
import { beforeEach, describe, expect, it } from 'vitest';
import { CHAPTERS, LINK, allBlocks, readLink } from '../src/book/book';
import { duplicateIds, hiddenAt, landAt, readAddress, sectionsOf, storyAt } from '../src/book/sections';
import { ARTICLES } from '../src/view/kbData';
import '../src/view/kbBodies';
import { INFO } from '../src/view/infoFacts';
import { MAP_TIPS, NECK_TIPS } from '../src/view/tips';
import { GUIDE_LINKS, GUIDE_PLACES } from '../src/view/guide';
import { renderBluesBasics, renderBluesNote } from '../src/view/bluesPanel';
import { renderKeyBasics } from '../src/view/keyBasics';
import { close, find, kbAt, open, resolve, setBook } from '../src/view/kb';

const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;

/** every article id the app links to: the ⓘ (INFO), the tips, the help cards, the panels' terms (computed in every
 *  key and at every level), and the [[links]] in the articles and the chapters */
function linkedIds(): Map<string, string> {
  const ids = new Map<string, string>();
  const add = (id: string, from: string) => { if (!ids.has(id)) ids.set(id, from); };
  for (const k of Object.keys(INFO)) add(k, 'ⓘ');
  for (const t of [...MAP_TIPS, ...NECK_TIPS]) if (t.kb) add(t.kb, 'tip');
  for (const id of GUIDE_LINKS) add(id, 'help card');
  const box = document.createElement('div');
  const harvest = (where: string) => { for (const el of box.querySelectorAll<HTMLElement>('[data-kb]')) add(el.dataset.kb!, where); };
  for (const r of ROOTS) for (const minor of [false, true]) { renderKeyBasics(box, r, { name: r, minor }); harvest(`key basics, ${r}${minor ? 'm' : ''}`); }
  for (const r of ROOTS) {
    renderBluesBasics(box, { root: r, chord: null }); harvest(`blues basics, ${r}`);
    for (const n of ROOTS) for (const lv of LEVELS) { renderBluesNote(box, r, n, undefined, () => {}, lv); harvest(`blues note ${n} in ${r}, ${lv}`); }
  }
  for (const a of ARTICLES.values()) for (const m of a.body.matchAll(LINK)) { const l = readLink(m[1]); if (l.to === 'article') add(l.id, `article ${a.id}`); }
  for (const c of CHAPTERS) for (const b of allBlocks(c.blocks)) if (b.kind === 'md') for (const m of b.text.matchAll(LINK)) { const l = readLink(m[1]); if (l.to === 'article') add(l.id, c.id); }
  return ids;
}

describe('the knowledge base is the book: every link lands', () => {
  it('every article id the app links to resolves to a section of a chapter or to its entry in the lookup; none is dead', () => {
    const ids = linkedIds(), dead: string[] = [], homeless: string[] = [];
    expect(ids.size).toBeGreaterThan(40);
    for (const [id, from] of ids) {
      const to = resolve(id), r = readAddress(to.replace(/^entry:.*/, ''));
      if (to.startsWith('entry:')) { if (ARTICLES.has(to.slice(6))) homeless.push(id); else dead.push(`${id} (${from})`); continue; }
      if (!r) { dead.push(`${id} (${from}) → "${to}"`); continue; }
      const c = CHAPTERS.find(x => x.id === r.page);
      if (!c || (r.section && !sectionsOf(c).some(s => s.id === r.section))) dead.push(`${id} (${from}) → ${to}`);
    }
    expect(dead).toEqual([]);
    if (homeless.length) console.info(`kb-is-book: ${homeless.length} linked articles no chapter absorbs yet (they open as their entry): ${homeless.sort().join(', ')}`);
  });
  it('every place a help card opens is a section every level shows (F399)', () => {
    expect(GUIDE_PLACES.length).toBeGreaterThan(0); for (const [at] of GUIDE_PLACES) { const r = readAddress(at)!, c = CHAPTERS.find(x => x.id === r.page)!; expect(sectionsOf(c).map(s => s.id)).toContain(r.section); for (const lv of LEVELS) expect(landAt(c, r.section!, lv)).toBe(r.section); }
  });
  it('every article a chapter absorbs names a section that is in that chapter', () => {
    for (const c of CHAPTERS) for (const [a, sec] of Object.entries(c.absorbAt))
      expect(sectionsOf(c).map(s => s.id), `${c.id}: ${a}@${sec}`).toContain(sec);
    for (const c of CHAPTERS) for (const a of c.absorbs) if (ARTICLES.has(a)) expect(storyAt(a)?.chapter.id, a).toBe(c.id);
  });
  it('every section id is unique within its chapter', () => {
    for (const c of CHAPTERS) expect(duplicateIds(c), c.id).toEqual([]);
    for (const c of CHAPTERS) for (const s of sectionsOf(c)) expect(s.id, `${c.id}: "${s.title}"`).toMatch(/^[a-z0-9][\w-]*$/);
  });
});

describe('the knowledge base is the book: the drawer', () => {
  beforeEach(() => { close(); });
  const page = () => document.querySelector('.kb-page') as HTMLElement;
  const explorer = () => document.querySelector('.kb-list') as HTMLElement;

  it('an article lands on its section; a deep link into a section the level hides lands just before it (F65), one it shows is revealed', () => {
    open('harmonics');
    expect(kbAt()).toBe(resolve('harmonics'));
    expect(kbAt()).toMatch(/^book:ch01#/);
    expect(page().querySelector(`[data-sec="${kbAt().split('#')[1]}"]`)).not.toBeNull();
    // an Intermediate section: hidden at Beginner, where a link to it lands on the section before it the level shows
    const c = CHAPTERS.find(x => sectionsOf(x).some(s => s.mark === 'intermediate'))!, s = sectionsOf(c).find(x => x.mark === 'intermediate')!;
    setBook({ level: () => 'beginner', show: () => {} });
    close(); open(`book:${c.id}#${s.id}`);
    expect(page().querySelector(`details[data-sec="${s.id}"]`)).toBeNull();
    expect(kbAt()).toBe(`book:${c.id}` + (landAt(c, s.id, 'beginner') ? '#' + landAt(c, s.id, 'beginner') : ''));
    // at Intermediate it is drawn, open, and lit
    setBook({ level: () => 'intermediate', show: () => {} });
    close(); open(`book:${c.id}#${s.id}`);
    const d = page().querySelector(`details[data-sec="${s.id}"]`) as HTMLDetailsElement;
    expect(d).not.toBeNull(); expect(d.open).toBe(true);
    expect(d.classList.contains('kb-flash')).toBe(true);
  });
  it('the explorer lists every chapter the build shows, the open chapter’s sections, and the lookup', () => {
    open('');   // the start page (a bare open() returns to where the reader left the book, F61)
    const listed = [...explorer().querySelectorAll<HTMLElement>('button.kb-ch[data-chapter]')].map(b => b.dataset.chapter);
    for (const c of CHAPTERS) expect(listed, c.id).toContain(c.id);
    expect(explorer().querySelectorAll('.kb-sec').length).toBe(0);
    (explorer().querySelector('button[data-chapter="ch01"]') as HTMLButtonElement).click();
    const secs = [...explorer().querySelectorAll<HTMLElement>('.kb-sec')].map(b => b.dataset.sec);
    expect(secs.length).toBeGreaterThan(2);
    const ch01 = CHAPTERS.find(c => c.id === 'ch01')!, hid = hiddenAt(ch01, 'intermediate');   // (what the level hides is not listed, F65)
    expect(secs).toEqual(sectionsOf(ch01).filter(s => (!s.inside || s.kind === 'section') && !hid.has(s.id)).map(s => s.id));
    expect(explorer().textContent).toMatch(/Reading the symbols.*The intervals at a glance.*The A–Z of terms/);
  });
  it('the A–Z: each article as its card, leading to its section of the book (or its own entry)', () => {
    open('book:terms#harmonics');
    const cards = page().querySelectorAll('.kb-card');
    expect(cards.length).toBe(ARTICLES.size);
    const h = page().querySelector('.kb-card[data-term="harmonics"]')!;
    expect(h.textContent).toContain('Read it in the book: Chapter 1');
    (h.querySelector('a') as HTMLAnchorElement).click();
    expect(kbAt()).toBe(resolve('harmonics'));
    expect(explorer().querySelectorAll('.kb-item[data-term]').length).toBe(0);   // (the A–Z's list folds away with it)
  });
  it('the search finds a section, a chapter and a term; Back returns', () => {
    const hits = find('harmonic cents');
    expect(hits.some(h => /^book:ch\d\d#/.test(h.go))).toBe(true);
    open('book:ch01'); open('book:symbols#cent');
    expect(page().querySelector('tr[data-term="cent"]')).not.toBeNull();
    (document.querySelector('aside.kb button[aria-label=Back]') as HTMLButtonElement).click();
    expect(kbAt()).toMatch(/^book:ch01/);
  });
});

describe('a link to a video elsewhere (F41)', async () => {
  const { markdown } = await import('../src/view/kb');
  it('[text](https://…) opens in a new tab, marked by a drawn play mark; anything not https stays text', () => {
    const p = markdown('**Watch it played:** [Playing scales in 3rds](https://www.youtube.com/watch?v=RmX9fmw96o4), a scale.')[0] as HTMLElement;
    const a = p.querySelector('a.kb-ext') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('https://www.youtube.com/watch?v=RmX9fmw96o4');
    expect(a.target).toBe('_blank');
    expect(a.rel).toContain('noopener');
    expect(a.querySelector('svg.kb-ext-mark')).not.toBeNull();
    expect(a.textContent).toBe('Playing scales in 3rds');
    const q = markdown('[bad](http://example.com) and [x](javascript:alert(1))')[0] as HTMLElement;
    expect(q.querySelector('a')).toBeNull();
  });
  it('the chapter on 6ths, 3rds and slash chords (split from Chapter 18, F60) links the three videos Zahid picked', () => {
    const c = CHAPTERS.find(x => x.id === 'ch23')!;
    const urls = allBlocks(c.blocks).flatMap(b => b.kind === 'md' ? [...b.text.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m => m[1]) : []);
    expect(urls).toEqual(['https://www.youtube.com/watch?v=5RpKauRUrCc', 'https://www.youtube.com/watch?v=RmX9fmw96o4', 'https://www.youtube.com/shorts/K8MAPZJamJY']);
  });
});
