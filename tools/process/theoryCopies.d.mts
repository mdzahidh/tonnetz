export interface Copy { what: string; text: string; file: string; entry?: { file: string; starts?: string; why: string; is?: string; library?: true } }
export function copiesIn(code: string, file?: string): { what: string; text: string }[];
export function copies(): Copy[];
export function audited(list?: Copy[], ledger?: NonNullable<Copy['entry']>[]): { held: Copy[]; fresh: Copy[]; stale: NonNullable<Copy['entry']>[]; loose: NonNullable<Copy['entry']>[] };
