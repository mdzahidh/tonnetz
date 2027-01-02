// The book's two drawings in space as short films, for the Demo's last cards (view/tour.ts, F413): the map rolled up, and the map taped onto a neck. Each plays by
// itself and has one button; they are the book's own figures, so what they show is said once. Fetched when the Demo comes to them.
import './book.css';
import './figures/figures.css';
import './figures/figures35.css';
import { BookState } from './figures/state';
import { tapeOnNeck } from './figures/tapeNeck';
import { torus3d } from './figures/torus3d';

export type FilmName = 'round' | 'neck';
export function film(name: FilmName): { el: HTMLElement; stop(): void } {
  const st = new BookState(); return { el: name === 'round' ? torus3d(st, {}, 'beginner', true) : tapeOnNeck(st, {}, true), stop: () => st.dispose() };
}
