// The capo (F314, DO-38): one guitar, one capo. It is the nut: frets are counted from it and chords are called by their shapes, as chord sheets
// and tab have them, and all that is played on the guitar sounds so many half steps higher (play.ts). The song keeps it (composer.ts).
/** the highest fret it goes on */
export const CAPO_MOST = 11;
let fret = 0;
export const capo = () => fret;
export const capoFrom = (x: unknown) => { const n = Math.round(Number(x)); return n > 0 && n <= CAPO_MOST ? n : 0; };
export const setCapo = (x: unknown) => { fret = capoFrom(x); };
