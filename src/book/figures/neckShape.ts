// A maple neck in space, in millimeters, in the true sizes of a 25.5 in scale: x from the nut toward the body, y across toward the high E, z up from the
// fretboard. Its solids are made here, when a figure first shows it: six tuners in line, a headstock flat and lower than the board, strings running straight to
// their posts, 22 frets' worth of scale of which the first few are built. Drawn by neckPaint.ts. The headstock is in the manner of a Stratocaster's, no traced outline and no maker's mark.
export type V3 = [number, number, number];
export const SCALE = 648, NUT = 21, POSTS = { first: [-40, -17.5], step: [-25.2, 7] } as const, END = 236;
const AT_NUT = 17.5, AT_BRIDGE = 26.25, FACE = -8, THICK = 14, DROP = 30;
/** the nth fret's wire; half the board's width there; string i's place across it, 0 the high E; how the board falls away to its sides */
export const wire = (f: number) => SCALE * (1 - 2 ** (-f / 12)), half = (x: number) => NUT + (4.75 * Math.max(x, 0)) / 324, lane = (i: number, x: number) => AT_NUT * (1 - i / 2.5) * (1 + (AT_BRIDGE / AT_NUT - 1) * Math.max(x, 0) / SCALE);
const crown = (y: number) => (-y * y) / 482;
export const WOOD = 0, STEEL = 1, NICKEL = 2, WOUND = 3, BONE = 4, BLACK = 5;
/** the post of string i (0 the high E), and the line its tuner's shaft takes out past the low edge */
export const postOf = (i: number): [number, number] => [POSTS.first[0] + POSTS.step[0] * (5 - i), POSTS.first[1] + POSTS.step[1] * (5 - i)];
const LEN = Math.hypot(...POSTS.step), OUT: [number, number] = [-POSTS.step[1] / LEN, POSTS.step[0] / LEN], BACK = FACE - THICK - 5.5;
export const pastTuner = (i: number, d: number): V3 => { const [x, y] = postOf(i); return [x + OUT[0] * d, y + OUT[1] * d, BACK]; };
/** the axis the buttons turn about */
export const SHAFT: V3 = [OUT[0], OUT[1], 0];

// the low side runs beside the tuners; the other, from the tip: a large round ball, a tight turn into a narrow waist, a long S out to a wide lobe near the nut
const LOW: [number, number][] = [[2, -21], [-5, -21.2], [-11, -23.2], [-17, -27.6], [-23, -31.6], [-30, -32.2], [-38, -30.4], [-80, -18.8], [-125, -6.3], [-160, 3.4], [-171, 7.6], [-179.5, 15.6]];
const HIGH: [number, number][] = [[-185.3, 27], [-184.6, 38.4], [-178.4, 47.8], [-168.4, 52.8], [-157, 52], [-147.6, 45.8], [-143, 37], [-139.6, 30.6], [-133.5, 27.6], [-125, 27.6], [-112, 30.4], [-97, 35], [-82, 39.6], [-67, 43.2], [-54, 44.6], [-42, 43], [-32, 38.2], [-23, 31.4], [-15, 25.4], [-7, 21.8], [2, 21]];
/** a smooth line through the points (centripetal Catmull-Rom) */
function spline(p: [number, number][], n: number): [number, number][] {
  const q = [[2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]], ...p, [2 * p[p.length - 1][0] - p[p.length - 2][0], 2 * p[p.length - 1][1] - p[p.length - 2][1]]], out: [number, number][] = [], gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) ** 0.5;
  for (let i = 0; i + 3 < q.length; i++) { const [a, b, c, d] = q.slice(i, i + 4), t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d);
    for (let k = 0; k < n; k++) { const t = t1 + ((t2 - t1) * k) / n, m = (u: number[], v: number[], x: number, y: number) => u.map((w, j) => ((y - t) * w + (t - x) * v[j]) / (y - x)), A = m(a, b, 0, t1), B = m(b, c, t1, t2), C = m(c, d, t2, t3); out.push(m(m(A, B, 0, t2), m(B, C, t1, t3), t1, t2) as [number, number]); } }
  return [...out, p[p.length - 1]]; }
export const OUTLINE = spline([...LOW, ...HIGH], 6);
const range = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)), ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** the neck's triangles: for each corner its place, its normal, its surface, and which moving part it is (0 none, i + 1 the button of string i) */
export function neckMesh(): { data: Float32Array; corners: number } {
  const all: number[] = []; let part = 0;
  // (normals are soft across a bend, and an edge sharper than 40° stays an edge; the last `flat` triangles are flat faces)
  const solid = (v: V3[], tris: number[][], mat: number, flat = 0) => {
    const key = new Map<string, number>(), id = v.map(p => { const k = p.map(x => x.toFixed(3)).join(); if (!key.has(k)) key.set(k, key.size); return key.get(k)!; }), mean = v.reduce((a, p) => [a[0] + p[0] / v.length, a[1] + p[1] / v.length, a[2] + p[2] / v.length], [0, 0, 0]); let way = 0;
    const face = tris.map(([a, b, c]) => { const [p, q, r] = [v[a], v[b], v[c]], u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; way += n[0] * (p[0] - mean[0]) + n[1] * (p[1] - mean[1]) + n[2] * (p[2] - mean[2]); return { n, l: Math.hypot(n[0], n[1], n[2]) }; });
    const on: number[][] = Array.from({ length: key.size }, () => []), soft = tris.length - flat, sign = way < 0 ? -1 : 1; tris.forEach((t, f) => { if (f < soft && face[f].l > 1e-9) for (const k of new Set(t.map(i => id[i]))) on[k].push(f); });
    tris.forEach((t, f) => { const { n, l } = face[f]; if (l <= 1e-9) return; for (const i of t) { let s = n; if (f < soft) { s = [0, 0, 0]; for (const g of on[id[i]]) { const m = face[g]; if (m.n[0] * n[0] + m.n[1] * n[1] + m.n[2] * n[2] > 0.766 * m.l * l) { s[0] += m.n[0]; s[1] += m.n[1]; s[2] += m.n[2]; } } } const k = sign / (Math.hypot(s[0], s[1], s[2]) || 1); all.push(...v[i], s[0] * k, s[1] * k, s[2] * k, mat, part); } }); };
  const quads = (rings: number, k: number) => { const f: number[][] = []; for (let i = 0; i < rings - 1; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + ((j + 1) % k), c = b + k, d = a + k; f.push([a, b, c], [a, c, d]); } return f; };
  const loft = (rings: V3[][], mat: number, caps: [boolean, boolean] = [true, true]) => { const k = rings[0].length, L = (rings.length - 1) * k, fan = (o: number) => Array.from({ length: k - 2 }, (_, i) => [o, o + i + 1, o + i + 2]); solid(rings.flat(), [...quads(rings.length, k), ...(caps[0] ? fan(0).map(t => t.reverse()) : []), ...(caps[1] ? fan(L) : [])], mat); };
  const lathe = ([x, y]: readonly number[], prof: [number, number][], mat: number, n = 28) => loft(prof.map(([r, z]) => Array.from({ length: n }, (_, k): V3 => [x + r * Math.cos((2 * Math.PI * k) / n), y + r * Math.sin((2 * Math.PI * k) / n), z])), mat);
  const tube = (p: V3[], r: number, mat: number, n = 7) => { let prev: V3 | null = null; const rings = p.map((c, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
      const g: number[] = prev ?? (Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]), d = g[0] * t[0] + g[1] * t[1] + g[2] * t[2], u = [g[0] - d * t[0], g[1] - d * t[1], g[2] - d * t[2]], m = Math.hypot(u[0], u[1], u[2]), e: V3 = [u[0] / m, u[1] / m, u[2] / m]; prev = e; const w = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
      return Array.from({ length: n }, (_, k): V3 => { const q = (2 * Math.PI * k) / n, x = r * Math.cos(q), y = r * Math.sin(q); return [c[0] + x * e[0] + y * w[0], c[1] + x * e[1] + y * w[1], c[2] + x * e[2] + y * w[2]]; }); }); loft(rings, mat); };
  /** a flat outline cut into triangles */
  const ears = (p: [number, number][]) => { const ids = p.map((_, i) => i), out: number[][] = [], area = (a: number, b: number, c: number) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]), s = Math.sign(p.reduce((t, q, i) => { const r = p[(i + 1) % p.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0));
    while (ids.length > 3) { const i = ids.findIndex((b, i) => { const a = ids[(i || ids.length) - 1], c = ids[(i + 1) % ids.length]; return s * area(a, b, c) > 1e-9 && !ids.some(q => q !== a && q !== b && q !== c && s * area(a, b, q) >= 0 && s * area(b, c, q) >= 0 && s * area(c, a, q) >= 0); }); if (i < 0) break; out.push([ids[(i || ids.length) - 1], ids[i], ids[(i + 1) % ids.length]]); ids.splice(i, 1); }
    return [...out, ids.slice(0, 3)]; };
  // the headstock: the outline with thickness, its edges rolled; its square end lies inside the next piece
  { const p = OUTLINE.filter(q => q[0] < -26).filter((_, i, l) => i !== 1 && i !== l.length - 2), k = p.length, R = 1.6, ins = p.map((_, i) => { const a = p[(i || k) - 1], b = p[(i + 1) % k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; }), s = p.reduce((t, q, i) => { const r = p[(i + 1) % k]; return t + q[0] * r[1] - r[0] * q[1]; }, 0) > 0 ? 1 : -1;
    const roll = range(0, Math.PI / 2, 5).map(a => [R * (1 - Math.sin(a)), R * (1 - Math.cos(a))]), ring = (inset: number, z: number) => p.map((q, i): V3 => [q[0] + s * ins[i][0] * inset, q[1] + s * ins[i][1] * inset, z]), rings = [...roll.map(([a, d]) => ring(a, FACE - d)), ...[...roll].reverse().map(([a, d]) => ring(a, FACE - THICK + d))], cap = ears(rings[0].map(q => [q[0], q[1]])), L = (rings.length - 1) * k;
    solid(rings.flat(), [...quads(rings.length, k), ...cap.map(t => [...t].reverse()), ...cap.map(t => t.map(i => i + L))], WOOD, 2 * cap.length); }
  // from the nut down to its face in a hollow curve, as wide as the outline; then the neck: a crowned board, rolled edges, a rounded back: one piece, and open where it runs into the headstock, so that no joint shows
  const sides = (x: number) => { const ys = OUTLINE.slice(1).flatMap((b, i) => { const a = OUTLINE[i]; return (a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0] ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : []; }); return [Math.min(...ys), Math.max(...ys)]; };
  const ring = (x: number, lo: number, hi: number, top: number, back: number, crowned: number, round: number): V3[] => { const r = 1.3, t = (y: number) => top + crowned * crown(y), m = (lo + hi) / 2, h = (hi - lo) / 2, pow = (c: number, e: number) => Math.sign(c) * Math.abs(c) ** e;
    return [...range(lo + r, hi - r, 11).map((y): V3 => [x, y, t(y)]), ...range(0.3, Math.PI / 2, 4).map((a): V3 => [x, hi - r + r * Math.sin(a), t(hi) - r + r * Math.cos(a)]), ...range(0.02, Math.PI - 0.02, 20).map((a): V3 => [x, m + h * pow(Math.cos(a), 0.12 + 0.68 * round), t(hi) - 5 + (back - t(hi) + 5) * Math.sin(a) ** (0.12 + 0.78 * round)]), ...range(Math.PI / 2, 0.3, 4).map((a): V3 => [x, lo + r - r * Math.sin(a), t(lo) - r + r * Math.cos(a)])]; };
  const fall = (x: number) => { const u = Math.min(1, Math.max(0, -(x + 4) / (DROP - 4))); return u ? FACE * (1 - (1 - u) ** 2.1) : 0; };
  loft([...range(-DROP - 3, 50, 47).map(x => { const [lo, hi] = x < 1.9 ? sides(x) : [-half(x), half(x)]; return ring(x, lo, hi, fall(x) - (x < -DROP + 1 ? 0.02 : 0), FACE - THICK + (x < -DROP + 3 ? 0.4 : 0.1) + ease((x + 20) / 60), 1 - Math.min(1, Math.max(0, -x / DROP)), ease((x + 26) / 62)); }), ...range(50, END, 12).slice(1).map(x => ring(x, -half(x), half(x), 0, -20.9 - (x - 50) / 200, 1, 1))], WOOD, [false, true]);
  // frets, nut, dots
  for (let n = 1; wire(n) < END; n++) { const x = wire(n), h = half(x) - 1.3; loft(range(-h, h, 18).map(y => { const e = Math.min(1, (h - Math.abs(y)) / 1.2) ** 0.5; return range(0, Math.PI, 9).map((a): V3 => [x - 1.25 * Math.cos(a), y, crown(y) - 0.1 + (0.15 + 1.1 * e) * Math.sin(a)]); }), STEEL); }
  const bone = (x: number, k: number): V3[] => { const y = 20.5 - k; return [[x, -y, -2], [x, -y, 1.2 - k], ...range(-y + 0.5, y - 0.5, 14).map((q): V3 => [x, q, 2 - k + crown(q)]), [x, y, 1.2 - k], [x, y, -2]]; }; loft([bone(-3.6, 0.6), bone(-3.45, 0.25), bone(-3, 0), bone(-0.5, 0), bone(-0.1, 0.25), bone(0, 0.6)], BONE);
  for (const f of [3, 5]) lathe([(wire(f - 1) + wire(f)) / 2, 0], [[3.1, -1], [3.1, 0.04], [2.9, 0.07], [0.01, 0.07]], BLACK);
  // the tuners: a post through the face, its shaft behind, a button past the low edge; the strings, wound on, the top two under a tree
  const GAUGE = [0.2, 0.22, 0.26, 0.34, 0.46, 0.58], bulge = (c: number) => Math.sign(c) * Math.abs(c) ** 0.82;
  for (let i = 0; i < 6; i++) { const [x, y] = postOf(i), g = GAUGE[i], m = i > 2 ? WOUND : STEEL;
    lathe([x, y], [[5.3, FACE - 0.2], [5.3, FACE + 0.7], [4.7, FACE + 1.3], [3.4, FACE + 1.6], [3.4, FACE + 1]], NICKEL); lathe([x, y], [[2.9, FACE], [2.9, FACE + 3], [2.45, FACE + 4.2], [2.45, FACE + 6.4], [3, FACE + 7.4], [3, FACE + 8.8], [2.6, FACE + 9.2], [0.9, FACE + 9.2], [0.9, FACE + 7.2]], NICKEL);
    tube([pastTuner(i, 0), pastTuner(i, 21)], 1.9, NICKEL, 14); tube([pastTuner(i, 18.6), pastTuner(i, 20.2)], 3, NICKEL, 18); part = i + 1; const b = pastTuner(i, 28);
    loft(range(0.001, Math.PI - 0.001, 17).map(th => Array.from({ length: 28 }, (_, k): V3 => { const ph = (2 * Math.PI * k) / 28, A = 7.6 * bulge(Math.cos(th)), p = 10 * bulge(Math.sin(th) * Math.cos(ph)), q = 3.6 * bulge(Math.sin(th) * Math.sin(ph)), c = Math.cos(0.42), s = Math.sin(0.42), B = p * c - q * s; return [b[0] + OUT[0] * A - OUT[1] * B, b[1] + OUT[1] * A + OUT[0] * B, b[2] + p * s + q * c]; })), NICKEL); part = 0;
    const turns = i > 2 ? 2.5 : 3.5, r = 2.5 + g, zw = FACE + 5.4, a1 = Math.PI / 2, a2 = a1 + turns * 2 * Math.PI; tube(range(a1, a2, Math.round(turns * 14)).map((t): V3 => [x + r * Math.cos(t), y + r * Math.sin(t), zw + 2.1 * g * ((t - a1) / (2 * Math.PI) - turns * 0.43)]), g, m, 6);
    tube([[x, y + r, zw + 0.2], ...(i < 2 ? [[-88, lane(i, 0) + 0.35 * (y + r - lane(i, 0)), FACE + 3.3] as V3] : []), [-3.4, lane(i, 0), 2 + crown(lane(i, 0)) + g * 0.6], ...range(0, END, 9).map((X): V3 => [X, lane(i, X), crown(lane(i, X)) + 2 + g + (1.2 * X) / 324])], g, m); }
  const ty = (lane(0, 0) + lane(1, 0)) / 2 + 0.9; lathe([-88, ty], [[1.6, FACE], [1.6, FACE + 3.6], [1.2, FACE + 4]], NICKEL, 16); tube(range(-5.4, 5.4, 12).map((d): V3 => [-88, ty + d, FACE + 3.9 + 0.35 * Math.cos((d / 5.6) * Math.PI)]), 1.1, NICKEL, 10); lathe([-88, ty], [[2.1, FACE + 4.4], [2.1, FACE + 5.1], [1.4, FACE + 5.6], [0.01, FACE + 5.7]], NICKEL, 16);
  const data = new Float32Array(all); return { data, corners: data.length / 8 };
}
