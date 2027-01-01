// The homes a sweep goes through: the twelve major and the twelve minor keys by their usual names, and the one key of two names on its flat side too, G♭ major and E♭ minor (F371).
import { homeRoot } from '../src/models/scales';
export const HOMES: [number, '' | 'm'][] = [...[...Array(12).keys()].flatMap((r): [number, '' | 'm'][] => [[r, ''], [r, 'm']]), [homeRoot({ tonic: 'G♭', kind: '' }), ''], [homeRoot({ tonic: 'E♭', kind: 'm' }), 'm']];
