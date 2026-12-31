// The book (F30, F31): its chapters, src/book/<id>-*.md, bundled at build time and read into blocks. No DOM here: the
// chapter page is drawn by render.ts, inside the knowledge-base drawer. The source format is docs/BOOK_FORMAT.md
// (decisions 33–38); in short:
//
//   front matter   id, title, part, order, question, summary, needs [ids], after (a list), terms [ids], next,
//                  absorbs [ids]
//   ## Heading     the story, unmarked
//   :::intermediate|advanced|math Heading | Teaser  …  :::     a marked section, in the flow
//   {worked out} / {hearing research} / {practice}             a paragraph's kind, shown as a label
//   ::figure <id> key=value …   ::listen <id> "<label>"   ::show map|neck|blues key=… chord=…   (each with a `> caption`)
//   ## Worked example    one case carried through
//   ## Try it            a list; each item begins **Ear**, **Neck** or **Map**, may end *(Intermediate)* or *(Advanced)*,
//                        and may be followed by a ::show line
//   ## Key terms         generated from `terms`: anything written under it is ignored
//   [[ch05]] [[term:id]] [[kb:id]]   links to a chapter, to the lookup, to an article
//
// A directive the app does not know is an error (the tests fail on it; at load the chapter becomes a draft, so a
// chapter in progress never stops the app). A figure or a sound not yet built parses (it is specified in
// docs/BOOK_FIGURES.md first), and makes its chapter a draft (decision 13): the build leaves a draft out (the contents
// lists it as still to come), and development shows it, with a quiet placeholder where the figure will be.
import { CONTENTS, TOUR, type Entry } from './contents';
import { FIGURES_35, LISTENS_35 } from './ids35';

/** the figures the book can draw (src/book/figures/) */
export const FIGURES = ['string', 'harmonic-rows', 'spectrogram', 'plate',
  'two-notes', 'roughness-curve', 'platform', 'triad-family', 'ruler', 'open-strings', 'twelve-ties', 'tie-steps', 'comma-loop',
  'price-list', 'walk', 'map-piece', 'window', 'fold-twos', 'interval-table',
  // Part II (figures/partTwo.ts)
  'key-build', 'scale-string', 'chord-grids', 'key-chords', 'two-homes', 'functions', 'move', 'add-seventh', 'two-switches', ...FIGURES_35] as const;
/** the sounds the book can play (listen.ts) */
const LISTENS_ONE = ['build-up', 'touch-12', 'solo-3', 'pluck-point',
  'beat-slow', 'third-pure-fret', 'draw-apart', 'missing-fundamental', 'series-to-chord', 'chord-with-root', 'octaves', 'equal-length-scale',
  'with-parent', 'two-tensions', 'home-after-five', 'sour-fifth', 'twelve-fifths', 'three-thirds', 'twins'] as const;
/** Part II's sounds (listenTwo.ts) */
export const LISTENS_TWO = ['three-chords', 'dim-on-g', 'two-rests', 'around-the-circle', 'three-jobs', 'three-endings', 'four-sevenths',
  'sus-and-six', 'three-endings-minor', 'am-to-f', 'walking-line'] as const;
export const LISTENS = [...LISTENS_ONE, ...LISTENS_TWO, ...LISTENS_35] as const;
export type FigureId = typeof FIGURES[number];
export type ListenTwoId = typeof LISTENS_TWO[number];
export type ListenId = typeof LISTENS[number];
/** a marked section: a level's, or the strand "The math" */
export type Mark = 'intermediate' | 'advanced' | 'math';
export type Level = 'beginner' | 'intermediate' | 'advanced';
/** the three kinds of statement (decision 34) */
export const CLAIMS = ['worked out', 'hearing research', 'practice'] as const;
export type Claim = typeof CLAIMS[number];
export type TryMode = 'ear' | 'neck' | 'map' | 'figure';
export type ShowView = 'map' | 'neck' | 'blues';

/** what a Show me sets as it shows (F85): the circle of fifths rolled up (circle=on); the neck's triads on a string set
 *  or all (triads=3-1, triads=all) and all boxes (boxes=all), so the button does what its caption says */
export interface ShowOpts { circle?: 'on'; triads?: string; boxes?: 'all' }
export interface Show { kind: 'show'; view: ShowView; key: string; chord: string; opts: ShowOpts; caption: string }
export interface TryItem { mode: TryMode; text: string; level: Exclude<Level, 'beginner'> | null; show?: Show }
export type Block =
  | { kind: 'md'; text: string; claim?: Claim }
  | { kind: 'figure'; id: string; params: Record<string, string>; caption: string }
  | { kind: 'listen'; id: string; label: string; caption: string }
  | Show
  | { kind: 'section'; mark: Mark; title: string; teaser: string; blocks: Block[]; /** its id (decision 39) */ id: string }
  | { kind: 'worked'; title: string; blocks: Block[]; id: string }
  | { kind: 'try'; title: string; items: TryItem[]; id: string };

export interface Chapter {
  id: string; title: string; part: string; order: number; question: string; summary: string;
  /** You'll need: the chapters this one builds on */
  needs: string[];
  /** After this you can: two to four things to play, hear or name */
  after: string[];
  /** the key terms: lookup ids, listed at the chapter's end */
  terms: string[];
  /** the chapter after this one (shown only if it exists) */
  next: string;
  /** the reference articles whose story this chapter tells: each gains a line "The story: …" */
  absorbs: string[];
  /** for an absorbed article, the section that tells it (`absorbs: [harmonics@many-ways]`, decision 39); none: the chapter's top */
  absorbAt: Record<string, string>;
  blocks: Block[];
  /** not finished (decision 13): `draft: true`, or a figure or sound it asks for is not built yet */
  draft: boolean;
  /** why the file could not be read, if it could not (it is then a draft) */
  error?: string;
}

// ---------------------------------------------------------------- section ids (decision 39)
/** a heading's id: the lowercase words joined by hyphens (marks and punctuation dropped) */
export const slug = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** a heading with its id: the one written at its end (`… {#pluck}`), or its slug */
export function headingId(raw: string): { title: string; id: string } {
  const m = raw.trim().match(/^(.*?)\s*\{#([\w-]+)\}$/);
  return m ? { title: m[1], id: m[2] } : { title: raw.trim(), id: slug(raw) };
}

// ---------------------------------------------------------------- the front matter
const unquote = (s: string) => s.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
/** `[a, b]`, or `a, b` */
const list = (v: string | string[] | undefined): string[] =>
  Array.isArray(v) ? v : (v ?? '').replace(/^\[|\]$/g, '').split(',').map(s => unquote(s.trim())).filter(Boolean);
/** the small part of YAML a chapter uses: `key: value`, `key: [a, b]`, and `key:` followed by `  - item` lines;
 *  a ` # comment` after a value is dropped */
export function frontMatter(text: string): Record<string, string | string[]> {
  const meta: Record<string, string | string[]> = {};
  let open: string | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+#\s.*$/, '');
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && open) { (meta[open] as string[]).push(unquote(item[1].trim())); continue; }
    const i = line.indexOf(':');
    if (i <= 0 || /^\s/.test(line)) continue;
    const k = line.slice(0, i).trim(), v = line.slice(i + 1).trim();
    if (v) { meta[k] = unquote(v); open = null; } else { meta[k] = []; open = k; }
  }
  return meta;
}

/** a chapter file read into its front matter and blocks; an unknown directive throws */
export function parseChapter(text: string): Chapter {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error('a chapter starts with its front matter');
  const meta = frontMatter(m[1]), s = (k: string) => (typeof meta[k] === 'string' ? meta[k] as string : '');
  if (!s('id') || !s('title')) throw new Error('a chapter needs an id and a title');
  // (a heading's {#id}, decision 39, is read where the heading is: headingId; the page does not show it)
  const body = m[2].replace(/<!--[\s\S]*?-->/g, '');
  const blocks = parseBlocks(body.split('\n'), s('id'));
  return { id: s('id'), title: s('title'), part: s('part'), order: s('order') ? +s('order') : 99, question: s('question'),
    summary: s('summary'), needs: list(meta.needs), after: list(meta.after), terms: list(meta.terms), next: s('next'),
    absorbs: list(meta.absorbs).map(a => a.split('@')[0]), absorbAt: Object.fromEntries(list(meta.absorbs).filter(a => a.includes('@')).map(a => a.split('@') as [string, string])), blocks,
    draft: s('draft') === 'true' || unbuilt(blocks).length > 0 };
}

// ---------------------------------------------------------------- the body
const SECTION = /^:::(intermediate|advanced|math)\s+([^|]+?)\s*(?:\|\s*(.+))?$/;
/** the line after a directive, indented, starting with ">" */
const captionAt = (lines: string[], i: number) => (lines[i] ?? '').match(/^\s+>\s?(.*)$/);

/** a directive line (::figure, ::listen, ::show) read into its block; an unknown one throws */
function directive(t: string, caption: string, where: string): Block {
  let g: RegExpMatchArray | null;
  if ((g = t.match(/^::figure\s+([\w-]+)((?:\s+[\w-]+=\S+)*)\s*$/))) {
    const params = Object.fromEntries([...g[2].matchAll(/([\w-]+)=(\S+)/g)].map(x => [x[1], unquote(x[2])]));
    return { kind: 'figure', id: g[1], params, caption };
  }
  if ((g = t.match(/^::listen\s+([\w-]+)\s+"([^"]+)"$/))) return { kind: 'listen', id: g[1], label: g[2], caption };
  if ((g = t.match(/^::show\s+(map|neck|blues)((?:\s+\w+=\S+)*)\s*$/))) {
    const p = Object.fromEntries([...g[2].matchAll(/(\w+)=(\S+)/g)].map(x => [x[1], x[2]]));
    const view = g[1] as ShowView;
    if (!/^[A-G][♯♭]?m?$/.test(p.key ?? '')) throw new Error(`${where}: "${t}" needs a key (key=A, key=Am)`);
    const extra = Object.keys(p).filter(k => k !== 'key' && k !== 'chord');
    const ok: Record<string, RegExp> = { circle: /^on$/, triads: /^(6-4|5-3|4-2|3-1|all)$/, boxes: /^all$/ };
    for (const k of extra) if (!ok[k] || !ok[k].test(p[k]) || (k === 'circle' ? view !== 'map' : view !== 'neck')) throw new Error(`${where}: "${t}": ${k}=${p[k]} is not an option of ::show ${view}`);
    if (view !== 'blues' && !p.chord && !p.circle) throw new Error(`${where}: "${t}" needs a chord`);
    const opts: ShowOpts = { ...(p.circle ? { circle: 'on' as const } : {}), ...(p.triads ? { triads: p.triads } : {}), ...(p.boxes ? { boxes: 'all' as const } : {}) };
    return { kind: 'show', view, key: p.key, chord: p.chord ?? '', opts, caption };
  }
  throw new Error(`${where}: unknown directive "${t}"`);
}

/** the end of a `## ` part (Worked example, Try it, Key terms): the next `## ` heading outside a marked section */
function partEnd(lines: string[], from: number) {
  let depth = 0;
  for (let j = from; j < lines.length; j++) {
    const t = lines[j].trim();
    if (t === ':::') depth = Math.max(0, depth - 1); else if (t.startsWith(':::')) depth++;
    else if (!depth && /^##\s/.test(t)) return j;
  }
  return lines.length;
}

const LEVEL_END = /\s*\*\((Intermediate|Advanced)\)\*\s*\.?$/;
/** the exercises: list items, each beginning **Ear**, **Neck** or **Map**; a ::show line belongs to the item above it */
function parseTries(lines: string[], where: string): TryItem[] {
  const items: TryItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (t.startsWith('::')) {
      const c = captionAt(lines, i + 1), b = directive(t, c ? c[1].trim() : '', where);
      if (b.kind !== 'show' || !items.length) throw new Error(`${where}: in Try it, only a ::show line, after an exercise`);
      items[items.length - 1].show = b; if (c) i++; continue;
    }
    const li = t.match(/^(?:-|\d+\.)\s+(.*)$/);
    if (!li) { if (!items.length) throw new Error(`${where}: Try it is a list`); items[items.length - 1].text += ' ' + t; continue; }
    const m = li[1].match(/^\*\*(Ear|Neck|Map|Figure)[.:]?\*\*[.:·]?\s*(.*)$/);
    if (!m) throw new Error(`${where}: an exercise begins **Ear**, **Neck** or **Map**: "${li[1].slice(0, 40)}"`);
    items.push({ mode: m[1].toLowerCase() as TryMode, text: m[2], level: null });
  }
  for (const it of items) {
    const lv = it.text.match(LEVEL_END);
    if (lv) { it.level = lv[1].toLowerCase() as TryItem['level']; it.text = it.text.replace(LEVEL_END, '').trim(); }
  }
  return items;
}

/** Markdown text split at its labeled paragraphs: `{worked out} …` is a block of its own, with its kind */
function prose(text: string, where: string): Block[] {
  const out: Block[] = [];
  let run: string[] = [];
  const flush = () => { const t = run.join('\n\n').trim(); if (t) out.push({ kind: 'md', text: t }); run = []; };
  for (const para of text.split(/\n\s*\n/)) {
    const k = para.trim().match(/^\{([^}]+)\}\s*([\s\S]*)$/);
    if (k && !/^\{\{/.test(para.trim())) {   // ({{widget}} is the knowledge base's own)
      const claim = k[1].trim().toLowerCase();
      if (!(CLAIMS as readonly string[]).includes(claim)) throw new Error(`${where}: unknown label "{${k[1]}}"`);
      flush(); out.push({ kind: 'md', text: k[2].trim(), claim: claim as Claim });
    } else run.push(para);
  }
  flush();
  return out;
}

function parseBlocks(lines: string[], where: string): Block[] {
  const out: Block[] = [];
  let md: string[] = [];
  const flush = () => { const t = md.join('\n').trim(); if (t) out.push(...prose(t, where)); md = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], t = line.trim();
    if (t.startsWith(':::')) {
      const f = t.match(SECTION);
      if (!f) throw new Error(`${where}: unknown section "${t}"`);
      let j = i + 1, depth = 0;
      for (; j < lines.length; j++) { const u = lines[j].trim(); if (u === ':::') { if (!depth) break; depth--; } else if (u.startsWith(':::')) depth++; }
      if (j >= lines.length) throw new Error(`${where}: the section "${f[2]}" is not closed with :::`);
      flush();
      const h = headingId(f[2]);
      out.push({ kind: 'section', mark: f[1] as Mark, title: h.title, id: h.id, teaser: (f[3] ?? '').trim(), blocks: parseBlocks(lines.slice(i + 1, j), where) });
      i = j; continue;
    }
    const part = t.match(/^##\s+(Worked example|Try it|Key terms)\b(.*)$/i);
    if (part) {
      flush();
      const end = partEnd(lines, i + 1), inner = lines.slice(i + 1, end), name = part[1].toLowerCase(), { title, id } = headingId(part[1] + part[2]);
      if (name === 'worked example') out.push({ kind: 'worked', title, id, blocks: parseBlocks(inner, where) });
      else if (name === 'try it') out.push({ kind: 'try', title, id, items: parseTries(inner, where) });
      // (Key terms: generated from the front matter)
      i = end - 1; continue;
    }
    if (t.startsWith('::')) {
      const c = captionAt(lines, i + 1);
      flush(); out.push(directive(t, c ? c[1].trim() : '', where));
      if (c) i++;
      continue;
    }
    md.push(line);
  }
  flush();
  return out;
}

// ---------------------------------------------------------------- walking a chapter
/** every block, the sections' and the worked example's own included, in reading order */
export function allBlocks(bs: Block[]): Block[] {
  return bs.flatMap(b => (b.kind === 'section' || b.kind === 'worked' ? [b, ...allBlocks(b.blocks)] : [b]));
}
/** the figures and sounds a chapter asks for that are not built yet ("figure two-notes", "sound beat-slow") */
export function unbuilt(bs: Block[]): string[] {
  return allBlocks(bs).flatMap(b => b.kind === 'figure' && !(FIGURES as readonly string[]).includes(b.id) ? [`figure ${b.id}`]
    : b.kind === 'listen' && !(LISTENS as readonly string[]).includes(b.id) ? [`sound ${b.id}`] : []);
}
/** the marks a chapter's sections carry (the contents shows the levels') */
export const marksOf = (c: Chapter) => new Set(allBlocks(c.blocks).flatMap(b => (b.kind === 'section' ? [b.mark] : [])));
/** a link in the book's text: [[ch05]], [[term:id]], [[kb:id]], or an article's own [[id]]; each with an optional |text */
export const LINK = /\[\[([\w:#-]+)(?:\|(.+?))?\]\]/g;
/** (`section`: a section of a chapter, `[[ch11#three-jobs]]`) */
export type Link = { to: 'chapter' | 'term' | 'article'; id: string; section?: string };
export function readLink(target: string): Link {
  const c = /^(ch\d\d|br[A-Z]|tour)(?:#([\w-]+))?$/.exec(target); if (c) return { to: 'chapter', id: c[1], ...(c[2] ? { section: c[2] } : {}) };
  if (target.startsWith('term:')) return { to: 'term', id: target.slice(5) };
  if (target.startsWith('kb:')) return { to: 'article', id: target.slice(3) };
  return { to: 'article', id: target };
}
/** every link a chapter's text makes, and the ids in its front matter */
export function linksOf(c: Chapter): Link[] {
  const texts = allBlocks(c.blocks).flatMap(b => b.kind === 'md' ? [b.text] : b.kind === 'try' ? b.items.flatMap(i => [i.text, i.show?.caption ?? ''])
    : 'caption' in b ? [b.caption] : b.kind === 'section' ? [b.teaser] : []);
  return [...texts.flatMap(t => [...t.matchAll(LINK)].map(m => readLink(m[1]))),
    ...c.needs.map(id => ({ to: 'chapter' as const, id })), ...c.terms.map(id => ({ to: 'term' as const, id })),
    ...c.absorbs.map(id => ({ to: 'article' as const, id })), ...(c.next ? [{ to: 'chapter' as const, id: c.next }] : [])];
}

// ---------------------------------------------------------------- what starts open
/** is a marked section open when the page loads? A level's from that level up; the math only once the reader has
 *  opened some (remembered); everything when "Open everything" is on */
/** a marked section the level shows (F65: one above it is not drawn at all): open, but for the math, folded at
 *  Advanced until the reader opens one */
export function startsOpen(mark: Mark, _level: Level, o: { math: boolean }) {
  return mark === 'math' ? o.math : true;
}

// ---------------------------------------------------------------- the chapters
/** a chapter file as the app loads it: a file the parser rejects never stops the app; it becomes a draft holding the
 *  error (shown in development, left out of the build), and the book's tests fail on it */
export function loadChapter(path: string, text: string): Chapter {
  try { return parseChapter(text); } catch (e) {
    const id = path.replace(/^.*\/|-.*$|\.md$/g, ''), error = (e as Error).message;
    return { id, title: id, part: '', order: 99, question: '', summary: '', needs: [], after: [], terms: [], next: '', absorbs: [], absorbAt: {}, draft: true, error,
      blocks: [{ kind: 'md', text: `This chapter could not be read: ${error}` }] };
  }
}
const FILES = import.meta.glob('./ch*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const BREAKOUTS = import.meta.glob('./br*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
/** the tour that opens the book, unnumbered (decision 40) */
const OPENING = import.meta.glob('./tour*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
/** the ids the contents plans: a chapter file outside them is a draft until it is listed */
const PLANNED = new Set([TOUR.id, ...CONTENTS.flatMap(p => p.chapters.map(e => e.id))]);
/** every chapter file, finished or a draft, in reading order */
export const ALL_CHAPTERS: Chapter[] = Object.entries({ ...OPENING, ...FILES, ...BREAKOUTS }).map(([path, text]) => loadChapter(path, text))
  .map(c => (PLANNED.has(c.id) ? c : { ...c, draft: true })).sort((a, b) => a.order - b.order);
/** the chapters finished: what the build shows */
export const CHAPTERS = ALL_CHAPTERS.filter(c => !c.draft);
/** the drafts (decision 13): left out of the build; shown while developing, so the writer can read them in place */
export const DRAFT_CHAPTERS = ALL_CHAPTERS.filter(c => c.draft);
const READABLE = import.meta.env.DEV && import.meta.env.MODE !== 'test' ? ALL_CHAPTERS : CHAPTERS;
/** a chapter the reader can open, by id */
export const chapter = (id: string) => READABLE.find(c => c.id === id);
/** the chapter that tells an article's story, if one does */
export const storyOf = (article: string) => CHAPTERS.find(c => c.absorbs.includes(article));
/** the contents' entry for a chapter id (written or not) */
export const entry = (id: string): Entry | undefined => (id === TOUR.id ? TOUR : CONTENTS.flatMap(p => p.chapters).find(e => e.id === id));
/** "Chapter 1", "Breakout" (the printed number, not the id) */
export const chapterNo = (c: { id: string }) => { if (c.id === TOUR.id) return TOUR.title; const e = entry(c.id); return e && e.no === '' ? 'Breakout' : `Chapter ${e?.no ?? +c.id.slice(2)}`; };
