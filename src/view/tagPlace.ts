// Where a lit chord's tag stands (F141, MAP-20): the word that says why a chord is there ("borrowed", "V of G") sits just
// outside its triangle, against an edge or past a corner, where it covers least. Pure: numbers in, a place out.
type P2 = [number, number];
/** what the tag should not cover, and how much it matters */
export interface Block { x: number; y: number; w: number; h: number; cost: number }
export interface TagSpot { x: number; y: number; /** where it is tied to the triangle */ from: P2; cost: number }

const covered = (x: number, y: number, w: number, h: number, b: Block) => {
  const ox = Math.min(x + w / 2, b.x + b.w) - Math.max(x - w / 2, b.x), oy = Math.min(y + h / 2, b.y + b.h) - Math.max(y - h / 2, b.y);
  return ox > 0 && oy > 0 ? b.cost * (0.6 + 0.4 * ox * oy / Math.min(w * h, b.w * b.h || 1e-6)) : 0;
};
/** the tag's box touches the triangle's inside */
const inside = (t: P2[], [x, y]: P2) => { const s = t.map(([ax, ay], i) => { const [bx, by] = t[(i + 1) % 3]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); }); return s.every(v => v > 1e-9) || s.every(v => v < -1e-9); };

/** t: the triangle's corners; w, h: the tag; r: a note's radius; clear: the outline's half width and a hair */
export function placeTag(t: P2[], w: number, h: number, blocks: Block[], r: number, clear = 0.06): TagSpot {
  const mid: P2 = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3], spots: TagSpot[] = [];
  const add = (from: P2, n: P2, gap: number, taste: number) => {
    const reach = gap + w / 2 * Math.abs(n[0]) + h / 2 * Math.abs(n[1]), x = from[0] + n[0] * reach, y = from[1] + n[1] * reach;
    const pts: P2[] = [-0.5, -0.25, 0, 0.25, 0.5].flatMap(i => [-0.5, 0, 0.5].map(j => [x + i * w, y + j * h] as P2));
    if (pts.some(p => inside(t, p))) return;
    spots.push({ x, y, from, cost: taste + blocks.reduce((s, b) => s + covered(x, y, w, h, b), 0) });
  };
  t.forEach((a, i) => {
    const b = t[(i + 1) % 3], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    let n: P2 = [dy / l, -dx / l]; if ((mid[0] - a[0]) * n[0] + (mid[1] - a[1]) * n[1] > 0) n = [-n[0], -n[1]];
    // (a level edge first: the tag lies along it)
    for (let i = 0; i <= 12; i++) for (let g = 0; g <= 13; g++) { const k = 0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.05, gap = g <= 8 ? g * 0.05 : 0.4 + (g - 8) * 0.25;     // (further out only where it is crowded, on a longer tie)
      add([a[0] + dx * k, a[1] + dy * k], n, clear + gap, (Math.abs(n[1]) < 0.99 ? 0.12 : 0) + Math.abs(k - 0.5) * 0.3 + gap * 1.2); }
  });
  for (const c of t) { const l = Math.hypot(c[0] - mid[0], c[1] - mid[1]), n: P2 = [(c[0] - mid[0]) / l, (c[1] - mid[1]) / l]; for (const m of [n, [0, Math.sign(n[1])] as P2, [Math.sign(n[0]) || 1, 0] as P2]) for (const far of [0, 0.25, 0.5, 0.8, 1.2]) add([c[0] + m[0] * r, c[1] + m[1] * r], m, clear + far, 0.45 + far * 1.2); }
  return spots.sort((a, b) => a.cost - b.cost)[0];
}
