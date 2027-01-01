// The articles' own words, which only the book shows: loaded with it (kb.ts), never with the page. The main screen needs their titles and
// summaries alone (kbData.ts), and the words were 40 KB of its first load.
import { ARTICLES, bodyOf } from './kbData';
const FILES = import.meta.glob('../kb/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
for (const [path, text] of Object.entries(FILES)) { const a = ARTICLES.get(path.replace(/^.*\/|\.md$/g, '')); if (a) a.body = bodyOf(text); }
