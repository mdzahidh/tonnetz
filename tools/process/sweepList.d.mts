// Types for sweepList.mjs (the tests are type-checked).
export interface SweptPanel { key: string; lv: string; chord: string; tonic: boolean; text: string; snap?: string; rows: { sec: string; name: string }[] }
export declare const pcOf: (n: string) => number;
export declare const up: (n: string, steps: number, semis: number) => string;
export declare const played: (n: string) => string;
export declare const rootOf: (name: string) => [string, string] | null;
export declare const LEVELS: ('beginner' | 'intermediate' | 'advanced')[];
export declare const MAJ: [number, number, string][];
export declare const MIN: [number, number, string][];
export declare function sweptChords(tonic: string, minor: boolean): { chord: string; tonic: boolean }[];
export declare const keyNotes: (tonic: string, minor: boolean) => string[];
export declare const notHome: (panels: SweptPanel[]) => string[];
export declare function lostAtHigher(panels: SweptPanel[]): string[];
export declare function duplicates(panels: SweptPanel[]): string[];
export declare function oddSpellings(panels: SweptPanel[]): string[];
export declare function jargonIn(panels: SweptPanel[], words: string[]): { panels: number; hits: Record<string, number>; examples: Record<string, Set<string>> };
export declare const panelWhere: (p: SweptPanel) => string;
