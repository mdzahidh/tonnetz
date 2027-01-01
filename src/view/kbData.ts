// The knowledge base's articles, by their heads: src/kb/<id>.md, bundled at build time (no DOM here; the drawer is kb.ts). Their words come with the
// book (kbBodies.ts)
export interface Article { id: string; title: string; summary: string; group: string; see: string[]; /** empty until the book is loaded (kbBodies.ts) */ body: string; order: number;
  /** a placeholder, still to be written */
  draft: boolean }

const FILES = import.meta.glob('../kb/*.md', { query: '?head', import: 'default', eager: true }) as Record<string, string>;
/** the groups, in the order the index lists them */
export const GROUPS = ['The map', 'Moving between chords', 'How a key is built', 'Scales and modes', 'On the guitar', 'Chord names', 'The blues', 'Terms'];

/** an article's words, without its head. (A note for the authors, <!-- … -->, its sources and what is left to check, is never shown: as in a chapter) */
export const bodyOf = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n?/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
/** a Markdown file with a front matter of `key: value` lines between `---` */
export function parseArticle(id: string, text: string): Article {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const meta: Record<string, string> = {};
  for (const line of (m ? m[1] : '').split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { id, title: meta.title ?? id, summary: meta.summary ?? '', group: meta.group ?? 'Other',
    see: meta.see ? meta.see.split(',').map(s => s.trim()).filter(Boolean) : [], body: bodyOf(text),
    order: meta.order ? +meta.order : 99, draft: meta.draft === 'true' };   // `order: 0` lists an article first in its group
}
const ALL = Object.entries(FILES).map(([path, text]) => { const id = path.replace(/^.*\/|\.md$/g, ''); return parseArticle(id, text); });
/** the finished articles: a draft is not listed, linked, searched or opened by its address (decision 13) */
export const ARTICLES = new Map(ALL.filter(a => !a.draft).map(a => [a.id, a] as const));
/** the drafts' ids, still to be written (the audit lists them) */
export const DRAFTS = ALL.filter(a => a.draft).map(a => a.id);
export const article = (id: string) => ARTICLES.get(id);

