// The figures of Parts III to V (Chapters 14 to 22) and the breakouts (docs/BOOK_FIGURES-III-V.md): the figure a
// chapter's ::figure line asks for, by id. Part V's, the blues, are in partFive.ts.
import './figures35.css';
import type { Level } from '../book';
import type { BookState } from './state';
import { flip } from './flip';
import { moveDiagram } from './moveDiagram';
import { partFive } from './partFive';
import { neckTriads } from './neckTriads';
import { twoShapes } from './twoShapes';
import { neckSixths } from './neckSixths';
import { dominantOfFigure } from './dominantOf';
import { sharedTritone } from './sharedTritone';
import { tritonePull } from './tritonePull';
import { torus3d } from './torus3d';
import { mapOnNeck } from './mapNeck';
import { tapeOnNeck } from './tapeNeck';
import { ringsFigure } from './rings';
import { twoRulers } from './twoRulers';
import { fiveBoxes, neckBox } from './boxesFig';
import { boxGrips, upperTriads } from './gripsFig';
import { chordScaleFigure } from './chordScaleFig';
import { addedNote } from './addedNote';

export function partThree(id: string, st: BookState, p: Record<string, string>, level: Level): Element | null {
  switch (id) {
    case 'flip': return flip(st, p, level);
    case 'move-diagram': return moveDiagram(st, p, level);
    case 'neck-triads': return neckTriads(st, p, level);
    case 'two-shapes': return twoShapes(st, p);
    case 'dominant-of': return dominantOfFigure(st, p, level);
    case 'tritone-pull': return tritonePull(st, p, level);
    case 'torus-3d': return torus3d(st, p, level);
    case 'map-on-neck': return mapOnNeck(st, p);
    case 'tape-on-neck': return tapeOnNeck(st, p);
    case 'shared-tritone': return sharedTritone(st, p, level);
    case 'rings': return ringsFigure(st, p, level);
    case 'two-rulers': return twoRulers(st, p, level);
    case 'five-boxes': return fiveBoxes(st, p, level);
    case 'neck-box': return neckBox(st, p, level);
    case 'neck-sixths': return neckSixths(st, p, level);
    case 'box-grips': return boxGrips(st, p, level);
    case 'upper-triads': return upperTriads(st, p, level);
    case 'chord-scale': return chordScaleFigure(st, p, level);
    case 'added-note': return addedNote(st, p, level);
    default: return partFive(id, st, p, level);
  }
}
