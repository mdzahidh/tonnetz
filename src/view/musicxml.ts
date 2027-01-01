// A song of the Composer as MusicXML 4.0 (F122), the open format notation and tab programs read: one guitar staff in
// standard notation (tab is the Guitar Pro file's), every note marked with its string and fret, the chord's name and its shape above, the strokes, ties, repeats, tempo and feel. Pure: gives the text.
import { stepsOf } from './capo';
import { chordOf } from '../models/chordText';
import { PROGRAM } from './midi';
import { alterOf, keysIn, scoreOf, signature, swung, UNIT, xml, type Beat, type Song4 } from './score';
import { gripOf, type Slot } from './song';

const TYPE: Record<Beat['value'], string> = { 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th' };
/** the kinds MusicXML names, by their notes against the root */
const KINDS: [string, string][] = [['major', '1 3 5'], ['minor', '1 ♭3 5'], ['augmented', '1 3 ♯5'], ['diminished', '1 ♭3 ♭5'], ['dominant', '1 3 5 ♭7'], ['major-seventh', '1 3 5 7'], ['minor-seventh', '1 ♭3 5 ♭7'], ['diminished-seventh', '1 ♭3 ♭5 𝄫7'],
  ['augmented-seventh', '1 3 ♯5 ♭7'], ['half-diminished', '1 ♭3 ♭5 ♭7'], ['major-minor', '1 ♭3 5 7'], ['major-sixth', '1 3 5 6'], ['minor-sixth', '1 ♭3 5 6'], ['dominant-ninth', '1 3 5 ♭7 9'], ['major-ninth', '1 3 5 7 9'], ['minor-ninth', '1 ♭3 5 ♭7 9'],
  ['dominant-11th', '1 3 5 ♭7 9 11'], ['minor-11th', '1 ♭3 5 ♭7 9 11'], ['dominant-13th', '1 3 5 ♭7 9 13'], ['major-13th', '1 3 5 7 9 13'], ['minor-13th', '1 ♭3 5 ♭7 9 11 13'], ['suspended-second', '1 2 5'], ['suspended-fourth', '1 4 5'], ['power', '1 5']];
const number = (d: string) => Number(d.replace(/\D/g, '')), bend = (d: string) => alterOf('x' + d.replace(/\d/g, ''));
/** a chord's kind, and what it has besides, or changed, or left out */
export function kindOf(formula: string[]): { kind: string; degrees: { value: number; alter: number; type: 'add' | 'alter' | 'subtract' }[] } {
  const [kind, own] = KINDS.map(([k, f]) => [k, f.split(' ')] as const).map(x => [x, x[1].filter(d => !formula.includes(d)).length * 1.01 + formula.filter(d => !x[1].includes(d)).length] as const).sort((a, b) => a[1] - b[1])[0][0];
  const gone = own.filter(d => !formula.includes(d)), more = formula.filter(d => !own.includes(d)), as = (d: string) => gone.find(g => number(g) === number(d));
  return { kind, degrees: [...gone.filter(g => !more.some(d => as(d) === g)).map(d => ({ value: number(d), alter: 0, type: 'subtract' as const })),
    ...more.map(d => { const g = as(d); return g ? { value: number(d), alter: bend(d) - bend(g), type: 'alter' as const } : { value: number(d), alter: bend(d) + (number(d) === 7 ? 1 : 0), type: 'add' as const }; })] };      // (an added 7th is counted from the dominant's)
}
const alter = (n: number, tag = 'alter') => (n ? `<${tag}>${n}</${tag}>` : '');
function harmony(s: Slot): string {
  const c = chordOf(s.name!)!, bass = c.bass && c.bass !== c.root ? c.bass : null, own = c.foreignBass ? c.formula.slice(0, -1) : c.formula, { kind, degrees } = kindOf(own), g = gripOf(s) ?? [], on = g.flatMap(f => (f ? [f] : [])), top = Math.max(1, ...on), first = top <= 4 ? 1 : Math.min(...on), said = c.name.slice(c.root.length).replace(/\/[A-G][♯♭]*$/, '');
  return `<harmony${g.length ? ' print-frame="yes"' : ''}><root><root-step>${c.root[0]}</root-step>${alter(alterOf(c.root), 'root-alter')}</root><kind text="${xml(said)}">${kind}</kind>${bass ? `<bass><bass-step>${bass[0]}</bass-step>${alter(alterOf(bass), 'bass-alter')}</bass>` : ''}`
    + degrees.map(d => `<degree print-object="no"><degree-value>${d.value}</degree-value><degree-alter>${d.alter}</degree-alter><degree-type>${d.type}</degree-type></degree>`).join('')
    // (a chord no hand holds has its name, and no picture of a shape)
    + (g.length ? `<frame><frame-strings>6</frame-strings><frame-frets>${Math.max(4, top - first + 1)}</frame-frets><first-fret>${first}</first-fret>${g.map((f, i) => (f === null ? '' : `<frame-note><string>${6 - i}</string><fret>${f}</fret></frame-note>`)).join('')}</frame>` : '') + '</harmony>';
}
const NONE = '<harmony><root><root-step text="">C</root-step></root><kind text="N.C.">none</kind></harmony>';      // (the format wants a root even here: it is not shown)
/** a string slid along, under a slur: not struck again where it arrives */
const slide = (type: string, s: number) => `<slur type="${type}" number="${s + 1}"/><slide type="${type}" number="${s + 1}" line-type="solid"/>`;
/** `was`: the strings the beat before slides on */
function beat(b: Beat, was: number[]): string {
  const time = `<duration>${b.len}</duration>`, look = `<voice>1</voice><type>${TYPE[b.value]}</type>${b.dot ? '<dot/>' : ''}`, trip = b.trip ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : '';
  if (!b.notes.length) return `<note><rest/>${time}${look}${trip}</note>`;
  return b.notes.map((n, k) => { const tie = [...(b.from ? [] : ['stop']), ...(b.on ? ['start'] : [])];
    return `<note>${k ? '<chord/>' : ''}<pitch><step>${n.step}</step>${alter(n.alter)}<octave>${n.octave}</octave></pitch>${time}${tie.map(t => `<tie type="${t}"/>`).join('')}${look}${trip}${b.dead ? '<notehead>x</notehead>' : ''}<notations>${tie.map(t => `<tied type="${t}"/>`).join('')}${b.slid && was.includes(n.s) ? slide('stop', n.s) : ''}${b.slides.includes(n.s) ? slide('start', n.s) : ''}<technical>${b.stroke && !k ? `<${b.stroke}-bow/>` : ''}<string>${6 - n.s}</string><fret>${n.f}</fret></technical></notations></note>`; }).join('');
}
export function musicXmlOf(song: Song4): string {
  const { slots, bpm, title, sound, capo = 0 } = song, bars = scoreOf(song), feels = swung(song, bars), keys = keysIn(song, bars); let time = '';
  let x0: number[] = [], x1: number[] = [];      // (the strings the beat before slides on)
  const measure = (b: (typeof bars)[number], i: number) => {
    const now = String(b.time), beats = `<time><beats>${b.time[0]}</beats><beat-type>${b.time[1]}</beat-type></time>`, change = now !== time, k = keys[i], turn = !!i && (k.tonic !== keys[i - 1].tonic || k.kind !== keys[i - 1].kind), signed = `<key><fifths>${signature(k)}</fifths><mode>${k.mode ?? (k.kind ? 'minor' : 'major')}</mode></key>`; time = now;
    return `<measure number="${i + 1}">` + (b.open ? '<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>' : '')
      + (i ? change || turn ? `<attributes>${turn ? signed : ''}${change ? beats : ''}</attributes>` : '' : `<attributes><divisions>${UNIT}</divisions>${signed}${beats}<clef><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef>${capo ? `<transpose><chromatic>${capo}</chromatic></transpose>` : ''}</attributes>`
        // (written as the hand plays it, and sounding higher: a part that transposes; the words say why)
        + (capo ? `<direction placement="above"><direction-type><words>${capo > 0 ? `Capo ${capo}` : `Tuned down ${stepsOf(-capo)}`}</words></direction-type></direction>` : '')
        + `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/></direction>`)
      + (feels[i] && feels[i] !== feels[i - 1] ? `<direction placement="above"><direction-type><words>${feels[i] === 'eighths' ? 'Shuffle' : 'Shuffled sixteenths'}</words></direction-type></direction><sound><swing><first>2</first><second>1</second><swing-type>${feels[i] === 'eighths' ? 'eighth' : '16th'}</swing-type></swing></sound>` : '')
      + b.beats.map(x => (x.none ? NONE : x.chord === undefined ? '' : harmony(slots[x.chord])) + beat(x, [x0 = x1, x1 = x.slides][0])).join('')
      + (b.times > 2 ? `<direction placement="above"><direction-type><words>Play ${b.times} times</words></direction-type></direction>` : '')
      + (b.times > 1 ? `<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward" times="${b.times}"/></barline>` : i === bars.length - 1 ? '<barline location="right"><bar-style>light-heavy</bar-style></barline>' : '') + '</measure>'; };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>${xml(title)}</work-title></work><identification><encoding><software>Tonnetz</software></encoding></identification>`
    + `<part-list><score-part id="P1"><part-name>Guitar</part-name><score-instrument id="P1-I1"><instrument-name>Guitar</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>${(PROGRAM[sound] ?? 24) + 1}</midi-program></midi-instrument></score-part></part-list>\n<part id="P1">\n${bars.map(measure).join('\n')}\n</part></score-partwise>\n`;
}
