// The user's songs, kept by name in this browser (DO-40): every song worked on in the Composer stays here until it is taken off, so a second
// song does not cost the first. No account and no server (ARCH D1): the browser's own storage, which the user is told. Pure but for the
// storage handed in. All of them go into one file, the user's own copy, and come back from it, here or in another browser (DO-41).
import { isMeter } from './bars';
import { capoFrom } from './capo';
import { readSong } from './song';
import { patternOf } from './strum';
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

/** all the songs as the text of a file */
export const packed = (l: Kept[]) => JSON.stringify({ tonnetz: 'songs', version: 1, songs: l }, null, 1);
/** the songs in such a file, each value read with care, since a file can come from anywhere; null: it is not one */
export function unpacked(text: string, now: number): Kept[] | null {
  let o: { tonnetz?: unknown; songs?: unknown } | null; try { o = JSON.parse(text); } catch { return null; }
  if (o?.tonnetz !== 'songs' || !Array.isArray(o.songs)) return null;
  return o.songs.filter(sound).map(k => { const meter = isMeter(Number(k.meter)) ? Number(k.meter) : 4, say = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
    return { id: k.id.slice(0, 40), title: say(k.title, 120), row: k.row, meter, bpm: Number(k.bpm) || 92, strum: patternOf(k.strum).id, flat: k.flat === true, shuffle: k.shuffle === true, capo: capoFrom(k.capo), where: say(k.where, 40), when: Math.min(Number(k.when) || 0, now) }; })
    .filter(k => k.id && readSong(k.row, k.meter).length > 0);
}
/** a file's songs put with the ones here: one not here is added, one worked on later in the file takes the place of the one here, and one
 *  worked on later here stays as it is. null: the browser would not keep them */
export function gather(store: Store, from: Kept[]): { added: number; newer: string[]; had: number } | null {
  const l = new Map(shelf(store).map(k => [k.id, k])), newer: string[] = []; let added = 0, had = 0;
  for (const k of from) { const here = l.get(k.id); if (here && (here.when || 0) >= k.when) { had++; continue; } if (here) newer.push(k.id); else added++; l.set(k.id, k); }
  return !added && !newer.length || write(store, [...l.values()]) ? { added, newer, had } : null;
}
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
