// A second reader for the app's sentences (F335, SAY-7). It takes any text and works out again, with plain arithmetic of its own, each claim in it
// that arithmetic can settle: a note that rises a half step to another, a chord that is another's dominant 7th, the notes of a named chord, a ratio
// in cents. It imports nothing of the app, so that the app is not checked by itself. What it cannot read it leaves alone, and the tests count what it read.
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ACC: Record<string, number> = { '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 };
export const mod = (n: number) => ((n % 12) + 12) % 12, pc = (n: string) => mod(PC[n[0]] + [...n.slice(1)].reduce((s, c) => s + (ACC[c] ?? 0), 0));
const way = (a: number, b: number) => { const d = mod(b - a); return d > 6 ? d - 12 : d; };
const N = '[A-G](?:𝄪|𝄫|♯♯|♭♭|♯|♭)?', END = '(?![A-Za-z0-9♯♭°ø+/])', DEG = '[♭♯]?[1-7]', SYM = '(?:maj7|m7♭5|mMaj7|m\\(maj7\\)|m7|m6|m9|7♭9|7♯5|sus4|sus2|ø7|°7|°|m|7|6|9|\\+)?', ROM = '[♭♯]?(?:VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(?:ø7|°7|°|maj7|7|\\+)?';
const TONES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '°': [0, 3, 6], '+': [0, 4, 8], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 'ø7': [0, 3, 6, 10], 'm7♭5': [0, 3, 6, 10], '°7': [0, 3, 6, 9], m6: [0, 3, 7, 9], '6': [0, 4, 7, 9],
  mMaj7: [0, 3, 7, 11], 'm(maj7)': [0, 3, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], '9': [0, 4, 7, 10, 2], m9: [0, 3, 7, 10, 2], '7♭9': [0, 4, 7, 10, 1], '7♯5': [0, 4, 8, 10] };
const MAJ = [0, 2, 4, 5, 7, 9, 11], deg = (d: string) => mod(MAJ[+d.slice(-1) - 1] + (ACC[d[0]] ?? 0));
const roman = (r: string) => { const m = r.match(/^([♭♯]?)([IViv]+)(.*)$/)!, at = mod(MAJ[['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].indexOf(m[2].toUpperCase())] + (ACC[m[1]] ?? 0)), low = m[2] === m[2].toLowerCase();
  return { at, tones: TONES[low ? (m[3] === '' ? 'm' : m[3] === '7' ? 'm7' : m[3]) : m[3]] ?? TONES[''] }; };
const chord = (name: string) => { const m = name.match(new RegExp(`^(${N})(${SYM})$`, 'u'))!; return { at: pc(m[1]), tones: TONES[m[2] ?? ''] }; };
const any = (s: string) => (new RegExp(`^${N}${SYM}$`, 'u').test(s) ? chord(s) : roman(s));
const COUNT: Record<string, number> = { no: 0, one: 1, two: 2, three: 3, four: 4 }, MEMBER: Record<string, number[]> = { root: [0], '3rd': [3, 4], '5th': [6, 7, 8], '7th': [9, 10, 11], '♭7': [10], '♭3': [3], '♭5': [6] };
const shared = (a: { at: number; tones: number[] }, b: { at: number; tones: number[] }) => a.tones.filter(t => b.tones.some(u => mod(b.at + u) === mod(a.at + t))).length;

/** the claims in a text: how many could be worked out, and the ones that are not so */
export function claims(text: string): { read: number; wrong: string[] } {
  const wrong: string[] = []; let read = 0;
  const say = (re: string, ok: (m: RegExpMatchArray) => boolean | null) => { for (const m of text.matchAll(new RegExp(re, 'gu'))) { const r = ok(m); if (r === null) continue; read++; if (!r) wrong.push(m[0]); } };
  const UP = 'rises|steps up|climbs', DOWN = 'falls|steps down|slides down|sinks|drops', size = (s?: string) => (s === 'half' ? 1 : s === 'whole' ? 2 : 0);
  const moved = (a: number, b: number, verb: string, by?: string) => { const d = way(a, b), up = new RegExp(UP).test(verb); return d === 6 || d === -6 ? true : (up ? d > 0 : d < 0) && (!size(by) || Math.abs(d) === size(by)); };
  // "B, the leading tone, rises a half step to C"; "its 7th, F, falls to E"; "F (the 7th) falls to E"
  say(`(?<![A-Za-z♯♭])(${N})(?: \\([^)]{1,40}\\)|, [^,.;:]{1,40},|,)? (${UP}|${DOWN})(?: a (half|whole) step)? (?:to|onto|into) (${N})${END}`, m => moved(pc(m[1]), pc(m[4]), m[2], m[3]));
  // "4 falls to 3", "♭6 falls a half step to 5"
  say(`(?<![A-Za-z0-9♯♭–/.])(${DEG})(?:, [^,.;:0-9]{1,40},)? (${UP}|${DOWN})(?: a (half|whole) step)? to (${DEG})(?![0-9A-Za-z♯♭/.]| chord| fret)`, m => moved(deg(m[1]), deg(m[4]), m[2], m[3]));
  // "B → C (+1)"
  say(`(?<![A-Za-z♯♭])(${N}) → (${N}) \\(([+−])(\\d+)\\)`, m => mod(pc(m[1]) + (m[3] === '+' ? 1 : -1) * +m[4]) === pc(m[2]));
  // "A7 is the dominant 7th of D", "III7 is the dominant 7th of vi", "II is the dominant of V"
  const T = `(?<![A-Za-z♯♭/–])((?:${N}${SYM})|(?:${ROM}))`, X = `((?:${N}(?:m)?)|(?:${ROM}))${END}`;
  say(`${T}(?:,[^,.;]{1,60},)? is (?:the|a) (?:V7?|dominant(?: 7th)?) of ${X}`, m => mod(any(m[1]).at - any(m[2]).at) === 7);
  say(`${T} is the leading-tone (?:chord|7th) of ${X}`, m => mod(any(m[1]).at + 1) === any(m[2]).at);
  say(`${T} is the tritone substitute (?:of|for) ${X}`, m => mod(any(m[1]).at - any(m[2]).at) === 6);
  // "IV and ii share two notes", "iii shares two notes with I"
  say(`${T} and ${X} share (one|two|three) notes?`, m => shared(any(m[1]), any(m[2])) === COUNT[m[3]]);
  say(`${T} shares (one|two|three) notes? with ${X}`, m => shared(any(m[1]), any(m[3])) === COUNT[m[2]]);
  // the notes of a named chord: "G7 (G B D F)", "Am is A C E", "B°7 = B D F A♭"
  say(`(?<![A-Za-z♯♭/])(${N}${SYM})(?: \\(| is | = |: )(${N}(?:[ –·]{1,3}${N}){2,4})(?![A-Za-z♯♭]| ?[–·] ?[A-G])`, m => { const c = chord(m[1]), ns = m[2].match(new RegExp(N, 'gu'))!.map(pc); return ns.length !== c.tones.length ? null : c.tones.every(t => ns.includes(mod(c.at + t))); });
  // "G7’s 3rd, B", "B, G7’s 3rd", "B is the 3rd of G7"
  say(`(?<![A-Za-z♯♭/])(${N}${SYM})’s (root|3rd|5th|7th|♭7|♭3|♭5), (${N})${END}`, m => MEMBER[m[2]].some(t => chord(m[1]).tones.includes(t) && mod(chord(m[1]).at + t) === pc(m[3])));
  say(`(?<![A-Za-z♯♭/])(${N}) is the (root|3rd|5th|7th|♭7|♭3|♭5) of (${N}${SYM})${END}`, m => MEMBER[m[2]].some(t => mod(chord(m[3]).at + t) === pc(m[1])));
  // "the leading tone of D, C♯" and "the tritone B–F"
  say(`tritone,? (${N})–(${N})${END}`, m => mod(pc(m[1]) - pc(m[2])) === 6);
  // "3/2 (702¢)", "7/4 = 968.8¢": within the last figure written, an octave or so as it stands
  say(`(?<![\\d/])(\\d{1,4})/(\\d{1,4})(?: is| lies at| =| \\(|,) ?(\\d+(?:\\.\\d+)?)¢`, m => { const c = 1200 * Math.log2(+m[1] / +m[2]), dp = m[3].split('.')[1]?.length ?? 0, at = 12 * Math.log2(+m[1] / +m[2]), off = Math.abs(at - Math.round(at)) * 100;
    return [c, off].some(x => Math.abs(x - +m[3]) <= 0.5 * 10 ** -dp + 0.05); });
  return { read, wrong };
}
