// Feedback and bug reports (F76, Zahid, 2026-12-18): a link to his Google Form, which anyone can send without an
// account (an email for a reply is optional) and only he can read. The app sends nothing itself: the link opens
// the form in a new tab with two answers filled in, what the user was looking at and the app and browser, so a
// report can be reproduced however it is worded. Nothing reaches him until the user presses Submit on the form.
export const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSe5KtWQ89QnOTDbAv1wGE8jO-THGUebceN5R9oAIuNNv1wtiA/viewform';
/** where the code is, at the README's section on contributing (F273): a link the user follows */
export const REPO = 'https://github.com/mdzahidh/tonnetz#contributing';
/** the form's two answers the app fills in (from its pre-filled link) */
export const FIELD = { page: 'entry.1607342945', app: 'entry.800136605' } as const;

declare const __BUILD__: string;
/** the app's version and commit, set at build time (vite.config.ts) */
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

/** What the user is looking at when they write. */
export type Where = { view: 'key' | 'blues'; level: string; place: string; picked: string; address: string };

/** The page line of a report: the view, the key, the level, what is picked, and the address that reopens it. */
export function pageLine(w: Where): string {
  const view = w.view === 'blues' ? 'Blues view' : 'Key view';
  return [view, w.place, w.level[0].toUpperCase() + w.level.slice(1), w.picked, w.address].filter(Boolean).join(' · ');
}

/** The browser and system in a few words, from the user agent (the whole string is long and says little more). */
export function briefBrowser(ua: string): string {
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS'
    : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '';
  const m = ua.match(/Edg\/(\d+)/) ?? ua.match(/Firefox\/(\d+)/) ?? ua.match(/(?:Chrome|CriOS)\/(\d+)/) ?? ua.match(/Version\/(\d+(?:\.\d+)?).*Safari/);
  const name = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const browser = name ? `${name}${m ? ' ' + m[1] : ''}` : ua.slice(0, 80);
  return [browser, os && `on ${os}`].filter(Boolean).join(' ');
}

/** The form's address with the two answers filled in. */
export function feedbackUrl(w: Where, ua: string, build = BUILD): string {
  const q = new URLSearchParams({ usp: 'pp_url', [FIELD.page]: pageLine(w), [FIELD.app]: `Tonnetz ${build} · ${briefBrowser(ua)}` });
  return `${FORM}?${q}`;
}
