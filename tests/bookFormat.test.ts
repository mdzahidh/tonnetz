// @vitest-environment happy-dom
// The book's source format (docs/BOOK_FORMAT.md, decisions 33–34): every directive parses as the format says; a
// level shows its sections and hides those above it (F65), the math at Advanced as the reader last left it; every link,
// term and figure in the written chapters resolves; the contents lists every chapter planned.
import { beforeEach, describe, expect, it } from 'vitest';
import { ALL_CHAPTERS, CHAPTERS, DRAFT_CHAPTERS, FIGURES, LINK, LISTENS, allBlocks, chapterNo, entry, frontMatter, linksOf, loadChapter, marksOf, parseChapter, readLink, startsOpen, unbuilt, type Block, type Chapter } from '../src/book/book';
import { CONTENTS, START_HERE, TOUR } from '../src/book/contents';
import { SYMBOLS, clashes, parseSymbols, term } from '../src/book/lookup';
import { renderChapter } from '../src/book/render';
import { hiddenAt, landAt, shownAt, storyAt, sectionsOf } from '../src/book/sections';
import { ARTICLES, DRAFTS } from '../src/view/kbData';
import '../src/view/kbBodies';

const doc = (body: string, meta = '') => `---\nid: ch99\ntitle: A test\n${meta}---\n${body}\n`;
const only = <K extends Block['kind']>(bs: Block[], k: K) => allBlocks(bs).filter((b): b is Extract<Block, { kind: K }> => b.kind === k);

describe('the book format: the front matter', () => {
  it('reads lists inline and as items, and drops comments', () => {
    const m = frontMatter('id: ch03\npart: "I · Why notes agree"\nneeds: [ch01, ch02]            # You\'ll need\nafter:                          # After this you can\n  - hear the open E chord as one note\'s harmonics\n  - name the virtual root\nterms: [fusion, virtual-pitch]\nabsorbs: [harmonics]');
    expect(m).toEqual({ id: 'ch03', part: 'I · Why notes agree', needs: '[ch01, ch02]', after: ['hear the open E chord as one note\'s harmonics', 'name the virtual root'], terms: '[fusion, virtual-pitch]', absorbs: '[harmonics]' });
    const c = parseChapter(doc('Text.', 'needs: [ch01, ch02]\nafter:\n  - one thing\n  - another\nterms: [fusion, virtual-pitch]\nabsorbs: [harmonics]\nnext: ch04\n'));
    expect([c.needs, c.after, c.terms, c.absorbs, c.next]).toEqual([['ch01', 'ch02'], ['one thing', 'another'], ['fusion', 'virtual-pitch'], ['harmonics'], 'ch04']);
    expect(parseChapter(doc('x', 'absorbs: harmonics, cents\n')).absorbs).toEqual(['harmonics', 'cents']);
    expect(() => parseChapter('no front matter')).toThrow(/front matter/);
  });
});

describe('the book format: the body', () => {
  it('a marked section: its mark, heading and teaser, its own blocks, in the flow', () => {
    const c = parseChapter(doc('## The story\n\nStory.\n\n:::intermediate A pure fifth, in numbers | Why does 3 : 2 sound so settled?\nDeeper.\n\n::listen solo-3 "Hear it"\n  > A caption.\n:::\n\nMore story.\n\n:::advanced Deep | Is it the ear?\nx\n:::\n\n:::math The proof | Why is it exact?\ny\n:::'));
    expect(c.blocks.map(b => b.kind)).toEqual(['md', 'section', 'md', 'section', 'section']);
    const [i, a, m] = only(c.blocks, 'section');
    expect([i.mark, i.title, i.teaser]).toEqual(['intermediate', 'A pure fifth, in numbers', 'Why does 3 : 2 sound so settled?']);
    expect(i.blocks.map(b => b.kind)).toEqual(['md', 'listen']);
    expect([a.mark, m.mark, m.teaser]).toEqual(['advanced', 'math', 'Why is it exact?']);
    expect([...marksOf(c)].sort()).toEqual(['advanced', 'intermediate', 'math']);
    expect(() => parseChapter(doc(':::expert X | Y?\nx\n:::'))).toThrow(/unknown section/);
    expect(() => parseChapter(doc(':::advanced X | Y?\nx'))).toThrow(/not closed/);
  });
  it('the three kinds of statement: a labeled paragraph is a block of its own; an unknown label is an error', () => {
    const c = parseChapter(doc('Plain one.\n\n{worked out} Derived: 3/2.\n\n{hearing research} Measured.\n\n{practice} Players do.\n\nPlain two.'));
    expect(c.blocks.map(b => b.kind === 'md' && [b.claim ?? '', b.text])).toEqual([['', 'Plain one.'], ['worked out', 'Derived: 3/2.'], ['hearing research', 'Measured.'], ['practice', 'Players do.'], ['', 'Plain two.']]);
    expect(() => parseChapter(doc('{opinion} Mine.'))).toThrow(/unknown label/);
  });
  it('figures with their parameters, sounds, and "Show me" in the three views', () => {
    const c = parseChapter(doc('::figure string key=C start="1/2"\n  > Cap.\n\n::show map key=C chord=G7\n  > On the map.\n\n::show neck key=C chord=C\n  > On the neck.\n\n::show blues key=A\n  > The blues.'));
    const [f] = only(c.blocks, 'figure');
    expect([f.id, f.params, f.caption]).toEqual(['string', { key: 'C', start: '1/2' }, 'Cap.']);
    expect(only(c.blocks, 'show').map(s => [s.view, s.key, s.chord])).toEqual([['map', 'C', 'G7'], ['neck', 'C', 'C'], ['blues', 'A', '']]);
    // a figure or a sound not yet built parses, and makes its chapter a draft (decision 13)
    const fig = parseChapter(doc('::figure beats\n  > c')), snd = parseChapter(doc('::listen drone "Hear it"\n  > c'));
    expect([only(fig.blocks, 'figure')[0].id, fig.draft, snd.draft]).toEqual(['beats', true, true]);
    expect(c.draft).toBe(false); expect(parseChapter(doc('x', 'draft: true\n')).draft).toBe(true);
    expect(() => parseChapter(doc('::show map chord=G7\n  > c'))).toThrow(/needs a key/);
    expect(() => parseChapter(doc('::show neck key=C\n  > c'))).toThrow(/needs a chord/);
    expect(() => parseChapter(doc('::video string\n  > c'))).toThrow(/unknown directive/);
  });
  it('Worked example, Try it (kinds, level marks, a Show me) and Key terms (generated, so ignored)', () => {
    const c = parseChapter(doc([
      '## Worked example', '', 'One case: {nothing}.', '', ':::math Its numbers | Where does 1.5 come from?', '3/2', ':::', '',
      '## Try it', '', '- **Ear** Listen to the build-up.', '- **Neck** Chime the 12th fret,', '  then the 7th. *(Intermediate)*',
      '- **Map:** Find the A chord. *(Advanced)*', '::show map key=A chord=A', '  > It opens on A.', '',
      '## Key terms', '', 'anything', '', '## After', '', 'The end.'].join('\n')));
    expect(c.blocks.map(b => b.kind)).toEqual(['worked', 'try', 'md']);
    const [w] = only(c.blocks, 'worked'), [t] = only(c.blocks, 'try');
    expect(w.blocks.map(b => b.kind)).toEqual(['md', 'section']);
    expect(t.items.map(i => [i.mode, i.text, i.level, i.show?.chord ?? null])).toEqual([
      ['ear', 'Listen to the build-up.', null, null], ['neck', 'Chime the 12th fret, then the 7th.', 'intermediate', null], ['map', 'Find the A chord.', 'advanced', 'A']]);
    expect((c.blocks[2] as { text: string }).text).toBe('## After\n\nThe end.');
    expect(() => parseChapter(doc('## Try it\n\n- Listen.'))).toThrow(/begins \*\*Ear\*\*/);
  });
  it('the links: a chapter, a term, an article (and an article’s own [[id]])', () => {
    expect([readLink('ch05'), readLink('brA'), readLink('term:slash-chord'), readLink('kb:voicings'), readLink('cents')]).toEqual([
      { to: 'chapter', id: 'ch05' }, { to: 'chapter', id: 'brA' }, { to: 'term', id: 'slash-chord' }, { to: 'article', id: 'voicings' }, { to: 'article', id: 'cents' }]);
    const c = parseChapter(doc('See [[ch05]] and [[term:node|a node]].\n\n:::math M | Why [[kb:cents]]?\nx\n:::', 'needs: [ch01]\nterms: [node]\n'));
    expect(linksOf(c).map(l => `${l.to}:${l.id}`).sort()).toEqual(['article:cents', 'chapter:ch01', 'chapter:ch05', 'term:node', 'term:node'].sort());
  });
  it('symbols.md: groups of tables, as written; a row whose symbol ends {#id} is a term’s entry, its card read from its cells', () => {
    const s = parseSymbols('---\ntitle: Reading the symbols\n---\nFind a mark by its look.\n\n## On a note\n\n| Symbol | Read it | What it means | Example |\n|---|---|---|---|\n| ♯ {#sharp} | sharp | one fret higher | C♯ is one fret above C |\n| ♭ | flat | one fret lower | E♭ |\n\nOther conventions.\n\n## In numbers\n\n| Symbol | Read it | What it means |\n|---|---|---|\n| 3/2 {#ratio} | "three to two" | a ratio |');
    expect(s.title).toBe('Reading the symbols'); expect(s.intro).toBe('Find a mark by its look.');
    expect(s.groups.map(g => [g.title, g.entries.map(e => [e.id, e.symbol])])).toEqual([['On a note', [['sharp', '♯']]], ['In numbers', [['ratio', '3/2']]]]);
    expect(s.groups[0].entries[0].body).toBe('Read “sharp”. One fret higher. For example: C♯ is one fret above C.');
    expect(s.groups[1].entries[0].body).toBe('Read "three to two". A ratio.');
    expect(s.groups[0].body).toMatch(/^\| Symbol[\s\S]*\| ♭ \| flat[\s\S]*Other conventions\.$/);
    expect(() => parseSymbols('## G\n\n### ♯\nx')).toThrow(/table row/);
  });
  it('the symbols page in the app: its tables are drawn as written, and every row with an id is found by it', async () => {
    const { markdown } = await import('../src/view/kb');
    expect(SYMBOLS).not.toBeNull();
    const ids = SYMBOLS!.groups.flatMap(g => g.entries.map(e => e.id));
    expect(ids.length).toBeGreaterThan(10);
    const page = document.createElement('article');
    for (const g of SYMBOLS!.groups) page.append(...markdown(g.body));
    expect(page.querySelectorAll('table').length).toBe(SYMBOLS!.groups.filter(g => g.body.includes('|')).length);
    for (const id of ids) expect(page.querySelector(`tr[data-term="${id}"]`), id).not.toBeNull();
    expect(page.textContent).not.toMatch(/\{#/);
  });
});

describe('the book: what a level shows (F65)', () => {
  const lv = ['beginner', 'intermediate', 'advanced'] as const;
  it('a level shows its own sections and those below it; Advanced\'s and the math only at Advanced; the math folded until shown', () => {
    expect(lv.map(l => shownAt('intermediate', l))).toEqual([false, true, true]);
    expect(lv.map(l => shownAt('advanced', l))).toEqual([false, false, true]);
    expect(lv.map(l => shownAt('math', l))).toEqual([false, false, true]);
    expect(lv.map(l => shownAt(null, l))).toEqual([true, true, true]);
    expect(startsOpen('intermediate', 'advanced', { math: false })).toBe(true);
    expect(startsOpen('math', 'advanced', { math: false })).toBe(false);
    expect(startsOpen('math', 'advanced', { math: true })).toBe(true);
  });

  // the page itself, in a DOM: a chapter with one section of each mark
  const ch = parseChapter(doc('Story.\n\n:::intermediate I | Why I?\ni\n\n## Inner\n\nj\n:::\n\n:::advanced A | Why A?\na\n:::\n\n:::math M1 | Why M1?\nm\n:::\n\n:::math M2 | Why M2?\nm\n:::', 'needs: [ch01]\nafter:\n  - do a thing\n'));
  const draw = (level: 'beginner' | 'intermediate' | 'advanced', c: Chapter = ch) => {
    const page = document.createElement('article'); document.body.append(page);
    renderChapter(page, c, { level, markdown: t => t.split(/\n\s*\n/).map(p => Object.assign(document.createElement('p'), { textContent: p })), show: () => {}, go: () => {} });
    const open = () => [...page.querySelectorAll('details.book-sec')].map(d => `${(d as HTMLElement).dataset.mark}:${(d as HTMLDetailsElement).open ? 'open' : 'shut'}`);
    return { page, open };
  };
  beforeEach(() => { localStorage.clear(); document.body.replaceChildren(); });
  it('at each level, what is above it is not drawn at all; what it shows is open, the math folded; a folded section shows its heading, its tag and its teaser', () => {
    expect(draw('beginner').open()).toEqual([]);
    expect(draw('intermediate').open()).toEqual(['intermediate:open']);
    expect(draw('advanced').open()).toEqual(['intermediate:open', 'advanced:open', 'math:shut', 'math:shut']);
    const { page } = draw('advanced'), s = page.querySelector('details[data-mark=math] summary')!;
    expect(s.querySelector('.book-sec-title')!.textContent).toBe('M1');
    expect(s.querySelector('.book-teaser')!.textContent).toBe('Why M1?');
    expect(draw('beginner').page.querySelector('.book-frame')!.textContent).toMatch(/You’ll need.*Chapter 1.*After this you can.*do a thing/);
    expect(draw('beginner').page.querySelector('.book-openall')).toBeNull();   // (the level switch is the one control)
  });
  it('the sections a level hides (with what is inside them), and where an address into one lands', () => {
    expect([...hiddenAt(ch, 'beginner')].sort()).toEqual(['a', 'i', 'inner', 'm1', 'm2']);
    expect([...hiddenAt(ch, 'intermediate')].sort()).toEqual(['a', 'm1', 'm2']);
    expect(hiddenAt(ch, 'advanced').size).toBe(0);
    expect(landAt(ch, 'inner', 'beginner')).toBe('');            // (nothing before it shown: the chapter's top)
    expect(landAt(ch, 'm2', 'intermediate')).toBe('inner');      // (the nearest section before it the level shows)
    expect(landAt(ch, 'm2', 'advanced')).toBe('m2');
  });
  it('at Advanced, opening a math section shows the math from then on (and opens the ones below it); closing one stops it', () => {
    const { page, open } = draw('advanced');
    (page.querySelectorAll('details[data-mark=math] summary')[0] as HTMLElement).click();
    expect(localStorage.getItem('tonnetz-book-math')).toBe('1');
    expect(open()[3]).toBe('math:open');
    expect(draw('advanced').open()).toEqual(['intermediate:open', 'advanced:open', 'math:open', 'math:open']);
    const again = draw('advanced');
    (again.page.querySelector('details[data-mark=math] summary') as HTMLElement).click();   // (open: this click closes it)
    expect(localStorage.getItem('tonnetz-book-math')).toBe('0');
    expect(draw('advanced').open()).toEqual(['intermediate:open', 'advanced:open', 'math:shut', 'math:shut']);
  });
  it('a kind label, Try it’s drawn kinds and level marks, the key terms', () => {
    const c = parseChapter(doc('{worked out} Derived.\n\n## Try it\n\n- **Ear** Listen.\n- **Neck** Play. *(Advanced)*', 'terms: [harmonics]\n'));
    const { page } = draw('advanced', c);
    expect(page.querySelector('p > .book-kind')!.textContent).toBe('Worked out');
    const items = (p: HTMLElement) => [...p.querySelectorAll('ul.book-tries > li')].map(li => [(li as HTMLElement).dataset.mode, li.querySelector('.book-mode svg') !== null, li.querySelector('.book-tag')?.textContent ?? '']);
    expect(items(page)).toEqual([['ear', true, ''], ['neck', true, 'Advanced']]);
    expect(items(draw('beginner', c).page)).toEqual([['ear', true, '']]);   // (an exercise above the level: not shown, F65)
    expect(page.querySelector('.book-terms h3')!.textContent).toBe('Key terms');
  });
  it('a Beginner never meets the cent unexplained: no ¢ sign, and the first "cent" they read says what one is (review 2026-12-17)', () => {
    const shown: string[] = [];
    const walk = (bs: Block[]) => { for (const b of bs) {
      if (b.kind === 'section') { if (shownAt(b.mark, 'beginner')) walk(b.blocks); }
      else if (b.kind === 'worked') walk(b.blocks);
      else if (b.kind === 'md') shown.push(b.text.replace(/<!--[\s\S]*?-->/g, ''));
      else if (b.kind === 'try') { for (const t of b.items) if (shownAt(t.level, 'beginner')) shown.push(t.text); }
      else if ('caption' in b) shown.push(String(b.caption));
    } };
    for (const c of CHAPTERS) walk(c.blocks);
    const all = shown.join('\n');
    expect(all).not.toMatch(/¢/);
    const first = all.search(/\bcents?\b/);
    if (first >= 0) expect(all.slice(first, first + 80)).toMatch(/a cent is/);
  });
  it('no text a level shows points into a section that level hides (F65: a Beginner is never sent to read what is above them)', () => {
    const byId = new Map(CHAPTERS.map(c => [c.id, c]));
    const out: string[] = [];
    for (const level of ['beginner', 'intermediate'] as const) for (const c of CHAPTERS) {
      const texts: string[] = [];
      const walk = (bs: Block[]) => { for (const b of bs) {
        if (b.kind === 'section') { if (shownAt(b.mark, level)) { texts.push(b.teaser); walk(b.blocks); } }
        else if (b.kind === 'worked') walk(b.blocks);
        else if (b.kind === 'md') texts.push(b.text);
        else if (b.kind === 'try') { for (const t of b.items) if (shownAt(t.level, level)) texts.push(t.text); }
        else if ('caption' in b) texts.push(String(b.caption));
      } };
      walk(c.blocks);
      for (const t of texts) for (const [, id, sec] of t.matchAll(/\[\[([\w:-]+)(?:#([\w-]+))?(?:\|.+?)?\]\]/g)) {
        const tc = byId.get(id);
        if (tc) { if (sec && hiddenAt(tc, level).has(sec)) out.push(`${level} ${c.id}: [[${id}#${sec}]]`); continue; }
        if (id.startsWith('term:')) continue;
        const st = storyAt(id.replace(/^kb:/, ''));
        if (st?.section && hiddenAt(st.chapter, level).has(st.section)) out.push(`${level} ${c.id}: [[${id}]] (in ${st.chapter.id}#${st.section})`);
      }
    }
    expect(out).toEqual([]);
  });
});

describe('the book: every link, term and figure resolves', () => {
  const planned = new Set([TOUR.id, ...CONTENTS.flatMap(p => p.chapters.map(e => e.id))]);
  // a key term (front matter) whose lookup entry is not written yet (RR6.17, decision 38: the lookup is written for the
  // reviewer release) is shown as plain text and listed below; a term linked in the text must have its entry
  const keyTermsOnly = (c: Chapter, id: string) => c.terms.includes(id) && !allBlocks(c.blocks).some(b => b.kind === 'md' && b.text.includes(`[[term:${id}`));
  it('the contents: five parts, 25 chapters and one breakout, each id once; every written chapter is in it, in its part, numbered in reading order (F60)', () => {
    const ids = CONTENTS.flatMap(p => p.chapters.map(e => e.id));
    expect(CONTENTS.map(p => p.no)).toEqual(['I', 'II', 'III', 'IV', 'V']);
    expect(ids.length).toBe(26); expect(new Set(ids).size).toBe(26); expect(planned.size).toBe(27);
    // the printed numbers run 1 to 25 in reading order; the one breakout is unnumbered; ids stay as they were
    const nos = CONTENTS.flatMap(p => p.chapters.map(e => e.no)).filter(n => n !== '');
    expect(nos).toEqual(Array.from({ length: 25 }, (_, i) => String(i + 1)));
    for (const c of ALL_CHAPTERS) {
      if (c.id === TOUR.id) { expect(c.part, c.id).toBe(START_HERE); expect(c.order).toBe(0); continue; }   // (the unnumbered tour, decision 40)
      expect(planned.has(c.id), c.id).toBe(true);
      const part = CONTENTS.find(p => p.chapters.some(e => e.id === c.id))!;
      expect(c.part, c.id).toBe(`${part.no} · ${part.title}`);
      const no = entry(c.id)!.no;
      expect(chapterNo(c)).toBe(no === '' ? 'Breakout' : `Chapter ${no}`);
    }
    // reading order (the files' `order`) is the contents' order
    expect(CHAPTERS.filter(c => c.id !== TOUR.id).map(c => c.id)).toEqual(ids.filter(id => CHAPTERS.some(c => c.id === id)));
    expect(chapterNo({ id: 'brA' })).toBe('Chapter 11'); expect(chapterNo({ id: 'brB' })).toBe('Breakout'); expect(chapterNo({ id: 'ch23' })).toBe('Chapter 21'); expect(chapterNo({ id: 'ch24' })).toBe('Chapter 17');
  });
  it('every chapter file reads; one that does not is a draft holding its error, and never stops the app', () => {
    for (const c of ALL_CHAPTERS) expect(c.error, c.id).toBeUndefined();
    const bad = loadChapter('./ch09-three-chords.md', '---\nid: ch09\ntitle: T\n---\n::video x\n');
    expect([bad.id, bad.draft, bad.error]).toEqual(['ch09', true, expect.stringMatching(/unknown directive/)]);
  });
  it('every figure and sound a finished chapter asks for is built; a chapter that asks for one not built is a draft, left out of the build', () => {
    expect(CHAPTERS.length).toBeGreaterThan(0);
    for (const c of CHAPTERS) {
      for (const f of only(c.blocks, 'figure')) expect(FIGURES as readonly string[], `${c.id}: figure "${f.id}"`).toContain(f.id);
      for (const l of only(c.blocks, 'listen')) expect(LISTENS as readonly string[], `${c.id}: sound "${l.id}"`).toContain(l.id);
    }
    for (const c of DRAFT_CHAPTERS) expect(CHAPTERS, c.id).not.toContain(c);
    // (what each draft still waits for, for the writer and the nightly report)
    for (const c of DRAFT_CHAPTERS) console.info(`book draft ${c.id}: waits for ${unbuilt(c.blocks).join(', ') || 'draft: true'}`);
  });
  it('every link, needed chapter, term and absorbed article resolves', () => {
    for (const c of ALL_CHAPTERS) for (const l of linksOf(c)) {
      if (l.to === 'chapter') expect(planned.has(l.id), `${c.id} → ${l.id}`).toBe(true);
      else if (l.to === 'term') { if (!keyTermsOnly(c, l.id)) expect(term(l.id), `${c.id} → term:${l.id}`).toBeDefined(); }
      else expect(ARTICLES.has(l.id) || (c.absorbs.includes(l.id) && DRAFTS.includes(l.id)), `${c.id} → kb:${l.id}`).toBe(true);   // (a chapter may absorb a draft article)
    }
  });
  it('a link to a section lands on one that is there, and no link is left as raw brackets (F280)', () => {
    for (const c of ALL_CHAPTERS) {
      for (const l of linksOf(c)) if (l.section) { const to = ALL_CHAPTERS.find(x => x.id === l.id)!; expect(sectionsOf(to).map(s => s.id), `${c.id} → ${l.id}#${l.section}`).toContain(l.section); }
      expect(JSON.stringify(c.blocks).replace(LINK, ''), c.id).not.toMatch(/\[\[[a-z]/i);
    }
    expect(linksOf(ALL_CHAPTERS.find(c => c.id === 'ch10')!)).toContainEqual({ to: 'chapter', id: 'ch11', section: 'three-jobs' });
  });
  it('the lookup entries still to be written (decision 38): the key terms no entry has yet, listed', () => {
    const missing = [...new Set(ALL_CHAPTERS.flatMap(c => c.terms).filter(id => !term(id)))].sort();
    if (missing.length) console.info(`book lookup: ${missing.length} key terms with no entry yet: ${missing.join(', ')}`);
    for (const id of missing) expect(id).toMatch(/^[a-z][\w-]*$/);
  });
  it('a term lives in one store: an article or a symbols entry, never both; where it is taught is found', () => {
    expect(clashes()).toEqual([]);
    expect(term('harmonics')).toMatchObject({ from: 'article', title: ARTICLES.get('harmonics')!.title });
    expect(term('no-such-term')).toBeUndefined();
    for (const c of CHAPTERS) for (const id of c.terms) if (term(id)) expect(term(id)!.taught?.order ?? 0, `${c.id}: ${id}`).toBeLessThanOrEqual(c.order);
    if (SYMBOLS) for (const g of SYMBOLS.groups) for (const e of g.entries) expect(term(e.id)?.from, e.id).toBe('symbol');
  });
  it('every marked section has a heading, and a teaser that is a question', () => {
    for (const c of ALL_CHAPTERS) for (const s of only(c.blocks, 'section')) {
      expect(s.title.length, `${c.id}: a section with no heading`).toBeGreaterThan(2);
      expect(s.teaser, `${c.id}: "${s.title}"`).toMatch(/\?$/);
    }
  });
});

describe('the book: a term’s card', () => {
  it('[[term:id]] opens a card in place with the definition and the way to the entry; a second click, ✕ or Esc closes it', async () => {
    const { markdown } = await import('../src/view/kb');
    const { closeCard } = await import('../src/book/card');
    const page = document.createElement('article'); page.className = 'kb-page'; document.body.append(page);
    page.append(...markdown('A [[term:harmonics|harmonic]] and an unknown [[term:no-such-term|thing]].'));
    const b = page.querySelector('button.book-term') as HTMLButtonElement;
    expect(b.textContent).toBe('harmonic'); expect(page.textContent).toContain('an unknown thing');
    expect(page.querySelectorAll('button.book-term').length).toBe(1);   // (no entry: plain text)
    b.click();
    const card = page.querySelector('.book-card')!;
    expect(card.querySelector('b')!.textContent).toBe(ARTICLES.get('harmonics')!.title);
    expect(card.textContent).toContain(ARTICLES.get('harmonics')!.summary.slice(0, 30));
    expect(card.textContent).toContain('Read it in the book');   // (harmonics is told in Chapter 1, decision 39)
    expect(b.getAttribute('aria-expanded')).toBe('true');
    b.click(); expect(page.querySelector('.book-card')).toBeNull();
    b.click(); (page.querySelector('.book-card .x-close') as HTMLButtonElement).click(); expect(page.querySelector('.book-card')).toBeNull();
    b.click(); expect(closeCard()).toBe(true); expect(page.querySelector('.book-card')).toBeNull(); expect(closeCard()).toBe(false);
  });
});
