// A chapter's sections (decision 39: the knowledge base is the book): every `## Heading` of the story, every marked
// section, the worked example and Try it, each with its id (docs/BOOK_FORMAT.md, "Sections and the app's links").
// The explorer lists them, a link's address names one (book:ch01#many-ways), and the search reads their text. Where
// an article's story is told: the section its chapter's `absorbs: [article@section]` names. No DOM here.
import { CHAPTERS, headingId, type Block, type Chapter, type Level, type Mark } from './book';

export interface Section {
  id: string;
  title: string;
  /** a marked section's mark (a heading inside one carries none, and `inside` names it) */
  mark: Mark | null;
  kind: 'story' | 'section' | 'worked' | 'try';
  /** the marked section it sits in, if any (it is opened to reveal this one) */
  inside: string | null;
  /** its text, plain, for the search */
  text: string;
}

/** a text's [[links]] read as their words, and the Markdown marks dropped */
export const plain = (t: string) => t.replace(/\[([^\]]+)\]\(https:\/\/[^\s)]+\)/g, '$1').replace(/\[\[([\w:#-]+)(?:\|(.+?))?\]\]/g, (_, id: string, txt?: string) => txt ?? id.replace(/^\w+:|#.*$/g, ''))
  .replace(/[*`#|]/g, ' ').replace(/\s+/g, ' ').trim();
const HEAD = /^##\s+(.+)$/;

/** every section of a chapter, in reading order */
export function sectionsOf(c: Chapter): Section[] {
  const out: Section[] = [];
  const walk = (bs: Block[], inside: Section | null) => {
    let cur: Section | null = inside;
    const add = (s: Section) => { out.push(s); return s; };
    for (const b of bs) {
      if (b.kind === 'md') {
        for (const line of b.text.split('\n')) {
          const h = line.trim().match(HEAD);
          if (h && !/^#/.test(h[1])) { const { title, id } = headingId(h[1]); cur = add({ id, title, mark: null, kind: 'story', inside: inside?.id ?? null, text: '' }); }
          else if (cur) cur.text += ' ' + plain(line);
        }
      } else if (b.kind === 'section') {
        const s = add({ id: b.id, title: b.title, mark: b.mark, kind: 'section', inside: inside?.id ?? null, text: plain(b.teaser) });
        walk(b.blocks, s);
      } else if (b.kind === 'worked' || b.kind === 'try') {
        const s = add({ id: b.id, title: b.title, mark: null, kind: b.kind, inside: inside?.id ?? null, text: '' });
        if (b.kind === 'worked') walk(b.blocks, s); else s.text = b.items.map(i => plain(i.text)).join(' ');
        cur = s;
      } else if (cur && 'caption' in b) cur.text += ' ' + plain(b.caption);
    }
  };
  walk(c.blocks, null);
  for (const s of out) s.text = s.text.trim();
  return out;
}

/** the ids used more than once in a chapter (none may be: the tests) */
export function duplicateIds(c: Chapter): string[] {
  const seen = new Set<string>(), dup = new Set<string>();
  for (const s of sectionsOf(c)) (seen.has(s.id) ? dup : seen).add(s.id);
  return [...dup];
}

/** where an article's story is told: its chapter, and the section named (none: the chapter's top) */
export function storyAt(article: string, chapters: Chapter[] = CHAPTERS): { chapter: Chapter; section: string } | undefined {
  const c = chapters.find(x => x.absorbs.includes(article));
  return c && { chapter: c, section: c.absorbAt[article] ?? '' };
}

/** an address in the book: "book:ch01#many-ways" → { page: "ch01", section: "many-ways" } */
export function readAddress(a: string): { page: string; section: string } | null {
  const m = a.match(/^book:([\w-]+)(?:#([\w-]+))?$/);
  return m ? { page: m[1], section: m[2] ?? '' } : null;
}

// ---------------------------------------------------------------- what a level shows (F65)
/** a level shows the story, and the marked sections and exercises at or below it: Intermediate's from Intermediate,
 *  Advanced's and the math's at Advanced; whatever is above it is hidden, not folded */
export const shownAt = (mark: Mark | null | undefined, level: Level) =>
  !mark || (mark === 'intermediate' ? level !== 'beginner' : level === 'advanced');
/** the sections of a chapter a level hides: its marked sections above it, and everything inside them */
export function hiddenAt(c: Chapter, level: Level): Set<string> {
  const out = new Set<string>();
  for (const s of sectionsOf(c)) if ((s.inside && out.has(s.inside)) || (s.kind === 'section' && !shownAt(s.mark, level))) out.add(s.id);
  return out;
}
/** where an address in a chapter lands at a level: its section, or, where the level hides it, the nearest section
 *  before it that the level shows (the chapter's top if none) */
export function landAt(c: Chapter, sec: string, level: Level): string {
  const ss = sectionsOf(c), hid = hiddenAt(c, level), i = ss.findIndex(x => x.id === sec);
  if (!sec || i < 0 || !hid.has(sec)) return sec;
  for (let j = i - 1; j >= 0; j--) if (!hid.has(ss[j].id)) return ss[j].id;
  return '';
}
