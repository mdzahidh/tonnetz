// A chapter page, drawn in the knowledge-base drawer (docs/BOOK_FORMAT.md, decisions 33–34): its head (part, title,
// question; You'll need, After this you can; "Open everything"), the story with its figures and play buttons, the
// marked sections in the flow (open by level, the math as the reader last left it), the kinds of statement as small
// labels, the worked example, Try it, the key terms, and the next chapter if it is written. Returns a function that
// stops everything the page runs (sound, motion).
import './book.css';
import { H, S } from '../view/svg';
import { LISTENS, chapter as chapterById, chapterNo, entry, startsOpen, type Block, type Chapter, type Level, type Mark, type Show, type TryItem, type TryMode, type ListenId } from './book';
import { mathShown, setMathShown } from './prefs';
import { shownAt } from './sections';
import { BookState } from './figures/state';
import { stringFigure } from './figures/string';
import { harmonicRows } from './figures/harmonicRows';
import { spectrogram } from './figures/spectrogram';
import { plateFor } from './figures/plate';
import './figures/figures.css';
import { partOne } from './figures/partOne';
import { partTwo } from './figures/partTwo';
import { stripFor } from './figures/circleStrip';
import { partThree } from './figures/partThree';
import { listenStrip } from './figures/strip';
import { program } from './listen';

export type { Level } from './book';
export interface ChapterHooks {
  /** the knowledge base's Markdown, with the book's links ([[ch05]], [[term:id]], [[kb:id]]) made live */
  markdown(text: string): Node[];
  level: Level;
  /** close the book on the app: this view, this key, this chord picked (none for the blues) */
  show(view: Show['view'], key: string, chord: string, opts?: Show['opts']): void;
  /** open another chapter */
  go(id: string): void;
}

const icon = (d: string, fill = false, size = 16) => {
  const s = S('svg', { viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': 'true' });
  s.append(S('path', fill ? { d, fill: 'currentColor' } : { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};
const PLAY = 'M4.5 2.8 L13 8 L4.5 13.2 Z', STOP = 'M4 4 H12 V12 H4 Z', ARROW = 'M2 8h10M8.5 4.5 12 8l-3.5 3.5';
/** Try it's four kinds, drawn (24-unit box): an ear, a stretch of fretboard with its strings, a major and a minor
 *  triangle of the map */
export const MODE_ICON: Record<TryMode, string> = {
  ear: 'M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4',
  neck: 'M2 6.5h20v11H2zM8 6.5v11M14 6.5v11M19.5 6.5v11M2 10.2h20M2 13.8h20',
  map: 'M2.5 19 8.5 7l6 12zM8.5 7h12l-6 12',
  // a framed picture with a slider under it: the chapter's own figure, to play with
  figure: 'M3 3.5h18v12H3zM6 12.5l4-4.5 3 3 2-2 3 3.5M3 20h18M9 20v-2.2M9 20v2.2',
};
const modeIcon = (m: TryMode) => {
  const s = S('svg', { viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': 'true' });
  s.append(S('path', { d: MODE_ICON[m], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return s;
};
const MODE_NAME: Record<TryMode, string> = { ear: 'Ear', neck: 'Neck', map: 'Map', figure: 'Figure' };
export const MARK_NAME: Record<Mark, string> = { intermediate: 'Intermediate', advanced: 'Advanced', math: 'The math' };
const SHOW_LABEL: Record<Show['view'], string> = { map: 'Show me on the map', neck: 'Show me on the neck', blues: 'Show me in the Blues view' };
/** a section's or an exercise's level, as a small tag in the level switch's style */
export const tag = (mark: Mark) => H('span', { class: 'book-tag', 'data-mark': mark }, MARK_NAME[mark]);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function renderChapter(page: HTMLElement, c: Chapter, hooks: ChapterHooks): () => void {
  const st = new BookState(), md = hooks.markdown;
  const inline = (t: string) => md(t).flatMap(n => [...n.childNodes]); st.inline = inline;
  const sections: { d: HTMLDetailsElement; mark: Mark }[] = [];
  const show = (b: Show, small = false) => {
    const btn = H('button', { type: 'button', class: 'book-show' + (small ? ' small' : ''), 'data-view': b.view, 'data-key': b.key, 'data-chord': b.chord },
      icon(ARROW), SHOW_LABEL[b.view]);
    btn.addEventListener('click', () => { st.dispose(); hooks.show(b.view, b.key, b.chord, b.opts); });
    return btn;
  };
  const caption = (t: string) => H('figcaption', {}, ...inline(t));
  const block = (b: Block): Node[] => {
    switch (b.kind) {
      case 'md': {
        const nodes = md(b.text);
        if (b.claim && nodes[0] instanceof HTMLElement) nodes[0].prepend(H('span', { class: 'book-kind', 'data-kind': b.claim }, cap(b.claim)), ' ');
        return nodes;
      }
      case 'figure': {
        let fig: Element | null = null;
        if (b.id === 'string') fig = stringFigure(st);
        else if (b.id === 'harmonic-rows') fig = harmonicRows(st);
        else if (b.id === 'spectrogram') fig = spectrogram(st);
        else if (b.id === 'plate') {
          const url = plateFor(c.id);
          if (!url) return [];   // no recording supplied: say less
          fig = H('div', { class: 'book-plate' }, H('span', { class: 'book-rec' }, 'Recording'), H('img', { src: url, alt: 'A recorded spectrogram of one plucked note on a guitar' }));
        } else if ((fig = partTwo(b.id, st, b.params, hooks.level, c.id)) || (fig = partOne(b.id, st, b.params, hooks.level))) {
          // (Chapters 9 to 13: figures/partTwo.ts; Chapters 2 to 8: figures/partOne.ts)
        } else if ((fig = partThree(b.id, st, b.params, hooks.level))) {
          // (Chapters 14 to 22 and the breakouts: figures/partThree.ts)
        } else if (import.meta.env.DEV) {
          // a figure not built yet (docs/BOOK_FIGURES.md): a quiet placeholder while writing; the tests fail until it is
          fig = H('div', { class: 'book-missing' }, `Figure “${b.id}”, still to be built`);
        }
        return fig ? [H('figure', { class: `book-fig book-fig-${b.id}`, 'data-fig': b.id }, fig, caption(b.caption))] : [];
      }
      case 'listen': {
        if (!(LISTENS as readonly string[]).includes(b.id))   // (a draft's sound not built yet: see the figures above)
          return import.meta.env.DEV ? [H('div', { class: 'book-listenbox' }, H('p', { class: 'book-missing' }, `Sound “${b.id}” (“${b.label}”), still to be built`))] : [];
        const id = b.id as ListenId;
        const btn = H('button', { type: 'button', class: 'book-listen', 'data-listen': b.id, 'aria-pressed': 'false' }, H('span', { class: 'book-play' }), H('span', {}, b.label));
        const sync = () => {
          const on = st.event?.listen === id;
          btn.setAttribute('aria-pressed', String(on));
          btn.dataset.sounding = String(on && st.event!.handle.sounding);
          btn.title = on ? 'Stop' : 'Play';
          btn.firstElementChild!.replaceChildren(icon(on ? STOP : PLAY, true));
        };
        btn.addEventListener('click', () => st.listen(id));
        st.watch(sync); sync();
        // (a sound of several voices is drawn under its button: its pitches as bars, a beat as its swell)
        const steps = program(id), strip = steps.some(x => x.voices) ? [stripFor(st, id, steps) ?? listenStrip(st, id, steps)] : [];
        return [H('div', { class: 'book-listenbox' }, btn, ...strip, H('p', { class: 'book-cap' }, ...inline(b.caption)))];
      }
      case 'show':
        return [H('div', { class: 'book-showbox' }, show(b), H('p', { class: 'book-cap' }, ...inline(b.caption)))];
      case 'section': {
        if (!shownAt(b.mark, hooks.level)) return [];   // (above the reader's level: not drawn, F65)
        const d = H('details', { class: `book-sec book-sec-${b.mark}`, 'data-mark': b.mark, 'data-sec': b.id },
          H('summary', {}, H('span', { class: 'book-chev', 'aria-hidden': 'true' }),
            H('span', { class: 'book-sec-head' }, H('span', { class: 'book-sec-title', role: 'heading', 'aria-level': '3' }, b.title), tag(b.mark)),
            ...(b.teaser ? [H('span', { class: 'book-teaser' }, ...inline(b.teaser))] : [])),
          H('div', { class: 'book-sec-body' }, ...b.blocks.flatMap(block)));
        const at = sections.length;
        sections.push({ d, mark: b.mark });
        if (b.mark === 'math') d.querySelector('summary')!.addEventListener('click', () => {
          // the reader's own choice, remembered: opening a math section shows the math from here on (and opens the
          // ones further down this page); closing one stops it
          const opening = !d.open;
          setMathShown(opening);
          if (opening) for (const s of sections.slice(at + 1)) if (s.mark === 'math') s.d.open = true;
        });
        return [d];
      }
      case 'worked':
        return [H('section', { class: 'book-worked', 'data-sec': b.id }, H('h3', {}, b.title), ...b.blocks.flatMap(block))];
      case 'try': {
        const items = b.items.filter(it => shownAt(it.level, hooks.level));   // (an exercise above the level: not shown, F65)
        return items.length ? [H('section', { class: 'book-try', 'data-sec': b.id }, H('h3', {}, b.title), H('ul', { class: 'book-tries' }, ...items.map(tryItem)))] : [];
      }
    }
  };
  const tryItem = (it: TryItem) => H('li', { 'data-mode': it.mode, ...(it.level ? { 'data-level': it.level } : {}) },
    H('span', { class: 'book-mode' }, modeIcon(it.mode), MODE_NAME[it.mode]),
    H('span', { class: 'book-try-text' }, ...inline(it.text), ...(it.level ? [' ', tag(it.level)] : []),
      ...(it.show ? [H('span', { class: 'book-try-show' }, show(it.show, true))] : [])));

  // ---- the head
  const chapterRef = (id: string) => {
    const w = chapterById(id), e = entry(id), name = `${chapterNo({ id })}, ${w?.title ?? e?.title ?? id}`;
    if (!w) return H('span', { class: 'book-unwritten' }, name);
    const a = H('a', { href: `?kb=book:${id}`, class: 'kb-link' }, name);
    a.addEventListener('click', ev => { ev.preventDefault(); hooks.go(id); });
    return a;
  };
  // (no "Open everything": the level switch is the one control over what the book shows, F65)
  const reset = () => { const o = { math: mathShown() }; for (const s of sections) s.d.open = startsOpen(s.mark, hooks.level, o); };
  // (a professional sees at a glance what the chapter holds: the gist, at Advanced, opens the frame)
  const frame: Node[] = hooks.level === 'advanced' && c.summary ? [H('p', { class: 'book-gist' }, c.summary)] : [];
  if (c.needs.length) frame.push(H('div', { class: 'book-needs' }, H('span', { class: 'book-frame-k' }, 'You’ll need'),
    H('span', {}, ...c.needs.flatMap((id, i) => [...(i ? [H('span', { class: 'book-sep', 'aria-hidden': 'true' }, ' · ')] : []), chapterRef(id)]))));
  if (c.after.length) frame.push(H('div', { class: 'book-after' }, H('span', { class: 'book-frame-k' }, 'After this you can'),
    H('ul', {}, ...c.after.map(t => H('li', {}, ...inline(t))))));
  const head = [
    H('div', { class: 'book-top' }, H('p', { class: 'kb-group-name' }, [c.part, chapterNo(c)].filter(Boolean).join(' · '))),
    H('h2', { tabindex: '-1' }, c.title),
    H('p', { class: 'book-question' }, c.question),
    ...(frame.length ? [H('div', { class: 'book-frame' }, ...frame)] : []),
  ];

  // ---- the foot
  const terms = c.terms.length ? [H('section', { class: 'book-terms' }, H('h3', {}, 'Key terms'),
    H('p', { class: 'book-termlist' }, ...c.terms.flatMap((id, i) => [...(i ? [H('span', { class: 'book-sep', 'aria-hidden': 'true' }, ' · ')] : []), ...inline(`[[term:${id}]]`)])))] : [];
  const next = c.next ? chapterById(c.next) : undefined;
  const nextBtn = next && H('button', { type: 'button', class: 'kb-chapter book-next' }, H('b', {}, `Next: ${chapterNo(next)}, ${next.title}`), H('span', {}, next.question));
  nextBtn?.addEventListener('click', () => hooks.go(next!.id));

  page.replaceChildren(...head, ...c.blocks.flatMap(block), ...terms, ...(nextBtn ? [nextBtn] : []));
  reset();
  page.classList.add('book-page');
  st.changed();
  return () => { st.dispose(); page.classList.remove('book-page'); };
}

