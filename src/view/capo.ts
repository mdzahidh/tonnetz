// The capo (F314, DO-38): one guitar, one capo. It is the nut: frets are counted from it and chords are called by their shapes, as chord sheets
// and tab have them, and all that is played on the guitar sounds so many half steps higher (play.ts). The song keeps it (composer.ts).
// Below 0 there is no capo: every string is tuned down so many half steps (E♭, D, C♯, C, B standard), and the same shapes sound that much lower (F334).
/** the highest fret it goes on, and the furthest the strings go down */
export const CAPO_MOST = 11, DOWN_MOST = 5;
let fret = 0;
export const capo = () => fret;
export const capoFrom = (x: unknown) => { const n = Math.round(Number(x)); return n >= -DOWN_MOST && n <= CAPO_MOST ? n || 0 : 0; };
export const setCapo = (x: unknown) => { fret = capoFrom(x); };
/** half steps as players count them, two to a step: ½ step, 1 step, 1½ steps */
export const stepsOf = (n: number) => `${n > 1 ? Math.floor(n / 2) : ''}${n % 2 ? '½' : ''} step${n > 2 ? 's' : ''}`;
/** what the guitar is set to, in a few words */
export const capoSays = (n: number) => (n > 0 ? `Capo ${n}` : n < 0 ? `${stepsOf(-n)} down` : 'No capo');
/** the tuning by its usual name: what the lowest string, an E, has become */
export const tunedTo = (n: number) => `${['E', 'E♭', 'D', 'C♯', 'C', 'B'][-n]} standard`;
