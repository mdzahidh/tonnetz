// The user's songs, kept by name in this browser (DO-40): every song worked on in the Composer stays here until it is taken off, so a second
// song does not cost the first. No account and no server (ARCH D1): the browser's own storage, which the user is told. Pure but for the
// storage handed in.
export interface Kept { id: string; title: string; row: string; meter: number; bpm: number; strum: string; flat: boolean; shuffle: boolean; capo: number;
  /** the home it is read from, as the page writes one: "7", "9m", "2-dorian"; "blues-9" in the Blues view */ where: string; /** when it was last worked on */ when: number }
export const SHELF = 'tonnetz-songs';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

const sound = (k: unknown): k is Kept => !!k && typeof k === 'object' && typeof (k as Kept).id === 'string' && typeof (k as Kept).row === 'string' && !!(k as Kept).row;
/** the songs kept, the one worked on last first */
export function shelf(store: Store): Kept[] {
  try { const l: unknown = JSON.parse(store.getItem(SHELF) ?? '[]'); return Array.isArray(l) ? l.filter(sound).sort((a, b) => (b.when || 0) - (a.when || 0)) : []; } catch { return []; }
}
const write = (store: Store, l: Kept[]) => { try { store.setItem(SHELF, JSON.stringify(l)); return true; } catch { return false; } };
/** a song put on the shelf, or its place there brought up to date. Only looked at (`worked` false), it keeps the day it was last worked on.
 *  `false`: the browser would not keep it */
export function shelve(store: Store, k: Kept, worked = true): boolean {
  const l = shelf(store), was = l.find(x => x.id === k.id);
  return write(store, [{ ...k, when: worked || !was ? k.when : was.when }, ...l.filter(x => x.id !== k.id)]);
}
export function unshelve(store: Store, id: string) { const l = shelf(store); if (l.some(x => x.id === id)) write(store, l.filter(x => x.id !== id)); }
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** what a song is called in a list: its title; with none, its first chords, as a notebook calls a page by its first line */
export function calledBy(title: string, chords: (string | null)[]): string {
  if (title.trim()) return title.trim();
  const names = chords.filter((n, i, a): n is string => !!n && n !== a[i - 1]);
  return names.length ? names.slice(0, 4).join('  ') + (names.length > 4 ? ' …' : '') : 'Untitled';
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** how long ago, by the calendar's days: today, yesterday, 3 days ago, 2 weeks ago, then the month */
export function agoSaid(when: number, now: number): string {
  const day = (t: number) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, n = day(now) - day(when), d = new Date(when);
  if (n <= 0) return 'today'; if (n === 1) return 'yesterday'; if (n < 14) return `${n} days ago`; if (n < 60) return `${Math.floor(n / 7)} weeks ago`;
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
